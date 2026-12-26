from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

import pytest
import sqlalchemy as sa
from fastapi import HTTPException
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.deps import CurrentActor
from app.api.routers import billing
from app.core.config import settings
from app.db.models import (
    BillingCustomerLink, BillingMigrationLink, BillingPurchase, BillingSubscription, BillingWebhookEvent,
    User, UserPlan, UserStatus,
)
from app.schemas import BillingCheckoutRequest, CreditPackCheckoutRequest
from app.services import stripe_billing as stripe
from app.services.billing_access import subscription_grants_pro_access


@pytest.fixture
def shop(monkeypatch):
    engine = sa.create_engine('sqlite://')
    metadata = sa.MetaData()
    for model in (User, BillingCustomerLink, BillingMigrationLink, BillingPurchase, BillingSubscription, BillingWebhookEvent):
        table = model.__table__.to_metadata(metadata)
        for column in table.columns:
            if isinstance(column.type, JSONB):
                column.type = sa.JSON()
            if isinstance(column.type, sa.BigInteger):
                column.type = sa.Integer()
    metadata.create_all(engine)
    monkeypatch.setattr(settings, 'app_env', 'dev')
    monkeypatch.setattr(settings, 'lemonsqueezy_webhook_test_mode', True)
    for key, value in dict(account_id='acct_A', test_mode=True, webhook_enabled=True, webhook_secret='fake',
                           checkout_enabled=True, recurring_price_id='price_recurring', recurring_product_id='prod_pro',
                           pro_pass_product_id='prod_pass', image_credits_300_product_id='prod_pack',
                           pro_pass_price_id='price_pro_pass', image_credits_300_price_id='price_image_credits_300').items():
        monkeypatch.setattr(settings, f'stripe_{key}', value)
    with Session(engine, autoflush=False, expire_on_commit=False) as db, patch.object(billing, 'record_product_event'):
        user = User(id=1, public_id='usr_1', username='owner', email='owner@example.test',
                    plan=UserPlan.free, status=UserStatus.active)
        db.add(user)
        db.commit()
        yield db, user
    engine.dispose()


@pytest.fixture
def provider(monkeypatch):
    calls = []
    sessions = {}

    def request(method, path, *, data=None, idempotency_key=None, params=None):
        calls.append((method, path, data, idempotency_key))
        if path == '/account':
            return {'id': 'acct_A'}
        if path == '/customers':
            return {'id': 'cus_owner', 'livemode': False}
        if path.startswith('/prices/'):
            if path.endswith('_cny'):
                product = 'prod_pass' if 'pro_pass' in path else 'prod_pack'
                return dict(id=path.split('/')[-1], active=True, product=product, livemode=False,
                            type='one_time', currency='cny', unit_amount=2800)
            recurring = path == '/prices/price_recurring'
            product = 'prod_pro' if recurring else ('prod_pass' if path == '/prices/price_pro_pass' else 'prod_pack')
            return dict(id=path.split('/')[-1], active=True, product=product, livemode=False,
                        type='recurring' if recurring else 'one_time', currency='usd', unit_amount=399,
                        recurring={'interval': 'month', 'interval_count': 1, 'usage_type': 'licensed'} if recurring else None)
        if path == '/checkout/sessions' and method == 'GET':
            assert params['customer'] == 'cus_owner'
            return {'data': list(sessions.values()), 'has_more': False}
        if path == '/checkout/sessions':
            sid = f'cs_test_{len(sessions)}'
            sessions[sid] = dict(id=sid, livemode=False, mode=data['mode'], status='open', customer=data['customer'],
                                 managed_payments={'enabled': True}, client_reference_id=data['client_reference_id'],
                                 url=f'https://checkout.stripe.com/{sid}')
            sessions[sid]['payment_status'] = 'unpaid'
            if 'allowed_payment_method_types[0]' in data:
                sessions[sid].update(managed_payments=None, payment_method_types=[data['allowed_payment_method_types[0]']],
                                     metadata={'checkout_method': data['metadata[checkout_method]']},
                                     currency='cny', amount_total=2800)
            return sessions[sid]
        if path.endswith('/expire'):
            live = sessions[path.split('/')[-2]]
            live['status'] = 'expired'
            return live
        if path == '/billing_portal/sessions':
            return dict(customer=data['customer'], url='https://billing.stripe.com/session', livemode=False)
        if path.startswith('/checkout/sessions/'):
            return sessions[path.split('/')[-1]]
        raise AssertionError(path)

    monkeypatch.setattr(stripe, 'stripe_request', request)
    return calls, sessions


