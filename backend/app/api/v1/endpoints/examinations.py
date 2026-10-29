from fastapi import APIRouter, Depends, HTTPException, status, Query, Response
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, and_, func, text
from typing import List, Optional, Dict, Any
from datetime import datetime, date, timedelta

from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole, get_user_role_slugs
from app.models.user import User
from app.models.school import School, AcademicYear, SchoolSetting
from app.models.academic import Class, Section, StudentEnrollment
from app.models.subject import Subject, ClassSubject, TeacherSubjectAllocation
from app.models.teacher import Teacher
from app.models.student import Student, Guardian, StudentGuardian
from app.models.attendance import StudentAttendance
from app.models.examination import (
    Examination,
    ExamSubject,
    Mark,
    ReportCard,
    GradingScale,
    GradingScaleRule,
    ExaminationRegistration,
    ResultCorrectionRequest,
    ExaminationAuditLog
)
from app.schemas.examination import (
    ExaminationCreate,
    ExaminationUpdate,
    ExaminationStatusUpdate,
    ExaminationOut,
    ExamSubjectCreate,
    ExamSubjectUpdate,
    ExamSubjectOut,
    ScheduleConflictCheckRequest,
    ScheduleConflictCheckResult,
    StudentEligibilityOut,
    StudentEligibilityUpdateRequest,
    MarkEntryItem,
    BulkMarksEntryRequest,
    StudentMarkItem,
    ExamSubjectMarksSheetOut,
    MarksSubmitRequest,
    MarksReturnRequest,
    MarksApproveRequest,
    GradingScaleCreate,
    GradingScaleOut,
    GradingScaleRuleBase,
    ReportCardOut,
    ReportCardSubjectItem,
    GenerateReportCardsRequest,
    ResultCorrectionRequestCreate,
    ResultCorrectionReviewRequest,
    ResultCorrectionRequestOut,
    ExaminationAnalyticsOut,
    SubjectAverageItem,
    ClassPerformanceItem,
    StudentSupportItem
)
from app.services.grade_service import calculate_cbse_grade, calculate_grade_with_scale, calculate_overall_metrics
from app.services.audit_service import log_activity

# Main router for /examinations
router = APIRouter()

# Specialized routers for RESTful standard endpoints
schedules_router = APIRouter()
marks_router = APIRouter()
results_router = APIRouter()
report_cards_router = APIRouter()
grading_scales_router = APIRouter()
analytics_router = APIRouter()


def _is_admin_or_principal(user: User) -> bool:
    role_slugs = get_user_role_slugs(user)
    return any(r in role_slugs for r in ["super_admin", "school_admin", "principal", "academic_coordinator"])


def _check_teacher_assignment(db: Session, user: User, class_id: int, subject_id: int):
    """Enforces that teachers can only modify marks for their assigned class and subject."""
    if _is_admin_or_principal(user):
        return True
    
    teacher = db.query(Teacher).filter(Teacher.user_id == user.id).first()
    if not teacher:
        raise HTTPException(status_code=403, detail="You do not have a teacher profile associated with your user account.")
    
    alloc = db.query(TeacherSubjectAllocation).filter(
        TeacherSubjectAllocation.teacher_id == teacher.id,
        TeacherSubjectAllocation.class_id == class_id,
        TeacherSubjectAllocation.subject_id == subject_id,
        TeacherSubjectAllocation.status == "Active"
    ).first()
    
    if not alloc:
        raise HTTPException(status_code=403, detail="You are not authorized to record marks for this subject and class.")
    return True


# ==============================================================================
# 1. EXAMINATIONS CRUD & LIFECYCLE
# ==============================================================================

