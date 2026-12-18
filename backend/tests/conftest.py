from dataclasses import dataclass
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.dependencies.auth import AuthContext, get_current_auth
from app.main import create_app


class FakeQueryBuilder:
    def __init__(self, store: dict[str, list[dict[str, Any]]], table_name: str, rpc_calls: list):
        self._store = store
        self._table_name = table_name
        self._rpc_calls = rpc_calls
        self._op = "select"
        self._select_cols = "*"
        self._payload: Any = None
        self._filters: list[tuple[str, str, Any]] = []
        self._single = False
        self._maybe_single = False
        self._order_col: str | None = None
        self._order_desc = False
        self._limit: int | None = None

    def select(self, cols: str = "*", *_args, **_kwargs):
        self._select_cols = cols
        if self._op not in ("insert", "update"):
            self._op = "select"
        return self

    def insert(self, payload, **_kwargs):
        self._op = "insert"
        self._payload = payload
        return self

    def update(self, payload, **_kwargs):
        self._op = "update"
        self._payload = payload
        return self

    def upsert(self, payload, **_kwargs):
        self._op = "upsert"
        self._payload = payload
        return self

    def delete(self, **_kwargs):
        self._op = "delete"
        return self

    def eq(self, col: str, val: Any):
        self._filters.append(("eq", col, val))
        return self

    def neq(self, col: str, val: Any):
        self._filters.append(("neq", col, val))
        return self

    def gte(self, col: str, val: Any):
        self._filters.append(("gte", col, val))
        return self

    def lte(self, col: str, val: Any):
        self._filters.append(("lte", col, val))
        return self

    def order(self, col: str, desc: bool = False):
        self._order_col = col
        self._order_desc = desc
        return self

    def limit(self, count: int):
        self._limit = count
        return self

    def single(self):
        self._single = True
        return self

    def maybe_single(self):
        self._maybe_single = True
        return self

    def _matches(self, row: dict[str, Any]) -> bool:
        for op, col, val in self._filters:
            rv = row.get(col)
            if op == "eq" and rv != val:
                return False
            if op == "neq" and rv == val:
                return False
            if op == "gte" and (rv is None or float(rv) < float(val)):
                return False
            if op == "lte" and (rv is None or float(rv) > float(val)):
                return False
        return True

    def _attach_joins(self, row: dict[str, Any]) -> dict[str, Any]:
        enriched = dict(row)
        # Simulate column-level PII/GPS restriction when public safe columns are explicitly selected
        if self._table_name == "farmers" and self._select_cols != "*":
            requested = {c.strip() for c in self._select_cols.split(",")}
            for hidden in ("phone", "latitude", "longitude", "user_id"):
                if hidden not in requested:
                    enriched.pop(hidden, None)
        if self._table_name == "products":
            if self._select_cols != "*" and "latitude" not in self._select_cols:
                enriched.pop("latitude", None)
                enriched.pop("longitude", None)
            farmers = self._store.get("farmers", [])
            farmer = next((f for f in farmers if f["id"] == row.get("farmer_id")), None)
            if farmer:
                f_copy = dict(farmer)
                if "farmers(*)" not in self._select_cols and "phone" not in self._select_cols:
                    for hidden in ("phone", "latitude", "longitude", "user_id"):
                        f_copy.pop(hidden, None)
                enriched["farmers"] = f_copy
        elif self._table_name == "purchase_requests":
            products = self._store.get("products", [])
            farmers = self._store.get("farmers", [])
            prod = next((p for p in products if p["id"] == row.get("product_id")), None)
            farmer = next((f for f in farmers if f["id"] == row.get("farmer_id")), None)
            if prod:
                enriched["products"] = {"name": prod["name"], "image_url": prod.get("image_url")}
            if farmer:
                enriched["farmers"] = {
                    "owner_name": farmer.get("owner_name"),
                    "district": farmer.get("district"),
                    "taluk": farmer.get("taluk"),
                    "village": farmer.get("village"),
                }
        elif self._table_name == "market_prices":
            markets = self._store.get("markets", [])
            mkt = next((m for m in markets if m["id"] == row.get("market_id")), None)
            if mkt:
                enriched["markets"] = dict(mkt)
        elif self._table_name == "messages":
            farmers = self._store.get("farmers", [])
            products = self._store.get("products", [])
            profiles = self._store.get("profiles", [])
            farmer = next((f for f in farmers if f["id"] == row.get("farmer_id")), None)
            prod = next((p for p in products if p["id"] == row.get("product_id")), None)
            sender = next((p for p in profiles if p["id"] == row.get("sender_id")), None)
            recipient = next((p for p in profiles if p["id"] == row.get("recipient_id")), None)
            if farmer:
                enriched["farmers"] = {"owner_name": farmer["owner_name"], "farm_name": farmer["farm_name"]}
            if prod:
                enriched["products"] = {"name": prod["name"]}
            if sender:
                enriched["sender"] = {"full_name": sender["full_name"]}
            if recipient:
                enriched["recipient"] = {"full_name": recipient["full_name"]}
        return enriched

    def execute(self):
        rows = self._store.setdefault(self._table_name, [])

        if self._op == "select":
            matched = [self._attach_joins(r) for r in rows if self._matches(r)]
            if self._order_col:
                matched.sort(
                    key=lambda x: str(x.get(self._order_col, "")),
                    reverse=self._order_desc,
                )
            if self._limit is not None:
                matched = matched[: self._limit]
            if self._single:
                return SimpleNamespace(data=matched[0])
            if self._maybe_single:
                return SimpleNamespace(data=matched[0] if matched else None)
            return SimpleNamespace(data=matched)

        if self._op == "insert":
            item = dict(self._payload)
            item.setdefault("id", f"{self._table_name}-{len(rows) + 1}")
            item.setdefault("created_at", "2026-12-18T12:00:00Z")
            item.setdefault("updated_at", "2026-12-18T12:00:00Z")
            if self._table_name == "products":
                item.setdefault("moderation_status", "approved")
                item.setdefault("featured", False)
            if self._table_name == "purchase_requests":
                item.setdefault("status", "Pending")
                item.setdefault("request_code", f"REQ-{len(rows) + 100}")
                item.setdefault("inventory_deducted", False)
                item["total_amount"] = round(float(item["unit_price"]) * float(item["quantity"]), 2)
            rows.append(item)
            return SimpleNamespace(data=[self._attach_joins(item)])

        if self._op == "upsert":
            item = dict(self._payload)
            rows.append(item)
            return SimpleNamespace(data=[self._attach_joins(item)])

        if self._op == "update":
            updated = []
            for idx, r in enumerate(rows):
                if self._matches(r):
                    rows[idx] = {**r, **self._payload, "updated_at": "2026-12-18T13:00:00Z"}
                    updated.append(dict(rows[idx]))
            return SimpleNamespace(data=updated)

        if self._op == "delete":
            remaining = []
            deleted = []
            for r in rows:
                if self._matches(r):
                    deleted.append(r)
                else:
                    remaining.append(r)
            self._store[self._table_name] = remaining
            return SimpleNamespace(data=deleted)

        return SimpleNamespace(data=[])


