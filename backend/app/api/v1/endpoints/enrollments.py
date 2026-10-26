from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import date
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School, AcademicYear
from app.models.academic import Class, Section, StudentEnrollment
from app.models.student import Student
from app.schemas.academic import (
    EnrollmentOut,
    EnrollmentCreate,
    EnrollmentUpdate,
    EnrollmentTransfer,
    EnrollmentStatusUpdate
)
from app.services.audit_service import log_activity

router = APIRouter()

def get_user_school_id(user: User, db: Session) -> int:
    if user.school_id:
        return user.school_id
    school = db.query(School).filter(School.is_deleted == False).first()
    return school.id if school else 1


def format_enrollment_out(enr: StudentEnrollment) -> EnrollmentOut:
    return EnrollmentOut(
        id=enr.id,
        school_id=enr.school_id,
        student_id=enr.student_id,
        student_name=enr.student.full_name if enr.student else None,
        admission_number=enr.student.admission_number if enr.student else None,
        academic_year_id=enr.academic_year_id,
        academic_year_name=enr.academic_year.name if enr.academic_year else None,
        class_id=enr.class_id,
        class_name=enr.class_obj.name if enr.class_obj else None,
        section_id=enr.section_id,
        section_name=enr.section_obj.name if enr.section_obj else None,
        roll_number=enr.roll_number,
        enrollment_date=enr.enrollment_date,
        status=enr.status,
        previous_class=enr.previous_class,
        remarks=enr.remarks,
        created_at=enr.created_at
    )


