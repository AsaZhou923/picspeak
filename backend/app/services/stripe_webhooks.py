"""Direct-account Stripe snapshot events. Never fulfill from browser return parameters."""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import re
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import api_error
from app.db.models import (
    BillingCustomerLink, BillingPurchase, BillingRefund, BillingSubscription, BillingWebhookEvent,
    UsageLedger, User, UserPlan, UserStatus,
)
from app.services.billing_access import stripe_mode_allowed, sync_user_billing_plan
from app.services.generation_credit_reservations import PURCHASED_BALANCE_VERSION, generation_credit_balance_snapshot
from app.services.notification_events import record_credit_confirmed, record_subscription_changed
from app.services.product_analytics import record_product_event
from app.services.stripe_billing import StripeBillingError, can_expire_purchase, checkout_matches, stripe_request
from app.services.stripe_recurring import INVOICE_LIFECYCLE, process_recurring_event, process_recurring_refund


logger = logging.getLogger(__name__)
_ONE_TIME = {'pro_pass', 'image_credits_300'}
_CHECKOUT = {'checkout.session.completed', 'checkout.session.async_payment_succeeded',
             'checkout.session.async_payment_failed', 'checkout.session.expired'}
_RECURRING = {'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
              'invoice.paid', 'invoice.payment_failed', 'invoice.payment_action_required'} | INVOICE_LIFECYCLE
_REFUNDS = {'refund.created', 'refund.updated', 'refund.failed', 'charge.refunded', 'charge.refund.updated'}


def _require(condition: object) -> None:
    if not condition:
        raise StripeBillingError('Stripe purchase needs reconciliation')


def _in_scope(event: dict) -> bool:
    return (
        settings.stripe_webhook_enabled
        and bool(settings.stripe_account_id)
        and stripe_mode_allowed()
        and event.get('livemode') is (not settings.stripe_test_mode)
        and event.get('account', settings.stripe_account_id) == settings.stripe_account_id
        and not event.get('context')
    )


def verify_stripe_webhook(body: bytes, header: str) -> dict:
    """Verify raw bytes before parsing. During secret rotation there can be several v1 signatures."""
    if not settings.stripe_webhook_enabled or not settings.stripe_webhook_secret:
        raise api_error(503, 'STRIPE_WEBHOOK_DISABLED', 'Stripe webhook unavailable')
    invalid = api_error(400, 'STRIPE_WEBHOOK_INVALID', 'Invalid Stripe event')
    parts = [part.strip().partition('=') for part in header.split(',')]
    stamps = [v for k, _, v in parts if k == 't']
    if len(stamps) != 1 or not re.fullmatch('[0-9]{1,12}', stamps[0]) or abs(time.time() - int(stamps[0])) > 300:
        raise invalid
    expected = hmac.digest(settings.stripe_webhook_secret.encode(), stamps[0].encode() + b'.' + body, 'sha256').hex()
    if not any(hmac.compare_digest(expected, v) for k, _, v in parts if k == 'v1' and v.isascii()):
        raise invalid
    try:
        event = json.loads(body)
        resource = event['data']['object']
        if (not isinstance(resource, dict) or not isinstance(resource.get('id'), str)
                or not isinstance(event['id'], str) or not event['id'].startswith('evt_')
                or not isinstance(event['type'], str) or not _in_scope(event)):
            raise invalid
    except (ValueError, KeyError, TypeError) as exc:
        raise invalid from exc
    return event


def _receipt_payload(event: dict) -> dict:
    # Only identifiers and settlement hints for investigating pending receipts;
    # don't keep card details, payer addresses, or invoice and checkout URLs.
    obj = event['data']['object']
    fields = ('id', 'object', 'status', 'amount', 'currency', 'amount_refunded',
              'payment_status', 'amount_total', 'amount_paid', 'billing_reason')
    resource = {k: obj[k] for k in fields if k in obj}
    for field in ('customer', 'payment_intent', 'charge', 'subscription'):
        value = obj.get(field)
        resource[field] = value.get('id') if isinstance(value, dict) else value
    parent = obj.get('parent')
    details = (parent.get('subscription_details') or {}) if isinstance(parent, dict) else {}
    if details.get('subscription'):
        sub = details['subscription']
        resource['subscription'] = sub.get('id') if isinstance(sub, dict) else sub
    payload = {k: event[k] for k in ('id', 'type', 'livemode', 'account', 'created') if k in event}
    return {**payload, 'data': {'object': resource}}


