from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import sys
from uuid import uuid4

import pytest
from sqlalchemy import JSON, MetaData, create_engine, select, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.db.models import (
    BillingCustomerLink, BillingMigrationLink, BillingPurchase, BillingRefund, BillingSubscription,
    BillingWebhookEvent, UsageLedger, User, UserPlan,
)
from app.services.billing_access import active_subscription_for_user
from app.services.billing_migration import MappingConflict, MappingRow, import_mappings
from scripts.import_billing_migration import main

POSTGRES = os.getenv('PICSPEAK_TEST_DATABASE_URL')
END = datetime.now(timezone.utc).replace(microsecond=0) + timedelta(days=6)
TERMS = dict(amount=299, currency='usd', interval='month', interval_count=1, discount=None,
             period_end=END.isoformat(), trial_end=None)


def mapping(status='pending', **override):
    values = dict(user_public_id='registered', ls_store_id='123', account_id='acct_test', test_mode=False,
                  ls_customer_id='45', stripe_customer_id='cus_test', status=status)
    if status != 'customer':
        values.update(ls_subscription_id='89', stripe_subscription_id='sub_example', batch='b1', ls_terms=TERMS)
    if status == 'migrated':
        values.update(stripe_terms=TERMS)
    values.update(override)
    return MappingRow.model_validate_json(json.dumps(values))


@pytest.fixture(params=['sqlite', pytest.param('postgres', marks=pytest.mark.skipif(not POSTGRES, reason='no test PostgreSQL'))])
def db(request, monkeypatch):
    for name, value in dict(lemonsqueezy_store_id='123', stripe_account_id='acct_test', stripe_test_mode=False,
                            lemonsqueezy_webhook_test_mode=False, lemonsqueezy_checkout_test_mode=False,
                            stripe_recurring_product_id='prod_test').items():
        monkeypatch.setattr(settings, name, value)
    engine = create_engine('sqlite://' if request.param == 'sqlite' else POSTGRES)
    with engine.connect() as conn, conn.begin() as transaction:
        if request.param == 'postgres':
            schema = 'billing_test_' + uuid4().hex
            conn.execute(text(f'CREATE SCHEMA {schema}'))
            conn.execute(text(f'SET LOCAL search_path TO {schema}'))
        metadata = MetaData()
        for model in (User, BillingSubscription, BillingMigrationLink, BillingCustomerLink, BillingPurchase,
                      BillingRefund, BillingWebhookEvent, UsageLedger):
            table = model.__table__.to_metadata(metadata)
            if model is UsageLedger:
                for fk in list(table.foreign_key_constraints):
                    if fk.column_keys in (['task_id'], ['review_id']):
                        table.constraints.remove(fk)
                        table.foreign_keys.difference_update(fk.elements)
            if request.param == 'sqlite':
                for column in table.columns:
                    if isinstance(column.type, JSONB):
                        column.type = JSON()
        metadata.create_all(conn)
        with Session(conn) as session:
            session.add(User(id=1, public_id='registered', email='test@example.org', username='user', plan=UserPlan.pro))
            session.flush()
            session.add(BillingSubscription(id=1, user_id=1, provider='lemonsqueezy', provider_customer_id='45',
                                             store_id='123', provider_subscription_id='89', status='active', renews_at=END))
            session.flush()
            yield session
        if transaction.is_active:
            transaction.rollback()
    engine.dispose()


def stripe_row():
    return BillingSubscription(
        id=2, user_id=1, provider='stripe', provider_subscription_id='sub_example', store_id='acct_test',
        provider_customer_id='cus_test', purchase_kind='recurring', billing_owner='lemonsqueezy',
        status='active', paid_through=END, product_id='prod_test',
        raw_payload={'migration_terms': {key: TERMS[key] for key in ('amount', 'currency', 'interval', 'interval_count')}},
    )


