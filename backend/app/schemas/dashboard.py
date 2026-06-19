from uuid import UUID

from pydantic import BaseModel


class SpendByCategoryItem(BaseModel):
    category_id: UUID
    category_name: str
    total_minor: int


class MonthOverMonthItem(BaseModel):
    month: str
    total_minor: int


class DashboardSummaryResponse(BaseModel):
    spend_by_category: list[SpendByCategoryItem]
    month_over_month: list[MonthOverMonthItem]