def receive_stripe_event(db: Session, event: dict) -> str:
    """Independently commit the inbox entry so a failed delivery can be replayed."""
    _require(_in_scope(event))
    account = settings.stripe_account_id
    key = f"{account}:{event['livemode']}:{event['id']}"
    resource = event['data']['object']
    receipt = BillingWebhookEvent(
        provider='stripe', account_id=account, test_mode=settings.stripe_test_mode,
        provider_event_id=event['id'], event_hash=hashlib.sha256(key.encode()).hexdigest(),
        event_name=event['type'], payload_json=_receipt_payload(event), resource_id=resource['id'],
        resource_type=resource.get('object'), outcome='pending',
    )
    db.add(receipt)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if not db.query(BillingWebhookEvent.id).filter_by(
            provider='stripe', account_id=account, test_mode=settings.stripe_test_mode, provider_event_id=event['id'],
        ).first():
            raise
    return replay_stripe_event(db, event['id'])


def replay_stripe_event(db: Session, event_id: str) -> str:
    """Only accept previously signed, persisted events for the configured environment."""
    stage = 'receipt'
    receipt_id = None
    try:
        receipt = db.query(BillingWebhookEvent).filter_by(
            provider='stripe', account_id=settings.stripe_account_id, test_mode=settings.stripe_test_mode,
            provider_event_id=event_id,
        ).with_for_update().populate_existing().one()
        receipt_id = receipt.id
        event = receipt.payload_json
        _require(_in_scope(event))
        if receipt.processed_at is not None:
            db.commit()
            return 'duplicate'
        # A direct-account Event usually omits account. Check the API key's identity too.
        stage = 'account'
        _require(stripe_request('GET', '/account')['id'] == receipt.account_id)
        name = receipt.event_name
        stage = name if name in _CHECKOUT | _RECURRING | _REFUNDS else 'other'
        if name in _CHECKOUT:
            outcome = _checkout(db, receipt)
        elif name in _RECURRING:
            outcome = process_recurring_event(db, event, receipt=receipt)
        elif name in _REFUNDS:
            outcome = _refund(db, receipt)
        elif name in {'charge.dispute.created', 'charge.dispute.closed'}:
            outcome = 'dispute_manual_review'
        else:
            outcome = 'ignored_event'
        receipt.outcome = outcome
        receipt.processed_at = datetime.now(timezone.utc)
        stage = 'commit'
        db.commit()
        return outcome
    except Exception as exc:
        db.rollback()
        category = exc.category if isinstance(exc, StripeBillingError) else type(exc).__name__
        logger.warning('Stripe webhook pending receipt=%s stage=%s category=%s', receipt_id, stage, category)
        # Leave the receipt pending and ask Stripe to retry. Never echo provider data.
        raise api_error(503, 'STRIPE_WEBHOOK_PENDING', 'Stripe event pending reconciliation') from None


def _lock_purchase(db: Session, receipt: BillingWebhookEvent, source: dict) -> tuple[BillingPurchase, User]:
    metadata = source.get('metadata') or {}
    _require(metadata.get('purchase_id') and metadata.get('user_public_id') and source.get('customer'))
    user = db.query(User).filter_by(public_id=metadata['user_public_id']).with_for_update().populate_existing().one()
    scope = dict(provider='stripe', account_id=receipt.account_id, test_mode=receipt.test_mode,
                 user_id=user.id, customer_id=source['customer'])
    db.query(BillingCustomerLink).filter_by(**scope).one()
    purchase = db.query(BillingPurchase).filter_by(
        **scope, public_id=metadata['purchase_id'], sku=metadata['sku'],
    ).with_for_update().populate_existing().one()
    receipt.user_id = user.id
    return purchase, user


