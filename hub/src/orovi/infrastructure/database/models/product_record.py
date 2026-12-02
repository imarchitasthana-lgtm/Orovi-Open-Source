"""Owned documents for product domains without an existing relational model."""

import uuid
from typing import Any

from sqlalchemy import JSON, ForeignKey, Index, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from orovi.infrastructure.database.models.base import Base, SyncMixin, sync_table_args


class ProductRecord(Base, SyncMixin):
    __tablename__ = "product_records"
    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    profile_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("profiles.id"), nullable=False
    )
    kind: Mapped[str] = mapped_column(String(40), nullable=False)
    payload: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    __table_args__ = (
        Index("ix_product_records_profile_kind", "profile_id", "kind"),
    ) + sync_table_args()
