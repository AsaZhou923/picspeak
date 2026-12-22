"""Inspect one persisted Stripe receipt; replay only with both execution gates.

Requires PostgreSQL and a matching configured Stripe account and mode. Preview
does not contact Stripe. No arbitrary payloads or Lemon Squeezy events are accepted.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import sys

from sqlalchemy import create_engine, make_url, select, text
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def replay(db: Session, *, event_id: str, account_id: str, test_mode: bool, execute: bool) -> dict:
    from app.core.config import settings
    from app.db.models import BillingWebhookEvent
    from app.services.billing_access import stripe_mode_allowed
    from app.services.stripe_webhooks import replay_stripe_event

    if (settings.stripe_account_id != account_id or settings.stripe_test_mode != test_mode
            or not stripe_mode_allowed()):
        raise ValueError('Account or mode mismatch')
    statement = select(BillingWebhookEvent).filter_by(
        provider='stripe', account_id=account_id, test_mode=test_mode, provider_event_id=event_id,
    )
    if execute:
        if os.getenv('PICSPEAK_STRIPE_REPLAY_EXECUTE') != '1' or not settings.stripe_webhook_enabled:
            raise ValueError('Execution disabled')
        statement = statement.with_for_update()
    row = db.scalars(statement).one()
    event = row.payload_json
    expected = hashlib.sha256(f'{account_id}:{not test_mode}:{event_id}'.encode()).hexdigest()
    if (row.event_hash != expected or event.get('id') != event_id or event.get('type') != row.event_name
            or event.get('account', account_id) != account_id or event.get('livemode') is not (not test_mode)
            or event.get('context') or not row.resource_id or event['data']['object']['id'] != row.resource_id):
        raise ValueError('Receipt mismatch')
    pending = row.processed_at is None
    if pending and row.outcome != 'pending':
        raise ValueError('Not a pending Stripe receipt')
    result = {'dry_run': not execute, 'test_mode': test_mode, 'status': 'pending' if pending else 'already_processed'}
    if execute and pending:
        # The normal handler fetches authoritative Stripe objects, serializes
        # fulfillment and commits the receipt and resulting changes together.
        result['outcome'] = replay_stripe_event(db, event_id)
        result['status'] = 'processed'
    return result


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument('--database-url', required=True)
    parser.add_argument('--account-id', required=True)
    parser.add_argument('--mode', choices=('test', 'live'), required=True)
    parser.add_argument('--event-id', required=True)
    parser.add_argument('--execute', action='store_true', help='Also requires PICSPEAK_STRIPE_REPLAY_EXECUTE=1')
    args = parser.parse_args(argv)
    if not re.fullmatch(r'evt_[A-Za-z0-9_]+', args.event_id) or not re.fullmatch(r'acct_[A-Za-z0-9_]+', args.account_id):
        parser.error('Provide one Stripe event and account ID')
    if args.execute and os.getenv('PICSPEAK_STRIPE_REPLAY_EXECUTE') != '1':
        parser.error('Execution gate is disabled')
    try:
        if make_url(args.database_url).get_backend_name() != 'postgresql':
            parser.error('PostgreSQL required')
        engine = create_engine(args.database_url, connect_args={'connect_timeout': 10})
        try:
            with Session(engine) as db:
                if not args.execute:
                    db.execute(text('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY'))
                result = replay(db, event_id=args.event_id, account_id=args.account_id,
                                test_mode=args.mode == 'test', execute=args.execute)
                db.rollback()
        finally:
            engine.dispose()
    except Exception:
        parser.error('Check configuration, pending receipt, account, mode and provider. Verify state before retrying.')
    print(json.dumps(result))


if __name__ == '__main__':
    main()
