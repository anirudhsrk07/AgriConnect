from typing import Any

from app.services.geo import KARNATAKA_PIN_COORDINATES

PUBLIC_FARMER_COLUMNS = (
    "id, owner_name, farm_name, village, taluk, district, pin_code, "
    "acreage, farming_method, certifications, verified, verification_status, "
    "rating, fulfilled_orders, bio, primary_crops, created_at, updated_at"
)

PUBLIC_PRODUCT_COLUMNS = (
    "id, farmer_id, name, variety, category, district, taluk, pin_code, "
    "price, unit, min_order_qty, available_qty, harvest_date, shelf_life, "
    "grade, is_organic, availability, moderation_status, image_url, "
    "apmc_crop_key, featured, description, highlights, created_at, updated_at"
)

PUBLIC_PRODUCT_WITH_FARMER = f"{PUBLIC_PRODUCT_COLUMNS}, farmers({PUBLIC_FARMER_COLUMNS})"


def resolve_approx_coordinates(pin_code: str | None, district: str | None) -> dict[str, float]:
    pin = (pin_code or "").strip()
    if pin in KARNATAKA_PIN_COORDINATES:
        entry = KARNATAKA_PIN_COORDINATES[pin]
        return {"lat": float(entry["lat"]), "lng": float(entry["lng"])}

    dist = (district or "").strip().lower()
    if dist:
        for entry in KARNATAKA_PIN_COORDINATES.values():
            if entry["district"].lower() == dist:
                return {"lat": float(entry["lat"]), "lng": float(entry["lng"])}

    return {"lat": 12.9716, "lng": 77.5946}


def map_profile_row(profile: dict[str, Any], farmer: dict[str, Any] | None = None) -> dict[str, Any]:
    return {
        "id": profile["id"],
        "name": profile.get("full_name", ""),
        "email": profile.get("email", ""),
        "phone": profile.get("phone") or "",
        "role": profile.get("role", "customer"),
        "farmerId": farmer["id"] if farmer else None,
        "buyerSegment": profile.get("buyer_segment") or "Consumer",
        "organization": profile.get("organization") or (farmer.get("farm_name") if farmer else "") or "",
        "district": profile.get("district") or (farmer.get("district") if farmer else "") or "",
        "taluk": profile.get("taluk") or (farmer.get("taluk") if farmer else "") or "",
        "pinCode": profile.get("pin_code") or (farmer.get("pin_code") if farmer else "") or "",
        "address": profile.get("address") or "",
        "status": profile.get("status", "Active"),
        "joinedAt": str(profile.get("created_at") or "")[:10],
    }


def map_farmer_row(
    row: dict[str, Any],
    products: list[dict[str, Any]] | None = None,
    distance_km: float | None = None,
) -> dict[str, Any]:
    lat = row.get("latitude")
    lng = row.get("longitude")
    coords = (
        {"lat": float(lat), "lng": float(lng)}
        if lat is not None and lng is not None
        else resolve_approx_coordinates(row.get("pin_code"), row.get("district"))
    )
    return {
        "id": row["id"],
        "userId": row.get("user_id"),
        "name": row.get("owner_name", ""),
        "farmName": row.get("farm_name", ""),
        "phone": row.get("phone") or "",
        "village": row.get("village") or row.get("taluk") or "",
        "taluk": row.get("taluk") or "",
        "district": row.get("district", ""),
        "pinCode": row.get("pin_code", ""),
        "coordinates": coords,
        "acreage": row.get("acreage") or "",
        "farmingMethod": row.get("farming_method") or "",
        "certifications": row.get("certifications") or [],
        "verified": bool(row.get("verified", False)),
        "verificationStatus": row.get("verification_status", "Pending"),
        "rating": float(row.get("rating") if row.get("rating") is not None else 5.0),
        "fulfilledOrders": int(row.get("fulfilled_orders") or 0),
        "joinedAt": str(row.get("created_at") or "")[:10],
        "bio": row.get("bio") or "",
        "primaryCrops": row.get("primary_crops") or [],
        "products": products if products is not None else [],
        "distanceKm": distance_km,
    }


def map_product_row(row: dict[str, Any]) -> dict[str, Any]:
    farmer = row.get("farmers") or row.get("farmer") or None
    lat = row.get("latitude") if row.get("latitude") is not None else (farmer.get("latitude") if farmer else None)
    lng = row.get("longitude") if row.get("longitude") is not None else (farmer.get("longitude") if farmer else None)
    pin = row.get("pin_code") or (farmer.get("pin_code") if farmer else "") or ""
    district = row.get("district", "")
    coords = (
        {"lat": float(lat), "lng": float(lng)}
        if lat is not None and lng is not None
        else resolve_approx_coordinates(pin, district)
    )

    return {
        "id": row["id"],
        "name": row["name"],
        "variety": row.get("variety") or "",
        "category": row["category"],
        "farmerId": row["farmer_id"],
        "farmerUserId": farmer.get("user_id") if farmer else None,
        "farmerName": farmer.get("owner_name", "Karnataka Farmer") if farmer else "Karnataka Farmer",
        "farmName": farmer.get("farm_name", "Local Farm") if farmer else "Local Farm",
        "district": district,
        "taluk": row.get("taluk") or "",
        "pinCode": pin,
        "coordinates": coords,
        "price": float(row["price"]),
        "unit": row.get("unit", "kg"),
        "minOrderQty": float(row.get("min_order_qty") or 1),
        "availableQty": float(row.get("available_qty") or 0),
        "harvestDate": str(row.get("harvest_date") or ""),
        "shelfLife": row.get("shelf_life") or "",
        "grade": row.get("grade") or "",
        "isOrganic": bool(row.get("is_organic", False)),
        "availability": row.get("availability", "In Stock"),
        "moderationStatus": row.get("moderation_status", "approved"),
        "image": row.get("image_url") or "/images/vegetables.jpg",
        "apmcCropKey": row.get("apmc_crop_key") or row["category"],
        "featured": bool(row.get("featured", False)),
        "description": row.get("description") or "",
        "highlights": row.get("highlights") or [],
        "farmer": map_farmer_row(farmer) if farmer else None,
    }


