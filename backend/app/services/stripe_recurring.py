"""Project verified Stripe subscription events onto local billing state.

The receipt handler owns the transaction. Fetch the current subscription
under the user's lock so a delayed delivery can't restore a stale snapshot.
"""

from __future__ import annotations

import re
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import (
    BillingCustomerLink, BillingMigrationLink, BillingPurchase, BillingSubscription, BillingWebhookEvent,
    User, UserPlan, UserStatus,
)
from app.services.billing_access import _coerce_utc, sync_user_billing_plan
from app.services.notification_events import record_subscription_changed
from app.services.product_analytics import record_product_event
from app.services.stripe_billing import StripeBillingError, stripe_request


INVOICE_LIFECYCLE = {
    'invoice.created', 'invoice.finalized', 'invoice.voided',
    'invoice.marked_uncollectible', 'invoice.finalization_failed',
}


def _id(value) -> str:
    return str((value.get('id') if isinstance(value, dict) else value) or '')


def _time(value) -> datetime | None:
    return datetime.fromtimestamp(value, tz=timezone.utc) if type(value) is int and value > 0 else None


def _get(resource: str, identifier: str) -> dict:
    if not re.fullmatch(r'[a-zA-Z0-9_]+', identifier):
        raise StripeBillingError('Invalid Stripe billing reference')
    data = stripe_request('GET', f'/{resource}/{identifier}')
    if data.get('id') != identifier or data.get('livemode') is not (not settings.stripe_test_mode):
        raise StripeBillingError('Stripe resource mismatch')
    return data


def _invoice_subscription(invoice: dict) -> str:
    parent = invoice.get('parent') or {}
    details = parent.get('subscription_details') or {}
    return _id(details.get('subscription') or invoice.get('subscription'))


def _invoice_period(invoice: dict, item: dict) -> tuple[datetime | None, datetime]:
    lines = invoice.get('lines') or {}
    if lines.get('has_more'):
        raise StripeBillingError('Incomplete subscription invoice')
    for line in lines.get('data', []):
        details = (line.get('parent') or {}).get('subscription_item_details') or {}
        price = (line.get('pricing') or {}).get('price_details') or {}
        if (
            details.get('subscription_item') == item['id']
            and not details.get('proration')
            and _id(price.get('price')) == item['price']['id']
            and _id(price.get('product')) == _id(item['price']['product'])
            and (end := _time((line.get('period') or {}).get('end')))
        ):
            return _time(line['period'].get('start')), end
    raise StripeBillingError('Invoice lacks a matching recurring line')


def _pending_renewal(row: BillingSubscription, subscription: dict, item: dict) -> bool:
    """A new period alone cannot prove a pending payment. Verify the current invoice."""
    latest = _id(subscription.get('latest_invoice'))
    start = _time(item.get('current_period_start'))
    end = _time(item.get('current_period_end'))
    if (
        not settings.stripe_renewal_grace_hours or row.billing_owner != 'stripe'
        or row.status != 'active' or row.cancelled or subscription.get('pause_collection')
        or subscription.get('collection_method') != 'charge_automatically'
        or row.last_payment_status != 'success' or not row.last_invoice_id
        or not latest or latest == row.last_invoice_id
        or (row.raw_payload or {}).get('paid_invoice_id') != row.last_invoice_id
        or not start or not end or start != _coerce_utc(row.paid_through) or end <= start
        or (row.trial_ends_at and _coerce_utc(row.trial_ends_at) >= start)
    ):
        return False
    invoice = _get('invoices', latest)
    if (
        _invoice_subscription(invoice) != subscription['id']
        or _id(invoice.get('customer')) != row.provider_customer_id
        or invoice.get('billing_reason') != 'subscription_cycle'
        or invoice.get('collection_method') != 'charge_automatically'
        or invoice.get('status') not in {'draft', 'open'} or invoice.get('auto_advance') is not True
        or invoice.get('attempted') is not False or invoice.get('attempt_count') != 0
        or invoice.get('last_finalization_error')
    ):
        return False
    try:
        return _invoice_period(invoice, item) == (start, end)
    except StripeBillingError:
        return False


