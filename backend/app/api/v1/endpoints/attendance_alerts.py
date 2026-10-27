from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.attendance import AttendanceAlert
from app.models.student import Student
from app.schemas.attendance import (
    AttendanceAlertOut,
    AttendanceAlertAcknowledgeRequest,
    AttendanceAlertResolveRequest
)
from app.services.audit_service import log_activity

router = APIRouter()

def _to_alert_out(alert: AttendanceAlert) -> AttendanceAlertOut:
    return AttendanceAlertOut(
        id=alert.id,
        school_id=alert.school_id,
        student_id=alert.student_id,
        student_code=alert.student.student_id if alert.student else "",
        student_name=alert.student.full_name if alert.student else "Student",
        class_name=alert.class_obj.name if alert.class_obj else "Class",
        section_name=alert.section_obj.name if alert.section_obj else "Section",
        consecutive_absences=alert.consecutive_absences,
        last_attendance_date=alert.last_attendance_date,
        status=alert.status,
        notes=alert.notes,
        acknowledged_by_name=alert.acknowledged_by.full_name if alert.acknowledged_by else None,
        acknowledged_at=alert.acknowledged_at,
        resolved_by_name=alert.resolved_by.full_name if alert.resolved_by else None,
        resolved_at=alert.resolved_at,
        created_at=alert.created_at
    )

@router.get("", response_model=List[AttendanceAlertOut])
def list_attendance_alerts(
    status: Optional[str] = None,
    class_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(AttendanceAlert)
        .options(
            joinedload(AttendanceAlert.student),
            joinedload(AttendanceAlert.class_obj),
            joinedload(AttendanceAlert.section_obj),
            joinedload(AttendanceAlert.acknowledged_by),
            joinedload(AttendanceAlert.resolved_by)
        )
        .filter(AttendanceAlert.school_id == school_id)
    )

    if status and status != "all":
        query = query.filter(AttendanceAlert.status == status)
    if class_id:
        query = query.filter(AttendanceAlert.class_id == class_id)

    alerts = query.order_by(AttendanceAlert.created_at.desc()).all()
    return [_to_alert_out(a) for a in alerts]


@router.post("/{alert_id}/acknowledge", response_model=AttendanceAlertOut)
def acknowledge_attendance_alert(
    alert_id: int,
    data: AttendanceAlertAcknowledgeRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal", "vice_principal", "class_teacher", "teacher"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    alert = db.query(AttendanceAlert).filter(
        AttendanceAlert.id == alert_id,
        AttendanceAlert.school_id == school_id
    ).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Attendance alert not found")

    alert.status = "Acknowledged"
    alert.acknowledged_by_id = current_user.id
    alert.acknowledged_at = datetime.utcnow()
    if data.notes:
        alert.notes = f"{alert.notes or ''}\n[Acknowledged Note]: {data.notes}".strip()

    db.commit()
    db.refresh(alert)

    log_activity(
        db=db,
        user=current_user,
        action="ATTENDANCE_ALERT_ACKNOWLEDGED",
        entity_type="AttendanceAlert",
        entity_id=str(alert.id),
        details={"student_id": alert.student_id, "notes": data.notes}
    )

    return _to_alert_out(alert)


@router.post("/{alert_id}/resolve", response_model=AttendanceAlertOut)
def resolve_attendance_alert(
    alert_id: int,
    data: AttendanceAlertResolveRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal", "vice_principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    alert = db.query(AttendanceAlert).filter(
        AttendanceAlert.id == alert_id,
        AttendanceAlert.school_id == school_id
    ).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Attendance alert not found")

    if not data.resolution_notes or len(data.resolution_notes.strip()) < 3:
        raise HTTPException(status_code=400, detail="Resolution notes explaining the parent contact or action are required")

    alert.status = "Resolved"
    alert.resolved_by_id = current_user.id
    alert.resolved_at = datetime.utcnow()
    alert.notes = f"{alert.notes or ''}\n[Resolved Action]: {data.resolution_notes}".strip()

    db.commit()
    db.refresh(alert)

    log_activity(
        db=db,
        user=current_user,
        action="ATTENDANCE_ALERT_RESOLVED",
        entity_type="AttendanceAlert",
        entity_id=str(alert.id),
        details={"student_id": alert.student_id, "resolution": data.resolution_notes}
    )

    return _to_alert_out(alert)
