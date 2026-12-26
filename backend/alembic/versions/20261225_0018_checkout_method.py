"""Preserve the checkout method through retries, fulfillment and refunds."""
from alembic import op
import sqlalchemy as sa

revision = '20261225_0018'
down_revision = '20261220_0017'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('billing_purchases', sa.Column('checkout_method', sa.Text(), nullable=False, server_default='managed'))


def downgrade():
    op.drop_column('billing_purchases', 'checkout_method')
