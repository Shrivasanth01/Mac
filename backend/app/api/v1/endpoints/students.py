from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime
import random
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import Class, Section
from app.models.school import AcademicYear
from app.schemas.student import StudentOut, StudentCreate, StudentUpdate, GuardianOut
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("", response_model=List[StudentOut])
def list_students(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(Student)
        .options(
            joinedload(Student.class_obj),
            joinedload(Student.section_obj),
            joinedload(Student.academic_year),
            joinedload(Student.guardian_links).joinedload(StudentGuardian.guardian)
        )
        .filter(Student.school_id == school_id, Student.is_deleted == False)
    )

    if class_id:
        query = query.filter(Student.class_id == class_id)
    if section_id:
        query = query.filter(Student.section_id == section_id)
    if status:
        query = query.filter(Student.status == status)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (Student.first_name.ilike(s)) |
            (Student.last_name.ilike(s)) |
            (Student.student_id.ilike(s)) |
            (Student.admission_number.ilike(s))
        )

    students = query.order_by(Student.id.desc()).offset(skip).limit(limit).all()

    result = []
    for st in students:
        guardians = [
            GuardianOut(
                id=gl.guardian.id,
                first_name=gl.guardian.first_name,
                last_name=gl.guardian.last_name,
                full_name=gl.guardian.full_name,
                relationship_type=gl.relationship_name,
                phone=gl.guardian.phone,
                email=gl.guardian.email,
                occupation=gl.guardian.occupation,
                annual_income=gl.guardian.annual_income,
                address=gl.guardian.address,
                is_emergency_contact=gl.guardian.is_emergency_contact,
                is_authorized_pickup=gl.guardian.is_authorized_pickup
            )
            for gl in st.guardian_links if gl.guardian
        ]

        result.append(
            StudentOut(
                id=st.id,
                school_id=st.school_id,
                student_id=st.student_id,
                admission_number=st.admission_number,
                first_name=st.first_name,
                last_name=st.last_name,
                full_name=st.full_name,
                date_of_birth=st.date_of_birth,
                gender=st.gender,
                blood_group=st.blood_group,
                nationality=st.nationality,
                category=st.category,
                primary_phone=st.primary_phone,
                email=st.email,
                address=st.address,
                city=st.city,
                state=st.state,
                postal_code=st.postal_code,
                avatar_url=st.avatar_url,
                academic_year_id=st.academic_year_id,
                class_id=st.class_id,
                section_id=st.section_id,
                roll_number=st.roll_number,
                admission_date=st.admission_date,
                previous_school=st.previous_school,
                status=st.status,
                class_name=st.class_obj.name if st.class_obj else None,
                section_name=st.section_obj.name if st.section_obj else None,
                academic_year_name=st.academic_year.name if st.academic_year else None,
                guardians=guardians
            )
        )
    return result


