from __future__ import annotations

import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

import sqlalchemy as sa
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.deps import get_db
from app.api.routers import billing
from app.core.security import create_access_token
from app.db.models import BillingSubscription, User, UserPlan, UserStatus
from app.services.lemonsqueezy import LemonSqueezyAPIError, LemonSqueezyConfigurationError


class BillingPortalRouteTests(unittest.TestCase):
    """Exercise HTTP, real bearer authentication and ORM ownership filters.

    Copied SQLite table types avoid global model changes. Quota snapshots and
    provider calls are stubbed; these tests do not claim live-provider coverage.
    """

    def setUp(self) -> None:
        self.engine = sa.create_engine(
            'sqlite://', connect_args={'check_same_thread': False}, poolclass=StaticPool,
        )
        metadata = sa.MetaData()
        for model in (User, BillingSubscription):
            table = model.__table__.to_metadata(metadata)
            for column in table.columns:
                if isinstance(column.type, JSONB):
                    column.type = sa.JSON()
                elif isinstance(column.type, sa.BigInteger):
                    column.type = sa.Integer()
        metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine, expire_on_commit=False)
        self.user_count = 0
        self.subscription_count = 0

        def db_dependency():
            with self.Session() as db:
                try:
                    yield db
                except Exception:
                    db.rollback()
                    raise

        app = FastAPI()
        app.include_router(billing.router, prefix='/api/v1')
        app.dependency_overrides[get_db] = db_dependency
        self.client = TestClient(app)
        self.client.__enter__()
        self.addCleanup(self.engine.dispose)
        self.addCleanup(self.client.__exit__, None, None, None)
        self.retrieve = self.start_patch(patch.object(billing, 'retrieve_subscription', return_value={'attributes': {}}))
        self.start_patch(patch.object(billing.settings, 'lemonsqueezy_pro_checkout_url', ''))
        self.start_patch(patch.object(billing.settings, 'lemonsqueezy_webhook_test_mode', False))
        self.start_patch(patch.object(billing, 'user_usage_snapshot', return_value={}))
        self.start_patch(patch.object(billing, 'guest_usage_snapshot', return_value={}))
        self.start_patch(patch.object(billing, '_generation_credit_usage_snapshot', return_value={}))
        self.start_patch(patch('app.api.deps.enforce_guest_api_rate_limit'))

    def start_patch(self, patcher):
        result = patcher.start()
        self.addCleanup(patcher.stop)
        return result

    def user(self, plan: UserPlan = UserPlan.free) -> User:
        self.user_count += 1
        user = User(
            id=self.user_count, public_id=f'usr_portal_{self.user_count}',
            email=f'portal{self.user_count}@example.test', username=f'portal{self.user_count}',
            plan=plan, status=UserStatus.active,
        )
        with self.Session() as db:
            db.add(user)
            db.commit()
        return user

    def subscription(
        self, user: User, *, status: str = 'active', provider: str = 'lemonsqueezy',
        portal_url: str | None = 'https://picspeak.lemonsqueezy.com/billing?token=stored',
        ends_at: datetime | None = None,
    ) -> BillingSubscription:
        self.subscription_count += 1
        subscription = BillingSubscription(
            id=self.subscription_count, user_id=user.id, provider=provider,
            provider_subscription_id=f'sub_{self.subscription_count}', status=status,
            customer_portal_url=portal_url, ends_at=ends_at,
        )
        with self.Session() as db:
            db.add(subscription)
            db.commit()
        return subscription

    def get(self, path: str, user: User):
        token = create_access_token({'sub': user.public_id, 'role': 'guest' if user.plan == UserPlan.guest else 'user'})
        return self.client.get(f'/api/v1{path}', headers={'Authorization': f'Bearer {token}'})

    def test_usage_and_portal_remain_accessible_after_entitlement_downgrade(self) -> None:
        for subscription_status in ('active', 'past_due', 'unpaid', 'expired'):
            with self.subTest(status=subscription_status):
                user = self.user(UserPlan.pro)
                subscription = self.subscription(user, status=subscription_status)
                expected_plan = 'pro' if subscription_status == 'active' else 'free'

                usage = self.get('/me/usage', user)
                self.assertEqual(usage.status_code, 200, usage.text)
                self.assertEqual(usage.json()['plan'], expected_plan)
                self.assertTrue(usage.json()['billing_portal_available'])
                self.assertEqual(usage.json()['billing_subscription']['status'], subscription_status)
                if expected_plan == 'free':
                    self.assertIsNone(usage.json()['subscription'])
                self.retrieve.reset_mock()

                response = self.get('/billing/portal', user)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json()['portal_url'], subscription.customer_portal_url)
                self.retrieve.assert_called_once_with(subscription.provider_subscription_id)
                with self.Session() as db:
                    self.assertEqual(db.get(User, user.id).plan.value, expected_plan)
                    self.assertEqual(db.get(BillingSubscription, subscription.id).status, subscription_status)

    def test_usage_serializes_soft_reminder_without_changing_unlimited_quota_contract(self) -> None:
        user = self.user(UserPlan.pro)
        self.subscription(user)
        reset = datetime(2026, 12, 1, tzinfo=timezone.utc)
        with patch.object(billing, 'user_usage_snapshot', return_value={
            'monthly_total': None, 'monthly_used': None, 'monthly_remaining': None,
            'monthly_soft_limit': 150, 'monthly_soft_used': 151, 'monthly_soft_reached': True,
            'monthly_soft_resets_at': reset,
            'monthly_soft_rate_limit_per_minute': 2,
        }):
            response = self.get('/me/usage', user)
        self.assertEqual(response.status_code, 200, response.text)
        quota = response.json()['quota']
        self.assertIsNone(quota['monthly_total'])
        self.assertIsNone(quota['monthly_remaining'])
        self.assertEqual(quota['monthly_soft_limit'], 150)
        self.assertEqual(quota['monthly_soft_used'], 151)
        self.assertTrue(quota['monthly_soft_reached'])
        self.assertEqual(quota['monthly_soft_resets_at'], '2026-12-01T00:00:00Z')
        self.assertEqual(quota['monthly_soft_rate_limit_per_minute'], 2)

    def test_cancelled_subscription_can_manage_after_its_paid_period_ends(self) -> None:
        user = self.user()
        subscription = self.subscription(
            user, status='cancelled', ends_at=datetime.now(timezone.utc) - timedelta(days=1),
        )
        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['portal_url'], subscription.customer_portal_url)
        with self.Session() as db:
            self.assertEqual(db.get(User, user.id).plan, UserPlan.free)

    def test_guest_with_provider_record_is_rejected_before_lookup_or_refresh(self) -> None:
        user = self.user(UserPlan.guest)
        self.subscription(user)
        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()['detail']['code'], 'AUTH_LOGIN_REQUIRED')
        self.retrieve.assert_not_called()
        with self.Session() as db:
            self.assertEqual(db.get(User, user.id).plan, UserPlan.guest)

    def test_missing_auth_does_not_create_a_guest(self) -> None:
        response = self.client.get('/api/v1/billing/portal')
        self.assertEqual(response.status_code, 401)
        self.assertNotIn('set-cookie', response.headers)
        self.retrieve.assert_not_called()
        with self.Session() as db:
            self.assertEqual(db.query(User).count(), 0)

    def test_users_without_provider_subscription_cannot_use_store_fallback(self) -> None:
        for plan in (UserPlan.free, UserPlan.pro):
            with self.subTest(plan=plan):
                user = self.user(plan)
                with patch.object(billing.settings, 'lemonsqueezy_pro_checkout_url', 'https://picspeak.lemonsqueezy.com/buy/pro'):
                    response = self.get('/billing/portal', user)
                self.assertEqual(response.status_code, 404)
                self.assertEqual(response.json()['detail']['code'], 'BILLING_SUBSCRIPTION_NOT_FOUND')
                self.retrieve.assert_not_called()
                usage = self.get('/me/usage', user)
                self.assertFalse(usage.json()['billing_portal_available'])

    def test_activation_only_account_and_other_owners_records_do_not_grant_portal(self) -> None:
        user = self.user()
        other = self.user(UserPlan.pro)
        self.subscription(user, provider='activation_code')
        self.subscription(other)

        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()['detail']['code'], 'BILLING_SUBSCRIPTION_NOT_FOUND')
        self.retrieve.assert_not_called()
        usage = self.get('/me/usage', user)
        self.assertEqual(usage.json()['plan'], 'pro')
        self.assertEqual(usage.json()['subscription']['provider'], 'activation_code')
        self.assertFalse(usage.json()['billing_portal_available'])
        self.assertIsNone(usage.json()['billing_subscription'])

    def test_billing_status_keeps_failed_payment_separate_from_valid_activation(self) -> None:
        user = self.user()
        recurring = self.subscription(user, status='past_due')
        self.subscription(user, provider='activation_code', ends_at=datetime.now(timezone.utc) + timedelta(days=20))
        with self.Session() as db:
            db.get(BillingSubscription, recurring.id).last_payment_status = 'failed'
            db.commit()

        response = self.get('/me/usage', user)
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result['plan'], 'pro')
        self.assertEqual(result['subscription']['provider'], 'activation_code')
        self.assertEqual(result['billing_subscription']['status'], 'past_due')
        self.assertEqual(result['billing_subscription']['last_payment_status'], 'failed')
        self.assertIsNone(result['billing_subscription']['renewal_pending_until'])
        self.assertEqual(set(result['billing_subscription']), {
            'provider', 'status', 'cancelled', 'renews_at', 'ends_at',
            'current_period_ends_at', 'last_payment_status', 'renewal_pending_until',
        })

    def test_usage_distinguishes_pending_renewal_from_paid_period(self) -> None:
        user = self.user()
        paid = datetime.now(timezone.utc).replace(microsecond=0) - timedelta(minutes=5)
        subscription = self.subscription(user, provider='stripe', ends_at=paid, portal_url=None)
        with self.Session() as db:
            row = db.get(BillingSubscription, subscription.id)
            row.store_id = 'acct_local'
            row.billing_owner = 'stripe'
            row.purchase_kind = 'recurring'
            row.paid_through = paid
            row.renews_at = paid + timedelta(days=31)
            row.last_payment_status = 'success'
            row.raw_payload = {'renewal_pending': True}
            db.commit()
        with patch.multiple(billing.settings, stripe_test_mode=False, stripe_account_id='acct_local',
                            lemonsqueezy_checkout_test_mode=False,
                            stripe_renewal_grace_hours=3):
            result = self.get('/me/usage', user).json()
            self.assertEqual(result['plan'], 'pro')
            self.assertEqual(datetime.fromisoformat(result['subscription']['current_period_ends_at']), paid)
            expiry = result['billing_subscription']['renewal_pending_until']
            self.assertEqual(datetime.fromisoformat(expiry), paid + timedelta(hours=3))
            with patch.object(billing.settings, 'stripe_renewal_grace_hours', 0):
                result = self.get('/me/usage', user).json()
                self.assertEqual(result['plan'], 'free')
                self.assertIsNone(result['billing_subscription']['renewal_pending_until'])

    def test_current_subscription_takes_priority_over_newer_expired_history(self) -> None:
        user = self.user()
        self.subscription(user, status='active')
        self.subscription(user, status='expired')
        result = self.get('/me/usage', user).json()
        self.assertEqual(result['plan'], 'pro')
        self.assertEqual(result['billing_subscription']['status'], 'active')

    def test_valid_pass_does_not_hide_a_recurring_payment_failure(self) -> None:
        user = self.user()
        recurring = self.subscription(user, status='past_due')
        active_pass = self.subscription(user, ends_at=datetime.now(timezone.utc) + timedelta(days=20))
        with self.Session() as db:
            db.get(BillingSubscription, recurring.id).last_payment_status = 'failed'
            pass_record = db.get(BillingSubscription, active_pass.id)
            pass_record.provider_subscription_id = None
            pass_record.provider_order_id = 'legacy_pass'
            db.commit()

        response = self.get('/me/usage', user)
        self.assertEqual(response.status_code, 200, response.text)
        result = response.json()
        self.assertEqual(result['plan'], 'pro')
        self.assertEqual(result['subscription']['status'], 'active')
        self.assertEqual(datetime.fromisoformat(result['subscription']['ends_at']).replace(tzinfo=timezone.utc), active_pass.ends_at)
        self.assertEqual(result['billing_subscription']['status'], 'past_due')
        self.assertEqual(result['billing_subscription']['last_payment_status'], 'failed')
        self.assertTrue(result['billing_portal_available'])

        portal = self.get('/billing/portal', user)
        self.assertEqual(portal.status_code, 200, portal.text)
        self.retrieve.assert_called_once_with(recurring.provider_subscription_id)

    def test_refunded_pass_is_reported_without_restoring_paid_access(self) -> None:
        user = self.user()
        refunded = self.subscription(user, status='refunded')
        with self.Session() as db:
            record = db.get(BillingSubscription, refunded.id)
            record.provider_subscription_id = None
            db.commit()
        result = self.get('/me/usage', user).json()
        self.assertEqual(result['plan'], 'free')
        self.assertIsNone(result['subscription'])
        self.assertFalse(result['billing_portal_available'])
        self.assertEqual(result['billing_subscription']['status'], 'refunded')

    def test_test_billing_history_is_not_exposed_as_live_billing_state(self) -> None:
        user = self.user()
        record = self.subscription(user, status='expired')
        with self.Session() as db:
            db.get(BillingSubscription, record.id).test_mode = True
            db.commit()
        result = self.get('/me/usage', user).json()
        self.assertIsNone(result['billing_subscription'])
        self.assertFalse(result['billing_portal_available'])
        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 404)
        self.retrieve.assert_not_called()

    def test_production_never_routes_to_test_billing_even_with_test_mode_configured(self) -> None:
        user = self.user()
        record = self.subscription(user, status='expired')
        with self.Session() as db:
            db.get(BillingSubscription, record.id).test_mode = True
            db.commit()
        with patch.object(billing.settings, 'app_env', 'production'), patch.object(billing.settings, 'lemonsqueezy_webhook_test_mode', True):
            usage = self.get('/me/usage', user).json()
            self.assertIsNone(usage['billing_subscription'])
            self.assertFalse(usage['billing_portal_available'])
            self.assertEqual(self.get('/billing/portal', user).status_code, 404)

    def test_portal_selects_only_the_owners_lemonsqueezy_record(self) -> None:
        user = self.user()
        other = self.user(UserPlan.pro)
        owned = self.subscription(user, status='past_due')
        self.subscription(other, portal_url='https://other.example.test/private')
        activation = self.subscription(user, provider='activation_code', portal_url='https://activation.example.test/private')

        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['portal_url'], owned.customer_portal_url)
        self.retrieve.assert_called_once_with(owned.provider_subscription_id)
        with self.Session() as db:
            self.assertEqual(db.get(BillingSubscription, activation.id).raw_payload, {})

    def test_provider_refresh_persists_new_url_without_restoring_pro(self) -> None:
        user = self.user()
        subscription = self.subscription(user, status='unpaid')
        fresh_url = 'https://picspeak.lemonsqueezy.com/billing?token=fresh'
        self.retrieve.return_value = {'attributes': {'urls': {'customer_portal': fresh_url}}}

        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['portal_url'], fresh_url)
        with self.Session() as db:
            self.assertEqual(db.get(BillingSubscription, subscription.id).customer_portal_url, fresh_url)
            self.assertEqual(db.get(User, user.id).plan, UserPlan.free)

    def test_provider_failures_keep_cached_recovery_link_available(self) -> None:
        user = self.user()
        subscription = self.subscription(user, status='expired')
        for error in (LemonSqueezyAPIError('unavailable'), LemonSqueezyConfigurationError('not configured')):
            with self.subTest(error=type(error).__name__):
                self.retrieve.side_effect = error
                response = self.get('/billing/portal', user)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()['portal_url'], subscription.customer_portal_url)

    def test_provider_failure_uses_store_fallback_for_owned_record_without_url(self) -> None:
        user = self.user()
        self.subscription(user, status='past_due', portal_url=None)
        self.retrieve.side_effect = LemonSqueezyAPIError('unavailable')
        with patch.object(billing.settings, 'lemonsqueezy_pro_checkout_url', 'https://picspeak.lemonsqueezy.com/buy/pro'):
            response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['portal_url'], 'https://picspeak.lemonsqueezy.com/billing')

    def test_missing_usable_link_returns_status_neutral_error(self) -> None:
        user = self.user()
        self.subscription(user, status='unpaid', portal_url='https://app.lemonsqueezy.com/dashboard')
        self.retrieve.side_effect = LemonSqueezyAPIError('unavailable')
        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['detail']['code'], 'BILLING_PORTAL_UNAVAILABLE')
        self.assertNotIn('active', response.json()['detail']['message'])

    def test_expired_one_time_orders_keep_free_checkout_without_portal_eligibility(self) -> None:
        for missing_id in (None, '', ' \t\r\n '):
            with self.subTest(subscription_id=missing_id):
                user = self.user(UserPlan.pro)
                order = self.subscription(
                    user, ends_at=datetime.now(timezone.utc) - timedelta(days=1),
                    portal_url='https://picspeak.lemonsqueezy.com/billing?token=order-only',
                )
                with self.Session() as db:
                    row = db.get(BillingSubscription, order.id)
                    row.provider_subscription_id = missing_id
                    row.provider_order_id = f'one_time_order_{order.id}'
                    row.cancelled = True
                    row.raw_payload = {'billing_access': {'billing_mode': 'one_time_pro', 'renews': False}}
                    db.commit()
                usage = self.get('/me/usage', user)
                self.assertEqual(usage.status_code, 200, usage.text)
                self.assertEqual(usage.json()['plan'], 'free')
                self.assertIsNone(usage.json()['subscription'])
                self.assertFalse(usage.json()['billing_portal_available'])
                with patch.object(billing.settings, 'lemonsqueezy_pro_checkout_url', 'https://picspeak.lemonsqueezy.com/buy/pro'):
                    portal = self.get('/billing/portal', user)
                self.assertEqual(portal.status_code, 404, portal.text)
                self.assertEqual(portal.json()['detail']['code'], 'BILLING_SUBSCRIPTION_NOT_FOUND')
                self.retrieve.assert_not_called()

    def test_order_only_history_cannot_shadow_real_subscription_recovery(self) -> None:
        for subscription_status in ('past_due', 'unpaid', 'expired', 'cancelled'):
            with self.subTest(status=subscription_status):
                user = self.user()
                recurring = self.subscription(user, status=subscription_status, portal_url=None)
                order = self.subscription(
                    user, status='active', portal_url='https://picspeak.lemonsqueezy.com/billing?token=order-only',
                    ends_at=datetime.now(timezone.utc) + timedelta(days=1),
                )
                with self.Session() as db:
                    row = db.get(BillingSubscription, order.id)
                    row.provider_subscription_id = None
                    row.provider_order_id = f'one_time_order_{order.id}'
                    row.cancelled = True
                    row.raw_payload = {'billing_access': {'billing_mode': 'one_time_pro', 'renews': False}}
                    db.commit()
                usage = self.get('/me/usage', user)
                self.assertEqual(usage.status_code, 200, usage.text)
                self.assertEqual(usage.json()['plan'], 'pro')
                self.assertTrue(usage.json()['billing_portal_available'])
                fresh_url = f'https://picspeak.lemonsqueezy.com/billing?subscription={recurring.provider_subscription_id}'
                self.retrieve.return_value = {'attributes': {'urls': {'customer_portal': fresh_url}}}
                self.retrieve.reset_mock()
                response = self.get('/billing/portal', user)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json()['portal_url'], fresh_url)
                self.retrieve.assert_called_once_with(recurring.provider_subscription_id)

    def test_own_order_and_another_users_subscription_do_not_grant_portal_access(self) -> None:
        user = self.user()
        order = self.subscription(user, status='expired')
        with self.Session() as db:
            row = db.get(BillingSubscription, order.id)
            row.provider_subscription_id = None
            row.provider_order_id = 'owned_one_time_order'
            db.commit()
        self.subscription(self.user(UserPlan.pro))
        usage = self.get('/me/usage', user)
        self.assertFalse(usage.json()['billing_portal_available'])
        response = self.get('/billing/portal', user)
        self.assertEqual(response.status_code, 404)
        self.retrieve.assert_not_called()

    def test_guest_usage_never_advertises_billing_portal(self) -> None:
        user = self.user(UserPlan.guest)
        self.subscription(user, status='expired')
        response = self.get('/me/usage', user)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertFalse(response.json()['billing_portal_available'])
        self.retrieve.assert_not_called()


if __name__ == '__main__':
    unittest.main()