def test_preview_and_idempotent_cutover(db):
    user = db.get(User, 1)
    assert import_mappings(db, [mapping('customer')])['customer'] == 1
    assert not db.new and not db.dirty
    assert db.scalar(select(BillingCustomerLink)) is None
    assert import_mappings(db, [mapping('customer')], execute=True)['customer'] == 1
    assert import_mappings(db, [mapping()], execute=True)['pending'] == 1
    assert import_mappings(db, [mapping()], execute=True)['unchanged'] == 1
    with pytest.raises(MappingConflict):
        import_mappings(db, [mapping('customer', stripe_customer_id='cus_other')])
    with pytest.raises(MappingConflict):
        import_mappings(db, [mapping('migrated')])
    target = stripe_row()
    db.add(target)
    db.flush()
    verified = target.raw_payload
    target.raw_payload = {}
    with pytest.raises(MappingConflict):
        import_mappings(db, [mapping('migrated')])
    target.raw_payload = verified
    assert import_mappings(db, [mapping('migrated')])['migrated'] == 1
    assert active_subscription_for_user(db, user).provider == 'lemonsqueezy'
    assert import_mappings(db, [mapping('migrated')], execute=True)['migrated'] == 1
    assert active_subscription_for_user(db, user) == target
    assert db.get(BillingSubscription, 1).superseded_at
    assert db.scalar(select(BillingMigrationLink)).cutover_at
    assert import_mappings(db, [mapping('migrated')], execute=True)['unchanged'] == 1
    with pytest.raises(MappingConflict):
        import_mappings(db, [mapping()], execute=True)


def test_conflicts_and_drift(db):
    for rows in ([mapping(test_mode=True)], [mapping(account_id='acct_other')], [mapping(ls_customer_id='wrong')],
                 [mapping(), mapping()], [mapping('customer'), mapping(stripe_customer_id='cus_other')],
                 [mapping(ls_terms=dict(TERMS, period_end=(END - timedelta(days=1)).isoformat()))]):
        with pytest.raises(MappingConflict):
            import_mappings(db, rows)
    import_mappings(db, [mapping()], execute=True)
    target = stripe_row()
    db.add(target)
    db.flush()
    for change in (dict(amount=399), dict(discount='discount'), dict(interval='year')):
        with pytest.raises(MappingConflict):
            import_mappings(db, [mapping('migrated', stripe_terms=dict(TERMS, **change))])
    target.paid_through = END - timedelta(hours=1)
    with pytest.raises(MappingConflict):
        import_mappings(db, [mapping('migrated')])
    assert db.get(BillingSubscription, 1).superseded_at is None


def payment(db, source, paid_at):
    source.last_payment_at = paid_at
    source.last_payment_status = 'success'
    source.last_invoice_id = '55'
    event = BillingWebhookEvent(
        id=1, user_id=1, provider='lemonsqueezy', event_hash='payment', resource_id='55',
        resource_type='subscription-invoices', event_name='subscription_payment_success',
        test_mode=False, processed_at=paid_at, outcome='payment_recorded',
        payload_json={'data': {'attributes': {
            'store_id': 123, 'customer_id': 45, 'subscription_id': 89, 'status': 'paid',
            'total': 329, 'subtotal': 299, 'currency': 'USD', 'billing_reason': 'renewal',
        }}},
    )
    db.add(event)
    db.flush()
    return event


