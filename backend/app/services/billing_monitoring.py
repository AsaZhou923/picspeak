"""Read-only, identifier-free snapshots of billing exceptions in the configured environment."""
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import BillingPurchase, BillingRefund, BillingSubscription, BillingWebhookEvent, User, UserStatus
from app.services.billing_access import recurring_subscription_filter, stripe_mode_allowed


def webhook_scope():
    live = settings.app_env.strip().lower() in {'prod', 'production'}
    event = BillingWebhookEvent
    scope = and_(event.provider == 'lemonsqueezy',
                 event.test_mode == (not live and settings.lemonsqueezy_webhook_test_mode))
    if settings.stripe_account_id and stripe_mode_allowed():
        scope = or_(scope, and_(event.provider == 'stripe', event.account_id == settings.stripe_account_id,
                                event.test_mode == settings.stripe_test_mode))
    return scope


def billing_exceptions(db: Session, *, now: datetime, start: datetime, end: datetime) -> dict:
    """Backlogs span the whole queue. Review events only cover the report window."""
    event = BillingWebhookEvent
    purchase = BillingPurchase
    subscription = BillingSubscription
    result = {}

    def metrics(timestamp, scope, **criteria):
        columns = []
        for predicate in criteria.values():
            columns.extend((func.count().filter(predicate), func.min(timestamp).filter(predicate)))
        row = db.execute(select(*columns).where(scope, timestamp <= now)).one()
        for index, name in enumerate(criteria):
            count, oldest = row[2 * index:2 * index + 2]
            if oldest and oldest.tzinfo is None:
                oldest = oldest.replace(tzinfo=timezone.utc)
            result[name] = {'count': count, 'oldest_seconds': int((now - oldest).total_seconds()) if oldest else None}

    pending = event.processed_at.is_(None)
    in_window = and_(event.created_at >= start, event.created_at < end)
    stripe = and_(event.provider == 'stripe', event.account_id == settings.stripe_account_id,
                  event.test_mode == settings.stripe_test_mode)
    scoped_orders = and_(purchase.provider == 'stripe', purchase.account_id == settings.stripe_account_id,
                         purchase.test_mode == settings.stripe_test_mode)
    obj = event.payload_json['data']['object']
    review = {
        'pending_webhooks': pending,
        'migrated_ls_payments': and_(
            in_window, event.provider == 'lemonsqueezy', event.outcome == 'archived_migrated_invoice',
            event.event_name.in_(('subscription_payment_success', 'subscription_payment_recovered')),
        ),
        'reversed_refund_events': and_(in_window, stripe, event.outcome == 'refund_reversed_manual_review'),
        'deleted_user_payments': and_(in_window, stripe, event.outcome == 'deleted_user_payment_review'),
        'wallet_country_review': and_(
            in_window, stripe, event.processed_at.is_not(None),
            event.payload_json['payment_fact']['wallet_country_review'].as_boolean().is_(True),
        ),
        'partial_refund_events': and_(in_window, event.outcome.in_((
            'credit_pack_partial_refund_recorded', 'one_time_pro_partial_refund_recorded',
            'payment_partial_refund_recorded', 'partial_refund_review', 'invoice_partial_refund',
        ))),
        'dispute_events': and_(in_window, event.outcome == 'dispute_manual_review'),
        'failed_refund_events': and_(in_window, stripe, event.event_name == 'refund.failed'),
        'ignored_order_events': and_(in_window, event.provider == 'lemonsqueezy',
                                     event.event_name.in_(('order_created', 'subscription_payment_success')),
                                     event.outcome.in_(('ignored_user_not_found', 'ignored_identity_mismatch'))),
    }
    if settings.stripe_account_id and stripe_mode_allowed():
        # The runtime key deliberately has no subscription write rights.
        # Surface unresolved renewals immediately on account deletion, even
        # before the next webhook, until cancellation is confirmed by Stripe.
        metrics(
            subscription.updated_at,
            and_(subscription.provider == 'stripe', subscription.store_id == settings.stripe_account_id,
                 subscription.test_mode == settings.stripe_test_mode, subscription.superseded_at.is_(None),
                 *recurring_subscription_filter()),
            deleted_user_renewals=and_(
                subscription.user_id.in_(select(User.id).where(User.status == UserStatus.deleted)),
                subscription.cancelled.is_(False),
                subscription.status.notin_(('cancelled', 'canceled', 'expired', 'incomplete_expired')),
            ),
        )
        # Count pending wallet refunds once, even when several events describe
        # them. A charge event can arrive before the first refund event.
        first_seen = select(func.min(event.created_at)).where(
            stripe, event.resource_id == BillingRefund.provider_refund_id,
            event.event_name.in_(('refund.created', 'refund.updated', 'charge.refund.updated')),
        ).scalar_subquery()
        unresolved = select(BillingRefund.id, first_seen.label('received')).join(
            purchase, BillingRefund.purchase_id == purchase.id,
        ).where(scoped_orders, purchase.checkout_method.in_(('alipay', 'wechat_pay')),
                BillingRefund.status == 'pending').subquery()
        count, oldest = db.execute(select(func.count(unresolved.c.id), func.min(unresolved.c.received))).one()
        if oldest and oldest.tzinfo is None:
            oldest = oldest.replace(tzinfo=timezone.utc)
        result['pending_wallet_refunds'] = {
            'count': count, 'oldest_seconds': int((now - oldest).total_seconds()) if oldest else None,
        }
        # A failed fulfillment rolls back purchase updates. Its signed event
        # survives independently. Match it to a local session before alerting.
        # A paid subscription checkout can be linked before invoice.paid
        # grants the term. Give normal event ordering five minutes to settle.
        awaiting_invoice = and_(
            event.outcome == 'subscription_linked', event.user_id == purchase.user_id,
            purchase.sku == 'recurring', purchase.status == 'processing',
            event.processed_at <= now - timedelta(minutes=5),
        )
        paid_checkout = select(event.id).where(
            stripe, or_(pending, awaiting_invoice), event.resource_id == purchase.provider_session_id,
            event.created_at <= now, or_(
                event.event_name == 'checkout.session.async_payment_succeeded',
                and_(event.event_name == 'checkout.session.completed', obj['payment_status'].as_string() == 'paid'),
            ),
        ).exists()
        known_subscription = select(subscription.id).where(
            subscription.provider == 'stripe', subscription.store_id == event.account_id,
            subscription.test_mode == event.test_mode,
            subscription.provider_customer_id == obj['customer'].as_string(),
            subscription.provider_subscription_id == obj['subscription'].as_string(),
            subscription.superseded_at.is_(None),
        ).exists()
        # On a first invoice the subscription row itself may have rolled back.
        linked_checkout = select(purchase.id).where(
            scoped_orders, purchase.sku == 'recurring',
            purchase.customer_id == obj['customer'].as_string(),
            purchase.subscription_id == obj['subscription'].as_string(),
            purchase.refunded_at.is_(None),
        ).exists()
        review['pending_paid_invoice_events'] = and_(
            stripe, pending, event.event_name == 'invoice.paid', or_(known_subscription, linked_checkout),
        )
        metrics(
            purchase.created_at,
            and_(scoped_orders, purchase.fulfilled_at.is_(None), purchase.refunded_at.is_(None)),
            paid_unfulfilled=or_(purchase.status == 'paid', paid_checkout),
            stale_pending_purchases=and_(purchase.status == 'pending',
                                         purchase.created_at <= now - timedelta(hours=24)),
            stale_processing_purchases=and_(purchase.status == 'processing',
                                            purchase.updated_at <= now - timedelta(minutes=15)),
        )
    metrics(event.created_at, and_(webhook_scope(), or_(pending, in_window)), **review)
    return result
