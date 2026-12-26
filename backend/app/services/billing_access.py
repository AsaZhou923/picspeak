from __future__ import annotations

import hashlib
import re
from datetime import datetime, timedelta, timezone

from fastapi import status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import api_error
from app.db.models import BillingActivationCode, BillingSubscription, User, UserPlan, UserStatus

ACTIVATION_CODE_PROVIDER = 'activation_code'
ACTIVATION_CODE_SOURCE = 'ifdian'
ACTIVATION_CODE_DURATION_DAYS = 30
LEMONSQUEEZY_PROVIDER = 'lemonsqueezy'
_ACTIVATION_CODE_RE = re.compile(r'[^A-Z0-9]+')


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _coerce_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    return value if value.tzinfo is not None else value.replace(tzinfo=timezone.utc)


def normalize_activation_code(value: str) -> str:
    normalized = _ACTIVATION_CODE_RE.sub('', str(value or '').strip().upper())
    if not normalized:
        raise api_error(status.HTTP_400_BAD_REQUEST, 'ACTIVATION_CODE_REQUIRED', 'Activation code is required')
    if len(normalized) < 12:
        raise api_error(status.HTTP_400_BAD_REQUEST, 'ACTIVATION_CODE_INVALID', 'Activation code format is invalid')
    return normalized


def activation_code_hash(value: str) -> str:
    normalized = normalize_activation_code(value)
    return hashlib.sha256(normalized.encode('utf-8')).hexdigest()


def activation_code_prefix(value: str) -> str:
    normalized = normalize_activation_code(value)
    return normalized[:8]


def recurring_subscription_filter():
    """One-time passes and legacy blank IDs have no manageable subscription."""
    return (
        func.trim(BillingSubscription.provider_subscription_id, ' \t\r\n') != '',
        or_(BillingSubscription.purchase_kind.is_(None), BillingSubscription.purchase_kind == 'recurring'),
    )


def stripe_mode_allowed() -> bool:
    # Some live LS deployments still identify as dev. A sandbox payment
    # must never credit their shared ledger, even with a valid test signature.
    return (
        settings.stripe_test_mode == settings.lemonsqueezy_checkout_test_mode == settings.lemonsqueezy_webhook_test_mode
        and not (settings.stripe_test_mode and settings.app_env.strip().lower() in {'prod', 'production'})
    )


def stripe_renewal_pending_until(
    subscription: BillingSubscription, *, now: datetime | None = None,
) -> datetime | None:
    """Cover verified automatic collection lag without changing the paid period."""
    if (
        subscription.provider != 'stripe' or subscription.purchase_kind != 'recurring'
        or subscription.billing_owner != 'stripe' or subscription.superseded_at
        or not settings.stripe_account_id or subscription.store_id != settings.stripe_account_id
        or subscription.test_mode != settings.stripe_test_mode or not stripe_mode_allowed()
        or subscription.status != 'active' or subscription.cancelled
        or subscription.last_payment_status != 'success'
        or (subscription.raw_payload or {}).get('renewal_pending') is not True
    ):
        return None
    paid = _coerce_utc(subscription.paid_through)
    if not paid or _coerce_utc(subscription.ends_at) != paid:
        return None
    deadline = paid + timedelta(hours=settings.stripe_renewal_grace_hours)
    return deadline if paid <= (now or utc_now()) < deadline else None


def subscription_grants_pro_access(subscription: BillingSubscription, *, now: datetime | None = None) -> bool:
    if subscription.superseded_at or subscription.billing_owner not in (None, subscription.provider):
        return False
    if subscription.provider == 'stripe':
        if (
            (subscription.raw_payload or {}).get('owner_deleted')
            or not settings.stripe_account_id
            or subscription.store_id != settings.stripe_account_id
            or subscription.test_mode != settings.stripe_test_mode
            or not stripe_mode_allowed()
        ):
            return False
        until = _coerce_utc(current_period_ends_at(subscription))
        current = now or utc_now()
        return bool(
            subscription.status in {'active', 'on_trial', 'cancelled', 'past_due'}
            and until and until > current
        ) or stripe_renewal_pending_until(subscription, now=current) is not None
    if (
        subscription.provider == LEMONSQUEEZY_PROVIDER
        and subscription.test_mode
        and (
            not settings.lemonsqueezy_webhook_test_mode
            or settings.app_env.strip().lower() in {'prod', 'production'}
        )
    ):
        return False
    current = now or utc_now()
    status_value = (subscription.status or '').strip().lower()
    ends_at = _coerce_utc(subscription.ends_at)

    if status_value in {'active', 'on_trial'}:
        return ends_at is None or ends_at > current
    if status_value == 'cancelled' and ends_at and ends_at > current:
        return True
    return False


def current_period_ends_at(subscription: BillingSubscription) -> datetime | None:
    if subscription.provider == 'stripe':
        # A scheduled renewal alone is never proof of payment.
        limits = [_coerce_utc(subscription.paid_through), _coerce_utc(subscription.ends_at)]
        if subscription.status == 'on_trial':
            limits.append(_coerce_utc(subscription.trial_ends_at))
        return min((value for value in limits if value is not None), default=None)
    status_value = (subscription.status or '').strip().lower()
    if status_value == 'cancelled' and subscription.ends_at is not None:
        return subscription.ends_at
    return subscription.renews_at or subscription.ends_at or subscription.trial_ends_at


