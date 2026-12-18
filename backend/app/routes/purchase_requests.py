from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies.auth import AuthContext, get_current_auth
from app.schemas.domain import PurchaseRequestCreateIn, PurchaseRequestStatusUpdateIn
from app.services.mappers import map_purchase_request_row

router = APIRouter(prefix="/purchase-requests", tags=["Purchase Requests"])

SELECT_WITH_JOINS = "*, products(name, image_url), farmers(owner_name, district, taluk, village)"


@router.get("")
def list_purchase_requests(
    buyerId: str | None = Query(default=None),
    farmerId: str | None = Query(default=None),
    statusFilter: str | None = Query(default=None, alias="status"),
    ctx: AuthContext = Depends(get_current_auth),
):
    # RLS automatically filters to buyer_id = auth.uid(), farmer_id = current_farmer_id(), or admin
    q = ctx.client.table("purchase_requests").select(SELECT_WITH_JOINS).order("created_at", desc=True)

    if buyerId:
        q = q.eq("buyer_id", buyerId)
    if farmerId:
        q = q.eq("farmer_id", farmerId)
    if statusFilter and statusFilter != "All":
        q = q.eq("status", statusFilter)

    res = q.execute()
    return [map_purchase_request_row(row) for row in (getattr(res, "data", None) or [])]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_purchase_request(
    payload: PurchaseRequestCreateIn,
    ctx: AuthContext = Depends(get_current_auth),
):
    # Look up product first for immediate clear 404/400 validation;
    # PostgreSQL validate_purchase_request_insert() trigger enforces authoritative price & stock.
    prod_res = (
        ctx.client.table("products")
        .select("id, farmer_id, price, unit, min_order_qty, available_qty, moderation_status, farmers(verification_status)")
        .eq("id", payload.productId)
        .maybe_single()
        .execute()
    )
    product = getattr(prod_res, "data", None)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected product not found.")

    if product.get("moderation_status") != "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot submit a purchase request for an unapproved product.",
        )

    seller_farmer = product.get("farmers") or {}
    if seller_farmer.get("verification_status") == "Suspended":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot submit a purchase request because this seller account is currently suspended.",
        )

    if ctx.farmer and product["farmer_id"] == ctx.farmer["id"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Farmers cannot submit purchase requests for their own products.",
        )

    if payload.quantity < float(product["min_order_qty"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Quantity must be at least {product['min_order_qty']} {product['unit']}.",
        )

    if payload.quantity > float(product["available_qty"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested quantity exceeds available inventory ({product['available_qty']} {product['unit']}).",
        )

    insert_data = {
        "product_id": product["id"],
        "buyer_id": ctx.user_id,
        "farmer_id": product["farmer_id"],
        "buyer_name": payload.buyerName.strip(),
        "buyer_segment": payload.buyerSegment,
        "buyer_phone": payload.buyerPhone.strip(),
        "buyer_location": payload.buyerLocation.strip(),
        "unit": product["unit"],
        "unit_price": float(product["price"]),
        "quantity": payload.quantity,
        "delivery_mode": payload.deliveryMode,
        "notes": payload.notes.strip() if payload.notes else None,
    }

    try:
        res = ctx.client.table("purchase_requests").insert(insert_data).execute()
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    created = (getattr(res, "data", None) or [None])[0]
    if not created:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not create purchase request.",
        )

    detail_res = (
        ctx.client.table("purchase_requests")
        .select(SELECT_WITH_JOINS)
        .eq("id", created["id"])
        .single()
        .execute()
    )
    return map_purchase_request_row(detail_res.data)


@router.patch("/{request_id}")
def update_purchase_request_status(
    request_id: str,
    payload: PurchaseRequestStatusUpdateIn,
    ctx: AuthContext = Depends(get_current_auth),
):
    existing_res = (
        ctx.client.table("purchase_requests")
        .select("*")
        .eq("id", request_id)
        .maybe_single()
        .execute()
    )
    existing = getattr(existing_res, "data", None)
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Purchase request not found or not accessible.",
        )

    is_buyer = existing["buyer_id"] == ctx.user_id
    is_target_farmer = bool(ctx.farmer and existing["farmer_id"] == ctx.farmer["id"])
    is_admin = ctx.role == "admin"

    if not (is_buyer or is_target_farmer or is_admin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to update this purchase request.",
        )

    # Atomic acceptance & inventory deduction via existing PostgreSQL RPC
    if payload.status == "Accepted":
        if not (is_target_farmer or is_admin):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the owning farmer or an admin can accept a purchase request.",
            )
        try:
            ctx.client.rpc(
                "accept_purchase_request",
                {"p_request_id": request_id, "p_status_note": payload.statusNote},
            ).execute()
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unable to accept purchase request: {exc}",
            ) from exc
    else:
        if payload.status == "Cancelled" and not (is_buyer or is_admin):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the buyer or admin can cancel a pending request.",
            )
        if payload.status in ("Rejected", "Dispatched", "Completed") and not (is_target_farmer or is_admin):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the owning farmer or admin can reject, dispatch, or complete a request.",
            )

        patch: dict[str, str] = {"status": payload.status}
        if payload.statusNote is not None:
            patch["status_note"] = payload.statusNote

        try:
            ctx.client.table("purchase_requests").update(patch).eq("id", request_id).execute()
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    detail_res = (
        ctx.client.table("purchase_requests")
        .select(SELECT_WITH_JOINS)
        .eq("id", request_id)
        .single()
        .execute()
    )
    return map_purchase_request_row(detail_res.data)
