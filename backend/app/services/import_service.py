import csv
import hashlib
import io
import uuid
from datetime import date

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.transaction_repo import TransactionRepository
from app.schemas.transaction import TransactionCreate
from app.services.rule_service import RuleService
from app.utils.dedupe import generate_dedupe_hash


class ImportService:

    @staticmethod
    def _compute_repo_hash(
        user_id: uuid.UUID,
        account_id: uuid.UUID,
        txn_date: date,
        amount_minor: int,
        merchant: str | None,
    ) -> str:
        """Compute the dedupe hash using the same format as TransactionRepository.create."""
        raw = f"{user_id}:{account_id}:{txn_date}:{amount_minor}:{merchant or ''}"
        return hashlib.sha256(raw.encode()).hexdigest()

    @staticmethod
    async def preview_import(
        db: AsyncSession,
        user_id: uuid.UUID,
        csv_data: str,
        column_mapping: dict,
    ) -> dict:
        try:
            reader = csv.DictReader(io.StringIO(csv_data))
            rows_out: list[dict] = []
            duplicates_count = 0

            for row in reader:
                try:
                    txn_date_str = row.get(column_mapping.get("date", ""), "")
                    amount_str = row.get(column_mapping.get("amount_minor", ""), "0")
                    merchant_val = row.get(column_mapping.get("merchant", ""), None) or None
                    account_id_str = row.get(column_mapping.get("account_id", ""), "")
                    currency_val = row.get(column_mapping.get("currency", ""), "USD")
                    note_val = row.get(column_mapping.get("note", ""), None) or None

                    txn_date = date.fromisoformat(txn_date_str.strip())
                    amount_minor = int(amount_str.strip())
                    account_id = uuid.UUID(account_id_str.strip())

                    dedupe_hash = generate_dedupe_hash(
                        txn_date, amount_minor, merchant_val, str(account_id)
                    )

                    repo_hash = ImportService._compute_repo_hash(
                        user_id, account_id, txn_date, amount_minor, merchant_val
                    )
                    existing = await TransactionRepository.get_by_hash(
                        db, user_id, repo_hash
                    )
                    is_duplicate = existing is not None

                    if is_duplicate:
                        duplicates_count += 1

                    rows_out.append(
                        {
                            "date": str(txn_date),
                            "amount_minor": amount_minor,
                            "merchant": merchant_val,
                            "account_id": str(account_id),
                            "currency": currency_val.strip() if currency_val else "USD",
                            "note": note_val,
                            "hash": dedupe_hash,
                            "is_duplicate": is_duplicate,
                        }
                    )
                except (ValueError, KeyError):
                    continue

            return {
                "rows": rows_out,
                "duplicates_count": duplicates_count,
                "total_rows": len(rows_out),
            }
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to parse CSV data: {exc}",
            )

    @staticmethod
    async def commit_import(
        db: AsyncSession,
        user_id: uuid.UUID,
        transactions: list[dict],
    ) -> dict:
        imported_count = 0
        skipped_count = 0

        for txn_data in transactions:
            try:
                txn_date = date.fromisoformat(str(txn_data["date"]))
                amount_minor = int(txn_data["amount_minor"])
                merchant = txn_data.get("merchant") or None
                account_id = uuid.UUID(str(txn_data["account_id"]))
                currency = str(txn_data.get("currency", "USD"))
                note = txn_data.get("note") or None
                category_id_raw = txn_data.get("category_id")
                category_id: uuid.UUID | None = (
                    uuid.UUID(str(category_id_raw)) if category_id_raw else None
                )

                repo_hash = ImportService._compute_repo_hash(
                    user_id, account_id, txn_date, amount_minor, merchant
                )
                existing = await TransactionRepository.get_by_hash(
                    db, user_id, repo_hash
                )
                if existing is not None:
                    skipped_count += 1
                    continue

                if category_id is None:
                    auto_category = await RuleService.apply_rules(
                        db, user_id, merchant, note
                    )
                    if auto_category is not None:
                        category_id = auto_category

                create_data = TransactionCreate(
                    account_id=account_id,
                    date=txn_date,
                    amount_minor=amount_minor,
                    currency=currency,
                    category_id=category_id,
                    merchant=merchant,
                    note=note,
                )

                await TransactionRepository.create(db, create_data, user_id)
                imported_count += 1
            except Exception:
                skipped_count += 1
                continue

        return {
            "imported_count": imported_count,
            "skipped_count": skipped_count,
        }
