from fastapi import APIRouter, Query

from app.core.supabase_client import create_anon_supabase_client
from app.services.mappers import map_market_price_row

router = APIRouter(prefix="/market-prices", tags=["Market Prices"])


@router.get("")
def list_market_prices(
    commodity: str | None = Query(default=None),
    marketName: str | None = Query(default=None),
    district: str | None = Query(default=None),
    category: str | None = Query(default=None),
    query: str | None = Query(default=None),
):
    client = create_anon_supabase_client()
    q = client.table("market_prices").select("*, markets(*)").order("commodity", desc=False)

    if commodity and commodity != "All":
        q = q.eq("commodity", commodity)
    if category and category != "All":
        q = q.eq("category", category)

    res = q.execute()
    rows = [map_market_price_row(row) for row in (getattr(res, "data", None) or [])]

    if marketName and marketName != "All":
        rows = [r for r in rows if r["marketName"] == marketName]
    if district and district != "All":
        rows = [r for r in rows if r["district"] == district]
    if query and query.strip():
        needle = query.strip().lower()
        rows = [
            r
            for r in rows
            if needle in r["commodity"].lower()
            or needle in r["variety"].lower()
            or needle in r["marketName"].lower()
            or needle in r["district"].lower()
        ]

    return rows


@router.get("/compare")
def compare_crop_price(
    crop: str = Query(..., min_length=1),
    farmerPrice: float = Query(..., ge=0),
    unit: str = Query(default="kg"),
):
    if unit == "dozen":
        return {"comparison": None}

    client = create_anon_supabase_client()
    res = client.table("market_prices").select("*, markets(*)").execute()
    rows = [map_market_price_row(row) for row in (getattr(res, "data", None) or [])]

    crop_lower = crop.strip().lower()
    match = next((m for m in rows if m["commodity"].lower() == crop_lower), None)
    if not match:
        prefix = crop_lower.split(" ")[0]
        match = next((m for m in rows if prefix in m["commodity"].lower()), None)

    if not match:
        return {"comparison": None}

    modal_per_kg = round(match["modalPrice"] / 100.0, 2)
    min_per_kg = round(match["minPrice"] / 100.0, 2)
    max_per_kg = round(match["maxPrice"] / 100.0, 2)
    delta_pct = round(((farmerPrice - modal_per_kg) / modal_per_kg) * 100.0, 1) if modal_per_kg > 0 else 0.0

    return {
        "comparison": {
            "marketName": match["marketName"],
            "district": match["district"],
            "commodity": match["commodity"],
            "modalPerKg": modal_per_kg,
            "minPerKg": min_per_kg,
            "maxPerKg": max_per_kg,
            "modalPerQuintal": match["modalPrice"],
            "deltaPct": delta_pct,
            "lastUpdated": match["lastUpdated"],
            "source": match["source"],
            "isDemoData": match["isDemoData"],
        }
    }
