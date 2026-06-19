from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import PaginatedResponse


class TransactionCreate(BaseModel):
    account_id: UUID
    date: date
    amount_minor: int
    currency: str = Field(..., min_length=3, max_length=3)
    category_id: UUID | None = None
    merchant: str | None = None
    note: str | None = None


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    account_id: UUID
    date: date
    amount_minor: int
    currency: str
    category_id: UUID | None = None
    merchant: str | None = None
    note: str | None = None
    hash_for_dedupe: str | None = None
    created_at: datetime
    updated_at: datetime


TransactionListResponse = PaginatedResponse[TransactionResponse]
