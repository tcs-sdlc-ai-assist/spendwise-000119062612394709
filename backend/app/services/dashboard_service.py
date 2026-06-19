import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.category_repo import CategoryRepository
from app.repositories.dashboard_cache_repo import DashboardCacheRepository
from app.repositories.transaction_repo import TransactionRepository


class DashboardService:

    @staticmethod
    def _previous_month(month: str, offset: int) -> str:
        year, mon = int(month[:4]), int(month[5:])
        for _ in range(offset):
            mon -= 1
            if mon < 1:
                mon = 12
                year -= 1
        return f"{year:04d}-{mon:02d}"

    @staticmethod
    async def get_summary(
        db: AsyncSession,
        user_id: uuid.UUID,
        month: str,
    ) -> dict:
        cached = await DashboardCacheRepository.get_cache(db, user_id, month)
        if cached is not None and cached.summary_json is not None:
            if cached.updated_at is not None:
                now = datetime.now(timezone.utc)
                age = now - cached.updated_at.replace(tzinfo=timezone.utc) if cached.updated_at.tzinfo is None else now - cached.updated_at
                if age < timedelta(hours=1):
                    return cached.summary_json

        category_sums = await TransactionRepository.sum_by_category_month(
            db, user_id, month
        )

        categories = await CategoryRepository.list_by_user(db, user_id)
        cat_name_map: dict[uuid.UUID, str] = {
            cat.id: cat.name for cat in categories
        }

        spend_by_category = [
            {
                "category_id": str(cat_id),
                "category_name": cat_name_map.get(cat_id, "Unknown"),
                "total_minor": total,
            }
            for cat_id, total in category_sums
        ]

        month_over_month: list[dict] = []
        for i in range(5, -1, -1):
            m = DashboardService._previous_month(month, i)
            sums = await TransactionRepository.sum_by_category_month(
                db, user_id, m
            )
            total_for_month = sum(total for _, total in sums)
            month_over_month.append(
                {
                    "month": m,
                    "total_minor": total_for_month,
                }
            )

        summary = {
            "spend_by_category": spend_by_category,
            "month_over_month": month_over_month,
        }

        await DashboardCacheRepository.upsert_cache(
            db, user_id, month, summary
        )

        return summary