class FakeSupabaseClient:
    def __init__(self, store: dict[str, list[dict[str, Any]]]):
        self.store = store
        self.rpc_calls: list[tuple[str, dict[str, Any]]] = []
        self.auth = SimpleNamespace(get_user=lambda _token: SimpleNamespace(user=None))

    def table(self, name: str):
        return FakeQueryBuilder(self.store, name, self.rpc_calls)

    def rpc(self, fn_name: str, params: dict[str, Any]):
        self.rpc_calls.append((fn_name, params))

        class _Exec:
            def __init__(self, outer, fn, p):
                self.outer = outer
                self.fn = fn
                self.p = p

            def execute(self):
                if self.fn == "get_my_farmer_profile":
                    farmers = self.outer.store.get("farmers", [])
                    return SimpleNamespace(data=[dict(farmers[0])] if farmers else [])
                if self.fn == "get_authorized_farmer_details":
                    farmers = self.outer.store.get("farmers", [])
                    fid = self.p.get("p_farmer_id") if self.p else None
                    if fid is not None:
                        matched = [dict(f) for f in farmers if f["id"] == fid]
                        return SimpleNamespace(data=matched)
                    return SimpleNamespace(data=[dict(f) for f in farmers])
                if self.fn == "get_authorized_product_details":
                    products = self.outer.store.get("products", [])
                    pid = self.p.get("p_product_id") if self.p else None
                    if pid is not None:
                        return SimpleNamespace(data=[dict(pr) for pr in products if pr["id"] == pid])
                    return SimpleNamespace(data=[dict(pr) for pr in products])
                if self.fn == "accept_purchase_request":
                    req_id = self.p["p_request_id"]
                    reqs = self.outer.store["purchase_requests"]
                    req = next(r for r in reqs if r["id"] == req_id)
                    prod = next(p for p in self.outer.store["products"] if p["id"] == req["product_id"])
                    if prod["available_qty"] < req["quantity"]:
                        raise RuntimeError("Insufficient inventory")
                    prod["available_qty"] -= req["quantity"]
                    req["status"] = "Accepted"
                    req["inventory_deducted"] = True
                    if self.p.get("p_status_note"):
                        req["status_note"] = self.p["p_status_note"]
                    return SimpleNamespace(data=dict(req))
                return SimpleNamespace(data=None)

        return _Exec(self, fn_name, params)


