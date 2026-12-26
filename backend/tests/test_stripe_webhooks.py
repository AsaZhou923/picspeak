from __future__ import annotations

import hmac
import json
import sys
import time
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import Mock

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import BigInteger, create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.routers import webhooks
from app.core.config import settings
from app.db.base import Base
from app.db.models import (
    BillingCustomerLink, BillingPurchase, BillingRefund, BillingSubscription, BillingWebhookEvent,
    GenerationCreditReservation, ImageGenerationTask, UsageLedger, User, UserPlan,
)
from app.services import stripe_webhooks as hooks


@compiles(JSONB, 'sqlite')
def _json(*args, **kwargs):
    return 'JSON'


@compiles(BigInteger, 'sqlite')
def _integer(*args, **kwargs):
    return 'INTEGER'


@pytest.fixture(autouse=True)
def config(monkeypatch):
    monkeypatch.setattr(settings, 'app_env', 'dev')
    monkeypatch.setattr(settings, 'stripe_webhook_enabled', True)
    monkeypatch.setattr(settings, 'stripe_webhook_secret', 'test-only')
    monkeypatch.setattr(settings, 'stripe_test_mode', True)
    monkeypatch.setattr(settings, 'stripe_account_id', 'acct_test')
    for sku in ('pro_pass', 'image_credits_300', 'recurring'):
        monkeypatch.setattr(settings, f'stripe_{sku}_price_id', f'price_{sku}')
    for fn in ('record_subscription_changed', 'record_product_event', 'record_credit_confirmed'):
        monkeypatch.setattr(hooks, fn, Mock())


def event(key='1', name='checkout.session.completed'):
    obj = {'object': 'checkout.session', 'id': 'cs_test', 'url': 'sensitive'}
    if name.startswith('refund.') or name == 'charge.refund.updated':
        obj = {'object': 'refund', 'id': 're_one', 'payment_intent': 'pi_test'}
    return {'id': f'evt_{key}', 'type': name, 'livemode': False, 'data': {'object': obj}}


def sign(body, offset=0):
    ts = str(int(time.time()) + offset)
    sig = hmac.digest(b'test-only', ts.encode() + b'.' + body, 'sha256').hex()
    return f't={ts},v0=obsolete,v1=wrong,v1={sig}'


def test_signature_raw_bytes_rotation_and_timestamp(monkeypatch):
    raw = json.dumps(event()).encode()
    assert hooks.verify_stripe_webhook(raw, sign(raw)) == event()
    for header in ('', sign(raw + b' '), sign(raw, 600), sign(raw, -600), sign(raw) + ',t=1'):
        with pytest.raises(HTTPException) as exc:
            hooks.verify_stripe_webhook(raw, header)
        assert exc.value.status_code == 400
    for changes in ({'account': 'acct_else'}, {'livemode': True}, {'context': 'other'}):
        body = json.dumps({**event(), **changes}).encode()
        with pytest.raises(HTTPException):
            hooks.verify_stripe_webhook(body, sign(body))
    monkeypatch.setattr(settings, 'lemonsqueezy_webhook_test_mode', False)
    with pytest.raises(HTTPException):
        hooks.verify_stripe_webhook(raw, sign(raw))
    monkeypatch.setattr(settings, 'lemonsqueezy_webhook_test_mode', True)
    monkeypatch.setattr(settings, 'app_env', 'production')
    with pytest.raises(HTTPException):
        hooks.verify_stripe_webhook(raw, sign(raw))
    monkeypatch.setattr(settings, 'stripe_webhook_enabled', False)
    with pytest.raises(HTTPException) as exc:
        hooks.verify_stripe_webhook(raw, sign(raw))
    assert exc.value.status_code == 503


@pytest.fixture
def db():
    engine = create_engine('sqlite://', poolclass=StaticPool, connect_args={'check_same_thread': False})
    tables = (User, BillingCustomerLink, BillingPurchase, BillingSubscription, BillingWebhookEvent,
              BillingRefund, UsageLedger, GenerationCreditReservation, ImageGenerationTask)
    Base.metadata.create_all(engine, tables=[t.__table__ for t in tables])
    with Session(engine) as session:
        yield session
    engine.dispose()


