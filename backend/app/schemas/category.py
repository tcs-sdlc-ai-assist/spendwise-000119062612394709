from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class CategoryCreate(BaseModel):
    name: str
    parent_id: UUID | None = None
    type: Literal["expense", "income"]


class CategoryUpdate(BaseModel):
    name: str | None = None
    parent_id: UUID | None = None
    type: Literal["expense", "income"] | None = None


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    parent_id: UUID | None = None
    type: str
    created_at: datetime