def active_subscription_for_user(db: Session, user: User) -> BillingSubscription | None:
    if user.status == UserStatus.deleted:
        return None
    current = utc_now()
    subscriptions = (
        db.query(BillingSubscription)
        .filter(BillingSubscription.user_id == user.id)
        .order_by(BillingSubscription.updated_at.desc(), BillingSubscription.id.desc())
        .all()
    )

    paid_active = [
        item for item in subscriptions
        if item.provider in {LEMONSQUEEZY_PROVIDER, 'stripe'} and subscription_grants_pro_access(item, now=current)
    ]
    if paid_active:
        return paid_active[0]

    activation_active = [
        item for item in subscriptions
        if item.provider == ACTIVATION_CODE_PROVIDER and subscription_grants_pro_access(item, now=current)
    ]
    if activation_active:
        return max(
            activation_active,
            key=lambda item: (
                current_period_ends_at(item) or datetime.min.replace(tzinfo=timezone.utc),
                item.updated_at or datetime.min.replace(tzinfo=timezone.utc),
                item.id or 0,
            ),
        )

    for item in subscriptions:
        if subscription_grants_pro_access(item, now=current):
            return item
    return None


def effective_user_billing_plan(db: Session, user: User) -> UserPlan:
    """Resolve the current plan without mutating the user row."""
    if user.plan == UserPlan.guest:
        return UserPlan.guest
    return UserPlan.pro if active_subscription_for_user(db, user) is not None else UserPlan.free


def activation_subscription_for_user(db: Session, user: User) -> BillingSubscription | None:
    return (
        db.query(BillingSubscription)
        .filter(
            BillingSubscription.user_id == user.id,
            BillingSubscription.provider == ACTIVATION_CODE_PROVIDER,
        )
        .order_by(BillingSubscription.updated_at.desc(), BillingSubscription.id.desc())
        .first()
    )


def sync_user_billing_plan(db: Session, user: User) -> UserPlan:
    active_subscription = active_subscription_for_user(db, user)
    fallback_plan = UserPlan.guest if user.plan == UserPlan.guest else UserPlan.free
    target_plan = UserPlan.pro if active_subscription is not None else fallback_plan
    if user.plan != target_plan:
        user.plan = target_plan
        db.add(user)
        db.flush()
    return target_plan


def redeem_activation_code_for_user(
    db: Session,
    *,
    user: User,
    raw_code: str,
) -> tuple[BillingActivationCode, BillingSubscription]:
    db.query(User).filter(User.id == user.id).with_for_update().populate_existing().one()
    current = utc_now()
    normalized = normalize_activation_code(raw_code)
    code_hash = hashlib.sha256(normalized.encode('utf-8')).hexdigest()
    # Lock the code row as well as the user: two accounts redeeming one code at
    # the same moment must not both read it as unused.
    code = (
        db.query(BillingActivationCode)
        .filter(BillingActivationCode.code_hash == code_hash)
        .with_for_update()
        .populate_existing()
        .first()
    )

    if code is None:
        raise api_error(status.HTTP_404_NOT_FOUND, 'ACTIVATION_CODE_NOT_FOUND', 'Activation code is invalid')
    if code.disabled_at is not None:
        raise api_error(status.HTTP_409_CONFLICT, 'ACTIVATION_CODE_DISABLED', 'Activation code is disabled')
    if code.expires_at is not None and code.expires_at <= current:
        raise api_error(status.HTTP_409_CONFLICT, 'ACTIVATION_CODE_EXPIRED', 'Activation code has expired')
    if code.redeemed_at is not None:
        raise api_error(status.HTTP_409_CONFLICT, 'ACTIVATION_CODE_ALREADY_REDEEMED', 'Activation code has already been redeemed')

    subscription = activation_subscription_for_user(db, user)
    if subscription is None:
        subscription = BillingSubscription(
            user_id=user.id,
            provider=ACTIVATION_CODE_PROVIDER,
            provider_subscription_id=f'act_{user.public_id}',
        )

    active_until = current_period_ends_at(subscription)
    start_at = active_until if active_until is not None and active_until > current else current
    activated_until = start_at + timedelta(days=code.duration_days)

    subscription.user_email = user.email
    subscription.product_name = 'PicSpeak Pro'
    subscription.variant_name = f'{code.duration_days}-day activation'
    subscription.status = 'active'
    subscription.cancelled = True
    subscription.test_mode = False
    subscription.renews_at = None
    subscription.ends_at = activated_until
    subscription.trial_ends_at = None
    subscription.last_event_name = 'activation_code_redeemed'
    subscription.last_event_at = current
    subscription.raw_payload = {
        'source': code.source or ACTIVATION_CODE_SOURCE,
        'batch_id': code.batch_id,
        'duration_days': code.duration_days,
        'code_prefix': code.code_prefix,
        'redeemed_at': current.isoformat(),
        'activated_until': activated_until.isoformat(),
    }
    db.add(subscription)
    db.flush()

    code.redeemed_by_user_id = user.id
    code.redeemed_at = current
    code.updated_at = current
    db.add(code)

    sync_user_billing_plan(db, user)
    return code, subscription
