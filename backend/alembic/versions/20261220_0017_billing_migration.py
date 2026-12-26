"""Add dual-provider billing records without changing existing entitlements."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = '20261220_0017'
down_revision = '20261119_0016'
branch_labels = None
depends_on = None


def _scope():
    return (
        sa.Column('id', sa.BigInteger, primary_key=True),
        sa.Column('user_id', sa.BigInteger, sa.ForeignKey('users.id'), nullable=False),
        sa.Column('account_id', sa.Text, nullable=False),
        sa.Column('test_mode', sa.Boolean, nullable=False),
    )


def _unique(column, name):
    return sa.UniqueConstraint('provider', 'account_id', 'test_mode', column, name=name)


def upgrade() -> None:
    for name in ('purchase_kind', 'billing_owner'):
        op.add_column('billing_subscriptions', sa.Column(name, sa.Text))
    for name in ('paid_through', 'superseded_at'):
        op.add_column('billing_subscriptions', sa.Column(name, sa.DateTime(timezone=True)))

    op.create_table(
        'billing_customer_links', *_scope(),
        sa.Column('provider', sa.Text, nullable=False),
        sa.Column('customer_id', sa.Text, nullable=False),
        _unique('customer_id', 'uq_billing_customer_external'),
        _unique('user_id', 'uq_billing_customer_user'),
    )
    op.create_table(
        'billing_migration_links', *_scope(),
        sa.Column('ls_customer_id', sa.Text, nullable=False),
        sa.Column('ls_subscription_id', sa.Text, nullable=False),
        sa.Column('stripe_customer_id', sa.Text, nullable=False),
        sa.Column('stripe_subscription_id', sa.Text),
        sa.Column('batch', sa.Text, nullable=False),
        sa.Column('status', sa.Text, nullable=False, server_default='pending'),
        sa.Column('cutover_at', sa.DateTime(timezone=True)),
        sa.Column('snapshot_json', JSONB, nullable=False),
        sa.UniqueConstraint('test_mode', 'ls_subscription_id', name='uq_billing_migration_source'),
        sa.UniqueConstraint('account_id', 'test_mode', 'stripe_subscription_id', name='uq_billing_migration_target'),
        sa.CheckConstraint("status IN ('pending','migrated','failed','opted_out')", name='chk_billing_migration_status'),
    )
    op.create_table(
        'billing_purchases', *_scope(),
        sa.Column('public_id', sa.Text, nullable=False, unique=True),
        sa.Column('provider', sa.Text, nullable=False),
        sa.Column('sku', sa.Text, nullable=False),
        sa.Column('price_id', sa.Text, nullable=False),
        sa.Column('product_id', sa.Text),
        sa.Column('status', sa.Text, nullable=False, server_default='pending'),
        sa.Column('provider_session_id', sa.Text),
        sa.Column('payment_intent_id', sa.Text),
        sa.Column('invoice_id', sa.Text),
        sa.Column('customer_id', sa.Text),
        sa.Column('subscription_id', sa.Text),
        sa.Column('amount_total', sa.Integer),
        sa.Column('currency', sa.Text),
        sa.Column('refunded_amount', sa.Integer, nullable=False, server_default='0'),
        sa.Column('fulfilled_at', sa.DateTime(timezone=True)),
        sa.Column('refunded_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        _unique('provider_session_id', 'uq_purchase_session'),
        _unique('payment_intent_id', 'uq_purchase_intent'),
        _unique('invoice_id', 'uq_purchase_invoice'),
    )
    op.create_index('idx_purchase_user_sku_status', 'billing_purchases', ['user_id', 'sku', 'status'])
    op.create_table(
        'billing_refunds',
        sa.Column('id', sa.BigInteger, primary_key=True),
        sa.Column('purchase_id', sa.BigInteger, sa.ForeignKey('billing_purchases.id'), nullable=False),
        sa.Column('provider_refund_id', sa.Text, nullable=False),
        sa.Column('amount', sa.Integer, nullable=False),
        sa.Column('status', sa.Text, nullable=False),
        sa.UniqueConstraint('purchase_id', 'provider_refund_id', name='uq_purchase_refund'),
    )
    op.add_column('billing_webhook_events', sa.Column('provider_event_id', sa.Text))
    op.add_column('billing_webhook_events', sa.Column('account_id', sa.Text))
    op.create_unique_constraint('uq_billing_event_external', 'billing_webhook_events',
                                ['provider', 'account_id', 'test_mode', 'provider_event_id'])
    op.add_column('usage_ledger', sa.Column('billing_purchase_id', sa.BigInteger))
    op.add_column('usage_ledger', sa.Column('billing_action', sa.Text))
    op.create_foreign_key('fk_usage_purchase', 'usage_ledger', 'billing_purchases', ['billing_purchase_id'], ['id'])
    op.create_unique_constraint('uq_usage_ledger_purchase_action', 'usage_ledger', ['billing_purchase_id', 'billing_action'])
    # Like 0014, keep customer mappings and payment records private on Supabase.
    for table in ('billing_customer_links', 'billing_migration_links', 'billing_purchases', 'billing_refunds'):
        op.execute(f'ALTER TABLE {table} ENABLE ROW LEVEL SECURITY')
        op.execute(f'REVOKE ALL ON TABLE {table} FROM PUBLIC')
        op.execute(f'REVOKE ALL ON SEQUENCE {table}_id_seq FROM PUBLIC')
        for role in ('anon', 'authenticated'):
            op.execute(f"""
                DO $$ BEGIN
                    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '{role}') THEN
                        REVOKE ALL ON TABLE {table} FROM {role};
                        REVOKE ALL ON SEQUENCE {table}_id_seq FROM {role};
                    END IF;
                END $$;
            """)


def downgrade() -> None:
    op.drop_constraint('uq_usage_ledger_purchase_action', 'usage_ledger', type_='unique')
    op.drop_constraint('fk_usage_purchase', 'usage_ledger', type_='foreignkey')
    op.drop_column('usage_ledger', 'billing_action')
    op.drop_column('usage_ledger', 'billing_purchase_id')
    op.drop_constraint('uq_billing_event_external', 'billing_webhook_events', type_='unique')
    op.drop_column('billing_webhook_events', 'account_id')
    op.drop_column('billing_webhook_events', 'provider_event_id')
    for table in ('billing_refunds', 'billing_purchases', 'billing_migration_links', 'billing_customer_links'):
        op.drop_table(table)
    for name in ('purchase_kind', 'billing_owner', 'paid_through', 'superseded_at'):
        op.drop_column('billing_subscriptions', name)