def _resolve_purchase(
    db: Session, user: User, subscription: dict, migration: BillingMigrationLink | None, item: dict, scope: dict,
) -> BillingPurchase | None:
    price = item['price']
    if migration:
        if migration.status not in ('pending', 'migrated'):
            raise StripeBillingError('Closed migration cannot grant access')
        if not settings.stripe_recurring_product_id or _id(price.get('product')) != settings.stripe_recurring_product_id:
            raise StripeBillingError('Unexpected subscription product')
        # The Toolkit creates a separate Price to preserve legacy terms.
        if migration.user_id != user.id or migration.stripe_customer_id != _id(subscription['customer']):
            raise StripeBillingError('Subscription migration owner mismatch')
        return None
    metadata = subscription.get('metadata') or {}
    purchase = db.query(BillingPurchase).filter_by(
        **scope, provider='stripe', user_id=user.id, public_id=metadata.get('purchase_id'),
        sku='recurring', customer_id=_id(subscription['customer']), price_id=price['id'],
    ).with_for_update().populate_existing().one_or_none()
    if (
        not purchase or metadata.get('sku') != 'recurring' or metadata.get('user_public_id') != user.public_id
        or not purchase.product_id or _id(price.get('product')) != purchase.product_id
        or price.get('currency') != 'usd' or price.get('unit_amount') != 399
        or (price.get('recurring') or {}).get('interval') != 'month'
        or price['recurring'].get('interval_count') != 1
        or purchase.subscription_id not in (None, subscription['id'])
    ):
        raise StripeBillingError('Subscription purchase mapping missing or inconsistent')
    purchase.subscription_id = subscription['id']
    return purchase


def _apply_invoice(
    row: BillingSubscription, purchase: BillingPurchase | None, subscription: dict,
    item: dict, invoice: dict, event: dict, refund_status: str | None, *, grant_access: bool,
) -> str:
    if (
        _invoice_subscription(invoice) != subscription['id']
        or _id(invoice.get('customer')) != row.provider_customer_id
    ):
        raise StripeBillingError('Stripe invoice owner mismatch')
    _, end = _invoice_period(invoice, item)
    paid = invoice.get('status') == 'paid'
    if event['type'] == 'invoice.paid' and not paid:
        raise StripeBillingError('Stripe payment not yet confirmed')
    if paid and grant_access:
        # Extend only to the invoiced interval, never by adding another month.
        if not row.paid_through or _coerce_utc(row.paid_through) < end:
            row.paid_through = end
        if purchase and not purchase.fulfilled_at:
            purchase.invoice_id = invoice['id']
            purchase.amount_total = invoice['amount_paid']
            purchase.currency = invoice['currency']
            purchase.status = 'paid'
            purchase.fulfilled_at = _time((invoice.get('status_transitions') or {}).get('paid_at')) or _time(event['created'])
    # A delayed failure/refund for an older invoice must not replace a newer
    # payment or cancel access. The original event remains in the receipt log.
    if _id(subscription.get('latest_invoice')) != invoice['id']:
        if refund_status and row.last_invoice_id == invoice['id']:
            # Refunding the preceding payment removes its eligibility for grace.
            row.last_payment_status = refund_status
        return 'historical_invoice_recorded'
    status = refund_status or ('success' if paid else 'failed')
    rank = {'failed': 0, 'success': 1, 'partial_refund': 2, 'refunded': 3}
    if row.last_invoice_id == invoice['id'] and rank.get(row.last_payment_status, -1) >= rank[status]:
        return 'payment_already_recorded'
    row.last_invoice_id = invoice['id']
    row.last_payment_at = _time(event['created'])
    row.last_payment_status = status
    return f'invoice_{status}'


