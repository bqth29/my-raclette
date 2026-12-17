"""google sign-in

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-16
"""
import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("credentials") as batch_op:
        batch_op.add_column(sa.Column("google_sub", sa.String(length=255), nullable=True))
        batch_op.alter_column("password_hash", existing_type=sa.String(length=255), nullable=True)
        batch_op.create_unique_constraint(op.f("uq_credentials_google_sub"), ["google_sub"])
        batch_op.create_check_constraint(
            op.f("ck_credentials_has_sign_in_method"), "password_hash IS NOT NULL OR google_sub IS NOT NULL"
        )


def downgrade() -> None:
    # Les comptes Google sans mot de passe sont conservés avec une empreinte inutilisable.
    op.execute("UPDATE credentials SET password_hash = '!' WHERE password_hash IS NULL")
    with op.batch_alter_table("credentials") as batch_op:
        batch_op.drop_constraint(op.f("ck_credentials_has_sign_in_method"), type_="check")
        batch_op.drop_constraint(op.f("uq_credentials_google_sub"), type_="unique")
        batch_op.alter_column("password_hash", existing_type=sa.String(length=255), nullable=False)
        batch_op.drop_column("google_sub")
