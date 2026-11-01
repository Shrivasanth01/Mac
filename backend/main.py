from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, JSONResponse
from contextlib import asynccontextmanager
from sqlalchemy import text
import uvicorn
import os
import time
import logging
import traceback
from app.core.config import settings
from app.core.database import SessionLocal
from app.core.logging_config import setup_centralized_logging, logger
from app.core.middleware import (
    SecurityHeadersMiddleware,
    RequestSizeLimitMiddleware,
    StructuredLoggingMiddleware
)
from app.db.seed import init_db
from app.api.v1.api import api_router

# Initialize centralized logging
setup_centralized_logging()

def ensure_db_initialized():
    db = SessionLocal()
    try:
        init_db(db)
    except Exception as e:
        logger.error(f"Database initialization error: {e}")
    finally:
        db.close()

# Ensure schema and migrations exist upon import
ensure_db_initialized()

@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_db_initialized()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url="/api/v1/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# 1. Security Headers Middleware (Nosniff, DENY, CSP, XSS, HSTS)
app.add_middleware(SecurityHeadersMiddleware)

# 2. Request Payload Size Limiter (15MB max)
app.add_middleware(RequestSizeLimitMiddleware, max_size_bytes=settings.MAX_REQUEST_SIZE_BYTES)

# 3. Structured Request & Latency Logging Middleware
app.add_middleware(StructuredLoggingMiddleware)

# 4. Environment-aware CORS configuration
if settings.ENVIRONMENT == "production":
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# 5. Global Unhandled Exception Handler (Sanitizes stack traces in production)
@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    req_id = getattr(request.state, "request_id", "unknown")
    logger.error(
        f"Unhandled error on {request.method} {request.url.path} [req:{req_id}]: {exc}\n{traceback.format_exc()}"
    )
    if settings.ENVIRONMENT == "production":
        return JSONResponse(
            status_code=500,
            content={
                "detail": "An internal server error occurred. Please contact the system administrator.",
                "incident_id": req_id
            },
            headers={"X-Request-ID": req_id}
        )
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "type": type(exc).__name__, "incident_id": req_id},
        headers={"X-Request-ID": req_id}
    )

# Include Main API Router
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "docs": "/docs",
        "api_v1": "/api/v1"
    }

@app.get("/health")
@app.get("/api/health")
@app.get("/api/v1/health")
def health_check():
    """
    Deep health check verifying active database ping latency, ORM session,
    and operational engine status.
    """
    db_start = time.time()
    db_status = "connected"
    db_error = None
    db_latency_ms = 0.0

    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        db_latency_ms = round((time.time() - db_start) * 1000, 2)
    except Exception as e:
        db_status = "disconnected"
        db_error = str(e)
    finally:
        db.close()

    status_code = 200 if db_status == "connected" else 503
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "healthy" if db_status == "connected" else "unhealthy",
            "service": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "environment": settings.ENVIRONMENT,
            "database": {
                "status": db_status,
                "engine": "postgresql" if settings.is_postgres else "sqlite",
                "ping_latency_ms": db_latency_ms,
                "error": db_error
            }
        }
    )

@app.get("/ready")
@app.get("/api/ready")
@app.get("/api/v1/ready")
def readiness_probe():
    """
    Readiness probe for container orchestration:
    Verifies database connection, upload storage write capability, and backup directory.
    """
    checks = {}
    is_ready = True

    # 1. Database readiness
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        checks["database"] = "ready"
    except Exception as e:
        checks["database"] = f"unready: {str(e)}"
        is_ready = False
    finally:
        db.close()

    # 2. Upload storage write access
    try:
        upload_dir = settings.UPLOAD_DIR
        os.makedirs(upload_dir, exist_ok=True)
        test_file = os.path.join(upload_dir, ".readiness_probe")
        with open(test_file, "w") as f:
            f.write("probe")
        if os.path.exists(test_file):
            os.remove(test_file)
        checks["storage"] = "ready"
    except Exception as e:
        checks["storage"] = f"unready: {str(e)}"
        is_ready = False

    # 3. Backup directory access
    try:
        backup_dir = settings.BACKUP_DIR
        os.makedirs(backup_dir, exist_ok=True)
        checks["backups"] = "ready"
    except Exception as e:
        checks["backups"] = f"unready: {str(e)}"
        is_ready = False

    status_code = 200 if is_ready else 503
    return JSONResponse(
        status_code=status_code,
        content={"status": "ready" if is_ready else "unready", "checks": checks}
    )

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
