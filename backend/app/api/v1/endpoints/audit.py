from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import RequireRole
from app.models.user import User
from app.models.audit import AuditLog
from app.schemas.audit import AuditLogOut

router = APIRouter()

@router.get("/logs", response_model=List[AuditLogOut])
def list_audit_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    query = (
        db.query(AuditLog)
        .options(joinedload(AuditLog.user))
        .order_by(AuditLog.created_at.desc())
    )
    
    if current_user.school_id and not current_user.is_superuser:
        query = query.filter((AuditLog.school_id == current_user.school_id) | (AuditLog.school_id == None))
        
    if action:
        query = query.filter(AuditLog.action == action)
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
        
    logs = query.offset(skip).limit(limit).all()
    
    return [
        AuditLogOut(
            id=a.id,
            school_id=a.school_id,
            user_id=a.user_id,
            user_name=a.user.full_name if a.user else "System",
            action=a.action,
            entity_type=a.entity_type,
            entity_id=a.entity_id,
            details=a.details,
            ip_address=a.ip_address,
            user_agent=a.user_agent,
            created_at=a.created_at
        )
        for a in logs
    ]