@pytest.mark.parametrize('locale,offer,sku', [
    ('zh-CN', None, 'pro_pass'), ('zh', 'recurring', 'recurring'), ('en', None, 'recurring'),
    ('ja', 'pro_pass', 'pro_pass'), ('zh', None, 'image_credits_300'),
])
def test_checkout_reuses_attempt_and_binds_customer(shop, provider, locale, offer, sku):
    db, user = shop
    calls, sessions = provider
    actor = CurrentActor(user)

    def checkout():
        if sku == 'image_credits_300':
            return billing.create_image_credit_pack_checkout(CreditPackCheckoutRequest(locale=locale), db, actor)
        return billing.create_billing_checkout(BillingCheckoutRequest(plan='pro', locale=locale, offer=offer), db, actor)

    first = checkout()
    assert first.status == 'created'
    assert first.checkout_url == 'https://checkout.stripe.com/cs_test_0'
    assert first.checkout_url == checkout().checkout_url
    purchase = db.query(BillingPurchase).one()
    assert purchase.customer_id == db.query(BillingCustomerLink).one().customer_id
    assert purchase.sku == sku and purchase.status == 'pending'
    [(_, _, data, key)] = [call for call in calls if call[1] == '/checkout/sessions']
    assert key.endswith(purchase.public_id) and data['managed_payments[enabled]'] == 'true'
    assert data['success_url'] == f'{settings.frontend_origin}/payment-success?purchase={purchase.public_id}'
    assert data['cancel_url'] == f'{settings.frontend_origin}/account/usage'
    assert data['line_items[0][price]'] == f'price_{sku}'
    target = 'subscription_data' if sku == 'recurring' else 'payment_intent_data'
    assert data[f'{target}[metadata][user_public_id]'] == user.public_id
    assert data[f'{target}[metadata][purchase_id]'] == purchase.public_id
    assert data['metadata[sku]'] == sku
    sessions['cs_test_0']['status'] = 'complete'
    with pytest.raises(HTTPException) as exc:
        checkout()
    assert exc.value.status_code == 409
    sessions['cs_test_0']['status'] = 'expired'
    assert checkout().checkout_url != first.checkout_url
    assert purchase.status == 'expired'


@pytest.mark.parametrize('stripe_enabled', [True, False])
def test_purchase_pause_blocks_both_providers_and_products_before_admission(shop, provider, monkeypatch, stripe_enabled):
    db, user = shop
    actor = CurrentActor(user)
    monkeypatch.setattr(settings, 'billing_new_purchases_paused', True)
    monkeypatch.setattr(settings, 'stripe_checkout_enabled', stripe_enabled)
    with patch.object(billing, 'create_checkout_for_user') as legacy_pro, patch.object(
        billing, 'create_image_credit_pack_checkout_for_user',
    ) as legacy_pack:
        for create, payload in (
            (billing.create_billing_checkout, BillingCheckoutRequest(plan='pro')),
            (billing.create_billing_checkout, BillingCheckoutRequest(plan='pro', locale='zh')),
            (billing.create_image_credit_pack_checkout, CreditPackCheckoutRequest()),
        ):
            with pytest.raises(HTTPException) as exc:
                create(payload, db, actor)
            assert exc.value.status_code == 503 and exc.value.detail['code'] == 'BILLING_PURCHASES_PAUSED'
        legacy_pro.assert_not_called()
        legacy_pack.assert_not_called()
    assert not provider[0] and not db.query(BillingPurchase).count()
    user.plan = UserPlan.pro
    assert billing.create_billing_checkout(BillingCheckoutRequest(plan='pro'), db, CurrentActor(user)).status == 'already_active'


def test_swapped_same_price_products_fail_before_new_customer_or_checkout(shop, provider, monkeypatch):
    db, user = shop
    monkeypatch.setattr(settings, 'stripe_pro_pass_price_id', 'price_image_credits_300')
    monkeypatch.setattr(settings, 'stripe_image_credits_300_price_id', 'price_pro_pass')
    for sku in ('pro_pass', 'image_credits_300'):
        with pytest.raises(stripe.StripeBillingError):
            stripe.create_stripe_checkout(db, user, sku)
    assert not any(call[0] == 'POST' for call in provider[0])
    assert not db.query(BillingPurchase).count()