def _checkout(db: Session, receipt: BillingWebhookEvent) -> str:
    sid = receipt.resource_id
    _require(re.fullmatch(r'cs_[a-zA-Z0-9_]+', sid))
    session = stripe_request('GET', f'/checkout/sessions/{sid}', params={'expand[]': 'line_items'})
    _require(session['id'] == sid and session['livemode'] is (not receipt.test_mode))
    expired_event = receipt.event_name == 'checkout.session.expired'
    if expired_event and not (session.get('metadata') or {}).get('purchase_id'):
        return 'ignored_checkout_expiry'
    purchase, user = _lock_purchase(db, receipt, session)
    _require(purchase.sku in _ONE_TIME | {'recurring'} and checkout_matches(purchase, session))
    wallet = purchase.checkout_method != 'managed'
    # A verified event can arrive after losing the session-create response.
    # Both the metadata and the client reference must bind to this same order.
    if purchase.provider_session_id is None and purchase.status == 'pending':
        purchase.provider_session_id = sid
    _require(purchase.provider_session_id == sid)
    if expired_event:
        if can_expire_purchase(purchase) and session['status'] == 'expired' and session['payment_status'] == 'unpaid':
            purchase.status = 'expired'
            return 'checkout_expired'
        return 'ignored_checkout_expiry'
    items = session['line_items']
    _require(not items['has_more'] and len(items['data']) == 1)
    line = items['data'][0]
    price = line['price']
    _require(line['quantity'] == 1 and price['id'] == purchase.price_id
             and purchase.product_id and price['product'] == purchase.product_id
             and price['currency'] == ('cny' if wallet else 'usd')
             and price['unit_amount'] == (purchase.amount_total if wallet else 399)
             and line['amount_subtotal'] == session['amount_subtotal'] and session['amount_subtotal'] > 0
             and line['currency'] == session['currency'])
    if purchase.sku == 'recurring':
        _require(session['mode'] == 'subscription'
                 and session.get('subscription') and purchase.subscription_id in (None, session['subscription']))
        purchase.subscription_id = session['subscription']
        if purchase.status == 'pending':
            purchase.status = 'processing'
        return 'subscription_linked'
    _require(session['mode'] == 'payment' and line['amount_total'] == session['amount_total']
             and (session['currency'] != price['currency'] or session['amount_subtotal'] == price['unit_amount']))
    if purchase.status == 'refund_review':
        return 'refund_reversed_manual_review'
    if purchase.refunded_at or purchase.fulfilled_at:
        return 'already_settled'
    if session['payment_status'] != 'paid':
        if receipt.event_name == 'checkout.session.async_payment_failed':
            purchase.status = 'failed'
        elif purchase.status == 'pending':
            purchase.status = 'processing'
        return 'payment_pending' if purchase.status != 'failed' else 'payment_failed'
    _require(session['status'] == 'complete' and user.plan != UserPlan.guest
             and user.status in (UserStatus.active, UserStatus.deleted))
    intent = _intent(session['payment_intent'], receipt)
    _require(all(intent['metadata'].get(k) == session['metadata'][k]
                 for k in ('user_public_id', 'purchase_id', 'sku')) and intent['customer'] == session['customer']
             and intent['amount_received'] == session['amount_total'] and intent['currency'] == session['currency'])
    _bind_payment(purchase, intent)
    # A refund can predate both checkout delivery and our refund webhook.
    refunded = _sync_refunds(db, purchase, user)
    _payment_fact(receipt, purchase, session)
    if refunded:
        return 'already_refunded'
    if user.status == UserStatus.deleted:
        purchase.status = 'payment_review'
        return 'deleted_user_payment_review'
    now = datetime.now(timezone.utc)
    purchase.fulfilled_at = now
    purchase.status = 'paid'
    if purchase.sku == 'image_credits_300':
        _credit_entry(db, purchase, user, refund=False)
    else:
        ends = now + timedelta(days=30)
        db.add(BillingSubscription(
            provider='stripe', store_id=purchase.account_id, test_mode=purchase.test_mode,
            user_id=user.id, provider_customer_id=purchase.customer_id, provider_order_id=sid,
            purchase_kind='pro_pass', billing_owner='stripe', variant_id=purchase.price_id,
            product_name='PicSpeak Pro', variant_name='30-day Pro', status='active', cancelled=True,
            ends_at=ends, paid_through=ends, last_event_name=receipt.event_name, last_event_at=now,
        ))
        db.flush()
        sync_user_billing_plan(db, user)
        record_subscription_changed(db, user, subscription_id=sid, status='active', version='paid')
    record_product_event(db, event_name='paid_success', user_public_id=user.public_id, plan=user.plan.value,
                         source='checkout', page_path='/billing/webhooks/stripe',
                         metadata={'provider': 'stripe', 'kind': purchase.sku, 'order_id': sid})
    return 'fulfilled'


