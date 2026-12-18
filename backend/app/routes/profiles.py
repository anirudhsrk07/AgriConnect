from fastapi import APIRouter, Depends, HTTPException, status

from app.core.supabase_client import create_anon_supabase_client
from app.dependencies.auth import AuthContext, get_current_auth, require_active_farmer
from app.schemas.domain import FarmerProfileUpdateIn, ProfileUpdateIn
from app.services.mappers import PUBLIC_FARMER_COLUMNS, map_farmer_row, map_profile_row

router = APIRouter(tags=["Profiles & Farmers"])


@router.get("/profiles/me")
def get_my_profile(ctx: AuthContext = Depends(get_current_auth)):
    return map_profile_row(ctx.profile, ctx.farmer)


@router.patch("/profiles/me")
def update_my_profile(
    payload: ProfileUpdateIn,
    ctx: AuthContext = Depends(get_current_auth),
):
    # Role and status are NEVER accepted from client payload
    patch = {}
    if payload.name is not None:
        patch["full_name"] = payload.name.strip()
    if payload.phone is not None:
        patch["phone"] = payload.phone.strip()
    if payload.buyerSegment is not None and ctx.role == "customer":
        patch["buyer_segment"] = payload.buyerSegment
    if payload.organization is not None:
        patch["organization"] = payload.organization.strip()
    if payload.district is not None:
        patch["district"] = payload.district
    if payload.taluk is not None:
        patch["taluk"] = payload.taluk.strip()
    if payload.pinCode is not None:
        patch["pin_code"] = payload.pinCode
    if payload.address is not None:
        patch["address"] = payload.address.strip()

    if not patch:
        return map_profile_row(ctx.profile, ctx.farmer)

    res = ctx.client.table("profiles").update(patch).eq("id", ctx.user_id).execute()
    rows = getattr(res, "data", None) or []
    updated_profile = rows[0] if rows else {**ctx.profile, **patch}
    return map_profile_row(updated_profile, ctx.farmer)


@router.get("/farmers")
def list_farmers():
    client = create_anon_supabase_client()
    res = (
        client.table("farmers")
        .select(PUBLIC_FARMER_COLUMNS)
        .neq("verification_status", "Suspended")
        .order("created_at", desc=True)
        .execute()
    )
    return [map_farmer_row(row) for row in (getattr(res, "data", None) or [])]


@router.get("/farmers/me")
def get_my_farmer_profile(ctx: AuthContext = Depends(require_active_farmer)):
    if not ctx.farmer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer profile record not found for this account.",
        )
    return map_farmer_row(ctx.farmer)


@router.patch("/farmers/me")
def update_my_farmer_profile(
    payload: FarmerProfileUpdateIn,
    ctx: AuthContext = Depends(require_active_farmer),
):
    if not ctx.farmer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer profile record not found for this account.",
        )

    farmer_patch = {}
    profile_patch = {}

    if payload.name is not None:
        farmer_patch["owner_name"] = payload.name.strip()
        profile_patch["full_name"] = payload.name.strip()
    if payload.farmName is not None:
        farmer_patch["farm_name"] = payload.farmName.strip()
        profile_patch["organization"] = payload.farmName.strip()
    if payload.phone is not None:
        farmer_patch["phone"] = payload.phone.strip()
        profile_patch["phone"] = payload.phone.strip()
    if payload.village is not None:
        farmer_patch["village"] = payload.village.strip()
    if payload.taluk is not None:
        farmer_patch["taluk"] = payload.taluk.strip()
        profile_patch["taluk"] = payload.taluk.strip()
    if payload.district is not None:
        farmer_patch["district"] = payload.district
        profile_patch["district"] = payload.district
    if payload.pinCode is not None:
        farmer_patch["pin_code"] = payload.pinCode
        profile_patch["pin_code"] = payload.pinCode
    if payload.acreage is not None:
        farmer_patch["acreage"] = payload.acreage.strip()
    if payload.farmingMethod is not None:
        farmer_patch["farming_method"] = payload.farmingMethod.strip()
    if payload.bio is not None:
        farmer_patch["bio"] = payload.bio.strip()
    if payload.primaryCrops is not None:
        farmer_patch["primary_crops"] = payload.primaryCrops

    if profile_patch:
        ctx.client.table("profiles").update(profile_patch).eq("id", ctx.user_id).execute()

    if farmer_patch:
        ctx.client.table("farmers").update(farmer_patch, returning="minimal").eq("id", ctx.farmer["id"]).execute()
        res = ctx.client.rpc("get_my_farmer_profile", {}).execute()
        data = getattr(res, "data", None)
        updated = data[0] if isinstance(data, list) and data else (data if isinstance(data, dict) else {**ctx.farmer, **farmer_patch})
        return map_farmer_row(updated)

    return map_farmer_row(ctx.farmer)
