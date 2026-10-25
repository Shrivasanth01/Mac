from sqlalchemy.orm import Session
from typing import Optional, Any, Dict
from app.models.audit import AuditLog
from app.models.user import User

def log_activity(
    db: Session,
    action: str,
    user: Optional[User] = None,
    school_id: Optional[int] = None,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> AuditLog:
    target_school_id = school_id
    target_user_id = None
    
    if user:
        target_user_id = user.id
        if not target_school_id:
            target_school_id = user.school_id

    audit_entry = AuditLog(
        school_id=target_school_id,
        user_id=target_user_id,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details=details or {},
        ip_address=ip_address,
        user_agent=user_agent
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(audit_entry)
    return audit_entry
