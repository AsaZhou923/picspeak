from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
import sys
from unittest.mock import Mock

import pytest
from sqlalchemy import JSON, MetaData, create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.db.models import BillingPurchase, BillingRefund, BillingSubscription, BillingWebhookEvent, User, UserStatus
from app.services import stripe_webhooks
from app.services.billing_monitoring import billing_exceptions
from app.services.operational_health import (
    PaymentEventSample, build_operational_health_snapshot, render_operational_health_markdown,
)
from scripts import replay_stripe_webhook as replay

NOW = datetime(2026, 12, 22, 9, tzinfo=timezone.utc)
OLDER = NOW - timedelta(days=2)


@pytest.fixture
def db(monkeypatch):
    for key, value in dict(app_env='dev', stripe_account_id='acct_fixture', stripe_test_mode=False,
                           stripe_webhook_enabled=True, lemonsqueezy_webhook_test_mode=False,
                           lemonsqueezy_checkout_test_mode=False).items():
        monkeypatch.setattr(settings, key, value)
    monkeypatch.delenv('PICSPEAK_STRIPE_REPLAY_EXECUTE', raising=False)
    engine = create_engine('sqlite://')
    tables = MetaData()
    for model in (User, BillingWebhookEvent, BillingSubscription, BillingPurchase, BillingRefund):
        table = model.__table__.to_metadata(tables)
        for column in table.columns:
            if isinstance(column.type, JSONB):
                column.type = JSON()
    tables.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


def receipt(number, name='checkout.session.completed', resource='cs_fixture', **fields):
    event_id = f'evt_{number}'
    payload = dict(id=event_id, type=name, livemode=True, data={'object': dict(id=resource, **fields)})
    return BillingWebhookEvent(
        id=number, provider='stripe', test_mode=False, provider_event_id=event_id,
        account_id='acct_fixture', event_name=name, outcome='pending', created_at=OLDER, resource_id=resource,
        event_hash=hashlib.sha256(f'acct_fixture:True:{event_id}'.encode()).hexdigest(), payload_json=payload,
    )


def summary(db):
    return billing_exceptions(db, now=NOW, start=NOW - timedelta(hours=9), end=NOW + timedelta(hours=15))


def test_missing_first_invoice_is_visible_even_without_a_subscription_row(db):
    order = BillingPurchase(
        provider='stripe', account_id='acct_fixture', test_mode=False, user_id=1,
        customer_id='cus_first', subscription_id='sub_first', provider_session_id='cs_fixture',
        sku='recurring', price_id='price_fixture', status='processing', created_at=OLDER,
    )
    linked = receipt(1, payment_status='paid')
    linked.user_id = 1
    linked.outcome = 'subscription_linked'
    linked.processed_at = NOW - timedelta(minutes=1)
    db.add_all([order, linked])
    db.flush()
    assert summary(db)['paid_unfulfilled']['count'] == 0
    linked.processed_at = NOW - timedelta(minutes=5)
    db.add(receipt(2, 'invoice.paid', 'in_first', customer='cus_first', subscription='sub_first'))
    db.add(receipt(3, 'invoice.paid', 'in_other', customer='cus_other', subscription='sub_first'))
    db.flush()
    assert summary(db)['paid_unfulfilled']['count'] == 1
    assert summary(db)['pending_paid_invoice_events']['count'] == 1
    order.fulfilled_at = NOW
    db.flush()
    assert summary(db)['paid_unfulfilled']['count'] == 0


