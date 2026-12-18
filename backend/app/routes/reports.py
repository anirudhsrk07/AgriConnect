from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies.auth import AuthContext, get_current_auth
from app.schemas.domain import ReportCreateIn
from app.services.mappers import map_report_row

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("")
def list_my_reports(ctx: AuthContext = Depends(get_current_auth)):
    res = ctx.client.table("reports").select("*").order("created_at", desc=True).execute()
    return [map_report_row(row) for row in (getattr(res, "data", None) or [])]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_report(
    payload: ReportCreateIn,
    ctx: AuthContext = Depends(get_current_auth),
):
    insert_data = {
        "reporter_id": ctx.user_id,
        "reporter_name": ctx.profile.get("full_name") or ctx.email,
        "report_type": payload.reportType,
        "target_type": payload.targetType,
        "target_id": payload.targetId,
        "target_title": payload.targetTitle,
        "reason": payload.reason,
        "severity": payload.severity,
    }
    res = ctx.client.table("reports").insert(insert_data).execute()
    created = (getattr(res, "data", None) or [None])[0]
    if not created:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unable to submit report.")
    return map_report_row(created)
