"""Return only the signed webhook's local fulfillment state to the buyer."""
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import CurrentActor, get_db, get_registered_actor
from app.core.config import settings
from app.core.errors import ApiHTTPException
from app.db.models import BillingPurchase
from app.services.billing_access import stripe_mode_allowed

router = APIRouter(tags=['billing'])


class PurchaseStatus(BaseModel):
    sku: Literal['pro_pass', 'recurring', 'image_credits_300']
    status: Literal['pending', 'fulfilled', 'refunded', 'review', 'failed']


@router.get('/billing/purchases/{purchase_id}', response_model=PurchaseStatus)
def get_purchase_status(
    purchase_id: str,
    db: Session = Depends(get_db),
    actor: CurrentActor = Depends(get_registered_actor),
) -> PurchaseStatus:
    # Read access survives a checkout rollback. Never contact Stripe or create a
    # guest on return, and make unknown and unowned purchases indistinguishable.
    missing = ApiHTTPException(
        status_code=404, code='BILLING_PURCHASE_NOT_FOUND', message='Purchase unavailable',
        headers={'Cache-Control': 'private, no-store'},
    )
    if not settings.stripe_account_id or not stripe_mode_allowed():
        raise missing
    purchase = db.query(BillingPurchase).filter_by(
        public_id=purchase_id, user_id=actor.user.id, provider='stripe',
        account_id=settings.stripe_account_id, test_mode=settings.stripe_test_mode,
    ).one_or_none()
    if not purchase:
        raise missing
    if purchase.status == 'refund_review':
        return PurchaseStatus(sku=purchase.sku, status='review')
    if purchase.refunded_at or purchase.status == 'refunded':
        return PurchaseStatus(sku=purchase.sku, status='refunded')
    if purchase.status in {'failed', 'expired'}:
        return PurchaseStatus(sku=purchase.sku, status='failed')
    if purchase.fulfilled_at and purchase.status == 'paid':
        return PurchaseStatus(sku=purchase.sku, status='fulfilled')
    return PurchaseStatus(sku=purchase.sku, status='pending')
