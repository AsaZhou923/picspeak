"""Check normalized customer and subscription reports before a local billing cutover.

Input is a JSON array of app.services.billing_migration.MappingRow. Normalize
provider reports independently. Load customer rows, then pending subscription
rows before the notice period, then re-import pending with the same batch and
target IDs before replaying Stripe events. Refresh a later paid LS period via
pending first. Only a migrated row with matching verified terms transfers access.
Resolve final failed/opted_out reports with the stored pending identity and LS
terms, no Stripe terms, and no open target. These outcomes are terminal and
retain customer links. Neither this script nor a dry run contacts providers
or cancels subscriptions.
"""
import argparse
import json
import os
from pathlib import Path
import sys

from pydantic import TypeAdapter, ValidationError
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.billing_migration import MappingConflict, MappingRow, import_mappings


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--database-url', required=True)
    parser.add_argument('--input', type=Path, required=True)
    parser.add_argument('--execute', action='store_true', help='Also requires PICSPEAK_BILLING_MIGRATION_EXECUTE=1')
    args = parser.parse_args(argv)
    if args.execute and os.getenv('PICSPEAK_BILLING_MIGRATION_EXECUTE') != '1':
        parser.error('Execution gate is disabled')
    try:
        rows = TypeAdapter(list[MappingRow]).validate_json(args.input.read_text(encoding='utf-8-sig'))
        if make_url(args.database_url).get_backend_name() != 'postgresql':
            parser.error('PostgreSQL required')
        engine = create_engine(args.database_url, connect_args={'connect_timeout': 10})
        try:
            with Session(engine) as db:
                if args.execute:
                    db.execute(text('SET TRANSACTION ISOLATION LEVEL SERIALIZABLE'))
                else:
                    db.execute(text('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY'))
                counts = import_mappings(db, rows, execute=args.execute)
                if args.execute:
                    db.commit()
                else:
                    db.rollback()
        finally:
            engine.dispose()
    except ValidationError as exc:
        parser.error(f'Invalid normalized report ({exc.error_count()} validation errors)')
    except MappingConflict as exc:
        parser.error(str(exc))
    except Exception:
        parser.error('Import failed. Verify report, schema, and connection. Recheck state before retrying.')
    print(json.dumps({'dry_run': not args.execute, **counts}))


if __name__ == '__main__':
    main()