@router.get("", response_model=List[EnrollmentOut])
def list_enrollments(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    student_id: Optional[int] = None,
    academic_year_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    query = (
        db.query(StudentEnrollment)
        .options(
            joinedload(StudentEnrollment.student),
            joinedload(StudentEnrollment.academic_year),
            joinedload(StudentEnrollment.class_obj),
            joinedload(StudentEnrollment.section_obj)
        )
        .filter(StudentEnrollment.school_id == school_id, StudentEnrollment.is_deleted == False)
    )

    if student_id:
        query = query.filter(StudentEnrollment.student_id == student_id)
    if academic_year_id:
        query = query.filter(StudentEnrollment.academic_year_id == academic_year_id)
    if class_id:
        query = query.filter(StudentEnrollment.class_id == class_id)
    if section_id:
        query = query.filter(StudentEnrollment.section_id == section_id)
    if status:
        query = query.filter(StudentEnrollment.status == status)

    records = query.order_by(StudentEnrollment.id.desc()).offset(skip).limit(limit).all()
    return [format_enrollment_out(r) for r in records]


@router.get("/{id}", response_model=EnrollmentOut)
def get_enrollment(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    enr = (
        db.query(StudentEnrollment)
        .options(
            joinedload(StudentEnrollment.student),
            joinedload(StudentEnrollment.academic_year),
            joinedload(StudentEnrollment.class_obj),
            joinedload(StudentEnrollment.section_obj)
        )
        .filter(StudentEnrollment.id == id, StudentEnrollment.school_id == school_id, StudentEnrollment.is_deleted == False)
        .first()
    )
    if not enr:
        raise HTTPException(status_code=404, detail="Enrollment record not found")
    return format_enrollment_out(enr)


@router.post("", response_model=EnrollmentOut, status_code=status.HTTP_201_CREATED)
def create_enrollment(
    data: EnrollmentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)

    # 1. Validate student
    stu = db.query(Student).filter(Student.id == data.student_id, Student.school_id == school_id, Student.is_deleted == False).first()
    if not stu:
        raise HTTPException(status_code=404, detail="Student not found in this school")

    # 2. Validate academic year
    ay = db.query(AcademicYear).filter(AcademicYear.id == data.academic_year_id, AcademicYear.school_id == school_id, AcademicYear.is_deleted == False).first()
    if not ay:
        raise HTTPException(status_code=404, detail="Academic year not found in this school")

    # 3. Duplicate enrollment prevention: a student cannot have duplicate enrollment in the same academic year
    existing = db.query(StudentEnrollment).filter(
        StudentEnrollment.student_id == data.student_id,
        StudentEnrollment.academic_year_id == data.academic_year_id,
        StudentEnrollment.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Student is already enrolled in academic year '{ay.name}' (Enrollment ID #{existing.id})."
        )

    # 4. Validate class
    cls_obj = db.query(Class).filter(Class.id == data.class_id, Class.school_id == school_id, Class.is_deleted == False).first()
    if not cls_obj:
        raise HTTPException(status_code=404, detail="Class not found in this school")

    # 5. Validate section belongs to class
    sec_obj = None
    if data.section_id:
        sec_obj = db.query(Section).filter(
            Section.id == data.section_id,
            Section.class_id == data.class_id,
            Section.is_deleted == False
        ).first()
        if not sec_obj:
            raise HTTPException(status_code=400, detail="Specified section does not belong to the selected class")

        # Validate section capacity
        current_count = db.query(StudentEnrollment).filter(
            StudentEnrollment.section_id == data.section_id,
            StudentEnrollment.academic_year_id == data.academic_year_id,
            StudentEnrollment.status == "Active",
            StudentEnrollment.is_deleted == False
        ).count()
        if current_count >= sec_obj.capacity:
            raise HTTPException(
                status_code=400,
                detail=f"Section '{sec_obj.name}' has reached its maximum capacity of {sec_obj.capacity} students."
            )

        # Roll number uniqueness within section + academic year
        if data.roll_number:
            existing_roll = db.query(StudentEnrollment).filter(
                StudentEnrollment.section_id == data.section_id,
                StudentEnrollment.academic_year_id == data.academic_year_id,
                StudentEnrollment.roll_number == data.roll_number,
                StudentEnrollment.is_deleted == False
            ).first()
            if existing_roll:
                raise HTTPException(
                    status_code=400,
                    detail=f"Roll number {data.roll_number} is already taken in section '{sec_obj.name}' for this academic year."
                )

    enr = StudentEnrollment(
        school_id=school_id,
        student_id=data.student_id,
        academic_year_id=data.academic_year_id,
        class_id=data.class_id,
        section_id=data.section_id,
        roll_number=data.roll_number,
        enrollment_date=data.enrollment_date or date.today(),
        status="Active",
        previous_class=data.previous_class,
        remarks=data.remarks
    )
    db.add(enr)

    # Sync student current placement
    stu.class_id = data.class_id
    stu.section_id = data.section_id
    stu.academic_year_id = data.academic_year_id
    if data.roll_number:
        stu.roll_number = data.roll_number

    db.commit()
    db.refresh(enr)

    log_activity(
        db=db,
        user=current_user,
        action="STUDENT_ENROLLED",
        entity_type="StudentEnrollment",
        entity_id=str(enr.id),
        details={"student_id": enr.student_id, "class_id": enr.class_id, "section_id": enr.section_id}
    )

    return format_enrollment_out(enr)


@router.put("/{id}", response_model=EnrollmentOut)
def update_enrollment(
    id: int,
    data: EnrollmentUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    enr = db.query(StudentEnrollment).filter(
        StudentEnrollment.id == id,
        StudentEnrollment.school_id == school_id,
        StudentEnrollment.is_deleted == False
    ).first()
    if not enr:
        raise HTTPException(status_code=404, detail="Enrollment record not found")

    update_dict = data.model_dump(exclude_unset=True)

    # If section or roll number updated, check uniqueness and capacity
    if "section_id" in update_dict and update_dict["section_id"] != enr.section_id:
        target_sec = db.query(Section).filter(
            Section.id == update_dict["section_id"],
            Section.is_deleted == False
        ).first()
        if not target_sec:
            raise HTTPException(status_code=404, detail="Target section not found")

    for field, val in update_dict.items():
        setattr(enr, field, val)

    db.commit()
    db.refresh(enr)

    log_activity(
        db=db,
        user=current_user,
        action="ENROLLMENT_UPDATED",
        entity_type="StudentEnrollment",
        entity_id=str(enr.id),
        details=update_dict
    )
    return format_enrollment_out(enr)


@router.post("/{id}/transfer", response_model=EnrollmentOut)
def transfer_student_section(
    id: int,
    data: EnrollmentTransfer,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    enr = db.query(StudentEnrollment).filter(
        StudentEnrollment.id == id,
        StudentEnrollment.school_id == school_id,
        StudentEnrollment.is_deleted == False
    ).first()
    if not enr:
        raise HTTPException(status_code=404, detail="Enrollment record not found")

    target_sec_id = data.target_section_id or data.section_id
    target_cls_id = data.target_class_id or data.class_id
    roll_num = data.new_roll_number if data.new_roll_number is not None else data.roll_number

    target_sec = None
    if target_sec_id:
        target_sec = db.query(Section).filter(
            Section.id == target_sec_id,
            Section.is_deleted == False
        ).first()
        if not target_sec:
            raise HTTPException(status_code=404, detail="Target section not found")

        # Validate target section capacity
        current_count = db.query(StudentEnrollment).filter(
            StudentEnrollment.section_id == target_sec_id,
            StudentEnrollment.academic_year_id == enr.academic_year_id,
            StudentEnrollment.status == "Active",
            StudentEnrollment.is_deleted == False
        ).count()
        if current_count >= target_sec.capacity:
            raise HTTPException(
                status_code=400,
                detail=f"Target section '{target_sec.name}' is already at full capacity ({target_sec.capacity})."
            )

        # Roll number check in target section
        if roll_num:
            existing_roll = db.query(StudentEnrollment).filter(
                StudentEnrollment.section_id == target_sec_id,
                StudentEnrollment.academic_year_id == enr.academic_year_id,
                StudentEnrollment.roll_number == roll_num,
                StudentEnrollment.is_deleted == False
            ).first()
            if existing_roll and existing_roll.id != enr.id:
                raise HTTPException(
                    status_code=400,
                    detail=f"Roll number {roll_num} is already occupied in section '{target_sec.name}'."
                )

    if target_cls_id:
        target_cls = db.query(Class).filter(Class.id == target_cls_id, Class.is_deleted == False).first()
        if not target_cls:
            raise HTTPException(status_code=404, detail="Target class not found")
        enr.class_id = target_cls_id
    elif target_sec:
        enr.class_id = target_sec.class_id

    # Maintain enrollment history
    prev_section_name = enr.section_obj.name if enr.section_obj else "Unassigned"
    if target_sec:
        enr.section_id = target_sec.id
        transfer_remark = f"Transferred from section '{prev_section_name}' to '{target_sec.name}' on {date.today()}."
    else:
        transfer_remark = f"Transferred to class on {date.today()}."

    if roll_num is not None:
        enr.roll_number = roll_num

    custom_remark = data.remarks or transfer_remark
    enr.remarks = f"{enr.remarks or ''} | {custom_remark}".strip(" | ")

    # Update student record
    stu = db.query(Student).filter(Student.id == enr.student_id).first()
    if stu:
        stu.class_id = enr.class_id
        if target_sec:
            stu.section_id = target_sec.id
        if roll_num is not None:
            stu.roll_number = roll_num

    db.commit()
    db.refresh(enr)

    log_activity(
        db=db,
        user=current_user,
        action="STUDENT_TRANSFERRED",
        entity_type="StudentEnrollment",
        entity_id=str(enr.id),
        details={"student_id": enr.student_id, "new_class_id": enr.class_id, "new_section_id": enr.section_id}
    )

    return format_enrollment_out(enr)


@router.patch("/{id}/status", response_model=EnrollmentOut)
def update_enrollment_status(
    id: int,
    data: EnrollmentStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    enr = db.query(StudentEnrollment).filter(
        StudentEnrollment.id == id,
        StudentEnrollment.school_id == school_id,
        StudentEnrollment.is_deleted == False
    ).first()
    if not enr:
        raise HTTPException(status_code=404, detail="Enrollment record not found")

    enr.status = data.status
    db.commit()
    db.refresh(enr)

    log_activity(
        db=db,
        user=current_user,
        action="ENROLLMENT_STATUS_UPDATED",
        entity_type="StudentEnrollment",
        entity_id=str(enr.id),
        details={"status": enr.status}
    )
    return format_enrollment_out(enr)