@router.post("", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
def register_student(
    data: StudentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    # Generate Student ID & Admission number
    total_count = db.query(Student).filter(Student.school_id == school_id).count() + 1
    year_prefix = datetime.now().year
    student_id = f"STU{year_prefix}-{total_count:04d}"
    admission_number = f"ADM-{year_prefix}-{random.randint(1000, 9999)}"

    student = Student(
        school_id=school_id,
        student_id=student_id,
        admission_number=admission_number,
        first_name=data.first_name,
        last_name=data.last_name,
        date_of_birth=data.date_of_birth,
        gender=data.gender,
        blood_group=data.blood_group,
        nationality=data.nationality,
        category=data.category,
        primary_phone=data.primary_phone,
        email=data.email,
        address=data.address,
        city=data.city,
        state=data.state,
        postal_code=data.postal_code,
        avatar_url=data.avatar_url,
        academic_year_id=data.academic_year_id,
        class_id=data.class_id,
        section_id=data.section_id,
        roll_number=data.roll_number,
        admission_date=data.admission_date,
        previous_school=data.previous_school,
        status=data.status
    )
    db.add(student)
    db.flush()

    # Create & link guardians if provided
    created_guardians = []
    for idx, g in enumerate(data.guardians):
        guardian = Guardian(
            school_id=school_id,
            first_name=g.first_name,
            last_name=g.last_name,
            relationship_type=g.relationship_type,
            phone=g.phone,
            email=g.email,
            occupation=g.occupation,
            annual_income=g.annual_income,
            address=g.address,
            is_emergency_contact=g.is_emergency_contact,
            is_authorized_pickup=g.is_authorized_pickup
        )
        db.add(guardian)
        db.flush()

        link = StudentGuardian(
            student_id=student.id,
            guardian_id=guardian.id,
            is_primary=(idx == 0),
            relationship_name=g.relationship_type
        )
        db.add(link)
        created_guardians.append(
            GuardianOut(
                id=guardian.id,
                first_name=guardian.first_name,
                last_name=guardian.last_name,
                full_name=guardian.full_name,
                relationship_type=guardian.relationship_type,
                phone=guardian.phone,
                email=guardian.email,
                occupation=guardian.occupation,
                annual_income=guardian.annual_income,
                address=guardian.address,
                is_emergency_contact=guardian.is_emergency_contact,
                is_authorized_pickup=guardian.is_authorized_pickup
            )
        )

    db.commit()
    db.refresh(student)

    log_activity(
        db=db,
        user=current_user,
        action="STUDENT_ENROLLED",
        entity_type="Student",
        entity_id=str(student.id),
        details={"name": student.full_name, "student_id": student.student_id, "class_id": student.class_id}
    )

    c = db.query(Class).filter(Class.id == student.class_id).first()
    sec = db.query(Section).filter(Section.id == student.section_id).first() if student.section_id else None
    ay = db.query(AcademicYear).filter(AcademicYear.id == student.academic_year_id).first()

    return StudentOut(
        id=student.id,
        school_id=student.school_id,
        student_id=student.student_id,
        admission_number=student.admission_number,
        first_name=student.first_name,
        last_name=student.last_name,
        full_name=student.full_name,
        date_of_birth=student.date_of_birth,
        gender=student.gender,
        blood_group=student.blood_group,
        nationality=student.nationality,
        category=student.category,
        primary_phone=student.primary_phone,
        email=student.email,
        address=student.address,
        city=student.city,
        state=student.state,
        postal_code=student.postal_code,
        avatar_url=student.avatar_url,
        academic_year_id=student.academic_year_id,
        class_id=student.class_id,
        section_id=student.section_id,
        roll_number=student.roll_number,
        admission_date=student.admission_date,
        previous_school=student.previous_school,
        status=student.status,
        class_name=c.name if c else None,
        section_name=sec.name if sec else None,
        academic_year_name=ay.name if ay else None,
        guardians=created_guardians
    )


@router.get("/{student_id}", response_model=StudentOut)
def get_student_details(
    student_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    student = (
        db.query(Student)
        .options(
            joinedload(Student.class_obj),
            joinedload(Student.section_obj),
            joinedload(Student.academic_year),
            joinedload(Student.guardian_links).joinedload(StudentGuardian.guardian)
        )
        .filter(Student.id == student_id, Student.is_deleted == False)
        .first()
    )
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    guardians = [
        GuardianOut(
            id=gl.guardian.id,
            first_name=gl.guardian.first_name,
            last_name=gl.guardian.last_name,
            full_name=gl.guardian.full_name,
            relationship_type=gl.relationship_name,
            phone=gl.guardian.phone,
            email=gl.guardian.email,
            occupation=gl.guardian.occupation,
            annual_income=gl.guardian.annual_income,
            address=gl.guardian.address,
            is_emergency_contact=gl.guardian.is_emergency_contact,
            is_authorized_pickup=gl.guardian.is_authorized_pickup
        )
        for gl in student.guardian_links if gl.guardian
    ]

    return StudentOut(
        id=student.id,
        school_id=student.school_id,
        student_id=student.student_id,
        admission_number=student.admission_number,
        first_name=student.first_name,
        last_name=student.last_name,
        full_name=student.full_name,
        date_of_birth=student.date_of_birth,
        gender=student.gender,
        blood_group=student.blood_group,
        nationality=student.nationality,
        category=student.category,
        primary_phone=student.primary_phone,
        email=student.email,
        address=student.address,
        city=student.city,
        state=student.state,
        postal_code=student.postal_code,
        avatar_url=student.avatar_url,
        academic_year_id=student.academic_year_id,
        class_id=student.class_id,
        section_id=student.section_id,
        roll_number=student.roll_number,
        admission_date=student.admission_date,
        previous_school=student.previous_school,
        status=student.status,
        class_name=student.class_obj.name if student.class_obj else None,
        section_name=student.section_obj.name if student.section_obj else None,
        academic_year_name=student.academic_year.name if student.academic_year else None,
        guardians=guardians
    )


@router.put("/{student_id}", response_model=StudentOut)
def update_student(
    student_id: int,
    data: StudentUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(Student.id == student_id, Student.is_deleted == False).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    update_dict = data.model_dump(exclude_unset=True)
    old_status = student.status
    for field, val in update_dict.items():
        setattr(student, field, val)

    db.commit()
    db.refresh(student)

    if "status" in update_dict and old_status != student.status:
        log_activity(
            db=db,
            user=current_user,
            action="STUDENT_STATUS_CHANGED",
            entity_type="Student",
            entity_id=str(student.id),
            details={"old_status": old_status, "new_status": student.status}
        )

    return get_student_details(student.id, current_user, db)
