from fastapi import APIRouter, Query

from app.core.supabase_client import create_anon_supabase_client
from app.services.geo import calculate_haversine_km, resolve_location_query
from app.services.mappers import (
    PUBLIC_FARMER_COLUMNS,
    PUBLIC_PRODUCT_COLUMNS,
    map_farmer_row,
    map_product_row,
)

router = APIRouter(prefix="/nearby", tags=["Nearby Discovery"])


@router.get("")
def get_nearby_farmers_and_markets(
    query: str = Query(default=""),
    lat: float | None = Query(default=None),
    lng: float | None = Query(default=None),
    maxDistanceKm: float | None = Query(default=None, gt=0),
):
    client = create_anon_supabase_client()

    resolved = (
        {"place": "Your Current Coordinates", "lat": lat, "lng": lng, "matchedBy": "GPS"}
        if lat is not None and lng is not None
        else resolve_location_query(query)
    )

    farmers_res = (
        client.table("farmers")
        .select(PUBLIC_FARMER_COLUMNS)
        .neq("verification_status", "Suspended")
        .execute()
    )
    products_res = (
        client.table("products")
        .select(PUBLIC_PRODUCT_COLUMNS)
        .eq("moderation_status", "approved")
        .execute()
    )
    markets_res = (
        client.table("market_prices")
        .select("commodity, last_updated_label, markets(*)")
        .execute()
    )
    direct_markets_res = client.table("markets").select("*").execute()

    products_by_farmer: dict[str, list] = {}
    for p_row in getattr(products_res, "data", None) or []:
        mapped_p = map_product_row(p_row)
        products_by_farmer.setdefault(mapped_p["farmerId"], []).append(mapped_p)

    farmers = []
    for f_row in getattr(farmers_res, "data", None) or []:
        mapped_f = map_farmer_row(f_row, products=products_by_farmer.get(f_row["id"], []))
        if resolved:
            mapped_f["distanceKm"] = calculate_haversine_km(
                resolved["lat"],
                resolved["lng"],
                mapped_f["coordinates"]["lat"],
                mapped_f["coordinates"]["lng"],
            )
        farmers.append(mapped_f)

    lower_q = query.strip().lower()
    if not resolved and lower_q:
        farmers = [
            f
            for f in farmers
            if lower_q in f["village"].lower()
            or lower_q in f["taluk"].lower()
            or lower_q in f["district"].lower()
            or lower_q in f["pinCode"]
            or lower_q in f["farmName"].lower()
            or lower_q in f["name"].lower()
        ]

    if resolved and maxDistanceKm:
        farmers = [f for f in farmers if f["distanceKm"] is None or f["distanceKm"] <= maxDistanceKm]

    if resolved:
        farmers.sort(key=lambda f: f["distanceKm"] if f["distanceKm"] is not None else 9999)

    commodities_by_market: dict[str, list[str]] = {}
    updated_by_market: dict[str, str] = {}
    for mp in getattr(markets_res, "data", None) or []:
        mkt = mp.get("markets") or {}
        mkt_id = mkt.get("id")
        if mkt_id:
            commodities_by_market.setdefault(mkt_id, []).append(mp.get("commodity", ""))
            if mp.get("last_updated_label"):
                updated_by_market[mkt_id] = mp["last_updated_label"]

    markets = []
    for m_row in getattr(direct_markets_res, "data", None) or []:
        m_lat = float(m_row["latitude"])
        m_lng = float(m_row["longitude"])
        dist = (
            calculate_haversine_km(resolved["lat"], resolved["lng"], m_lat, m_lng)
            if resolved
            else None
        )
        markets.append(
            {
                "id": m_row["id"],
                "marketName": m_row["market_name"],
                "district": m_row["district"],
                "pinCode": m_row["pin_code"],
                "coordinates": {"lat": m_lat, "lng": m_lng},
                "commodities": sorted(set(commodities_by_market.get(m_row["id"], []))),
                "distanceKm": dist,
                "lastUpdated": updated_by_market.get(m_row["id"], ""),
                "isDemoData": bool(m_row.get("is_demo_data", True)),
            }
        )

    if not resolved and lower_q:
        markets = [
            m
            for m in markets
            if lower_q in m["marketName"].lower()
            or lower_q in m["district"].lower()
            or lower_q in m["pinCode"]
        ]

    if resolved:
        markets.sort(key=lambda m: m["distanceKm"] if m["distanceKm"] is not None else 9999)

    geo_json = {
        "type": "FeatureCollection",
        "features": [
            *[
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "Point",
                        "coordinates": [f["coordinates"]["lng"], f["coordinates"]["lat"]],
                    },
                    "properties": {
                        "id": f["id"],
                        "kind": "farmer",
                        "name": f["farmName"],
                        "district": f["district"],
                        "pinCode": f["pinCode"],
                    },
                }
                for f in farmers
            ],
            *[
                {
                    "type": "Feature",
                    "geometry": {
                        "type": "Point",
                        "coordinates": [m["coordinates"]["lng"], m["coordinates"]["lat"]],
                    },
                    "properties": {
                        "id": m["marketName"],
                        "kind": "apmc",
                        "name": m["marketName"],
                        "district": m["district"],
                        "pinCode": m["pinCode"],
                    },
                }
                for m in markets
            ],
        ],
    }

    return {
        "referenceLocation": resolved,
        "farmers": farmers,
        "markets": markets,
        "geoJson": geo_json,
    }
