from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime, date
import random
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.admission import AdmissionApplication
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import Class, Section
from app.models.school import AcademicYear
from app.schemas.admission import (
    AdmissionApplicationOut,
    AdmissionApplicationCreate,
    AdmissionStageUpdate,
    EnrollApplicantRequest
)
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("", response_model=List[AdmissionApplicationOut])
def list_admissions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    stage: Optional[str] = None,
    class_id: Optional[int] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(AdmissionApplication)
        .options(
            joinedload(AdmissionApplication.target_class),
            joinedload(AdmissionApplication.target_academic_year)
        )
        .filter(AdmissionApplication.school_id == school_id, AdmissionApplication.is_deleted == False)
    )

    if stage:
        query = query.filter(AdmissionApplication.stage == stage)
    if class_id:
        query = query.filter(AdmissionApplication.target_class_id == class_id)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (AdmissionApplication.first_name.ilike(s)) |
            (AdmissionApplication.last_name.ilike(s)) |
            (AdmissionApplication.application_number.ilike(s)) |
            (AdmissionApplication.parent_name.ilike(s)) |
            (AdmissionApplication.parent_phone.ilike(s))
        )

    apps = query.order_by(AdmissionApplication.id.desc()).offset(skip).limit(limit).all()

    return [
        AdmissionApplicationOut(
            id=a.id,
            school_id=a.school_id,
            application_number=a.application_number,
            first_name=a.first_name,
            last_name=a.last_name,
            applicant_full_name=a.applicant_full_name,
            date_of_birth=a.date_of_birth,
            gender=a.gender,
            blood_group=a.blood_group,
            nationality=a.nationality,
            category=a.category,
            address=a.address,
            city=a.city,
            state=a.state,
            postal_code=a.postal_code,
            parent_name=a.parent_name,
            parent_relationship=a.parent_relationship,
            parent_phone=a.parent_phone,
            parent_email=a.parent_email,
            parent_occupation=a.parent_occupation,
            target_academic_year_id=a.target_academic_year_id,
            target_academic_year_name=a.target_academic_year.name if a.target_academic_year else None,
            target_class_id=a.target_class_id,
            target_class_name=a.target_class.name if a.target_class else None,
            previous_school=a.previous_school,
            previous_class=a.previous_class,
            previous_marks_percentage=a.previous_marks_percentage,
            stage=a.stage,
            interview_date=a.interview_date,
            assessment_score=a.assessment_score,
            reviewer_remarks=a.reviewer_remarks,
            student_id=a.student_id,
            created_at=a.created_at
        )
        for a in apps
    ]


