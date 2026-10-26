from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School
from app.models.academic import Class, Section
from app.models.teacher import Teacher
from app.models.student import Student
from app.schemas.academic import (
    SectionOut,
    SectionCreate,
    SectionUpdate,
    SectionStatusUpdate,
    SectionClassTeacherUpdate
)
from app.services.audit_service import log_activity

router = APIRouter()

def get_user_school_id(user: User, db: Session) -> int:
    if user.school_id:
        return user.school_id
    school = db.query(School).filter(School.is_deleted == False).first()
    return school.id if school else 1


def format_section_out(s: Section, db: Session) -> SectionOut:
    student_count = db.query(Student).filter(
        Student.section_id == s.id,
        Student.is_deleted == False
    ).count()
    return SectionOut(
        id=s.id,
        class_id=s.class_id,
        school_id=s.school_id or (s.class_obj.school_id if s.class_obj else 1),
        name=s.name,
        room_number=s.room_number,
        capacity=s.capacity,
        class_teacher_id=s.class_teacher_id,
        class_teacher_name=s.class_teacher.full_name if s.class_teacher else None,
        status=s.status or "Active",
        student_count=student_count
    )


@router.get("", response_model=List[SectionOut])
def list_sections(
    class_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    query = (
        db.query(Section)
        .join(Class, Section.class_id == Class.id)
        .options(joinedload(Section.class_teacher), joinedload(Section.class_obj))
        .filter(Class.school_id == school_id, Section.is_deleted == False)
    )
    if class_id:
        query = query.filter(Section.class_id == class_id)
    if status:
        query = query.filter(Section.status == status)

    sections = query.order_by(Class.order_index.asc(), Section.name.asc()).all()
    return [format_section_out(s, db) for s in sections]


@router.get("/{id}", response_model=SectionOut)
def get_section(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    sec = (
        db.query(Section)
        .join(Class, Section.class_id == Class.id)
        .options(joinedload(Section.class_teacher), joinedload(Section.class_obj))
        .filter(Section.id == id, Class.school_id == school_id, Section.is_deleted == False)
        .first()
    )
    if not sec:
        raise HTTPException(status_code=404, detail="Section not found")
    return format_section_out(sec, db)


@router.post("", response_model=SectionOut, status_code=status.HTTP_201_CREATED)
def create_section(
    data: SectionCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)

    # Validate parent class
    c = db.query(Class).filter(
        Class.id == data.class_id,
        Class.school_id == school_id,
        Class.is_deleted == False
    ).first()
    if not c:
        raise HTTPException(status_code=404, detail="Parent class not found in current school")

    # Section names must be unique within their class
    existing = db.query(Section).filter(
        Section.class_id == data.class_id,
        Section.name == data.name,
        Section.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Section '{data.name}' already exists in this class")

    # Capacity must be positive
    if data.capacity <= 0:
        raise HTTPException(status_code=400, detail="Capacity must be a positive integer")

    # Validate class teacher if assigned
    if data.class_teacher_id:
        teacher = db.query(Teacher).filter(
            Teacher.id == data.class_teacher_id,
            Teacher.school_id == school_id,
            Teacher.is_deleted == False
        ).first()
        if not teacher:
            raise HTTPException(status_code=400, detail="Assigned teacher not found or belongs to another school")
        if teacher.employment_status.lower() != "active":
            raise HTTPException(status_code=400, detail="Cannot assign inactive teacher as class teacher")

    new_section = Section(
        school_id=school_id,
        class_id=data.class_id,
        name=data.name,
        room_number=data.room_number,
        capacity=data.capacity,
        class_teacher_id=data.class_teacher_id,
        status=data.status or "Active"
    )
    db.add(new_section)
    db.commit()
    db.refresh(new_section)

    log_activity(
        db=db,
        user=current_user,
        action="SECTION_CREATED",
        entity_type="Section",
        entity_id=str(new_section.id),
        details={"class_id": new_section.class_id, "name": new_section.name, "capacity": new_section.capacity}
    )

    return format_section_out(new_section, db)


@router.put("/{id}", response_model=SectionOut)
def update_section(
    id: int,
    data: SectionUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    sec = (
        db.query(Section)
        .join(Class, Section.class_id == Class.id)
        .filter(Section.id == id, Class.school_id == school_id, Section.is_deleted == False)
        .first()
    )
    if not sec:
        raise HTTPException(status_code=404, detail="Section not found")

    update_dict = data.model_dump(exclude_unset=True)

    if "name" in update_dict and update_dict["name"] != sec.name:
        existing = db.query(Section).filter(
            Section.class_id == sec.class_id,
            Section.name == update_dict["name"],
            Section.id != id,
            Section.is_deleted == False
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Section '{update_dict['name']}' already exists in this class")

    if "capacity" in update_dict and update_dict["capacity"] is not None:
        if update_dict["capacity"] <= 0:
            raise HTTPException(status_code=400, detail="Capacity must be a positive integer")

    if "class_teacher_id" in update_dict and update_dict["class_teacher_id"] is not None:
        teacher = db.query(Teacher).filter(
            Teacher.id == update_dict["class_teacher_id"],
            Teacher.school_id == school_id,
            Teacher.is_deleted == False
        ).first()
        if not teacher:
            raise HTTPException(status_code=400, detail="Teacher not found in this school")
        if teacher.employment_status.lower() != "active":
            raise HTTPException(status_code=400, detail="Cannot assign inactive teacher as class teacher")

    for field, val in update_dict.items():
        setattr(sec, field, val)

    db.commit()
    db.refresh(sec)

    log_activity(
        db=db,
        user=current_user,
        action="SECTION_UPDATED",
        entity_type="Section",
        entity_id=str(sec.id),
        details=update_dict
    )

    return format_section_out(sec, db)


@router.patch("/{id}/status", response_model=SectionOut)
def update_section_status(
    id: int,
    data: SectionStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    sec = (
        db.query(Section)
        .join(Class, Section.class_id == Class.id)
        .filter(Section.id == id, Class.school_id == school_id, Section.is_deleted == False)
        .first()
    )
    if not sec:
        raise HTTPException(status_code=404, detail="Section not found")

    sec.status = data.status
    db.commit()
    db.refresh(sec)

    log_activity(
        db=db,
        user=current_user,
        action="SECTION_STATUS_UPDATED",
        entity_type="Section",
        entity_id=str(sec.id),
        details={"status": sec.status}
    )
    return format_section_out(sec, db)


@router.patch("/{id}/class-teacher", response_model=SectionOut)
def assign_class_teacher(
    id: int,
    data: SectionClassTeacherUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    sec = (
        db.query(Section)
        .join(Class, Section.class_id == Class.id)
        .filter(Section.id == id, Class.school_id == school_id, Section.is_deleted == False)
        .first()
    )
    if not sec:
        raise HTTPException(status_code=404, detail="Section not found")

    if data.class_teacher_id:
        teacher = db.query(Teacher).filter(
            Teacher.id == data.class_teacher_id,
            Teacher.school_id == school_id,
            Teacher.is_deleted == False
        ).first()
        if not teacher:
            raise HTTPException(status_code=400, detail="Assigned teacher not found or belongs to another school")
        if teacher.employment_status.lower() != "active":
            raise HTTPException(status_code=400, detail="Cannot assign inactive teacher as class teacher")
        sec.class_teacher_id = data.class_teacher_id
    else:
        sec.class_teacher_id = None

    db.commit()
    db.refresh(sec)

    log_activity(
        db=db,
        user=current_user,
        action="SECTION_CLASS_TEACHER_ASSIGNED",
        entity_type="Section",
        entity_id=str(sec.id),
        details={"class_teacher_id": sec.class_teacher_id}
    )
    return format_section_out(sec, db)


@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_section(
    id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    sec = (
        db.query(Section)
        .join(Class, Section.class_id == Class.id)
        .filter(Section.id == id, Class.school_id == school_id, Section.is_deleted == False)
        .first()
    )
    if not sec:
        raise HTTPException(status_code=404, detail="Section not found")

    active_students = db.query(Student).filter(Student.section_id == id, Student.is_deleted == False).count()
    if active_students > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete section containing {active_students} students. Transfer them first."
        )

    sec.is_deleted = True
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="SECTION_DELETED",
        entity_type="Section",
        entity_id=str(sec.id),
        details={"name": sec.name}
    )
    return {"message": "Section successfully deleted", "id": id}
