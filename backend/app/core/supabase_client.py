from fastapi import HTTPException, status
from supabase import Client, ClientOptions, create_client

from app.core.config import Settings, get_settings


def _require_supabase_config(settings: Settings) -> tuple[str, str]:
    url = settings.supabase_url.strip()
    anon_key = settings.supabase_anon_key.strip()
    if not url or not anon_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Supabase is not configured on the backend. "
                "Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env."
            ),
        )
    return url, anon_key


def create_anon_supabase_client(settings: Settings | None = None) -> Client:
    """
    Create a fresh, unauthenticated Supabase client using ONLY the anon key.
    Used strictly for public read endpoints (approved products, markets, market_prices)
    so PostgreSQL Row Level Security governs every query.
    """
    cfg = settings or get_settings()
    url, anon_key = _require_supabase_config(cfg)
    options = ClientOptions(
        auto_refresh_token=False,
        persist_session=False,
    )
    return create_client(url, anon_key, options=options)


def create_user_supabase_client(
    access_token: str,
    settings: Settings | None = None,
) -> Client:
    """
    Create a fresh, request-scoped Supabase client forwarding the caller's
    verified JWT in the Authorization header.
    - Never shares mutable auth state across concurrent requests.
    - Never uses a service_role key; Supabase RLS enforces auth.uid() per request.
    """
    cfg = settings or get_settings()
    url, anon_key = _require_supabase_config(cfg)
    options = ClientOptions(
        auto_refresh_token=False,
        persist_session=False,
        headers={"Authorization": f"Bearer {access_token}"},
    )
    client = create_client(url, anon_key, options=options)
    client.postgrest.auth(access_token)
    return client
