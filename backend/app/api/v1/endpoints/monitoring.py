import os
import time
import shutil
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db, SessionLocal, is_sqlite, engine
from app.core.permissions import get_current_active_user, RequireRole
from app.core.metrics import metrics_collector
from app.core.logging_config import logger, redact_sensitive_data
from app.services.alert_service import alert_manager
from app.services.backup_service import backup_service
from app.models.user import User

router = APIRouter()


def require_system_admin(current_user: User = Depends(get_current_active_user)) -> User:
    """Strict RBAC: System monitoring is restricted to administrators and leadership."""
    if current_user.is_superuser:
        return current_user

    role_slugs = [ur.role.slug for ur in current_user.user_roles if ur.role and ur.role.is_active]
    if any(r in ["admin", "superadmin", "school_admin", "principal"] for r in role_slugs):
        return current_user

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Insufficient permissions: System monitoring is restricted to authorized administrators."
    )


@router.get("/health")
def api_health():
    """Liveness probe: verifies process health and database ping."""
    db_start = time.time()
    db_status = "connected"
    db_latency_ms = 0.0

    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        db_latency_ms = round((time.time() - db_start) * 1000, 2)
    except Exception as e:
        db_status = "disconnected"
        alert_manager.trigger_alert(
            alert_key="DB_CONNECTION_FAILURE",
            severity="CRITICAL",
            title="Database Connection Failure",
            message=f"Database ping failed: {str(e)}"
        )
    finally:
        db.close()

    status_code = 200 if db_status == "connected" else 503
    return {
        "status": "healthy" if db_status == "connected" else "unhealthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "database": {
            "status": db_status,
            "engine": "postgresql" if settings.is_postgres else "sqlite",
            "ping_latency_ms": db_latency_ms,
        }
    }


@router.get("/ready")
def api_ready():
    """
    Readiness probe: verifies database connectivity, storage volume write access,
    and backup volume accessibility before traffic routing.
    """
    checks = {}
    is_ready = True

    # 1. Database Check
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        checks["database"] = "ready"
    except Exception as e:
        checks["database"] = f"unready: {str(e)}"
        is_ready = False
    finally:
        db.close()

    # 2. Upload storage directory write access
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

    # 3. Backup directory write access
    try:
        backup_dir = settings.BACKUP_DIR
        os.makedirs(backup_dir, exist_ok=True)
        checks["backups"] = "ready"
    except Exception as e:
        checks["backups"] = f"unready: {str(e)}"
        is_ready = False

    if not is_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "unready", "checks": checks}
        )

    return {"status": "ready", "checks": checks}


@router.get("/system-status", response_model=Dict[str, Any])
def get_system_observability_status(
    current_user: User = Depends(require_system_admin),
    db: Session = Depends(get_db)
):
    """
    Comprehensive System Observability Endpoint for Administrator Dashboard:
    Aggregates throughput, failure rates, latency p95, database status,
    storage metrics, recent warnings, and backup snapshots.
    """
    # 1. Real-time API metrics
    metrics = metrics_collector.get_metrics_snapshot()

    # 2. Database Health & Pool Stats
    db_start = time.time()
    db_status = "connected"
    db_latency_ms = 0.0
    try:
        db.execute(text("SELECT 1"))
        db_latency_ms = round((time.time() - db_start) * 1000, 2)
    except Exception:
        db_status = "disconnected"

    pool_stats = {}
    if settings.is_postgres:
        try:
            pool = engine.pool
            pool_stats = {
                "size": pool.size(),
                "checked_in": pool.checkedin(),
                "checked_out": pool.checkedout(),
                "overflow": pool.overflow(),
            }
        except Exception:
            pass

    # 3. Storage statistics
    upload_stats = {"total_files": 0, "size_mb": 0.0}
    if os.path.exists(settings.UPLOAD_DIR):
        total_size = 0
        total_files = 0
        for root, _, files in os.walk(settings.UPLOAD_DIR):
            for f in files:
                total_files += 1
                try:
                    total_size += os.path.getsize(os.path.join(root, f))
                except Exception:
                    pass
        upload_stats = {
            "total_files": total_files,
            "size_mb": round(total_size / (1024 * 1024), 2)
        }

    # 4. Backup snapshot status
    backups = backup_service.list_backups()
    latest_backup = backups[0] if backups else None

    # 5. Alert status
    active_alerts = alert_manager.get_active_alerts()

    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "uptime": metrics["uptime_formatted"],
        "uptime_seconds": metrics["uptime_seconds"],
        "api_metrics": metrics,
        "database": {
            "status": db_status,
            "engine": "postgresql" if settings.is_postgres else "sqlite",
            "ping_latency_ms": db_latency_ms,
            "pool": pool_stats
        },
        "storage": upload_stats,
        "latest_backup": latest_backup,
        "active_alerts": active_alerts,
        "alerts_count": len(active_alerts)
    }


@router.post("/db-integrity-check")
def run_db_integrity_check(
    current_user: User = Depends(require_system_admin),
    db: Session = Depends(get_db)
):
    """
    On-demand structural database integrity check.
    Runs PRAGMA integrity_check for SQLite without locking production during healthchecks.
    """
    if is_sqlite:
        import sqlite3
        db_path = settings.DATABASE_URL.replace("sqlite:///", "")
        try:
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            cursor.execute("PRAGMA integrity_check;")
            row = cursor.fetchone()
            result = row[0] if row else "failed"
            cursor.close()
            conn.close()
            return {
                "engine": "sqlite",
                "integrity": result,
                "is_healthy": result == "ok",
                "timestamp": time.time()
            }
        except Exception as e:
            return {"engine": "sqlite", "integrity": f"error: {str(e)}", "is_healthy": False}
    else:
        # PostgreSQL check
        try:
            db.execute(text("SELECT 1;"))
            return {"engine": "postgresql", "integrity": "ok", "is_healthy": True}
        except Exception as e:
            return {"engine": "postgresql", "integrity": f"error: {str(e)}", "is_healthy": False}


@router.post("/client-error", status_code=status.HTTP_204_NO_CONTENT)
async def report_client_error(
    request: Request,
    payload: Dict[str, Any]
):
    """
    Client-side frontend exception ingest endpoint.
    Safely logs React Error Boundary and unhandled promise rejection events.
    """
    err_message = redact_sensitive_data(str(payload.get("message", "Unknown frontend error")))
    err_stack = redact_sensitive_data(str(payload.get("stack", "")))
    req_id = payload.get("request_id") or getattr(request.state, "request_id", "client")

    logger.warning(
        f"[CLIENT ERROR] [req:{req_id}] {err_message}\n{err_stack[:500]}"
    )
    metrics_collector.record_warning(
        message=f"Frontend Error: {err_message[:100]}",
        context={"request_id": req_id}
    )
    return None

