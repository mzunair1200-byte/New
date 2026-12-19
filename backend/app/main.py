"""FastAPI application factory.

Run locally:  uvicorn app.main:app --reload
Docs:         http://localhost:8000/docs
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import admin, chat, enquiries, health
from app.core.config import get_settings
from app.core.logging import setup_logging
from app.core.middleware import RequestContextMiddleware
from app.db.session import init_db

log = logging.getLogger("app")


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    init_db()
    log.info("Started %s v%s (%s), assistant mode: %s", settings.app_name, settings.version, settings.app_env, settings.assistant_mode)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    setup_logging("WARNING" if settings.app_env == "test" else "INFO")

    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        lifespan=lifespan,
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None,
        openapi_url=None if settings.is_production else "/openapi.json",
    )

    app.add_middleware(RequestContextMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
        max_age=600,
    )

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Same shape FastAPI uses, minus the echoed input (keeps personal data out of responses and logs).
        errors = [{"loc": e.get("loc", []), "msg": e.get("msg", "Invalid value"), "type": e.get("type")} for e in exc.errors()]
        return JSONResponse(status_code=422, content={"detail": errors})

    for router in (health.router, enquiries.router, chat.router, admin.router):
        app.include_router(router, prefix="/api")

    return app


app = create_app()
