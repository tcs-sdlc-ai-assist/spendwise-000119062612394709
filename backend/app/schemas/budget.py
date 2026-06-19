from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class BudgetCreate(BaseModel):
    category_id: UUID
    month: str
    limit_minor: int = Field(..., gt=0)

    @field_validator("month")
    @classmethod
    def validate_month_format(cls, v: str) -> str:
        import re

        if not re.match(r"^\d{4}-(?:0[1-9]|1[0-2])$", v):
            raise ValueError("month must be in YYYY-MM format")
        return v


class BudgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    category_id: UUID
    category_name: str | None = None
    month: str
    limit_minor: int
    spent_minor: int = 0
    progress_pct: float = 0.0
    created_at: datetime
    updated_at: datetime