def test_live_key_is_rejected_in_test_environment(shop):
    with patch.multiple(settings, stripe_test_mode=False, stripe_secret_key='sk_live_fixture'), patch.object(
        stripe.httpx, 'request',
    ) as request, pytest.raises(stripe.StripeBillingError):
        stripe.stripe_request('GET', '/account')
    request.assert_not_called()


def test_credit_only_ls_buyer_requires_import_before_customer_creation(shop, provider):
    db, user = shop
    db.add(BillingWebhookEvent(user_id=user.id, provider='lemonsqueezy', test_mode=True,
                               event_name='order_created', outcome='credit_pack_granted', event_hash='ls-order'))
    db.commit()
    with pytest.raises(HTTPException) as exc:
        stripe.create_stripe_checkout(db, user, 'image_credits_300')
    assert exc.value.status_code == 409
    assert not any(method == 'POST' for method, *_ in provider[0])


def test_lost_response_retry_uses_same_idempotency_key(shop, provider):
    db, user = shop
    original = stripe.stripe_request
    with patch.object(stripe, 'stripe_request') as mock:

        def lost(method, path, **kwargs):
            if path == '/checkout/sessions':
                raise stripe.StripeBillingError()
            return original(method, path, **kwargs)

        mock.side_effect = lost
        with pytest.raises(stripe.StripeBillingError):
            stripe.create_stripe_checkout(db, user, 'pro_pass')
        key = mock.call_args.kwargs['idempotency_key']
    db.rollback()
    stripe.create_stripe_checkout(db, user, 'pro_pass')
    assert provider[0][-1][-1] == key
    assert db.query(BillingPurchase).count() == 1


def test_rollback_does_not_reopen_legacy_checkout_during_a_pending_stripe_payment(shop, provider):
    db, user = shop
    stripe.create_stripe_checkout(db, user, 'recurring')
    db.commit()
    with patch.object(settings, 'stripe_checkout_enabled', False), patch.object(
        billing, 'create_checkout_for_user',
    ) as legacy, pytest.raises(HTTPException):
        billing.create_billing_checkout(BillingCheckoutRequest(plan='pro'), db, CurrentActor(user))
    legacy.assert_not_called()


def test_portal_mapping_and_suspended_checkout(shop, provider):
    db, user = shop
    row = BillingSubscription(user_id=user.id, provider='stripe', store_id='acct_A', test_mode=True,
                              provider_customer_id='cus_owner', provider_subscription_id='sub_1',
                              purchase_kind='recurring', status='past_due')
    db.add(row)
    db.commit()
    with pytest.raises(HTTPException):
        billing.get_billing_portal(db, CurrentActor(user))
    assert not provider[0]
    db.add(BillingCustomerLink(user_id=user.id, provider='stripe', account_id='acct_A',
                               customer_id='cus_owner', test_mode=True))
    db.commit()
    with pytest.raises(HTTPException) as err:
        stripe.create_stripe_checkout(db, user, 'recurring')
    assert err.value.status_code == 409 and not provider[1]
    with patch.object(settings, 'stripe_checkout_enabled', False), patch.object(settings, 'billing_new_purchases_paused', True):
        assert billing.get_billing_portal(db, CurrentActor(user)).portal_url == 'https://billing.stripe.com/session'
    for field, value in [('superseded_at', datetime.now(timezone.utc)), ('test_mode', False),
                         ('store_id', 'acct_other'), ('billing_owner', 'lemonsqueezy'), ('purchase_kind', 'pro_pass')]:
        with patch.object(row, field, value), pytest.raises(HTTPException):
            db.flush()
            billing.get_billing_portal(db, CurrentActor(user))
        db.flush()


def test_access_requires_authority_and_unexpired_payment(shop):
    now = datetime.now(timezone.utc)
    row = BillingSubscription(provider='stripe', store_id='acct_A', test_mode=True, status='active',
                              renews_at=now + timedelta(days=10))
    assert not subscription_grants_pro_access(row)
    row.paid_through = now + timedelta(days=1)
    assert subscription_grants_pro_access(row)
    with patch.object(settings, 'lemonsqueezy_webhook_test_mode', False):
        assert not subscription_grants_pro_access(row)
    assert not subscription_grants_pro_access(row, now=row.paid_through)
    with patch.object(settings, 'app_env', 'production'):
        assert not subscription_grants_pro_access(row)
    row.billing_owner = 'lemonsqueezy'
    assert not subscription_grants_pro_access(row)
    row.provider = 'lemonsqueezy'
    row.superseded_at = now
    assert not subscription_grants_pro_access(row)