def setup(db, monkeypatch, sku='image_credits_300'):
    scope = dict(provider='stripe', account_id='acct_test', test_mode=True, user_id=1, customer_id='cus_test')
    db.add(User(id=1, public_id='usr_test', username='user', email='user@example.org'))
    db.add(BillingCustomerLink(**scope))
    db.add(BillingPurchase(**scope, public_id='purchase', sku=sku, provider_session_id='cs_test',
                           price_id=f'price_{sku}', product_id=f'prod_{sku}', amount_total=399, currency='usd'))
    db.commit()
    metadata = {'user_public_id': 'usr_test', 'purchase_id': 'purchase', 'sku': sku}
    price = {'id': f'price_{sku}', 'unit_amount': 399, 'currency': 'usd', 'product': f'prod_{sku}'}
    line = {'quantity': 1, 'amount_subtotal': 399, 'amount_total': 430, 'currency': 'usd', 'price': price}
    session = dict(id='cs_test', metadata=metadata, mode='payment', customer='cus_test', livemode=False,
                   client_reference_id='purchase', status='complete', managed_payments={'enabled': True},
                   amount_total=430, amount_subtotal=399, payment_status='paid', payment_intent='pi_test',
                   currency='usd', line_items={'data': [line], 'has_more': False})
    intent = dict(id='pi_test', metadata=dict(metadata), customer='cus_test', livemode=False, status='succeeded',
                  amount_received=430, amount=430, currency='usd')
    refunds = []
    lookup = {'/account': {'id': 'acct_test'}, '/checkout/sessions/cs_test': session,
              '/payment_intents/pi_test': intent, '/refunds': {'data': refunds, 'has_more': False}}
    monkeypatch.setattr(hooks, 'stripe_request', lambda method, path, **kw: lookup[path])
    return session, intent, refunds


def refund(amount=430, status='succeeded', rid='re_one'):
    return dict(id=rid, payment_intent='pi_test', currency='usd', amount=amount, status=status)


def test_raw_signed_route_and_account_boundary(db, monkeypatch):
    setup(db, monkeypatch)
    app = FastAPI()
    app.include_router(webhooks.router)
    app.dependency_overrides[webhooks.get_db] = lambda: db
    raw = json.dumps(event()).encode()
    with TestClient(app) as client:
        assert client.post('/webhooks/stripe', content=raw).status_code == 400
        headers = {'Stripe-Signature': sign(raw)}
        assert client.post('/webhooks/stripe', content=raw + b' ', headers=headers).status_code == 400
        assert db.query(BillingWebhookEvent).count() == 0
        with monkeypatch.context() as patch:
            patch.setattr(hooks, 'stripe_request', lambda *args: {'id': 'acct_other'})
            assert client.post('/webhooks/stripe', content=raw, headers=headers).status_code == 503
        assert not db.query(UsageLedger).count()
        assert client.post('/webhooks/stripe', content=raw, headers=headers).json()['outcome'] == 'fulfilled'
        assert db.query(UsageLedger).count() == 1


def test_failed_delivery_records_redacted_diagnostics_and_can_retry(db, monkeypatch, caplog):
    setup(db, monkeypatch)
    with monkeypatch.context() as scoped:
        def fail(*args, **kwargs):
            raise hooks.StripeBillingError('sensitive-provider-message', category='provider_timeout')

        scoped.setattr(hooks, 'stripe_request', fail)
        with pytest.raises(HTTPException) as err:
            hooks.receive_stripe_event(db, event())
        assert err.value.status_code == 503
        assert 'stage=account category=provider_timeout' in caplog.text
        assert 'sensitive-provider-message' not in caplog.text
        assert 'sensitive-provider-message' not in str(err.value.detail)
        assert db.query(BillingWebhookEvent).one().processed_at is None
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    assert db.query(UsageLedger).count() == 1


def test_verified_order_survives_catalog_rotation(db, monkeypatch):
    setup(db, monkeypatch)
    monkeypatch.setattr(settings, 'stripe_image_credits_300_price_id', 'price_new')
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'


def test_recurring_checkout_only_links_subscription(db, monkeypatch):
    checkout, _, _ = setup(db, monkeypatch, 'recurring')
    monkeypatch.setattr(settings, 'stripe_recurring_product_id', 'prod_recurring')
    checkout.update(mode='subscription', subscription='sub_example')
    assert hooks.receive_stripe_event(db, event()) == 'subscription_linked'
    purchase = db.query(BillingPurchase).one()
    assert purchase.subscription_id == 'sub_example' and purchase.status == 'processing'
    assert not purchase.fulfilled_at and db.get(User, 1).plan == UserPlan.free
    assert not db.query(BillingSubscription).count() and not hooks.record_product_event.called


