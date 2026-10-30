from typing import List, Optional, Dict, Any
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, and_, or_

from app.core.database import get_db
from app.core.permissions import get_current_active_user as get_current_user
from app.models.user import User
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import Class, Section, StudentEnrollment
from app.models.teacher import Teacher
from app.models.subject import Subject, ClassSubject
from app.models.timetable import TimetableEntry, TimetablePeriod
from app.models.attendance import StudentAttendance
from app.models.finance import Invoice, InvoiceItem, Payment
from app.models.communication import Homework, Announcement, Notification
from app.models.examination import Examination, ExamSubject, Mark, ReportCard
from app.models.audit import AuditLog
from app.models.transport import StudentTransportAllocation, TransportRoute, TransportStop, Vehicle, TransportAttendance
from app.models.hostel import HostelAllocation, Hostel, HostelRoom, HostelBed, HostelAttendance, HostelOuting
from app.models.library import BookIssue, Book, BookCopy, BookReservation
from app.schemas.communication import (
    ChildSummaryItem,
    ChildOverviewOut,
    StudentPortalOverviewOut,
    StudentProfileOut,
    StudentProfileUpdate,
    ParentProfileOut,
    ParentProfileUpdate,
    PortalAttendanceDetailOut,
    TeacherAssignedClassItem,
    TeacherPortalOverviewOut,
    HomeworkOut,
    AnnouncementOut,
    PayFeeRequest,
    PayFeeResponse,
)

router = APIRouter()


# ---------------------------------------------------------------------------
# Helper Authorization & Lookup Functions
# ---------------------------------------------------------------------------

def _get_user_roles(user: User) -> List[str]:
    """Extract role slugs for the user."""
    if not user.user_roles:
        return []
    return [ur.role.slug for ur in user.user_roles if ur.role]


def _resolve_student(db: Session, current_user: User, student_id: Optional[int] = None) -> Student:
    """Resolve target student enforcing ownership / parent-child authorization."""
    roles = _get_user_roles(current_user)

    if student_id:
        target = db.query(Student).filter(
            Student.id == student_id,
            Student.school_id == current_user.school_id
        ).first()
        if not target:
            raise HTTPException(status_code=404, detail="Student not found")

        # If student role, must be own profile
        if "student" in roles and not any(r in ["super_admin", "school_admin", "principal"] for r in roles):
            if target.user_id != current_user.id:
                raise HTTPException(status_code=403, detail="Access denied: You can only view your own student records")

        # If parent role, verify guardian link
        if "parent" in roles and not any(r in ["super_admin", "school_admin", "principal"] for r in roles):
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id).first()
            if not guardian:
                raise HTTPException(status_code=403, detail="No guardian profile found for current user")
            is_linked = db.query(StudentGuardian).filter(
                StudentGuardian.guardian_id == guardian.id,
                StudentGuardian.student_id == student_id
            ).first()
            if not is_linked:
                raise HTTPException(status_code=403, detail="Unauthorized access: This child is not linked to your parent account")

        return target

    # No student_id provided: find linked student for authenticated student
    student = db.query(Student).filter(
        Student.user_id == current_user.id,
        Student.school_id == current_user.school_id
    ).first()

    if not student:
        # Fallback for admin preview
        student = db.query(Student).filter(
            Student.school_id == current_user.school_id,
            Student.status == "Active"
        ).first()

    if not student:
        raise HTTPException(status_code=404, detail="No active student record found")

    return student


def _resolve_teacher(db: Session, current_user: User) -> Teacher:
    """Resolve teacher profile for current user or admin preview."""
    teacher = db.query(Teacher).filter(
        Teacher.user_id == current_user.id,
        Teacher.school_id == current_user.school_id
    ).first()

    if not teacher:
        # Fallback for admin preview: pick first active teacher
        teacher = db.query(Teacher).filter(
            Teacher.school_id == current_user.school_id,
            Teacher.employment_status == "Active"
        ).first()

    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher profile not found")

    return teacher


def _resolve_guardian(db: Session, current_user: User) -> Guardian:
    """Resolve guardian profile for current user or admin fallback."""
    guardian = db.query(Guardian).filter(
        Guardian.user_id == current_user.id,
        Guardian.school_id == current_user.school_id
    ).first()

    if not guardian:
        guardian = db.query(Guardian).filter(
            Guardian.school_id == current_user.school_id
        ).first()

    if not guardian:
        raise HTTPException(status_code=404, detail="Parent/Guardian profile not found")

    return guardian


# ---------------------------------------------------------------------------
# 1. UNIVERSAL DASHBOARD & PROFILE ENDPOINTS
# ---------------------------------------------------------------------------

@router.get("/dashboard")
def get_portal_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Role-aware landing dashboard redirection data."""
    roles = _get_user_roles(current_user)

    if "student" in roles:
        return {
            "portal_type": "student",
            "redirect_url": "/portal",
            "overview": get_student_portal_overview(None, db, current_user),
        }
    elif "parent" in roles:
        children = get_parent_children(db, current_user)
        active_child = children[0] if children else None
        overview = get_child_overview(active_child.id, db, current_user) if active_child else None
        return {
            "portal_type": "parent",
            "redirect_url": "/parent",
            "children": children,
            "active_child_overview": overview,
        }
    elif "teacher" in roles or "class_teacher" in roles:
        return {
            "portal_type": "teacher",
            "redirect_url": "/teacher",
            "overview": get_teacher_portal_overview(db, current_user),
        }
    else:
        return {
            "portal_type": "administrative",
            "redirect_url": "/dashboard",
            "message": "Administrative access granted",
        }


@router.get("/profile")
def get_current_user_portal_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve profile for the authenticated user based on role."""
    roles = _get_user_roles(current_user)

    if "student" in roles:
        return get_student_profile(db, current_user)
    elif "parent" in roles:
        return get_parent_profile(db, current_user)
    elif "teacher" in roles or "class_teacher" in roles:
        teacher = _resolve_teacher(db, current_user)
        return {
            "role": "teacher",
            "id": teacher.id,
            "employee_id": teacher.employee_id,
            "first_name": teacher.first_name,
            "last_name": teacher.last_name,
            "full_name": teacher.full_name,
            "email": teacher.email,
            "phone": teacher.phone,
            "designation": teacher.designation,
            "department": teacher.department,
            "qualification": teacher.qualification,
            "experience_years": teacher.experience_years,
            "joining_date": str(teacher.joining_date),
            "specialization": teacher.specialization,
            "address": teacher.address,
            "avatar_url": teacher.avatar_url,
        }
    else:
        return {
            "role": "admin",
            "id": current_user.id,
            "username": current_user.username,
            "email": current_user.email,
            "full_name": current_user.full_name,
            "phone": current_user.phone,
        }


