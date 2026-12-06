"""Aqua Cycle 3D FastAPI application."""

import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .config import settings
from .database import SessionLocal, init_db
from .routers import analytics, auth, config, irrigation, samples, simulations
from .schemas import HealthResponse

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("aqua_cycle")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if settings.is_production and settings.secret_key.startswith("dev-insecure"):
        logger.warning(
            "SECRET_KEY is using the insecure development default in production. "
            "Set a strong SECRET_KEY environment variable."
        )
    logger.info("Aqua Cycle 3D API started (environment=%s)", settings.environment)
    yield
    logger.info("Aqua Cycle 3D API stopped")


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description=(
        "Backend for the Aqua Cycle 3D greywater treatment **simulation**. "
        "Initial water quality values are user measurements; all post-treatment "
        "values are deterministic model outputs. No sensors are connected and no "
        "water is physically treated."
    ),
    docs_url=f"{settings.api_prefix}/docs",
    redoc_url=f"{settings.api_prefix}/redoc",
    openapi_url=f"{settings.api_prefix}/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


@app.middleware("http")
async def add_timing_header(request: Request, call_next):
    started = time.perf_counter()
    response = await call_next(request)
    duration_ms = (time.perf_counter() - started) * 1000
    response.headers["X-Process-Time-Ms"] = f"{duration_ms:.1f}"
    if duration_ms > 1500:
        logger.warning("Slow request %s %s took %.0f ms", request.method, request.url.path, duration_ms)
    return response


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    first = errors[0] if errors else {}
    message = first.get("msg", "Invalid request.")
    location = ".".join(str(part) for part in first.get("loc", []) if part != "body")
    if location:
        message = f"{location}: {message}"
    return JSONResponse(
        status_code=422,
        content={"detail": message, "errors": errors},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please try again."},
    )


@app.get(f"{settings.api_prefix}/health", response_model=HealthResponse, tags=["Platform"])
def health() -> HealthResponse:
    database_status = "ok"
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
    except Exception:  # pragma: no cover - dependency failure path
        logger.exception("Database health check failed")
        database_status = "unavailable"
    return HealthResponse(
        status="ok" if database_status == "ok" else "degraded",
        version=settings.version,
        mode="simulation-only",
        database=database_status,
        disclaimer=(
            "Software simulation only: no physical treatment, no connected sensors and "
            "no laboratory validation."
        ),
    )


@app.get("/", include_in_schema=False)
def root() -> dict:
    return {
        "name": settings.app_name,
        "version": settings.version,
        "docs": f"{settings.api_prefix}/docs",
        "health": f"{settings.api_prefix}/health",
        "mode": "simulation-only",
    }


for router in (
    auth.router,
    samples.router,
    simulations.router,
    irrigation.router,
    analytics.router,
    config.router,
):
    app.include_router(router, prefix=settings.api_prefix)
