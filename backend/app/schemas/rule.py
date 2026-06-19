from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class RuleCreate(BaseModel):
    match_field: Literal["merchant", "description"]
    pattern: str
    category_id: UUID
    priority: int


class RuleUpdate(BaseModel):
    match_field: Literal["merchant", "description"] | None = None
    pattern: str | None = None
    category_id: UUID | None = None
    priority: int | None = None


class RuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    match_field: str
    pattern: str
    category_id: UUID
    priority: int
    created_at: datetime
