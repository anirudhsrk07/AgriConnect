from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials

from app.core.supabase_client import create_anon_supabase_client, create_user_supabase_client
from app.dependencies.auth import AuthContext, bearer_scheme, require_active_farmer
from app.schemas.domain import ProductCreateIn, ProductUpdateIn
from app.services.mappers import PUBLIC_PRODUCT_WITH_FARMER, map_product_row

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("")
def list_products(
    category: str | None = Query(default=None),
    district: str | None = Query(default=None),
    availability: str | None = Query(default=None),
    farmerId: str | None = Query(default=None),
    organicOnly: bool = Query(default=False),
    includeUnapproved: bool = Query(default=False),
    minPrice: float | None = Query(default=None, ge=0),
    maxPrice: float | None = Query(default=None, ge=0),
    query: str | None = Query(default=None),
    sortBy: str = Query(default="featured"),
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    client = (
        create_user_supabase_client(credentials.credentials.strip())
        if credentials and credentials.credentials
        else create_anon_supabase_client()
    )

    q = client.table("products").select(PUBLIC_PRODUCT_WITH_FARMER)

    if not includeUnapproved:
        q = q.eq("moderation_status", "approved")
    if farmerId:
        q = q.eq("farmer_id", farmerId)
    if category and category != "All":
        q = q.eq("category", category)
    if district and district != "All":
        q = q.eq("district", district)
    if availability and availability != "All":
        q = q.eq("availability", availability)
    if organicOnly:
        q = q.eq("is_organic", True)
    if minPrice is not None:
        q = q.gte("price", minPrice)
    if maxPrice is not None:
        q = q.lte("price", maxPrice)

    if sortBy == "price_asc":
        q = q.order("price", desc=False)
    elif sortBy == "price_desc":
        q = q.order("price", desc=True)
    elif sortBy == "freshness":
        q = q.order("harvest_date", desc=True)
    elif sortBy == "stock_desc":
        q = q.order("available_qty", desc=True)
    else:
        q = q.order("featured", desc=True).order("created_at", desc=True)

    res = q.execute()
    rows = getattr(res, "data", None) or []
    if not includeUnapproved:
        rows = [
            r
            for r in rows
            if (r.get("farmers") or {}).get("verification_status") != "Suspended"
        ]
    items = [map_product_row(row) for row in rows]

    if query and query.strip():
        needle = query.strip().lower()
        items = [
            p
            for p in items
            if needle in p["name"].lower()
            or needle in p["variety"].lower()
            or needle in p["category"].lower()
            or needle in p["farmerName"].lower()
            or needle in p["farmName"].lower()
            or needle in p["district"].lower()
            or needle in p["taluk"].lower()
            or needle in p["pinCode"]
        ]

    return items


@router.get("/mine")
def list_my_products(ctx: AuthContext = Depends(require_active_farmer)):
    """Authorized owner/admin endpoint returning full product rows including exact coordinates."""
    res = ctx.client.rpc("get_authorized_product_details", {"p_product_id": None}).execute()
    rows = getattr(res, "data", None) or []
    result = []
    for row in rows:
        enriched = dict(row)
        if ctx.farmer and row.get("farmer_id") == ctx.farmer.get("id"):
            enriched["farmers"] = ctx.farmer
        result.append(map_product_row(enriched))
    return result


@router.get("/{product_id}")
def get_product(
    product_id: str,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    client = (
        create_user_supabase_client(credentials.credentials.strip())
        if credentials and credentials.credentials
        else create_anon_supabase_client()
    )
    res = (
        client.table("products")
        .select(PUBLIC_PRODUCT_WITH_FARMER)
        .eq("id", product_id)
        .maybe_single()
        .execute()
    )
    row = getattr(res, "data", None)
    if not row or (
        not (credentials and credentials.credentials)
        and (row.get("farmers") or {}).get("verification_status") == "Suspended"
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product listing not found.",
        )
    return map_product_row(row)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreateIn,
    ctx: AuthContext = Depends(require_active_farmer),
):
    if not ctx.farmer:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="A farmer profile is required to publish produce listings.",
        )

    avail = payload.availability
    if not avail:
        if payload.availableQty == 0:
            avail = "Out of Stock"
        elif payload.availableQty < 100:
            avail = "Low Stock"
        else:
            avail = "In Stock"

    row_payload = {
        "farmer_id": ctx.farmer["id"],
        "name": payload.name.strip(),
        "variety": payload.variety.strip() if payload.variety else None,
        "category": payload.category,
        "district": payload.district,
        "taluk": payload.taluk.strip() if payload.taluk else ctx.farmer.get("taluk"),
        "pin_code": payload.pinCode or ctx.farmer.get("pin_code"),
        "price": payload.price,
        "unit": payload.unit,
        "min_order_qty": payload.minOrderQty,
        "available_qty": payload.availableQty,
        "harvest_date": payload.harvestDate or date.today().isoformat(),
        "shelf_life": payload.shelfLife,
        "grade": payload.grade,
        "is_organic": payload.isOrganic,
        "availability": avail,
        "image_url": payload.image or "/images/vegetables.jpg",
        "apmc_crop_key": payload.apmcCropKey or payload.category,
        "description": payload.description.strip() if payload.description else None,
        "highlights": payload.highlights or ["Direct farm supply", "Freshly listed lot"],
    }

    res = ctx.client.table("products").insert(row_payload).select(PUBLIC_PRODUCT_WITH_FARMER).execute()
    created = (getattr(res, "data", None) or [None])[0]
    if not created:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Product could not be created.",
        )

    if isinstance(created, dict) and "farmers" in created:
        return map_product_row(created)

    detail_res = (
        ctx.client.table("products")
        .select(PUBLIC_PRODUCT_WITH_FARMER)
        .eq("id", created["id"])
        .single()
        .execute()
    )
    return map_product_row(detail_res.data)