def test_paid_event_with_prior_full_refund_never_grants_credits(db, monkeypatch):
    _, _, refunds = setup(db, monkeypatch)
    refunds.append(refund())
    assert hooks.receive_stripe_event(db, event()) == 'already_refunded'
    assert db.query(UsageLedger).count() == 0
    assert db.query(BillingPurchase).one().status == 'refunded'


def test_invoice_nested_subscription_is_retained_without_sensitive_fields(db, monkeypatch):
    setup(db, monkeypatch)
    invoice = event('invoice', 'invoice.paid')
    invoice['data']['object'] = {
        'id': 'in_example', 'object': 'invoice', 'customer': 'cus_test',
        'parent': {'subscription_details': {'subscription': 'sub_test'}}, 'hosted_invoice_url': 'sensitive',
    }
    handler = Mock(return_value='invoice_success')
    monkeypatch.setattr(hooks, 'process_recurring_event', handler)
    assert hooks.receive_stripe_event(db, invoice) == 'invoice_success'
    obj = handler.call_args.args[1]['data']['object']
    assert obj['customer'] == 'cus_test' and obj['subscription'] == 'sub_test'
    assert 'hosted_invoice_url' not in obj


def test_delivery_dedup_and_refund_with_usage_and_hold(db, monkeypatch):
    _, _, refunds = setup(db, monkeypatch)
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    assert hooks.receive_stripe_event(db, event()) == 'duplicate'
    assert hooks.receive_stripe_event(db, event('2', 'checkout.session.async_payment_succeeded')) == 'already_settled'
    assert hooks.record_credit_confirmed.call_count == hooks.record_product_event.call_count == 1
    assert db.query(UsageLedger).one().amount == -300
    assert 'sensitive' not in str(db.query(BillingWebhookEvent).first().payload_json)
    today = date.today()
    allocation = {'credit_allocation': {'version': 1, 'monthly': 0, 'purchased': 15}}
    db.add(UsageLedger(user_id=1, bill_date=today, amount=15, unit='credits',
                       usage_type='image_generation_credit', metadata_json=allocation))
    db.add(ImageGenerationTask(id=1, public_id='task', owner_user_id=1, intent='test',
                               prompt='test', prompt_hash='test', request_payload=allocation))
    hold = GenerationCreditReservation(user_id=1, generation_task_id=1, credits=15,
                                       bill_period_start=today, bill_period_end=today + timedelta(days=1))
    db.add(hold)
    db.commit()
    refunds.extend([refund(200), refund(230, 'failed', 're_two')])
    assert hooks.receive_stripe_event(db, event('3', 'refund.created')) == 'partial_refund_review'
    assert db.query(BillingPurchase).one().refunded_amount == 200
    refunds[1]['status'] = 'succeeded'
    for key in ('4', '5'):
        assert hooks.receive_stripe_event(db, event(key, 'refund.updated')) == 'refunded'
    assert db.query(BillingRefund).count() == 2
    from app.services.billing_reconciliation import build_billing_reconciliation
    report = build_billing_reconciliation(db.query(BillingWebhookEvent).all(), [], test_mode=True)
    assert report['unique_payment_transactions'] == 1
    assert report['fully_refunded_transactions'] == 1
    assert report['currency_totals']['USD']['known_gross_cents'] == 430
    assert report['currency_totals']['USD']['known_refunded_cents'] == 430
    assert report['currency_totals']['USD']['tax_unknown_transactions'] == 1
    assert db.query(UsageLedger).filter_by(billing_action='refund').one().amount == 285
    hold.status = 'released'
    db.commit()
    assert hooks.generation_credit_balance_snapshot(db, db.get(User, 1))['purchased_remaining'] == 0


def test_refund_before_payment_no_grant(db, monkeypatch):
    _, _, refunds = setup(db, monkeypatch, 'pro_pass')
    refunds.append(refund())
    assert hooks.receive_stripe_event(db, event('2', 'refund.created')) == 'refunded'
    assert hooks.receive_stripe_event(db, event()) == 'already_settled'
    assert not db.query(BillingSubscription).count()
    assert not db.query(BillingPurchase).one().fulfilled_at


