"""Authenticated read-only purchase status for Checkout return pages."""
from datetime import datetime, timezone
from pathlib import Path
import sys
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.deps import get_db
from app.api.routers import billing_return
from app.core.config import settings
from app.core.security import create_access_token
from app.db.models import BillingPurchase, User, UserPlan


@pytest.fixture
def shop(monkeypatch):
    engine = sa.create_engine('sqlite://', connect_args={'check_same_thread': False}, poolclass=StaticPool)
    metadata = sa.MetaData()
    for model in (User, BillingPurchase):
        table = model.__table__.to_metadata(metadata)
        for column in table.columns:
            if isinstance(column.type, JSONB):
                column.type = sa.JSON()
    metadata.create_all(engine)
    for key, value in dict(app_env='dev', stripe_account_id='acct_test', stripe_test_mode=True,
                           lemonsqueezy_webhook_test_mode=True, lemonsqueezy_checkout_test_mode=True,
                           stripe_checkout_enabled=False).items():
        monkeypatch.setattr(settings, key, value)
    app = FastAPI()
    app.include_router(billing_return.router)
    with Session(engine, expire_on_commit=False) as db, TestClient(app) as client:
        for index, name in enumerate(('owner', 'other', 'guest'), 1):
            db.add(User(id=index, public_id=name, email=f'{name}@example.test', username=name,
                        plan=UserPlan.guest if name == 'guest' else UserPlan.free))
        purchase = BillingPurchase(public_id=str(uuid4()), user_id=1, provider='stripe', account_id='acct_test',
                                   test_mode=True, sku='image_credits_300', price_id='price_item')
        db.add(purchase)
        db.commit()
        app.dependency_overrides[get_db] = lambda: db

        def lookup(name='owner', order_id=None):
            token = create_access_token({'sub': name}) if name else None
            return client.get(f'/billing/purchases/{order_id or purchase.public_id}',
                              headers={'Authorization': f'Bearer {token}'} if token else {})

        yield db, purchase, lookup
    engine.dispose()


def test_purchase_scoped_to_current_account_and_owner(shop, monkeypatch):
    db, purchase, lookup = shop
    assert lookup(None).status_code == lookup('guest').status_code == 401
    assert db.query(User).count() == 3
    missing = lookup(order_id=str(uuid4()))
    assert missing.status_code == 404 and 'no-store' in missing.headers['cache-control']
    assert lookup('other').json() == missing.json()
    for key, value in [('app_env', 'production'), ('stripe_account_id', 'acct_wrong'), ('stripe_test_mode', False)]:
        with monkeypatch.context() as scope:
            scope.setattr(settings, key, value)
            assert lookup().json() == missing.json()
    purchase.provider = 'lemonsqueezy'
    db.flush()
    assert lookup().json() == missing.json()


def test_status_requires_fulfillment_and_refunds_take_priority(shop):
    db, purchase, lookup = shop
    def check(expected):
        db.flush()
        result = lookup()
        assert result.status_code == 200
        assert 'no-store' in result.headers['cache-control']
        assert result.json() == {'sku': purchase.sku, 'status': expected}
        assert not db.new and not db.dirty

    check('pending')
    purchase.status = 'processing'
    check('pending')
    purchase.status = 'expired'
    check('failed')
    purchase.status = 'paid'
    check('pending')
    purchase.fulfilled_at = datetime.now(timezone.utc)
    for purchase.sku in ('image_credits_300', 'recurring', 'pro_pass'):
        check('fulfilled')
    purchase.refunded_at = datetime.now(timezone.utc)
    check('refunded')


def test_reversed_refund_is_not_shown_as_complete(shop):
    db, purchase, lookup = shop
    purchase.refunded_at = purchase.fulfilled_at = datetime.now(timezone.utc)
    purchase.status = 'refund_review'
    db.flush()
    assert lookup().json()['status'] == 'review'
