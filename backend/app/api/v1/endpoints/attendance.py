from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional, Dict, Any
from datetime import date, datetime, timedelta
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole, get_user_role_slugs
from app.models.user import User
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import Class, Section, StudentEnrollment
from app.models.attendance import (
    StudentAttendance,
    StaffAttendance,
    AttendanceCorrectionHistory,
    AttendanceAlert,
    AttendanceSetting
)
from app.models.school import SchoolSetting, AcademicYear
from app.models.teacher import Teacher
from app.schemas.attendance import (
    StudentAttendanceSheetOut,
    StudentAttendanceSheetItem,
    StudentAttendanceItemOut,
    BulkStudentAttendanceRequest,
    AttendanceCorrectionCreate,
    AttendanceCorrectionHistoryOut,
    AttendanceFinalizeRequest,
    AttendanceReopenRequest,
    StudentAttendanceHistoryOut,
    AttendanceAnalyticsOut,
    AttendanceClassBreakdown,
    AttendanceSectionBreakdown,
    LowAttendanceAlert
)
from app.services.audit_service import log_activity

router = APIRouter()

def calculate_percentage(present: int, late: int, half_day: int, total: int, excused: int = 0, exclude_excused: bool = False) -> float:
    """Documented Attendance Formula:
    Attendance % = ((Present + Late + (0.5 * Half Day)) / Denominator) * 100
    If exclude_excused is True, Denominator = Total - Excused, else Denominator = Total.
    """
    denominator = total - excused if exclude_excused else total
    if denominator <= 0:
        return 100.0
    weighted_present = present + late + (0.5 * half_day)
    return round((weighted_present / denominator) * 100.0, 1)

def _verify_teacher_section_authorization(user: User, class_id: int, section_id: int, db: Session):
    user_roles = get_user_role_slugs(user)
    # Admins and Principals can manage any class
    if any(r in ["super_admin", "school_admin", "principal", "vice_principal", "academic_coordinator"] for r in user_roles):
        return True

    # If teacher/class_teacher, verify section assignment
    teacher = db.query(Teacher).filter(Teacher.user_id == user.id, Teacher.is_deleted == False).first()
    if not teacher:
        raise HTTPException(status_code=403, detail="You do not have educator permissions to mark attendance for this section")

    sec = db.query(Section).filter(Section.id == section_id, Section.class_id == class_id).first()
    if sec and sec.class_teacher_id == teacher.id:
        return True

    # Check subject allocation
    from app.models.subject import ClassSubject, TeacherSubjectAllocation
    has_alloc = db.query(TeacherSubjectAllocation).filter(
        TeacherSubjectAllocation.teacher_id == teacher.id,
        TeacherSubjectAllocation.class_id == class_id,
        (TeacherSubjectAllocation.section_id == section_id) | (TeacherSubjectAllocation.section_id == None)
    ).first()
    if has_alloc:
        return True

    has_cs = db.query(ClassSubject).filter(
        ClassSubject.teacher_id == teacher.id,
        ClassSubject.class_id == class_id
    ).first()
    if has_cs:
        return True

    raise HTTPException(status_code=403, detail="Unauthorized: You are not assigned to teach or mentor this class/section.")


