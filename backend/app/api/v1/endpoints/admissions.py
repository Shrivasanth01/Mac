from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime, date
import random
import os
from app.core.database import get_db
from app.core.config import settings
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School, AcademicYear
from app.models.admission import AdmissionApplication, AdmissionDocument
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import Class, Section, StudentEnrollment
from app.schemas.admission import (
    AdmissionApplicationOut,
    AdmissionApplicationCreate,
    AdmissionApplicationUpdate,
    AdmissionStageUpdate,
    AdmissionStatusUpdate,
    EnrollApplicantRequest,
    AdmissionDocumentOut,
    AdmissionDocumentCreate
)
from app.services.audit_service import log_activity

router = APIRouter()

def get_user_school_id(user: User, db: Session) -> int:
    if user.school_id:
        return user.school_id
    school = db.query(School).filter(School.is_deleted == False).first()
    return school.id if school else 1


def format_doc_out(doc: AdmissionDocument) -> AdmissionDocumentOut:
    return AdmissionDocumentOut(
        id=doc.id,
        school_id=doc.school_id,
        admission_id=doc.admission_id,
        document_type=doc.document_type,
        file_name=doc.file_name,
        file_path=doc.file_path,
        file_size=doc.file_size,
        mime_type=doc.mime_type,
        verification_status=doc.verification_status,
        verified_by_id=doc.verified_by_id,
        verified_at=doc.verified_at,
        remarks=doc.remarks,
        created_at=doc.created_at
    )


def format_admission_out(a: AdmissionApplication) -> AdmissionApplicationOut:
    docs = [format_doc_out(d) for d in a.documents if not d.is_deleted] if a.documents else []
    return AdmissionApplicationOut(
        id=a.id,
        school_id=a.school_id,
        application_number=a.application_number,
        first_name=a.first_name,
        applicant_middle_name=a.applicant_middle_name,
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
        remarks=a.remarks,
        student_id=a.student_id,
        created_at=a.created_at,
        documents=docs
    )


@router.get("", response_model=List[AdmissionApplicationOut])
def list_admissions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    stage: Optional[str] = None,
    class_id: Optional[int] = None,
    academic_year_id: Optional[int] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    query = (
        db.query(AdmissionApplication)
        .options(
            joinedload(AdmissionApplication.target_class),
            joinedload(AdmissionApplication.target_academic_year),
            joinedload(AdmissionApplication.documents)
        )
        .filter(AdmissionApplication.school_id == school_id, AdmissionApplication.is_deleted == False)
    )

    if stage:
        query = query.filter(AdmissionApplication.stage == stage)
    if class_id:
        query = query.filter(AdmissionApplication.target_class_id == class_id)
    if academic_year_id:
        query = query.filter(AdmissionApplication.target_academic_year_id == academic_year_id)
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
    return [format_admission_out(a) for a in apps]


