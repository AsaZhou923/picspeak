"""Opt-in concurrent deliveries against a migrated, loopback-only PostgreSQL test database."""
from __future__ import annotations

import hmac
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier
from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, make_url, text
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.db.models import BillingCustomerLink, BillingPurchase, BillingRefund, BillingWebhookEvent, UsageLedger, User
from app.services import stripe_webhooks as hooks


@pytest.fixture
def store(monkeypatch):
    raw = os.getenv('PICSPEAK_TEST_DATABASE_URL', '').strip()
    if not raw:
        pytest.skip('requires an explicitly supplied local PICSPEAK_TEST_DATABASE_URL')
    url = make_url(raw)
    if (url.drivername not in {'postgresql', 'postgresql+psycopg2'} or url.host not in {'localhost', '127.0.0.1', '::1'}
            or url.database != 'picspeak_test' or url.query or not url.port or os.getenv('PGHOSTADDR')):
        pytest.skip('requires loopback PostgreSQL picspeak_test without connection overrides')
    engine = create_engine(url, connect_args={'connect_timeout': 4, 'options': '-c statement_timeout=12000'})
    token = uuid4().hex
    account = 'acct_' + token
    customer = 'cus_' + token
    sku = 'image_credits_300'
    session_id = 'cs_' + token
    intent_id = 'pi_' + token
    price_id = 'price_' + token
    monkeypatch.setattr(settings, 'app_env', 'dev')
    monkeypatch.setattr(settings, 'stripe_account_id', account)
    monkeypatch.setattr(settings, 'stripe_webhook_enabled', True)
    monkeypatch.setattr(settings, 'stripe_webhook_secret', 'only-for-concurrency-test')
    monkeypatch.setattr(settings, 'stripe_test_mode', True)
    monkeypatch.setattr(settings, 'stripe_image_credits_300_price_id', price_id)
    monkeypatch.setattr(hooks, 'record_credit_confirmed', Mock())
    monkeypatch.setattr(hooks, 'record_product_event', Mock())
    with Session(engine) as db:
        assert db.scalar(text('select current_database()')) == 'picspeak_test'
        user = User(public_id='usr_' + token, username=token, email=token + '@example.invalid')
        db.add(user)
        db.flush()
        user_id = user.id
        scope = dict(provider='stripe', account_id=account, customer_id=customer, test_mode=True, user_id=user_id)
        db.add(BillingCustomerLink(**scope))
        purchase = BillingPurchase(**scope, public_id=token, sku=sku, price_id=price_id, product_id='prod_pack', provider_session_id=session_id,
                                   amount_total=399, currency='usd')
        db.add(purchase)
        db.flush()
        purchase_id = purchase.id
        db.commit()

    metadata = {'purchase_id': token, 'user_public_id': 'usr_' + token, 'sku': sku}
    line = dict(quantity=1, amount_total=399, amount_subtotal=399, currency='usd',
                price=dict(id=price_id, product='prod_pack', currency='usd', unit_amount=399))
    checkout = dict(id=session_id, mode='payment', livemode=False, customer=customer, metadata=metadata,
                    client_reference_id=token, managed_payments={'enabled': True}, status='complete',
                    currency='usd', amount_total=399, amount_subtotal=399, payment_status='paid',
                    payment_intent=intent_id, line_items=dict(data=[line], has_more=False))
    intent = dict(id=intent_id, livemode=False, metadata=metadata, customer=customer, amount=399,
                  amount_received=399, status='succeeded', currency='usd')
    refunds = []
    responses = {'/account': dict(id=account), '/checkout/sessions/' + session_id: checkout,
                 '/payment_intents/' + intent_id: intent, '/refunds': dict(data=refunds, has_more=False)}
    monkeypatch.setattr(hooks, 'stripe_request', lambda method, path, **kw: responses[path])
    try:
        yield engine, token, purchase_id, refunds
    finally:
        # Never truncate or recreate shared tables. Delete only this test's unique rows.
        with Session(engine) as db:
            db.query(BillingWebhookEvent).filter_by(provider='stripe', account_id=account).delete()
            db.query(BillingRefund).filter_by(purchase_id=purchase_id).delete()
            db.query(UsageLedger).filter_by(user_id=user_id, billing_purchase_id=purchase_id).delete()
            db.query(BillingPurchase).filter_by(id=purchase_id, account_id=account).delete()
            db.query(BillingCustomerLink).filter_by(**scope).delete()
            db.query(User).filter_by(id=user_id, public_id='usr_' + token).delete()
            db.commit()
        engine.dispose()


