import time
from typing import List, Optional, Dict, Any
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query, status, Response
from fastapi.responses import StreamingResponse
import io
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School
from app.models.student import Student, Guardian, StudentGuardian
from app.models.report import ReportLog, ScheduledReport
from app.schemas.report import (
    ReportLogOut,
    ReportLogCreate,
    ScheduledReportOut,
    ScheduledReportCreate,
    ScheduledReportUpdate,
    ExecutiveAnalyticsOut,
    Student360AnalyticsOut,
    AcademicReportDataset,
    AttendanceReportDataset,
    FinancialReportDataset
)
from app.services.analytics_service import AnalyticsService
from app.services.export_service import ExportService


router = APIRouter()


# ------------------------------------------------------------------------------
# Authorization Helpers
# ------------------------------------------------------------------------------

def _get_user_roles(user: User) -> List[str]:
    if not user.user_roles:
        return []
    return [ur.role.slug for ur in user.user_roles if ur.role]


def _resolve_student_access(db: Session, current_user: User, student_id: int) -> Student:
    """Enforce ownership and guardian checks for Student 360 view."""
    roles = _get_user_roles(current_user)
    target = db.query(Student).filter(
        Student.id == student_id,
        Student.school_id == current_user.school_id
    ).first()
    if not target:
        raise HTTPException(status_code=404, detail="Student not found")

    is_admin_or_staff = any(r in ["super_admin", "school_admin", "principal", "teacher"] for r in roles)
    
    if not is_admin_or_staff:
        # If student role, must be own profile
        if "student" in roles:
            if target.user_id != current_user.id:
                raise HTTPException(status_code=403, detail="Access denied: You can only view your own student analytics")
        # If parent role, verify guardian link
        elif "parent" in roles:
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id).first()
            if not guardian:
                raise HTTPException(status_code=403, detail="No guardian profile found for current user")
            is_linked = db.query(StudentGuardian).filter(
                StudentGuardian.guardian_id == guardian.id,
                StudentGuardian.student_id == student_id
            ).first()
            if not is_linked:
                raise HTTPException(status_code=403, detail="Unauthorized: This student is not linked to your parent account")
        else:
            raise HTTPException(status_code=403, detail="Insufficient permissions to access Student 360 profile")

    return target


# ------------------------------------------------------------------------------
# Executive Dashboard Analytics
# ------------------------------------------------------------------------------

