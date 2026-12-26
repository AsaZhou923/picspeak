from __future__ import annotations

import hmac
import json
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.core.errors import ApiHTTPException
from app.db.models import (
    BillingCustomerLink, BillingMigrationLink, BillingPurchase, BillingSubscription, BillingWebhookEvent,
    ProductAnalyticsEvent, User, UserPlan, UserStatus,
)
from app.services import stripe_recurring as recurring
from app.services import stripe_webhooks as hooks
from app.services.billing_access import (
    current_period_ends_at, stripe_renewal_pending_until, subscription_grants_pro_access,
)


class StripeRecurringTests(unittest.TestCase):
    def setUp(self):
        engine = sa.create_engine('sqlite://')
        self.addCleanup(engine.dispose)
        metadata = sa.MetaData()
        for model in (User, BillingSubscription, BillingPurchase, BillingCustomerLink, BillingMigrationLink,
                      BillingWebhookEvent, ProductAnalyticsEvent):
            table = model.__table__.to_metadata(metadata)
            for column in table.columns:
                if isinstance(column.type, JSONB):
                    column.type = sa.JSON()
                elif isinstance(column.type, sa.BigInteger):
                    column.type = sa.Integer()
        metadata.create_all(engine)
        self.db = Session(engine, expire_on_commit=False)
        self.addCleanup(self.db.close)
        self.enterContext(patch.multiple(
            settings, stripe_account_id='acct_example', stripe_test_mode=True, app_env='dev',
            stripe_renewal_grace_hours=3, lemonsqueezy_webhook_test_mode=True, lemonsqueezy_checkout_test_mode=True,
            stripe_recurring_product_id='prod_pro', stripe_recurring_price_id='price_month',
        ))
        self.user = User(id=1, public_id='usr_one', email='test@example.org', username='tester', plan=UserPlan.free)
        scope = dict(provider='stripe', account_id='acct_example', test_mode=True, user_id=1, customer_id='cus_one')
        self.purchase = BillingPurchase(**scope, public_id='purchase', sku='recurring', price_id='price_month', product_id='prod_pro')
        self.db.add_all([self.user, BillingCustomerLink(**scope), self.purchase])
        self.db.commit()
        self.now = int(datetime.now(timezone.utc).timestamp())
        self.end = self.now + 86400
        price = {
            'id': 'price_month', 'product': 'prod_pro', 'currency': 'usd', 'unit_amount': 399,
            'recurring': {'interval': 'month', 'interval_count': 1},
        }
        self.item = {'id': 'si_1', 'quantity': 1, 'price': price, 'current_period_end': self.end}
        self.sub = {
            'id': 'sub_1', 'livemode': False, 'customer': 'cus_one', 'status': 'active',
            'items': {'data': [self.item]}, 'managed_payments': {'enabled': True}, 'latest_invoice': 'in_1',
            'metadata': {'purchase_id': 'purchase', 'user_public_id': 'usr_one', 'sku': 'recurring'},
        }
        self.line = {
            'parent': {'subscription_item_details': {'subscription_item': 'si_1', 'proration': False}},
            'pricing': {'price_details': {'price': 'price_month', 'product': 'prod_pro'}},
            'period': {'end': self.end},
        }
        self.invoice = {
            'id': 'in_1', 'livemode': False, 'customer': 'cus_one', 'status': 'paid',
            'parent': {'subscription_details': {'subscription': 'sub_1'}},
            'lines': {'data': [self.line]}, 'amount_paid': 399, 'currency': 'usd',
        }
        self.responses = {'/subscriptions/sub_1': self.sub, '/invoices/in_1': self.invoice}
        self.enterContext(patch.object(recurring, 'stripe_request', side_effect=self.request))
        self.notify = self.enterContext(patch.object(recurring, 'record_subscription_changed'))

    def request(self, method, path, **kwargs):
        self.assertEqual(method, 'GET')
        return self.responses[path]

    def deliver(self, name='invoice.paid'):
        obj = self.invoice if name.startswith('invoice.') else self.sub
        event = {'type': name, 'created': self.now, 'data': {'object': obj}}
        result = recurring.process_recurring_event(self.db, event)
        self.db.commit()
        return result

    def row(self):
        return self.db.query(BillingSubscription).filter_by(provider='stripe').one()

    def renewal(self):
        self.deliver()
        self.item.update(current_period_start=self.end, current_period_end=self.end + 30 * 86400)
        self.sub.update(latest_invoice='in_2', collection_method='charge_automatically')
        self.invoice = self.responses['/invoices/in_2'] = {
            **self.invoice, 'id': 'in_2', 'status': 'draft', 'amount_paid': 0, 'billing_reason': 'subscription_cycle',
            'collection_method': 'charge_automatically', 'auto_advance': True, 'attempted': False, 'attempt_count': 0,
            'lines': {'data': [{**self.line, 'period': {'start': self.end, 'end': self.end + 30 * 86400}}]},
        }
        return datetime.fromtimestamp(self.end, timezone.utc)

    def test_verified_draft_has_a_fixed_deadline_and_never_changes_paid_coverage(self):
        start = self.renewal()
        row = self.row()
        self.assertIsNone(stripe_renewal_pending_until(row, now=start))
        self.deliver('customer.subscription.updated')
        self.assertEqual(current_period_ends_at(row), start)
        self.assertIsNone(stripe_renewal_pending_until(row, now=start - timedelta(seconds=1)))
        self.assertEqual(stripe_renewal_pending_until(row, now=start), start + timedelta(hours=3))
        self.invoice['status'] = 'open'
        self.now = self.end + 7200
        self.deliver('invoice.finalized')
        self.assertTrue(subscription_grants_pro_access(row, now=start + timedelta(hours=2)))
        self.assertFalse(subscription_grants_pro_access(row, now=start + timedelta(hours=3)))
        with patch.object(settings, 'stripe_renewal_grace_hours', 0):
            self.assertFalse(subscription_grants_pro_access(row, now=start))
        for key, value in [('test_mode', False), ('store_id', 'other'), ('superseded_at', start),
                           ('purchase_kind', 'pro_pass'), ('billing_owner', 'lemonsqueezy')]:
            with self.subTest(key=key), patch.object(row, key, value):
                self.assertIsNone(stripe_renewal_pending_until(row, now=start))
        self.assertEqual(self.db.query(ProductAnalyticsEvent).count(), 1)
        self.invoice.update(status='paid', attempted=True, attempt_count=1, amount_paid=433)
        self.assertEqual(self.deliver(), 'invoice_success')
        self.deliver('invoice.created')
        self.assertIsNone(stripe_renewal_pending_until(row, now=start))
        self.assertTrue(subscription_grants_pro_access(row, now=start + timedelta(days=2)))
        self.assertEqual(self.db.query(ProductAnalyticsEvent).count(), 2)

    def test_untracked_invoice_created_is_acknowledged_and_tracked_invoice_rechecks_current_state(self):
        self.assertEqual(self.deliver('invoice.created'), 'ignored_untracked_invoice')
        start = self.renewal()
        self.deliver('invoice.created')
        row = self.row()
        self.assertTrue(subscription_grants_pro_access(row, now=start))
        self.invoice.update(status='void')
        self.deliver('invoice.voided')
        self.assertFalse(subscription_grants_pro_access(row, now=start))
        self.deliver('invoice.created')
        self.assertFalse(subscription_grants_pro_access(row, now=start))
        self.assertEqual(row.last_payment_status, 'success')

    def test_zero_amount_invoice_cannot_qualify_for_renewal_grace(self):
        self.invoice['amount_paid'] = 0
        start = self.renewal()
        self.deliver('invoice.created')
        self.assertFalse(subscription_grants_pro_access(self.row(), now=start))

    def test_grace_fails_closed_for_wrong_invoice_authority_or_attempted_payment(self):
        start = self.renewal()
        line = self.invoice['lines']['data'][0]
        for obj, key, value in [
            (self.sub, 'status', 'past_due'), (self.sub, 'cancel_at_period_end', True),
            (self.sub, 'trial_end', self.end),
            (self.sub, 'pause_collection', {'behavior': 'void'}), (self.sub, 'collection_method', 'send_invoice'),
            (self.invoice, 'customer', 'cus_other'), (self.invoice, 'parent', {}),
            (self.invoice, 'billing_reason', 'subscription_update'), (self.invoice, 'auto_advance', False),
            (self.invoice, 'collection_method', 'send_invoice'), (self.invoice, 'attempted', True),
            (self.invoice, 'attempt_count', 1), (self.invoice, 'last_finalization_error', {'code': 'test'}),
            (line, 'pricing', {}), (line, 'period', {'start': self.end, 'end': self.end + 60}),
            (self.item, 'current_period_start', self.end + 1),
        ]:
            with self.subTest(key=key), patch.dict(obj, {key: value}):
                self.deliver('customer.subscription.updated')
                self.assertFalse(subscription_grants_pro_access(self.row(), now=start))

    def test_failure_or_action_required_stops_grace_even_with_late_subscription_update(self):
        start = self.renewal()
        self.deliver('invoice.created')
        self.assertTrue(subscription_grants_pro_access(self.row(), now=start))
        self.invoice['status'] = 'open'
        for name in ('invoice.payment_action_required', 'invoice.payment_failed'):
            self.deliver(name)
            self.deliver('customer.subscription.updated')
            self.assertFalse(subscription_grants_pro_access(self.row(), now=start))
            self.assertTrue(subscription_grants_pro_access(self.row(), now=start - timedelta(seconds=1)))

    def test_refund_of_prior_payment_stops_grace_without_revoking_paid_term(self):
        prior = self.invoice
        start = self.renewal()
        self.deliver('invoice.created')
        self.assertTrue(subscription_grants_pro_access(self.row(), now=start))
        recurring._sync(self.db, {'type': 'refund.updated', 'created': self.now}, prior,
                        invoice_id=prior['id'], refund_status='refunded')
        self.deliver('customer.subscription.updated')
        self.assertFalse(subscription_grants_pro_access(self.row(), now=start))
        self.assertTrue(subscription_grants_pro_access(self.row(), now=start - timedelta(seconds=1)))

    def test_deleted_owner_invoice_and_cancellation_record_facts_without_granting_access(self):
        self.enterContext(patch.multiple(settings, stripe_webhook_enabled=True))
        self.enterContext(patch.object(hooks, 'stripe_request', return_value={'id': 'acct_example'}))
        self.user.status = UserStatus.deleted
        self.db.commit()
        paid = {'type': 'invoice.paid', 'id': 'evt_deleted', 'created': self.now, 'livemode': False,
                'data': {'object': {**self.invoice, 'object': 'invoice'}}}
        self.assertEqual(hooks.receive_stripe_event(self.db, paid), 'deleted_user_payment_review')
        self.assertEqual(hooks.receive_stripe_event(self.db, paid), 'duplicate')
        self.assertIsNone(self.purchase.fulfilled_at)
        self.assertEqual(self.user.plan, UserPlan.free)
        self.assertFalse(subscription_grants_pro_access(self.row()))
        self.assertEqual(self.row().last_payment_status, 'success')
        self.assertEqual(self.db.query(BillingWebhookEvent).one().payload_json['payment_fact']['amount'], 399)
        self.sub['status'] = 'canceled'
        deleted = {**paid, 'id': 'evt_closed', 'type': 'customer.subscription.deleted',
                   'data': {'object': {**self.sub, 'object': 'subscription'}}}
        self.assertEqual(hooks.receive_stripe_event(self.db, deleted), 'deleted_user_subscription_recorded')
        self.assertTrue(self.row().cancelled)
        self.assertIsNone(self.row().renews_at)
        self.assertFalse(subscription_grants_pro_access(self.row()))
        self.assertEqual(self.db.query(BillingWebhookEvent).filter_by(processed_at=None).count(), 0)
        self.assertEqual(self.db.query(ProductAnalyticsEvent).count(), 0)
        self.notify.assert_not_called()

    def test_deleted_owner_renewal_cannot_extend_prior_coverage(self):
        self.renewal()
        paid_through = self.row().paid_through
        self.user.status = UserStatus.deleted
        self.db.commit()
        self.invoice.update(status='paid', amount_paid=399)
        self.notify.reset_mock()
        self.assertEqual(self.deliver(), 'deleted_user_payment_review')
        self.assertEqual(self.row().last_invoice_id, 'in_2')
        self.assertEqual(self.row().paid_through, paid_through)
        self.assertFalse(subscription_grants_pro_access(self.row()))
        self.assertIsNone(stripe_renewal_pending_until(self.row()))
        self.notify.assert_not_called()

    def test_signed_invoice_survives_receipt_redaction_and_retry(self):
        self.enterContext(patch.multiple(settings, stripe_webhook_enabled=True, stripe_webhook_secret='synthetic'))
        self.enterContext(patch.object(hooks, 'stripe_request', return_value={'id': 'acct_example'}))
        raw = json.dumps({
            'type': 'invoice.paid', 'id': 'evt_1', 'created': self.now, 'livemode': False,
            'data': {'object': {**self.invoice, 'object': 'invoice'}},
        }).encode()
        signature = hmac.digest(b'synthetic', f'{self.now}.'.encode() + raw, 'sha256').hex()
        event = hooks.verify_stripe_webhook(raw, f't={self.now},v1={signature}')
        with patch.dict(self.sub, {'metadata': {}}), self.assertRaises(ApiHTTPException) as pending:
            hooks.receive_stripe_event(self.db, event)
        self.assertEqual(pending.exception.status_code, 503)
        self.assertIsNone(self.db.query(BillingWebhookEvent).one().processed_at)
        self.assertEqual(self.user.plan, UserPlan.free)
        self.assertEqual(hooks.replay_stripe_event(self.db, 'evt_1'), 'invoice_success')
        self.assertEqual(hooks.receive_stripe_event(self.db, event), 'duplicate')
        self.assertEqual(self.db.query(BillingWebhookEvent).count(), 1)
        receipt = self.db.query(BillingWebhookEvent).one()
        self.assertEqual(receipt.user_id, 1)
        self.assertEqual(receipt.payload_json['payment_fact']['amount'], 399)
        self.assertTrue(receipt.payload_json['payment_fact']['paid'])
        self.assertEqual(self.user.plan, UserPlan.pro)

    def test_zero_amount_and_migrated_initials_are_not_revenue(self):
        receipt = BillingWebhookEvent(payload_json={})
        event = {'type': 'invoice.paid', 'created': self.now, 'data': {'object': self.invoice}}
        self.invoice.update(amount_paid=0, billing_reason='subscription_create')
        recurring.process_recurring_event(self.db, event, receipt=receipt)
        self.assertNotIn('payment_fact', receipt.payload_json)
        self.db.add(BillingMigrationLink(
            account_id='acct_example', test_mode=True, user_id=1, stripe_customer_id='cus_one',
            stripe_subscription_id='sub_1', ls_customer_id='123', ls_subscription_id='456', batch='batch',
            status='migrated',
        ))
        self.db.flush()
        self.invoice.update(amount_paid=433)
        recurring.process_recurring_event(self.db, event, receipt=receipt)
        self.assertNotIn('payment_fact', receipt.payload_json)
        self.invoice.update(billing_reason='subscription_cycle', total_taxes=[{'amount': 34}])
        recurring.process_recurring_event(self.db, event, receipt=receipt)
        self.assertEqual(receipt.payload_json['payment_fact']['tax'], 34)
        self.assertEqual(receipt.payload_json['payment_fact']['billing_reason'], 'subscription_cycle')

    def test_subscription_alone_does_not_grant_and_paid_replays_do_not_extend(self):
        self.deliver('customer.subscription.created')
        self.assertEqual(self.user.plan, UserPlan.free)
        self.assertEqual(self.deliver(), 'invoice_success')
        self.assertEqual(self.purchase.status, 'paid')
        self.assertEqual(self.user.plan, UserPlan.pro)
        self.assertEqual(self.deliver(), 'payment_already_recorded')
        self.assertEqual(self.deliver('invoice.payment_failed'), 'payment_already_recorded')
        self.assertEqual(self.row().paid_through.replace(tzinfo=timezone.utc).timestamp(), self.end)
        self.assertEqual(self.row().last_payment_status, 'success')
        self.assertEqual(self.db.query(ProductAnalyticsEvent).count(), 1)
        self.notify.assert_called_once()

    def test_failed_renewal_then_recovery_then_delayed_old_invoice(self):
        self.deliver()
        self.sub.update(latest_invoice='in_2', status='past_due')
        old = self.invoice
        self.invoice = self.responses['/invoices/in_2'] = {
            **old, 'id': 'in_2', 'status': 'open',
            'lines': {'data': [{**self.line, 'period': {'end': self.end + 86400}}]},
        }
        self.deliver('invoice.payment_failed')
        self.assertEqual(self.row().last_payment_status, 'failed')
        self.assertTrue(subscription_grants_pro_access(self.row()))
        self.assertEqual(self.row().paid_through.replace(tzinfo=timezone.utc).timestamp(), self.end)
        self.invoice['status'] = 'paid'
        self.sub['status'] = 'active'
        self.deliver()
        self.invoice = old
        self.assertEqual(self.deliver(), 'historical_invoice_recorded')
        self.assertEqual(self.row().last_invoice_id, 'in_2')
        self.assertEqual(self.row().paid_through.replace(tzinfo=timezone.utc).timestamp(), self.end + 86400)

    def test_refund_before_payment_does_not_cancel_access_or_get_lost(self):
        charge = {'id': 'ch_1', 'customer': 'cus_one', 'livemode': False, 'amount_refunded': 120, 'payment_intent': 'pi_1'}
        self.responses['/charges/ch_1'] = charge
        self.responses['/invoice_payments'] = {'data': [{'payment': {'payment_intent': 'pi_1'}, 'invoice': 'in_1'}]}
        event = {'type': 'refund.updated', 'created': self.now, 'data': {'object': {'id': 're_1', 'charge': 'ch_1'}}}
        refund = {'amount': 120, 'currency': 'usd', 'charge': 'ch_1', 'status': 'failed'}
        self.responses['/refunds'] = {'data': [refund]}
        self.assertEqual(recurring.process_recurring_refund(self.db, event), 'invoice_refund_not_settled')
        refund['status'] = 'succeeded'
        self.assertEqual(recurring.process_recurring_refund(self.db, event), 'invoice_partial_refund')
        self.responses['/refunds']['data'].append({**refund, 'amount': 279})
        self.assertEqual(recurring.process_recurring_refund(self.db, event), 'invoice_refunded')
        self.deliver()
        self.assertEqual(self.row().last_payment_status, 'refunded')
        self.assertEqual(self.user.plan, UserPlan.pro)

    def test_paid_invoice_matches_original_catalog_after_price_rotation(self):
        with patch.object(settings, 'stripe_recurring_price_id', 'price_new'):
            self.assertEqual(self.deliver(), 'invoice_success')
            self.assertEqual(self.row().product_id, 'prod_pro')

    def test_later_cancellation_keeps_next_renewal_without_extending_paid_time(self):
        self.deliver()
        self.sub.update(cancel_at=self.end + 14 * 86400, cancel_at_period_end=False)
        self.deliver('customer.subscription.updated')
        row = self.row()
        self.assertEqual(row.status, 'active')
        self.assertFalse(row.cancelled)
        self.assertEqual(row.renews_at.replace(tzinfo=timezone.utc).timestamp(), self.end)
        self.assertFalse(subscription_grants_pro_access(row, now=datetime.fromtimestamp(self.end, timezone.utc)))

        self.sub['cancel_at'] = self.end
        self.deliver('customer.subscription.updated')
        self.assertTrue(row.cancelled)
        self.assertIsNone(row.renews_at)
        self.assertTrue(subscription_grants_pro_access(row))

    def test_scheduled_cancel_preserves_paid_time_and_terminal_cancellation_expires(self):
        self.deliver()
        self.sub['cancel_at_period_end'] = True
        self.deliver('customer.subscription.updated')
        self.assertTrue(self.row().cancelled)
        self.assertTrue(subscription_grants_pro_access(self.row()))
        self.assertFalse(subscription_grants_pro_access(self.row(), now=datetime.fromtimestamp(self.end, timezone.utc)))
        self.sub['status'] = 'canceled'
        self.deliver('customer.subscription.deleted')
        self.assertIsNone(self.row().renews_at)
        self.assertEqual(self.row().status, 'cancelled')

    def test_trial_only_grants_until_trial_end(self):
        self.sub.update(status='trialing', trial_end=self.end)
        self.deliver('customer.subscription.created')
        self.assertTrue(subscription_grants_pro_access(self.row()))
        self.assertFalse(subscription_grants_pro_access(self.row(), now=datetime.fromtimestamp(self.end, timezone.utc)))

    def test_incomplete_expiry_releases_pending_checkout_without_grant(self):
        self.sub['status'] = 'incomplete_expired'
        self.deliver('customer.subscription.updated')
        self.assertEqual(self.purchase.status, 'expired')
        self.assertEqual(self.user.plan, UserPlan.free)

    def test_migrated_custom_price_needs_verified_cutover(self):
        self.sub['metadata'] = {}
        self.item['price']['id'] = 'price_legacy'
        self.item['price']['unit_amount'] = 299
        mapping = BillingMigrationLink(
            account_id='acct_example', test_mode=True, user_id=1, stripe_customer_id='cus_one',
            stripe_subscription_id='sub_1', ls_customer_id='123', ls_subscription_id='456', batch='batch',
        )
        self.db.add(mapping)
        self.db.commit()
        self.deliver('customer.subscription.created')
        self.assertFalse(subscription_grants_pro_access(self.row()))
        self.assertEqual(self.row().raw_payload['migration_terms'], {
            'amount': 299, 'currency': 'usd', 'interval': 'month', 'interval_count': 1,
        })
        self.assertEqual(self.purchase.status, 'pending')
        self.notify.assert_not_called()
        self.assertEqual(self.db.query(ProductAnalyticsEvent).count(), 0)
        mapping.status = 'migrated'
        self.db.commit()
        self.deliver('customer.subscription.updated')
        self.assertTrue(subscription_grants_pro_access(self.row()))

    def test_invalid_or_out_of_scope_data_never_grants(self):
        for obj, key, bad in [
            (self.sub, 'livemode', True), (self.sub['metadata'], 'user_public_id', 'usr_two'),
            (self.sub['metadata'], 'purchase_id', 'wrong'), (self.item['price'], 'product', 'prod_other'),
            (self.item['price'], 'id', 'price_other'), (self.invoice, 'customer', 'cus_unrelated'),
            (self.item['price'], 'unit_amount', 1), (self.item, 'quantity', 2),
            (self.sub, 'managed_payments', {'enabled': False}), (self.invoice, 'status', 'open'),
            (self.line, 'parent', {}), (self.line['parent']['subscription_item_details'], 'proration', True),
        ]:
            with self.subTest(key=key), patch.dict(obj, {key: bad}), self.assertRaises(recurring.StripeBillingError):
                self.deliver()
            self.db.rollback()
            self.assertEqual(self.user.plan, UserPlan.free)
            self.assertIsNone(self.purchase.fulfilled_at)
        self.invoice['parent'] = None
        self.assertEqual(self.deliver(), 'ignored_non_subscription_invoice')