def test_pass_delayed_payment_and_refund_preserve_other_entitlements(db, monkeypatch):
    checkout, _, refunds = setup(db, monkeypatch, 'pro_pass')
    checkout['payment_status'] = 'unpaid'
    assert hooks.receive_stripe_event(db, event()) == 'payment_pending'
    assert db.get(User, 1).plan == UserPlan.free
    checkout['payment_status'] = 'paid'
    assert hooks.receive_stripe_event(db, event('2', 'checkout.session.async_payment_succeeded')) == 'fulfilled'
    assert db.get(User, 1).plan == UserPlan.pro
    assert db.query(BillingSubscription).one().ends_at - db.query(BillingPurchase).one().fulfilled_at == timedelta(days=30)
    db.add(BillingSubscription(provider='activation_code', user_id=1, status='active'))
    db.commit()
    refunds.append(refund())
    assert hooks.receive_stripe_event(db, event('3', 'refund.updated')) == 'refunded'
    assert db.get(User, 1).plan == UserPlan.pro
    assert db.query(BillingSubscription).filter_by(provider='stripe').one().status == 'refunded'


def test_unmapped_purchase_is_durable_and_retryable(db, monkeypatch):
    checkout, intent, _ = setup(db, monkeypatch)
    for target, key, value in (
        (checkout, 'customer', 'cus_unknown'),
        (checkout, 'managed_payments', {'enabled': False}),
        (checkout, 'client_reference_id', 'unknown'),
        (checkout['line_items']['data'][0], 'amount_total', 1),
        (intent, 'amount_received', 20),
        (checkout['line_items']['data'][0]['price'], 'id', 'price_other'),
        (checkout['line_items']['data'][0]['price'], 'product', 'prod_pro_pass'),
    ):
        original = target[key]
        target[key] = value
        with pytest.raises(HTTPException) as exc:
            hooks.receive_stripe_event(db, event())
        assert exc.value.status_code == 503
        assert db.query(BillingWebhookEvent).one().processed_at is None
        assert not db.query(UsageLedger).count()
        target[key] = original
    hooks.record_credit_confirmed.side_effect = RuntimeError('transaction interrupted')
    with pytest.raises(HTTPException):
        hooks.receive_stripe_event(db, event())
    assert not db.query(UsageLedger).count()
    hooks.record_credit_confirmed.side_effect = None
    assert hooks.replay_stripe_event(db, 'evt_1') == 'fulfilled'
    assert db.query(UsageLedger).count() == 1


def setup_wallet(db, monkeypatch, method, sku, country='CN'):
    session, intent, refunds = setup(db, monkeypatch, sku)
    order = db.query(BillingPurchase).one()
    order.checkout_method, order.amount_total, order.currency = method, 2800, 'cny'
    db.commit()
    for obj in (session, intent):
        obj.update(currency='cny', payment_method_types=[method])
        obj['metadata']['checkout_method'] = method
    session.update(amount_subtotal=2800, amount_total=2800, managed_payments={'enabled': False},
                   customer_details={'address': {'country': country}}, total_details={'amount_tax': 0})
    line = session['line_items']['data'][0]
    line.update(amount_subtotal=2800, amount_total=2800, currency='cny')
    line['price'].update(currency='cny', unit_amount=2800)
    intent.update(amount_received=2800, amount=2800)
    return session, intent, refunds


@pytest.mark.parametrize('method,sku,country', [
    ('alipay', 'pro_pass', 'CN'), ('wechat_pay', 'image_credits_300', 'JP'),
])
def test_wallet_paid_once_refundable_after_new_checkout_disabled(db, monkeypatch, method, sku, country):
    from app.services.billing_reconciliation import build_billing_reconciliation

    session, _, refunds = setup_wallet(db, monkeypatch, method, sku, country)
    monkeypatch.setattr(settings, 'stripe_checkout_enabled', False)
    session['payment_status'] = 'unpaid'
    assert hooks.receive_stripe_event(db, event()) == 'payment_pending'
    session['payment_status'] = 'paid'
    paid = event('2', 'checkout.session.async_payment_succeeded')
    assert hooks.receive_stripe_event(db, paid) == 'fulfilled'
    assert hooks.receive_stripe_event(db, paid) == 'duplicate'
    row = db.query(BillingWebhookEvent).filter_by(outcome='fulfilled').one()
    fact = row.payload_json['payment_fact']
    assert fact['wallet_country_review'] == (country != 'CN')
    assert fact['tax'] is None and fact['checkout_method'] == method
    assert db.query(BillingPurchase).one().fulfilled_at
    refunds.append(dict(refund(2800), currency='cny'))
    assert hooks.receive_stripe_event(db, event('3', 'refund.updated')) == 'refunded'
    assert db.query(BillingPurchase).one().refunded_amount == 2800
    report = build_billing_reconciliation(db.query(BillingWebhookEvent).all(), [], test_mode=True)
    assert report['by_provider']['stripe']['direct_wallet_totals_cny'] == {
        method: {'paid_orders': 1, 'gross_fen': 2800, 'refunded_fen': 2800},
    }
    assert report['currency_totals']['CNY']['known_gross_cents'] == 2800
    assert report['currency_totals']['CNY']['tax_unknown_transactions'] == 1


