from dataclasses import dataclass
from typing import Any, Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client

from app.core.supabase_client import create_user_supabase_client

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(slots=True)
class AuthContext:
    user_id: str
    email: str
    access_token: str
    role: str
    profile: dict[str, Any]
    farmer: dict[str, Any] | None
    client: Client


async def get_current_auth(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AuthContext:
    """
    Verify caller's Supabase Bearer JWT via Supabase Auth, create a request-scoped
    RLS-enforced Supabase client, and load the trusted role from public.profiles.
    """
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Bearer authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials.strip()
    client = create_user_supabase_client(token)

    try:
        user_resp = client.auth.get_user(token)
        auth_user = getattr(user_resp, "user", None)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired Supabase access token: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if not auth_user or not getattr(auth_user, "id", None):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not verify Supabase user session.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = str(auth_user.id)
    profile_res = (
        client.table("profiles")
        .select("*")
        .eq("id", user_id)
        .maybe_single()
        .execute()
    )
    profile = getattr(profile_res, "data", None)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User profile record is missing in public.profiles.",
        )

    if profile.get("status") != "Active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended.",
        )

    trusted_role = profile.get("role", "customer")
    farmer: dict[str, Any] | None = None
    if trusted_role == "farmer":
        farmer_res = client.rpc("get_my_farmer_profile", {}).execute()
        farmer_data = getattr(farmer_res, "data", None)
        if isinstance(farmer_data, list):
            farmer = farmer_data[0] if farmer_data else None
        elif isinstance(farmer_data, dict):
            farmer = farmer_data

    return AuthContext(
        user_id=user_id,
        email=profile.get("email") or getattr(auth_user, "email", "") or "",
        access_token=token,
        role=trusted_role,
        profile=profile,
        farmer=farmer,
        client=client,
    )


def require_roles(*allowed_roles: str) -> Callable[..., AuthContext]:
    def dependency(ctx: AuthContext = Depends(get_current_auth)) -> AuthContext:
        if ctx.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{ctx.role}' is not authorized for this resource.",
            )
        return ctx

    return dependency


def require_active_farmer(
    ctx: AuthContext = Depends(require_roles("farmer", "admin")),
) -> AuthContext:
    if ctx.role == "farmer":
        if not ctx.farmer:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Farmer profile record not found.",
            )
        if ctx.farmer.get("verification_status") == "Suspended":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Suspended farm accounts cannot perform producer write operations.",
            )
    return ctx


require_admin = require_roles("admin")