def _sync(db: Session, event: dict, resource: dict, *, invoice_id='', refund_status=None,
          receipt: BillingWebhookEvent | None = None, refunded_amount: int = 0) -> str:
    subscription_id = _invoice_subscription(resource) if invoice_id else _id(resource)
    if not subscription_id and invoice_id:
        return 'ignored_non_subscription_invoice'
    scope = dict(account_id=settings.stripe_account_id, test_mode=settings.stripe_test_mode)
    customer_id = _id(resource.get('customer'))
    lifecycle = event['type'] in INVOICE_LIFECYCLE
    if lifecycle and not db.query(BillingSubscription.id).filter_by(
        provider='stripe', store_id=scope['account_id'], test_mode=scope['test_mode'],
        provider_customer_id=customer_id, provider_subscription_id=subscription_id,
        purchase_kind='recurring', billing_owner='stripe', superseded_at=None,
    ).first():
        # invoice.created also arrives for first purchases and unrelated products.
        # Do not hold up their automatic finalization waiting for a mapping.
        return 'ignored_untracked_invoice'
    link = db.query(BillingCustomerLink).filter_by(**scope, provider='stripe', customer_id=customer_id).one_or_none()
    if not link:
        if lifecycle:
            return 'ignored_untracked_invoice'
        raise StripeBillingError('No verified Stripe customer mapping')
    user = db.query(User).filter_by(id=link.user_id).with_for_update().populate_existing().one()
    deleted = user.status == UserStatus.deleted
    if user.plan == UserPlan.guest or user.status not in (UserStatus.active, UserStatus.deleted):
        raise StripeBillingError('Inactive or guest billing user')
    subscription = _get('subscriptions', subscription_id)
    items = subscription.get('items') or {}
    if (
        _id(subscription.get('customer')) != customer_id or len(items.get('data', [])) != 1
        or items.get('has_more') or items['data'][0].get('quantity') != 1
        or (subscription.get('managed_payments') or {}).get('enabled') is not True
    ):
        raise StripeBillingError('Unexpected subscription context')
    item = items['data'][0]
    migration = db.query(BillingMigrationLink).filter_by(**scope, stripe_subscription_id=subscription_id).one_or_none()
    purchase = _resolve_purchase(db, user, subscription, migration, item, scope)
    row = db.query(BillingSubscription).filter_by(
        provider='stripe', provider_subscription_id=subscription_id,
    ).with_for_update().populate_existing().one_or_none()
    if row is None:
        row = BillingSubscription(
            user_id=user.id, provider='stripe', provider_subscription_id=subscription_id,
            store_id=scope['account_id'], test_mode=scope['test_mode'], provider_customer_id=customer_id,
            purchase_kind='recurring',
        )
        db.add(row)
    elif (
        row.user_id != user.id or row.provider_customer_id != customer_id or row.store_id != scope['account_id']
        or row.test_mode != scope['test_mode'] or row.superseded_at
    ):
        raise StripeBillingError('Stripe subscription binding mismatch')
    previous_status = row.status
    row.billing_owner = 'lemonsqueezy' if migration and migration.status == 'pending' else 'stripe'
    if receipt is not None:
        receipt.user_id = user.id
    row.product_id = _id(item['price']['product'])
    row.variant_id = item['price']['id']
    row.trial_ends_at = _time(subscription.get('trial_end'))
    period_end = _time(item.get('current_period_end'))
    status = subscription['status']
    if not deleted and row.billing_owner == 'lemonsqueezy' and status == 'active' and not row.paid_through:
        # The original payment was taken by LS. Until verified cutover this
        # shadow record cannot grant access or route to the Stripe portal.
        row.paid_through = period_end
    result = 'subscription_recorded'
    invoice = None
    if invoice_id and not lifecycle:
        invoice = resource if refund_status else _get('invoices', invoice_id)
        result = _apply_invoice(row, purchase, subscription, item, invoice, event, refund_status, grant_access=not deleted)
        if receipt is not None and (event['type'] == 'invoice.paid' or refund_status):
            reason = invoice.get('billing_reason')
            paid = (event['type'] == 'invoice.paid' and invoice.get('amount_paid', 0) > 0
                    and (not migration or reason == 'subscription_cycle'))
            if paid or refunded_amount:
                taxes = invoice.get('total_taxes')
                tax = sum(t['amount'] for t in taxes) if isinstance(taxes, list) and all(
                    isinstance(t, dict) and type(t.get('amount')) is int for t in taxes
                ) else None
                receipt.payload_json = {**receipt.payload_json, 'payment_fact': {
                    'kind': 'subscription', 'resource_id': invoice_id, 'subscription_id': subscription_id,
                    'billing_reason': reason, 'currency': invoice.get('currency'), 'amount': invoice.get('amount_paid'),
                    'paid': paid, 'refunded_amount': refunded_amount, 'tax': tax,
                    'paid_at': (invoice.get('status_transitions') or {}).get('paid_at'),
                }}
    # A scheduled cancellation can be several invoices away. Only suppress
    # the next renewal if this is the final period. Never grant to cancel_at.
    cancel_at = _time(subscription.get('cancel_at'))
    row.cancelled = bool(
        status == 'canceled' or subscription.get('cancel_at_period_end')
        or (cancel_at and (not period_end or cancel_at <= period_end))
    )
    row.renews_at = None if row.cancelled else period_end
    row.ends_at = row.trial_ends_at if status == 'trialing' else row.paid_through
    if status == 'trialing' and row.trial_ends_at:
        row.status = 'on_trial'
    elif status in {'active', 'past_due', 'canceled', 'unpaid'} and row.paid_through:
        row.status = 'cancelled' if row.cancelled else ('active' if status == 'active' else 'past_due')
    else:
        row.status = 'pending' if status in {'active', 'trialing'} else status
    if purchase and status in {'canceled', 'incomplete_expired'} and purchase.status in {'processing', 'pending'}:
        purchase.status = 'expired'
    row.last_event_name = event['type']
    row.last_event_at = _time(event['created'])
    # A zero-value trial invoice can also have status=paid. Keep proof of a
    # positive charge across updates, tied to the last confirmed invoice.
    paid_invoice_id = (row.raw_payload or {}).get('paid_invoice_id')
    if invoice and invoice_id == row.last_invoice_id and row.last_payment_status == 'success':
        paid_invoice_id = invoice_id if invoice['amount_paid'] > 0 else None
    row.raw_payload = {'id': subscription_id, 'status': status, 'latest_invoice': _id(subscription.get('latest_invoice')),
                       'paid_invoice_id': paid_invoice_id}
    if deleted:
        # Keep verified financial history and the actual provider status, but
        # never deliver benefits, extend grace or notify a deleted account.
        row.raw_payload['owner_deleted'] = True
        row.status = status
        if purchase and not purchase.fulfilled_at and purchase.status in ('pending', 'processing'):
            purchase.status = 'payment_review'
        db.flush()
        if event['type'] == 'invoice.paid' and invoice and invoice.get('amount_paid', 0) > 0:
            return 'deleted_user_payment_review'
        return 'deleted_user_subscription_recorded'
    if _pending_renewal(row, subscription, item):
        row.raw_payload['renewal_pending'] = True
    if migration:
        price = item['price']
        terms = price.get('recurring') or {}
        row.raw_payload['migration_terms'] = {
            'amount': price.get('unit_amount'), 'currency': price.get('currency'),
            'interval': terms.get('interval'), 'interval_count': terms.get('interval_count'),
        }
    db.flush()
    sync_user_billing_plan(db, user)
    if row.billing_owner == 'stripe':
        if previous_status != row.status and row.status in {'active', 'cancelled', 'past_due', 'on_trial'}:
            record_subscription_changed(
                db, user, subscription_id=subscription_id, status=row.status,
                version=f'{row.status}:{row.raw_payload["latest_invoice"]}',
            )
        if invoice and result == 'invoice_success' and invoice['amount_paid'] > 0 and (
            not migration or invoice.get('billing_reason') == 'subscription_cycle'
        ):
            record_product_event(
                db, event_name='paid_success', user_public_id=user.public_id, plan=user.plan.value,
                source='checkout', page_path='/billing/webhooks/stripe',
                metadata={'provider': 'stripe', 'kind': 'recurring', 'subscription_id': subscription_id,
                          'invoice_id': invoice_id, 'event_name': event['type']},
            )
    return result