@router.get("/{id}", response_model=AdmissionApplicationOut)
def get_admission(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = (
        db.query(AdmissionApplication)
        .options(
            joinedload(AdmissionApplication.target_class),
            joinedload(AdmissionApplication.target_academic_year),
            joinedload(AdmissionApplication.documents)
        )
        .filter(AdmissionApplication.id == id, AdmissionApplication.school_id == school_id, AdmissionApplication.is_deleted == False)
        .first()
    )
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")
    return format_admission_out(app_record)


@router.post("", response_model=AdmissionApplicationOut, status_code=status.HTTP_201_CREATED)
def submit_application(
    data: AdmissionApplicationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    base_count = db.query(AdmissionApplication).filter(AdmissionApplication.school_id == school_id).count() + 1
    year = datetime.now().year
    app_no = f"ADM-{year}-{base_count:04d}"
    offset = 0
    while db.query(AdmissionApplication).filter(AdmissionApplication.application_number == app_no).first():
        offset += 1
        app_no = f"ADM-{year}-{(base_count + offset):04d}"

    app_record = AdmissionApplication(
        school_id=school_id,
        application_number=app_no,
        first_name=data.first_name,
        applicant_middle_name=data.applicant_middle_name,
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
        stage=data.stage or "Applied",
        remarks=data.remarks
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

    return get_admission(app_record.id, current_user, db)


@router.put("/{id}", response_model=AdmissionApplicationOut)
def update_application(
    id: int,
    data: AdmissionApplicationUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        setattr(app_record, field, val)

    db.commit()
    db.refresh(app_record)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_APPLICATION_UPDATED",
        entity_type="AdmissionApplication",
        entity_id=str(app_record.id),
        details=update_dict
    )

    return get_admission(app_record.id, current_user, db)


@router.put("/{app_id}/stage", response_model=AdmissionApplicationOut)
def update_stage(
    app_id: int,
    data: AdmissionStageUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == app_id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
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

    return get_admission(app_record.id, current_user, db)


@router.patch("/{id}/status", response_model=AdmissionApplicationOut)
def update_admission_status(
    id: int,
    data: AdmissionStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    app_record.stage = data.status
    if data.remarks:
        app_record.reviewer_remarks = data.remarks
    db.commit()
    db.refresh(app_record)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_STATUS_UPDATED",
        entity_type="AdmissionApplication",
        entity_id=str(app_record.id),
        details={"status": app_record.stage}
    )
    return get_admission(app_record.id, current_user, db)


@router.post("/{id}/approve", response_model=AdmissionApplicationOut)
def approve_application(
    id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    app_record.stage = "Approved"
    db.commit()
    db.refresh(app_record)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_APPROVED",
        entity_type="AdmissionApplication",
        entity_id=str(app_record.id),
        details={"application_number": app_record.application_number}
    )
    return get_admission(app_record.id, current_user, db)


@router.post("/{id}/reject", response_model=AdmissionApplicationOut)
def reject_application(
    id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    app_record.stage = "Rejected"
    db.commit()
    db.refresh(app_record)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_REJECTED",
        entity_type="AdmissionApplication",
        entity_id=str(app_record.id),
        details={"application_number": app_record.application_number}
    )
    return get_admission(app_record.id, current_user, db)


@router.post("/{app_id}/enroll", response_model=AdmissionApplicationOut)
def convert_to_enrollment(
    app_id: int,
    req: EnrollApplicantRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == app_id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    if app_record.student_id:
        raise HTTPException(status_code=400, detail="This applicant has already been converted into an enrolled student")

    # Validate section capacity if specified
    if req.section_id:
        sec = db.query(Section).filter(Section.id == req.section_id, Section.is_deleted == False).first()
        if sec:
            current_enrolled = db.query(StudentEnrollment).filter(
                StudentEnrollment.section_id == req.section_id,
                StudentEnrollment.academic_year_id == app_record.target_academic_year_id,
                StudentEnrollment.status == "Active",
                StudentEnrollment.is_deleted == False
            ).count()
            if current_enrolled >= sec.capacity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Section '{sec.name}' is already at full capacity ({sec.capacity})."
                )

    # Create Student (collision-safe IDs)
    total_count = db.query(Student).filter(Student.school_id == school_id).count() + 1
    year = datetime.now().year
    student_id = f"STU{year}-{total_count:04d}"
    adm_no = None
    for _ in range(20):
        candidate = f"ADM-{year}-{random.randint(1000, 9999)}"
        if not db.query(Student).filter(Student.admission_number == candidate).first():
            adm_no = candidate
            break
    if not adm_no:
        adm_no = f"ADM-{year}-{int(time.time() * 1000) % 1000000:06d}"

    student = Student(
        school_id=school_id,
        student_id=student_id,
        admission_number=adm_no,
        first_name=app_record.first_name,
        middle_name=app_record.applicant_middle_name,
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
    names = app_record.parent_name.split()
    guardian = Guardian(
        school_id=school_id,
        first_name=names[0],
        last_name=names[-1] if len(names) > 1 else "",
        relationship_type=app_record.parent_relationship,
        phone=app_record.parent_phone,
        email=app_record.parent_email,
        occupation=app_record.parent_occupation,
        address=app_record.address,
        city=app_record.city,
        state=app_record.state,
        postal_code=app_record.postal_code,
        status="Active",
        is_emergency_contact=True,
        is_authorized_pickup=True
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

    # Create StudentEnrollment record
    enr = StudentEnrollment(
        school_id=school_id,
        student_id=student.id,
        academic_year_id=app_record.target_academic_year_id,
        class_id=app_record.target_class_id,
        section_id=req.section_id,
        roll_number=req.roll_number,
        enrollment_date=req.admission_date or date.today(),
        status="Active",
        previous_class=app_record.previous_class,
        remarks=f"Enrolled via Application #{app_record.application_number}"
    )
    db.add(enr)

    # Link application to student and update stage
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

    return get_admission(app_record.id, current_user, db)


@router.get("/{id}/documents", response_model=List[AdmissionDocumentOut])
def list_admission_documents(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    docs = db.query(AdmissionDocument).filter(
        AdmissionDocument.admission_id == id,
        AdmissionDocument.is_deleted == False
    ).order_by(AdmissionDocument.id.desc()).all()
    return [format_doc_out(d) for d in docs]


@router.post("/{id}/documents", response_model=AdmissionDocumentOut, status_code=status.HTTP_201_CREATED)
def upload_admission_document(
    id: int,
    data: AdmissionDocumentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    app_record = db.query(AdmissionApplication).filter(
        AdmissionApplication.id == id,
        AdmissionApplication.school_id == school_id,
        AdmissionApplication.is_deleted == False
    ).first()
    if not app_record:
        raise HTTPException(status_code=404, detail="Admission application not found")

    resolved_path = data.file_path or data.file_url or f"/uploads/documents/{data.file_name}"
    resolved_remarks = data.remarks or data.notes

    doc = AdmissionDocument(
        school_id=school_id,
        admission_id=id,
        document_type=data.document_type,
        file_name=data.file_name,
        file_path=resolved_path,
        file_size=data.file_size,
        mime_type=data.mime_type or "application/pdf",
        verification_status="Verified",
        remarks=resolved_remarks
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    log_activity(
        db=db,
        user=current_user,
        action="ADMISSION_DOCUMENT_UPLOADED",
        entity_type="AdmissionDocument",
        entity_id=str(doc.id),
        details={"admission_id": id, "document_type": doc.document_type}
    )

    return format_doc_out(doc)
