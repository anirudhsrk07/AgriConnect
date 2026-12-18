from fastapi import APIRouter

from app.core.config import get_settings
from app.core.supabase_client import create_anon_supabase_client
from app.schemas.domain import HealthOut

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthOut)
def health_check() -> HealthOut:
    settings = get_settings()
    if not settings.is_supabase_configured:
        return HealthOut(
            status="degraded",
            service=settings.app_name,
            supabaseConfigured=False,
            databaseReachable=False,
            mode="unconfigured",
            detail="Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env to connect Supabase.",
        )

    try:
        client = create_anon_supabase_client(settings)
        res = client.table("markets").select("id").limit(1).execute()
        rows = getattr(res, "data", None)
        return HealthOut(
            status="ok",
            service=settings.app_name,
            supabaseConfigured=True,
            databaseReachable=True,
            mode="supabase-rls",
            detail={"marketsSampleCount": len(rows or [])},
        )
    except Exception as exc:
        return HealthOut(
            status="degraded",
            service=settings.app_name,
            supabaseConfigured=True,
            databaseReachable=False,
            mode="supabase-rls",
            detail=f"Supabase connectivity check failed: {exc}",
        )
