from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School
from app.models.academic import Class, Section
from app.models.student import Student
from app.schemas.academic import (
    ClassOut,
    ClassCreate,
    ClassUpdate,
    ClassStatusUpdate,
    SectionOut
)
from app.services.audit_service import log_activity

router = APIRouter()

def get_user_school_id(user: User, db: Session) -> int:
    if user.school_id:
        return user.school_id
    school = db.query(School).filter(School.is_deleted == False).first()
    return school.id if school else 1


def format_class_out(c: Class, db: Session) -> ClassOut:
    sec_outs = []
    for s in c.sections:
        if s.is_deleted:
            continue
        student_count = db.query(Student).filter(
            Student.section_id == s.id,
            Student.is_deleted == False
        ).count()
        sec_outs.append(
            SectionOut(
                id=s.id,
                class_id=s.class_id,
                school_id=s.school_id or c.school_id,
                name=s.name,
                room_number=s.room_number,
                capacity=s.capacity,
                class_teacher_id=s.class_teacher_id,
                class_teacher_name=s.class_teacher.full_name if s.class_teacher else None,
                status=s.status or "Active",
                student_count=student_count
            )
        )

    total_students = sum(s.student_count for s in sec_outs)
    return ClassOut(
        id=c.id,
        school_id=c.school_id,
        name=c.name,
        code=c.code,
        stage=c.stage,
        order_index=c.order_index,
        display_order=c.display_order or c.order_index,
        status=c.status or "Active",
        description=c.description,
        sections=sec_outs,
        total_students=total_students
    )


@router.get("", response_model=List[ClassOut])
def list_classes(
    status: Optional[str] = None,
    stage: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    query = (
        db.query(Class)
        .options(
            joinedload(Class.sections).joinedload(Section.class_teacher),
            joinedload(Class.students)
        )
        .filter(Class.school_id == school_id, Class.is_deleted == False)
    )
    if status:
        query = query.filter(Class.status == status)
    if stage:
        query = query.filter(Class.stage == stage)

    classes = query.order_by(Class.order_index.asc(), Class.id.asc()).all()
    return [format_class_out(c, db) for c in classes]


@router.get("/{id}", response_model=ClassOut)
def get_class(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    c = (
        db.query(Class)
        .options(
            joinedload(Class.sections).joinedload(Section.class_teacher),
            joinedload(Class.students)
        )
        .filter(Class.id == id, Class.school_id == school_id, Class.is_deleted == False)
        .first()
    )
    if not c:
        raise HTTPException(status_code=404, detail="Class not found")
    return format_class_out(c, db)


@router.post("", response_model=ClassOut, status_code=status.HTTP_201_CREATED)
def create_class(
    data: ClassCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)

    # Validate uniqueness of class name within the school
    existing = db.query(Class).filter(
        Class.school_id == school_id,
        Class.name == data.name,
        Class.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Class with name '{data.name}' already exists in this school")

    # Also validate code uniqueness if given
    existing_code = db.query(Class).filter(
        Class.school_id == school_id,
        Class.code == data.code,
        Class.is_deleted == False
    ).first()
    if existing_code:
        raise HTTPException(status_code=400, detail=f"Class with code '{data.code}' already exists")

    new_class = Class(
        school_id=school_id,
        name=data.name,
        code=data.code,
        stage=data.stage,
        order_index=data.order_index,
        display_order=data.display_order or data.order_index,
        status=data.status or "Active",
        description=data.description
    )
    db.add(new_class)
    db.commit()
    db.refresh(new_class)

    log_activity(
        db=db,
        user=current_user,
        action="CLASS_CREATED",
        entity_type="Class",
        entity_id=str(new_class.id),
        details={"name": new_class.name, "code": new_class.code}
    )

    return format_class_out(new_class, db)


@router.put("/{id}", response_model=ClassOut)
def update_class(
    id: int,
    data: ClassUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    c = db.query(Class).filter(Class.id == id, Class.school_id == school_id, Class.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Class not found")

    update_dict = data.model_dump(exclude_unset=True)

    # If updating name, check uniqueness
    if "name" in update_dict and update_dict["name"] != c.name:
        existing = db.query(Class).filter(
            Class.school_id == school_id,
            Class.name == update_dict["name"],
            Class.id != id,
            Class.is_deleted == False
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Class with name '{update_dict['name']}' already exists")

    for field, val in update_dict.items():
        setattr(c, field, val)

    db.commit()
    db.refresh(c)

    log_activity(
        db=db,
        user=current_user,
        action="CLASS_UPDATED",
        entity_type="Class",
        entity_id=str(c.id),
        details=update_dict
    )
    return format_class_out(c, db)


@router.patch("/{id}/status", response_model=ClassOut)
def update_class_status(
    id: int,
    data: ClassStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    c = db.query(Class).filter(Class.id == id, Class.school_id == school_id, Class.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Class not found")

    c.status = data.status
    db.commit()
    db.refresh(c)

    log_activity(
        db=db,
        user=current_user,
        action="CLASS_STATUS_UPDATED",
        entity_type="Class",
        entity_id=str(c.id),
        details={"status": c.status}
    )
    return format_class_out(c, db)


@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_class(
    id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    c = db.query(Class).filter(Class.id == id, Class.school_id == school_id, Class.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Class not found")

    active_students = db.query(Student).filter(Student.class_id == id, Student.is_deleted == False).count()
    if active_students > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete class with {active_students} enrolled students. Transfer students first."
        )

    c.is_deleted = True
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="CLASS_DELETED",
        entity_type="Class",
        entity_id=str(c.id),
        details={"name": c.name}
    )
    return {"message": "Class successfully deleted", "id": id}
