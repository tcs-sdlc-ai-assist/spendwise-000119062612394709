from typing import Literal

from pydantic import BaseModel, field_validator


class ExportRequest(BaseModel):
    month: str
    format: Literal["csv", "pdf"]

    @field_validator("month")
    @classmethod
    def validate_month_format(cls, v: str) -> str:
        import re

        if not re.match(r"^\d{4}-(?:0[1-9]|1[0-2])$", v):
            raise ValueError("month must be in YYYY-MM format")
        return v


class ExportResponse(BaseModel):
    content: str
    filename: str