@pytest.mark.parametrize('mismatch', ['managed', 'card', 'method', 'intent', 'price', 'currency', 'amount'])
def test_wallet_refuses_to_grant_on_cross_channel_or_mismatched_amount(db, monkeypatch, mismatch):
    session, intent, _ = setup_wallet(db, monkeypatch, 'wechat_pay', 'pro_pass')
    if mismatch == 'managed':
        session['managed_payments']['enabled'] = True
    elif mismatch == 'card':
        session['payment_method_types'].append('card')
    elif mismatch == 'method':
        session['metadata']['checkout_method'] = 'alipay'
    elif mismatch == 'intent':
        intent['payment_method_types'] = ['card']
    elif mismatch == 'price':
        session['line_items']['data'][0]['price']['unit_amount'] = 1
    elif mismatch == 'currency':
        session['currency'] = 'usd'
    else:
        session['amount_total'] = 1
    with pytest.raises(HTTPException) as exc:
        hooks.receive_stripe_event(db, event())
    assert exc.value.status_code == 503
    assert not db.query(BillingPurchase).one().fulfilled_at
    assert db.query(BillingWebhookEvent).one().outcome == 'pending'


def test_pending_wallet_refund_explains_charge_but_only_success_reverses_credits(db, monkeypatch):
    from app.services.billing_monitoring import billing_exceptions
    from datetime import datetime, timezone

    _, _, refunds = setup_wallet(db, monkeypatch, 'wechat_pay', 'image_credits_300')
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    refunds.append(dict(refund(2800, status='pending'), currency='cny'))
    charge = event('2', 'charge.refunded')
    charge['data']['object'] = dict(id='ch_test', object='charge', payment_intent='pi_test', amount_refunded=2800)
    assert hooks.receive_stripe_event(db, charge) == 'refund_not_settled'
    assert db.query(BillingPurchase).one().refunded_amount == 0
    assert db.query(UsageLedger).count() == 1

    def pending():
        now = datetime.now(timezone.utc)
        return billing_exceptions(db, now=now, start=now - timedelta(days=1), end=now)['pending_wallet_refunds']

    assert pending()['count'] == 1
    assert hooks.receive_stripe_event(db, event('3', 'refund.created')) == 'refund_not_settled'
    assert pending()['count'] == 1 and pending()['oldest_seconds'] is not None
    refunds[0]['status'] = 'succeeded'
    assert hooks.receive_stripe_event(db, event('4', 'refund.updated')) == 'refunded'
    assert hooks.receive_stripe_event(db, event('5', 'charge.refund.updated')) == 'refunded'
    assert pending()['count'] == 0
    assert db.query(BillingPurchase).one().refunded_amount == 2800
    assert db.query(UsageLedger).count() == 2


@pytest.mark.parametrize('status,amount', [('pending', 1), ('failed', 2800), ('pending', 2801)])
def test_wallet_unexplained_charge_remains_retryable(db, monkeypatch, status, amount):
    _, _, refunds = setup_wallet(db, monkeypatch, 'alipay', 'pro_pass')
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    refunds.append(dict(refund(amount, status=status), currency='cny'))
    charge = event('2', 'charge.refunded')
    charge['data']['object'] = dict(id='ch_test', object='charge', payment_intent='pi_test', amount_refunded=2800)
    with pytest.raises(HTTPException) as exc:
        hooks.receive_stripe_event(db, charge)
    assert exc.value.status_code == 503
    assert db.query(BillingPurchase).one().refunded_amount == 0
    assert db.get(User, 1).plan == UserPlan.pro


@pytest.mark.parametrize('sku', ['recurring', 'pro_pass', 'image_credits_300'])
def test_verified_expiry_only_releases_unpaid_pending_checkout(db, monkeypatch, sku):
    session, _, _ = setup(db, monkeypatch, sku)
    session.update(status='expired', payment_status='unpaid', mode='subscription' if sku == 'recurring' else 'payment')
    evt = event('expired', 'checkout.session.expired')
    assert hooks.receive_stripe_event(db, evt) == 'checkout_expired'
    assert hooks.receive_stripe_event(db, evt) == 'duplicate'
    assert db.query(BillingPurchase).one().status == 'expired'
    assert not db.query(UsageLedger).count()


