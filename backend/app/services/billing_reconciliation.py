"""Read-only payment reconciliation from provider webhook snapshots.

This is an operational report, not a settlement statement. Missing monetary
fields remain unknown; it never infers provider fees or rewrites entitlements.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Any, Iterable


def _attributes(event: Any) -> dict:
    payload = event.payload_json if isinstance(event.payload_json, dict) else {}
    data = payload.get('data')
    attributes = data.get('attributes') if isinstance(data, dict) else None
    return attributes if isinstance(attributes, dict) else {}


def _timestamp(event: Any) -> datetime:
    value = _attributes(event).get('updated_at') or _attributes(event).get('created_at')
    if isinstance(value, str):
        try:
            result = datetime.fromisoformat(value.replace('Z', '+00:00'))
            return result if result.tzinfo else result.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    result = event.created_at or datetime.min.replace(tzinfo=timezone.utc)
    return result if result.tzinfo else result.replace(tzinfo=timezone.utc)


def _cents(value: Any) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None


def _currency_bucket() -> dict[str, int]:
    return {
        'known_gross_cents': 0, 'known_refunded_cents': 0, 'known_tax_cents': 0,
        'gross_unknown_transactions': 0, 'refund_unknown_transactions': 0, 'tax_unknown_transactions': 0,
    }


def _ls_report(
    events: Iterable[Any], subscriptions: Iterable[Any], *, test_mode: bool = False,
) -> dict[str, Any]:
    from app.services.billing_access import subscription_grants_pro_access

    all_rows = list(events)
    rows = [event for event in all_rows if isinstance(event.test_mode, bool) and event.test_mode == test_mode]
    groups: dict[tuple[str, str], list] = defaultdict(list)
    renewals = initial = 0
    unclassified_orders = 0
    for event in rows:
        if not event.resource_id or event.outcome == 'ignored_payment_mode_mismatch':
            continue
        if event.resource_type == 'subscription-invoices':
            groups[('invoice', str(event.resource_id))].append(event)
        elif event.resource_type == 'orders' and event.event_name in {'order_created', 'order_refunded'}:
            payload = event.payload_json if isinstance(event.payload_json, dict) else {}
            meta = payload.get('meta') if isinstance(payload.get('meta'), dict) else {}
            custom = meta.get('custom_data') if isinstance(meta.get('custom_data'), dict) else {}
            if custom.get('kind') == 'image_credit_pack' or custom.get('pack') == 'image_credits_300' or custom.get('billing_mode') == 'one_time_pro':
                groups[('order', str(event.resource_id))].append(event)
            else:
                # Recurring checkout order + initial invoice are one economic
                # payment. Count invoices, never add the initial order again.
                unclassified_orders += 1

    currency_totals: dict[str, dict[str, int]] = {}
    paid = refunded = partial = failed_only = duplicate_paid = 0
    missing_gross = missing_refund = 0
    refunded_subscription_ids: set[str] = set()
    status_rank = {'paid': 0, 'partial_refund': 1, 'refunded': 2}
    for group in groups.values():
        snapshots = sorted(group, key=lambda row: (_timestamp(row), status_rank.get(str(_attributes(row).get('status')), -1)))
        payment_rows = [row for row in group if (
            (row.event_name in {'subscription_payment_success', 'subscription_payment_recovered'}
             and _attributes(row).get('status') in (None, 'paid'))
            or (row.event_name == 'order_created' and _attributes(row).get('status') == 'paid')
        ) and _cents(_attributes(row).get('total')) != 0]
        duplicate_paid += max(len(payment_rows) - 1, 0)
        refund_rows = [row for row in snapshots if row.event_name in {'subscription_payment_refunded', 'order_refunded'}]
        successful = bool(payment_rows or refund_rows)
        if not successful:
            failed_only += 1
            continue
        paid += int(bool(payment_rows))
        current = max(refund_rows, key=lambda row: (status_rank.get(str(_attributes(row).get('status')), -1), _timestamp(row))) if refund_rows else snapshots[-1]
        attributes = _attributes(current)
        if payment_rows and current.resource_type == 'subscription-invoices':
            renewals += int(attributes.get('billing_reason') == 'renewal')
            initial += int(attributes.get('billing_reason') == 'initial')
        currency = str(attributes.get('currency') or '').strip().upper()
        gross = _cents(attributes.get('total'))
        if gross is None:
            gross = next((_cents(_attributes(row).get('total')) for row in reversed(snapshots) if (
                _cents(_attributes(row).get('total')) is not None
                and str(_attributes(row).get('currency') or '').strip().upper() == currency
            )), None)
        bucket = currency_totals.setdefault(currency or 'UNKNOWN', _currency_bucket())
        if not payment_rows or gross is None or not currency:
            missing_gross += 1
            bucket['gross_unknown_transactions'] += 1
        else:
            bucket['known_gross_cents'] += gross
        tax = _cents(attributes.get('tax'))
        if not payment_rows or tax is None or not currency:
            bucket['tax_unknown_transactions'] += 1
        else:
            bucket['known_tax_cents'] += tax
        if refund_rows:
            is_full = str(attributes.get('status') or '') == 'refunded'
            refunded += int(is_full)
            partial += int(not is_full)
            amount = _cents(attributes.get('refunded_amount'))
            if amount is None or not currency:
                missing_refund += 1
                bucket['refund_unknown_transactions'] += 1
            else:
                bucket['known_refunded_cents'] += amount
            if current.resource_type == 'subscription-invoices' and attributes.get('subscription_id'):
                refunded_subscription_ids.add(str(attributes['subscription_id']))

    active_refunded = sum(
        str(subscription.provider_subscription_id or '') in refunded_subscription_ids
        and isinstance(subscription.test_mode, bool) and subscription.test_mode == test_mode
        and subscription_grants_pro_access(subscription)
        for subscription in subscriptions
    )
    return {
        'test_mode': test_mode,
        'received_callbacks': len(rows),
        'unknown_mode_callbacks': sum(not isinstance(event.test_mode, bool) for event in all_rows),
        'outcomes': dict(Counter(str(event.outcome or 'unprocessed') for event in rows)),
        'unique_payment_transactions': paid,
        'subscription_initial_payments': initial,
        'subscription_renewals': renewals,
        'duplicate_payment_callbacks': duplicate_paid,
        'fully_refunded_transactions': refunded,
        'partially_refunded_transactions': partial,
        'failed_or_pending_only_transactions': failed_only,
        'excluded_recurring_or_unclassified_order_callbacks': unclassified_orders,
        'gross_unknown_transactions': missing_gross,
        'refund_amount_unknown_transactions': missing_refund,
        'currency_totals': currency_totals,
        'refunded_but_still_active_subscriptions': active_refunded,
        'provider_net_settlement': None,
        'limitations': [
            'Webhook snapshots are not an independent provider settlement statement; fees and net settlement are unknown.',
            'Gross and tax are original-currency integer minor units; currencies are never combined or converted.',
            'Recurring checkout orders are excluded to avoid counting the initial invoice twice; unclassified legacy orders need manual review.',
            'An invoice refund does not cancel a subscription. Active refunded subscriptions and partial refunds require operator review.',
        ],
    }


def stripe_fact(payload: dict, test_mode: bool, account_id: str | None) -> dict | None:
    """Only a locally verified projection is payment evidence, never a raw event amount."""
    fact = payload.get('payment_fact') if isinstance(payload, dict) else None
    if (not isinstance(fact, dict) or not account_id or type(test_mode) is not bool
            or payload.get('livemode') is not (not test_mode)
            or payload.get('account', account_id) != account_id
            or fact.get('kind') not in ('subscription', 'pro_pass', 'image_credit_pack')
            or not isinstance(fact.get('resource_id'), str) or not fact['resource_id']
            or not _cents(fact.get('amount')) or type(fact.get('paid')) is not bool
            or _cents(fact.get('refunded_amount')) is None
            or fact['refunded_amount'] > fact['amount']):
        return None
    return fact


def _stripe_report(events: list, subscriptions: list, test_mode: bool) -> dict:
    from app.services.billing_access import subscription_grants_pro_access

    groups = defaultdict(list)
    latest_refunds = {}
    unmatched = 0
    for event in events:
        if event.test_mode is not test_mode or not event.processed_at:
            continue
        fact = stripe_fact(event.payload_json or {}, test_mode, event.account_id)
        if not fact:
            if event.outcome in ('fulfilled', 'invoice_success', 'refunded', 'partial_refund_review', 'invoice_refunded'):
                unmatched += 1
            continue
        key = event.account_id, fact['resource_id']
        groups[key].append(fact)
        # Refunds can fail after success. Each one-time refund snapshot is
        # fetched under the owner lock; delivery time is not settlement order.
        processed = event.processed_at
        version = (processed if processed.tzinfo else processed.replace(tzinfo=timezone.utc), getattr(event, 'id', 0) or 0)
        if key not in latest_refunds or version > latest_refunds[key][0]:
            latest_refunds[key] = (version, fact['refunded_amount'])

    totals = {}
    wallet_totals = {}
    paid = duplicates = refunded = partial = renewals = initial = missing = 0
    refunded_subs = set()
    for (account, resource), facts in groups.items():
        refund = (latest_refunds[account, resource][1] if any(f.get('refund_review') for f in facts)
                  else max(f['refunded_amount'] for f in facts))
        payments = [f for f in facts if f.get('paid') is True]
        row = (payments or facts)[0]
        currency = str(row.get('currency') or '').strip().upper()
        bucket = totals.setdefault(currency or 'UNKNOWN', _currency_bucket())
        # Subset of Stripe totals, not additional sales. CNY alone does not
        # identify direct checkout because MP can localize prices too.
        method = row.get('checkout_method')
        if method in ('alipay', 'wechat_pay') and currency == 'CNY':
            wallet = wallet_totals.setdefault(method, {'paid_orders': 0, 'gross_fen': 0, 'refunded_fen': 0})
            if payments:
                wallet['paid_orders'] += 1
                wallet['gross_fen'] += row['amount']
            wallet['refunded_fen'] += refund
        if payments:
            paid += 1
            duplicates += len(payments) - 1
            renewals += int(row.get('billing_reason') == 'subscription_cycle')
            initial += int(row.get('billing_reason') == 'subscription_create')
            tax = _cents(row.get('tax'))
            if currency:
                bucket['known_gross_cents'] += row['amount']
            else:
                bucket['gross_unknown_transactions'] += 1
            if currency and tax is not None:
                bucket['known_tax_cents'] += tax
            else:
                bucket['tax_unknown_transactions'] += 1
        if refund:
            if not payments:
                # A refund can arrive before checkout, or refer to an earlier
                # report window. The refund is real but does not date the sale.
                bucket['gross_unknown_transactions'] += 1
                bucket['tax_unknown_transactions'] += 1
            if row.get('subscription_id'):
                refunded_subs.add((account, row['subscription_id']))
            refunded += int(refund >= row['amount'])
            partial += int(refund < row['amount'])
            if currency:
                bucket['known_refunded_cents'] += refund
            else:
                missing += 1
                bucket['refund_unknown_transactions'] += 1
    return {
        'unique_payment_transactions': paid, 'duplicate_payment_callbacks': duplicates,
        'subscription_initial_payments': initial, 'subscription_renewals': renewals,
        'fully_refunded_transactions': refunded, 'partially_refunded_transactions': partial,
        'gross_unknown_transactions': sum(v['gross_unknown_transactions'] for v in totals.values()),
        'refund_amount_unknown_transactions': missing,
        'processed_callbacks_without_payment_evidence': unmatched,
        'currency_totals': totals, 'provider_net_settlement': None, 'direct_wallet_totals_cny': wallet_totals,
        'refunded_but_still_active_subscriptions': sum(
            s.provider == 'stripe' and s.test_mode is test_mode
            and (s.store_id, s.provider_subscription_id) in refunded_subs and subscription_grants_pro_access(s)
            for s in subscriptions
        ),
    }


def build_billing_reconciliation(
    events: Iterable[Any], subscriptions: Iterable[Any], *, test_mode: bool = False,
) -> dict[str, Any]:
    events, subscriptions = list(events), list(subscriptions)
    ls = _ls_report((e for e in events if e.provider == 'lemonsqueezy'),
                    (s for s in subscriptions if s.provider == 'lemonsqueezy'), test_mode=test_mode)
    stripe_events = [e for e in events if e.provider == 'stripe']
    stripe = _stripe_report(stripe_events, subscriptions, test_mode)
    selected = [e for e in stripe_events if e.test_mode is test_mode]
    stripe['received_callbacks'] = len(selected)
    stripe['unknown_mode_callbacks'] = sum(type(e.test_mode) is not bool for e in stripe_events)
    stripe['outcomes'] = dict(Counter(e.outcome or 'unprocessed' for e in selected))
    limitations = ls.pop('limitations')
    result = {**ls, 'schema_version': 'billing-reconciliation-v2', 'by_provider': {'lemonsqueezy': ls, 'stripe': stripe}}
    for key, value in stripe.items():
        if key in ls and type(value) is int:
            result[key] += value
    result['outcomes'] = dict(Counter(ls['outcomes']) + Counter(stripe['outcomes']))
    result['currency_totals'] = {
        currency: {k: ls['currency_totals'].get(currency, {}).get(k, 0)
                   + stripe['currency_totals'].get(currency, {}).get(k, 0) for k in bucket}
        for currency, bucket in (ls['currency_totals'] | stripe['currency_totals']).items()
    }
    result['limitations'] = [*limitations,
        'Stripe counts verified checkout intents and paid invoices only. Pre-projection receipts without facts are unknown.',
        'Refunds are cumulative per resource observed in this window. Do not sum overlapping snapshots across windows.',
        'Refund-only resources are excluded from gross sales and flagged as missing sale and tax evidence.',
        'Failed or pending-only transaction counts cover LS. Stripe outcomes include pending and failed callbacks.',
    ]
    return result


def load_billing_reconciliation(db, *, start: datetime, end: datetime, test_mode: bool = False) -> dict[str, Any]:
    """Caller owns the read-only transaction; end is exclusive."""
    from sqlalchemy import text
    from app.db.models import BillingSubscription, BillingWebhookEvent

    if db.get_bind().dialect.name != 'postgresql' or db.execute(text('SHOW transaction_read_only')).scalar_one() != 'on':
        raise ValueError('PostgreSQL read-only transaction required')
    events = db.query(BillingWebhookEvent).filter(
        BillingWebhookEvent.provider.in_(('lemonsqueezy', 'stripe')),
        BillingWebhookEvent.created_at >= start,
        BillingWebhookEvent.created_at < end,
    ).all()
    subscriptions = db.query(BillingSubscription).filter(BillingSubscription.provider.in_(('lemonsqueezy', 'stripe'))).all()
    result = build_billing_reconciliation(events, subscriptions, test_mode=test_mode)
    result['received_window_utc'] = {'start_inclusive': start.isoformat(), 'end_exclusive': end.isoformat()}
    result['denominator'] = 'Distinct provider payment intent, invoice or order IDs observed in the received callback window by mode.'
    return result