def _intent(intent_id: str, receipt: BillingWebhookEvent) -> dict:
    _require(re.fullmatch(r'pi_[a-zA-Z0-9_]+', intent_id))
    intent = stripe_request('GET', f'/payment_intents/{intent_id}')
    _require(intent['id'] == intent_id and intent['livemode'] is (not receipt.test_mode))
    return intent


def _bind_payment(purchase: BillingPurchase, intent: dict) -> None:
    _require(purchase.payment_intent_id in (None, intent['id']) and intent['status'] == 'succeeded'
             and intent['amount_received'] == intent['amount'] and intent['amount_received'] > 0)
    if purchase.checkout_method != 'managed':
        _require(purchase.checkout_method in ('alipay', 'wechat_pay') and purchase.sku in _ONE_TIME
                 and intent['metadata'].get('checkout_method') == purchase.checkout_method
                 and intent.get('payment_method_types') == [purchase.checkout_method]
                 and intent['amount'] == purchase.amount_total and intent['currency'] == purchase.currency == 'cny')
    purchase.payment_intent_id = intent['id']
    purchase.amount_total = intent['amount_received']
    purchase.currency = intent['currency']


def _payment_fact(receipt: BillingWebhookEvent, purchase: BillingPurchase, session: dict | None = None) -> None:
    # Only capture after verifying the customer's payment intent. An observed
    # refund balance is cumulative, never an incremental sale or refund.
    if session is None and not purchase.refunded_amount and purchase.status != 'refund_review':
        return
    wallet = purchase.checkout_method != 'managed'
    country = (((session or {}).get('customer_details') or {}).get('address') or {}).get('country')
    # A mismatch after capture is an operator review. Never silently discard
    # a paid order, or treat zero Stripe-collected tax as an exemption.
    receipt.payload_json = {**receipt.payload_json, 'payment_fact': {
        'kind': 'image_credit_pack' if purchase.sku == 'image_credits_300' else 'pro_pass',
        'resource_id': purchase.payment_intent_id, 'currency': purchase.currency,
        'checkout_method': purchase.checkout_method,
        'refund_review': purchase.status == 'refund_review',
        'wallet_country_review': bool(wallet and session and country != 'CN'),
        'amount': purchase.amount_total,
        'tax': None if wallet else ((session or {}).get('total_details') or {}).get('amount_tax'),
        'refunded_amount': purchase.refunded_amount, 'paid': session is not None,
    }}


def _refund(db: Session, receipt: BillingWebhookEvent) -> str:
    event = receipt.payload_json
    obj = event['data']['object']
    if not obj.get('payment_intent'):
        return process_recurring_refund(db, event, receipt=receipt)
    intent = _intent(obj['payment_intent'], receipt)
    if (intent.get('metadata') or {}).get('sku') not in _ONE_TIME:
        return process_recurring_refund(db, event, receipt=receipt)
    purchase, user = _lock_purchase(db, receipt, intent)
    _bind_payment(purchase, intent)
    expected = obj['id'] if obj['object'] == 'refund' else None
    refunded = _sync_refunds(
        db, purchase, user, expected=expected,
        charge_total=obj['amount_refunded'] if obj['object'] == 'charge' else 0,
    )
    _payment_fact(receipt, purchase)
    if refunded:
        return 'refunded'
    if purchase.status == 'refund_review':
        return 'refund_reversed_manual_review'
    return 'partial_refund_review' if purchase.refunded_amount else 'refund_not_settled'


