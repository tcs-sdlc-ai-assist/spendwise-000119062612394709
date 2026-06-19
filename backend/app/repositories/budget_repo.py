import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.budget import Budget


class BudgetRepository:

    @staticmethod
    async def upsert(
        db: AsyncSession,
        user_id: uuid.UUID,
        category_id: uuid.UUID,
        month: str,
        limit_minor: int,
    ) -> Budget:
        stmt = select(Budget).where(
            Budget.user_id == user_id,
            Budget.category_id == category_id,
            Budget.month == month,
        )
        result = await db.execute(stmt)
        existing = result.scalars().first()
        if existing is not None:
            existing.limit_minor = limit_minor
            existing.updated_at = datetime.now(timezone.utc)
            await db.flush()
            await db.refresh(existing)
            return existing
        budget = Budget(
            user_id=user_id,
            category_id=category_id,
            month=month,
            limit_minor=limit_minor,
        )
        db.add(budget)
        await db.flush()
        await db.refresh(budget)
        return budget

    @staticmethod
    async def get_by_user_month(
        db: AsyncSession, user_id: uuid.UUID, month: str
    ) -> list[Budget]:
        stmt = (
            select(Budget)
            .where(Budget.user_id == user_id, Budget.month == month)
            .order_by(Budget.created_at)
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def get_by_id(
        db: AsyncSession, budget_id: uuid.UUID, user_id: uuid.UUID
    ) -> Budget | None:
        stmt = select(Budget).where(
            Budget.id == budget_id, Budget.user_id == user_id
        )
        result = await db.execute(stmt)
        return result.scalars().first()