def process_recurring_event(db: Session, event: dict, *, receipt: BillingWebhookEvent | None = None) -> str:
    obj = event['data']['object']
    return _sync(db, event, obj, invoice_id=obj['id'] if event['type'].startswith('invoice.') else '', receipt=receipt)


def process_recurring_refund(db: Session, event: dict, *, receipt: BillingWebhookEvent | None = None) -> str:
    """A refund updates invoice history only, even if it arrives before invoice.paid."""
    obj = event['data']['object']
    charge = _get('charges', _id(obj if obj.get('object') == 'charge' else obj.get('charge')))
    intent = _id(charge.get('payment_intent'))
    if not intent:
        raise StripeBillingError('Refund lacks a payment intent')
    payments = stripe_request('GET', '/invoice_payments', params={
        'payment[type]': 'payment_intent', 'payment[payment_intent]': intent, 'status': 'paid',
    })
    if len(payments.get('data', [])) != 1 or payments.get('has_more'):
        raise StripeBillingError('Unresolved invoice payment')
    payment = payments['data'][0]
    if _id(payment['payment']['payment_intent']) != intent:
        raise StripeBillingError('Invoice payment mismatch')
    invoice = _get('invoices', _id(payment['invoice']))
    if _id(charge.get('customer')) != _id(invoice.get('customer')):
        raise StripeBillingError('Refund customer mismatch')
    refunds = stripe_request('GET', '/refunds', params={'charge': charge['id'], 'limit': 100})
    if refunds.get('has_more') or any(
        _id(refund.get('charge')) != charge['id'] or refund.get('currency') != invoice['currency']
        for refund in refunds['data']
    ):
        raise StripeBillingError('Refund list needs reconciliation')
    refunded = sum(refund['amount'] for refund in refunds['data'] if refund['status'] == 'succeeded')
    if not refunded:
        return 'invoice_refund_not_settled'
    status = 'refunded' if refunded >= invoice['amount_paid'] else 'partial_refund'
    return _sync(db, event, invoice, invoice_id=invoice['id'], refund_status=status,
                 receipt=receipt, refunded_amount=refunded)