@pytest.fixture
def demo_store() -> dict[str, list[dict[str, Any]]]:
    return {
        "profiles": [
            {
                "id": "uid-customer-1",
                "full_name": "Ananya Deshpande",
                "email": "ananya@example.com",
                "phone": "+91 98801 55219",
                "role": "customer",
                "buyer_segment": "Retailer",
                "organization": "Namma Fresh Greens",
                "district": "Bengaluru Urban",
                "taluk": "Indiranagar",
                "pin_code": "560038",
                "status": "Active",
                "created_at": "2026-12-01T00:00:00Z",
            },
            {
                "id": "uid-farmer-1",
                "full_name": "Manjunath Reddy",
                "email": "manjunath@example.com",
                "phone": "+91 98450 23104",
                "role": "farmer",
                "buyer_segment": "Producer",
                "organization": "Mulbagal SunFarms",
                "district": "Kolar",
                "taluk": "Mulbagal",
                "pin_code": "563131",
                "status": "Active",
                "created_at": "2026-12-01T00:00:00Z",
            },
            {
                "id": "uid-farmer-2",
                "full_name": "Kavitha Nanjappa",
                "email": "kavitha@example.com",
                "phone": "+91 94805 11932",
                "role": "farmer",
                "buyer_segment": "Producer",
                "organization": "Kodagu Heritage Growers",
                "district": "Kodagu",
                "taluk": "Virajpet",
                "pin_code": "571218",
                "status": "Active",
                "created_at": "2026-12-01T00:00:00Z",
            },
            {
                "id": "uid-admin-1",
                "full_name": "Dr. Raghavendra Rao",
                "email": "admin@example.com",
                "phone": "+91 80222 41900",
                "role": "admin",
                "buyer_segment": "Platform Moderator",
                "organization": "AgriConnect Desk",
                "district": "Bengaluru Urban",
                "taluk": "Central",
                "pin_code": "560001",
                "status": "Active",
                "created_at": "2026-12-01T00:00:00Z",
            },
        ],
        "farmers": [
            {
                "id": "farmer-uuid-1",
                "user_id": "uid-farmer-1",
                "owner_name": "Manjunath Reddy",
                "farm_name": "Mulbagal SunFarms",
                "phone": "+91 98450 23104",
                "village": "Byrakur",
                "taluk": "Mulbagal",
                "district": "Kolar",
                "pin_code": "563131",
                "latitude": 13.1642,
                "longitude": 78.3947,
                "verified": True,
                "verification_status": "Verified",
                "rating": 4.9,
                "fulfilled_orders": 14,
                "created_at": "2026-12-01T00:00:00Z",
            },
            {
                "id": "farmer-uuid-2",
                "user_id": "uid-farmer-2",
                "owner_name": "Kavitha Nanjappa",
                "farm_name": "Kodagu Heritage Growers",
                "phone": "+91 94805 11932",
                "village": "Gonikoppal",
                "taluk": "Virajpet",
                "district": "Kodagu",
                "pin_code": "571218",
                "latitude": 12.1955,
                "longitude": 75.8037,
                "verified": False,
                "verification_status": "Pending",
                "rating": 5.0,
                "fulfilled_orders": 2,
                "created_at": "2026-12-05T00:00:00Z",
            },
        ],
        "products": [
            {
                "id": "prod-uuid-1",
                "farmer_id": "farmer-uuid-1",
                "name": "Kolar Nati Tomatoes",
                "variety": "Arka Vikas",
                "category": "Vegetables",
                "district": "Kolar",
                "taluk": "Mulbagal",
                "pin_code": "563131",
                "price": 26.0,
                "unit": "kg",
                "min_order_qty": 10.0,
                "available_qty": 500.0,
                "harvest_date": "2026-12-18",
                "is_organic": False,
                "availability": "In Stock",
                "moderation_status": "approved",
                "image_url": "/images/tomatoes.jpg",
                "apmc_crop_key": "Tomato",
                "featured": True,
                "created_at": "2026-12-18T06:00:00Z",
            }
        ],
        "purchase_requests": [],
        "markets": [
            {
                "id": "mkt-uuid-1",
                "market_name": "Kolar APMC Market",
                "district": "Kolar",
                "pin_code": "563101",
                "latitude": 13.1362,
                "longitude": 78.1291,
                "is_demo_data": True,
            }
        ],
        "market_prices": [
            {
                "id": "mp-uuid-1",
                "market_id": "mkt-uuid-1",
                "commodity": "Tomato",
                "variety": "Nati / Local",
                "category": "Vegetables",
                "min_price": 1850.0,
                "max_price": 2950.0,
                "modal_price": 2450.0,
                "unit": "Quintal",
                "arrivals_tonnes": 412.0,
                "trend_pct": 6.5,
                "last_updated_label": "2026-12-18 09:30 IST (Demo)",
                "source": "Demonstration Dataset (Not Live Government Feed)",
                "is_demo_data": True,
                "history": [{"date": "Dec 18", "min": 1850, "modal": 2450, "max": 2950}],
            }
        ],
        "messages": [],
        "saved_products": [],
        "reports": [
            {
                "id": "rep-uuid-1",
                "report_code": "REP-101",
                "reporter_id": "uid-customer-1",
                "reporter_name": "Ananya Deshpande",
                "report_type": "Quality Check",
                "target_type": "Product",
                "target_id": "prod-uuid-1",
                "target_title": "Kolar Nati Tomatoes",
                "reason": "Sample check",
                "severity": "Low",
                "status": "Open",
                "created_at": "2026-12-18T08:00:00Z",
                "updated_at": "2026-12-18T08:00:00Z",
            }
        ],
    }