def _sync_refunds(
    db: Session, purchase: BillingPurchase, user: User, *, expected: str | None = None, charge_total: int = 0,
) -> bool:
    # Read the complete current list under the same user lock as fulfillment. A
    # failed or pending refund never contributes to the cumulative total.
    params = {'payment_intent': purchase.payment_intent_id, 'limit': 100}
    seen = set()
    total = pending = reversed_amount = failed_amount = 0
    previous = {r.provider_refund_id for r in db.query(BillingRefund).filter_by(
        purchase_id=purchase.id, status='succeeded',
    )}
    while True:
        page = stripe_request('GET', '/refunds', params=params)
        for row in page['data']:
            rid = row['id']
            _require(rid and rid not in seen and row['payment_intent'] == purchase.payment_intent_id
                     and row['currency'] == purchase.currency and row['amount'] > 0)
            seen.add(rid)
            refund = db.query(BillingRefund).filter_by(purchase_id=purchase.id, provider_refund_id=rid).one_or_none()
            if refund is None:
                refund = BillingRefund(purchase_id=purchase.id, provider_refund_id=rid, amount=row['amount'])
                db.add(refund)
            _require(refund.amount == row['amount'])
            if rid in previous and row['status'] != 'succeeded':
                _require(row['status'] == 'failed')
                reversed_amount += refund.amount
            refund.status = row['status']
            if refund.status == 'succeeded':
                total += row['amount']
            elif refund.status == 'failed':
                failed_amount += refund.amount
            elif refund.status == 'pending' and purchase.checkout_method in ('alipay', 'wechat_pay'):
                pending += row['amount']
        if not page['has_more']:
            break
        params['starting_after'] = page['data'][-1]['id']
    _require(expected is None or expected in seen)
    # A wallet charge can report a refund before Stripe confirms settlement.
    # Acknowledge only amounts explained by the retrieved list. Pending
    # amounts never revoke access or post a reversal to the ledger.
    _require(previous <= seen and total + pending <= purchase.amount_total)
    _require(purchase.refunded_amount <= total + reversed_amount)
    _require(0 <= charge_total <= purchase.amount_total)
    if charge_total > total + pending:
        _require(reversed_amount or purchase.status == 'refund_review')
        _require(charge_total <= total + pending + failed_amount)
    purchase.refunded_amount = total
    if total < purchase.amount_total:
        if reversed_amount:
            # A bank can return a previously successful refund. Preserve the
            # original reversal marker so a replacement refund cannot revoke
            # credits twice. Reinstating a spent pack or expired pass needs review.
            purchase.status = 'refund_review'
        return False
    purchase.status = 'refunded'
    if purchase.refunded_at is not None:
        return True
    purchase.refunded_at = datetime.now(timezone.utc)
    if not purchase.fulfilled_at:
        return True
    if purchase.sku == 'image_credits_300':
        _credit_entry(db, purchase, user, refund=True)
    else:
        sub = db.query(BillingSubscription).filter_by(
            provider='stripe', user_id=user.id, store_id=purchase.account_id, test_mode=purchase.test_mode,
            provider_order_id=purchase.provider_session_id, purchase_kind='pro_pass',
        ).with_for_update().one()
        sub.status = 'refunded'
        sub.ends_at = sub.paid_through = purchase.refunded_at
        db.flush()
        sync_user_billing_plan(db, user)
        record_subscription_changed(db, user, subscription_id=sub.provider_order_id, status='refunded', version='refunded')
    return True


def _credit_entry(db: Session, purchase: BillingPurchase, user: User, *, refund: bool) -> None:
    metadata = {'balance_version': PURCHASED_BALANCE_VERSION, 'grant_type': 'stripe_credit_pack',
                'order_id': purchase.provider_session_id, 'pack': purchase.sku, 'credits_granted': 300}
    amount = -300
    if refund:
        balance = generation_credit_balance_snapshot(db, user)
        # Held credits are unused, so releasing a hold cannot resurrect a refunded pack.
        amount = max(0, min(300, balance['purchased_total'] - balance['purchased_used']))
        metadata.update(grant_type='stripe_credit_pack_refund', credits_revoked=amount,
                        credit_allocation={'version': 1, 'monthly': 0, 'purchased': amount})
    entry = UsageLedger(
        user_id=user.id, usage_type='image_generation_credit', amount=amount, unit='credits',
        bill_date=datetime.now(timezone.utc).date(), metadata_json=metadata,
        billing_purchase_id=purchase.id, billing_action='refund' if refund else 'grant',
    )
    db.add(entry)
    db.flush()
    if not refund:
        record_credit_confirmed(db, user, grant_id=f'ledger_{entry.id}', credits=300)