def test_notice_renewal_requires_bound_invoice_then_auto_cancel_can_cut_over(db, monkeypatch):
    import_mappings(db, [mapping(stripe_subscription_id=None)], execute=True)
    class AfterRenewal(datetime):
        @classmethod
        def now(cls, tz=None):
            return END + timedelta(minutes=5)

    monkeypatch.setattr('app.services.billing_migration.datetime', AfterRenewal)
    source = db.get(BillingSubscription, 1)
    renewed = END + timedelta(days=30)
    terms = dict(TERMS, period_end=renewed.isoformat())
    refresh = mapping(ls_terms=terms)
    finalize = mapping('migrated', ls_terms=terms, stripe_terms=terms)
    source.renews_at = renewed
    with pytest.raises(MappingConflict, match='unconfirmed'):
        import_mappings(db, [refresh])
    event = payment(db, source, END - timedelta(days=1))
    with pytest.raises(MappingConflict, match='unconfirmed'):
        import_mappings(db, [refresh])
    source.last_payment_at = event.processed_at = END
    real = event.payload_json
    for changes in ({'subscription_id': 90}, {'customer_id': 99}, {'billing_reason': 'initial'},
                    {'refunded_amount': 5}, {'subtotal': 399}, {'currency': 'JPY'}):
        event.payload_json = {'data': {'attributes': {**real['data']['attributes'], **changes}}}
        with pytest.raises(MappingConflict, match='invoice mismatch'):
            import_mappings(db, [refresh])
    event.payload_json = real
    db.flush()
    for bad in [mapping(ls_terms=terms, batch='other'), mapping(ls_terms=dict(terms, discount='changed')), finalize]:
        with pytest.raises(MappingConflict):
            import_mappings(db, [bad])
    assert import_mappings(db, [refresh])['pending'] == 1
    link = db.scalar(select(BillingMigrationLink))
    assert link.stripe_subscription_id is None and 'renewals' not in link.snapshot_json
    assert import_mappings(db, [refresh], execute=True)['pending'] == 1
    assert import_mappings(db, [refresh], execute=True)['unchanged'] == 1
    with pytest.raises(MappingConflict):
        import_mappings(db, [mapping()])
    source.status, source.cancelled, source.renews_at, source.ends_at = 'cancelled', True, None, renewed
    target = stripe_row()
    target.paid_through = renewed
    db.add(target)
    db.flush()
    assert import_mappings(db, [finalize], execute=True)['migrated'] == 1
    db.refresh(link)
    assert link.snapshot_json['renewals'][0]['invoice_id'] == '55'
    assert len(link.snapshot_json['renewals']) == 1
    assert active_subscription_for_user(db, db.get(User, 1)) == target


def test_first_pending_after_cancellation_requires_proven_paid_period(db):
    source = db.get(BillingSubscription, 1)
    source.status, source.cancelled, source.renews_at, source.ends_at = 'cancelled', True, None, END
    with pytest.raises(MappingConflict, match='unconfirmed'):
        import_mappings(db, [mapping()])
    payment(db, source, END - timedelta(days=20))
    assert import_mappings(db, [mapping()], execute=True)['pending'] == 1
    source.ends_at = END - timedelta(hours=1)
    db.add(stripe_row())
    with pytest.raises(MappingConflict, match='source period mismatch'):
        import_mappings(db, [mapping('migrated')])


@pytest.mark.parametrize('outcome', ['failed', 'opted_out'])
def test_final_resolution_preserves_links_and_refuses_active_target(db, outcome):
    import_mappings(db, [mapping()], execute=True)
    source = db.get(BillingSubscription, 1)
    if outcome == 'opted_out':
        with pytest.raises(MappingConflict, match='opt-out'):
            import_mappings(db, [mapping(outcome)])
    source.status, source.cancelled, source.ends_at = 'cancelled', True, END
    target = stripe_row()
    db.add(target)
    with pytest.raises(MappingConflict, match='unresolved Stripe'):
        import_mappings(db, [mapping(outcome)])
    target.status = 'incomplete_expired'
    target.paid_through = None
    receipt = BillingWebhookEvent(id=3, provider='stripe', account_id='acct_test', event_hash='evt1',
                                  event_name='customer.subscription.created', test_mode=False,
                                  payload_json={'data': {'object': {'customer': 'cus_test'}}})
    db.add(receipt)
    with pytest.raises(MappingConflict, match='unprocessed Stripe events'):
        import_mappings(db, [mapping(outcome)])
    receipt.processed_at = datetime.now(timezone.utc)
    assert import_mappings(db, [mapping(outcome)])[outcome] == 1
    link = db.scalar(select(BillingMigrationLink))
    assert link.status == 'pending' and not link.cutover_at
    assert import_mappings(db, [mapping(outcome)], execute=True)[outcome] == 1
    assert import_mappings(db, [mapping(outcome)], execute=True)['unchanged'] == 1
    assert link.snapshot_json['resolved_at'] and link.snapshot_json['ls_terms']
    assert db.query(BillingCustomerLink).count() == 2
    assert not source.superseded_at and source.status == 'cancelled'
    assert active_subscription_for_user(db, db.get(User, 1)) == source
    with pytest.raises(MappingConflict):
        import_mappings(db, [mapping('migrated')])


