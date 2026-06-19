import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.alert import Alert
    from app.models.budget import Budget
    from app.models.rule import Rule
    from app.models.transaction import Transaction
    from app.models.user import User


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    parent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        ForeignKey("categories.id"), nullable=True
    )
    type: Mapped[str] = mapped_column(String(10), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship(
        back_populates="categories", lazy="selectin"
    )
    parent: Mapped[Optional["Category"]] = relationship(
        back_populates="children",
        lazy="selectin",
        remote_side="Category.id",
    )
    children: Mapped[list["Category"]] = relationship(
        back_populates="parent", lazy="selectin"
    )
    transactions: Mapped[list["Transaction"]] = relationship(
        back_populates="category", lazy="selectin"
    )
    rules: Mapped[list["Rule"]] = relationship(
        back_populates="category", lazy="selectin"
    )
    budgets: Mapped[list["Budget"]] = relationship(
        back_populates="category", lazy="selectin"
    )
    alerts: Mapped[list["Alert"]] = relationship(
        back_populates="category", lazy="selectin"
    )