@router.get("", response_model=List[StudentAttendanceItemOut])
def list_attendance_records(
    date_val: Optional[date] = Query(None, alias="date"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    academic_year_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    student_id: Optional[int] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(StudentAttendance)
        .options(
            joinedload(StudentAttendance.student),
            joinedload(StudentAttendance.class_obj),
            joinedload(StudentAttendance.section_obj),
            joinedload(StudentAttendance.corrections).joinedload(AttendanceCorrectionHistory.updated_by)
        )
        .filter(StudentAttendance.school_id == school_id)
    )

    if date_val:
        query = query.filter(StudentAttendance.date == date_val)
    if start_date:
        query = query.filter(StudentAttendance.date >= start_date)
    if end_date:
        query = query.filter(StudentAttendance.date <= end_date)
    if academic_year_id:
        query = query.filter(StudentAttendance.academic_year_id == academic_year_id)
    if class_id:
        query = query.filter(StudentAttendance.class_id == class_id)
    if section_id:
        query = query.filter(StudentAttendance.section_id == section_id)
    if student_id:
        query = query.filter(StudentAttendance.student_id == student_id)
    if status_filter and status_filter != "all":
        query = query.filter(StudentAttendance.status.ilike(status_filter))

    records = query.order_by(StudentAttendance.date.desc()).limit(200).all()

    outs = []
    for r in records:
        corrections = [
            AttendanceCorrectionHistoryOut(
                id=c.id,
                attendance_id=c.attendance_id,
                previous_status=c.previous_status,
                new_status=c.new_status,
                reason=c.reason,
                updated_by_id=c.updated_by_id,
                updated_by_name=c.updated_by.full_name if c.updated_by else "Staff",
                created_at=c.created_at
            )
            for c in (r.corrections or [])
        ]
        outs.append(
            StudentAttendanceItemOut(
                id=r.id,
                school_id=r.school_id,
                student_id=r.student_id,
                student_name=r.student.full_name if r.student else "Student",
                student_code=r.student.student_id if r.student else "",
                roll_number=r.student.roll_number if r.student else None,
                class_id=r.class_id,
                class_name=r.class_obj.name if r.class_obj else "Class",
                section_id=r.section_id,
                section_name=r.section_obj.name if r.section_obj else "Section",
                date=r.date,
                status=r.status,
                remarks=r.remarks,
                marked_by_id=r.marked_by_id,
                is_finalized=r.is_finalized,
                finalized_at=r.finalized_at,
                corrections=corrections
            )
        )
    return outs


@router.get("/daily", response_model=StudentAttendanceSheetOut)
@router.get("/students", response_model=StudentAttendanceSheetOut)
def get_daily_attendance_sheet(
    class_id: int,
    section_id: int,
    target_date: Optional[date] = None,
    academic_year_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    target_date = target_date or date.today()
    school_id = current_user.school_id or 1
    cls_obj = db.query(Class).filter(Class.id == class_id, Class.school_id == school_id).first()
    sec_obj = db.query(Section).filter(Section.id == section_id, Section.class_id == class_id).first()
    if not cls_obj or not sec_obj:
        raise HTTPException(status_code=404, detail="Class or Section not found")

    student_query = (
        db.query(Student)
        .filter(
            Student.class_id == class_id,
            Student.section_id == section_id,
            Student.school_id == school_id,
            Student.status == "Active",
            Student.is_deleted == False
        )
    )
    students = student_query.order_by(Student.roll_number.asc().nullslast(), Student.first_name.asc()).all()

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
    exc_cnt = 0
    hd_cnt = 0
    is_sheet_finalized = False

    for st in students:
        rec = existing_records.get(st.id)
        current_status = rec.status if rec else "Present"
        remarks = rec.remarks if rec else None
        rec_id = rec.id if rec else None
        finalized = rec.is_finalized if rec else False
        if finalized:
            is_sheet_finalized = True

        st_norm = current_status.lower().replace("-", " ")
        if "present" in st_norm:
            p_cnt += 1
        elif "absent" in st_norm:
            a_cnt += 1
        elif "late" in st_norm:
            l_cnt += 1
        elif "excuse" in st_norm or "leave" in st_norm:
            exc_cnt += 1
        elif "half" in st_norm:
            hd_cnt += 1
        else:
            p_cnt += 1

        sheet_items.append(
            StudentAttendanceSheetItem(
                attendance_id=rec_id,
                student_id=st.id,
                student_code=st.student_id,
                full_name=st.full_name,
                roll_number=st.roll_number,
                status=current_status,
                remarks=remarks,
                is_finalized=finalized
            )
        )

    total = len(students)
    pct = calculate_percentage(present=p_cnt, late=l_cnt, half_day=hd_cnt, total=total, excused=exc_cnt)

    return StudentAttendanceSheetOut(
        date=target_date,
        class_id=class_id,
        class_name=cls_obj.name,
        section_id=section_id,
        section_name=sec_obj.name,
        academic_year_id=academic_year_id,
        total_students=total,
        present_count=p_cnt,
        absent_count=a_cnt,
        late_count=l_cnt,
        excused_count=exc_cnt,
        half_day_count=hd_cnt,
        leave_count=exc_cnt,
        attendance_percentage=pct,
        is_finalized=is_sheet_finalized,
        records=sheet_items
    )


@router.post("/bulk")
@router.post("/students/bulk")
def save_bulk_student_attendance(
    req: BulkStudentAttendanceRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    _verify_teacher_section_authorization(current_user, req.class_id, req.section_id, db)

    first_existing = db.query(StudentAttendance).filter(
        StudentAttendance.class_id == req.class_id,
        StudentAttendance.section_id == req.section_id,
        StudentAttendance.date == req.date
    ).first()

    user_roles = get_user_role_slugs(current_user)
    is_admin = any(r in ["super_admin", "school_admin", "principal"] for r in user_roles)
    if first_existing and first_existing.is_finalized and not is_admin:
        raise HTTPException(
            status_code=400,
            detail="This attendance sheet is finalized and locked. Please request an administrator or principal to reopen it."
        )

    saved_count = 0
    try:
        for rec in req.records:
            st = db.query(Student).filter(
                Student.id == rec.student_id,
                Student.school_id == school_id,
                Student.is_deleted == False
            ).first()
            if not st:
                continue

            existing = db.query(StudentAttendance).filter(
                StudentAttendance.student_id == rec.student_id,
                StudentAttendance.date == req.date
            ).first()

            if existing:
                existing.status = rec.status
                existing.remarks = rec.remarks
                existing.marked_by_id = current_user.id
                if req.academic_year_id:
                    existing.academic_year_id = req.academic_year_id
            else:
                new_att = StudentAttendance(
                    school_id=school_id,
                    student_id=rec.student_id,
                    class_id=req.class_id,
                    section_id=req.section_id,
                    academic_year_id=req.academic_year_id,
                    date=req.date,
                    status=rec.status,
                    remarks=rec.remarks,
                    marked_by_id=current_user.id
                )
                db.add(new_att)
            saved_count += 1

        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database error during attendance submission: {str(e)}")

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
            "records_marked": saved_count
        }
    )

    _check_and_generate_consecutive_absence_alerts(school_id, req.class_id, req.section_id, req.date, db)

    # Phase 7: Automatic Event-Based Absence Notification
    try:
        from app.services.notification_service import notify_attendance_absent
        class_name_str = f"{cls_obj.name if cls_obj else 'Class'} {sec_obj.name if sec_obj else ''}".strip()
        for rec in req.records:
            if getattr(rec, "status", None) == "Absent":
                student_obj = db.query(Student).filter(Student.id == rec.student_id).first()
                if student_obj:
                    s_name = f"{student_obj.first_name} {student_obj.last_name}"
                    notify_attendance_absent(
                        db=db,
                        school_id=school_id,
                        student_id=rec.student_id,
                        student_name=s_name,
                        class_name=class_name_str,
                        att_date=str(req.date),
                    )
    except Exception as err:
        logger.warning(f"Failed to dispatch absence notifications safely: {err}")

    return {
        "message": f"Attendance sheet for {cls_obj.name if cls_obj else 'Class'} {sec_obj.name if sec_obj else ''} successfully recorded",
        "count": saved_count
    }


def _check_and_generate_consecutive_absence_alerts(school_id: int, class_id: int, section_id: int, target_date: date, db: Session):
    try:
        students = db.query(Student).filter(
            Student.class_id == class_id,
            Student.section_id == section_id,
            Student.school_id == school_id,
            Student.status == "Active",
            Student.is_deleted == False
        ).all()

        for st in students:
            recent_atts = (
                db.query(StudentAttendance)
                .filter(StudentAttendance.student_id == st.id)
                .order_by(StudentAttendance.date.desc())
                .limit(3)
                .all()
            )
            if len(recent_atts) >= 3 and all(a.status == "Absent" for a in recent_atts):
                existing_alert = db.query(AttendanceAlert).filter(
                    AttendanceAlert.school_id == school_id,
                    AttendanceAlert.student_id == st.id,
                    AttendanceAlert.status.in_(["Pending", "Acknowledged"])
                ).first()

                if not existing_alert:
                    alert = AttendanceAlert(
                        school_id=school_id,
                        student_id=st.id,
                        class_id=class_id,
                        section_id=section_id,
                        consecutive_absences=len(recent_atts),
                        last_attendance_date=recent_atts[0].date,
                        status="Pending",
                        notes=f"Student {st.full_name} has been absent for {len(recent_atts)} consecutive recorded days."
                    )
                    db.add(alert)
                    db.commit()
    except Exception:
        pass


@router.post("/finalize")
def finalize_attendance(
    req: AttendanceFinalizeRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    records = db.query(StudentAttendance).filter(
        StudentAttendance.school_id == school_id,
        StudentAttendance.class_id == req.class_id,
        StudentAttendance.section_id == req.section_id,
        StudentAttendance.date == req.date
    ).all()

    if not records:
        raise HTTPException(status_code=404, detail="No attendance records found for this section on the specified date to finalize")

    for r in records:
        r.is_finalized = True
        r.finalized_by_id = current_user.id
        r.finalized_at = datetime.utcnow()

    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="ATTENDANCE_FINALIZED",
        entity_type="Attendance",
        entity_id=f"{req.class_id}-{req.section_id}-{req.date}",
        details={"records_locked": len(records), "notes": req.notes}
    )

    return {"message": "Attendance successfully finalized and locked", "records_locked": len(records)}


@router.post("/reopen")
def reopen_attendance(
    req: AttendanceReopenRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    if not req.reason or len(req.reason.strip()) < 5:
        raise HTTPException(status_code=400, detail="A clear reason is required to reopen finalized attendance")

    records = db.query(StudentAttendance).filter(
        StudentAttendance.school_id == school_id,
        StudentAttendance.class_id == req.class_id,
        StudentAttendance.section_id == req.section_id,
        StudentAttendance.date == req.date
    ).all()

    if not records:
        raise HTTPException(status_code=404, detail="No attendance records found for this section on the specified date")

    for r in records:
        r.is_finalized = False
        r.finalized_by_id = None
        r.finalized_at = None

    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="ATTENDANCE_REOPENED",
        entity_type="Attendance",
        entity_id=f"{req.class_id}-{req.section_id}-{req.date}",
        details={"records_unlocked": len(records), "reason": req.reason}
    )

    return {"message": "Attendance reopened for modifications", "records_unlocked": len(records)}


@router.get("/students/{student_id}/history", response_model=StudentAttendanceHistoryOut)
def get_student_attendance_history(
    student_id: int,
    academic_year_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    st = db.query(Student).filter(Student.id == student_id, Student.school_id == school_id).first()
    if not st:
        raise HTTPException(status_code=404, detail="Student not found")

    query = db.query(StudentAttendance).filter(StudentAttendance.student_id == student_id)
    if academic_year_id:
        query = query.filter(StudentAttendance.academic_year_id == academic_year_id)

    records = query.order_by(StudentAttendance.date.desc()).all()

    p_cnt = 0
    a_cnt = 0
    l_cnt = 0
    exc_cnt = 0
    hd_cnt = 0
    history_list = []

    for r in records:
        st_norm = r.status.lower()
        if "present" in st_norm:
            p_cnt += 1
        elif "absent" in st_norm:
            a_cnt += 1
        elif "late" in st_norm:
            l_cnt += 1
        elif "excuse" in st_norm or "leave" in st_norm:
            exc_cnt += 1
        elif "half" in st_norm:
            hd_cnt += 1

        history_list.append({
            "id": r.id,
            "date": str(r.date),
            "status": r.status,
            "remarks": r.remarks,
            "is_finalized": r.is_finalized
        })

    total = len(records)
    pct = calculate_percentage(present=p_cnt, late=l_cnt, half_day=hd_cnt, total=total, excused=exc_cnt)

    return StudentAttendanceHistoryOut(
        student_id=st.id,
        student_code=st.student_id,
        student_name=st.full_name,
        class_name=st.class_obj.name if st.class_obj else "Class",
        section_name=st.section_obj.name if st.section_obj else None,
        total_days=total,
        present_count=p_cnt,
        absent_count=a_cnt,
        late_count=l_cnt,
        excused_count=exc_cnt,
        half_day_count=hd_cnt,
        attendance_percentage=pct,
        history=history_list
    )


@router.get("/analytics", response_model=AttendanceAnalyticsOut)
def get_attendance_analytics(
    academic_year_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    target_date: Optional[date] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    target_date = target_date or date.today()
    school_id = current_user.school_id or 1

    st_query = db.query(Student).filter(Student.school_id == school_id, Student.status == "Active", Student.is_deleted == False)
    if class_id:
        st_query = st_query.filter(Student.class_id == class_id)
    if section_id:
        st_query = st_query.filter(Student.section_id == section_id)
    total_enrolled = st_query.count()

    att_query = db.query(StudentAttendance).filter(
        StudentAttendance.school_id == school_id,
        StudentAttendance.date == target_date
    )
    if class_id:
        att_query = att_query.filter(StudentAttendance.class_id == class_id)
    if section_id:
        att_query = att_query.filter(StudentAttendance.section_id == section_id)

    today_records = att_query.all()

    p_today = 0
    a_today = 0
    l_today = 0
    exc_today = 0
    hd_today = 0

    for r in today_records:
        st_norm = r.status.lower()
        if "present" in st_norm:
            p_today += 1
        elif "absent" in st_norm:
            a_today += 1
        elif "late" in st_norm:
            l_today += 1
        elif "excuse" in st_norm or "leave" in st_norm:
            exc_today += 1
        elif "half" in st_norm:
            hd_today += 1

    overall_pct = calculate_percentage(
        present=p_today,
        late=l_today,
        half_day=hd_today,
        total=len(today_records) if len(today_records) > 0 else total_enrolled,
        excused=exc_today
    )

    classes = db.query(Class).filter(Class.school_id == school_id).all()
    class_breakdowns = []
    for c in classes:
        c_students = db.query(Student).filter(Student.class_id == c.id, Student.status == "Active", Student.is_deleted == False).count()
        c_atts = db.query(StudentAttendance).filter(StudentAttendance.class_id == c.id, StudentAttendance.date == target_date).all()
        cp = sum(1 for a in c_atts if "present" in a.status.lower())
        ca = sum(1 for a in c_atts if "absent" in a.status.lower())
        cl = sum(1 for a in c_atts if "late" in a.status.lower())
        class_pct = calculate_percentage(present=cp, late=cl, half_day=0, total=c_students)
        class_breakdowns.append(
            AttendanceClassBreakdown(
                class_id=c.id,
                class_name=c.name,
                total_students=c_students,
                present_count=cp,
                absent_count=ca,
                late_count=cl,
                attendance_percentage=class_pct
            )
        )

    sections = db.query(Section).filter(Section.school_id == school_id).all()
    section_breakdowns = []
    for s in sections:
        s_students = db.query(Student).filter(Student.section_id == s.id, Student.status == "Active", Student.is_deleted == False).count()
        s_atts = db.query(StudentAttendance).filter(StudentAttendance.section_id == s.id, StudentAttendance.date == target_date).all()
        sp = sum(1 for a in s_atts if "present" in a.status.lower())
        sa = sum(1 for a in s_atts if "absent" in a.status.lower())
        s_pct = calculate_percentage(present=sp, late=0, half_day=0, total=s_students)
        cls_name = s.class_obj.name if s.class_obj else "Class"
        section_breakdowns.append(
            AttendanceSectionBreakdown(
                section_id=s.id,
                section_name=s.name,
                class_name=cls_name,
                total_students=s_students,
                present_count=sp,
                absent_count=sa,
                attendance_percentage=s_pct
            )
        )

    rep_count = db.query(AttendanceAlert).filter(
        AttendanceAlert.school_id == school_id,
        AttendanceAlert.status == "Pending"
    ).count()

    return AttendanceAnalyticsOut(
        total_enrolled=total_enrolled,
        present_today=p_today,
        absent_today=a_today,
        late_today=l_today,
        excused_today=exc_today,
        half_day_today=hd_today,
        overall_percentage=overall_pct,
        repeated_absences_count=rep_count,
        class_breakdown=class_breakdowns,
        section_breakdown=section_breakdowns
    )


@router.get("/reports")
def get_attendance_reports(
    start_date: date,
    end_date: date,
    academic_year_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(StudentAttendance)
        .options(joinedload(StudentAttendance.student), joinedload(StudentAttendance.class_obj), joinedload(StudentAttendance.section_obj))
        .filter(
            StudentAttendance.school_id == school_id,
            StudentAttendance.date >= start_date,
            StudentAttendance.date <= end_date
        )
    )
    if class_id:
        query = query.filter(StudentAttendance.class_id == class_id)
    if section_id:
        query = query.filter(StudentAttendance.section_id == section_id)

    records = query.all()
    total_records = len(records)
    p_cnt = sum(1 for r in records if "present" in r.status.lower())
    a_cnt = sum(1 for r in records if "absent" in r.status.lower())
    l_cnt = sum(1 for r in records if "late" in r.status.lower())
    e_cnt = sum(1 for r in records if "excuse" in r.status.lower() or "leave" in r.status.lower())
    hd_cnt = sum(1 for r in records if "half" in r.status.lower())

    pct = calculate_percentage(present=p_cnt, late=l_cnt, half_day=hd_cnt, total=total_records, excused=e_cnt)

    return {
        "start_date": str(start_date),
        "end_date": str(end_date),
        "total_records": total_records,
        "present_count": p_cnt,
        "absent_count": a_cnt,
        "late_count": l_cnt,
        "excused_count": e_cnt,
        "half_day_count": hd_cnt,
        "attendance_percentage": pct,
        "records_sample": [
            {
                "id": r.id,
                "date": str(r.date),
                "student_name": r.student.full_name if r.student else "Student",
                "class_name": r.class_obj.name if r.class_obj else "Class",
                "section_name": r.section_obj.name if r.section_obj else "Section",
                "status": r.status,
                "remarks": r.remarks
            }
            for r in records[:100]
        ]
    }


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
        if total_days >= 3:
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


# Parameterized integer ID endpoints must be defined LAST so static paths match first
@router.get("/{attendance_id}", response_model=StudentAttendanceItemOut)
def get_attendance_detail(
    attendance_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    rec = (
        db.query(StudentAttendance)
        .options(
            joinedload(StudentAttendance.student),
            joinedload(StudentAttendance.class_obj),
            joinedload(StudentAttendance.section_obj),
            joinedload(StudentAttendance.corrections).joinedload(AttendanceCorrectionHistory.updated_by)
        )
        .filter(StudentAttendance.id == attendance_id, StudentAttendance.school_id == school_id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    corrections = [
        AttendanceCorrectionHistoryOut(
            id=c.id,
            attendance_id=c.attendance_id,
            previous_status=c.previous_status,
            new_status=c.new_status,
            reason=c.reason,
            updated_by_id=c.updated_by_id,
            updated_by_name=c.updated_by.full_name if c.updated_by else "Staff",
            created_at=c.created_at
        )
        for c in (rec.corrections or [])
    ]

    return StudentAttendanceItemOut(
        id=rec.id,
        school_id=rec.school_id,
        student_id=rec.student_id,
        student_name=rec.student.full_name if rec.student else "Student",
        student_code=rec.student.student_id if rec.student else "",
        roll_number=rec.student.roll_number if rec.student else None,
        class_id=rec.class_id,
        class_name=rec.class_obj.name if rec.class_obj else "Class",
        section_id=rec.section_id,
        section_name=rec.section_obj.name if rec.section_obj else "Section",
        date=rec.date,
        status=rec.status,
        remarks=rec.remarks,
        marked_by_id=rec.marked_by_id,
        is_finalized=rec.is_finalized,
        finalized_at=rec.finalized_at,
        corrections=corrections
    )


@router.post("/{attendance_id}/corrections", response_model=StudentAttendanceItemOut)
def record_attendance_correction(
    attendance_id: int,
    data: AttendanceCorrectionCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    rec = db.query(StudentAttendance).filter(
        StudentAttendance.id == attendance_id,
        StudentAttendance.school_id == school_id
    ).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    if not data.reason or len(data.reason.strip()) < 3:
        raise HTTPException(status_code=400, detail="A valid reason for attendance correction is required")

    prev_status = rec.status
    rec.status = data.new_status
    rec.marked_by_id = current_user.id

    correction = AttendanceCorrectionHistory(
        attendance_id=rec.id,
        previous_status=prev_status,
        new_status=data.new_status,
        reason=data.reason.strip(),
        updated_by_id=current_user.id
    )
    db.add(correction)
    db.commit()
    db.refresh(rec)

    log_activity(
        db=db,
        user=current_user,
        action="ATTENDANCE_CORRECTED",
        entity_type="Attendance",
        entity_id=str(rec.id),
        details={
            "previous_status": prev_status,
            "new_status": data.new_status,
            "reason": data.reason.strip(),
            "date": str(rec.date)
        }
    )

    return get_attendance_detail(rec.id, current_user, db)


@router.patch("/{attendance_id}", response_model=StudentAttendanceItemOut)
def patch_attendance_record(
    attendance_id: int,
    status_update: Dict[str, Any],
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    rec = db.query(StudentAttendance).filter(StudentAttendance.id == attendance_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    if "status" in status_update:
        prev_status = rec.status
        rec.status = status_update["status"]
        reason = status_update.get("reason", "Manual administrative update")
        correction = AttendanceCorrectionHistory(
            attendance_id=rec.id,
            previous_status=prev_status,
            new_status=rec.status,
            reason=reason,
            updated_by_id=current_user.id
        )
        db.add(correction)

    if "remarks" in status_update:
        rec.remarks = status_update["remarks"]

    db.commit()
    db.refresh(rec)
    return get_attendance_detail(rec.id, current_user, db)
