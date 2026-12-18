# AgriConnect FastAPI Backend

Modular Python **FastAPI** backend for **AgriConnect — Local Farmer Market Information System**, bridging the React frontend with Supabase Auth, PostgreSQL, and Row Level Security (RLS).

## Architecture & Directory Structure

```text
backend/
├── app/
│   ├── core/
│   │   ├── config.py           # Pydantic Settings configuration (CORS, Supabase URL & anon key)
│   │   └── supabase_client.py  # Request-scoped Supabase clients (anon & Bearer-authenticated)
│   ├── dependencies/
│   │   └── auth.py             # JWT verification & DB-backed role guards (customer, farmer, admin)
│   ├── routes/
│   │   ├── health.py           # /health and /api/v1/health DB connectivity probes
│   │   ├── profiles.py         # /api/v1/profiles/me, /api/v1/farmers, /api/v1/farmers/me
│   │   ├── products.py         # /api/v1/products CRUD + ownership checks
│   │   ├── purchase_requests.py# /api/v1/purchase-requests + accept_purchase_request RPC
│   │   ├── market_prices.py    # /api/v1/market-prices & /compare (labeled sample APMC data)
│   │   ├── nearby.py           # /api/v1/nearby GPS/PIN discovery + GeoJSON FeatureCollection
│   │   ├── messages.py         # /api/v1/messages direct buyer-farmer threads
│   │   ├── saved_products.py   # /api/v1/saved-products customer wishlist
│   │   ├── reports.py          # /api/v1/reports listing/order dispute submissions
│   │   └── admin.py            # /api/v1/admin/* analytics, verification, moderation, governance
│   ├── schemas/
│   │   └── domain.py           # Pydantic v2 request/response models
│   ├── services/
│   │   ├── geo.py              # Karnataka PIN coordinate lookups & Haversine distance
│   │   └── mappers.py          # Snake-case PostgreSQL rows -> camelCase frontend JSON contracts
│   └── main.py                 # FastAPI app factory & CORS middleware
├── tests/                      # Pytest suite (health, auth/RBAC, products, purchase requests, admin)
├── .env.example                # Environment variable template (never commit .env)
└── requirements.txt
```

## Security & RLS Model

- Uses **only** `SUPABASE_URL` and `SUPABASE_ANON_KEY` (never a `service_role` key).
- Every authenticated request creates a fresh request-scoped Supabase client (`auto_refresh_token=False`, `persist_session=False`) forwarding the caller's verified `Authorization: Bearer <token>`.
- Trusted roles (`customer`, `farmer`, `admin`) and account status (`Active`, `Suspended`) are read directly from `public.profiles` in PostgreSQL rather than trusting client headers or request bodies.
- Purchase request acceptance calls the PostgreSQL `accept_purchase_request(p_request_id, p_status_note)` RPC for atomic stock verification and deduction.

## Local Setup & Startup

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Populate SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## Running Tests

```bash
cd backend
.venv/bin/pytest -v
```