@router.patch("/{product_id}")
def update_product(
    product_id: str,
    payload: ProductUpdateIn,
    ctx: AuthContext = Depends(require_active_farmer),
):
    existing_res = (
        ctx.client.table("products")
        .select("id, farmer_id")
        .eq("id", product_id)
        .maybe_single()
        .execute()
    )
    existing = getattr(existing_res, "data", None)
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    if ctx.role != "admin" and (not ctx.farmer or existing["farmer_id"] != ctx.farmer["id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own farm produce listings.",
        )

    patch = {}
    field_map = {
        "name": "name",
        "variety": "variety",
        "category": "category",
        "district": "district",
        "taluk": "taluk",
        "pinCode": "pin_code",
        "price": "price",
        "unit": "unit",
        "minOrderQty": "min_order_qty",
        "availableQty": "available_qty",
        "harvestDate": "harvest_date",
        "shelfLife": "shelf_life",
        "grade": "grade",
        "isOrganic": "is_organic",
        "availability": "availability",
        "image": "image_url",
        "apmcCropKey": "apmc_crop_key",
        "description": "description",
    }
    raw = payload.model_dump(exclude_unset=True)
    for src_key, db_key in field_map.items():
        if src_key in raw:
            val = raw[src_key]
            patch[db_key] = val.strip() if isinstance(val, str) else val

    if patch:
        ctx.client.table("products").update(patch, returning="minimal").eq("id", product_id).execute()

    detail_res = (
        ctx.client.table("products")
        .select(PUBLIC_PRODUCT_WITH_FARMER)
        .eq("id", product_id)
        .single()
        .execute()
    )
    return map_product_row(detail_res.data)


@router.delete("/{product_id}", status_code=status.HTTP_200_OK)
def delete_product(
    product_id: str,
    ctx: AuthContext = Depends(require_active_farmer),
):
    existing_res = (
        ctx.client.table("products")
        .select("id, farmer_id")
        .eq("id", product_id)
        .maybe_single()
        .execute()
    )
    existing = getattr(existing_res, "data", None)
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    if ctx.role != "admin" and (not ctx.farmer or existing["farmer_id"] != ctx.farmer["id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own farm produce listings.",
        )

    try:
        ctx.client.table("products").delete(returning="minimal").eq("id", product_id).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete product (it may be referenced by existing purchase requests): {exc}",
        ) from exc

    return {"deleted": True, "id": product_id}
