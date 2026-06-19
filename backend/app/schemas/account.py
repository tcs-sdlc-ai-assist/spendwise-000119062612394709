from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class AccountCreate(BaseModel):
    name: str
    type: Literal["checking", "cash", "credit"]
    currency: str = Field(..., min_length=3, max_length=3)


class AccountUpdate(BaseModel):
    name: str | None = None
    type: Literal["checking", "cash", "credit"] | None = None
    currency: str | None = Field(default=None, min_length=3, max_length=3)


class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    name: str
    type: str
    currency: str
    created_at: datetime
    updated_at: datetime


class AccountBalanceResponse(BaseModel):
    balance_minor: int
    currency: str
