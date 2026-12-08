from typing import Optional
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.schemas.reports import ReportsSummaryResponse
from app.db.database import get_db
from app.db.models import StareRezervare, User
from app.dependencies.auth import require_permission
from app.services.report_services import report_service
from app.utils.roles import PermissionCode

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/summary", response_model=ReportsSummaryResponse)
async def get_reports_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(PermissionCode.BOOKINGS_READ)),
) -> ReportsSummaryResponse:
    return await report_service.get_summary(db, current_user)


@router.get("/reservations.csv")
async def export_reservations_csv(
    stare: Optional[StareRezervare] = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission(PermissionCode.BOOKINGS_READ)),
) -> Response:
    csv_content = await report_service.export_reservations_csv(db, current_user, stare=stare)
    return Response(
        content=csv_content.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="raport_rezervari.csv"',
            "Cache-Control": "no-store",
        },
    )
