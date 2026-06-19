import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.alert import Alert
from app.repositories.alert_repo import AlertRepository
from app.services.budget_service import BudgetService


class AlertService:

    @staticmethod
    async def generate_alerts(
        db: AsyncSession,
        user_id: uuid.UUID,
        month: str,
    ) -> list[Alert]:
        await AlertRepository.delete_by_user_month(db, user_id, month)

        budgets_with_progress = await BudgetService.list_budgets_with_progress(
            db, user_id, month
        )

        created_alerts: list[Alert] = []
        for budget_info in budgets_with_progress:
            progress_pct: float = budget_info["progress_pct"]
            if progress_pct >= 100:
                alert_type = "over"
                threshold_pct = 100
            elif progress_pct >= 80:
                alert_type = "approaching"
                threshold_pct = 80
            else:
                continue

            alert = Alert(
                user_id=user_id,
                category_id=budget_info["category_id"],
                month=month,
                type=alert_type,
                threshold_pct=threshold_pct,
                spent_minor=budget_info["spent_minor"],
                limit_minor=budget_info["limit_minor"],
            )
            created_alert = await AlertRepository.create(db, alert)
            created_alerts.append(created_alert)

        return created_alerts

    @staticmethod
    async def get_alerts(
        db: AsyncSession,
        user_id: uuid.UUID,
        month: str,
    ) -> list[Alert]:
        return await AlertRepository.list_by_user_month(db, user_id, month)
