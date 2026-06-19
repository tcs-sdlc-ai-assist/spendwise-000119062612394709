from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class RecurringTransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    transaction_id: UUID
    user_id: UUID
    merchant: str
    amount_minor: int
    currency: str
    frequency: str
    next_expected_date: date
    confirmed: bool
    created_at: datetime
