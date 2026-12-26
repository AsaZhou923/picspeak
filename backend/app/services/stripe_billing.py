"""Server-owned Stripe checkout attempts and portal sessions."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import api_error
from app.db.models import (
    BillingCustomerLink, BillingMigrationLink, BillingPurchase, BillingSubscription, BillingWebhookEvent,
    User, UserPlan, UserStatus,
)
from app.schemas import WalletSelection
from app.services.billing_access import active_subscription_for_user, stripe_mode_allowed


class StripeBillingError(Exception):
    """Safe to handle without logging provider responses, credentials or URLs."""

    def __init__(self, message: str = 'Stripe request failed', *, category: str = 'validation'):
        super().__init__(message)
        self.category = category


@dataclass(frozen=True)
class StripeCheckout:
    checkout_id: str
    checkout_url: str


def stripe_request(method: str, path: str, *, data=None, params=None, idempotency_key=None) -> dict:
    secret = settings.stripe_secret_key
    environment = 'test' if settings.stripe_test_mode else 'live'
    if (
        not secret.startswith((f'sk_{environment}_', f'rk_{environment}_'))
        or not settings.stripe_account_id.startswith('acct_')
        or not settings.stripe_api_version
        or not stripe_mode_allowed()
        or not path.startswith('/') or '..' in path
    ):
        raise StripeBillingError('Invalid Stripe configuration')
    headers = {'Authorization': f'Bearer {secret}', 'Stripe-Version': settings.stripe_api_version}
    if idempotency_key:
        headers['Idempotency-Key'] = idempotency_key
    try:
        response = httpx.request(
            method, 'https://api.stripe.com/v1' + path, headers=headers, data=data, params=params,
            timeout=10, follow_redirects=False,
        )
        response.raise_for_status()
        result = response.json()
    except httpx.HTTPStatusError as exc:
        raise StripeBillingError(category=f'provider_http_{exc.response.status_code}') from None
    except httpx.TimeoutException:
        raise StripeBillingError(category='provider_timeout') from None
    except httpx.HTTPError:
        raise StripeBillingError(category='provider_transport') from None
    except ValueError:
        raise StripeBillingError(category='provider_response') from None
    if not isinstance(result, dict):
        raise StripeBillingError('Unexpected Stripe response')
    return result


_WALLET_SKUS = ('pro_pass', 'image_credits_300')


def wallet_offers() -> dict:
    """Publish server quotes without exposing Stripe identifiers or making provider calls."""
    if (not settings.stripe_checkout_enabled or not settings.stripe_webhook_enabled
            or not settings.stripe_webhook_secret or not settings.stripe_account_id
            or settings.billing_new_purchases_paused or not stripe_mode_allowed()):
        return {}
    methods = [name for name, enabled in (
        ('alipay', settings.stripe_alipay_enabled), ('wechat_pay', settings.stripe_wechat_pay_enabled),
    ) if enabled]
    offers = {}
    if methods:
        for sku in _WALLET_SKUS:
            price = getattr(settings, f'stripe_{sku}_cny_price_id')
            amount = getattr(settings, f'stripe_{sku}_cny_fen')
            if (price.startswith('price_') and amount > 0 and getattr(settings, f'stripe_{sku}_product_id')
                    and price != getattr(settings, f'stripe_{sku}_price_id')
                    and settings.stripe_pro_pass_cny_price_id != settings.stripe_image_credits_300_cny_price_id):
                offers[sku] = {'methods': methods, 'amount_fen': amount}
    return offers


def require_wallet_offer(sku: str, locale: str | None, wallet: WalletSelection) -> None:
    offer = wallet_offers().get(sku)
    if (locale != 'zh' or not offer or wallet.method not in offer['methods']
            or wallet.confirmed_country != 'CN' or wallet.amount_fen != offer['amount_fen']):
        raise api_error(409, 'BILLING_OFFER_UNAVAILABLE', 'This payment option is unavailable')


def stripe_price_id(sku: str) -> str:
    prices = {
        'recurring': settings.stripe_recurring_price_id,
        'pro_pass': settings.stripe_pro_pass_price_id,
        'image_credits_300': settings.stripe_image_credits_300_price_id,
    }
    price = prices.get(sku, '')
    if not price.startswith('price_') or list(prices.values()).count(price) != 1:
        raise StripeBillingError('SKU is not configured')
    return price


def _check_account() -> None:
    if stripe_request('GET', '/account').get('id') != settings.stripe_account_id:
        raise StripeBillingError('Wrong Stripe account')


def _check_price(sku: str, price_id: str, currency: str, amount: int) -> str:
    # Two offers have identical amounts and billing intervals. A price lookup
    # alone cannot tell a pass from a credit pack if their settings are swapped.
    products = {
        'recurring': settings.stripe_recurring_product_id,
        'pro_pass': settings.stripe_pro_pass_product_id,
        'image_credits_300': settings.stripe_image_credits_300_product_id,
    }
    product = products.get(sku, '')
    if not product or list(products.values()).count(product) != 1:
        raise StripeBillingError('Ambiguous Stripe product')
    price = stripe_request('GET', f'/prices/{price_id}')
    recurring = price.get('recurring') or {}
    if (
        price.get('id') != price_id or price.get('livemode') is not (not settings.stripe_test_mode)
        or price.get('product') != product or not price.get('active')
        or price.get('currency') != currency or price.get('unit_amount') != amount
        or price.get('type') != ('recurring' if sku == 'recurring' else 'one_time')
        or (sku == 'recurring' and (
            recurring.get('interval') != 'month' or recurring.get('interval_count') != 1
            or recurring.get('usage_type') != 'licensed'
        ))
    ):
        raise StripeBillingError('Unexpected price or billing terms')
    return product


def _url(result: dict, host: str) -> str:
    url = str(result.get('url') or '')
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.netloc != host:
        raise StripeBillingError('Invalid provider destination')
    return url


def _scope(user: User) -> dict:
    return dict(user_id=user.id, provider='stripe', account_id=settings.stripe_account_id,
                test_mode=settings.stripe_test_mode)


def stripe_portal(db: Session, user: User, subscription: BillingSubscription) -> str:
    link = db.query(BillingCustomerLink).filter_by(**_scope(user)).one_or_none()
    if (
        not link or link.customer_id != subscription.provider_customer_id
        or subscription.user_id != user.id or subscription.provider != 'stripe'
        or subscription.store_id != link.account_id or subscription.test_mode != link.test_mode
        or not subscription.provider_subscription_id or subscription.superseded_at
        or subscription.billing_owner not in (None, 'stripe') or subscription.purchase_kind == 'pro_pass'
    ):
        raise StripeBillingError('No matching Stripe customer')
    _check_account()
    result = stripe_request('POST', '/billing_portal/sessions', data={
        'customer': link.customer_id, 'return_url': settings.frontend_origin + '/account/usage',
    })
    if result.get('customer') != link.customer_id or result.get('livemode') is not (not link.test_mode):
        raise StripeBillingError('Invalid customer portal session')
    return _url(result, 'billing.stripe.com')


def _customer(db: Session, user: User) -> str:
    link = db.query(BillingCustomerLink).filter_by(**_scope(user)).one_or_none()
    if link is not None:
        return link.customer_id
    # Imported customers must be explicitly mapped. Never guess ownership from email.
    if db.query(BillingSubscription.id).filter(
        BillingSubscription.user_id == user.id, BillingSubscription.provider.in_(('lemonsqueezy', 'stripe')),
        BillingSubscription.test_mode == settings.stripe_test_mode,
        BillingSubscription.provider_customer_id.is_not(None),
    ).first() or db.query(BillingWebhookEvent.id).filter_by(
        user_id=user.id, provider='lemonsqueezy', test_mode=settings.stripe_test_mode,
        event_name='order_created', outcome='credit_pack_granted',
    ).first():
        raise api_error(409, 'BILLING_MAPPING_REQUIRED', 'Your billing profile needs verification')
    customer = stripe_request(
        'POST', '/customers', data={'metadata[user_public_id]': user.public_id},
        idempotency_key=f'picspeak:customer:{user.public_id}',
    )
    if not str(customer.get('id', '')).startswith('cus_') or customer.get('livemode') is not (not settings.stripe_test_mode):
        raise StripeBillingError('Invalid Stripe customer')
    db.add(BillingCustomerLink(**_scope(user), customer_id=customer['id']))
    return customer['id']


def _checkout_data(user: User, purchase: BillingPurchase) -> dict:
    subscription = purchase.sku == 'recurring'
    target = 'subscription_data' if subscription else 'payment_intent_data'
    destination = settings.frontend_origin + '/account/usage'
    data = {
        'mode': 'subscription' if subscription else 'payment',
        'customer': purchase.customer_id, 'client_reference_id': purchase.public_id,
        'line_items[0][price]': purchase.price_id, 'line_items[0][quantity]': '1',
        'success_url': f'{settings.frontend_origin}/payment-success?purchase={purchase.public_id}',
        'cancel_url': destination,
    }
    metadata = {'user_public_id': user.public_id, 'purchase_id': purchase.public_id, 'sku': purchase.sku}
    if purchase.checkout_method == 'managed':
        data['managed_payments[enabled]'] = 'true'
    else:
        # Only an explicit wallet selection can leave Managed Payments. Never
        # offer cards or a subscription through this direct checkout.
        data.update({
            # Endive filters Dashboard-enabled methods on create. Stripe
            # still returns the compatible subset in payment_method_types.
            'allowed_payment_method_types[0]': purchase.checkout_method,
            'adaptive_pricing[enabled]': 'false',
            'billing_address_collection': 'required',
            'locale': 'zh',
        })
        if purchase.checkout_method == 'wechat_pay':
            data['payment_method_options[wechat_pay][client]'] = 'web'
        metadata['checkout_method'] = purchase.checkout_method
    for key, value in metadata.items():
        data[f'metadata[{key}]'] = value
        data[f'{target}[metadata][{key}]'] = value
    return data


def checkout_matches(purchase: BillingPurchase, session: dict) -> bool:
    managed = (session.get('managed_payments') or {}).get('enabled')
    if purchase.checkout_method == 'managed':
        return managed is True
    return (
        purchase.checkout_method in ('alipay', 'wechat_pay') and purchase.sku in _WALLET_SKUS
        and (managed is False or managed is None)
        and session.get('mode') == 'payment'
        and session.get('payment_method_types') == [purchase.checkout_method]
        and (session.get('metadata') or {}).get('checkout_method') == purchase.checkout_method
        and session.get('currency') == purchase.currency == 'cny'
        and session.get('amount_total') == purchase.amount_total and (purchase.amount_total or 0) > 0
    )


def _busy():
    return api_error(409, 'BILLING_PAYMENT_PENDING', 'A payment is already being processed')


def _lock_owner(db: Session, user: User, sku: str) -> None:
    db.query(User).filter_by(id=user.id).populate_existing().with_for_update().one()
    if user.plan == UserPlan.guest or user.status != UserStatus.active:
        raise api_error(403, 'BILLING_SIGNIN_REQUIRED', 'An active account is required')
    if sku == 'image_credits_300':
        return
    if active_subscription_for_user(db, user):
        raise _busy()
    pending = db.query(BillingMigrationLink.id).filter_by(
        user_id=user.id, test_mode=settings.stripe_test_mode, status='pending',
    ).first()
    existing = db.query(BillingSubscription.id).filter(
        BillingSubscription.user_id == user.id, BillingSubscription.test_mode == settings.stripe_test_mode,
        BillingSubscription.provider.in_(('lemonsqueezy', 'stripe')),
        BillingSubscription.provider_subscription_id.is_not(None),
        BillingSubscription.superseded_at.is_(None),
        BillingSubscription.status.notin_(('cancelled', 'canceled', 'expired', 'incomplete_expired')),
    ).first()
    if pending or existing:
        raise api_error(409, 'BILLING_MANAGE_SUBSCRIPTION', 'Manage your existing subscription')


def _open_attempt(db: Session, user: User, sku: str) -> BillingPurchase | None:
    candidates = ('recurring', 'pro_pass') if sku != 'image_credits_300' else (sku,)
    attempts = db.query(BillingPurchase).filter_by(**_scope(user)).filter(
        BillingPurchase.sku.in_(candidates), BillingPurchase.status.in_(('pending', 'processing')),
    ).limit(2).all()
    if len(attempts) > 1:
        raise _busy()
    return attempts[0] if attempts else None


def guard_legacy_checkout(db: Session, user: User, sku: str) -> None:
    """Turning off new Stripe checkout must not orphan an open payment attempt."""
    if not settings.stripe_account_id:
        return
    _lock_owner(db, user, sku)
    if _open_attempt(db, user, sku):
        raise _busy()


def create_stripe_checkout(
    db: Session, user: User, sku: str, *, wallet: WalletSelection | None = None, locale: str | None = None,
) -> StripeCheckout:
    if not (settings.stripe_checkout_enabled and settings.stripe_webhook_enabled and settings.stripe_webhook_secret):
        raise StripeBillingError('Checkout and fulfillment must be configured')
    if wallet:
        require_wallet_offer(sku, locale, wallet)
        method, currency, amount = wallet.method, 'cny', wallet.amount_fen
        price_id = getattr(settings, f'stripe_{sku}_cny_price_id')
    else:
        method, currency, amount = 'managed', 'usd', 399
        price_id = stripe_price_id(sku)
    _check_account()
    product_id = _check_price(sku, price_id, currency, amount)
    _lock_owner(db, user, sku)
    live = None
    purchase = _open_attempt(db, user, sku)
    if purchase and purchase.provider_session_id:
        live = stripe_request('GET', f'/checkout/sessions/{purchase.provider_session_id}')
        if (
            live.get('id') != purchase.provider_session_id or live.get('customer') != purchase.customer_id
            or live.get('client_reference_id') != purchase.public_id
            or live.get('livemode') is not (not purchase.test_mode)
        ):
            raise StripeBillingError('Mismatched Checkout Session')
        if (purchase.checkout_method != method and purchase.sku == sku and purchase.status == 'pending'
                and live.get('status') == 'open' and live.get('payment_status') == 'unpaid'
                and checkout_matches(purchase, live)):
            # A cancelled tab leaves an open session. Require Stripe to expire
            # it before issuing another payable URL for a different method.
            live = stripe_request('POST', f'/checkout/sessions/{purchase.provider_session_id}/expire')
            if live.get('id') != purchase.provider_session_id or live.get('status') != 'expired':
                raise _busy()
        if live.get('status') == 'expired' and purchase.status == 'pending':
            purchase.status = 'expired'
            purchase = None
        elif live.get('status') != 'open':
            raise _busy()
    if not purchase:
        purchase = BillingPurchase(**_scope(user), sku=sku, price_id=price_id, product_id=product_id, customer_id=_customer(db, user),
                                   checkout_method=method, currency=currency, amount_total=amount)
        db.add(purchase)
        db.flush()
        attempt_id = purchase.id
        # Persist the business key before any external charge can be created.
        # Retries after lost HTTP responses must use the very same key.
        db.commit()
        _lock_owner(db, user, sku)
        purchase = db.query(BillingPurchase).filter_by(id=attempt_id, **_scope(user)).populate_existing().one()
    if (purchase.status != 'pending' or purchase.sku != sku or purchase.price_id != price_id
            or purchase.product_id != product_id or purchase.checkout_method != method
            or purchase.currency != currency or purchase.amount_total != amount):
        raise _busy()
    if not db.query(BillingCustomerLink.id).filter_by(**_scope(user), customer_id=purchase.customer_id).first():
        raise StripeBillingError('Checkout owner mismatch')
    if not purchase.provider_session_id:
        created = purchase.created_at
        if not created.tzinfo:
            created = created.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - created >= timedelta(hours=23):
            raise _busy()  # Provider idempotency keys expire. Reconcile an ambiguous result manually.
        live = stripe_request('POST', '/checkout/sessions', data=_checkout_data(user, purchase),
                              idempotency_key=f'picspeak:checkout:{purchase.public_id}')
    elif live is None or live.get('id') != purchase.provider_session_id:
        live = stripe_request('GET', f'/checkout/sessions/{purchase.provider_session_id}')
    if (
        live.get('status') != 'open' or not str(live.get('id', '')).startswith('cs_')
        or live.get('livemode') is not (not purchase.test_mode)
        or live.get('customer') != purchase.customer_id or live.get('client_reference_id') != purchase.public_id
        or not checkout_matches(purchase, live)
        or live.get('mode') != ('subscription' if sku == 'recurring' else 'payment')
    ):
        raise StripeBillingError('Checkout Session not available')
    url = _url(live, 'checkout.stripe.com')
    purchase.provider_session_id = live['id']
    db.flush()
    return StripeCheckout(live['id'], url)