def test_matching_receipts_and_purchases_only_count_once_and_include_old_backlogs(db):
    def purchase(session, status='pending', **kw):
        return BillingPurchase(provider='stripe', account_id='acct_fixture', test_mode=False, user_id=1,
                               provider_session_id=session, price_id='price_private', sku='pro_pass',
                               created_at=OLDER, updated_at=OLDER, status=status, **kw)

    wrong_mode = receipt(4, resource='cs_unpaid', payment_status='paid')
    wrong_mode.test_mode = True
    wrong_account = receipt(5, resource='cs_unpaid', payment_status='paid')
    wrong_account.account_id = 'acct_other'
    db.add_all([
        purchase('cs_fixture'), purchase('cs_unpaid'), purchase('cs_delivered', 'paid', fulfilled_at=NOW),
        purchase('cs_refunded', 'refunded', refunded_at=NOW), purchase('cs_pay', 'paid'),
        purchase('cs_async', 'processing'), receipt(1, payment_status='paid'), receipt(2, payment_status='paid'),
        receipt(3, resource='cs_unrelated', payment_status='paid'), wrong_mode, wrong_account,
        receipt(6, resource='cs_unpaid', payment_status='unpaid'),
        receipt(7, 'invoice.paid', 'in_test', customer='cus_private', subscription='sub_private'),
        receipt(8, 'invoice.paid', 'in_other', customer='cus_other', subscription='sub_other'),
        BillingSubscription(id=1, provider='stripe', user_id=1, provider_customer_id='cus_private',
                            provider_subscription_id='sub_private', store_id='acct_fixture', test_mode=False),
    ])
    db.flush()
    metrics = summary(db)
    assert metrics['paid_unfulfilled'] == {'count': 2, 'oldest_seconds': 172800}
    assert metrics['stale_pending_purchases']['count'] == 2
    assert metrics['stale_processing_purchases']['count'] == 1
    assert metrics['pending_webhooks']['count'] == 6
    assert metrics['pending_paid_invoice_events']['count'] == 1
    snapshot = build_operational_health_snapshot(
        tasks=[], costs=[], ledger_entries=[], gallery_audit_samples=[], start_date=NOW.date(), end_date=NOW.date(),
        now=NOW, billing_exceptions=metrics,
        payment_events=[PaymentEventSample(event_name='invoice.paid', created_at=NOW, source='webhook', outcome='pending')],
    )
    assert snapshot['status'] == 'critical'
    assert 'billing_paid_unfulfilled' in snapshot['warnings']
    assert snapshot['payments']['unprocessed_webhooks'] == 1
    markdown = render_operational_health_markdown(snapshot)
    assert '| paid_unfulfilled | 2 | 172800 |' in markdown
    assert not any(s in markdown for s in ('private', 'acct_fixture', 'cs_fixture'))


def test_review_events_in_window_and_scope_only(db, monkeypatch):
    for i, outcome in enumerate(('partial_refund_review', 'dispute_manual_review', 'payment_partial_refund_recorded')):
        item = receipt(i)
        item.outcome = outcome
        if i == 2:
            item.provider = 'lemonsqueezy'
        item.created_at = item.processed_at = NOW - timedelta(minutes=5)
        db.add(item)
    mismatch = receipt(3)
    mismatch.created_at = mismatch.processed_at = NOW - timedelta(minutes=7)
    mismatch.outcome = 'fulfilled'
    mismatch.payload_json['payment_fact'] = {'wallet_country_review': True}
    db.add(mismatch)
    old = receipt(4)
    old.outcome = 'dispute_manual_review'
    old.processed_at = OLDER
    db.add(old)
    db.flush()
    metrics = summary(db)
    assert metrics['partial_refund_events'] == {'count': 2, 'oldest_seconds': 300}
    assert metrics['dispute_events']['count'] == 1
    assert metrics['wallet_country_review']['count'] == 1
    assert metrics['pending_webhooks'] == {'count': 0, 'oldest_seconds': None}
    monkeypatch.setattr(settings, 'stripe_account_id', '')
    assert 'paid_unfulfilled' not in summary(db)
    assert summary(db)['partial_refund_events']['count'] == 1