@pytest.fixture
def fake_client(demo_store) -> FakeSupabaseClient:
    return FakeSupabaseClient(demo_store)


@pytest.fixture
def make_auth_ctx(demo_store, fake_client):
    def _factory(role: str) -> AuthContext:
        if role == "farmer":
            uid = "uid-farmer-1"
            farmer = demo_store["farmers"][0]
        elif role == "farmer2":
            uid = "uid-farmer-2"
            farmer = demo_store["farmers"][1]
            role = "farmer"
        elif role == "admin":
            uid = "uid-admin-1"
            farmer = None
        else:
            uid = "uid-customer-1"
            farmer = None
            role = "customer"

        profile = next(p for p in demo_store["profiles"] if p["id"] == uid)
        return AuthContext(
            user_id=uid,
            email=profile["email"],
            access_token=f"test-token-{uid}",
            role=role,
            profile=profile,
            farmer=farmer,
            client=fake_client,
        )

    return _factory


@pytest.fixture
def app_with_role(fake_client, make_auth_ctx, monkeypatch):
    import app.routes.market_prices as mp_mod
    import app.routes.nearby as nearby_mod
    import app.routes.products as prod_mod
    import app.routes.profiles as prof_mod

    monkeypatch.setattr(prod_mod, "create_anon_supabase_client", lambda *_a, **_kw: fake_client)
    monkeypatch.setattr(prod_mod, "create_user_supabase_client", lambda *_a, **_kw: fake_client)
    monkeypatch.setattr(prof_mod, "create_anon_supabase_client", lambda *_a, **_kw: fake_client)
    monkeypatch.setattr(mp_mod, "create_anon_supabase_client", lambda *_a, **_kw: fake_client)
    monkeypatch.setattr(nearby_mod, "create_anon_supabase_client", lambda *_a, **_kw: fake_client)

    def _build(role: str | None = None) -> TestClient:
        application = create_app()
        if role is not None:
            application.dependency_overrides[get_current_auth] = lambda: make_auth_ctx(role)
        return TestClient(application)

    return _build