def test_pending_migration_and_missing_configuration_fail_closed(shop, provider):
    db, user = shop
    db.add(BillingMigrationLink(user_id=user.id, account_id='acct_A', test_mode=True, ls_customer_id='1',
                                ls_subscription_id='2', stripe_customer_id='cus_owner', batch='test'))
    db.commit()
    with pytest.raises(HTTPException):
        stripe.create_stripe_checkout(db, user, 'recurring')
    with patch.object(settings, 'stripe_webhook_enabled', False), pytest.raises(stripe.StripeBillingError):
        stripe.create_stripe_checkout(db, user, 'pro_pass')
    with patch.object(settings, 'stripe_pro_pass_price_id', 'price_recurring'), pytest.raises(stripe.StripeBillingError):
        stripe.create_stripe_checkout(db, user, 'pro_pass')
    assert not provider[1]


def test_transport_rejects_test_secret_in_production(shop):
    with patch.object(settings, 'app_env', 'production'), patch.object(settings, 'stripe_secret_key', 'sk_test_fake'), \
            patch.object(stripe.httpx, 'request') as request, pytest.raises(stripe.StripeBillingError):
        stripe.stripe_request('GET', '/account')
    request.assert_not_called()


@pytest.mark.parametrize('path,overrides', [
    ('/account', {'id': 'acct_other'}),
    ('/prices/price_recurring', {'unit_amount': 199}),
    ('/prices/price_recurring', {'type': 'one_time'}),
    ('/prices/price_recurring', {'product': 'prod_other'}),
    ('/checkout/sessions', {'url': 'https://not-stripe.example.test'}),
    ('/checkout/sessions', {'managed_payments': {'enabled': False}}),
    ('/checkout/sessions', {'customer': 'cus_other'}),
    ('/checkout/sessions', {'livemode': True}),
])
def test_provider_mismatch_never_returns_a_checkout_url(shop, provider, path, overrides):
    db, user = shop
    original = stripe.stripe_request

    def wrong(method, resource, **kwargs):
        result = original(method, resource, **kwargs)
        return {**result, **overrides} if resource == path else result

    with patch.object(stripe, 'stripe_request', wrong), pytest.raises(HTTPException) as exc:
        billing.create_billing_checkout(BillingCheckoutRequest(plan='pro'), db, CurrentActor(user))
    assert exc.value.status_code == 503
    assert not db.query(BillingPurchase).filter(BillingPurchase.provider_session_id.is_not(None)).first()


def test_unmapped_ls_customer_is_not_duplicated(shop, provider):
    db, user = shop
    db.add(BillingSubscription(user_id=user.id, provider='lemonsqueezy', test_mode=True,
                               provider_customer_id='123', status='expired'))
    db.commit()
    with pytest.raises(HTTPException) as exc:
        stripe.create_stripe_checkout(db, user, 'recurring')
    assert exc.value.detail['code'] == 'BILLING_MAPPING_REQUIRED'
    assert not any(call[0] == 'POST' for call in provider[0])


@pytest.mark.parametrize('legacy_value', ['select', 'CN', 'other'])
def test_legacy_region_field_never_routes_buyers_away_from_managed_payments(shop, provider, legacy_value):
    db, user = shop
    actor = CurrentActor(user)
    # Cached clients can still send the retired picker field. It has no effect.
    fields = {'locale': 'zh', 'billing_region': legacy_value}
    pro = billing.create_billing_checkout(BillingCheckoutRequest(plan='pro', **fields), db, actor)
    pack = billing.create_image_credit_pack_checkout(CreditPackCheckoutRequest(**fields), db, actor)
    assert pro.checkout_url == 'https://checkout.stripe.com/cs_test_0'
    assert pack.checkout_url == 'https://checkout.stripe.com/cs_test_1'
    sessions = [data for _, path, data, _ in provider[0] if path == '/checkout/sessions']
    assert [data['metadata[sku]'] for data in sessions] == ['pro_pass', 'image_credits_300']
    assert all(data['managed_payments[enabled]'] == 'true' for data in sessions)


