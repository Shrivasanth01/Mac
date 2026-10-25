from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime, date
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School, AcademicYear, SchoolSetting
from app.models.academic import Class, Section
from app.models.subject import Subject
from app.models.teacher import Teacher
from app.models.student import Student
from app.models.attendance import StudentAttendance
from app.models.examination import Examination, ExamSubject, Mark, ReportCard
from app.schemas.examination import (
    ExaminationCreate,
    ExaminationOut,
    ExamSubjectCreate,
    ExamSubjectOut,
    BulkMarksEntryRequest,
    StudentMarkItem,
    ExamSubjectMarksSheetOut,
    ReportCardOut,
    ReportCardSubjectItem,
    GenerateReportCardsRequest
)
from app.services.grade_service import calculate_cbse_grade, calculate_overall_metrics
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("", response_model=List[ExaminationOut])
def list_examinations(
    academic_year_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = db.query(Examination).filter(Examination.school_id == school_id, Examination.is_deleted == False)

    if academic_year_id:
        query = query.filter(Examination.academic_year_id == academic_year_id)

    exams = query.order_by(Examination.start_date.desc()).all()
    results = []
    for ex in exams:
        cnt = db.query(ExamSubject).filter(ExamSubject.examination_id == ex.id, ExamSubject.is_deleted == False).count()
        results.append(
            ExaminationOut(
                id=ex.id,
                school_id=ex.school_id,
                academic_year_id=ex.academic_year_id,
                name=ex.name,
                exam_type=ex.exam_type,
                start_date=ex.start_date,
                end_date=ex.end_date,
                description=ex.description,
                is_published=ex.is_published,
                published_at=ex.published_at,
                created_at=ex.created_at,
                subject_count=cnt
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
    acad_year_id = data.academic_year_id
    if not acad_year_id:
        curr_year = db.query(AcademicYear).filter(AcademicYear.school_id == school_id, AcademicYear.is_current == True).first()
        acad_year_id = curr_year.id if curr_year else 1

    exam = Examination(
        school_id=school_id,
        academic_year_id=acad_year_id,
        name=data.name,
        exam_type=data.exam_type,
        start_date=data.start_date,
        end_date=data.end_date,
        description=data.description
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
        details={"name": exam.name, "type": exam.exam_type}
    )

    return ExaminationOut(
        id=exam.id,
        school_id=exam.school_id,
        academic_year_id=exam.academic_year_id,
        name=exam.name,
        exam_type=exam.exam_type,
        start_date=exam.start_date,
        end_date=exam.end_date,
        description=exam.description,
        is_published=exam.is_published,
        published_at=exam.published_at,
        created_at=exam.created_at,
        subject_count=0
    )


@router.put("/{exam_id}/publish")
def publish_examination(
    exam_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    exam = db.query(Examination).filter(Examination.id == exam_id, Examination.is_deleted == False).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    exam.is_published = True
    exam.published_at = datetime.utcnow()
    
    # Also publish all report cards for this exam
    db.query(ReportCard).filter(ReportCard.examination_id == exam.id).update(
        {"is_published": True, "published_at": datetime.utcnow()}
    )
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="EXAMINATION_PUBLISHED",
        entity_type="Examination",
        entity_id=str(exam.id),
        details={"name": exam.name}
    )

    return {"message": f"Examination '{exam.name}' and all associated report cards successfully published."}


@router.get("/{exam_id}/date-sheet", response_model=List[ExamSubjectOut])
def get_exam_date_sheet(
    exam_id: int,
    class_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    query = (
        db.query(ExamSubject)
        .options(
            joinedload(ExamSubject.class_obj),
            joinedload(ExamSubject.subject),
            joinedload(ExamSubject.invigilator)
        )
        .filter(ExamSubject.examination_id == exam_id, ExamSubject.is_deleted == False)
    )

    if class_id:
        query = query.filter(ExamSubject.class_id == class_id)

    subjects = query.order_by(ExamSubject.exam_date.asc(), ExamSubject.start_time.asc()).all()

    return [
        ExamSubjectOut(
            id=s.id,
            examination_id=s.examination_id,
            class_id=s.class_id,
            subject_id=s.subject_id,
            exam_date=s.exam_date,
            start_time=s.start_time,
            end_time=s.end_time,
            max_marks=s.max_marks,
            pass_marks=s.pass_marks,
            room_number=s.room_number,
            invigilator_id=s.invigilator_id,
            class_name=s.class_obj.name if s.class_obj else None,
            subject_name=s.subject.name if s.subject else None,
            subject_code=s.subject.code if s.subject else None,
            invigilator_name=s.invigilator.full_name if s.invigilator else None
        )
        for s in subjects
    ]


@router.post("/{exam_id}/schedule-subject", response_model=ExamSubjectOut, status_code=status.HTTP_201_CREATED)
def schedule_exam_subject(
    exam_id: int,
    data: ExamSubjectCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    exam = db.query(Examination).filter(Examination.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    existing = db.query(ExamSubject).filter(
        ExamSubject.examination_id == exam_id,
        ExamSubject.class_id == data.class_id,
        ExamSubject.subject_id == data.subject_id,
        ExamSubject.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="This subject is already scheduled for this class in this exam.")

    subject_sched = ExamSubject(
        examination_id=exam_id,
        class_id=data.class_id,
        subject_id=data.subject_id,
        exam_date=data.exam_date,
        start_time=data.start_time,
        end_time=data.end_time,
        max_marks=data.max_marks,
        pass_marks=data.pass_marks,
        room_number=data.room_number,
        invigilator_id=data.invigilator_id
    )
    db.add(subject_sched)
    db.commit()
    db.refresh(subject_sched)

    cls = db.query(Class).filter(Class.id == subject_sched.class_id).first()
    sub = db.query(Subject).filter(Subject.id == subject_sched.subject_id).first()
    inv = db.query(Teacher).filter(Teacher.id == subject_sched.invigilator_id).first() if subject_sched.invigilator_id else None

    return ExamSubjectOut(
        id=subject_sched.id,
        examination_id=subject_sched.examination_id,
        class_id=subject_sched.class_id,
        subject_id=subject_sched.subject_id,
        exam_date=subject_sched.exam_date,
        start_time=subject_sched.start_time,
        end_time=subject_sched.end_time,
        max_marks=subject_sched.max_marks,
        pass_marks=subject_sched.pass_marks,
        room_number=subject_sched.room_number,
        invigilator_id=subject_sched.invigilator_id,
        class_name=cls.name if cls else None,
        subject_name=sub.name if sub else None,
        subject_code=sub.code if sub else None,
        invigilator_name=inv.full_name if inv else None
    )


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
            joinedload(ExamSubject.subject)
        )
        .filter(ExamSubject.id == exam_subject_id, ExamSubject.is_deleted == False)
        .first()
    )
    if not es:
        raise HTTPException(status_code=404, detail="Exam subject not found")

    # Fetch students in this class
    st_query = db.query(Student).filter(
        Student.class_id == es.class_id,
        Student.status == "Active",
        Student.is_deleted == False
    )
    if section_id:
        st_query = st_query.filter(Student.section_id == section_id)

    students = st_query.order_by(Student.roll_number.asc().nullslast(), Student.first_name.asc()).all()

    # Fetch existing marks for this exam_subject
    existing_marks = {
        m.student_id: m
        for m in db.query(Mark).filter(Mark.exam_subject_id == es.id).all()
    }

    records = []
    for st in students:
        mk = existing_marks.get(st.id)
        records.append(
            StudentMarkItem(
                student_id=st.id,
                student_code=st.student_id,
                full_name=st.full_name,
                roll_number=st.roll_number,
                marks_obtained=mk.marks_obtained if mk else None,
                is_absent=mk.is_absent if mk else False,
                grade=mk.grade if mk else None,
                grade_point=mk.grade_point if mk else None,
                remarks=mk.remarks if mk else None
            )
        )

    return ExamSubjectMarksSheetOut(
        exam_subject_id=es.id,
        examination_id=es.examination_id,
        exam_name=es.examination.name,
        class_id=es.class_id,
        class_name=es.class_obj.name,
        subject_id=es.subject_id,
        subject_name=es.subject.name,
        subject_code=es.subject.code,
        max_marks=es.max_marks,
        pass_marks=es.pass_marks,
        records=records
    )


@router.post("/subjects/{exam_subject_id}/marks")
def save_exam_subject_marks(
    exam_subject_id: int,
    req: BulkMarksEntryRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal", "teacher"])),
    db: Session = Depends(get_db)
):
    es = db.query(ExamSubject).filter(ExamSubject.id == exam_subject_id).first()
    if not es:
        raise HTTPException(status_code=404, detail="Exam subject not found")

    saved_count = 0
    for item in req.records:
        if item.is_absent:
            grade = "AB"
            grade_point = 0.0
            marks_val = None
        elif item.marks_obtained is not None:
            if item.marks_obtained > es.max_marks:
                raise HTTPException(
                    status_code=400,
                    detail=f"Marks obtained ({item.marks_obtained}) exceeds max marks ({es.max_marks})"
                )
            grade, grade_point = calculate_cbse_grade(item.marks_obtained, es.max_marks)
            marks_val = item.marks_obtained
        else:
            continue

        existing = db.query(Mark).filter(
            Mark.exam_subject_id == exam_subject_id,
            Mark.student_id == item.student_id
        ).first()

        if existing:
            existing.marks_obtained = marks_val
            existing.is_absent = item.is_absent
            existing.grade = grade
            existing.grade_point = grade_point
            existing.remarks = item.remarks
            existing.verified_by_id = current_user.id
        else:
            mk = Mark(
                exam_subject_id=exam_subject_id,
                student_id=item.student_id,
                marks_obtained=marks_val,
                is_absent=item.is_absent,
                grade=grade,
                grade_point=grade_point,
                remarks=item.remarks,
                entered_by_id=current_user.id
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
        details={"records_updated": saved_count}
    )

    return {"message": f"Successfully recorded marks for {saved_count} students.", "count": saved_count}


@router.post("/{exam_id}/generate-report-cards")
def generate_report_cards(
    exam_id: int,
    req: GenerateReportCardsRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    exam = db.query(Examination).filter(Examination.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Examination not found")

    students = db.query(Student).filter(
        Student.class_id == req.class_id,
        Student.section_id == req.section_id,
        Student.status == "Active",
        Student.is_deleted == False
    ).all()

    exam_subjects = db.query(ExamSubject).filter(
        ExamSubject.examination_id == exam_id,
        ExamSubject.class_id == req.class_id,
        ExamSubject.is_deleted == False
    ).all()
    es_ids = [es.id for es in exam_subjects]

    generated_count = 0
    for st in students:
        # Get marks for all subjects of this exam
        marks = db.query(Mark).filter(Mark.exam_subject_id.in_(es_ids), Mark.student_id == st.id).all()
        marks_items = []
        for m in marks:
            es = next((item for item in exam_subjects if item.id == m.exam_subject_id), None)
            marks_items.append({
                "marks_obtained": m.marks_obtained,
                "max_marks": es.max_marks if es else 100.0,
                "is_absent": m.is_absent,
                "grade": m.grade,
                "grade_point": m.grade_point
            })

        metrics = calculate_overall_metrics(marks_items)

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
            existing_rc.teacher_remarks = req.teacher_remarks
            existing_rc.principal_remarks = req.principal_remarks
            existing_rc.co_curricular_grades = co_curr
            existing_rc.promotion_status = metrics["promotion_status"]
            existing_rc.is_published = exam.is_published
        else:
            rc = ReportCard(
                school_id=exam.school_id,
                academic_year_id=exam.academic_year_id,
                examination_id=exam_id,
                student_id=st.id,
                class_id=req.class_id,
                section_id=req.section_id,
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
        generated_count += 1

    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="REPORT_CARDS_GENERATED",
        entity_type="Examination",
        entity_id=str(exam_id),
        details={"count": generated_count, "class_id": req.class_id, "section_id": req.section_id}
    )

    return {"message": f"Successfully generated report cards for {generated_count} students.", "count": generated_count}


@router.get("/{exam_id}/report-cards", response_model=List[ReportCardOut])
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

    if section_id:
        query = query.filter(ReportCard.section_id == section_id)
    if class_id:
        query = query.filter(ReportCard.class_id == class_id)

    report_cards = query.all()
    out = []
    acad_year = db.query(AcademicYear).filter(AcademicYear.id == report_cards[0].academic_year_id).first() if report_cards else None
    year_name = acad_year.name if acad_year else "2026-2027"

    for rc in report_cards:
        out.append(
            ReportCardOut(
                id=rc.id,
                examination_id=rc.examination_id,
                exam_name=rc.examination.name,
                academic_year=year_name,
                student_id=rc.student_id,
                student_name=rc.student.full_name,
                student_code=rc.student.student_id,
                admission_number=rc.student.admission_number,
                roll_number=rc.student.roll_number,
                class_name=rc.class_obj.name,
                section_name=rc.section_obj.name if rc.section_obj else None,
                date_of_birth=str(rc.student.date_of_birth),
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
                subjects=[]
            )
        )
    return out


@router.get("/report-cards/{report_card_id}", response_model=ReportCardOut)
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
            sub_items.append(
                ReportCardSubjectItem(
                    subject_name=es.subject.name,
                    subject_code=es.subject.code,
                    max_marks=es.max_marks,
                    pass_marks=es.pass_marks,
                    marks_obtained=m.marks_obtained,
                    is_absent=m.is_absent,
                    grade=m.grade or "N/A",
                    grade_point=m.grade_point or 0.0
                )
            )

    acad_year = db.query(AcademicYear).filter(AcademicYear.id == rc.academic_year_id).first()
    year_name = acad_year.name if acad_year else "2026-2027"

    return ReportCardOut(
        id=rc.id,
        examination_id=rc.examination_id,
        exam_name=rc.examination.name,
        academic_year=year_name,
        student_id=rc.student_id,
        student_name=rc.student.full_name,
        student_code=rc.student.student_id,
        admission_number=rc.student.admission_number,
        roll_number=rc.student.roll_number,
        class_name=rc.class_obj.name,
        section_name=rc.section_obj.name if rc.section_obj else None,
        date_of_birth=str(rc.student.date_of_birth),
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