@router.get("/executive", response_model=ExecutiveAnalyticsOut)
def get_executive_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns multi-dimensional executive dashboard analytics across all modules
    including Student, Staff, Attendance, Financial Reconciliation, Academic Averages,
    and Phase 8 operational metrics.
    """
    school_id = current_user.school_id or 1
    return AnalyticsService.get_executive_analytics(db=db, school_id=school_id)


# ------------------------------------------------------------------------------
# Student 360 Profile Analytics
# ------------------------------------------------------------------------------

@router.get("/student/{student_id}", response_model=Student360AnalyticsOut)
def get_student_360_analytics(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Returns comprehensive 360° analytics for an individual student:
    attendance trends, academic trajectory, recent exam scores, homework completion,
    financial standing (role-restricted), and transport/hostel/library allocations.
    """
    _resolve_student_access(db, current_user, student_id)
    roles = _get_user_roles(current_user)
    
    # Financial summary is hidden from basic student users if desired, or visible to parents/admins
    include_fin = any(r in ["super_admin", "school_admin", "principal", "accountant", "parent"] for r in roles)
    school_id = current_user.school_id or 1
    
    try:
        return AnalyticsService.get_student_360_analytics(
            db=db,
            school_id=school_id,
            student_id=student_id,
            include_financial=include_fin
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ------------------------------------------------------------------------------
# Specialized Domain Reports
# ------------------------------------------------------------------------------

@router.get("/academic", response_model=AcademicReportDataset)
def get_academic_report(
    class_id: Optional[int] = Query(None, description="Filter by class ID"),
    exam_id: Optional[int] = Query(None, description="Filter by examination ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get aggregated academic performance, subject breakdowns, top performers, and attention list."""
    school_id = current_user.school_id or 1
    return AnalyticsService.get_academic_report(db, school_id=school_id, class_id=class_id, exam_id=exam_id)


@router.get("/attendance", response_model=AttendanceReportDataset)
def get_attendance_report(
    start_date: Optional[date] = Query(None, description="Report start date"),
    end_date: Optional[date] = Query(None, description="Report end date"),
    class_id: Optional[int] = Query(None, description="Filter by class ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get aggregated attendance rates, class-level summaries, and chronic absenteeism lists."""
    school_id = current_user.school_id or 1
    return AnalyticsService.get_attendance_report(
        db,
        school_id=school_id,
        start_date=start_date,
        end_date=end_date,
        class_id=class_id
    )


@router.get("/finance", response_model=FinancialReportDataset)
def get_financial_report(
    start_date: Optional[date] = Query(None, description="Filter transactions after date"),
    end_date: Optional[date] = Query(None, description="Filter transactions before date"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get financial reconciliation audit report excluding cancelled invoices and deducting approved refunds."""
    roles = _get_user_roles(current_user)
    if not any(r in ["super_admin", "school_admin", "principal", "accountant"] for r in roles):
        raise HTTPException(status_code=403, detail="Access denied: Financial reports require administrative privileges")
    
    school_id = current_user.school_id or 1
    return AnalyticsService.get_financial_report(
        db,
        school_id=school_id,
        start_date=start_date,
        end_date=end_date
    )


@router.get("/modules")
def get_modules_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get high-level summary for Phase 8 Transport, Library, Hostel, and Inventory modules."""
    school_id = current_user.school_id or 1
    exec_data = AnalyticsService.get_executive_analytics(db=db, school_id=school_id)
    return {
        "school_id": school_id,
        "generated_at": datetime.utcnow(),
        "modules": exec_data.modules
    }


# ------------------------------------------------------------------------------
# Universal Data Exports (Excel, PDF, CSV)
# ------------------------------------------------------------------------------

@router.get("/export")
def export_report_dataset(
    report_type: str = Query(..., description="Report type: students, staff, attendance, finance, invoices, academics, inventory, library, transport, hostel"),
    format: str = Query("csv", description="File format: csv, xlsx, pdf"),
    class_id: Optional[int] = Query(None, description="Optional class ID filter"),
    start_date: Optional[date] = Query(None, description="Optional start date"),
    end_date: Optional[date] = Query(None, description="Optional end date"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Universal export endpoint supporting native Excel (.xlsx), professional PDF (.pdf),
    and formula-injection-safe CSV (.csv) exports.
    Automatically logs export execution to the institutional audit log.
    """
    start_time = time.time()
    school_id = current_user.school_id or 1
    school = db.query(School).filter(School.id == school_id).first()
    school_name = school.name if school else "Delhi Public International School"

    filters = {
        "class_id": class_id,
        "start_date": start_date,
        "end_date": end_date
    }

    # Extract dataset
    title, headers, rows = AnalyticsService.get_export_dataset(
        db=db,
        school_id=school_id,
        report_type=report_type,
        filters=filters
    )

    fmt = format.lower().strip()
    timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
    clean_type = report_type.lower().replace(" ", "_")

    if fmt in ["xlsx", "excel"]:
        filename = f"{clean_type}_report_{timestamp_str}.xlsx"
        sheets_data = {
            "Report Data": {
                "headers": headers,
                "rows": rows
            }
        }
        content_bytes = ExportService.generate_excel(
            sheets=sheets_data,
            title=title,
            school_name=school_name
        )
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    elif fmt in ["pdf"]:
        filename = f"{clean_type}_report_{timestamp_str}.pdf"
        content_bytes = ExportService.generate_pdf(
            title=title,
            headers=headers,
            rows=rows,
            school_name=school_name,
            subtitle=f"Filtered Records: {len(rows)}"
        )
        media_type = "application/pdf"

    else:
        # Default CSV
        filename = f"{clean_type}_report_{timestamp_str}.csv"
        content_bytes = ExportService.generate_csv(headers=headers, rows=rows)
        media_type = "text/csv; charset=utf-8"

    # Execution time
    execution_time_ms = int((time.time() - start_time) * 1000)

    # Record ReportLog entry
    user_name = f"{current_user.first_name or ''} {current_user.last_name or ''}".strip() or current_user.username
    log_entry = ReportLog(
        school_id=school_id,
        report_type=report_type,
        title=title,
        export_format=fmt.upper(),
        parameters=f"class_id={class_id};start={start_date};end={end_date}",
        record_count=len(rows),
        file_name=filename,
        generated_by_id=current_user.id,
        generated_by_name=user_name,
        execution_time_ms=execution_time_ms
    )
    db.add(log_entry)
    db.commit()

    headers_resp = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Access-Control-Expose-Headers": "Content-Disposition"
    }

    return Response(
        content=content_bytes,
        media_type=media_type,
        headers=headers_resp
    )


# ------------------------------------------------------------------------------
# Report Audit Trail / Export History
# ------------------------------------------------------------------------------

@router.get("/history", response_model=List[ReportLogOut])
def get_report_history(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Retrieve audit history of previously exported reports."""
    school_id = current_user.school_id or 1
    logs = db.query(ReportLog).filter(
        ReportLog.school_id == school_id
    ).order_by(desc(ReportLog.created_at)).limit(limit).all()
    return logs


# ------------------------------------------------------------------------------
# Scheduled Reports CRUD
# ------------------------------------------------------------------------------

@router.get("/scheduled", response_model=List[ScheduledReportOut])
def get_scheduled_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List recurring scheduled report jobs configured for the institution."""
    school_id = current_user.school_id or 1
    return db.query(ScheduledReport).filter(
        ScheduledReport.school_id == school_id
    ).order_by(desc(ScheduledReport.created_at)).all()


@router.post("/scheduled", response_model=ScheduledReportOut, status_code=status.HTTP_201_CREATED)
def create_scheduled_report(
    data: ScheduledReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create a new recurring scheduled report definition."""
    school_id = current_user.school_id or 1
    item = ScheduledReport(
        school_id=school_id,
        title=data.title,
        report_type=data.report_type,
        frequency=data.frequency,
        export_format=data.export_format,
        recipient_role=data.recipient_role,
        recipient_emails=data.recipient_emails,
        filters=data.filters,
        is_active=data.is_active,
        created_by_id=current_user.id
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.patch("/scheduled/{report_id}/toggle", response_model=ScheduledReportOut)
def toggle_scheduled_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Toggle whether a recurring scheduled report is active or paused."""
    school_id = current_user.school_id or 1
    item = db.query(ScheduledReport).filter(
        ScheduledReport.id == report_id,
        ScheduledReport.school_id == school_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    
    item.is_active = not item.is_active
    db.commit()
    db.refresh(item)
    return item


@router.delete("/scheduled/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scheduled_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete a scheduled report configuration."""
    school_id = current_user.school_id or 1
    item = db.query(ScheduledReport).filter(
        ScheduledReport.id == report_id,
        ScheduledReport.school_id == school_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Scheduled report not found")
    
    db.delete(item)
    db.commit()
    return None

