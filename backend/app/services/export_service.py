import csv
import io
import uuid

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.dashboard_service import DashboardService


class ExportService:

    @staticmethod
    async def export_report(
        db: AsyncSession,
        user_id: uuid.UUID,
        month: str,
        format: str,
    ) -> dict:
        summary = await DashboardService.get_summary(db, user_id, month)

        if format == "csv":
            content = ExportService._format_csv(summary, month)
            filename = f"spendwise_{month}_report.csv"
        else:
            content = ExportService._format_text(summary, month)
            filename = f"spendwise_{month}_report.txt"

        return {"content": content, "filename": filename}

    @staticmethod
    def _format_csv(summary: dict, month: str) -> str:
        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow(["SpendWise Report", month])
        writer.writerow([])

        writer.writerow(["Spend by Category"])
        writer.writerow(["Category", "Total (minor units)"])
        for item in summary.get("spend_by_category", []):
            writer.writerow([item["category_name"], item["total_minor"]])

        writer.writerow([])
        writer.writerow(["Month-over-Month"])
        writer.writerow(["Month", "Total (minor units)"])
        for item in summary.get("month_over_month", []):
            writer.writerow([item["month"], item["total_minor"]])

        return output.getvalue()

    @staticmethod
    def _format_text(summary: dict, month: str) -> str:
        lines: list[str] = []
        lines.append(f"SpendWise Report - {month}")
        lines.append("=" * 40)
        lines.append("")

        lines.append("Spend by Category:")
        lines.append("-" * 30)
        for item in summary.get("spend_by_category", []):
            amount = item["total_minor"] / 100
            lines.append(f"  {item['category_name']}: ${amount:,.2f}")
        lines.append("")

        lines.append("Month-over-Month:")
        lines.append("-" * 30)
        for item in summary.get("month_over_month", []):
            amount = item["total_minor"] / 100
            lines.append(f"  {item['month']}: ${amount:,.2f}")

        return "\n".join(lines)