def test_legacy_provider_still_creates_checkout_when_stripe_disabled(shop, provider, monkeypatch):
    db, user = shop
    monkeypatch.setattr(settings, 'stripe_checkout_enabled', False)
    with patch.object(billing, 'create_checkout_for_user') as legacy:
        legacy.return_value = stripe.StripeCheckout('fixture', 'https://picspeak.lemonsqueezy.com/buy/example')
        result = billing.create_billing_checkout(BillingCheckoutRequest(plan='pro', locale='zh'), db, CurrentActor(user))
        assert result.status == 'created' and result.checkout_url == legacy.return_value.checkout_url
        legacy.assert_called_once_with(user, locale='zh')
    assert not provider[0]


@pytest.fixture
def wallets(monkeypatch):
    for key in ('alipay', 'wechat_pay'):
        monkeypatch.setattr(settings, f'stripe_{key}_enabled', True)
    for sku in ('pro_pass', 'image_credits_300'):
        monkeypatch.setattr(settings, f'stripe_{sku}_cny_price_id', f'price_{sku}_cny')
        monkeypatch.setattr(settings, f'stripe_{sku}_cny_fen', 2800)
    return dict(method='alipay', amount_fen=2800, confirmed_country='CN')


@pytest.mark.parametrize('method', ('alipay', 'wechat_pay'))
@pytest.mark.parametrize('sku', ('pro_pass', 'image_credits_300'))
def test_chinese_wallet_is_explicit_single_method_and_reusable(shop, provider, wallets, method, sku):
    db, user = shop
    calls, _ = provider
    wallets['method'] = method
    assert stripe.wallet_offers()[sku] == {'amount_fen': 2800, 'methods': ['alipay', 'wechat_pay']}
    for _ in range(2):
        if sku == 'pro_pass':
            request = BillingCheckoutRequest(plan='pro', locale='zh', wallet=wallets)
            response = billing.create_billing_checkout(request, db, CurrentActor(user))
        else:
            request = CreditPackCheckoutRequest(locale='zh', currency='cny', wallet=wallets)
            response = billing.create_image_credit_pack_checkout(request, db, CurrentActor(user))
            assert (response.currency, response.price) == ('cny', '¥28.00')
        assert response.checkout_url == 'https://checkout.stripe.com/cs_test_0'
    purchase = db.query(BillingPurchase).one()
    assert (purchase.checkout_method, purchase.amount_total, purchase.currency) == (method, 2800, 'cny')
    [data] = [call[2] for call in calls if call[1] == '/checkout/sessions']
    assert 'managed_payments[enabled]' not in data
    assert 'payment_method_types[0]' not in data
    assert data['allowed_payment_method_types[0]'] == method
    assert data['mode'] == 'payment' and data['line_items[0][price]'] == f'price_{sku}_cny'
    assert data['payment_intent_data[metadata][checkout_method]'] == method
    assert data['billing_address_collection'] == 'required'
    assert data.get('payment_method_options[wechat_pay][client]') == ('web' if method == 'wechat_pay' else None)


def test_wallet_disabled_wrong_quote_or_non_chinese_never_falls_back(shop, provider, wallets, monkeypatch):
    db, user = shop
    calls, _ = provider
    for locale, offer, amount in [('en', 'pro_pass', 2800), ('ja', None, 2800), ('zh', 'recurring', 2800), ('zh', None, 1)]:
        payload = BillingCheckoutRequest(plan='pro', locale=locale, offer=offer, wallet=dict(wallets, amount_fen=amount))
        with pytest.raises(HTTPException) as exc:
            billing.create_billing_checkout(payload, db, CurrentActor(user))
        assert exc.value.status_code == 409
    for key in ('stripe_checkout_enabled', 'stripe_alipay_enabled', 'stripe_webhook_enabled'):
        with patch.object(settings, key, False):
            assert 'alipay' not in stripe.wallet_offers().get('pro_pass', {}).get('methods', [])
            with pytest.raises(HTTPException):
                billing.create_billing_checkout(BillingCheckoutRequest(plan='pro', locale='zh', wallet=wallets),
                                                db, CurrentActor(user))
            with pytest.raises(HTTPException):
                billing.create_image_credit_pack_checkout(
                    CreditPackCheckoutRequest(locale='zh', currency='cny', wallet=wallets), db, CurrentActor(user))
    assert not calls and not db.query(BillingPurchase).count()
    monkeypatch.setattr(settings, 'stripe_pro_pass_cny_fen', 1234)
    with pytest.raises(HTTPException):
        billing.create_billing_checkout(BillingCheckoutRequest(
            plan='pro', locale='zh', wallet=dict(wallets, amount_fen=1234)), db, CurrentActor(user))
    assert not db.query(BillingPurchase).count()


