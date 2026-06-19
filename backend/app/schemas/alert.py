from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class AlertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    budget_id: UUID
    user_id: UUID
    category_id: UUID
    category_name: str | None = None
    type: str
    message: str | None = None
    month: str
    threshold_pct: float | None = None
    limit_minor: int
    spent_minor: int
    progress_pct: float | None = None
    created_at: datetime