def deliver(store, key, name, gate=None):
    engine, token, _, _ = store
    obj = dict(object='checkout.session', id='cs_' + token)
    if name.startswith('refund.'):
        obj = dict(object='refund', id='re_' + token, payment_intent='pi_' + token)
    data = dict(id=f'evt_{token}_{key}', type=name, livemode=False, data={'object': obj})
    raw = json.dumps(data).encode()
    timestamp = str(int(time.time()))
    signature = hmac.digest(b'only-for-concurrency-test', timestamp.encode() + b'.' + raw, 'sha256').hex()
    event = hooks.verify_stripe_webhook(raw, f't={timestamp},v1={signature}')
    with Session(engine) as db:
        db.connection()  # Hold distinct connections before releasing the contenders.
        if gate is not None:
            gate.wait(timeout=10)
        return hooks.receive_stripe_event(db, event)


def race(store, *events):
    gate = Barrier(len(events))
    with ThreadPoolExecutor(max_workers=len(events)) as pool:
        jobs = [pool.submit(deliver, store, key, name, gate) for key, name in events]
        return sorted(job.result(timeout=30) for job in jobs)


def test_concurrent_signed_deliveries_and_refunds(store):
    engine, token, purchase_id, refunds = store
    paid = ('a', 'checkout.session.completed')
    async_paid = ('b', 'checkout.session.async_payment_succeeded')
    assert race(store, paid, paid, async_paid, async_paid) == ['already_settled', 'duplicate', 'duplicate', 'fulfilled']
    assert hooks.record_product_event.call_count == hooks.record_credit_confirmed.call_count == 1
    with Session(engine) as db:
        assert db.get(BillingPurchase, purchase_id).status == 'paid'
        assert db.query(UsageLedger).filter_by(billing_purchase_id=purchase_id).one().amount == -300
    refunds.append(dict(id='re_' + token, payment_intent='pi_' + token, amount=399, currency='usd', status='succeeded'))
    refund = ('c', 'refund.created')
    assert race(store, refund, refund, ('d', 'refund.updated'), ('e', paid[1])) == [
        'already_settled', 'duplicate', 'refunded', 'refunded',
    ]
    with Session(engine) as db:
        assert db.get(BillingPurchase, purchase_id).status == 'refunded'
        assert db.query(BillingRefund).filter_by(purchase_id=purchase_id).one().amount == 399
        ledger = db.query(UsageLedger).filter_by(billing_purchase_id=purchase_id).all()
        assert sorted((row.billing_action, row.amount) for row in ledger) == [('grant', -300), ('refund', 300)]
        events = db.query(BillingWebhookEvent).filter_by(account_id='acct_' + token).all()
        assert len(events) == 5 and all(row.processed_at for row in events)


def test_failed_transaction_can_be_replayed_concurrently(store):
    engine, token, purchase_id, _ = store
    paid = ('a', 'checkout.session.completed')
    hooks.record_credit_confirmed.side_effect = RuntimeError('after ledger flush')
    with pytest.raises(HTTPException) as failed:
        deliver(store, *paid)
    assert failed.value.status_code == 503
    with Session(engine) as db:
        assert db.get(BillingPurchase, purchase_id).fulfilled_at is None
        assert db.query(UsageLedger).filter_by(billing_purchase_id=purchase_id).count() == 0
        assert db.query(BillingWebhookEvent).filter_by(account_id='acct_' + token).one().processed_at is None
    hooks.record_credit_confirmed.side_effect = None
    assert race(store, paid, paid) == ['duplicate', 'fulfilled']
    with Session(engine) as db:
        assert db.query(UsageLedger).filter_by(billing_purchase_id=purchase_id).one().amount == -300
        assert db.query(BillingWebhookEvent).filter_by(account_id='acct_' + token).one().outcome == 'fulfilled'


def test_concurrent_reversal_records_one_review_state_without_regranting(store):
    engine, token, purchase_id, refunds = store
    assert deliver(store, 'start', 'checkout.session.completed') == 'fulfilled'
    refunds.append(dict(id='re_' + token, payment_intent='pi_' + token, amount=399, currency='usd', status='succeeded'))
    assert deliver(store, 'first', 'refund.created') == 'refunded'
    refunds[0]['status'] = 'failed'
    assert race(store, ('f', 'refund.failed'), ('g', 'refund.updated'), ('f', 'refund.failed')) == [
        'duplicate', 'refund_reversed_manual_review', 'refund_reversed_manual_review',
    ]
    with Session(engine) as db:
        order = db.get(BillingPurchase, purchase_id)
        assert order.status == 'refund_review' and order.refunded_amount == 0
        assert db.query(UsageLedger).filter_by(billing_purchase_id=purchase_id).count() == 2
