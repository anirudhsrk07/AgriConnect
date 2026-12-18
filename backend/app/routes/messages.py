from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies.auth import AuthContext, get_current_auth
from app.schemas.domain import MessageCreateIn
from app.services.mappers import map_message_row

router = APIRouter(prefix="/messages", tags=["Messages"])

MESSAGE_SELECT = (
    "*, "
    "farmers(owner_name, farm_name), "
    "products(name), "
    "sender:profiles!messages_sender_id_fkey(full_name), "
    "recipient:profiles!messages_recipient_id_fkey(full_name)"
)


@router.get("")
def list_messages(ctx: AuthContext = Depends(get_current_auth)):
    res = (
        ctx.client.table("messages")
        .select(MESSAGE_SELECT)
        .order("created_at", desc=False)
        .execute()
    )
    return [map_message_row(row) for row in (getattr(res, "data", None) or [])]


@router.post("", status_code=status.HTTP_201_CREATED)
def send_message(
    payload: MessageCreateIn,
    ctx: AuthContext = Depends(get_current_auth),
):
    recipient_id = payload.recipientId
    farmer_id = payload.farmerId

    # Resolve recipient user_id when a buyer messages a farmer by farmerId
    if not recipient_id and farmer_id:
        farmer_res = (
            ctx.client.table("farmers")
            .select("id, user_id")
            .eq("id", farmer_id)
            .maybe_single()
            .execute()
        )
        farmer_row = getattr(farmer_res, "data", None)
        if not farmer_row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target farmer not found.")
        recipient_id = farmer_row["user_id"]

    if not recipient_id and payload.buyerId:
        recipient_id = payload.buyerId

    if not recipient_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either recipientId, farmerId, or buyerId is required.",
        )

    if recipient_id == ctx.user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot send a direct message to yourself.",
        )

    if not farmer_id and ctx.farmer:
        farmer_id = ctx.farmer["id"]

    pair = sorted([ctx.user_id, recipient_id])
    thread_id = f"{farmer_id or pair[0]}__{pair[1]}"

    insert_data = {
        "thread_id": thread_id,
        "sender_id": ctx.user_id,
        "recipient_id": recipient_id,
        "farmer_id": farmer_id,
        "product_id": payload.productId or None,
        "sender_role": ctx.role,
        "body": payload.text,
    }

    res = ctx.client.table("messages").insert(insert_data).execute()
    created = (getattr(res, "data", None) or [None])[0]
    if not created:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to send message.")

    detail_res = (
        ctx.client.table("messages")
        .select(MESSAGE_SELECT)
        .eq("id", created["id"])
        .single()
        .execute()
    )
    return map_message_row(detail_res.data)


@router.patch("/{message_id}/read")
def mark_message_read(
    message_id: str,
    ctx: AuthContext = Depends(get_current_auth),
):
    res = (
        ctx.client.table("messages")
        .update({"is_read": True})
        .eq("id", message_id)
        .execute()
    )
    rows = getattr(res, "data", None) or []
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    return {"id": message_id, "isRead": True}
