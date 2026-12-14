"""inlocuieste pozele nepotrivite din catalog cu ilustratii locale

Revision ID: f6c4d8a2b315
Revises: e5b3c9a7d104
"""
from typing import Sequence, Union
from alembic import op

revision: str = "f6c4d8a2b315"
down_revision: Union[str, None] = "e5b3c9a7d104"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_BASE = "https://images.unsplash.com/photo-{}?auto=format&fit=crop&w=900&q=80"
_REPLACEMENTS = {
    "1563206767-5b18f218e8de": "/catalog/brat-robotic.svg",
    "1581092162384-8987c1d64718": "/catalog/osciloscop.svg",
    "1581092160607-ee22621dd758": "/catalog/imprimanta-3d.svg",
}


def upgrade() -> None:
    for photo_id, local in _REPLACEMENTS.items():
        op.execute(
            f"UPDATE resurse SET imagine_url = '{local}' WHERE imagine_url = '{_BASE.format(photo_id)}'"
        )


def downgrade() -> None:
    for photo_id, local in _REPLACEMENTS.items():
        op.execute(
            f"UPDATE resurse SET imagine_url = '{_BASE.format(photo_id)}' WHERE imagine_url = '{local}'"
        )
