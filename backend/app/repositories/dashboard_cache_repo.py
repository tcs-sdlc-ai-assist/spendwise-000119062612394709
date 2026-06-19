import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.dashboard_cache import DashboardCache


class DashboardCacheRepository:

    @staticmethod
    async def get_cache(
        db: AsyncSession, user_id: uuid.UUID, month: str
    ) -> DashboardCache | None:
        stmt = select(DashboardCache).where(
            DashboardCache.user_id == user_id, DashboardCache.month == month
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def upsert_cache(
        db: AsyncSession,
        user_id: uuid.UUID,
        month: str,
        summary_json: Any,
    ) -> DashboardCache:
        stmt = select(DashboardCache).where(
            DashboardCache.user_id == user_id, DashboardCache.month == month
        )
        result = await db.execute(stmt)
        existing = result.scalars().first()
        if existing is not None:
            existing.summary_json = summary_json
            existing.updated_at = datetime.now(timezone.utc)
            await db.flush()
            await db.refresh(existing)
            return existing
        cache = DashboardCache(
            user_id=user_id,
            month=month,
            summary_json=summary_json,
        )
        db.add(cache)
        await db.flush()
        await db.refresh(cache)
        return cache
