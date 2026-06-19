from uuid import UUID

from pydantic import BaseModel

from app.schemas.transaction import TransactionCreate


class ImportPreviewRequest(BaseModel):
    csv_data: str
    column_mapping: dict[str, str]


class ImportPreviewRow(BaseModel):
    date: str
    amount_minor: int
    merchant: str | None = None
    note: str | None = None
    category: str | None = None
    is_duplicate: bool = False


class ImportDuplicate(BaseModel):
    row_index: int
    existing_transaction_id: UUID
    reason: str


class ImportPreviewResponse(BaseModel):
    rows: list[ImportPreviewRow]
    duplicates: list[ImportDuplicate]


class ImportCommitRequest(BaseModel):
    transactions: list[TransactionCreate]


class ImportCommitResponse(BaseModel):
    imported_count: int
    skipped_count: int