def test_dry_run_and_replay_do_not_echo_payload_or_repeat_processed_event(db, monkeypatch):
    row = receipt(1, name='charge.dispute.created')
    db.add(row)
    db.commit()
    lookup = Mock(return_value={'id': 'acct_fixture'})
    monkeypatch.setattr(stripe_webhooks, 'stripe_request', lookup)
    args = dict(account_id='acct_fixture', test_mode=False, event_id='evt_1')
    assert replay.replay(db, **args, execute=False)['status'] == 'pending'
    with pytest.raises(ValueError):
        replay.replay(db, **args, execute=True)
    lookup.assert_not_called()
    monkeypatch.setenv('PICSPEAK_STRIPE_REPLAY_EXECUTE', '1')
    result = replay.replay(db, **args, execute=True)
    assert result['outcome'] == 'dispute_manual_review'
    assert 'fixture' not in json.dumps(result)
    assert replay.replay(db, **args, execute=True)['status'] == 'already_processed'
    lookup.assert_called_once_with('GET', '/account')


def test_cli_refuses_unsafe_execution_before_connecting(monkeypatch, capsys):
    connect = Mock(side_effect=AssertionError)
    monkeypatch.setattr(replay, 'create_engine', connect)
    monkeypatch.delenv('PICSPEAK_STRIPE_REPLAY_EXECUTE', raising=False)
    args = ['--account-id', 'acct_fixture', '--mode', 'live', '--event-id', 'evt_1']
    for extra in ([], ['--database-url', 'sqlite://'], ['--database-url', 'postgresql://private', '--execute']):
        with pytest.raises(SystemExit):
            replay.main(args + extra)
    connect.assert_not_called()
    assert 'private' not in capsys.readouterr().err


@pytest.mark.parametrize('field,value', [
    ('provider', 'lemonsqueezy'), ('test_mode', True), ('account_id', 'acct_other'),
    ('resource_id', 'wrong'), ('event_hash', 'other'), ('event_name', 'refund.created'),
])
def test_replay_fails_closed_on_wrong_scope_or_corrupt_binding(db, monkeypatch, field, value):
    row = receipt(1)
    setattr(row, field, value)
    db.add(row)
    db.commit()
    monkeypatch.setenv('PICSPEAK_STRIPE_REPLAY_EXECUTE', '1')
    handler = Mock()
    monkeypatch.setattr(stripe_webhooks, 'replay_stripe_event', handler)
    from sqlalchemy.exc import NoResultFound
    with pytest.raises((NoResultFound, ValueError)):
        replay.replay(db, account_id='acct_fixture', test_mode=False, event_id='evt_1', execute=True)
    handler.assert_not_called()


def test_deleted_owner_renewals_are_visible_without_waiting_for_another_invoice(db):
    db.add(User(id=1, public_id='deleted', email='deleted@example.test', username='deleted', status=UserStatus.deleted))
    sub = BillingSubscription(id=1, provider='stripe', test_mode=False, store_id='acct_fixture', user_id=1,
                              provider_subscription_id='sub_open', status='active', updated_at=OLDER)
    db.add(sub)
    db.flush()
    assert summary(db)['deleted_user_renewals']['count'] == 1
    sub.cancelled = True
    db.flush()
    assert summary(db)['deleted_user_renewals']['count'] == 0


def test_migrated_ls_payments_and_reversed_refunds_surface_in_the_report_window(db):
    for i, name in enumerate(('subscription_payment_success', 'subscription_payment_recovered',
                              'subscription_payment_failed', 'subscription_payment_refunded',
                              'subscription_payment_success', 'subscription_payment_success',
                              'refund.updated', 'invoice.paid')):
        item = receipt(i, name)
        item.provider = 'lemonsqueezy' if i < 6 else 'stripe'
        item.outcome = ('archived_migrated_invoice' if i < 6 else
                        'refund_reversed_manual_review' if i == 6 else 'deleted_user_payment_review')
        item.test_mode = i == 4
        item.created_at = item.processed_at = OLDER if i == 5 else NOW - timedelta(minutes=2)
        db.add(item)
    db.flush()
    alerts = summary(db)
    assert alerts['migrated_ls_payments'] == {'count': 2, 'oldest_seconds': 120}
    assert alerts['reversed_refund_events']['count'] == alerts['deleted_user_payments']['count'] == 1
