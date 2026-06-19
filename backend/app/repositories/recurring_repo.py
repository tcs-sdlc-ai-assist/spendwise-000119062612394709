import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.recurring_transaction import RecurringTransaction


class RecurringRepository:

    @staticmethod
    async def create(
        db: AsyncSession, data: RecurringTransaction
    ) -> RecurringTransaction:
        db.add(data)
        await db.flush()
        await db.refresh(data)
        return data

    @staticmethod
    async def list_by_user(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[RecurringTransaction]:
        stmt = (
            select(RecurringTransaction)
            .where(RecurringTransaction.user_id == user_id)
            .order_by(RecurringTransaction.detected_at.desc())
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def update_status(
        db: AsyncSession,
        recurring_id: uuid.UUID,
        user_id: uuid.UUID,
        status: str,
        confirmed: bool,
    ) -> RecurringTransaction | None:
        stmt = select(RecurringTransaction).where(
            RecurringTransaction.id == recurring_id,
            RecurringTransaction.user_id == user_id,
        )
        result = await db.execute(stmt)
        recurring = result.scalars().first()
        if recurring is None:
            return None
        recurring.status = status
        recurring.confirmed = confirmed
        await db.flush()
        await db.refresh(recurring)
        return recurring

    @staticmethod
    async def get_by_transaction_id(
        db: AsyncSession, transaction_id: uuid.UUID
    ) -> RecurringTransaction | None:
        stmt = select(RecurringTransaction).where(
            RecurringTransaction.transaction_id == transaction_id
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def bulk_create(
        db: AsyncSession, items: list[RecurringTransaction]
    ) -> list[RecurringTransaction]:
        db.add_all(items)
        await db.flush()
        for item in items:
            await db.refresh(item)
        return items
