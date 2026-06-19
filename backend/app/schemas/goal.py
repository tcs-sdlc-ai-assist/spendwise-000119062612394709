from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class GoalCreate(BaseModel):
    name: str
    target_minor: int = Field(..., gt=0)
    deadline: date


class GoalUpdate(BaseModel):
    name: str | None = None
    target_minor: int | None = None
    saved_minor: int | None = None
    deadline: date | None = None


class GoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    target_minor: int
    saved_minor: int
    deadline: date
    created_at: datetime
    updated_at: datetime


class GoalProgressResponse(BaseModel):
    goal_id: UUID
    name: str
    target_minor: int
    saved_minor: int
    progress_pct: float
    deadline: date
