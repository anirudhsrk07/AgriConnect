import math
from typing import Any

KARNATAKA_PIN_COORDINATES: dict[str, dict[str, Any]] = {
    "560022": {"place": "Yeshwanthpur, Bengaluru", "district": "Bengaluru Urban", "lat": 13.0285, "lng": 77.5409},
    "560001": {"place": "Bengaluru Central", "district": "Bengaluru Urban", "lat": 12.9716, "lng": 77.5946},
    "563101": {"place": "Kolar Town", "district": "Kolar", "lat": 13.1362, "lng": 78.1291},
    "563131": {"place": "Mulbagal, Kolar", "district": "Kolar", "lat": 13.1642, "lng": 78.3947},
    "571401": {"place": "Mandya Town", "district": "Mandya", "lat": 12.5218, "lng": 76.8951},
    "571434": {"place": "Maddur, Mandya", "district": "Mandya", "lat": 12.5844, "lng": 77.0439},
    "570001": {"place": "Mysuru City", "district": "Mysuru", "lat": 12.2958, "lng": 76.6394},
    "571301": {"place": "Nanjangud, Mysuru", "district": "Mysuru", "lat": 12.1199, "lng": 76.6801},
    "573201": {"place": "Hassan Town", "district": "Hassan", "lat": 13.0033, "lng": 76.1004},
    "571201": {"place": "Madikeri, Kodagu", "district": "Kodagu", "lat": 12.4244, "lng": 75.7382},
    "571218": {"place": "Virajpet, Kodagu", "district": "Kodagu", "lat": 12.1955, "lng": 75.8037},
    "577101": {"place": "Chikkamagaluru Town", "district": "Chikkamagaluru", "lat": 13.3161, "lng": 75.7720},
    "577132": {"place": "Mudigere, Chikkamagaluru", "district": "Chikkamagaluru", "lat": 13.1337, "lng": 75.6401},
    "572201": {"place": "Tiptur, Tumakuru", "district": "Tumakuru", "lat": 13.2562, "lng": 76.4779},
    "572101": {"place": "Tumakuru City", "district": "Tumakuru", "lat": 13.3379, "lng": 77.1173},
    "583101": {"place": "Ballari City", "district": "Ballari", "lat": 15.1394, "lng": 76.9214},
    "590001": {"place": "Belagavi City", "district": "Belagavi", "lat": 15.8497, "lng": 74.4977},
    "571313": {"place": "Chamarajanagar Town", "district": "Chamarajanagar", "lat": 11.9261, "lng": 76.9437},
    "562159": {"place": "Ramanagara Town", "district": "Ramanagara", "lat": 12.7150, "lng": 77.2814},
    "562160": {"place": "Channapatna, Ramanagara", "district": "Ramanagara", "lat": 12.6518, "lng": 77.2067},
    "577001": {"place": "Davanagere City", "district": "Davanagere", "lat": 14.4644, "lng": 75.9218},
    "577201": {"place": "Shivamogga City", "district": "Shivamogga", "lat": 13.9299, "lng": 75.5681},
}


def calculate_haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    earth_radius_km = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lng / 2) ** 2
    )
    return round(2 * earth_radius_km * math.asin(math.sqrt(a)), 1)


def resolve_location_query(query: str) -> dict[str, Any] | None:
    cleaned = (query or "").strip()
    if not cleaned:
        return None

    if cleaned in KARNATAKA_PIN_COORDINATES:
        return {
            **KARNATAKA_PIN_COORDINATES[cleaned],
            "pinCode": cleaned,
            "matchedBy": "PIN Code",
            "query": cleaned,
        }

    lower = cleaned.lower()
    for pin, info in KARNATAKA_PIN_COORDINATES.items():
        if pin.startswith(lower) or lower in info["place"].lower() or lower in info["district"].lower():
            return {
                **info,
                "pinCode": pin,
                "matchedBy": "Town / District",
                "query": cleaned,
            }
    return None