@router.post("", response_model=AdmissionApplicationOut, status_code=status.HTTP_201_CREATED)
def submit_application(
    data: AdmissionApplicationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    total_count = db.query(AdmissionApplication).filter(AdmissionApplication.school_id == school_id).count() + 1
    year = datetime.now().year
    app_no = f"ADM-{year}-{total_count:04d}"

    app_record = AdmissionApplication(
        school_id=school_id,
        application_number=app_no,
        first_name=data.first_name,
        last_name=data.last_name,
        date_of_birth=data.date_of_birth,
        gender=data.gender,
        blood_group=data.blood_group,
        nationality=data.nationality,
        category=data.category,
        address=data.address,
        city=data.city,
        state=data.state,
        postal_code=data.postal_code,
        parent_name=data.parent_name,
        parent_relationship=data.parent_relationship,
        parent_phone=data.parent_phone,
        parent_email=data.parent_email,
        parent_occupation=data.parent_occupation,
        target_academic_year_id=data.target_academic_year_id,
        target_class_id=data.target_class_id,
        previous_school=data.previous_school,
        previous_class=data.previous_class,
        previous_marks_percentage=data.previous_marks_percentage,
        stage=data.stage
    )
    db.add(app_record)
    db.commit()
    db.refresh(app_record)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_APPLICATION_SUBMITTED",
        entity_type="AdmissionApplication",
        entity_id=str(app_record.id),
        details={"applicant": app_record.applicant_full_name, "app_no": app_record.application_number}
    )

    c = db.query(Class).filter(Class.id == app_record.target_class_id).first()
    ay = db.query(AcademicYear).filter(AcademicYear.id == app_record.target_academic_year_id).first()

    return AdmissionApplicationOut(
        id=app_record.id,
        school_id=app_record.school_id,
        application_number=app_record.application_number,
        first_name=app_record.first_name,
        last_name=app_record.last_name,
        applicant_full_name=app_record.applicant_full_name,
        date_of_birth=app_record.date_of_birth,
        gender=app_record.gender,
        blood_group=app_record.blood_group,
        nationality=app_record.nationality,
        category=app_record.category,
        address=app_record.address,
        city=app_record.city,
        state=app_record.state,
        postal_code=app_record.postal_code,
        parent_name=app_record.parent_name,
        parent_relationship=app_record.parent_relationship,
        parent_phone=app_record.parent_phone,
        parent_email=app_record.parent_email,
        parent_occupation=app_record.parent_occupation,
        target_academic_year_id=app_record.target_academic_year_id,
        target_academic_year_name=ay.name if ay else None,
        target_class_id=app_record.target_class_id,
        target_class_name=c.name if c else None,
        previous_school=app_record.previous_school,
        previous_class=app_record.previous_class,
        previous_marks_percentage=app_record.previous_marks_percentage,
        stage=app_record.stage,
        interview_date=app_record.interview_date,
        assessment_score=app_record.assessment_score,
        reviewer_remarks=app_record.reviewer_remarks,
        student_id=app_record.student_id,
        created_at=app_record.created_at
    )


@router.put("/{app_id}/stage", response_model=AdmissionApplicationOut)
def update_stage(
    app_id: int,
    data: AdmissionStageUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    app_record = db.query(AdmissionApplication).filter(AdmissionApplication.id == app_id, AdmissionApplication.is_deleted == False).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    old_stage = app_record.stage
    app_record.stage = data.stage
    if data.interview_date is not None:
        app_record.interview_date = data.interview_date
    if data.assessment_score is not None:
        app_record.assessment_score = data.assessment_score
    if data.reviewer_remarks is not None:
        app_record.reviewer_remarks = data.reviewer_remarks

    db.commit()
    db.refresh(app_record)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_STAGE_UPDATED",
        entity_type="AdmissionApplication",
        entity_id=str(app_record.id),
        details={"old_stage": old_stage, "new_stage": app_record.stage}
    )

    c = db.query(Class).filter(Class.id == app_record.target_class_id).first()
    ay = db.query(AcademicYear).filter(AcademicYear.id == app_record.target_academic_year_id).first()

    return AdmissionApplicationOut(
        id=app_record.id,
        school_id=app_record.school_id,
        application_number=app_record.application_number,
        first_name=app_record.first_name,
        last_name=app_record.last_name,
        applicant_full_name=app_record.applicant_full_name,
        date_of_birth=app_record.date_of_birth,
        gender=app_record.gender,
        blood_group=app_record.blood_group,
        nationality=app_record.nationality,
        category=app_record.category,
        address=app_record.address,
        city=app_record.city,
        state=app_record.state,
        postal_code=app_record.postal_code,
        parent_name=app_record.parent_name,
        parent_relationship=app_record.parent_relationship,
        parent_phone=app_record.parent_phone,
        parent_email=app_record.parent_email,
        parent_occupation=app_record.parent_occupation,
        target_academic_year_id=app_record.target_academic_year_id,
        target_academic_year_name=ay.name if ay else None,
        target_class_id=app_record.target_class_id,
        target_class_name=c.name if c else None,
        previous_school=app_record.previous_school,
        previous_class=app_record.previous_class,
        previous_marks_percentage=app_record.previous_marks_percentage,
        stage=app_record.stage,
        interview_date=app_record.interview_date,
        assessment_score=app_record.assessment_score,
        reviewer_remarks=app_record.reviewer_remarks,
        student_id=app_record.student_id,
        created_at=app_record.created_at
    )