def test_expired_event_cannot_undo_paid_checkout(db, monkeypatch):
    session, _, _ = setup(db, monkeypatch)
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    assert hooks.receive_stripe_event(db, event('stale', 'checkout.session.expired')) == 'ignored_checkout_expiry'
    order = db.query(BillingPurchase).one()
    assert order.status == 'paid'
    assert db.query(UsageLedger).count() == 1


@pytest.mark.parametrize('sku', ['pro_pass', 'image_credits_300'])
def test_verified_refund_reversal_is_durable_review_not_another_grant(db, monkeypatch, sku):
    from app.services.billing_reconciliation import build_billing_reconciliation

    _, _, refunds = setup(db, monkeypatch, sku)
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    refunds.append(refund())
    assert hooks.receive_stripe_event(db, event('2', 'refund.created')) == 'refunded'
    refunds[0]['status'] = 'failed'
    failed = event('3', 'refund.failed')
    assert hooks.receive_stripe_event(db, failed) == 'refund_reversed_manual_review'
    assert hooks.receive_stripe_event(db, failed) == 'duplicate'
    assert hooks.receive_stripe_event(db, event('4', 'refund.updated')) == 'refund_reversed_manual_review'
    order = db.query(BillingPurchase).one()
    assert order.status == 'refund_review' and order.refunded_amount == 0
    assert db.query(BillingRefund).one().status == 'failed'
    assert not db.query(BillingWebhookEvent).filter_by(processed_at=None).count()
    report = build_billing_reconciliation(db.query(BillingWebhookEvent).order_by(BillingWebhookEvent.id.desc()).all(),
                                          [], test_mode=True)
    assert report['fully_refunded_transactions'] == 0
    assert report['currency_totals']['USD']['known_refunded_cents'] == 0
    refunds.append(refund(rid='re_retry'))
    retry = event('5', 'refund.updated')
    retry['data']['object']['id'] = 're_retry'
    assert hooks.receive_stripe_event(db, retry) == 'refunded'
    assert order.status == 'refunded' and order.refunded_amount == 430
    assert db.query(UsageLedger).count() == (2 if sku == 'image_credits_300' else 0)
    assert db.get(User, 1).plan == UserPlan.free


def test_missing_refund_evidence_cannot_reverse_an_existing_refund(db, monkeypatch):
    _, _, refunds = setup(db, monkeypatch)
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    refunds.append(refund())
    assert hooks.receive_stripe_event(db, event('2', 'refund.created')) == 'refunded'
    refunds[:] = [refund(status='failed', rid='unrelated')]
    failed = event('3', 'refund.failed')
    failed['data']['object']['id'] = 'unrelated'
    with pytest.raises(HTTPException):
        hooks.receive_stripe_event(db, failed)
    assert db.query(BillingPurchase).one().status == 'refunded'


def test_processing_order_survives_expiry_and_expiry_is_owner_bound(db, monkeypatch):
    session, _, _ = setup(db, monkeypatch)
    order = db.query(BillingPurchase).one()
    order.status = 'processing'
    db.commit()
    session.update(status='expired', payment_status='unpaid')
    assert hooks.receive_stripe_event(db, event('a', 'checkout.session.expired')) == 'ignored_checkout_expiry'
    assert order.status == 'processing'
    session['customer'] = 'cus_other'
    with pytest.raises(HTTPException):
        hooks.receive_stripe_event(db, event('b', 'checkout.session.expired'))
    assert order.status == 'processing'


def test_verified_session_can_recover_a_lost_create_response(db, monkeypatch):
    setup(db, monkeypatch)
    order = db.query(BillingPurchase).one()
    order.provider_session_id = None
    db.commit()
    assert hooks.receive_stripe_event(db, event()) == 'fulfilled'
    assert order.provider_session_id == 'cs_test' and db.query(UsageLedger).count() == 1


def test_deleted_account_one_time_payment_requires_review_without_a_grant(db, monkeypatch):
    from app.db.models import UserStatus

    setup(db, monkeypatch)
    db.get(User, 1).status = UserStatus.deleted
    db.commit()
    assert hooks.receive_stripe_event(db, event()) == 'deleted_user_payment_review'
    assert not db.query(UsageLedger).count()
    assert not db.query(BillingPurchase).one().fulfilled_at
    assert db.query(BillingWebhookEvent).one().payload_json['payment_fact']['amount'] == 430