def test_import_refuses_live_test_mismatch(db, monkeypatch):
    monkeypatch.setattr(settings, 'lemonsqueezy_checkout_test_mode', True)
    with pytest.raises(MappingConflict, match='environment mismatch'):
        import_mappings(db, [mapping()])


def test_credit_owner_requires_both_event_and_ledger(db):
    db.delete(db.get(BillingSubscription, 1))
    rows = [mapping('customer', ls_customer_id='72')]
    db.add(BillingWebhookEvent(
        id=1, user_id=1, provider='lemonsqueezy', event_hash='abc', event_name='order_created',
        outcome='credit_pack_granted', resource_id='111', processed_at=END,
        payload_json={'data': {'attributes': {'store_id': 123, 'customer_id': 72}}},
    ))
    db.flush()
    with pytest.raises(MappingConflict):
        import_mappings(db, rows)
    db.add(UsageLedger(id=1, user_id=1, usage_type='image_generation_credit', amount=-300,
                       unit='credits', bill_date=END.date(), metadata_json={
                           'grant_type': 'lemonsqueezy_credit_pack', 'order_id': '111',
                       }))
    db.flush()
    assert import_mappings(db, rows, execute=True)['customer'] == 1


def test_partial_report_cannot_hide_multiple_ls_customers(db):
    db.add(BillingSubscription(id=3, user_id=1, provider='lemonsqueezy', store_id='123',
                               provider_customer_id='another', status='expired', test_mode=False))
    db.flush()
    with pytest.raises(MappingConflict, match='unverified LS customer'):
        import_mappings(db, [mapping('customer')])


def test_scoped_uniqueness(db):
    def purchase(mode):
        return BillingPurchase(user_id=1, provider='stripe', account_id='acct_test', test_mode=mode,
                               provider_session_id='cs_1', sku='recurring', price_id='price_1')
    db.add_all([purchase(True), purchase(False)])
    db.flush()
    db.add(purchase(False))
    with pytest.raises(IntegrityError):
        db.flush()


def test_ledger_once_per_action(db):
    purchase = BillingPurchase(user_id=1, provider='stripe', account_id='acct_test', test_mode=False,
                               sku='image_credits_300', price_id='price_1')
    db.add(purchase)
    db.flush()
    for number, action in enumerate(('grant', 'refund', 'grant'), start=1):
        db.add(UsageLedger(id=number, user_id=1, usage_type='image_generation_credit', amount=300,
                           unit='credits', bill_date=END.date(), billing_purchase_id=purchase.id,
                           billing_action=action))
        if number < 3:
            db.flush()
    with pytest.raises(IntegrityError):
        db.flush()


def test_execution_gate_and_redaction(monkeypatch, capsys):
    monkeypatch.delenv('PICSPEAK_BILLING_MIGRATION_EXECUTE', raising=False)
    with pytest.raises(SystemExit):
        main(['--database-url', 'secret_canary', '--input', 'unused', '--execute'])
    stderr = capsys.readouterr().err
    assert 'disabled' in stderr and 'secret_canary' not in stderr