def map_purchase_request_row(row: dict[str, Any]) -> dict[str, Any]:
    product = row.get("products") or None
    farmer = row.get("farmers") or None
    unit_price = float(row.get("unit_price") or 0)
    quantity = float(row.get("quantity") or 0)
    total_amount = float(row["total_amount"]) if row.get("total_amount") is not None else round(unit_price * quantity, 2)

    return {
        "id": row["id"],
        "requestCode": row.get("request_code") or row["id"],
        "productId": row["product_id"],
        "productName": product.get("name", "Produce Lot") if product else "Produce Lot",
        "productImage": (product.get("image_url") if product else None) or "/images/vegetables.jpg",
        "unit": row.get("unit", "kg"),
        "unitPrice": unit_price,
        "quantity": quantity,
        "totalAmount": total_amount,
        "buyerId": row["buyer_id"],
        "buyerName": row.get("buyer_name", ""),
        "buyerSegment": row.get("buyer_segment", "Consumer"),
        "buyerPhone": row.get("buyer_phone", ""),
        "buyerLocation": row.get("buyer_location", ""),
        "farmerId": row["farmer_id"],
        "farmerName": farmer.get("owner_name", "Farmer") if farmer else "Farmer",
        "farmLocation": (
            f"{farmer.get('taluk') or farmer.get('village') or ''}, {farmer.get('district', '')}".strip(", ")
            if farmer
            else ""
        ),
        "deliveryMode": row.get("delivery_mode", "Direct Farm Van Delivery"),
        "notes": row.get("notes") or "",
        "statusNote": row.get("status_note") or "",
        "status": row.get("status", "Pending"),
        "inventoryDeducted": bool(row.get("inventory_deducted", False)),
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }


def map_market_price_row(row: dict[str, Any]) -> dict[str, Any]:
    market = row.get("markets") or {}
    lat = market.get("latitude")
    lng = market.get("longitude")
    return {
        "id": row["id"],
        "marketId": row.get("market_id"),
        "commodity": row["commodity"],
        "variety": row.get("variety") or "Standard",
        "category": row["category"],
        "marketName": market.get("market_name", "Karnataka APMC"),
        "district": market.get("district", ""),
        "pinCode": market.get("pin_code", ""),
        "coordinates": {
            "lat": float(lat) if lat is not None else 12.9716,
            "lng": float(lng) if lng is not None else 77.5946,
        },
        "minPrice": float(row["min_price"]),
        "maxPrice": float(row["max_price"]),
        "modalPrice": float(row["modal_price"]),
        "unit": row.get("unit", "Quintal"),
        "arrivalsTonnes": float(row.get("arrivals_tonnes") or 0),
        "trendPct": float(row.get("trend_pct") or 0),
        "lastUpdated": row.get("last_updated_label") or str(row.get("updated_at") or "")[:16],
        "source": row.get("source") or "Demonstration Dataset (Not Live Government Feed)",
        "isDemoData": bool(row.get("is_demo_data", True)),
        "history": row.get("history") or [],
    }


def map_message_row(row: dict[str, Any]) -> dict[str, Any]:
    farmer = row.get("farmers") or None
    product = row.get("products") or None
    sender_profile = row.get("sender") or None
    recipient_profile = row.get("recipient") or None

    sender_role = row.get("sender_role", "customer")
    if sender_role == "farmer":
        buyer_id = row.get("recipient_id")
        buyer_name = recipient_profile.get("full_name", "Buyer") if recipient_profile else "Buyer"
    else:
        buyer_id = row.get("sender_id")
        buyer_name = sender_profile.get("full_name", "Buyer") if sender_profile else "Buyer"

    return {
        "id": row["id"],
        "threadId": row["thread_id"],
        "senderId": row["sender_id"],
        "recipientId": row["recipient_id"],
        "farmerId": row.get("farmer_id"),
        "farmerName": farmer.get("owner_name", "Karnataka Farmer") if farmer else "Karnataka Farmer",
        "farmName": farmer.get("farm_name", "Local Farm") if farmer else "Local Farm",
        "buyerId": buyer_id,
        "buyerName": buyer_name,
        "productId": row.get("product_id") or "",
        "productName": product.get("name", "General Produce Inquiry") if product else "General Produce Inquiry",
        "senderRole": sender_role,
        "senderName": sender_profile.get("full_name", "User") if sender_profile else "User",
        "text": row.get("body", ""),
        "isRead": bool(row.get("is_read", False)),
        "timestamp": row.get("created_at"),
    }


def map_report_row(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "reportCode": row.get("report_code") or row["id"],
        "reporterId": row.get("reporter_id"),
        "reporterName": row.get("reporter_name", ""),
        "type": row.get("report_type", ""),
        "targetType": row.get("target_type", "Product"),
        "targetId": row.get("target_id", ""),
        "targetTitle": row.get("target_title", ""),
        "reason": row.get("reason", ""),
        "severity": row.get("severity", "Medium"),
        "status": row.get("status", "Open"),
        "resolutionNotes": row.get("resolution_notes") or "",
        "createdAt": row.get("created_at"),
        "updatedAt": row.get("updated_at"),
    }
