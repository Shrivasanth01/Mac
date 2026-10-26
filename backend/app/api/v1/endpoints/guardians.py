from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School
from app.models.student import Guardian, Student, StudentGuardian
from app.schemas.student import (
    GuardianOut,
    GuardianCreate,
    GuardianUpdate,
    StudentOut
)
from app.services.audit_service import log_activity

router = APIRouter()

def get_user_school_id(user: User, db: Session) -> int:
    if user.school_id:
        return user.school_id
    school = db.query(School).filter(School.is_deleted == False).first()
    return school.id if school else 1


def format_guardian_out(g: Guardian, db: Session) -> GuardianOut:
    children_count = db.query(StudentGuardian).filter(
        StudentGuardian.guardian_id == g.id
    ).count()
    return GuardianOut(
        id=g.id,
        school_id=g.school_id,
        first_name=g.first_name,
        last_name=g.last_name,
        full_name=g.full_name,
        relationship_type=g.relationship_type,
        phone=g.phone,
        alternate_phone=g.alternate_phone,
        email=g.email,
        occupation=g.occupation,
        annual_income=g.annual_income,
        address=g.address,
        city=g.city,
        state=g.state,
        postal_code=g.postal_code,
        emergency_contact=g.emergency_contact,
        status=g.status or "Active",
        is_emergency_contact=g.is_emergency_contact,
        is_authorized_pickup=g.is_authorized_pickup,
        children_count=children_count
    )


@router.get("", response_model=List[GuardianOut])
def list_guardians(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    query = db.query(Guardian).filter(
        Guardian.school_id == school_id,
        Guardian.is_deleted == False
    )

    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (Guardian.first_name.ilike(s)) |
            (Guardian.last_name.ilike(s)) |
            (Guardian.phone.ilike(s)) |
            (Guardian.email.ilike(s))
        )

    guardians = query.order_by(Guardian.id.desc()).offset(skip).limit(limit).all()
    return [format_guardian_out(g, db) for g in guardians]


@router.get("/{id}", response_model=GuardianOut)
def get_guardian(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    g = db.query(Guardian).filter(
        Guardian.id == id,
        Guardian.school_id == school_id,
        Guardian.is_deleted == False
    ).first()
    if not g:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return format_guardian_out(g, db)


@router.post("", response_model=GuardianOut, status_code=status.HTTP_201_CREATED)
def create_guardian(
    data: GuardianCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)

    g = Guardian(
        school_id=school_id,
        first_name=data.first_name,
        last_name=data.last_name,
        relationship_type=data.relationship_type,
        phone=data.phone,
        alternate_phone=data.alternate_phone,
        email=data.email,
        occupation=data.occupation,
        annual_income=data.annual_income,
        address=data.address,
        city=data.city or "New Delhi",
        state=data.state or "Delhi",
        postal_code=data.postal_code or "110075",
        emergency_contact=data.emergency_contact,
        status=data.status or "Active",
        is_emergency_contact=data.is_emergency_contact,
        is_authorized_pickup=data.is_authorized_pickup
    )
    db.add(g)
    db.commit()
    db.refresh(g)

    log_activity(
        db=db,
        user=current_user,
        action="GUARDIAN_CREATED",
        entity_type="Guardian",
        entity_id=str(g.id),
        details={"name": g.full_name, "phone": g.phone}
    )

    return format_guardian_out(g, db)


@router.put("/{id}", response_model=GuardianOut)
def update_guardian(
    id: int,
    data: GuardianUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    g = db.query(Guardian).filter(
        Guardian.id == id,
        Guardian.school_id == school_id,
        Guardian.is_deleted == False
    ).first()
    if not g:
        raise HTTPException(status_code=404, detail="Guardian not found")

    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        setattr(g, field, val)

    db.commit()
    db.refresh(g)

    log_activity(
        db=db,
        user=current_user,
        action="GUARDIAN_UPDATED",
        entity_type="Guardian",
        entity_id=str(g.id),
        details=update_dict
    )

    return format_guardian_out(g, db)


@router.get("/{id}/children", response_model=List[StudentOut])
def get_guardian_children(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    g = db.query(Guardian).filter(
        Guardian.id == id,
        Guardian.school_id == school_id,
        Guardian.is_deleted == False
    ).first()
    if not g:
        raise HTTPException(status_code=404, detail="Guardian not found")

    links = (
        db.query(StudentGuardian)
        .options(
            joinedload(StudentGuardian.student).joinedload(Student.class_obj),
            joinedload(StudentGuardian.student).joinedload(Student.section_obj),
            joinedload(StudentGuardian.student).joinedload(Student.academic_year)
        )
        .filter(StudentGuardian.guardian_id == id)
        .all()
    )

    result = []
    for link in links:
        st = link.student
        if not st or st.is_deleted:
            continue
        result.append(
            StudentOut(
                id=st.id,
                school_id=st.school_id,
                student_id=st.student_id,
                admission_number=st.admission_number,
                first_name=st.first_name,
                middle_name=st.middle_name,
                last_name=st.last_name,
                full_name=st.full_name,
                date_of_birth=st.date_of_birth,
                gender=st.gender,
                blood_group=st.blood_group,
                nationality=st.nationality,
                religion=st.religion,
                mother_tongue=st.mother_tongue,
                category=st.category,
                primary_phone=st.primary_phone,
                emergency_contact=st.emergency_contact,
                email=st.email,
                address=st.address,
                city=st.city,
                state=st.state,
                postal_code=st.postal_code,
                avatar_url=st.avatar_url,
                medical_notes=st.medical_notes,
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
                guardians=[format_guardian_out(g, db)]
            )
        )
    return result