@router.get("", response_model=List[ExaminationOut])
def list_examinations(
    academic_year_id: Optional[int] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    exam_type: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = db.query(Examination).filter(Examination.school_id == school_id, Examination.is_deleted == False)

    if academic_year_id:
        query = query.filter(Examination.academic_year_id == academic_year_id)
    if status_filter:
        query = query.filter(Examination.status == status_filter)
    if exam_type:
        query = query.filter(Examination.exam_type == exam_type)
    if search:
        query = query.filter(
            or_(
                Examination.name.ilike(f"%{search}%"),
                Examination.exam_code.ilike(f"%{search}%"),
                Examination.description.ilike(f"%{search}%")
            )
        )

    exams = query.order_by(Examination.start_date.desc()).all()
    results = []
    for ex in exams:
        cnt = db.query(ExamSubject).filter(ExamSubject.examination_id == ex.id, ExamSubject.is_deleted == False).count()
        reg_cnt = db.query(ExaminationRegistration).filter(ExaminationRegistration.examination_id == ex.id, ExaminationRegistration.is_eligible == True).count()
        acad_year = db.query(AcademicYear).filter(AcademicYear.id == ex.academic_year_id).first()
        
        results.append(
            ExaminationOut(
                id=ex.id,
                school_id=ex.school_id,
                academic_year_id=ex.academic_year_id,
                academic_year_name=acad_year.name if acad_year else None,
                name=ex.name,
                exam_code=ex.exam_code,
                exam_type=ex.exam_type,
                status=ex.status,
                start_date=ex.start_date,
                end_date=ex.end_date,
                marks_submission_deadline=ex.marks_submission_deadline,
                marks_published_date=ex.marks_published_date,
                description=ex.description,
                cancellation_reason=ex.cancellation_reason,
                applicable_class_ids=ex.applicable_class_ids,
                is_published=ex.is_published,
                published_at=ex.published_at,
                created_at=ex.created_at,
                subject_count=cnt,
                total_registered_students=reg_cnt
            )
        )
    return results


@router.post("", response_model=ExaminationOut, status_code=status.HTTP_201_CREATED)
def create_examination(
    data: ExaminationCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    
    # Date validation
    if data.start_date > data.end_date:
        raise HTTPException(status_code=400, detail="Examination start date cannot be after end date.")
    
    acad_year_id = data.academic_year_id
    if not acad_year_id:
        curr_year = db.query(AcademicYear).filter(AcademicYear.school_id == school_id, AcademicYear.is_current == True).first()
        acad_year_id = curr_year.id if curr_year else 1

    # Unique exam code check if provided
    exam_code = data.exam_code
    if not exam_code:
        # Generate automatic code
        cnt = db.query(Examination).filter(Examination.school_id == school_id).count()
        exam_code = f"EXAM-{datetime.utcnow().year}-{cnt + 1:03d}"
    else:
        existing = db.query(Examination).filter(
            Examination.school_id == school_id,
            Examination.exam_code == exam_code,
            Examination.is_deleted == False
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Examination code '{exam_code}' already exists in this school.")

    exam = Examination(
        school_id=school_id,
        academic_year_id=acad_year_id,
        name=data.name,
        exam_code=exam_code,
        exam_type=data.exam_type,
        status="Draft",
        start_date=data.start_date,
        end_date=data.end_date,
        marks_submission_deadline=data.marks_submission_deadline,
        marks_published_date=data.marks_published_date,
        description=data.description,
        applicable_class_ids=data.applicable_class_ids,
        created_by_id=current_user.id
    )
    db.add(exam)
    db.commit()
    db.refresh(exam)

    log_activity(
        db=db,
        user=current_user,
        action="EXAMINATION_CREATED",
        entity_type="Examination",
        entity_id=str(exam.id),
        details={"name": exam.name, "type": exam.exam_type, "code": exam.exam_code}
    )

    acad_year = db.query(AcademicYear).filter(AcademicYear.id == exam.academic_year_id).first()

    return ExaminationOut(
        id=exam.id,
        school_id=exam.school_id,
        academic_year_id=exam.academic_year_id,
        academic_year_name=acad_year.name if acad_year else None,
        name=exam.name,
        exam_code=exam.exam_code,
        exam_type=exam.exam_type,
        status=exam.status,
        start_date=exam.start_date,
        end_date=exam.end_date,
        marks_submission_deadline=exam.marks_submission_deadline,
        marks_published_date=exam.marks_published_date,
        description=exam.description,
        cancellation_reason=exam.cancellation_reason,
        applicable_class_ids=exam.applicable_class_ids,
        is_published=exam.is_published,
        published_at=exam.published_at,
        created_at=exam.created_at,
        subject_count=0,
        total_registered_students=0
    )


@router.get("/{exam_id}", response_model=ExaminationOut)
def get_examination(
    exam_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.school_id == school_id, Examination.is_deleted == False).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    cnt = db.query(ExamSubject).filter(ExamSubject.examination_id == exam.id, ExamSubject.is_deleted == False).count()
    reg_cnt = db.query(ExaminationRegistration).filter(ExaminationRegistration.examination_id == exam.id, ExaminationRegistration.is_eligible == True).count()
    acad_year = db.query(AcademicYear).filter(AcademicYear.id == exam.academic_year_id).first()

    return ExaminationOut(
        id=exam.id,
        school_id=exam.school_id,
        academic_year_id=exam.academic_year_id,
        academic_year_name=acad_year.name if acad_year else None,
        name=exam.name,
        exam_code=exam.exam_code,
        exam_type=exam.exam_type,
        status=exam.status,
        start_date=exam.start_date,
        end_date=exam.end_date,
        marks_submission_deadline=exam.marks_submission_deadline,
        marks_published_date=exam.marks_published_date,
        description=exam.description,
        cancellation_reason=exam.cancellation_reason,
        applicable_class_ids=exam.applicable_class_ids,
        is_published=exam.is_published,
        published_at=exam.published_at,
        created_at=exam.created_at,
        subject_count=cnt,
        total_registered_students=reg_cnt
    )


@router.put("/{exam_id}", response_model=ExaminationOut)
def update_examination(
    exam_id: int,
    data: ExaminationUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.school_id == school_id, Examination.is_deleted == False).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    if exam.status == "Published":
        raise HTTPException(status_code=400, detail="Published examinations cannot be directly edited. Use controlled correction.")

    if data.name is not None:
        exam.name = data.name
    if data.exam_type is not None:
        exam.exam_type = data.exam_type
    if data.description is not None:
        exam.description = data.description
    if data.applicable_class_ids is not None:
        exam.applicable_class_ids = data.applicable_class_ids
    if data.marks_submission_deadline is not None:
        exam.marks_submission_deadline = data.marks_submission_deadline
    if data.marks_published_date is not None:
        exam.marks_published_date = data.marks_published_date

    s_date = data.start_date or exam.start_date
    e_date = data.end_date or exam.end_date
    if s_date > e_date:
        raise HTTPException(status_code=400, detail="Start date cannot be after end date.")
    exam.start_date = s_date
    exam.end_date = e_date

    if data.exam_code and data.exam_code != exam.exam_code:
        dup = db.query(Examination).filter(
            Examination.school_id == school_id,
            Examination.exam_code == data.exam_code,
            Examination.id != exam.id,
            Examination.is_deleted == False
        ).first()
        if dup:
            raise HTTPException(status_code=400, detail=f"Examination code '{data.exam_code}' is already in use.")
        exam.exam_code = data.exam_code

    db.commit()
    db.refresh(exam)

    log_activity(
        db=db,
        user=current_user,
        action="EXAMINATION_UPDATED",
        entity_type="Examination",
        entity_id=str(exam.id),
        details={"name": exam.name, "code": exam.exam_code}
    )

    cnt = db.query(ExamSubject).filter(ExamSubject.examination_id == exam.id, ExamSubject.is_deleted == False).count()
    reg_cnt = db.query(ExaminationRegistration).filter(ExaminationRegistration.examination_id == exam.id, ExaminationRegistration.is_eligible == True).count()
    acad_year = db.query(AcademicYear).filter(AcademicYear.id == exam.academic_year_id).first()

    return ExaminationOut(
        id=exam.id,
        school_id=exam.school_id,
        academic_year_id=exam.academic_year_id,
        academic_year_name=acad_year.name if acad_year else None,
        name=exam.name,
        exam_code=exam.exam_code,
        exam_type=exam.exam_type,
        status=exam.status,
        start_date=exam.start_date,
        end_date=exam.end_date,
        marks_submission_deadline=exam.marks_submission_deadline,
        marks_published_date=exam.marks_published_date,
        description=exam.description,
        cancellation_reason=exam.cancellation_reason,
        applicable_class_ids=exam.applicable_class_ids,
        is_published=exam.is_published,
        published_at=exam.published_at,
        created_at=exam.created_at,
        subject_count=cnt,
        total_registered_students=reg_cnt
    )


@router.patch("/{exam_id}/status")
def update_examination_status(
    exam_id: int,
    data: ExaminationStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.school_id == school_id, Examination.is_deleted == False).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    valid_statuses = ["Draft", "Scheduled", "In Progress", "Completed", "Results Processing", "Published", "Archived", "Cancelled"]
    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{data.status}'. Must be one of {valid_statuses}")

    if data.status == "Cancelled" and not data.cancellation_reason:
        raise HTTPException(status_code=400, detail="A recorded reason is required when cancelling an examination.")

    old_status = exam.status
    exam.status = data.status
    if data.cancellation_reason:
        exam.cancellation_reason = data.cancellation_reason

    if data.status == "Published":
        exam.is_published = True
        exam.published_at = datetime.utcnow()
        # Lock marks & publish existing report cards
        db.query(ReportCard).filter(ReportCard.examination_id == exam.id).update(
            {"is_published": True, "published_at": datetime.utcnow()}
        )
        db.query(Mark).filter(Mark.exam_subject_id.in_(
            db.query(ExamSubject.id).filter(ExamSubject.examination_id == exam.id)
        )).update({"status": "Published"}, synchronize_session=False)

    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="EXAMINATION_STATUS_CHANGED",
        entity_type="Examination",
        entity_id=str(exam.id),
        details={"old_status": old_status, "new_status": data.status, "reason": data.cancellation_reason}
    )

    if data.status == "Published":
        try:
            from app.services.notification_service import notify_exam_published
            notify_exam_published(
                db=db,
                school_id=exam.school_id,
                exam_name=exam.name,
                start_date=str(exam.start_date),
            )
        except Exception:
            pass
        return {"message": f"Examination '{exam.name}' results successfully published.", "status": data.status}
    return {"message": f"Examination '{exam.name}' status updated to {data.status}.", "status": data.status}


@router.put("/{exam_id}/publish")
def publish_examination(
    exam_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    """Legacy and shortcut endpoint to publish an examination and its report cards."""
    res = update_examination_status(
        exam_id=exam_id,
        data=ExaminationStatusUpdate(status="Published"),
        current_user=current_user,
        db=db
    )
    return {"message": f"Examination results successfully published.", "status": "Published"}


# ==============================================================================
# 2. EXAMINATION SUBJECTS & SCHEDULING (DATE SHEET)
# ==============================================================================

@router.get("/{exam_id}/subjects", response_model=List[ExamSubjectOut])
@router.get("/{exam_id}/date-sheet", response_model=List[ExamSubjectOut])
def get_exam_subjects(
    exam_id: int,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    query = (
        db.query(ExamSubject)
        .options(
            joinedload(ExamSubject.class_obj),
            joinedload(ExamSubject.section),
            joinedload(ExamSubject.subject),
            joinedload(ExamSubject.invigilator)
        )
        .filter(ExamSubject.examination_id == exam_id, ExamSubject.is_deleted == False)
    )

    if class_id:
        query = query.filter(ExamSubject.class_id == class_id)
    if section_id:
        query = query.filter(ExamSubject.section_id == section_id)

    subjects = query.order_by(ExamSubject.exam_date.asc(), ExamSubject.start_time.asc()).all()

    return [
        ExamSubjectOut(
            id=s.id,
            examination_id=s.examination_id,
            class_id=s.class_id,
            section_id=s.section_id,
            subject_id=s.subject_id,
            exam_date=s.exam_date,
            start_time=s.start_time,
            end_time=s.end_time,
            max_theory_marks=s.max_theory_marks,
            max_practical_marks=s.max_practical_marks,
            max_internal_marks=s.max_internal_marks,
            max_marks=s.max_marks,
            pass_marks=s.pass_marks,
            is_compulsory=s.is_compulsory,
            is_graded_only=s.is_graded_only,
            contributes_to_total=s.contributes_to_total,
            instructions=s.instructions,
            room_number=s.room_number,
            invigilator_id=s.invigilator_id,
            class_name=s.class_obj.name if s.class_obj else None,
            section_name=s.section.name if s.section else None,
            subject_name=s.subject.name if s.subject else None,
            subject_code=s.subject.code if s.subject else None,
            invigilator_name=s.invigilator.full_name if s.invigilator else None
        )
        for s in subjects
    ]


@router.post("/{exam_id}/subjects", response_model=ExamSubjectOut, status_code=status.HTTP_201_CREATED)
@router.post("/{exam_id}/schedule-subject", response_model=ExamSubjectOut, status_code=status.HTTP_201_CREATED)
def schedule_exam_subject(
    exam_id: int,
    data: ExamSubjectCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.is_deleted == False).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    # Time validation: start before end
    if data.start_time >= data.end_time:
        raise HTTPException(status_code=400, detail="Examination start time must precede end time.")

    # Exam date within exam range
    if data.exam_date < exam.start_date or data.exam_date > exam.end_date:
        raise HTTPException(
            status_code=400,
            detail=f"Scheduled date ({data.exam_date}) must be within the examination window ({exam.start_date} to {exam.end_date})."
        )

    # Validate that subject belongs to school and class
    cls = db.query(Class).filter(Class.id == data.class_id).first()
    if not cls or cls.school_id != exam.school_id:
        raise HTTPException(status_code=400, detail="Invalid class selected for this school.")

    sub = db.query(Subject).filter(Subject.id == data.subject_id).first()
    if not sub or sub.school_id != exam.school_id:
        raise HTTPException(status_code=400, detail="Invalid subject selected for this school.")

    if data.pass_marks > data.max_marks:
        raise HTTPException(status_code=400, detail=f"Passing marks ({data.pass_marks}) cannot exceed maximum marks ({data.max_marks}).")

    theory = data.max_theory_marks if data.max_theory_marks is not None else round(data.max_marks * 0.8, 1)
    pract = data.max_practical_marks if data.max_practical_marks is not None else 0.0
    intern = data.max_internal_marks if data.max_internal_marks is not None else round(data.max_marks * 0.2, 1)
    effective_max = data.max_marks

    # Prevent duplicate subject configuration for same exam, class, and section
    dup_query = db.query(ExamSubject).filter(
        ExamSubject.examination_id == exam_id,
        ExamSubject.class_id == data.class_id,
        ExamSubject.subject_id == data.subject_id,
        ExamSubject.is_deleted == False
    )
    if data.section_id:
        dup_query = dup_query.filter(or_(ExamSubject.section_id == data.section_id, ExamSubject.section_id == None))
    existing = dup_query.first()
    if existing:
        raise HTTPException(status_code=400, detail="This subject is already scheduled for this class in this examination.")

    # Conflict checking for room and invigilator
    if data.room_number:
        room_clash = db.query(ExamSubject).filter(
            ExamSubject.exam_date == data.exam_date,
            ExamSubject.room_number == data.room_number,
            ExamSubject.is_deleted == False,
            or_(
                and_(ExamSubject.start_time <= data.start_time, ExamSubject.end_time > data.start_time),
                and_(ExamSubject.start_time < data.end_time, ExamSubject.end_time >= data.end_time)
            )
        ).first()
        if room_clash:
            raise HTTPException(
                status_code=400,
                detail=f"Room conflict: '{data.room_number}' is already booked for another examination session between {room_clash.start_time} and {room_clash.end_time}."
            )

    if data.invigilator_id:
        invig = db.query(Teacher).filter(Teacher.id == data.invigilator_id).first()
        if not invig or invig.school_id != exam.school_id:
            raise HTTPException(status_code=400, detail="Invigilator not found in this school.")
        if invig.status and invig.status != "Active":
            raise HTTPException(status_code=400, detail="Inactive teacher cannot be assigned as invigilator.")

        invig_clash = db.query(ExamSubject).filter(
            ExamSubject.exam_date == data.exam_date,
            ExamSubject.invigilator_id == data.invigilator_id,
            ExamSubject.is_deleted == False,
            or_(
                and_(ExamSubject.start_time <= data.start_time, ExamSubject.end_time > data.start_time),
                and_(ExamSubject.start_time < data.end_time, ExamSubject.end_time >= data.end_time)
            )
        ).first()
        if invig_clash:
            raise HTTPException(
                status_code=400,
                detail=f"Invigilator conflict: {invig.full_name} is already assigned to invigilate another examination session on this date and time."
            )

    subject_sched = ExamSubject(
        examination_id=exam_id,
        class_id=data.class_id,
        section_id=data.section_id,
        subject_id=data.subject_id,
        exam_date=data.exam_date,
        start_time=data.start_time,
        end_time=data.end_time,
        max_theory_marks=theory,
        max_practical_marks=pract,
        max_internal_marks=intern,
        max_marks=effective_max,
        pass_marks=data.pass_marks,
        is_compulsory=data.is_compulsory,
        is_graded_only=data.is_graded_only,
        contributes_to_total=data.contributes_to_total,
        instructions=data.instructions,
        room_number=data.room_number,
        invigilator_id=data.invigilator_id
    )
    db.add(subject_sched)
    db.commit()
    db.refresh(subject_sched)

    sec = db.query(Section).filter(Section.id == subject_sched.section_id).first() if subject_sched.section_id else None
    inv = db.query(Teacher).filter(Teacher.id == subject_sched.invigilator_id).first() if subject_sched.invigilator_id else None

    return ExamSubjectOut(
        id=subject_sched.id,
        examination_id=subject_sched.examination_id,
        class_id=subject_sched.class_id,
        section_id=subject_sched.section_id,
        subject_id=subject_sched.subject_id,
        exam_date=subject_sched.exam_date,
        start_time=subject_sched.start_time,
        end_time=subject_sched.end_time,
        max_theory_marks=subject_sched.max_theory_marks,
        max_practical_marks=subject_sched.max_practical_marks,
        max_internal_marks=subject_sched.max_internal_marks,
        max_marks=subject_sched.max_marks,
        pass_marks=subject_sched.pass_marks,
        is_compulsory=subject_sched.is_compulsory,
        is_graded_only=subject_sched.is_graded_only,
        contributes_to_total=subject_sched.contributes_to_total,
        instructions=subject_sched.instructions,
        room_number=subject_sched.room_number,
        invigilator_id=subject_sched.invigilator_id,
        class_name=cls.name if cls else None,
        section_name=sec.name if sec else None,
        subject_name=sub.name if sub else None,
        subject_code=sub.code if sub else None,
        invigilator_name=inv.full_name if inv else None
    )


# Specialized /examination-schedules router
@schedules_router.get("", response_model=List[ExamSubjectOut])
def list_schedules(
    examination_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    date_val: Optional[date] = Query(None, alias="date"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(ExamSubject)
        .join(Examination, Examination.id == ExamSubject.examination_id)
        .filter(Examination.school_id == school_id, ExamSubject.is_deleted == False)
    )
    if examination_id:
        query = query.filter(ExamSubject.examination_id == examination_id)
    if class_id:
        query = query.filter(ExamSubject.class_id == class_id)
    if section_id:
        query = query.filter(ExamSubject.section_id == section_id)
    if date_val:
        query = query.filter(ExamSubject.exam_date == date_val)

    subjects = query.order_by(ExamSubject.exam_date.asc(), ExamSubject.start_time.asc()).all()
    return [
        ExamSubjectOut(
            id=s.id,
            examination_id=s.examination_id,
            class_id=s.class_id,
            section_id=s.section_id,
            subject_id=s.subject_id,
            exam_date=s.exam_date,
            start_time=s.start_time,
            end_time=s.end_time,
            max_theory_marks=s.max_theory_marks,
            max_practical_marks=s.max_practical_marks,
            max_internal_marks=s.max_internal_marks,
            max_marks=s.max_marks,
            pass_marks=s.pass_marks,
            is_compulsory=s.is_compulsory,
            is_graded_only=s.is_graded_only,
            contributes_to_total=s.contributes_to_total,
            instructions=s.instructions,
            room_number=s.room_number,
            invigilator_id=s.invigilator_id,
            class_name=s.class_obj.name if s.class_obj else None,
            section_name=s.section.name if s.section else None,
            subject_name=s.subject.name if s.subject else None,
            subject_code=s.subject.code if s.subject else None,
            invigilator_name=s.invigilator.full_name if s.invigilator else None
        )
        for s in subjects
    ]


@schedules_router.post("", response_model=ExamSubjectOut, status_code=status.HTTP_201_CREATED)
def create_schedule(
    data: ExamSubjectCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    if not data.examination_id:
        raise HTTPException(status_code=400, detail="examination_id is required in schedule payload.")
    return schedule_exam_subject(exam_id=data.examination_id, data=data, current_user=current_user, db=db)


@schedules_router.put("/{schedule_id}", response_model=ExamSubjectOut)
def update_schedule(
    schedule_id: int,
    data: ExamSubjectUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    sched = db.query(ExamSubject).filter(ExamSubject.id == schedule_id, ExamSubject.is_deleted == False).first()
    if not sched:
        raise HTTPException(status_code=404, detail="Schedule entry not found")

    if data.exam_date:
        sched.exam_date = data.exam_date
    if data.start_time:
        sched.start_time = data.start_time
    if data.end_time:
        sched.end_time = data.end_time
    if data.room_number is not None:
        sched.room_number = data.room_number
    if data.invigilator_id is not None:
        sched.invigilator_id = data.invigilator_id
    if data.max_marks is not None:
        sched.max_marks = data.max_marks
    if data.pass_marks is not None:
        sched.pass_marks = data.pass_marks
    if data.instructions is not None:
        sched.instructions = data.instructions

    db.commit()
    db.refresh(sched)
    return sched


@schedules_router.delete("/{schedule_id}")
def delete_schedule(
    schedule_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    sched = db.query(ExamSubject).filter(ExamSubject.id == schedule_id, ExamSubject.is_deleted == False).first()
    if not sched:
        raise HTTPException(status_code=404, detail="Schedule entry not found")
    
    # Soft delete
    sched.is_deleted = True
    db.commit()
    return {"message": "Examination schedule entry deleted successfully."}


@schedules_router.post("/validate", response_model=ScheduleConflictCheckResult)
def validate_schedule_conflicts(
    req: ScheduleConflictCheckRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    conflicts = []
    
    # 1. Room conflict
    if req.room_number:
        q = db.query(ExamSubject).filter(
            ExamSubject.exam_date == req.exam_date,
            ExamSubject.room_number == req.room_number,
            ExamSubject.is_deleted == False,
            or_(
                and_(ExamSubject.start_time <= req.start_time, ExamSubject.end_time > req.start_time),
                and_(ExamSubject.start_time < req.end_time, ExamSubject.end_time >= req.end_time)
            )
        )
        if req.exclude_schedule_id:
            q = q.filter(ExamSubject.id != req.exclude_schedule_id)
        clash = q.first()
        if clash:
            conflicts.append(f"Room '{req.room_number}' is already occupied on {req.exam_date} between {clash.start_time} and {clash.end_time}.")

    # 2. Invigilator conflict
    if req.invigilator_id:
        q = db.query(ExamSubject).filter(
            ExamSubject.exam_date == req.exam_date,
            ExamSubject.invigilator_id == req.invigilator_id,
            ExamSubject.is_deleted == False,
            or_(
                and_(ExamSubject.start_time <= req.start_time, ExamSubject.end_time > req.start_time),
                and_(ExamSubject.start_time < req.end_time, ExamSubject.end_time >= req.end_time)
            )
        )
        if req.exclude_schedule_id:
            q = q.filter(ExamSubject.id != req.exclude_schedule_id)
        clash = q.first()
        if clash:
            inv = db.query(Teacher).filter(Teacher.id == req.invigilator_id).first()
            inv_name = inv.full_name if inv else f"Teacher #{req.invigilator_id}"
            conflicts.append(f"Invigilator '{inv_name}' is already scheduled on {req.exam_date} between {clash.start_time} and {clash.end_time}.")

    # 3. Class/Section overlap conflict
    q_class = db.query(ExamSubject).filter(
        ExamSubject.exam_date == req.exam_date,
        ExamSubject.class_id == req.class_id,
        ExamSubject.is_deleted == False,
        or_(
            and_(ExamSubject.start_time <= req.start_time, ExamSubject.end_time > req.start_time),
            and_(ExamSubject.start_time < req.end_time, ExamSubject.end_time >= req.end_time)
        )
    )
    if req.section_id:
        q_class = q_class.filter(or_(ExamSubject.section_id == req.section_id, ExamSubject.section_id == None))
    if req.exclude_schedule_id:
        q_class = q_class.filter(ExamSubject.id != req.exclude_schedule_id)
    class_clash = q_class.first()
    if class_clash:
        conflicts.append(f"Class already has an examination ({class_clash.subject.name if class_clash.subject else 'Subject'}) during the same time window.")

    return ScheduleConflictCheckResult(
        has_conflict=len(conflicts) > 0,
        conflicts=conflicts
    )


# ==============================================================================
# 3. STUDENT ELIGIBILITY & REGISTRATION
# ==============================================================================

@router.get("/{exam_id}/eligible-students", response_model=List[StudentEligibilityOut])
def get_eligible_students(
    exam_id: int,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.school_id == school_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    # Determine applicable classes
    sched_classes = [c[0] for c in db.query(ExamSubject.class_id).filter(ExamSubject.examination_id == exam.id, ExamSubject.is_deleted == False).distinct().all()]
    if exam.applicable_class_ids:
        sched_classes = list(set(sched_classes + exam.applicable_class_ids))

    st_query = db.query(Student).filter(
        Student.school_id == school_id,
        Student.status == "Active",
        Student.is_deleted == False
    )

    if class_id:
        st_query = st_query.filter(Student.class_id == class_id)
    elif sched_classes:
        st_query = st_query.filter(Student.class_id.in_(sched_classes))

    if section_id:
        st_query = st_query.filter(Student.section_id == section_id)

    students = st_query.order_by(Student.class_id.asc(), Student.roll_number.asc().nullslast(), Student.first_name.asc()).all()

    # Get existing registrations
    reg_map = {
        r.student_id: r
        for r in db.query(ExaminationRegistration).filter(ExaminationRegistration.examination_id == exam_id).all()
    }

    results = []
    for st in students:
        reg = reg_map.get(st.id)

        # Pull actual attendance percentage
        total_days = db.query(StudentAttendance).filter(StudentAttendance.student_id == st.id).count()
        if total_days > 0:
            present_days = db.query(StudentAttendance).filter(
                StudentAttendance.student_id == st.id,
                StudentAttendance.status.in_(["Present", "Late"])
            ).count()
            att_pct = round((present_days / total_days * 100.0), 1)
        else:
            att_pct = 95.0

        is_eligible = reg.is_eligible if reg else (att_pct >= 60.0)
        reason = reg.ineligibility_reason if reg else (None if is_eligible else "Low Attendance (<60%)")
        is_ex = reg.is_exempt if reg else False

        results.append(
            StudentEligibilityOut(
                registration_id=reg.id if reg else None,
                student_id=st.id,
                student_code=st.student_id,
                full_name=st.full_name,
                admission_number=st.admission_number,
                class_id=st.class_id,
                class_name=st.class_obj.name if st.class_obj else "Class",
                section_id=st.section_id,
                section_name=st.section_obj.name if st.section_obj else None,
                roll_number=st.roll_number,
                attendance_percentage=att_pct,
                is_eligible=is_eligible,
                ineligibility_reason=reason,
                is_exempt=is_ex
            )
        )
    return results


@router.post("/{exam_id}/register-students")
def register_students(
    exam_id: int,
    req: StudentEligibilityUpdateRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.school_id == school_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    updated_count = 0
    for sid in req.student_ids:
        st = db.query(Student).filter(Student.id == sid, Student.school_id == school_id).first()
        if not st:
            continue

        existing = db.query(ExaminationRegistration).filter(
            ExaminationRegistration.examination_id == exam_id,
            ExaminationRegistration.student_id == sid
        ).first()

        if existing:
            existing.is_eligible = req.is_eligible
            existing.ineligibility_reason = req.ineligibility_reason
            existing.is_exempt = req.is_exempt
            existing.exception_approved_by_id = current_user.id
        else:
            reg = ExaminationRegistration(
                school_id=school_id,
                examination_id=exam_id,
                student_id=sid,
                class_id=st.class_id,
                section_id=st.section_id,
                is_eligible=req.is_eligible,
                ineligibility_reason=req.ineligibility_reason,
                is_exempt=req.is_exempt,
                exception_approved_by_id=current_user.id
            )
            db.add(reg)
        updated_count += 1

    db.commit()
    return {"message": f"Updated examination registration for {updated_count} students.", "count": updated_count}


# ==============================================================================
# 4. MARKS ENTRY, WORKFLOW & BULK PERSISTENCE
# ==============================================================================

@router.get("/subjects/{exam_subject_id}/marks-sheet", response_model=ExamSubjectMarksSheetOut)
def get_exam_subject_marks_sheet(
    exam_subject_id: int,
    section_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    es = (
        db.query(ExamSubject)
        .options(
            joinedload(ExamSubject.examination),
            joinedload(ExamSubject.class_obj),
            joinedload(ExamSubject.section),
            joinedload(ExamSubject.subject)
        )
        .filter(ExamSubject.id == exam_subject_id, ExamSubject.is_deleted == False)
        .first()
    )
    if not es:
        raise HTTPException(status_code=404, detail="Exam subject not found")

    # Fetch eligible students in this class
    st_query = db.query(Student).filter(
        Student.class_id == es.class_id,
        Student.status == "Active",
        Student.is_deleted == False
    )
    sec_id = section_id or es.section_id
    if sec_id:
        st_query = st_query.filter(Student.section_id == sec_id)

    students = st_query.order_by(Student.roll_number.asc().nullslast(), Student.first_name.asc()).all()

    # Fetch existing marks for this exam_subject
    existing_marks = {
        m.student_id: m
        for m in db.query(Mark).filter(Mark.exam_subject_id == es.id).all()
    }

    records = []
    sheet_status = "Draft"
    all_statuses = []

    for st in students:
        mk = existing_marks.get(st.id)
        if mk:
            all_statuses.append(mk.status)
        records.append(
            StudentMarkItem(
                id=mk.id if mk else None,
                student_id=st.id,
                student_code=st.student_id,
                full_name=st.full_name,
                roll_number=st.roll_number,
                theory_marks=mk.theory_marks if mk else None,
                practical_marks=mk.practical_marks if mk else None,
                internal_marks=mk.internal_marks if mk else None,
                marks_obtained=mk.marks_obtained if mk else None,
                is_absent=mk.is_absent if mk else False,
                is_exempt=mk.is_exempt if mk else False,
                grade=mk.grade if mk else None,
                grade_point=mk.grade_point if mk else None,
                remarks=mk.remarks if mk else None,
                status=mk.status if mk else "Draft",
                return_reason=mk.return_reason if mk else None
            )
        )

    if all_statuses:
        if all(s == "Approved" for s in all_statuses):
            sheet_status = "Approved"
        elif any(s == "Returned" for s in all_statuses):
            sheet_status = "Returned"
        elif any(s == "Under Review" for s in all_statuses):
            sheet_status = "Under Review"
        elif any(s == "Submitted" for s in all_statuses):
            sheet_status = "Submitted"

    return ExamSubjectMarksSheetOut(
        exam_subject_id=es.id,
        examination_id=es.examination_id,
        exam_name=es.examination.name,
        class_id=es.class_id,
        class_name=es.class_obj.name if es.class_obj else "Class",
        section_id=sec_id,
        section_name=es.section.name if es.section else None,
        subject_id=es.subject_id,
        subject_name=es.subject.name if es.subject else "Subject",
        subject_code=es.subject.code if es.subject else "SUB",
        max_theory_marks=es.max_theory_marks,
        max_practical_marks=es.max_practical_marks,
        max_internal_marks=es.max_internal_marks,
        max_marks=es.max_marks,
        pass_marks=es.pass_marks,
        submission_status=sheet_status,
        records=records
    )


@router.post("/subjects/{exam_subject_id}/marks")
def save_exam_subject_marks(
    exam_subject_id: int,
    req: BulkMarksEntryRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal", "teacher"])),
    db: Session = Depends(get_db)
):
    es = db.query(ExamSubject).options(joinedload(ExamSubject.examination)).filter(ExamSubject.id == exam_subject_id).first()
    if not es:
        raise HTTPException(status_code=404, detail="Exam subject not found")

    if es.examination and es.examination.status == "Published":
        user_roles = get_user_role_slugs(current_user)
        if not (current_user.is_superuser or "super_admin" in user_roles):
            raise HTTPException(status_code=400, detail="Cannot alter marks: Examination results are already officially published.")

    # Teacher permission enforcement
    _check_teacher_assignment(db, current_user, es.class_id, es.subject_id)

    target_status = "Submitted" if req.submit_for_review else "Draft"
    saved_count = 0

    for item in req.records:
        # Numeric bounds checking
        if item.marks_obtained is not None and item.marks_obtained < 0:
            raise HTTPException(status_code=400, detail="Marks cannot be negative.")
        if item.theory_marks is not None and item.theory_marks < 0:
            raise HTTPException(status_code=400, detail="Theory marks cannot be negative.")
        if item.practical_marks is not None and item.practical_marks < 0:
            raise HTTPException(status_code=400, detail="Practical marks cannot be negative.")
        if item.internal_marks is not None and item.internal_marks < 0:
            raise HTTPException(status_code=400, detail="Internal assessment marks cannot be negative.")

        # Compute total if components provided
        total_obtained = item.marks_obtained
        if total_obtained is None and (item.theory_marks is not None or item.practical_marks is not None or item.internal_marks is not None):
            total_obtained = (item.theory_marks or 0.0) + (item.practical_marks or 0.0) + (item.internal_marks or 0.0)

        if item.is_absent:
            grade = "AB"
            grade_point = 0.0
            marks_val = None
        elif item.is_exempt:
            grade = "EX"
            grade_point = 0.0
            marks_val = None
        elif total_obtained is not None:
            if total_obtained > es.max_marks:
                raise HTTPException(
                    status_code=400,
                    detail=f"Marks obtained ({total_obtained}) exceeds configured max marks ({es.max_marks})."
                )
            grade, grade_point = calculate_cbse_grade(total_obtained, es.max_marks)
            marks_val = total_obtained
        else:
            continue

        existing = db.query(Mark).filter(
            Mark.exam_subject_id == exam_subject_id,
            Mark.student_id == item.student_id
        ).first()

        if existing:
            existing.theory_marks = item.theory_marks
            existing.practical_marks = item.practical_marks
            existing.internal_marks = item.internal_marks
            existing.marks_obtained = marks_val
            existing.is_absent = item.is_absent
            existing.is_exempt = item.is_exempt
            existing.grade = grade
            existing.grade_point = grade_point
            existing.remarks = item.remarks
            existing.status = target_status
            existing.return_reason = None
            if req.submit_for_review:
                existing.submitted_at = datetime.utcnow()
                existing.submitted_by_id = current_user.id
            existing.verified_by_id = current_user.id
        else:
            mk = Mark(
                exam_subject_id=exam_subject_id,
                student_id=item.student_id,
                theory_marks=item.theory_marks,
                practical_marks=item.practical_marks,
                internal_marks=item.internal_marks,
                marks_obtained=marks_val,
                is_absent=item.is_absent,
                is_exempt=item.is_exempt,
                grade=grade,
                grade_point=grade_point,
                remarks=item.remarks,
                status=target_status,
                entered_by_id=current_user.id,
                submitted_at=datetime.utcnow() if req.submit_for_review else None,
                submitted_by_id=current_user.id if req.submit_for_review else None
            )
            db.add(mk)
        saved_count += 1

    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="MARKS_RECORDED",
        entity_type="ExamSubject",
        entity_id=str(exam_subject_id),
        details={"records_updated": saved_count, "status": target_status}
    )

    action_label = "submitted for review" if req.submit_for_review else "saved as draft"
    return {"message": f"Successfully {action_label} marks for {saved_count} students.", "count": saved_count}


# Specialized /marks router
@marks_router.get("", response_model=List[StudentMarkItem])
def list_marks(
    exam_subject_id: Optional[int] = None,
    examination_id: Optional[int] = None,
    student_id: Optional[int] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    query = db.query(Mark).join(ExamSubject, ExamSubject.id == Mark.exam_subject_id)
    if exam_subject_id:
        query = query.filter(Mark.exam_subject_id == exam_subject_id)
    if examination_id:
        query = query.filter(ExamSubject.examination_id == examination_id)
    if student_id:
        query = query.filter(Mark.student_id == student_id)
    if status_filter:
        query = query.filter(Mark.status == status_filter)

    marks = query.all()
    results = []
    for m in marks:
        st = db.query(Student).filter(Student.id == m.student_id).first()
        results.append(
            StudentMarkItem(
                id=m.id,
                student_id=m.student_id,
                student_code=st.student_id if st else f"STU-{m.student_id}",
                full_name=st.full_name if st else "Student",
                roll_number=st.roll_number if st else None,
                theory_marks=m.theory_marks,
                practical_marks=m.practical_marks,
                internal_marks=m.internal_marks,
                marks_obtained=m.marks_obtained,
                is_absent=m.is_absent,
                is_exempt=m.is_exempt,
                grade=m.grade,
                grade_point=m.grade_point,
                remarks=m.remarks,
                status=m.status,
                return_reason=m.return_reason
            )
        )
    return results


@marks_router.post("/bulk")
def bulk_save_marks(
    exam_subject_id: int,
    req: BulkMarksEntryRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal", "teacher"])),
    db: Session = Depends(get_db)
):
    return save_exam_subject_marks(exam_subject_id=exam_subject_id, req=req, current_user=current_user, db=db)


@marks_router.post("/submit")
def submit_marks_for_review(
    req: MarksSubmitRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal", "teacher"])),
    db: Session = Depends(get_db)
):
    es = db.query(ExamSubject).filter(ExamSubject.id == req.exam_subject_id).first()
    if not es:
        raise HTTPException(status_code=404, detail="Exam subject not found")

    _check_teacher_assignment(db, current_user, es.class_id, es.subject_id)

    cnt = db.query(Mark).filter(Mark.exam_subject_id == req.exam_subject_id).update(
        {
            "status": "Submitted",
            "submitted_at": datetime.utcnow(),
            "submitted_by_id": current_user.id
        },
        synchronize_session=False
    )
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="MARKS_SUBMITTED_FOR_REVIEW",
        entity_type="ExamSubject",
        entity_id=str(req.exam_subject_id),
        details={"records_submitted": cnt, "comments": req.comments}
    )

    return {"message": f"Successfully submitted {cnt} marks entries for administrative review.", "count": cnt}


@marks_router.post("/{exam_subject_id}/return")
def return_marks_submission(
    exam_subject_id: int,
    req: MarksReturnRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    cnt = db.query(Mark).filter(Mark.exam_subject_id == exam_subject_id).update(
        {
            "status": "Returned",
            "return_reason": req.reason
        },
        synchronize_session=False
    )
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="MARKS_SUBMISSION_RETURNED",
        entity_type="ExamSubject",
        entity_id=str(exam_subject_id),
        details={"reason": req.reason, "count": cnt}
    )

    return {"message": f"Marks returned for correction. Reviewer notes: {req.reason}", "count": cnt}


@marks_router.post("/{exam_subject_id}/approve")
def approve_marks_submission(
    exam_subject_id: int,
    req: MarksApproveRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    cnt = db.query(Mark).filter(Mark.exam_subject_id == exam_subject_id).update(
        {
            "status": "Approved",
            "approved_at": datetime.utcnow(),
            "approved_by_id": current_user.id,
            "return_reason": None
        },
        synchronize_session=False
    )
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="MARKS_SUBMISSION_APPROVED",
        entity_type="ExamSubject",
        entity_id=str(exam_subject_id),
        details={"approved_by": current_user.username, "count": cnt}
    )

    return {"message": f"Approved {cnt} marks entries successfully.", "count": cnt}


# ==============================================================================
# 5. CONFIGURABLE GRADING SCALES
# ==============================================================================

@grading_scales_router.get("", response_model=List[GradingScaleOut])
def list_grading_scales(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    scales = db.query(GradingScale).options(joinedload(GradingScale.rules)).filter(GradingScale.school_id == school_id).all()
    return scales


@grading_scales_router.post("", response_model=GradingScaleOut, status_code=status.HTTP_201_CREATED)
def create_grading_scale(
    data: GradingScaleCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    # Validate non-overlapping rules
    sorted_rules = sorted(data.rules, key=lambda r: r.min_percentage)
    for i in range(len(sorted_rules) - 1):
        if sorted_rules[i].max_percentage >= sorted_rules[i+1].min_percentage:
            raise HTTPException(
                status_code=400,
                detail=f"Overlapping grade rule boundaries: {sorted_rules[i].grade} ({sorted_rules[i].min_percentage}-{sorted_rules[i].max_percentage}) and {sorted_rules[i+1].grade} ({sorted_rules[i+1].min_percentage}-{sorted_rules[i+1].max_percentage})"
            )

    if data.is_default:
        # unset previous default
        db.query(GradingScale).filter(GradingScale.school_id == school_id).update({"is_default": False})

    scale = GradingScale(
        school_id=school_id,
        name=data.name,
        code=data.code,
        scale_type=data.scale_type,
        description=data.description,
        is_default=data.is_default
    )
    db.add(scale)
    db.flush()

    for r in data.rules:
        rule = GradingScaleRule(
            grading_scale_id=scale.id,
            grade=r.grade,
            min_percentage=r.min_percentage,
            max_percentage=r.max_percentage,
            grade_point=r.grade_point,
            description=r.description,
            is_passing=r.is_passing,
            is_distinction=r.is_distinction
        )
        db.add(rule)

    db.commit()
    db.refresh(scale)
    return scale


@grading_scales_router.get("/{scale_id}", response_model=GradingScaleOut)
def get_grading_scale(
    scale_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    scale = db.query(GradingScale).options(joinedload(GradingScale.rules)).filter(GradingScale.id == scale_id).first()
    if not scale:
        raise HTTPException(status_code=404, detail="Grading scale not found")
    return scale


# ==============================================================================
# 6. RESULT CALCULATION ENGINE & REPORT CARDS
# ==============================================================================

@router.post("/{exam_id}/calculate-results")
@router.post("/{exam_id}/generate-report-cards")
def calculate_exam_results(
    exam_id: int,
    req: GenerateReportCardsRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.school_id == school_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    # Load custom grading scale if selected or default
    grading_scale = None
    if req.grading_scale_id:
        grading_scale = db.query(GradingScale).options(joinedload(GradingScale.rules)).filter(GradingScale.id == req.grading_scale_id).first()
    if not grading_scale:
        grading_scale = db.query(GradingScale).options(joinedload(GradingScale.rules)).filter(GradingScale.school_id == school_id, GradingScale.is_default == True).first()

    st_query = db.query(Student).filter(
        Student.school_id == school_id,
        Student.class_id == req.class_id,
        Student.status == "Active",
        Student.is_deleted == False
    )
    if req.section_id:
        st_query = st_query.filter(Student.section_id == req.section_id)
    students = st_query.all()

    exam_subjects = db.query(ExamSubject).filter(
        ExamSubject.examination_id == exam_id,
        ExamSubject.class_id == req.class_id,
        ExamSubject.is_deleted == False
    ).all()
    es_ids = [es.id for es in exam_subjects]

    if not es_ids:
        raise HTTPException(status_code=400, detail="No exam subjects are scheduled for this class in this examination.")

    generated_cards = []

    for st in students:
        marks = db.query(Mark).filter(Mark.exam_subject_id.in_(es_ids), Mark.student_id == st.id).all()
        marks_items = []
        for m in marks:
            es = next((item for item in exam_subjects if item.id == m.exam_subject_id), None)
            marks_items.append({
                "marks_obtained": m.marks_obtained,
                "max_marks": es.max_marks if es else 100.0,
                "pass_marks": es.pass_marks if es else 33.0,
                "is_absent": m.is_absent,
                "is_exempt": m.is_exempt,
                "grade": m.grade,
                "grade_point": m.grade_point
            })

        metrics = calculate_overall_metrics(marks_items, grading_scale)

        # Pull actual attendance percentage
        total_days = db.query(StudentAttendance).filter(StudentAttendance.student_id == st.id).count()
        if total_days > 0:
            present_days = db.query(StudentAttendance).filter(
                StudentAttendance.student_id == st.id,
                StudentAttendance.status.in_(["Present", "Late"])
            ).count()
            att_pct = round((present_days / total_days * 100.0), 1)
        else:
            att_pct = 95.0

        existing_rc = db.query(ReportCard).filter(
            ReportCard.examination_id == exam_id,
            ReportCard.student_id == st.id
        ).first()

        co_curr = {
            "Work Education": "A1",
            "Art Education": "A1",
            "Health & Physical Education": "A",
            "Discipline": "A1"
        }

        if existing_rc:
            existing_rc.total_marks_obtained = metrics["total_marks_obtained"]
            existing_rc.total_max_marks = metrics["total_max_marks"]
            existing_rc.percentage = metrics["percentage"]
            existing_rc.overall_grade = metrics["overall_grade"]
            existing_rc.overall_cgpa = metrics["overall_cgpa"]
            existing_rc.attendance_percentage = att_pct
            existing_rc.teacher_remarks = req.teacher_remarks or existing_rc.teacher_remarks
            existing_rc.principal_remarks = req.principal_remarks or existing_rc.principal_remarks
            existing_rc.co_curricular_grades = co_curr
            existing_rc.promotion_status = metrics["promotion_status"]
            existing_rc.is_published = exam.is_published
            generated_cards.append(existing_rc)
        else:
            rc = ReportCard(
                school_id=exam.school_id,
                academic_year_id=exam.academic_year_id,
                examination_id=exam_id,
                student_id=st.id,
                class_id=req.class_id,
                section_id=req.section_id or st.section_id,
                total_marks_obtained=metrics["total_marks_obtained"],
                total_max_marks=metrics["total_max_marks"],
                percentage=metrics["percentage"],
                overall_grade=metrics["overall_grade"],
                overall_cgpa=metrics["overall_cgpa"],
                attendance_percentage=att_pct,
                teacher_remarks=req.teacher_remarks,
                principal_remarks=req.principal_remarks,
                co_curricular_grades=co_curr,
                promotion_status=metrics["promotion_status"],
                is_published=exam.is_published
            )
            db.add(rc)
            generated_cards.append(rc)

    db.commit()

    # Calculate class ranks based on total_marks_obtained
    all_class_cards = db.query(ReportCard).filter(
        ReportCard.examination_id == exam_id,
        ReportCard.class_id == req.class_id
    ).order_by(ReportCard.total_marks_obtained.desc()).all()

    for idx, card in enumerate(all_class_cards):
        card.class_rank = idx + 1
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="RESULTS_CALCULATED",
        entity_type="Examination",
        entity_id=str(exam_id),
        details={"students_calculated": len(generated_cards), "class_id": req.class_id}
    )

    return {
        "message": f"Successfully calculated results and generated report cards for {len(generated_cards)} students.",
        "count": len(generated_cards)
    }


def _build_report_card_out(rc: ReportCard, db: Session) -> ReportCardOut:
    exam_subjects = db.query(ExamSubject).options(joinedload(ExamSubject.subject)).filter(
        ExamSubject.examination_id == rc.examination_id,
        ExamSubject.class_id == rc.class_id,
        ExamSubject.is_deleted == False
    ).all()

    es_map = {es.id: es for es in exam_subjects}
    marks = db.query(Mark).filter(
        Mark.exam_subject_id.in_(list(es_map.keys())),
        Mark.student_id == rc.student_id
    ).all()

    sub_items = []
    for m in marks:
        es = es_map.get(m.exam_subject_id)
        if es and es.subject:
            res_str = "Pass"
            if m.is_absent:
                res_str = "Absent"
            elif m.is_exempt:
                res_str = "Exempt"
            elif m.marks_obtained is not None and m.marks_obtained < es.pass_marks:
                res_str = "Fail"

            sub_items.append(
                ReportCardSubjectItem(
                    subject_name=es.subject.name,
                    subject_code=es.subject.code,
                    max_theory_marks=es.max_theory_marks,
                    theory_marks_obtained=m.theory_marks,
                    max_practical_marks=es.max_practical_marks,
                    practical_marks_obtained=m.practical_marks,
                    max_internal_marks=es.max_internal_marks,
                    internal_marks_obtained=m.internal_marks,
                    max_marks=es.max_marks,
                    pass_marks=es.pass_marks,
                    marks_obtained=m.marks_obtained,
                    is_absent=m.is_absent,
                    is_exempt=m.is_exempt,
                    grade=m.grade or "N/A",
                    grade_point=m.grade_point or 0.0,
                    result=res_str
                )
            )

    acad_year = db.query(AcademicYear).filter(AcademicYear.id == rc.academic_year_id).first()
    year_name = acad_year.name if acad_year else "2026-2027"

    return ReportCardOut(
        id=rc.id,
        examination_id=rc.examination_id,
        exam_name=rc.examination.name if rc.examination else "Examination",
        academic_year=year_name,
        student_id=rc.student_id,
        student_name=rc.student.full_name if rc.student else "Student",
        student_code=rc.student.student_id if rc.student else f"STU-{rc.student_id}",
        admission_number=rc.student.admission_number if rc.student else "N/A",
        roll_number=rc.student.roll_number if rc.student else None,
        class_name=rc.class_obj.name if rc.class_obj else "Class",
        section_name=rc.section_obj.name if rc.section_obj else None,
        date_of_birth=str(rc.student.date_of_birth) if rc.student and rc.student.date_of_birth else None,
        total_marks_obtained=rc.total_marks_obtained,
        total_max_marks=rc.total_max_marks,
        percentage=rc.percentage,
        overall_grade=rc.overall_grade,
        overall_cgpa=rc.overall_cgpa,
        attendance_percentage=rc.attendance_percentage,
        class_rank=rc.class_rank,
        teacher_remarks=rc.teacher_remarks,
        principal_remarks=rc.principal_remarks,
        co_curricular_grades=rc.co_curricular_grades,
        promotion_status=rc.promotion_status,
        is_published=rc.is_published,
        published_at=rc.published_at,
        created_at=rc.created_at,
        subjects=sub_items
    )


@router.get("/{exam_id}/report-cards", response_model=List[ReportCardOut])
@router.get("/{exam_id}/results", response_model=List[ReportCardOut])
def list_exam_report_cards(
    exam_id: int,
    section_id: Optional[int] = None,
    class_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    query = (
        db.query(ReportCard)
        .options(
            joinedload(ReportCard.examination),
            joinedload(ReportCard.student),
            joinedload(ReportCard.class_obj),
            joinedload(ReportCard.section_obj)
        )
        .filter(ReportCard.examination_id == exam_id)
    )

    # Privacy check: If student or parent, only published cards
    role_slugs = get_user_role_slugs(current_user)
    if "student" in role_slugs:
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if not student:
            return []
        query = query.filter(ReportCard.student_id == student.id, ReportCard.is_published == True)
    elif "parent" in role_slugs:
        guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id).first()
        if not guardian:
            return []
        child_ids = [sg.student_id for sg in guardian.student_links]
        query = query.filter(ReportCard.student_id.in_(child_ids), ReportCard.is_published == True)

    if section_id:
        query = query.filter(ReportCard.section_id == section_id)
    if class_id:
        query = query.filter(ReportCard.class_id == class_id)

    report_cards = query.all()
    return [_build_report_card_out(rc, db) for rc in report_cards]


@router.get("/report-cards/{report_card_id}", response_model=ReportCardOut)
@report_cards_router.get("/{report_card_id}", response_model=ReportCardOut)
@results_router.get("/{report_card_id}", response_model=ReportCardOut)
def get_report_card_details(
    report_card_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    rc = (
        db.query(ReportCard)
        .options(
            joinedload(ReportCard.examination),
            joinedload(ReportCard.student),
            joinedload(ReportCard.class_obj),
            joinedload(ReportCard.section_obj)
        )
        .filter(ReportCard.id == report_card_id)
        .first()
    )
    if not rc:
        raise HTTPException(status_code=404, detail="Report card not found")

    # Privacy enforcement
    role_slugs = get_user_role_slugs(current_user)
    if "student" in role_slugs:
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if not student or rc.student_id != student.id:
            raise HTTPException(status_code=403, detail="Access denied. You can only view your own report card.")
        if not rc.is_published:
            raise HTTPException(status_code=403, detail="Results for this examination have not yet been officially published.")
    elif "parent" in role_slugs:
        guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id).first()
        child_ids = [sg.student_id for sg in guardian.student_links] if guardian else []
        if rc.student_id not in child_ids:
            raise HTTPException(status_code=403, detail="Access denied. You can only view report cards for your linked children.")
        if not rc.is_published:
            raise HTTPException(status_code=403, detail="Results for this examination have not yet been officially published.")

    return _build_report_card_out(rc, db)


@report_cards_router.get("", response_model=List[ReportCardOut])
def query_all_report_cards(
    examination_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    student_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    query = db.query(ReportCard).options(
        joinedload(ReportCard.examination),
        joinedload(ReportCard.student),
        joinedload(ReportCard.class_obj),
        joinedload(ReportCard.section_obj)
    )
    if examination_id:
        query = query.filter(ReportCard.examination_id == examination_id)
    if class_id:
        query = query.filter(ReportCard.class_id == class_id)
    if section_id:
        query = query.filter(ReportCard.section_id == section_id)
    if student_id:
        query = query.filter(ReportCard.student_id == student_id)

    cards = query.all()
    return [_build_report_card_out(rc, db) for rc in cards]


@router.get("/report-cards/{report_card_id}/pdf")
@report_cards_router.get("/{report_card_id}/pdf")
def get_report_card_pdf(
    report_card_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Renders an accessible, print-friendly A4 Report Card formatted with standard CBSE institutional header,
    marks ledger table, co-curricular grades, teacher/principal remarks, and verification stamps.
    """
    rc_out = get_report_card_details(report_card_id, current_user, db)
    school = db.query(School).first()
    school_name = school.name if school else "Delhi Public International School"
    school_motto = school.motto if school else "Service Before Self & Academic Excellence"
    school_addr = f"{school.address}, {school.city}, {school.state} - {school.postal_code}" if school else "Sector 5, New Delhi"
    school_phone = school.phone if school else "+91 11 2689 4500"
    school_email = school.email if school else "info@school.edu.in"

    subject_rows = ""
    for s in rc_out.subjects:
        theory_str = f"{s.theory_marks_obtained:.1f} / {s.max_theory_marks:.1f}" if s.theory_marks_obtained is not None and s.max_theory_marks else "—"
        pract_str = f"{s.practical_marks_obtained:.1f} / {s.max_practical_marks:.1f}" if s.practical_marks_obtained is not None and s.max_practical_marks else "—"
        obt_str = f"{s.marks_obtained:.1f}" if s.marks_obtained is not None else ("ABSENT" if s.is_absent else "EXEMPT")
        
        status_badge = f'<span style="color: {"#2E7D32" if s.result == "Pass" else "#C62828"}; font-weight: bold;">{s.result}</span>'

        subject_rows += f"""
        <tr>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7;"><strong>{s.subject_name}</strong> <span style="font-size: 11px; color: #8D6E63;">({s.subject_code})</span></td>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: center;">{theory_str}</td>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: center;">{pract_str}</td>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: center;">{s.max_marks:.0f}</td>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: center; font-weight: 600;">{obt_str}</td>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: center; font-weight: bold; color: #4E342E;">{s.grade}</td>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: center;">{s.grade_point:.1f}</td>
            <td style="padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: center;">{status_badge}</td>
        </tr>
        """

    co_curr_html = ""
    if rc_out.co_curricular_grades:
        for k, v in rc_out.co_curricular_grades.items():
            co_curr_html += f"""
            <div style="background: #FAF8F6; border: 1px solid #EFEBE7; border-radius: 6px; padding: 8px 12px; display: flex; justify-content: space-between;">
                <span style="font-size: 13px; color: #4E342E;">{k}</span>
                <span style="font-weight: bold; color: #795548;">{v}</span>
            </div>
            """

    html = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="utf-8"/>
        <title>Academic Report Card — {rc_out.student_name}</title>
        <style>
            @page {{ size: A4 portrait; margin: 15mm; }}
            body {{
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                margin: 0;
                padding: 20px;
                color: #2D2420;
                background-color: #FFFFFF;
            }}
            .card-wrapper {{
                border: 2px solid #795548;
                border-radius: 12px;
                padding: 24px;
                background: #FFFFFF;
                box-shadow: 0 4px 12px rgba(78, 52, 46, 0.08);
            }}
            .header-banner {{
                text-align: center;
                border-bottom: 2px solid #D7CCC8;
                padding-bottom: 16px;
                margin-bottom: 20px;
            }}
            .school-title {{
                font-size: 24px;
                font-weight: 800;
                color: #4E342E;
                margin: 0 0 4px 0;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }}
            .school-subtitle {{
                font-size: 13px;
                color: #8D6E63;
                margin: 0 0 6px 0;
            }}
            .report-card-heading {{
                display: inline-block;
                background: #795548;
                color: #FFFFFF;
                font-weight: 700;
                font-size: 14px;
                text-transform: uppercase;
                letter-spacing: 1px;
                padding: 6px 20px;
                border-radius: 20px;
                margin-top: 10px;
            }}
            .meta-grid {{
                display: grid;
                grid-template-columns: 2fr 1fr;
                gap: 16px;
                margin-bottom: 20px;
            }}
            .meta-card {{
                background: #FAF8F6;
                border: 1px solid #EFEBE7;
                border-radius: 8px;
                padding: 14px;
            }}
            .meta-table {{ width: 100%; border-collapse: collapse; font-size: 13px; }}
            .meta-table td {{ padding: 4px 8px; }}
            .marks-table {{
                width: 100%;
                border-collapse: collapse;
                margin-top: 10px;
                font-size: 13px;
            }}
            .marks-table th {{
                background: #FAF8F6;
                color: #4E342E;
                font-weight: 700;
                padding: 10px;
                border-bottom: 2px solid #795548;
                border-top: 1px solid #EFEBE7;
                text-align: center;
            }}
            .summary-box {{
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 12px;
                margin-top: 20px;
                background: #FAF8F6;
                border: 1px solid #EFEBE7;
                border-radius: 8px;
                padding: 14px;
                text-align: center;
            }}
            .summary-item .num {{
                font-size: 20px;
                font-weight: 800;
                color: #4E342E;
            }}
            .summary-item .lbl {{
                font-size: 11px;
                color: #8D6E63;
                text-transform: uppercase;
                margin-top: 2px;
            }}
            .remarks-section {{
                margin-top: 18px;
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 16px;
            }}
            .remark-box {{
                background: #FAF8F6;
                border: 1px solid #EFEBE7;
                border-radius: 8px;
                padding: 12px;
                font-size: 12px;
            }}
            .signatures {{
                margin-top: 40px;
                display: flex;
                justify-content: space-between;
                padding: 0 30px;
            }}
            .sig-line {{
                width: 160px;
                border-top: 1px dashed #795548;
                text-align: center;
                padding-top: 8px;
                font-size: 12px;
                font-weight: 600;
                color: #4E342E;
            }}
            @media print {{
                body {{ padding: 0; background: none; }}
                .card-wrapper {{ box-shadow: none; border-color: #4E342E; }}
                .no-print {{ display: none; }}
            }}
        </style>
    </head>
    <body>
        <div class="no-print" style="margin-bottom: 15px; text-align: right;">
            <button onclick="window.print()" style="background: #795548; color: #FFFFFF; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 600; cursor: pointer;">Print / Download PDF</button>
        </div>

        <div class="card-wrapper">
            <div class="header-banner">
                <h1 class="school-title">{school_name}</h1>
                <div class="school-subtitle">{school_motto}</div>
                <div class="school-subtitle">{school_addr} | Tel: {school_phone} | Email: {school_email}</div>
                <div class="report-card-heading">Continuous & Comprehensive Evaluation (CCE) — Report Card</div>
            </div>

            <div class="meta-grid">
                <div class="meta-card">
                    <table class="meta-table">
                        <tr>
                            <td style="color: #8D6E63; width: 130px;">Student Name:</td>
                            <td><strong>{rc_out.student_name}</strong></td>
                            <td style="color: #8D6E63; width: 110px;">Roll Number:</td>
                            <td><strong>{rc_out.roll_number or '—'}</strong></td>
                        </tr>
                        <tr>
                            <td style="color: #8D6E63;">Admission Number:</td>
                            <td>{rc_out.admission_number}</td>
                            <td style="color: #8D6E63;">Class & Section:</td>
                            <td><strong>{rc_out.class_name} {f'— Section {rc_out.section_name}' if rc_out.section_name else ''}</strong></td>
                        </tr>
                        <tr>
                            <td style="color: #8D6E63;">Student ID:</td>
                            <td>{rc_out.student_code}</td>
                            <td style="color: #8D6E63;">Academic Year:</td>
                            <td>{rc_out.academic_year}</td>
                        </tr>
                        <tr>
                            <td style="color: #8D6E63;">Date of Birth:</td>
                            <td>{rc_out.date_of_birth or '—'}</td>
                            <td style="color: #8D6E63;">Examination:</td>
                            <td><strong>{rc_out.exam_name}</strong></td>
                        </tr>
                    </table>
                </div>

                <div class="meta-card" style="display: flex; flex-direction: column; justify-content: center; text-align: center;">
                    <div style="font-size: 11px; color: #8D6E63; text-transform: uppercase;">Class Rank & Status</div>
                    <div style="font-size: 26px; font-weight: 800; color: #795548; margin: 4px 0;">Rank #{rc_out.class_rank or '—'}</div>
                    <div style="display: inline-block; background: {'#E8F5E9' if rc_out.promotion_status == 'Promoted' else '#FFEBEE'}; color: {'#2E7D32' if rc_out.promotion_status == 'Promoted' else '#C62828'}; font-weight: bold; font-size: 12px; padding: 4px 10px; border-radius: 12px; margin: 0 auto;">
                        {rc_out.promotion_status}
                    </div>
                </div>
            </div>

            <table class="marks-table">
                <thead>
                    <tr>
                        <th style="text-align: left;">Scholastic Subject</th>
                        <th>Theory</th>
                        <th>Practical / IA</th>
                        <th>Max</th>
                        <th>Obtained</th>
                        <th>Grade</th>
                        <th>Points</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {subject_rows}
                </tbody>
            </table>

            <div class="summary-box">
                <div class="summary-item">
                    <div class="num">{rc_out.total_marks_obtained:.1f} / {rc_out.total_max_marks:.0f}</div>
                    <div class="lbl">Total Marks Obtained</div>
                </div>
                <div class="summary-item">
                    <div class="num">{rc_out.percentage:.2f}%</div>
                    <div class="lbl">Cumulative Percentage</div>
                </div>
                <div class="summary-item">
                    <div class="num">{rc_out.overall_grade}</div>
                    <div class="lbl">Overall Letter Grade</div>
                </div>
                <div class="summary-item">
                    <div class="num">{rc_out.overall_cgpa:.2f}</div>
                    <div class="lbl">Cumulative GPA (10 pt)</div>
                </div>
            </div>

            <div style="margin-top: 16px;">
                <div style="font-weight: 700; color: #4E342E; font-size: 13px; margin-bottom: 8px;">Co-Scholastic & Behavioral Assessment (3-Point Scale)</div>
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px;">
                    {co_curr_html}
                </div>
            </div>

            <div class="remarks-section">
                <div class="remark-box">
                    <strong style="color: #4E342E;">Class Mentor Remarks:</strong>
                    <p style="margin: 6px 0 0 0; color: #5D4037;">{rc_out.teacher_remarks or 'Exhibits sincere dedication to academics and classroom discipline.'}</p>
                </div>
                <div class="remark-box">
                    <strong style="color: #4E342E;">Principal Assessment:</strong>
                    <p style="margin: 6px 0 0 0; color: #5D4037;">{rc_out.principal_remarks or 'Promoted with commendable academic standing.'}</p>
                </div>
            </div>

            <div class="signatures">
                <div class="sig-line">Class Teacher Signature</div>
                <div class="sig-line">Parent / Guardian Signature</div>
                <div class="sig-line">Principal & Seal</div>
            </div>

            <div style="margin-top: 30px; font-size: 10px; color: #BCAAA4; text-align: center; border-top: 1px dashed #D7CCC8; padding-top: 10px;">
                Official Institutional Record generated on {datetime.utcnow().strftime('%B %d, %Y')}. System verified.
            </div>
        </div>
    </body>
    </html>
    """
    return HTMLResponse(content=html, status_code=200)


# ==============================================================================
# 7. CONTROLLED RESULT CORRECTIONS & AUDIT TRAIL
# ==============================================================================

@results_router.post("/{report_card_id}/request-correction", response_model=ResultCorrectionRequestOut)
def request_result_correction(
    report_card_id: int,
    data: ResultCorrectionRequestCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal", "teacher"])),
    db: Session = Depends(get_db)
):
    rc = db.query(ReportCard).filter(ReportCard.id == report_card_id).first()
    if not rc:
        raise HTTPException(status_code=404, detail="Report card not found")

    mark = db.query(Mark).filter(Mark.id == data.mark_id).first()
    if not mark:
        raise HTTPException(status_code=404, detail="Mark entry not found")

    es = db.query(ExamSubject).filter(ExamSubject.id == mark.exam_subject_id).first()
    if not es:
        raise HTTPException(status_code=404, detail="Exam subject not found")

    if data.new_marks < 0 or data.new_marks > es.max_marks:
        raise HTTPException(status_code=400, detail=f"New marks ({data.new_marks}) out of range (0 to {es.max_marks}).")

    new_grade, _ = calculate_cbse_grade(data.new_marks, es.max_marks)

    corr = ResultCorrectionRequest(
        school_id=rc.school_id,
        examination_id=rc.examination_id,
        student_id=rc.student_id,
        subject_id=es.subject_id,
        mark_id=mark.id,
        report_card_id=rc.id,
        old_marks=mark.marks_obtained,
        new_marks=data.new_marks,
        old_grade=mark.grade,
        new_grade=new_grade,
        reason=data.reason,
        status="Pending",
        requested_by_id=current_user.id
    )
    db.add(corr)
    db.commit()
    db.refresh(corr)

    log_activity(
        db=db,
        user=current_user,
        action="RESULT_CORRECTION_REQUESTED",
        entity_type="ReportCard",
        entity_id=str(rc.id),
        details={"mark_id": mark.id, "old": mark.marks_obtained, "new": data.new_marks, "reason": data.reason}
    )

    st = db.query(Student).filter(Student.id == rc.student_id).first()
    sub = db.query(Subject).filter(Subject.id == es.subject_id).first()
    ex = db.query(Examination).filter(Examination.id == rc.examination_id).first()

    return ResultCorrectionRequestOut(
        id=corr.id,
        examination_id=corr.examination_id,
        exam_name=ex.name if ex else "Examination",
        student_id=corr.student_id,
        student_name=st.full_name if st else "Student",
        subject_name=sub.name if sub else "Subject",
        old_marks=corr.old_marks,
        new_marks=corr.new_marks,
        old_grade=corr.old_grade,
        new_grade=corr.new_grade,
        reason=corr.reason,
        status=corr.status,
        requested_by_name=current_user.username,
        approved_by_name=None,
        requested_at=corr.requested_at,
        reviewed_at=None,
        reviewer_comments=None
    )


@results_router.post("/corrections/{correction_id}/approve", response_model=ResultCorrectionRequestOut)
def review_result_correction(
    correction_id: int,
    data: ResultCorrectionReviewRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    corr = db.query(ResultCorrectionRequest).filter(ResultCorrectionRequest.id == correction_id).first()
    if not corr:
        raise HTTPException(status_code=404, detail="Correction request not found")

    if corr.status != "Pending":
        raise HTTPException(status_code=400, detail=f"Correction request is already {corr.status}.")

    corr.reviewed_at = datetime.utcnow()
    corr.approved_by_id = current_user.id
    corr.reviewer_comments = data.comments

    if data.action == "Approve":
        corr.status = "Approved"
        # Update the mark record
        mark = db.query(Mark).filter(Mark.id == corr.mark_id).first()
        if mark:
            mark.marks_obtained = corr.new_marks
            mark.grade = corr.new_grade
            grade, gp = calculate_cbse_grade(corr.new_marks, mark.exam_subject.max_marks if mark.exam_subject else 100.0)
            mark.grade_point = gp

        # Recalculate report card
        rc = db.query(ReportCard).filter(ReportCard.id == corr.report_card_id).first()
        if rc:
            all_marks = db.query(Mark).join(ExamSubject).filter(
                ExamSubject.examination_id == rc.examination_id,
                ExamSubject.class_id == rc.class_id,
                Mark.student_id == rc.student_id
            ).all()

            marks_items = []
            for m in all_marks:
                marks_items.append({
                    "marks_obtained": m.marks_obtained,
                    "max_marks": m.exam_subject.max_marks if m.exam_subject else 100.0,
                    "pass_marks": m.exam_subject.pass_marks if m.exam_subject else 33.0,
                    "is_absent": m.is_absent,
                    "is_exempt": m.is_exempt,
                    "grade": m.grade,
                    "grade_point": m.grade_point
                })

            metrics = calculate_overall_metrics(marks_items)
            rc.total_marks_obtained = metrics["total_marks_obtained"]
            rc.total_max_marks = metrics["total_max_marks"]
            rc.percentage = metrics["percentage"]
            rc.overall_grade = metrics["overall_grade"]
            rc.overall_cgpa = metrics["overall_cgpa"]
            rc.promotion_status = metrics["promotion_status"]
    else:
        corr.status = "Rejected"

    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action=f"RESULT_CORRECTION_{corr.status.upper()}",
        entity_type="ResultCorrectionRequest",
        entity_id=str(corr.id),
        details={"status": corr.status, "comments": data.comments}
    )

    st = db.query(Student).filter(Student.id == corr.student_id).first()
    sub = db.query(Subject).filter(Subject.id == corr.subject_id).first()
    ex = db.query(Examination).filter(Examination.id == corr.examination_id).first()
    req_user = db.query(User).filter(User.id == corr.requested_by_id).first()

    return ResultCorrectionRequestOut(
        id=corr.id,
        examination_id=corr.examination_id,
        exam_name=ex.name if ex else "Examination",
        student_id=corr.student_id,
        student_name=st.full_name if st else "Student",
        subject_name=sub.name if sub else "Subject",
        old_marks=corr.old_marks,
        new_marks=corr.new_marks,
        old_grade=corr.old_grade,
        new_grade=corr.new_grade,
        reason=corr.reason,
        status=corr.status,
        requested_by_name=req_user.username if req_user else None,
        approved_by_name=current_user.username,
        requested_at=corr.requested_at,
        reviewed_at=corr.reviewed_at,
        reviewer_comments=corr.reviewer_comments
    )


# ==============================================================================
# 8. ACADEMIC PERFORMANCE ANALYTICS & REPORTS
# ==============================================================================

@router.get("/{exam_id}/analytics", response_model=ExaminationAnalyticsOut)
@analytics_router.get("/{exam_id}", response_model=ExaminationAnalyticsOut)
def get_examination_analytics(
    exam_id: int,
    class_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.school_id == school_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    rc_query = db.query(ReportCard).filter(ReportCard.examination_id == exam_id)
    if class_id:
        rc_query = rc_query.filter(ReportCard.class_id == class_id)
    
    report_cards = rc_query.all()
    total_assessed = len(report_cards)
    
    # Total eligible
    reg_query = db.query(ExaminationRegistration).filter(ExaminationRegistration.examination_id == exam_id, ExaminationRegistration.is_eligible == True)
    if class_id:
        reg_query = reg_query.filter(ExaminationRegistration.class_id == class_id)
    total_eligible = reg_query.count()
    if total_eligible == 0:
        total_eligible = total_assessed

    passed_count = sum(1 for rc in report_cards if rc.promotion_status == "Promoted")
    failed_count = total_assessed - passed_count
    pass_pct = round((passed_count / total_assessed * 100.0), 2) if total_assessed > 0 else 0.0
    
    avg_pct = round(sum(rc.percentage for rc in report_cards) / total_assessed, 2) if total_assessed > 0 else 0.0
    scores = [rc.percentage for rc in report_cards]
    highest = max(scores) if scores else 0.0
    lowest = min(scores) if scores else 0.0

    # Grade distribution
    dist = {"A1": 0, "A2": 0, "B1": 0, "B2": 0, "C1": 0, "C2": 0, "D": 0, "E1": 0, "E2": 0}
    for rc in report_cards:
        if rc.overall_grade in dist:
            dist[rc.overall_grade] += 1

    # Subject-wise averages
    es_query = db.query(ExamSubject).filter(ExamSubject.examination_id == exam_id, ExamSubject.is_deleted == False)
    if class_id:
        es_query = es_query.filter(ExamSubject.class_id == class_id)
    exam_subjects = es_query.all()

    subject_averages = []
    for es in exam_subjects:
        marks = db.query(Mark).filter(Mark.exam_subject_id == es.id, Mark.is_absent == False, Mark.is_exempt == False).all()
        m_vals = [m.marks_obtained for m in marks if m.marks_obtained is not None]
        if m_vals:
            sub_avg_pct = round((sum(m_vals) / len(m_vals) / es.max_marks * 100.0), 2)
            sub_high = max(m_vals)
            sub_low = min(m_vals)
            p_cnt = sum(1 for v in m_vals if v >= es.pass_marks)
            f_cnt = len(m_vals) - p_cnt
        else:
            sub_avg_pct = 0.0
            sub_high = 0.0
            sub_low = 0.0
            p_cnt = 0
            f_cnt = 0

        sub = es.subject
        subject_averages.append(
            SubjectAverageItem(
                subject_id=es.subject_id,
                subject_name=sub.name if sub else "Subject",
                subject_code=sub.code if sub else "SUB",
                average_percentage=sub_avg_pct,
                highest_marks=sub_high,
                lowest_marks=sub_low,
                pass_count=p_cnt,
                fail_count=f_cnt
            )
        )

    # Class-wise performance
    class_map: Dict[int, List[ReportCard]] = {}
    for rc in report_cards:
        class_map.setdefault(rc.class_id, []).append(rc)

    class_performance = []
    for cid, cards in class_map.items():
        cls = db.query(Class).filter(Class.id == cid).first()
        c_cnt = len(cards)
        c_passed = sum(1 for c in cards if c.promotion_status == "Promoted")
        c_pass_pct = round((c_passed / c_cnt * 100.0), 2) if c_cnt > 0 else 0.0
        c_avg_pct = round(sum(c.percentage for c in cards) / c_cnt, 2) if c_cnt > 0 else 0.0
        class_performance.append(
            ClassPerformanceItem(
                class_id=cid,
                class_name=cls.name if cls else f"Class #{cid}",
                student_count=c_cnt,
                pass_count=c_passed,
                fail_count=c_cnt - c_passed,
                pass_percentage=c_pass_pct,
                average_percentage=c_avg_pct
            )
        )

    # Students requiring academic support (< 40% or failed subjects)
    support_students = []
    for rc in report_cards:
        if rc.percentage < 40.0 or rc.promotion_status != "Promoted":
            # pull failed subjects
            failed_subs = []
            st_marks = db.query(Mark).join(ExamSubject).filter(
                ExamSubject.examination_id == exam_id,
                Mark.student_id == rc.student_id
            ).all()
            for sm in st_marks:
                if sm.marks_obtained is not None and sm.marks_obtained < sm.exam_subject.pass_marks:
                    failed_subs.append(sm.exam_subject.subject.name if sm.exam_subject.subject else "Subject")
                elif sm.is_absent:
                    failed_subs.append(f"{sm.exam_subject.subject.name} (Absent)")

            support_students.append(
                StudentSupportItem(
                    student_id=rc.student_id,
                    student_name=rc.student.full_name if rc.student else "Student",
                    class_name=rc.class_obj.name if rc.class_obj else "Class",
                    admission_number=rc.student.admission_number if rc.student else "N/A",
                    percentage=rc.percentage,
                    failed_subjects=failed_subs
                )
            )

    return ExaminationAnalyticsOut(
        total_eligible=total_eligible,
        total_assessed=total_assessed,
        passed_count=passed_count,
        failed_count=failed_count,
        pass_percentage=pass_pct,
        average_percentage=avg_pct,
        highest_score=highest,
        lowest_score=lowest,
        grade_distribution=dist,
        subject_averages=subject_averages,
        class_performance=class_performance,
        students_requiring_support=support_students
    )


@analytics_router.get("/reports", response_model=List[ClassPerformanceItem])
def get_academic_performance_report(
    academic_year_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = db.query(ReportCard).filter(ReportCard.school_id == school_id)
    if academic_year_id:
        query = query.filter(ReportCard.academic_year_id == academic_year_id)

    cards = query.all()
    class_map: Dict[int, List[ReportCard]] = {}
    for rc in cards:
        class_map.setdefault(rc.class_id, []).append(rc)

    out = []
    for cid, cl_cards in class_map.items():
        cls = db.query(Class).filter(Class.id == cid).first()
        cnt = len(cl_cards)
        passed = sum(1 for c in cl_cards if c.promotion_status == "Promoted")
        pass_pct = round((passed / cnt * 100.0), 2) if cnt > 0 else 0.0
        avg_pct = round(sum(c.percentage for c in cl_cards) / cnt, 2) if cnt > 0 else 0.0
        out.append(
            ClassPerformanceItem(
                class_id=cid,
                class_name=cls.name if cls else f"Class #{cid}",
                student_count=cnt,
                pass_count=passed,
                fail_count=cnt - passed,
                pass_percentage=pass_pct,
                average_percentage=avg_pct
            )
        )
    return out
