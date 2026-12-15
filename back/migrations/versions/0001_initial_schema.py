"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-12-15 08:08:58.422069
"""
from alembic import op
import sqlalchemy as sa


revision = '0001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Généré par Alembic (autogenerate) puis relu.
    op.create_table('users',
    sa.Column('id', sa.String(length=36), nullable=False),
    sa.Column('name', sa.String(length=100), nullable=False),
    sa.Column('city', sa.String(length=100), nullable=False),
    sa.Column('member_since', sa.Date(), nullable=False),
    sa.Column('diets', sa.JSON(), nullable=False),
    sa.Column('stomach_size', sa.String(length=2), nullable=True),
    sa.Column('appliance_brand', sa.String(length=100), nullable=True),
    sa.Column('appliance_pans', sa.Integer(), nullable=True),
    sa.CheckConstraint("stomach_size IN ('XS', 'S', 'M', 'L', 'XL')", name=op.f('ck_users_stomach_size_valid')),
    sa.CheckConstraint('appliance_pans IS NULL OR appliance_pans > 0', name=op.f('ck_users_appliance_pans_positive')),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_users'))
    )
    op.create_table('auth_sessions',
    sa.Column('token_hash', sa.String(length=64), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('expires_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_auth_sessions_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('token_hash', name=op.f('pk_auth_sessions'))
    )
    with op.batch_alter_table('auth_sessions', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_auth_sessions_user_id'), ['user_id'], unique=False)

    op.create_table('credentials',
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('email', sa.String(length=254), nullable=False),
    sa.Column('password_hash', sa.String(length=255), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_credentials_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('user_id', name=op.f('pk_credentials')),
    sa.UniqueConstraint('email', name=op.f('uq_credentials_email'))
    )
    op.create_table('friend_requests',
    sa.Column('id', sa.String(length=36), nullable=False),
    sa.Column('from_id', sa.String(length=36), nullable=False),
    sa.Column('to_id', sa.String(length=36), nullable=False),
    sa.Column('status', sa.String(length=10), nullable=False),
    sa.Column('created_at', sa.Date(), nullable=False),
    sa.Column('pair_key', sa.String(length=73), nullable=False),
    sa.CheckConstraint("status IN ('pending', 'accepted')", name=op.f('ck_friend_requests_status_valid')),
    sa.CheckConstraint('from_id <> to_id', name=op.f('ck_friend_requests_not_self')),
    sa.ForeignKeyConstraint(['from_id'], ['users.id'], name=op.f('fk_friend_requests_from_id_users'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['to_id'], ['users.id'], name=op.f('fk_friend_requests_to_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_friend_requests')),
    sa.UniqueConstraint('pair_key', name=op.f('uq_friend_requests_pair_key'))
    )
    with op.batch_alter_table('friend_requests', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_friend_requests_from_id'), ['from_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_friend_requests_to_id'), ['to_id'], unique=False)

    op.create_table('raclettes',
    sa.Column('id', sa.String(length=36), nullable=False),
    sa.Column('date', sa.Date(), nullable=False),
    sa.Column('place', sa.String(length=200), nullable=False),
    sa.Column('address', sa.String(length=300), nullable=True),
    sa.Column('organizer_id', sa.String(length=36), nullable=False),
    sa.Column('join_token', sa.String(length=64), nullable=False),
    sa.Column('cheesemonger', sa.String(length=200), nullable=True),
    sa.Column('photo', sa.Text(), nullable=True),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['organizer_id'], ['users.id'], name=op.f('fk_raclettes_organizer_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_raclettes')),
    sa.UniqueConstraint('join_token', name=op.f('uq_raclettes_join_token'))
    )
    with op.batch_alter_table('raclettes', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_raclettes_date'), ['date'], unique=False)
        batch_op.create_index(batch_op.f('ix_raclettes_organizer_id'), ['organizer_id'], unique=False)

    op.create_table('appliances',
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('pans', sa.Integer(), nullable=False),
    sa.CheckConstraint('pans > 0', name=op.f('ck_appliances_pans_positive')),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_appliances_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_appliances_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'user_id', name=op.f('pk_appliances'))
    )
    op.create_table('comments',
    sa.Column('id', sa.String(length=36), nullable=False),
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('author_id', sa.String(length=36), nullable=False),
    sa.Column('text', sa.Text(), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.ForeignKeyConstraint(['author_id'], ['users.id'], name=op.f('fk_comments_author_id_users'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_comments_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_comments'))
    )
    with op.batch_alter_table('comments', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_comments_raclette_id'), ['raclette_id'], unique=False)

    op.create_table('consumptions',
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('potatoes', sa.Integer(), nullable=False),
    sa.CheckConstraint('potatoes >= 0', name=op.f('ck_consumptions_potatoes_positive')),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_consumptions_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_consumptions_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'user_id', name=op.f('pk_consumptions'))
    )
    op.create_table('custom_cheeses',
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('id', sa.String(length=40), nullable=False),
    sa.Column('label', sa.String(length=100), nullable=False),
    sa.Column('position', sa.Integer(), nullable=False),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_custom_cheeses_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'id', name=op.f('pk_custom_cheeses'))
    )
    op.create_table('invitations',
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('status', sa.String(length=11), nullable=False),
    sa.Column('via_link', sa.Boolean(), nullable=False),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.CheckConstraint("status IN ('pending', 'to_validate', 'accepted', 'declined')", name=op.f('ck_invitations_status_valid')),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_invitations_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_invitations_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'user_id', name=op.f('pk_invitations'))
    )
    with op.batch_alter_table('invitations', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_invitations_user_id'), ['user_id'], unique=False)

    op.create_table('notifications',
    sa.Column('id', sa.String(length=36), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('actor_id', sa.String(length=36), nullable=False),
    sa.Column('kind', sa.String(length=20), nullable=False),
    sa.Column('detail', sa.String(length=300), nullable=True),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.Column('read', sa.Boolean(), nullable=False),
    sa.CheckConstraint("kind IN ('date_changed', 'place_changed', 'address_changed', 'provisions_updated', 'appliance_updated')", name=op.f('ck_notifications_kind_valid')),
    sa.ForeignKeyConstraint(['actor_id'], ['users.id'], name=op.f('fk_notifications_actor_id_users'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_notifications_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_notifications_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('pk_notifications'))
    )
    with op.batch_alter_table('notifications', schema=None) as batch_op:
        batch_op.create_index('ix_notifications_user_id_created_at', ['user_id', 'created_at'], unique=False)

    op.create_table('planned_cheeses',
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('cheese_id', sa.String(length=40), nullable=False),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_planned_cheeses_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'cheese_id', name=op.f('pk_planned_cheeses'))
    )
    op.create_table('provisions',
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('potatoes_grams', sa.Integer(), nullable=False),
    sa.Column('charcuterie_grams', sa.Integer(), nullable=False),
    sa.Column('vegetables_grams', sa.Integer(), nullable=False),
    sa.Column('wine_bottles', sa.Integer(), nullable=False),
    sa.Column('cost_cents', sa.Integer(), nullable=False),
    sa.CheckConstraint('potatoes_grams >= 0 AND charcuterie_grams >= 0 AND vegetables_grams >= 0 AND wine_bottles >= 0 AND cost_cents >= 0', name=op.f('ck_provisions_amounts_positive')),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_provisions_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_provisions_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'user_id', name=op.f('pk_provisions'))
    )
    op.create_table('ratings',
    sa.Column('raclette_id', sa.String(length=36), nullable=False),
    sa.Column('user_id', sa.String(length=36), nullable=False),
    sa.Column('cheese', sa.Integer(), nullable=True),
    sa.Column('mood', sa.Integer(), nullable=True),
    sa.CheckConstraint('cheese IS NULL OR cheese BETWEEN 1 AND 5', name=op.f('ck_ratings_cheese_range')),
    sa.CheckConstraint('mood IS NULL OR mood BETWEEN 1 AND 5', name=op.f('ck_ratings_mood_range')),
    sa.ForeignKeyConstraint(['raclette_id'], ['raclettes.id'], name=op.f('fk_ratings_raclette_id_raclettes'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_ratings_user_id_users'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'user_id', name=op.f('pk_ratings'))
    )
    op.create_table('consumption_slices',
    sa.Column('raclette_id', sa.String(), nullable=False),
    sa.Column('user_id', sa.String(), nullable=False),
    sa.Column('cheese_id', sa.String(length=40), nullable=False),
    sa.Column('slices', sa.Integer(), nullable=False),
    sa.CheckConstraint('slices > 0', name=op.f('ck_consumption_slices_slices_positive')),
    sa.ForeignKeyConstraint(['raclette_id', 'user_id'], ['consumptions.raclette_id', 'consumptions.user_id'], name=op.f('fk_consumption_slices_raclette_id_consumptions'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'user_id', 'cheese_id', name=op.f('pk_consumption_slices'))
    )
    op.create_table('provision_cheeses',
    sa.Column('raclette_id', sa.String(), nullable=False),
    sa.Column('user_id', sa.String(), nullable=False),
    sa.Column('cheese_id', sa.String(length=40), nullable=False),
    sa.Column('grams', sa.Integer(), nullable=False),
    sa.CheckConstraint('grams > 0', name=op.f('ck_provision_cheeses_grams_positive')),
    sa.ForeignKeyConstraint(['raclette_id', 'user_id'], ['provisions.raclette_id', 'provisions.user_id'], name=op.f('fk_provision_cheeses_raclette_id_provisions'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('raclette_id', 'user_id', 'cheese_id', name=op.f('pk_provision_cheeses'))
    )


def downgrade() -> None:
    # Généré par Alembic (autogenerate) puis relu.
    op.drop_table('provision_cheeses')
    op.drop_table('consumption_slices')
    op.drop_table('ratings')
    op.drop_table('provisions')
    op.drop_table('planned_cheeses')
    with op.batch_alter_table('notifications', schema=None) as batch_op:
        batch_op.drop_index('ix_notifications_user_id_created_at')

    op.drop_table('notifications')
    with op.batch_alter_table('invitations', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_invitations_user_id'))

    op.drop_table('invitations')
    op.drop_table('custom_cheeses')
    op.drop_table('consumptions')
    with op.batch_alter_table('comments', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_comments_raclette_id'))

    op.drop_table('comments')
    op.drop_table('appliances')
    with op.batch_alter_table('raclettes', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_raclettes_organizer_id'))
        batch_op.drop_index(batch_op.f('ix_raclettes_date'))

    op.drop_table('raclettes')
    with op.batch_alter_table('friend_requests', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_friend_requests_to_id'))
        batch_op.drop_index(batch_op.f('ix_friend_requests_from_id'))

    op.drop_table('friend_requests')
    op.drop_table('credentials')
    with op.batch_alter_table('auth_sessions', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_auth_sessions_user_id'))

    op.drop_table('auth_sessions')
    op.drop_table('users')