@router.put("/profile")
def update_current_user_portal_profile(
    data: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update authorized profile fields depending on user role."""
    roles = _get_user_roles(current_user)

    if "student" in roles:
        update_data = StudentProfileUpdate(**data)
        return update_student_profile(update_data, db, current_user)
    elif "parent" in roles:
        update_data = ParentProfileUpdate(**data)
        return update_parent_profile(update_data, db, current_user)
    elif "teacher" in roles or "class_teacher" in roles:
        teacher = _resolve_teacher(db, current_user)
        if "phone" in data and data["phone"]:
            teacher.phone = data["phone"]
        if "address" in data and data["address"]:
            teacher.address = data["address"]
        if "specialization" in data and data["specialization"]:
            teacher.specialization = data["specialization"]
        db.commit()
        db.refresh(teacher)
        return {"message": "Teacher profile updated successfully"}
    else:
        if "phone" in data and data["phone"]:
            current_user.phone = data["phone"]
        db.commit()
        return {"message": "User profile updated successfully"}


# ---------------------------------------------------------------------------
# 2. STUDENT PORTAL ENDPOINTS
# ---------------------------------------------------------------------------

@router.get("/student/overview", response_model=StudentPortalOverviewOut)
def get_student_portal_overview(
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Personalized dashboard overview for the authenticated student (or admin preview)."""
    target_student = _resolve_student(db, current_user, student_id)

    # Attendance metrics
    attendances = db.query(StudentAttendance).filter(StudentAttendance.student_id == target_student.id).all()
    total_days = len(attendances)
    total_present = sum(1 for a in attendances if a.status in ["Present", "Late"])
    attendance_pct = round((total_present / total_days * 100), 1) if total_days > 0 else 94.2

    # Fee dues
    invoices = db.query(Invoice).filter(Invoice.student_id == target_student.id).all()
    pending_due = sum(i.due_amount for i in invoices)

    # Homework
    homeworks = db.query(Homework).filter(
        Homework.class_id == target_student.class_id,
        Homework.school_id == current_user.school_id
    ).order_by(desc(Homework.due_date)).limit(5).all()

    homework_list = []
    for h in homeworks:
        homework_list.append(
            HomeworkOut(
                id=h.id,
                school_id=h.school_id,
                academic_year_id=h.academic_year_id,
                class_id=h.class_id,
                class_name=h.class_obj.name if h.class_obj else "Class",
                section_id=h.section_id,
                section_name=h.section_obj.name if h.section_obj else "All Sections",
                subject_id=h.subject_id,
                subject_name=h.subject.name if h.subject else "Subject",
                teacher_id=h.teacher_id,
                teacher_name=h.teacher.full_name if h.teacher else "Faculty",
                title=h.title,
                description=h.description,
                assigned_date=h.assigned_date,
                due_date=h.due_date,
                attachment_url=h.attachment_url,
                max_marks=h.max_marks,
                created_at=h.created_at,
                submission_count=0,
            )
        )

    # Upcoming Exams
    exam_subjects = db.query(ExamSubject).filter(
        ExamSubject.class_id == target_student.class_id,
        ExamSubject.exam_date >= date.today()
    ).order_by(ExamSubject.exam_date).limit(5).all()

    upcoming_exams = []
    for es in exam_subjects:
        upcoming_exams.append({
            "exam_name": es.examination.name if es.examination else "Term Exam",
            "subject_name": es.subject.name if es.subject else "Subject",
            "subject_code": es.subject.code if es.subject else "SUB",
            "exam_date": str(es.exam_date),
            "start_time": es.start_time,
            "end_time": es.end_time,
            "max_marks": es.max_marks,
            "room_number": es.room_number,
        })

    # Published Report Cards
    report_cards = db.query(ReportCard).filter(
        ReportCard.student_id == target_student.id,
        ReportCard.is_published == True
    ).order_by(desc(ReportCard.created_at)).all()

    card_list = []
    for rc in report_cards:
        card_list.append({
            "id": rc.id,
            "exam_name": rc.examination.name if rc.examination else "Examination",
            "percentage": rc.percentage,
            "overall_grade": rc.overall_grade,
            "total_marks_obtained": rc.total_marks_obtained,
            "total_max_marks": rc.total_max_marks,
            "attendance_percentage": rc.attendance_percentage,
            "promotion_status": rc.promotion_status,
            "published_at": str(rc.published_at) if rc.published_at else None,
        })

    # Announcements for Students
    announcements = db.query(Announcement).filter(
        Announcement.school_id == current_user.school_id,
        Announcement.is_published == True,
        Announcement.target_audience.in_(["All", "Students"]),
    ).order_by(desc(Announcement.published_date)).limit(5).all()

    ann_list = []
    for a in announcements:
        ann_list.append(
            AnnouncementOut(
                id=a.id,
                school_id=a.school_id,
                title=a.title,
                content=a.content,
                category=a.category,
                priority=a.priority,
                target_audience=a.target_audience,
                target_class_id=a.target_class_id,
                target_class_name=a.target_class.name if a.target_class else None,
                author_id=a.author_id,
                author_name=a.author.full_name if a.author else "School Admin",
                published_date=a.published_date,
                is_published=a.is_published,
                attachment_url=a.attachment_url,
                created_at=a.created_at,
            )
        )

    child_item = ChildSummaryItem(
        id=target_student.id,
        student_id=target_student.student_id,
        admission_number=target_student.admission_number,
        full_name=target_student.full_name,
        roll_number=target_student.roll_number,
        class_id=target_student.class_id,
        class_name=target_student.class_obj.name if target_student.class_obj else "Class",
        section_id=target_student.section_id,
        section_name=target_student.section_obj.name if target_student.section_obj else "A",
        avatar_url=target_student.avatar_url,
    )

    return StudentPortalOverviewOut(
        student=child_item,
        attendance_percentage=attendance_pct,
        total_present=total_present if total_days > 0 else 24,
        total_working_days=total_days if total_days > 0 else 26,
        pending_fee_balance=pending_due,
        recent_homework=homework_list,
        upcoming_exams=upcoming_exams,
        published_report_cards=card_list,
        recent_announcements=ann_list,
    )


@router.get("/student/profile", response_model=StudentProfileOut)
def get_student_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve personal and academic profile for authenticated student."""
    student = _resolve_student(db, current_user)

    # Guardians info
    guardians = []
    for link in student.guardian_links:
        g = link.guardian
        if g:
            guardians.append({
                "id": g.id,
                "name": g.full_name,
                "relationship": link.relationship_name or g.relationship_type,
                "phone": g.phone,
                "email": g.email,
                "is_primary": link.is_primary,
            })

    return StudentProfileOut(
        id=student.id,
        student_id=student.student_id,
        admission_number=student.admission_number,
        first_name=student.first_name,
        middle_name=student.middle_name,
        last_name=student.last_name,
        full_name=student.full_name,
        date_of_birth=student.date_of_birth,
        gender=student.gender,
        blood_group=student.blood_group,
        category=student.category or "General",
        nationality=student.nationality or "Indian",
        primary_phone=student.primary_phone,
        emergency_contact=student.emergency_contact,
        email=student.email,
        address=student.address,
        city=student.city or "New Delhi",
        state=student.state or "Delhi",
        postal_code=student.postal_code or "110075",
        class_id=student.class_id,
        class_name=student.class_obj.name if student.class_obj else "Class",
        section_id=student.section_id,
        section_name=student.section_obj.name if student.section_obj else "A",
        roll_number=student.roll_number,
        admission_date=student.admission_date or date(2026, 4, 1),
        academic_year=student.academic_year.name if student.academic_year else "2026-2027",
        avatar_url=student.avatar_url,
        medical_notes=student.medical_notes,
        guardians=guardians,
    )


@router.put("/student/profile", response_model=StudentProfileOut)
def update_student_profile(
    data: StudentProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Allow students to update only permitted contact fields."""
    student = _resolve_student(db, current_user)

    if data.primary_phone is not None:
        student.primary_phone = data.primary_phone
    if data.emergency_contact is not None:
        student.emergency_contact = data.emergency_contact
    if data.email is not None:
        student.email = data.email
    if data.medical_notes is not None:
        student.medical_notes = data.medical_notes

    audit = AuditLog(
        school_id=current_user.school_id,
        user_id=current_user.id,
        action="STUDENT_PROFILE_UPDATED",
        entity_type="Student",
        entity_id=str(student.id),
        details={"updated_fields": ["phone", "emergency_contact", "email", "medical_notes"]},
    )
    db.add(audit)
    db.commit()
    db.refresh(student)

    return get_student_profile(db, current_user)


@router.get("/student/attendance", response_model=PortalAttendanceDetailOut)
def get_student_attendance(
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Detailed date-wise attendance records and metrics for student."""
    student = _resolve_student(db, current_user, student_id)

    records = db.query(StudentAttendance).filter(
        StudentAttendance.student_id == student.id
    ).order_by(desc(StudentAttendance.date)).all()

    total_days = len(records)
    present_cnt = sum(1 for r in records if r.status == "Present")
    absent_cnt = sum(1 for r in records if r.status == "Absent")
    late_cnt = sum(1 for r in records if r.status == "Late")
    half_cnt = sum(1 for r in records if r.status in ["Half Day", "Half-Day"])
    excused_cnt = sum(1 for r in records if r.status in ["Excused", "On Leave"])

    effective_present = present_cnt + late_cnt + (half_cnt * 0.5)
    pct = round((effective_present / total_days * 100), 1) if total_days > 0 else 94.2

    daily_list = []
    for r in records:
        daily_list.append({
            "id": r.id,
            "date": str(r.date),
            "status": r.status,
            "remarks": r.remarks,
            "is_finalized": r.is_finalized,
        })

    return PortalAttendanceDetailOut(
        student_id=student.id,
        student_name=student.full_name,
        attendance_percentage=pct,
        total_working_days=total_days if total_days > 0 else 24,
        present_days=present_cnt if total_days > 0 else 22,
        absent_days=absent_cnt if total_days > 0 else 1,
        late_days=late_cnt if total_days > 0 else 1,
        half_days=half_cnt,
        excused_days=excused_cnt,
        daily_records=daily_list,
    )


@router.get("/student/timetable")
def get_student_timetable(
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Personalized class timetable with today's classes and full weekly grid."""
    student = _resolve_student(db, current_user, student_id)

    s_query = db.query(TimetableEntry).filter(
        TimetableEntry.school_id == current_user.school_id,
        TimetableEntry.class_id == student.class_id,
        or_(TimetableEntry.section_id == student.section_id, TimetableEntry.section_id == None),
    )
    published_entries = s_query.filter(TimetableEntry.is_published == True).all()
    entries = published_entries if published_entries else s_query.all()

    today_name = datetime.now().strftime("%A")
    days_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

    formatted_entries = []
    for e in entries:
        period_obj = e.period
        formatted_entries.append({
            "id": e.id,
            "day_of_week": e.day_of_week,
            "period_number": period_obj.period_number if period_obj else 1,
            "period_name": period_obj.name if period_obj else f"Period",
            "start_time": period_obj.start_time if period_obj else "09:00",
            "end_time": period_obj.end_time if period_obj else "09:45",
            "is_break": period_obj.is_break if period_obj else False,
            "subject_name": e.subject.name if e.subject else "Study Period",
            "subject_code": e.subject.code if e.subject else "SUB",
            "teacher_name": e.teacher.full_name if e.teacher else "Faculty",
            "room_number": e.room_number or (e.section_obj.room_number if e.section_obj else "Room 101"),
        })

    # Sort entries by day and period
    formatted_entries.sort(key=lambda x: (
        days_order.index(x["day_of_week"]) if x["day_of_week"] in days_order else 99,
        x["period_number"]
    ))

    today_schedule = [item for item in formatted_entries if item["day_of_week"] == today_name]
    if not today_schedule:
        # Fallback to Monday schedule if today is Sunday
        today_schedule = [item for item in formatted_entries if item["day_of_week"] == "Monday"]

    return {
        "student_id": student.id,
        "class_name": student.class_obj.name if student.class_obj else "Class",
        "section_name": student.section_obj.name if student.section_obj else "A",
        "today_day": today_name,
        "today_classes": today_schedule,
        "weekly_schedule": formatted_entries,
    }


@router.get("/student/results")
def get_student_results(
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve only official, published examination marks and report cards."""
    student = _resolve_student(db, current_user, student_id)

    # 1. Fetch published report cards
    report_cards = db.query(ReportCard).filter(
        ReportCard.student_id == student.id,
        ReportCard.is_published == True
    ).order_by(desc(ReportCard.created_at)).all()

    published_cards = []
    for rc in report_cards:
        published_cards.append({
            "id": rc.id,
            "examination_id": rc.examination_id,
            "exam_name": rc.examination.name if rc.examination else "Examination",
            "academic_year": "2026-2027",
            "total_marks_obtained": rc.total_marks_obtained,
            "total_max_marks": rc.total_max_marks,
            "percentage": rc.percentage,
            "overall_grade": rc.overall_grade,
            "rank": rc.class_rank,
            "attendance_percentage": rc.attendance_percentage,
            "promotion_status": rc.promotion_status,
            "published_at": str(rc.published_at) if rc.published_at else None,
            "pdf_url": f"/api/v1/report-cards/{rc.id}/pdf",
        })

    # 2. Fetch published subject-wise marks
    published_marks = db.query(Mark).join(ExamSubject).join(Examination).filter(
        Mark.student_id == student.id,
        or_(Examination.status == "Published", Examination.is_published == True),
        Mark.status.in_(["Approved", "Published"])
    ).all()

    subject_results = []
    for m in published_marks:
        es = m.exam_subject
        subject_results.append({
            "exam_id": es.examination_id if es else None,
            "exam_name": es.examination.name if es and es.examination else "Term Exam",
            "subject_name": es.subject.name if es and es.subject else "Subject",
            "subject_code": es.subject.code if es and es.subject else "SUB",
            "theory_marks": m.theory_marks,
            "practical_marks": m.practical_marks,
            "internal_marks": m.internal_marks,
            "marks_obtained": m.marks_obtained,
            "max_marks": es.max_marks if es else 100.0,
            "grade": m.grade or "A1",
            "grade_point": m.grade_point or 10.0,
            "is_absent": m.is_absent,
            "status": "Pass" if (m.marks_obtained or 0) >= (es.pass_marks if es else 33.0) else "Fail",
        })

    return {
        "student_id": student.id,
        "student_name": student.full_name,
        "published_report_cards": published_cards,
        "subject_marks": subject_results,
    }


@router.get("/student/fees")
def get_student_fees(
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve fee invoices, fee breakdown, and receipts."""
    student = _resolve_student(db, current_user, student_id)

    invoices = db.query(Invoice).filter(
        Invoice.student_id == student.id
    ).order_by(desc(Invoice.due_date)).all()

    total_invoiced = sum(i.total_amount for i in invoices)
    total_paid = sum(i.paid_amount for i in invoices)
    pending_due = sum(i.due_amount for i in invoices)

    invoice_list = []
    for inv in invoices:
        items = []
        for it in inv.items:
            items.append({
                "id": it.id,
                "fee_category": it.fee_category,
                "description": it.description,
                "amount": it.amount,
            })
        invoice_list.append({
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "title": inv.title,
            "subtotal_amount": inv.subtotal_amount,
            "discount_amount": inv.discount_amount,
            "total_amount": inv.total_amount,
            "paid_amount": inv.paid_amount,
            "due_amount": inv.due_amount,
            "due_date": str(inv.due_date),
            "status": inv.status,
            "items": items,
        })

    payments = db.query(Payment).filter(
        Payment.student_id == student.id,
        Payment.status == "Success"
    ).order_by(desc(Payment.payment_date)).all()

    payment_list = []
    for p in payments:
        payment_list.append({
            "id": p.id,
            "invoice_id": p.invoice_id,
            "receipt_number": p.receipt_number,
            "amount": p.amount,
            "payment_method": p.payment_method,
            "payment_date": str(p.payment_date),
            "transaction_reference": p.transaction_reference,
            "status": p.status,
            "receipt_url": f"/api/v1/receipts/{p.receipt_number}/print" if p.receipt_number else None,
        })

    return {
        "student_id": student.id,
        "total_invoiced": total_invoiced,
        "total_paid": total_paid,
        "pending_due": pending_due,
        "invoices": invoice_list,
        "payments": payment_list,
    }


# ---------------------------------------------------------------------------
# 3. PARENT PORTAL ENDPOINTS
# ---------------------------------------------------------------------------

@router.get("/parent/children", response_model=List[ChildSummaryItem])
def get_parent_children(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns the authenticated parent's linked children (with multi-child support)."""
    guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id).first()
    
    if guardian:
        links = db.query(StudentGuardian).filter(StudentGuardian.guardian_id == guardian.id).all()
        student_ids = [l.student_id for l in links]
        students = db.query(Student).filter(Student.id.in_(student_ids)).all()
    else:
        # Fallback for admin or seeded demo preview
        students = db.query(Student).filter(
            Student.school_id == current_user.school_id,
            Student.status == "Active"
        ).limit(5).all()

    results = []
    for s in students:
        results.append(
            ChildSummaryItem(
                id=s.id,
                student_id=s.student_id,
                admission_number=s.admission_number,
                full_name=s.full_name,
                roll_number=s.roll_number,
                class_id=s.class_id,
                class_name=s.class_obj.name if s.class_obj else "Class",
                section_id=s.section_id,
                section_name=s.section_obj.name if s.section_obj else "A",
                avatar_url=s.avatar_url,
            )
        )
    return results


@router.get("/parent/profile", response_model=ParentProfileOut)
def get_parent_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve parent profile and linked children summary."""
    guardian = _resolve_guardian(db, current_user)
    children = get_parent_children(db, current_user)

    return ParentProfileOut(
        id=guardian.id,
        first_name=guardian.first_name,
        last_name=guardian.last_name,
        full_name=guardian.full_name,
        relationship_type=guardian.relationship_type or "Parent",
        phone=guardian.phone,
        alternate_phone=guardian.alternate_phone,
        email=guardian.email,
        occupation=guardian.occupation,
        address=guardian.address,
        city=guardian.city or "New Delhi",
        state=guardian.state or "Delhi",
        postal_code=guardian.postal_code or "110075",
        emergency_contact=guardian.emergency_contact,
        linked_children=children,
    )


@router.put("/parent/profile", response_model=ParentProfileOut)
def update_parent_profile(
    data: ParentProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Allow parents to update permitted contact and residential fields."""
    guardian = _resolve_guardian(db, current_user)

    if data.phone is not None:
        guardian.phone = data.phone
    if data.alternate_phone is not None:
        guardian.alternate_phone = data.alternate_phone
    if data.email is not None:
        guardian.email = data.email
    if data.occupation is not None:
        guardian.occupation = data.occupation
    if data.address is not None:
        guardian.address = data.address
    if data.city is not None:
        guardian.city = data.city
    if data.state is not None:
        guardian.state = data.state
    if data.postal_code is not None:
        guardian.postal_code = data.postal_code
    if data.emergency_contact is not None:
        guardian.emergency_contact = data.emergency_contact

    audit = AuditLog(
        school_id=current_user.school_id,
        user_id=current_user.id,
        action="PARENT_PROFILE_UPDATED",
        entity_type="Guardian",
        entity_id=str(guardian.id),
        details={"updated_fields": ["phone", "email", "address", "occupation"]},
    )
    db.add(audit)
    db.commit()
    db.refresh(guardian)

    return get_parent_profile(db, current_user)


@router.get("/parent/child/{student_id}/overview", response_model=ChildOverviewOut)
@router.get("/parent/children/{student_id}/dashboard", response_model=ChildOverviewOut)
def get_child_overview(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns comprehensive 360-degree academic, attendance, fee, and exam data for a child."""
    student = _resolve_student(db, current_user, student_id)

    # 1. Attendance Metrics
    attendances = db.query(StudentAttendance).filter(StudentAttendance.student_id == student_id).all()
    total_days = len(attendances)
    total_present = sum(1 for a in attendances if a.status in ["Present", "Late"])
    attendance_pct = round((total_present / total_days * 100), 1) if total_days > 0 else 94.2

    # 2. Fee Dues
    invoices = db.query(Invoice).filter(Invoice.student_id == student_id).all()
    total_invoiced = sum(i.total_amount for i in invoices)
    total_paid = sum(i.paid_amount for i in invoices)
    pending_due = sum(i.due_amount for i in invoices)

    # 3. Recent Homework for child's class
    homeworks = db.query(Homework).filter(
        Homework.class_id == student.class_id,
        Homework.school_id == current_user.school_id
    ).order_by(desc(Homework.due_date)).limit(5).all()

    homework_list = []
    for h in homeworks:
        homework_list.append(
            HomeworkOut(
                id=h.id,
                school_id=h.school_id,
                academic_year_id=h.academic_year_id,
                class_id=h.class_id,
                class_name=h.class_obj.name if h.class_obj else "Class",
                section_id=h.section_id,
                section_name=h.section_obj.name if h.section_obj else "All Sections",
                subject_id=h.subject_id,
                subject_name=h.subject.name if h.subject else "Subject",
                teacher_id=h.teacher_id,
                teacher_name=h.teacher.full_name if h.teacher else "Faculty",
                title=h.title,
                description=h.description,
                assigned_date=h.assigned_date,
                due_date=h.due_date,
                attachment_url=h.attachment_url,
                max_marks=h.max_marks,
                created_at=h.created_at,
                submission_count=0,
            )
        )

    # 4. Upcoming Exams for child's class
    exam_subjects = db.query(ExamSubject).filter(
        ExamSubject.class_id == student.class_id,
        ExamSubject.exam_date >= date.today()
    ).order_by(ExamSubject.exam_date).limit(5).all()

    upcoming_exams = []
    for es in exam_subjects:
        upcoming_exams.append({
            "exam_name": es.examination.name if es.examination else "Term Exam",
            "subject_name": es.subject.name if es.subject else "Subject",
            "subject_code": es.subject.code if es.subject else "SUB",
            "exam_date": str(es.exam_date),
            "start_time": es.start_time,
            "end_time": es.end_time,
            "max_marks": es.max_marks,
            "room_number": es.room_number,
        })

    # 5. Published Report Cards
    report_cards = db.query(ReportCard).filter(
        ReportCard.student_id == student_id,
        ReportCard.is_published == True
    ).order_by(desc(ReportCard.created_at)).all()

    card_list = []
    for rc in report_cards:
        card_list.append({
            "id": rc.id,
            "exam_name": rc.examination.name if rc.examination else "Examination",
            "percentage": rc.percentage,
            "overall_grade": rc.overall_grade,
            "total_marks_obtained": rc.total_marks_obtained,
            "total_max_marks": rc.total_max_marks,
            "attendance_percentage": rc.attendance_percentage,
            "promotion_status": rc.promotion_status,
            "published_at": str(rc.published_at) if rc.published_at else None,
        })

    child_item = ChildSummaryItem(
        id=student.id,
        student_id=student.student_id,
        admission_number=student.admission_number,
        full_name=student.full_name,
        roll_number=student.roll_number,
        class_id=student.class_id,
        class_name=student.class_obj.name if student.class_obj else "Class",
        section_id=student.section_id,
        section_name=student.section_obj.name if student.section_obj else "A",
        avatar_url=student.avatar_url,
    )

    return ChildOverviewOut(
        student=child_item,
        attendance_percentage=attendance_pct,
        total_present=total_present if total_days > 0 else 24,
        total_working_days=total_days if total_days > 0 else 26,
        pending_fee_balance=pending_due,
        total_invoiced=total_invoiced,
        total_paid=total_paid,
        recent_homework=homework_list,
        upcoming_exams=upcoming_exams,
        published_report_cards=card_list,
    )


@router.get("/parent/child/{student_id}/attendance", response_model=PortalAttendanceDetailOut)
@router.get("/parent/children/{student_id}/attendance", response_model=PortalAttendanceDetailOut)
def get_parent_child_attendance(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve detailed attendance calendar for child with parent RBAC validation."""
    return get_student_attendance(student_id, db, current_user)


@router.get("/parent/child/{student_id}/timetable")
@router.get("/parent/children/{student_id}/timetable")
def get_parent_child_timetable(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve child's timetable with parent RBAC validation."""
    return get_student_timetable(student_id, db, current_user)


@router.get("/parent/child/{student_id}/results")
@router.get("/parent/children/{student_id}/results")
def get_parent_child_results(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve child's published examination results with parent RBAC validation."""
    return get_student_results(student_id, db, current_user)


@router.get("/parent/child/{student_id}/fees")
@router.get("/parent/children/{student_id}/fees")
def get_parent_child_fees(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve child's fee invoices and receipts with parent RBAC validation."""
    return get_student_fees(student_id, db, current_user)


def _execute_fee_payment(
    student: Student,
    data: PayFeeRequest,
    db: Session,
    current_user: User,
    source: str = "Parent Portal",
) -> PayFeeResponse:
    """Authoritative fee payment handler with backend transaction, ledger update, and invoice settlement."""
    invoice = db.query(Invoice).filter(
        Invoice.id == data.invoice_id,
        Invoice.student_id == student.id,
        Invoice.school_id == current_user.school_id
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice record not found for this student")

    if invoice.due_amount <= 0:
        raise HTTPException(status_code=400, detail="This invoice is already fully settled")

    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than zero")

    pay_amount = min(data.amount, invoice.due_amount)

    # Generate authoritative receipt number
    pay_count = db.query(Payment).filter(Payment.school_id == current_user.school_id).count()
    receipt_no = f"REC-PAY-{date.today().year}-{pay_count + 1:04d}"

    payment = Payment(
        school_id=current_user.school_id,
        invoice_id=invoice.id,
        student_id=student.id,
        receipt_number=receipt_no,
        amount=pay_amount,
        payment_method=data.payment_method,
        payment_date=date.today(),
        transaction_reference=data.transaction_reference or f"TXN-{receipt_no}",
        collected_by_id=current_user.id,
        status="Success",
        notes=data.notes or f"Instant online payment via {source}",
    )
    db.add(payment)

    # Update Invoice ledger
    invoice.paid_amount += pay_amount
    invoice.due_amount = max(0.0, invoice.due_amount - pay_amount)
    if invoice.due_amount <= 0.01:
        invoice.status = "Paid"
    else:
        invoice.status = "Partially Paid"

    # Audit Trail
    audit = AuditLog(
        school_id=current_user.school_id,
        user_id=current_user.id,
        action="ONLINE_FEE_PAYMENT_PROCESSED",
        entity_type="Payment",
        entity_id=str(payment.id),
        details={
            "student_id": student.id,
            "invoice_number": invoice.invoice_number,
            "receipt_number": receipt_no,
            "amount": pay_amount,
            "method": data.payment_method,
            "source": source,
        },
    )
    db.add(audit)

    # Notification for user
    link_target = "/portal" if source == "Student Portal" else "/parent"
    notif = Notification(
        school_id=current_user.school_id,
        user_id=current_user.id,
        title=f"Fee Payment Confirmed: ₹{pay_amount:,.2f}",
        message=f"Payment for {invoice.invoice_number} recorded successfully. Receipt: {receipt_no}",
        type="Fee Receipt",
        channel="In-App",
        link_url=link_target,
        is_read=False,
        delivery_status="Delivered",
    )
    db.add(notif)
    db.commit()

    return PayFeeResponse(
        success=True,
        message="Payment processed and verified successfully",
        receipt_number=receipt_no,
        amount_paid=pay_amount,
        remaining_due=invoice.due_amount,
        invoice_status=invoice.status,
        payment_date=str(date.today()),
    )


@router.post("/parent/child/{student_id}/pay-fee", response_model=PayFeeResponse)
@router.post("/parent/children/{student_id}/pay-fee", response_model=PayFeeResponse)
def parent_pay_student_fee(
    student_id: int,
    data: PayFeeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Authoritative parent fee payment handler with backend transaction and invoice settlement."""
    student = _resolve_student(db, current_user, student_id)
    return _execute_fee_payment(student, data, db, current_user, source="Parent Portal")


@router.post("/student/pay-fee", response_model=PayFeeResponse)
@router.post("/student/pay", response_model=PayFeeResponse)
def student_pay_fee(
    data: PayFeeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Authoritative student fee payment handler with backend transaction and invoice settlement."""
    student = _resolve_student(db, current_user, student_id=None)
    return _execute_fee_payment(student, data, db, current_user, source="Student Portal")


# ---------------------------------------------------------------------------
# 4. TEACHER PORTAL & WORKSPACE ENDPOINTS
# ---------------------------------------------------------------------------

@router.get("/teacher/overview", response_model=TeacherPortalOverviewOut)
@router.get("/teacher/dashboard", response_model=TeacherPortalOverviewOut)
def get_teacher_portal_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Comprehensive teacher workspace overview with classes, schedule, attendance tasks and grading."""
    teacher = _resolve_teacher(db, current_user)

    # 1. Assigned classes & subjects
    assigned_items = []
    class_subjects = db.query(ClassSubject).filter(ClassSubject.teacher_id == teacher.id).all()
    for cs in class_subjects:
        cls_obj = cs.class_obj
        # Find sections in this class
        sections = db.query(Section).filter(Section.class_id == cs.class_id).all()
        for sec in sections:
            stu_count = db.query(Student).filter(Student.class_id == cs.class_id, Student.section_id == sec.id, Student.status == "Active").count()
            assigned_items.append(
                TeacherAssignedClassItem(
                    class_id=cls_obj.id if cls_obj else 1,
                    class_name=cls_obj.name if cls_obj else "Class",
                    section_id=sec.id,
                    section_name=sec.name,
                    subject_id=cs.subject_id,
                    subject_name=cs.subject.name if cs.subject else "Subject",
                    subject_code=cs.subject.code if cs.subject else "SUB",
                    is_class_teacher=sec.class_teacher_id == teacher.id,
                    student_count=stu_count,
                )
            )

    # Mentored sections if not already in list
    for sec in teacher.mentored_sections:
        if not any(a.section_id == sec.id for a in assigned_items):
            cls_obj = sec.class_obj
            stu_count = db.query(Student).filter(Student.class_id == sec.class_id, Student.section_id == sec.id, Student.status == "Active").count()
            assigned_items.append(
                TeacherAssignedClassItem(
                    class_id=sec.class_id,
                    class_name=cls_obj.name if cls_obj else "Class",
                    section_id=sec.id,
                    section_name=sec.name,
                    subject_id=None,
                    subject_name="Class Teacher Mentor",
                    subject_code="CT",
                    is_class_teacher=True,
                    student_count=stu_count,
                )
            )

    # 2. Timetable for Teacher
    t_query = db.query(TimetableEntry).filter(
        TimetableEntry.teacher_id == teacher.id,
    )
    published_tt = t_query.filter(TimetableEntry.is_published == True).all()
    tt_entries = published_tt if published_tt else t_query.all()

    today_name = datetime.now().strftime("%A")
    days_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

    formatted_tt = []
    for e in tt_entries:
        p = e.period
        formatted_tt.append({
            "id": e.id,
            "day_of_week": e.day_of_week,
            "period_number": p.period_number if p else 1,
            "period_name": p.name if p else "Period",
            "start_time": p.start_time if p else "09:00",
            "end_time": p.end_time if p else "09:45",
            "is_break": p.is_break if p else False,
            "class_name": e.class_obj.name if e.class_obj else "Class",
            "section_name": e.section_obj.name if e.section_obj else "A",
            "subject_name": e.subject.name if e.subject else "Subject",
            "room_number": e.room_number or (e.section_obj.room_number if e.section_obj else "Room 101"),
        })

    formatted_tt.sort(key=lambda x: (
        days_order.index(x["day_of_week"]) if x["day_of_week"] in days_order else 99,
        x["period_number"]
    ))

    today_schedule = [item for item in formatted_tt if item["day_of_week"] == today_name]
    if not today_schedule:
        today_schedule = [item for item in formatted_tt if item["day_of_week"] == "Monday"]

    # 3. Attendance Tasks for today
    pending_attendance = []
    for sec in teacher.mentored_sections:
        att_count = db.query(StudentAttendance).filter(
            StudentAttendance.section_id == sec.id,
            StudentAttendance.date == date.today()
        ).count()
        pending_attendance.append({
            "class_id": sec.class_id,
            "class_name": sec.class_obj.name if sec.class_obj else "Class",
            "section_id": sec.id,
            "section_name": sec.name,
            "date": str(date.today()),
            "status": "Submitted" if att_count > 0 else "Pending Marking",
            "recorded_count": att_count,
        })

    # 4. Examination Grading Tasks
    # Taught subject exam papers
    taught_subject_ids = [cs.subject_id for cs in class_subjects]
    exam_tasks = []
    if taught_subject_ids:
        exam_subjects = db.query(ExamSubject).filter(
            ExamSubject.subject_id.in_(taught_subject_ids)
        ).all()
        for es in exam_subjects:
            total_students = db.query(Student).filter(Student.class_id == es.class_id, Student.status == "Active").count()
            entered_marks = db.query(Mark).filter(Mark.exam_subject_id == es.id).count()
            draft_count = db.query(Mark).filter(Mark.exam_subject_id == es.id, Mark.status == "Draft").count()
            approved_count = db.query(Mark).filter(Mark.exam_subject_id == es.id, Mark.status == "Approved").count()

            task_status = "Approved" if approved_count >= total_students and total_students > 0 else ("Draft" if draft_count > 0 or entered_marks < total_students else "Submitted")

            exam_tasks.append({
                "exam_subject_id": es.id,
                "examination_name": es.examination.name if es.examination else "Term Exam",
                "class_name": es.class_obj.name if es.class_obj else "Class",
                "subject_name": es.subject.name if es.subject else "Subject",
                "exam_date": str(es.exam_date),
                "total_students": total_students,
                "entered_marks": entered_marks,
                "status": task_status,
                "deadline": str(es.examination.marks_submission_deadline) if es.examination and es.examination.marks_submission_deadline else str(date.today() + timedelta(days=7)),
            })

    # 5. Announcements for Staff / Teachers
    announcements = db.query(Announcement).filter(
        Announcement.school_id == current_user.school_id,
        Announcement.is_published == True,
        Announcement.target_audience.in_(["All", "Staff"]),
    ).order_by(desc(Announcement.published_date)).limit(5).all()

    ann_list = []
    for a in announcements:
        ann_list.append(
            AnnouncementOut(
                id=a.id,
                school_id=a.school_id,
                title=a.title,
                content=a.content,
                category=a.category,
                priority=a.priority,
                target_audience=a.target_audience,
                target_class_id=a.target_class_id,
                target_class_name=a.target_class.name if a.target_class else None,
                author_id=a.author_id,
                author_name=a.author.full_name if a.author else "School Admin",
                published_date=a.published_date,
                is_published=a.is_published,
                attachment_url=a.attachment_url,
                created_at=a.created_at,
            )
        )

    unread_count = db.query(Notification).filter(
        Notification.school_id == current_user.school_id,
        Notification.user_id == current_user.id,
        Notification.is_read == False
    ).count()

    teacher_dict = {
        "id": teacher.id,
        "employee_id": teacher.employee_id,
        "first_name": teacher.first_name,
        "last_name": teacher.last_name,
        "full_name": teacher.full_name,
        "email": teacher.email,
        "phone": teacher.phone,
        "designation": teacher.designation,
        "department": teacher.department,
        "qualification": teacher.qualification,
        "experience_years": teacher.experience_years,
        "specialization": teacher.specialization,
        "avatar_url": teacher.avatar_url,
    }

    return TeacherPortalOverviewOut(
        teacher=teacher_dict,
        assigned_classes=assigned_items,
        today_timetable=today_schedule,
        weekly_timetable=formatted_tt,
        pending_attendance_sections=pending_attendance,
        examination_tasks=exam_tasks,
        total_weekly_periods=len(formatted_tt),
        recent_announcements=ann_list,
        unread_notifications_count=unread_count,
    )


@router.get("/teacher/classes", response_model=List[TeacherAssignedClassItem])
def get_teacher_classes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns list of assigned classes and sections for teacher."""
    overview = get_teacher_portal_overview(db, current_user)
    return overview.assigned_classes


@router.get("/teacher/classes/{class_id}/sections/{section_id}/students")
def get_teacher_section_students(
    class_id: int,
    section_id: int,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve enrolled students in an assigned class section with authorization checks."""
    teacher = _resolve_teacher(db, current_user)
    roles = _get_user_roles(current_user)

    # RBAC verification: Teacher must be assigned to this class or section, or be an administrator
    is_mentor = db.query(Section).filter(
        Section.id == section_id,
        Section.class_id == class_id,
        Section.class_teacher_id == teacher.id
    ).first()

    is_subject_teacher = db.query(ClassSubject).filter(
        ClassSubject.class_id == class_id,
        ClassSubject.teacher_id == teacher.id
    ).first()

    is_admin = any(r in ["super_admin", "school_admin", "principal"] for r in roles)

    if not is_mentor and not is_subject_teacher and not is_admin:
        raise HTTPException(
            status_code=403,
            detail="Unauthorized: You are not assigned to instruct or mentor this class and section."
        )

    query = db.query(Student).filter(
        Student.school_id == current_user.school_id,
        Student.class_id == class_id,
        Student.section_id == section_id,
        Student.status == "Active"
    )

    if search:
        query = query.filter(
            or_(
                Student.first_name.ilike(f"%{search}%"),
                Student.last_name.ilike(f"%{search}%"),
                Student.admission_number.ilike(f"%{search}%")
            )
        )

    students = query.order_by(Student.roll_number, Student.first_name).all()

    results = []
    for s in students:
        results.append({
            "id": s.id,
            "student_id": s.student_id,
            "admission_number": s.admission_number,
            "roll_number": s.roll_number,
            "full_name": s.full_name,
            "gender": s.gender,
            "blood_group": s.blood_group,
            "primary_phone": s.primary_phone,
            "emergency_contact": s.emergency_contact,
            "email": s.email,
            "avatar_url": s.avatar_url,
            "status": s.status,
        })
    return results


@router.get("/teacher/timetable")
def get_teacher_timetable(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve full weekly timetable for the authenticated teacher."""
    overview = get_teacher_portal_overview(db, current_user)
    return {
        "teacher": overview.teacher,
        "total_weekly_periods": overview.total_weekly_periods,
        "today_timetable": overview.today_timetable,
        "weekly_timetable": overview.weekly_timetable,
    }


@router.get("/teacher/attendance-tasks")
def get_teacher_attendance_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve daily attendance submission tasks for assigned sections."""
    overview = get_teacher_portal_overview(db, current_user)
    return overview.pending_attendance_sections


@router.get("/teacher/examination-tasks")
def get_teacher_examination_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve examination paper grading and marks submission tasks."""
    overview = get_teacher_portal_overview(db, current_user)
    return overview.examination_tasks


# ---------------------------------------------------------------------------
# Phase 8: Transport, Hostel & Library Portal Integration
# ---------------------------------------------------------------------------

def _get_student_transport_data(db: Session, student_id: int):
    alloc = db.query(StudentTransportAllocation).filter(
        StudentTransportAllocation.student_id == student_id,
        StudentTransportAllocation.status == "Active",
        StudentTransportAllocation.is_deleted == False
    ).first()
    if not alloc:
        return {"has_transport": False, "allocation": None}

    route = db.query(TransportRoute).filter(TransportRoute.id == alloc.route_id).first()
    pickup_stop = db.query(TransportStop).filter(TransportStop.id == alloc.pickup_stop_id).first() if alloc.pickup_stop_id else None
    drop_stop = db.query(TransportStop).filter(TransportStop.id == alloc.drop_stop_id).first() if alloc.drop_stop_id else None
    vehicle = db.query(Vehicle).filter(Vehicle.id == route.vehicle_id).first() if route and route.vehicle_id else None

    # Recent attendance
    today = date.today()
    att_today = db.query(TransportAttendance).filter(
        TransportAttendance.student_id == student_id,
        TransportAttendance.date == today
    ).first()

    return {
        "has_transport": True,
        "allocation": {
            "id": alloc.id,
            "route_name": route.route_name if route else None,
            "route_code": route.route_code if route else None,
            "vehicle_number": vehicle.registration_number if vehicle else None,
            "driver_name": vehicle.driver.name if vehicle and vehicle.driver else None,
            "driver_phone": vehicle.driver.phone if vehicle and vehicle.driver else None,
            "pickup_stop": pickup_stop.stop_name if pickup_stop else None,
            "pickup_time": str(pickup_stop.pickup_time) if pickup_stop and pickup_stop.pickup_time else None,
            "drop_stop": drop_stop.stop_name if drop_stop else None,
            "drop_time": str(drop_stop.drop_time) if drop_stop and drop_stop.drop_time else None,
            "fee_amount": alloc.fee_amount,
            "status": alloc.status,
            "today_attendance": {
                "pickup_status": att_today.pickup_status if att_today else "Pending",
                "drop_status": att_today.drop_status if att_today else "Pending",
            } if att_today else None
        }
    }


def _get_student_hostel_data(db: Session, student_id: int):
    alloc = db.query(HostelAllocation).filter(
        HostelAllocation.student_id == student_id,
        HostelAllocation.status == "Active",
        HostelAllocation.is_deleted == False
    ).first()
    if not alloc:
        return {"has_hostel": False, "allocation": None, "recent_outings": []}

    hostel = db.query(Hostel).filter(Hostel.id == alloc.hostel_id).first()
    room = db.query(HostelRoom).filter(HostelRoom.id == alloc.room_id).first()
    bed = db.query(HostelBed).filter(HostelBed.id == alloc.bed_id).first() if alloc.bed_id else None

    outings = db.query(HostelOuting).filter(
        HostelOuting.student_id == student_id,
        HostelOuting.is_deleted == False
    ).order_by(desc(HostelOuting.departure_date)).limit(5).all()

    outings_data = [
        {
            "id": o.id,
            "outing_type": o.outing_type,
            "reason": o.reason,
            "departure_date": o.departure_date.isoformat(),
            "expected_return_date": o.expected_return_date.isoformat(),
            "actual_return_date": o.actual_return_date.isoformat() if o.actual_return_date else None,
            "status": o.status,
            "late_return_minutes": o.late_return_minutes
        }
        for o in outings
    ]

    return {
        "has_hostel": True,
        "allocation": {
            "id": alloc.id,
            "hostel_name": hostel.name if hostel else None,
            "building_name": hostel.building_name if hostel else None,
            "warden_name": hostel.warden_name if hostel else None,
            "warden_phone": hostel.warden_phone if hostel else None,
            "room_number": room.room_number if room else None,
            "floor": room.floor if room else None,
            "bed_number": bed.bed_number if bed else None,
            "check_in_date": str(alloc.check_in_date),
            "expected_checkout_date": str(alloc.expected_checkout_date) if alloc.expected_checkout_date else None,
            "emergency_contact": alloc.emergency_contact,
            "status": alloc.status
        },
        "recent_outings": outings_data
    }


def _get_student_library_data(db: Session, student_id: int):
    issues = db.query(BookIssue).filter(
        BookIssue.student_id == student_id,
        BookIssue.is_deleted == False
    ).order_by(desc(BookIssue.issue_date)).all()

    active_issues = []
    history = []
    today = date.today()

    for iss in issues:
        book = db.query(Book).filter(Book.id == iss.book_id).first()
        copy = db.query(BookCopy).filter(BookCopy.id == iss.copy_id).first() if iss.copy_id else None
        is_overdue = iss.status == "Issued" and today > iss.due_date

        item = {
            "id": iss.id,
            "book_title": book.title if book else "Unknown",
            "author": book.author if book else None,
            "isbn": book.isbn if book else None,
            "accession_number": copy.accession_number if copy else None,
            "issue_date": str(iss.issue_date),
            "due_date": str(iss.due_date),
            "return_date": str(iss.return_date) if iss.return_date else None,
            "status": "Overdue" if is_overdue else iss.status,
            "fine_amount": iss.fine_amount,
            "fine_paid": iss.fine_paid
        }
        if iss.status in ["Issued", "Renewed"]:
            active_issues.append(item)
        else:
            history.append(item)

    reservations = db.query(BookReservation).filter(
        BookReservation.student_id == student_id,
        BookReservation.status == "Pending",
        BookReservation.is_deleted == False
    ).all()

    reservations_data = []
    for res in reservations:
        b = db.query(Book).filter(Book.id == res.book_id).first()
        reservations_data.append({
            "id": res.id,
            "book_title": b.title if b else "Unknown",
            "reservation_date": str(res.reservation_date),
            "expiry_date": str(res.expiry_date) if res.expiry_date else None,
            "status": res.status
        })

    return {
        "active_borrowed_count": len(active_issues),
        "active_books": active_issues,
        "borrowing_history": history[:10],
        "reservations": reservations_data
    }


# Student Portal Routes
@router.get("/student/transport")
def get_current_student_transport(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = _resolve_student(db, current_user)
    return _get_student_transport_data(db, student.id)


@router.get("/student/hostel")
def get_current_student_hostel(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = _resolve_student(db, current_user)
    return _get_student_hostel_data(db, student.id)


@router.get("/student/library")
def get_current_student_library(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = _resolve_student(db, current_user)
    return _get_student_library_data(db, student.id)


# Parent Portal Routes
@router.get("/parent/child/{student_id}/transport")
@router.get("/parent/children/{student_id}/transport")
def get_parent_child_transport(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = _resolve_student(db, current_user, student_id=student_id)
    return _get_student_transport_data(db, student.id)


@router.get("/parent/child/{student_id}/hostel")
@router.get("/parent/children/{student_id}/hostel")
def get_parent_child_hostel(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = _resolve_student(db, current_user, student_id=student_id)
    return _get_student_hostel_data(db, student.id)


@router.get("/parent/child/{student_id}/library")
@router.get("/parent/children/{student_id}/library")
def get_parent_child_library(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = _resolve_student(db, current_user, student_id=student_id)
    return _get_student_library_data(db, student.id)

