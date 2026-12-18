from collections import Counter, defaultdict
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies.auth import AuthContext, require_admin
from app.schemas.domain import (
    AdminFarmerVerifyIn,
    AdminProductModerateIn,
    AdminReportUpdateIn,
    AdminUserStatusIn,
)
from app.services.mappers import (
    PUBLIC_PRODUCT_WITH_FARMER,
    map_farmer_row,
    map_profile_row,
    map_product_row,
    map_purchase_request_row,
    map_report_row,
)

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/analytics")
def get_platform_analytics(ctx: AuthContext = Depends(require_admin)):
    users = getattr(ctx.client.table("profiles").select("id").execute(), "data", None) or []
    farmers = getattr(ctx.client.table("farmers").select("id, verified").execute(), "data", None) or []
    products = getattr(ctx.client.table("products").select("id, category, moderation_status").execute(), "data", None) or []
    orders = getattr(ctx.client.table("purchase_requests").select("id, total_amount, created_at, status").execute(), "data", None) or []
    reports = getattr(ctx.client.table("reports").select("id, status").execute(), "data", None) or []

    total_gmv = sum(float(o.get("total_amount") or 0) for o in orders if o.get("status") not in ("Cancelled", "Rejected"))
    cat_counts = Counter(p.get("category", "Other") for p in products)

    monthly_map: dict[str, dict] = defaultdict(lambda: {"gmv": 0.0, "requests": 0})
    for o in orders:
        month_key = str(o.get("created_at") or "")[:7] or "Current"
        monthly_map[month_key]["gmv"] += float(o.get("total_amount") or 0)
        monthly_map[month_key]["requests"] += 1

    monthly_series = [
        {
            "month": month,
            "gmv": round(vals["gmv"], 2),
            "activeFarmers": len(farmers),
            "requests": vals["requests"],
        }
        for month, vals in sorted(monthly_map.items())
    ]

    return {
        "summary": {
            "totalUsers": len(users),
            "verifiedFarmers": sum(1 for f in farmers if f.get("verified")),
            "totalFarmers": len(farmers),
            "activeListings": sum(1 for p in products if p.get("moderation_status") == "approved"),
            "pendingModeration": sum(1 for p in products if p.get("moderation_status") != "approved"),
            "totalOrders": len(orders),
            "totalOrderValue": round(total_gmv, 2),
            "openReports": sum(1 for r in reports if r.get("status") != "Resolved"),
        },
        "monthlySeries": monthly_series,
        "categoryBreakdown": [
            {"category": cat, "count": cnt} for cat, cnt in sorted(cat_counts.items())
        ],
    }


@router.get("/users")
def admin_list_users(ctx: AuthContext = Depends(require_admin)):
    profiles = getattr(
        ctx.client.table("profiles").select("*").order("created_at", desc=True).execute(),
        "data",
        None,
    ) or []
    farmers = getattr(ctx.client.table("farmers").select("id, user_id, farm_name, district, taluk, pin_code").execute(), "data", None) or []
    farmer_by_uid = {f["user_id"]: f for f in farmers}
    return [map_profile_row(p, farmer_by_uid.get(p["id"])) for p in profiles]


@router.patch("/users/{user_id}/status")
def admin_update_user_status(
    user_id: str,
    payload: AdminUserStatusIn,
    ctx: AuthContext = Depends(require_admin),
):
    if user_id == ctx.user_id and payload.status == "Suspended":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot suspend their own active account.",
        )

    res = (
        ctx.client.table("profiles")
        .update({"status": payload.status})
        .eq("id", user_id)
        .execute()
    )
    rows = getattr(res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return map_profile_row(rows[0])


@router.get("/farmers")
def admin_list_farmers(ctx: AuthContext = Depends(require_admin)):
    res = ctx.client.rpc("get_authorized_farmer_details", {"p_farmer_id": None}).execute()
    return [map_farmer_row(row) for row in (getattr(res, "data", None) or [])]


@router.patch("/farmers/{farmer_id}/verify")
def admin_verify_farmer(
    farmer_id: str,
    payload: AdminFarmerVerifyIn,
    ctx: AuthContext = Depends(require_admin),
):
    ctx.client.table("farmers").update(
        {
            "verification_status": payload.verificationStatus,
            "verified": payload.verificationStatus == "Verified",
        },
        returning="minimal",
    ).eq("id", farmer_id).execute()

    detail_res = ctx.client.rpc("get_authorized_farmer_details", {"p_farmer_id": farmer_id}).execute()
    rows = getattr(detail_res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Farmer not found.")
    return map_farmer_row(rows[0])


@router.patch("/products/{product_id}/moderate")
def admin_moderate_product(
    product_id: str,
    payload: AdminProductModerateIn,
    ctx: AuthContext = Depends(require_admin),
):
    ctx.client.table("products").update(
        {"moderation_status": payload.moderationStatus},
        returning="minimal",
    ).eq("id", product_id).execute()

    detail = (
        ctx.client.table("products")
        .select(PUBLIC_PRODUCT_WITH_FARMER)
        .eq("id", product_id)
        .maybe_single()
        .execute()
    )
    row = getattr(detail, "data", None)
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return map_product_row(row)


@router.get("/orders")
def admin_list_orders(
    statusFilter: str | None = Query(default=None, alias="status"),
    ctx: AuthContext = Depends(require_admin),
):
    q = (
        ctx.client.table("purchase_requests")
        .select("*, products(name, image_url), farmers(owner_name, district, taluk, village)")
        .order("created_at", desc=True)
    )
    if statusFilter and statusFilter != "All":
        q = q.eq("status", statusFilter)
    res = q.execute()
    return [map_purchase_request_row(row) for row in (getattr(res, "data", None) or [])]


@router.get("/reports")
def admin_list_reports(ctx: AuthContext = Depends(require_admin)):
    res = ctx.client.table("reports").select("*").order("created_at", desc=True).execute()
    return [map_report_row(row) for row in (getattr(res, "data", None) or [])]


@router.patch("/reports/{report_id}")
def admin_update_report(
    report_id: str,
    payload: AdminReportUpdateIn,
    ctx: AuthContext = Depends(require_admin),
):
    patch = {"status": payload.status}
    if payload.resolutionNotes is not None:
        patch["resolution_notes"] = payload.resolutionNotes
    res = ctx.client.table("reports").update(patch).eq("id", report_id).execute()
    rows = getattr(res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    return map_report_row(rows[0])