@pytest.mark.parametrize('override', [
    {'method': 'card'}, {'amount_fen': '2800'}, {'confirmed_country': 'JP'}, {'price_id': 'price_fake'},
])
def test_wallet_request_rejects_untrusted_fields(wallets, override):
    with pytest.raises(ValueError):
        BillingCheckoutRequest(plan='pro', locale='zh', wallet=wallets | override)
    wallets.pop('confirmed_country')
    with pytest.raises(ValueError):
        CreditPackCheckoutRequest(locale='zh', currency='cny', wallet=wallets)


def test_changing_method_expires_only_an_open_unpaid_attempt(shop, provider, wallets):
    db, user = shop
    calls, sessions = provider
    actor = CurrentActor(user)
    billing.create_billing_checkout(BillingCheckoutRequest(plan='pro', locale='zh'), db, actor)
    assert sessions['cs_test_0']['managed_payments']['enabled']
    wallet = BillingCheckoutRequest(plan='pro', locale='zh', wallet=wallets)
    billing.create_billing_checkout(wallet, db, actor)
    assert sessions['cs_test_0']['status'] == 'expired'
    assert db.query(BillingPurchase).filter_by(status='pending').one().checkout_method == 'alipay'
    sessions['cs_test_1']['payment_status'] = 'paid'
    with pytest.raises(HTTPException) as exc:
        billing.create_billing_checkout(BillingCheckoutRequest(plan='pro', locale='zh'), db, actor)
    assert exc.value.status_code == 409
    assert [path for _, path, _, _ in calls if path.endswith('/expire')] == ['/checkout/sessions/cs_test_0/expire']


@pytest.mark.parametrize('sku', ['recurring', 'pro_pass', 'image_credits_300'])
def test_rollback_rechecks_an_expired_stripe_session_before_allowing_ls(shop, provider, sku):
    db, user = shop
    result = stripe.create_stripe_checkout(db, user, sku)
    db.commit()
    provider[1][result.checkout_id]['status'] = 'expired'
    with patch.object(settings, 'stripe_checkout_enabled', False):
        stripe.guard_legacy_checkout(db, user, 'recurring' if sku == 'pro_pass' else sku)
    assert db.query(BillingPurchase).one().status == 'expired'


@pytest.mark.parametrize('wrong', [{'customer': 'other'}, {'livemode': True}, {'client_reference_id': 'other'},
                                    {'payment_status': 'paid'}, {'managed_payments': None}])
def test_rollback_never_releases_mismatched_or_paid_session(shop, provider, wrong):
    db, user = shop
    result = stripe.create_stripe_checkout(db, user, 'recurring')
    db.commit()
    provider[1][result.checkout_id].update(status='expired', **wrong)
    with pytest.raises((HTTPException, stripe.StripeBillingError)):
        stripe.guard_legacy_checkout(db, user, 'pro_pass')
    assert db.query(BillingPurchase).one().status == 'pending'


@pytest.mark.parametrize('source,target', [('recurring', 'pro_pass'), ('pro_pass', 'recurring')])
def test_switch_pro_terms_expires_only_open_unpaid_session(shop, provider, source, target):
    db, user = shop
    old = stripe.create_stripe_checkout(db, user, source)
    db.commit()
    remote = provider[1][old.checkout_id]
    remote['payment_status'] = 'paid'
    with pytest.raises(HTTPException):
        stripe.create_stripe_checkout(db, user, target)
    assert remote['status'] == 'open'
    remote['payment_status'] = 'unpaid'
    new = stripe.create_stripe_checkout(db, user, target)
    assert old.checkout_id != new.checkout_id and remote['status'] == 'expired'
    assert db.query(BillingPurchase).filter_by(status='pending').one().sku == target