@router.post("/{app_id}/enroll", response_model=AdmissionApplicationOut)
def convert_to_enrollment(
    app_id: int,
    req: EnrollApplicantRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    app_record = db.query(AdmissionApplication).filter(AdmissionApplication.id == app_id, AdmissionApplication.is_deleted == False).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    if app_record.student_id:
        raise HTTPException(status_code=400, detail="This applicant has already been converted into an enrolled student")

    # Create Student
    total_count = db.query(Student).filter(Student.school_id == app_record.school_id).count() + 1
    year = datetime.now().year
    student_id = f"STU{year}-{total_count:04d}"
    adm_no = f"ADM-{year}-{random.randint(1000, 9999)}"

    student = Student(
        school_id=app_record.school_id,
        student_id=student_id,
        admission_number=adm_no,
        first_name=app_record.first_name,
        last_name=app_record.last_name,
        date_of_birth=app_record.date_of_birth,
        gender=app_record.gender,
        blood_group=app_record.blood_group,
        nationality=app_record.nationality,
        category=app_record.category,
        primary_phone=app_record.parent_phone,
        email=app_record.parent_email,
        address=app_record.address,
        city=app_record.city,
        state=app_record.state,
        postal_code=app_record.postal_code,
        academic_year_id=app_record.target_academic_year_id,
        class_id=app_record.target_class_id,
        section_id=req.section_id,
        roll_number=req.roll_number,
        admission_date=req.admission_date or date.today(),
        previous_school=app_record.previous_school,
        status="Active"
    )
    db.add(student)
    db.flush()

    # Create Guardian and link
    guardian = Guardian(
        school_id=app_record.school_id,
        first_name=app_record.parent_name.split()[0],
        last_name=app_record.parent_name.split()[-1] if len(app_record.parent_name.split()) > 1 else "",
        relationship_type=app_record.parent_relationship,
        phone=app_record.parent_phone,
        email=app_record.parent_email,
        occupation=app_record.parent_occupation,
        address=app_record.address
    )
    db.add(guardian)
    db.flush()

    link = StudentGuardian(
        student_id=student.id,
        guardian_id=guardian.id,
        is_primary=True,
        relationship_name=app_record.parent_relationship
    )
    db.add(link)

    # Link application to student and set stage to Enrolled
    app_record.student_id = student.id
    app_record.stage = "Enrolled"

    db.commit()
    db.refresh(app_record)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_CONVERTED_TO_ENROLLMENT",
        entity_type="AdmissionApplication",
        entity_id=str(app_record.id),
        details={"student_id": student.student_id, "application_no": app_record.application_number}
    )

    c = db.query(Class).filter(Class.id == app_record.target_class_id).first()
    ay = db.query(AcademicYear).filter(AcademicYear.id == app_record.target_academic_year_id).first()

    return AdmissionApplicationOut(
        id=app_record.id,
        school_id=app_record.school_id,
        application_number=app_record.application_number,
        first_name=app_record.first_name,
        last_name=app_record.last_name,
        applicant_full_name=app_record.applicant_full_name,
        date_of_birth=app_record.date_of_birth,
        gender=app_record.gender,
        blood_group=app_record.blood_group,
        nationality=app_record.nationality,
        category=app_record.category,
        address=app_record.address,
        city=app_record.city,
        state=app_record.state,
        postal_code=app_record.postal_code,
        parent_name=app_record.parent_name,
        parent_relationship=app_record.parent_relationship,
        parent_phone=app_record.parent_phone,
        parent_email=app_record.parent_email,
        parent_occupation=app_record.parent_occupation,
        target_academic_year_id=app_record.target_academic_year_id,
        target_academic_year_name=ay.name if ay else None,
        target_class_id=app_record.target_class_id,
        target_class_name=c.name if c else None,
        previous_school=app_record.previous_school,
        previous_class=app_record.previous_class,
        previous_marks_percentage=app_record.previous_marks_percentage,
        stage=app_record.stage,
        interview_date=app_record.interview_date,
        assessment_score=app_record.assessment_score,
        reviewer_remarks=app_record.reviewer_remarks,
        student_id=app_record.student_id,
        created_at=app_record.created_at
    )
