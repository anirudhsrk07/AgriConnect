from fastapi import APIRouter, Depends, status

from app.dependencies.auth import AuthContext, get_current_auth
from app.schemas.domain import SavedProductCreateIn

router = APIRouter(prefix="/saved-products", tags=["Saved Products"])


@router.get("")
def list_saved_products(ctx: AuthContext = Depends(get_current_auth)):
    res = (
        ctx.client.table("saved_products")
        .select("product_id")
        .eq("user_id", ctx.user_id)
        .execute()
    )
    return [row["product_id"] for row in (getattr(res, "data", None) or [])]


@router.post("", status_code=status.HTTP_201_CREATED)
def save_product(
    payload: SavedProductCreateIn,
    ctx: AuthContext = Depends(get_current_auth),
):
    ctx.client.table("saved_products").upsert(
        {"user_id": ctx.user_id, "product_id": payload.productId},
        on_conflict="user_id,product_id",
    ).execute()
    return {"saved": True, "productId": payload.productId}


@router.delete("/{product_id}")
def unsave_product(
    product_id: str,
    ctx: AuthContext = Depends(get_current_auth),
):
    (
        ctx.client.table("saved_products")
        .delete(returning="minimal")
        .eq("user_id", ctx.user_id)
        .eq("product_id", product_id)
        .execute()
    )
    return {"saved": False, "productId": product_id}
