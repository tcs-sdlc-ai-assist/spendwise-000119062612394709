import hashlib
from datetime import date


def generate_dedupe_hash(
    txn_date: date,
    amount_minor: int,
    merchant: str | None,
    account_id: str,
) -> str:
    """Generate a SHA-256 dedupe hash for a transaction."""
    raw = f"{txn_date}:{amount_minor}:{merchant or ''}:{account_id}"
    return hashlib.sha256(raw.encode()).hexdigest()
