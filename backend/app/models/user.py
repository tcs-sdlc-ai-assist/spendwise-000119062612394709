import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.account import Account
    from app.models.alert import Alert
    from app.models.budget import Budget
    from app.models.category import Category
    from app.models.dashboard_cache import DashboardCache
    from app.models.goal import Goal
    from app.models.recurring_transaction import RecurringTransaction
    from app.models.rule import Rule
    from app.models.transaction import Transaction


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False, index=True
    )
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    base_currency: Mapped[str] = mapped_column(String(3), default="USD")
    created_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc)
    )

    accounts: Mapped[list["Account"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    transactions: Mapped[list["Transaction"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    categories: Mapped[list["Category"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    rules: Mapped[list["Rule"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    budgets: Mapped[list["Budget"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    alerts: Mapped[list["Alert"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    goals: Mapped[list["Goal"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    recurring_transactions: Mapped[list["RecurringTransaction"]] = relationship(
        back_populates="user", lazy="selectin"
    )
    dashboard_caches: Mapped[list["DashboardCache"]] = relationship(
        back_populates="user", lazy="selectin"
    )
