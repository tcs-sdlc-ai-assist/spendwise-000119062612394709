import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.alert import Alert


class AlertRepository:

    @staticmethod
    async def create(db: AsyncSession, alert_data: Alert) -> Alert:
        db.add(alert_data)
        await db.flush()
        await db.refresh(alert_data)
        return alert_data

    @staticmethod
    async def list_by_user_month(
        db: AsyncSession, user_id: uuid.UUID, month: str
    ) -> list[Alert]:
        stmt = (
            select(Alert)
            .where(Alert.user_id == user_id, Alert.month == month)
            .order_by(Alert.created_at)
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def delete_by_user_month(
        db: AsyncSession, user_id: uuid.UUID, month: str
    ) -> int:
        count_stmt = (
            select(func.count())
            .select_from(Alert)
            .where(Alert.user_id == user_id, Alert.month == month)
        )
        count_result = await db.execute(count_stmt)
        total = count_result.scalar() or 0

        del_stmt = delete(Alert).where(
            Alert.user_id == user_id, Alert.month == month
        )
        await db.execute(del_stmt)
        await db.flush()
        return total
