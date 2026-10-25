from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.academic import Class, Section
from app.models.student import Student
from app.schemas.academic import ClassOut, ClassCreate, SectionOut, SectionCreate, SectionUpdate
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("/classes", response_model=List[ClassOut])
def list_classes(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    classes = (
        db.query(Class)
        .options(
            joinedload(Class.sections).joinedload(Section.class_teacher),
            joinedload(Class.students)
        )
        .filter(Class.school_id == school_id, Class.is_deleted == False)
        .order_by(Class.order_index.asc())
        .all()
    )

    result = []
    for c in classes:
        sec_outs = []
        for s in c.sections:
            if s.is_deleted:
                continue
            student_count = db.query(Student).filter(Student.section_id == s.id, Student.is_deleted == False).count()
            sec_outs.append(
                SectionOut(
                    id=s.id,
                    class_id=s.class_id,
                    name=s.name,
                    room_number=s.room_number,
                    capacity=s.capacity,
                    class_teacher_id=s.class_teacher_id,
                    class_teacher_name=s.class_teacher.full_name if s.class_teacher else None,
                    student_count=student_count
                )
            )

        total_students = sum(s.student_count for s in sec_outs)
        result.append(
            ClassOut(
                id=c.id,
                school_id=c.school_id,
                name=c.name,
                code=c.code,
                stage=c.stage,
                order_index=c.order_index,
                description=c.description,
                sections=sec_outs,
                total_students=total_students
            )
        )
    return result


@router.post("/classes", response_model=ClassOut, status_code=status.HTTP_201_CREATED)
def create_class(
    data: ClassCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    new_class = Class(
        school_id=school_id,
        name=data.name,
        code=data.code,
        stage=data.stage,
        order_index=data.order_index,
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

    return ClassOut(
        id=new_class.id,
        school_id=new_class.school_id,
        name=new_class.name,
        code=new_class.code,
        stage=new_class.stage,
        order_index=new_class.order_index,
        description=new_class.description,
        sections=[],
        total_students=0
    )


@router.post("/sections", response_model=SectionOut, status_code=status.HTTP_201_CREATED)
def create_section(
    data: SectionCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    c = db.query(Class).filter(Class.id == data.class_id, Class.is_deleted == False).first()
    if not c:
        raise HTTPException(status_code=404, detail="Parent class not found")

    new_section = Section(
        class_id=data.class_id,
        name=data.name,
        room_number=data.room_number,
        capacity=data.capacity,
        class_teacher_id=data.class_teacher_id
    )
    db.add(new_section)
    db.commit()
    db.refresh(new_section)

    return SectionOut(
        id=new_section.id,
        class_id=new_section.class_id,
        name=new_section.name,
        room_number=new_section.room_number,
        capacity=new_section.capacity,
        class_teacher_id=new_section.class_teacher_id,
        class_teacher_name=new_section.class_teacher.full_name if new_section.class_teacher else None,
        student_count=0
    )


@router.put("/sections/{section_id}", response_model=SectionOut)
def update_section(
    section_id: int,
    data: SectionUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    sec = db.query(Section).filter(Section.id == section_id, Section.is_deleted == False).first()
    if not sec:
        raise HTTPException(status_code=404, detail="Section not found")

    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        setattr(sec, field, val)

    db.commit()
    db.refresh(sec)

    return SectionOut(
        id=sec.id,
        class_id=sec.class_id,
        name=sec.name,
        room_number=sec.room_number,
        capacity=sec.capacity,
        class_teacher_id=sec.class_teacher_id,
        class_teacher_name=sec.class_teacher.full_name if sec.class_teacher else None,
        student_count=db.query(Student).filter(Student.section_id == sec.id, Student.is_deleted == False).count()
    )
