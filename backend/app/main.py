from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError as PostgrestAPIError

from app.core.config import get_settings
from app.routes import (
    admin,
    health,
    market_prices,
    messages,
    nearby,
    products,
    profiles,
    purchase_requests,
    reports,
    saved_products,
)


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description=(
            "AgriConnect FastAPI backend bridging the React frontend with Supabase "
            "PostgreSQL and Row Level Security using request-scoped Bearer tokens."
        ),
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(PostgrestAPIError)
    async def postgrest_api_error_handler(_request: Request, exc: PostgrestAPIError):
        code = getattr(exc, "code", None)
        message = getattr(exc, "message", None) or str(exc)
        hint = getattr(exc, "hint", None)
        detail = f"{message} ({hint})" if hint else message
        http_status = (
            status.HTTP_403_FORBIDDEN
            if code in {"42501", "PGRST301"}
            else status.HTTP_400_BAD_REQUEST
        )
        return JSONResponse(status_code=http_status, content={"detail": detail})

    # Root health endpoint for direct probes
    app.include_router(health.router)

    # Versioned API endpoints matching frontend apiClient baseURL (/api/v1)
    api_prefix = "/api/v1"
    app.include_router(health.router, prefix=api_prefix)
    app.include_router(profiles.router, prefix=api_prefix)
    app.include_router(products.router, prefix=api_prefix)
    app.include_router(purchase_requests.router, prefix=api_prefix)
    app.include_router(market_prices.router, prefix=api_prefix)
    app.include_router(nearby.router, prefix=api_prefix)
    app.include_router(messages.router, prefix=api_prefix)
    app.include_router(saved_products.router, prefix=api_prefix)
    app.include_router(reports.router, prefix=api_prefix)
    app.include_router(admin.router, prefix=api_prefix)

    return app


app = create_app()
