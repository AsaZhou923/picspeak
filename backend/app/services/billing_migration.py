"""Import operator-normalized Toolkit reports. Never infer ownership from email."""
import json
from datetime import datetime, timezone
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field
from sqlalchemy import Text, cast, or_, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import (
    BillingCustomerLink, BillingMigrationLink, BillingSubscription, BillingWebhookEvent, UsageLedger,
    User, UserPlan, UserStatus,
)
from app.services.billing_access import (
    current_period_ends_at, stripe_mode_allowed, subscription_grants_pro_access, sync_user_billing_plan,
)

Identifier = Annotated[str, Field(pattern=r'^[A-Za-z0-9_-]+$', max_length=255)]


class Terms(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    amount: int = Field(ge=0)
    currency: str = Field(pattern='^[a-z]{3}$')
    interval: Literal['day', 'week', 'month', 'year']
    interval_count: int = Field(gt=0)
    discount: str | None
    period_end: AwareDatetime
    trial_end: AwareDatetime | None


class MappingRow(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    user_public_id: Identifier
    ls_store_id: Identifier
    account_id: str = Field(pattern=r'^acct_[A-Za-z0-9_]+$')
    test_mode: bool
    ls_customer_id: Identifier
    stripe_customer_id: str = Field(pattern=r'^cus_[A-Za-z0-9_]+$')
    status: Literal['customer', 'pending', 'migrated', 'failed', 'opted_out']
    ls_subscription_id: Identifier | None = None
    stripe_subscription_id: Annotated[str, Field(pattern=r'^sub_[A-Za-z0-9_]+$')] | None = None
    batch: Identifier | None = None
    ls_terms: Terms | None = None
    stripe_terms: Terms | None = None


class MappingConflict(ValueError):
    """Safe to report. Do not include account or customer data."""


def _require(condition, reason: str) -> None:
    if not condition:
        raise MappingConflict(reason)


def _utc(value: datetime | None) -> datetime | None:
    if value is None or value.tzinfo:
        return value
    return value.replace(tzinfo=timezone.utc)


def import_mappings(db: Session, rows: list[MappingRow], *, execute: bool = False) -> dict[str, int]:
    """Validate the whole batch. The caller owns commit or rollback on any error."""
    _require(rows, 'empty report')
    seen = {}
    counts = {'customer': 0, 'pending': 0, 'migrated': 0, 'unchanged': 0}
    for number, row in enumerate(rows, 1):
        try:
            _require(
                row.account_id == settings.stripe_account_id and row.ls_store_id == settings.lemonsqueezy_store_id
                and stripe_mode_allowed() and row.test_mode == settings.stripe_test_mode,
                'account or environment mismatch',
            )
            identity = (row.user_public_id, row.ls_customer_id, row.stripe_customer_id)
            for key in ('user_public_id', 'ls_customer_id', 'stripe_customer_id'):
                _require(seen.setdefault((key, getattr(row, key)), identity) == identity, 'ambiguous customer')
            for key in ('ls_subscription_id', 'stripe_subscription_id'):
                value = getattr(row, key)
                if value:
                    _require((key, value) not in seen, 'duplicate subscription')
                    seen[key, value] = number
            action = _import_row(db, row, execute=execute)
            counts[action] = counts.get(action, 0) + 1
        except MappingConflict as exc:
            raise MappingConflict(f'row {number}: {exc}') from None
    return counts


def _credit_links(db: Session, row: MappingRow, user_id: int) -> set[tuple[int, str]]:
    # LS credit orders have no subscription. Require a processed, owner-bound
    # event AND its actual grant, never an email or a checkout attempt alone.
    event = BillingWebhookEvent
    attrs = event.payload_json['data']['attributes']
    ledger = UsageLedger.metadata_json
    customer = cast(attrs['customer_id'].as_string(), Text)
    return set(db.execute(
        select(event.user_id, customer).join(UsageLedger, (UsageLedger.user_id == event.user_id)
                                   & (ledger['order_id'].as_string() == event.resource_id))
        .where(
            event.provider == 'lemonsqueezy', event.test_mode == row.test_mode, event.event_name == 'order_created',
            event.outcome == 'credit_pack_granted', event.processed_at.is_not(None),
            cast(attrs['store_id'].as_string(), Text) == row.ls_store_id,
            or_(customer == row.ls_customer_id, event.user_id == user_id),
            UsageLedger.usage_type == 'image_generation_credit', UsageLedger.amount < 0,
            ledger['grant_type'].as_string() == 'lemonsqueezy_credit_pack',
        )
    ))


def _confirmed_payment(
    db: Session, source: BillingSubscription, terms: Terms, *, now: datetime, previous: Terms | None = None,
) -> None:
    """A later period in a report is not evidence of a successful LS renewal."""
    paid_at = _utc(source.last_payment_at)
    _require(source.last_invoice_id and source.last_payment_status == 'success'
             and paid_at and paid_at <= now < terms.period_end
             and (previous is None or paid_at >= previous.period_end), 'unconfirmed LS payment')
    receipts = db.scalars(select(BillingWebhookEvent).filter_by(
        provider='lemonsqueezy', user_id=source.user_id, test_mode=source.test_mode,
        resource_type='subscription-invoices', resource_id=source.last_invoice_id, outcome='payment_recorded',
    ).where(BillingWebhookEvent.processed_at.is_not(None))).all()
    _require(len(receipts) == 1 and receipts[0].event_name in (
        'subscription_payment_success', 'subscription_payment_recovered',
    ), 'missing LS payment receipt')
    attrs = (receipts[0].payload_json.get('data') or {}).get('attributes') or {}
    _require(str(attrs.get('subscription_id')) == source.provider_subscription_id
             and str(attrs.get('customer_id')) == source.provider_customer_id
             and str(attrs.get('store_id')) == source.store_id
             and attrs.get('status') == 'paid' and not attrs.get('refunded') and not attrs.get('refunded_amount')
             and str(attrs.get('currency')).lower() == terms.currency
             and attrs.get('subtotal') == terms.amount and attrs.get('total', 0) > 0
             and (previous is None or attrs.get('billing_reason') == 'renewal'), 'LS invoice mismatch')


def _import_row(db: Session, row: MappingRow, *, execute: bool) -> str:
    def fetch(statement):
        if execute:
            statement = statement.with_for_update().execution_options(populate_existing=True)
        return db.scalars(statement).all()

    users = fetch(select(User).filter_by(public_id=row.user_public_id, status=UserStatus.active))
    _require(len(users) == 1 and users[0].plan != UserPlan.guest, 'missing active registered user')
    user = users[0]
    # Check both directions even for a partial report: one user may have used
    # multiple LS customer records, and a customer may span several users.
    source_rows = fetch(select(BillingSubscription).filter_by(
        provider='lemonsqueezy', store_id=row.ls_store_id, test_mode=row.test_mode,
    ).where(or_(BillingSubscription.provider_customer_id == row.ls_customer_id,
                BillingSubscription.user_id == user.id)))
    pairs = {(s.user_id, s.provider_customer_id) for s in source_rows} | _credit_links(db, row, user.id)
    _require(pairs == {(user.id, row.ls_customer_id)}, 'unverified LS customer')
    stripe_owners = fetch(select(BillingSubscription).filter_by(
        provider='stripe', store_id=row.account_id, test_mode=row.test_mode,
        provider_customer_id=row.stripe_customer_id,
    ))
    _require(all(s.user_id == user.id for s in stripe_owners), 'unverified Stripe customer')
    changed = False
    for provider, account, customer in (
        ('lemonsqueezy', row.ls_store_id, row.ls_customer_id), ('stripe', row.account_id, row.stripe_customer_id),
    ):
        links = fetch(select(BillingCustomerLink).filter_by(
            provider=provider, account_id=account, test_mode=row.test_mode,
        ).where(or_(BillingCustomerLink.customer_id == customer, BillingCustomerLink.user_id == user.id)))
        _require(all(link.user_id == user.id and link.customer_id == customer for link in links), 'customer conflict')
        if not links:
            changed = True
            if execute:
                db.add(BillingCustomerLink(user_id=user.id, provider=provider, account_id=account,
                                           test_mode=row.test_mode, customer_id=customer))
    if row.status == 'customer':
        _require(not any((row.ls_subscription_id, row.stripe_subscription_id, row.ls_terms, row.stripe_terms, row.batch)),
                 'unexpected subscription fields')
        return 'customer' if changed else 'unchanged'

    _require(row.batch and row.ls_subscription_id and row.ls_terms, 'missing subscription terms')
    sources = [s for s in source_rows if s.provider_subscription_id == row.ls_subscription_id]
    _require(len(sources) == 1 and sources[0].purchase_kind in (None, 'recurring'), 'missing LS subscription')
    source = sources[0]
    now = datetime.now(timezone.utc)
    resolving = row.status in ('failed', 'opted_out')
    matches = BillingMigrationLink.ls_subscription_id == row.ls_subscription_id
    if row.stripe_subscription_id:
        matches = or_(matches, (BillingMigrationLink.account_id == row.account_id)
                      & (BillingMigrationLink.stripe_subscription_id == row.stripe_subscription_id))
    links = fetch(select(BillingMigrationLink).filter_by(test_mode=row.test_mode).where(matches))
    identity = dict(user_id=user.id, account_id=row.account_id, test_mode=row.test_mode,
                    ls_customer_id=row.ls_customer_id, ls_subscription_id=row.ls_subscription_id,
                    stripe_customer_id=row.stripe_customer_id, batch=row.batch)
    history = []
    if links:
        link = links[0]
        _require(len(links) == 1 and all(getattr(link, k) == v for k, v in identity.items())
                 and link.stripe_subscription_id in (None, row.stripe_subscription_id), 'subscription conflict')
        previous = Terms.model_validate_json(json.dumps(link.snapshot_json['ls_terms']))
        if link.status != 'pending':
            _require(link.status == row.status and previous == row.ls_terms
                     and link.stripe_subscription_id == row.stripe_subscription_id
                     and row.stripe_terms == (None if resolving else previous), 'cannot alter completed mapping')
            return 'unchanged'
        history = list(link.snapshot_json.get('renewals', []))
        if previous != row.ls_terms:
            _require(row.status == 'pending' and row.ls_terms.period_end > previous.period_end
                     and previous.model_copy(update={'period_end': row.ls_terms.period_end}) == row.ls_terms,
                     'source terms changed')
            _confirmed_payment(db, source, row.ls_terms, now=now, previous=previous)
            _require(not history or history[-1]['invoice_id'] != source.last_invoice_id, 'duplicate LS renewal')
            history.append({'previous_terms': previous.model_dump(mode='json'), 'invoice_id': source.last_invoice_id})
            changed = True
    else:
        _require(row.status == 'pending', 'pending mapping required')
        link = BillingMigrationLink(**identity)
        changed = True

    _require(not source.superseded_at and source.billing_owner in (None, 'lemonsqueezy'), 'source ownership mismatch')
    targets = []
    if row.stripe_subscription_id:
        targets = fetch(select(BillingSubscription).filter_by(
            provider='stripe', provider_subscription_id=row.stripe_subscription_id,
        ))
        _require(all(t.user_id == user.id and t.store_id == row.account_id and t.test_mode == row.test_mode
                     and t.provider_customer_id == row.stripe_customer_id and t.purchase_kind == 'recurring'
                     and t.billing_owner == 'lemonsqueezy' and not t.superseded_at for t in targets),
                 'target ownership mismatch')
    if resolving:
        _require(not changed and link.stripe_subscription_id == row.stripe_subscription_id
                 and row.stripe_terms is None, 'unverified resolution')
        _require(row.status != 'opted_out' or source.status in ('cancelled', 'expired'), 'opt-out not confirmed')
        _require(not any(t.purchase_kind != 'pro_pass' and not t.superseded_at
                         and (t.status not in ('expired', 'incomplete_expired', 'canceled', 'cancelled')
                              or (t.paid_through and _utc(t.paid_through) > now)
                              or (t.trial_ends_at and _utc(t.trial_ends_at) > now)
                              or (t.status == 'cancelled' and (t.raw_payload or {}).get('status') != 'canceled'))
                         for t in stripe_owners), 'unresolved Stripe target')
        _require(not db.scalar(select(BillingWebhookEvent.id).filter_by(
            provider='stripe', account_id=row.account_id, test_mode=row.test_mode, processed_at=None,
        ).where(BillingWebhookEvent.payload_json['data']['object']['customer'].as_string() == row.stripe_customer_id)),
            'unprocessed Stripe events')
        if execute:
            link.status = row.status
            link.snapshot_json = {**link.snapshot_json, 'resolved_at': now.isoformat()}
            db.flush()
        return row.status

    _require(_utc(current_period_ends_at(source)) == row.ls_terms.period_end > now
             and _utc(source.trial_ends_at) == row.ls_terms.trial_end
             and source.last_payment_status in (None, 'success'), 'source period mismatch')
    if source.status == 'cancelled':
        _require(source.cancelled and row.stripe_subscription_id and _utc(source.ends_at) == row.ls_terms.period_end,
                 'unverified cancellation period')
        if not links:
            _confirmed_payment(db, source, row.ls_terms, now=now)
    else:
        _require(source.status in ('active', 'on_trial') and not source.cancelled, 'source period mismatch')

    if row.status == 'migrated':
        _require(len(targets) == 1 and link.stripe_subscription_id == row.stripe_subscription_id
                 and row.stripe_terms == row.ls_terms, 'unverified Stripe terms')
        target = targets[0]
        _require(
            (target.raw_payload or {}).get('migration_terms') ==
            row.ls_terms.model_dump(include={'amount', 'currency', 'interval', 'interval_count'}),
            'Stripe price mismatch',
        )
        _require(target.status in ('active', 'on_trial') and not target.cancelled
                 and _utc(current_period_ends_at(target)) == row.ls_terms.period_end > now
                 and _utc(target.trial_ends_at) == row.ls_terms.trial_end
                 and target.product_id == settings.stripe_recurring_product_id and target.product_id,
                 'paid coverage mismatch')
        if execute:
            target.billing_owner = 'stripe'
            _require(subscription_grants_pro_access(target, now=now), 'Stripe entitlement not active')
            source.billing_owner = 'stripe'
            source.superseded_at = link.cutover_at = now
            sync_user_billing_plan(db, user)
        changed = True
    else:
        _require(row.stripe_terms is None, 'pending report must contain only source terms')
        changed = changed or link.stripe_subscription_id != row.stripe_subscription_id
    if execute and changed:
        link.stripe_subscription_id = row.stripe_subscription_id
        link.status = row.status
        link.snapshot_json = row.model_dump(mode='json', include={'ls_terms', 'stripe_terms'})
        if history:
            link.snapshot_json['renewals'] = history
        db.add(link)
        db.flush()
    return row.status if changed else 'unchanged'
