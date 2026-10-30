from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from app.core.database import get_db
from app.core.permissions import get_current_active_user
from app.models.user import User
from app.services.backup_service import backup_service
from app.services.audit_service import log_activity

router = APIRouter()


def require_system_admin(current_user: User = Depends(get_current_active_user)) -> User:
    """Enforce strict RBAC: only superusers or administrative leaders can manage backups."""
    if current_user.is_superuser:
        return current_user

    role_slugs = [ur.role.slug for ur in current_user.user_roles if ur.role and ur.role.is_active]
    if "admin" in role_slugs or "superadmin" in role_slugs:
        return current_user

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Insufficient privileges: Backup operations require administrative authority."
    )


@router.post("", response_model=Dict[str, Any])
def create_database_backup(
    current_user: User = Depends(require_system_admin),
    db: Session = Depends(get_db)
):
    """
    Trigger an online, transactional database backup.
    Creates a timestamped snapshot, verifies page structures, calculates SHA-256,
    and records an audit entry.
    """
    try:
        result = backup_service.create_backup(
            backup_type="manual",
            triggered_by=current_user.username
        )
        
        log_activity(
            db=db,
            user=current_user,
            action="BACKUP_DATABASE_CREATED",
            details={
                "filename": result.get("filename"),
                "sha256": result.get("sha256"),
                "file_size_mb": result.get("file_size_mb")
            }
        )
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Backup creation failed: {str(e)}"
        )


@router.get("", response_model=List[Dict[str, Any]])
def list_database_backups(
    current_user: User = Depends(require_system_admin)
):
    """List all available database snapshots with size and integrity metadata."""
    return backup_service.list_backups()


@router.post("/{filename}/verify", response_model=Dict[str, Any])
def verify_backup(
    filename: str,
    current_user: User = Depends(require_system_admin),
    db: Session = Depends(get_db)
):
    """Verify cryptographic SHA-256 checksum and page integrity for a specific backup."""
    result = backup_service.verify_backup_integrity(filename)
    
    log_activity(
        db=db,
        user=current_user,
        action="BACKUP_INTEGRITY_VERIFIED",
        details={
            "filename": filename,
            "is_valid": result.get("is_valid"),
            "integrity_check": result.get("integrity_check")
        }
    )
    return result


@router.post("/{filename}/simulate-restore", response_model=Dict[str, Any])
def simulate_restore(
    filename: str,
    current_user: User = Depends(require_system_admin),
    db: Session = Depends(get_db)
):
    """
    Safely simulate database restoration in an isolated sandbox.
    Verifies that all tables, foreign keys, and records load cleanly without touching
    active production data.
    """
    result = backup_service.simulate_restore(filename)
    
    log_activity(
        db=db,
        user=current_user,
        action="BACKUP_RESTORE_SIMULATED",
        details={
            "filename": filename,
            "success": result.get("success"),
            "status": result.get("status")
        }
    )
    return result

