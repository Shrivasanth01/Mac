from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import date
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import Class, Section
from app.models.attendance import StudentAttendance, StaffAttendance
from app.models.school import SchoolSetting
from app.schemas.attendance import (
    StudentAttendanceSheetOut,
    StudentAttendanceSheetItem,
    BulkStudentAttendanceRequest,
    LowAttendanceAlert
)
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("/students", response_model=StudentAttendanceSheetOut)
def get_student_attendance_sheet(
    class_id: int,
    section_id: int,
    target_date: date = Query(default_factory=date.today),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    
    cls_obj = db.query(Class).filter(Class.id == class_id).first()
    sec_obj = db.query(Section).filter(Section.id == section_id).first()
    if not cls_obj or not sec_obj:
        raise HTTPException(status_code=404, detail="Class or Section not found")

    students = (
        db.query(Student)
        .filter(
            Student.class_id == class_id,
            Student.section_id == section_id,
            Student.status == "Active",
            Student.is_deleted == False
        )
        .order_by(Student.roll_number.asc().nullslast(), Student.first_name.asc())
        .all()
    )

    # Fetch existing records for this date
    existing_records = {
        att.student_id: att
        for att in db.query(StudentAttendance).filter(
            StudentAttendance.class_id == class_id,
            StudentAttendance.section_id == section_id,
            StudentAttendance.date == target_date
        ).all()
    }

    sheet_items = []
    p_cnt = 0
    a_cnt = 0
    l_cnt = 0
    lv_cnt = 0

    for st in students:
        rec = existing_records.get(st.id)
        current_status = rec.status if rec else "Present"
        remarks = rec.remarks if rec else None

        if current_status == "Present":
            p_cnt += 1
        elif current_status == "Absent":
            a_cnt += 1
        elif current_status == "Late":
            l_cnt += 1
        elif current_status == "Leave":
            lv_cnt += 1

        sheet_items.append(
            StudentAttendanceSheetItem(
                student_id=st.id,
                student_code=st.student_id,
                full_name=st.full_name,
                roll_number=st.roll_number,
                status=current_status,
                remarks=remarks
            )
        )

    total = len(students)
    pct = round((p_cnt / total * 100), 1) if total > 0 else 100.0

    return StudentAttendanceSheetOut(
        date=target_date,
        class_id=class_id,
        class_name=cls_obj.name,
        section_id=section_id,
        section_name=sec_obj.name,
        total_students=total,
        present_count=p_cnt,
        absent_count=a_cnt,
        late_count=l_cnt,
        leave_count=lv_cnt,
        attendance_percentage=pct,
        records=sheet_items
    )


@router.post("/students/bulk")
def save_student_attendance(
    req: BulkStudentAttendanceRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    for rec in req.records:
        existing = db.query(StudentAttendance).filter(
            StudentAttendance.student_id == rec.student_id,
            StudentAttendance.date == req.date
        ).first()

        if existing:
            existing.status = rec.status
            existing.remarks = rec.remarks
            existing.marked_by_id = current_user.id
        else:
            new_att = StudentAttendance(
                school_id=school_id,
                student_id=rec.student_id,
                class_id=req.class_id,
                section_id=req.section_id,
                date=req.date,
                status=rec.status,
                remarks=rec.remarks,
                marked_by_id=current_user.id
            )
            db.add(new_att)

    db.commit()

    cls_obj = db.query(Class).filter(Class.id == req.class_id).first()
    sec_obj = db.query(Section).filter(Section.id == req.section_id).first()

    log_activity(
        db=db,
        user=current_user,
        action="ATTENDANCE_RECORDED",
        entity_type="Attendance",
        entity_id=f"{req.class_id}-{req.section_id}-{req.date}",
        details={
            "class": cls_obj.name if cls_obj else "",
            "section": sec_obj.name if sec_obj else "",
            "date": str(req.date),
            "records_marked": len(req.records)
        }
    )

    return {"message": "Attendance sheet successfully recorded", "count": len(req.records)}


@router.get("/low-attendance-alerts", response_model=List[LowAttendanceAlert])
def get_low_attendance_alerts(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    settings = db.query(SchoolSetting).filter(SchoolSetting.school_id == school_id).first()
    min_pct = settings.min_attendance_percentage if settings else 75

    students = (
        db.query(Student)
        .options(
            joinedload(Student.class_obj),
            joinedload(Student.section_obj),
            joinedload(Student.guardian_links).joinedload(StudentGuardian.guardian)
        )
        .filter(Student.school_id == school_id, Student.status == "Active", Student.is_deleted == False)
        .all()
    )

    alerts = []
    for st in students:
        total_days = db.query(StudentAttendance).filter(StudentAttendance.student_id == st.id).count()
        if total_days >= 3: # Only alert if at least 3 days recorded
            present_days = db.query(StudentAttendance).filter(
                StudentAttendance.student_id == st.id,
                StudentAttendance.status.in_(["Present", "Late"])
            ).count()
            pct = round((present_days / total_days * 100), 1)
            if pct < min_pct:
                parent_phone = None
                if st.guardian_links and st.guardian_links[0].guardian:
                    parent_phone = st.guardian_links[0].guardian.phone

                alerts.append(
                    LowAttendanceAlert(
                        student_id=st.id,
                        student_code=st.student_id,
                        full_name=st.full_name,
                        class_name=st.class_obj.name if st.class_obj else "Class",
                        section_name=st.section_obj.name if st.section_obj else None,
                        total_working_days=total_days,
                        days_present=present_days,
                        attendance_percentage=pct,
                        parent_phone=parent_phone
                    )
                )

    return alerts