@pytest.mark.parametrize('category,expected', [
    ('provider_http_400', 'failed'), ('provider_http_422', 'failed'), ('provider_http_409', 'pending'),
    ('provider_http_429', 'pending'), ('provider_timeout', 'pending'), ('provider_http_500', 'pending'),
])
def test_rejected_session_releases_order_but_ambiguous_errors_keep_key(shop, provider, category, expected):
    db, user = shop
    original = stripe.stripe_request

    def fail(method, path, **kwargs):
        if path == '/checkout/sessions':
            raise stripe.StripeBillingError(category=category)
        return original(method, path, **kwargs)

    with patch.object(stripe, 'stripe_request', fail), pytest.raises(stripe.StripeBillingError):
        stripe.create_stripe_checkout(db, user, 'pro_pass')
    db.rollback()
    old = db.query(BillingPurchase).one()
    assert old.status == expected
    stripe.create_stripe_checkout(db, user, 'pro_pass')
    assert (old.provider_session_id is None) == (expected == 'failed')


@pytest.mark.parametrize('legacy,remote', [(True, False), (False, False), (False, True)])
def test_sessionless_stale_order_reconciles_before_replacement(shop, provider, legacy, remote):
    db, user = shop
    old = stripe.create_stripe_checkout(db, user, 'recurring')
    order = db.query(BillingPurchase).one()
    order.provider_session_id = None
    order.created_at = datetime.now(timezone.utc) - timedelta(days=60)
    db.commit()
    if remote:
        provider[1][old.checkout_id]['status'] = 'complete'
        with pytest.raises(HTTPException):
            stripe.create_stripe_checkout(db, user, 'recurring')
        assert order.status == 'pending'
        provider[1][old.checkout_id]['status'] = 'expired'
    else:
        provider[1].clear()
    if legacy:
        stripe.guard_legacy_checkout(db, user, 'pro_pass')
    else:
        stripe.create_stripe_checkout(db, user, 'pro_pass')
    assert order.status == 'expired'


@pytest.mark.parametrize('sub_id', ['', '   ', ' \t\n'])
def test_blank_historical_subscription_id_does_not_block_checkout(shop, provider, sub_id):
    db, user = shop
    db.add(BillingSubscription(user_id=user.id, provider='lemonsqueezy', status='active', test_mode=True,
                               provider_subscription_id=sub_id, ends_at=datetime.now(timezone.utc) - timedelta(days=1)))
    db.commit()
    assert stripe.create_stripe_checkout(db, user, 'pro_pass').checkout_url


def test_recovery_checks_later_pages_and_fails_closed_when_listing_is_incomplete(shop, provider):
    db, user = shop
    old = stripe.create_stripe_checkout(db, user, 'pro_pass')
    row = db.query(BillingPurchase).one()
    row.provider_session_id = None
    row.created_at = datetime.now(timezone.utc) - timedelta(hours=25)
    db.commit()
    original = stripe.stripe_request

    def pages(method, path, **kw):
        if path == '/checkout/sessions' and method == 'GET':
            if 'starting_after' not in kw['params']:
                return {'data': [{'id': 'cs_other'}], 'has_more': True}
            assert kw['params']['starting_after'] == 'cs_other'
        return original(method, path, **kw)

    with patch.object(stripe, 'stripe_request', pages):
        assert stripe.create_stripe_checkout(db, user, 'pro_pass') == old
    assert len(provider[1]) == 1
    db.rollback()

    def broken(method, path, **kw):
        if path == '/checkout/sessions' and method == 'GET':
            return {'data': []}
        return original(method, path, **kw)

    with patch.object(stripe, 'stripe_request', broken), pytest.raises(stripe.StripeBillingError):
        stripe.guard_legacy_checkout(db, user, 'recurring')
    assert row.status == 'pending'


def test_expiry_releases_legacy_checkout_with_no_second_stripe_session(shop, provider, monkeypatch):
    db, user = shop
    session = stripe.create_stripe_checkout(db, user, 'recurring')
    db.commit()
    provider[1][session.checkout_id]['status'] = 'expired'
    monkeypatch.setattr(settings, 'stripe_checkout_enabled', False)
    with patch.object(billing, 'create_checkout_for_user', return_value=stripe.StripeCheckout(
        'ls_example', 'https://picspeak.lemonsqueezy.com/buy/example',
    )) as legacy:
        result = billing.create_billing_checkout(BillingCheckoutRequest(plan='pro'), db, CurrentActor(user))
    assert result.status == 'created' and legacy.call_count == 1 and len(provider[1]) == 1
    assert db.query(BillingPurchase).one().status == 'expired'
