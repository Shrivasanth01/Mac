from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.subject import Subject, TeacherSubjectAllocation, ClassSubject
from app.models.teacher import Teacher
from app.models.academic import Class, Section
from app.models.school import AcademicYear
from app.schemas.subject import (
    SubjectAllocationCreate,
    SubjectAllocationUpdate,
    SubjectAllocationOut
)
from app.services.audit_service import log_activity

router = APIRouter()

def _to_allocation_out(a: TeacherSubjectAllocation) -> SubjectAllocationOut:
    return SubjectAllocationOut(
        id=a.id,
        school_id=a.school_id,
        academic_year_id=a.academic_year_id,
        academic_year_name=a.academic_year.name if a.academic_year else "Academic Year",
        teacher_id=a.teacher_id,
        teacher_name=a.teacher.full_name if a.teacher else "Teacher",
        teacher_code=a.teacher.teacher_id if a.teacher else None,
        subject_id=a.subject_id,
        subject_name=a.subject.name if a.subject else "Subject",
        subject_code=a.subject.code if a.subject else "",
        class_id=a.class_id,
        class_name=a.class_obj.name if a.class_obj else "Class",
        section_id=a.section_id,
        section_name=a.section_obj.name if a.section_obj else "All Sections",
        status=a.status or "Active",
        created_at=a.created_at
    )

@router.get("", response_model=List[SubjectAllocationOut])
def list_subject_allocations(
    academic_year_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(TeacherSubjectAllocation)
        .options(
            joinedload(TeacherSubjectAllocation.teacher),
            joinedload(TeacherSubjectAllocation.subject),
            joinedload(TeacherSubjectAllocation.class_obj),
            joinedload(TeacherSubjectAllocation.section_obj),
            joinedload(TeacherSubjectAllocation.academic_year)
        )
        .filter(TeacherSubjectAllocation.school_id == school_id)
    )

    if academic_year_id:
        query = query.filter(TeacherSubjectAllocation.academic_year_id == academic_year_id)
    if teacher_id:
        query = query.filter(TeacherSubjectAllocation.teacher_id == teacher_id)
    if subject_id:
        query = query.filter(TeacherSubjectAllocation.subject_id == subject_id)
    if class_id:
        query = query.filter(TeacherSubjectAllocation.class_id == class_id)
    if section_id:
        query = query.filter(TeacherSubjectAllocation.section_id == section_id)
    if status and status != "all":
        query = query.filter(TeacherSubjectAllocation.status == status)

    allocations = query.all()
    return [_to_allocation_out(a) for a in allocations]


@router.post("", response_model=SubjectAllocationOut, status_code=status.HTTP_201_CREATED)
def create_subject_allocation(
    data: SubjectAllocationCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    # 1. Validate Teacher belongs to school and is active
    teacher = db.query(Teacher).filter(
        Teacher.id == data.teacher_id,
        Teacher.school_id == school_id,
        Teacher.is_deleted == False
    ).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found in this school")
    if teacher.status != "Active":
        raise HTTPException(status_code=400, detail=f"Cannot allocate subject to inactive teacher ({teacher.full_name})")

    # 2. Validate Subject belongs to school
    subject = db.query(Subject).filter(
        Subject.id == data.subject_id,
        Subject.school_id == school_id,
        Subject.is_deleted == False
    ).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found in this school")
    if subject.status != "Active":
        raise HTTPException(status_code=400, detail=f"Cannot allocate deactivated subject ({subject.name})")

    # 3. Validate Class and Section
    cls_obj = db.query(Class).filter(Class.id == data.class_id, Class.school_id == school_id).first()
    if not cls_obj:
        raise HTTPException(status_code=404, detail="Class not found in this school")

    if data.section_id:
        sec_obj = db.query(Section).filter(Section.id == data.section_id, Section.class_id == data.class_id).first()
        if not sec_obj:
            raise HTTPException(status_code=404, detail="Section not found in the selected class")

    # 4. Check for duplicate allocation in the academic year
    existing = db.query(TeacherSubjectAllocation).filter(
        TeacherSubjectAllocation.school_id == school_id,
        TeacherSubjectAllocation.academic_year_id == data.academic_year_id,
        TeacherSubjectAllocation.teacher_id == data.teacher_id,
        TeacherSubjectAllocation.subject_id == data.subject_id,
        TeacherSubjectAllocation.class_id == data.class_id,
        TeacherSubjectAllocation.section_id == data.section_id
    ).first()

    if existing:
        existing.status = data.status
        db.commit()
        db.refresh(existing)
        alloc = existing
    else:
        alloc = TeacherSubjectAllocation(
            school_id=school_id,
            academic_year_id=data.academic_year_id,
            teacher_id=data.teacher_id,
            subject_id=data.subject_id,
            class_id=data.class_id,
            section_id=data.section_id,
            status=data.status
        )
        db.add(alloc)
        db.commit()
        db.refresh(alloc)

    # Sync with ClassSubject table as well
    cs = db.query(ClassSubject).filter(
        ClassSubject.class_id == data.class_id,
        ClassSubject.subject_id == data.subject_id
    ).first()
    if cs:
        cs.teacher_id = data.teacher_id
        cs.academic_year_id = data.academic_year_id
        db.commit()
    else:
        new_cs = ClassSubject(
            class_id=data.class_id,
            subject_id=data.subject_id,
            academic_year_id=data.academic_year_id,
            teacher_id=data.teacher_id,
            is_compulsory=True,
            status="Active"
        )
        db.add(new_cs)
        db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="TEACHER_SUBJECT_ALLOCATED",
        entity_type="TeacherSubjectAllocation",
        entity_id=str(alloc.id),
        details={"teacher": teacher.full_name, "subject": subject.name, "class": cls_obj.name}
    )

    return _to_allocation_out(alloc)


@router.put("/{allocation_id}", response_model=SubjectAllocationOut)
def update_subject_allocation(
    allocation_id: int,
    data: SubjectAllocationUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    alloc = db.query(TeacherSubjectAllocation).filter(
        TeacherSubjectAllocation.id == allocation_id,
        TeacherSubjectAllocation.school_id == school_id
    ).first()
    if not alloc:
        raise HTTPException(status_code=404, detail="Subject allocation not found")

    if data.teacher_id:
        teacher = db.query(Teacher).filter(
            Teacher.id == data.teacher_id,
            Teacher.school_id == school_id,
            Teacher.is_deleted == False
        ).first()
        if not teacher:
            raise HTTPException(status_code=404, detail="Teacher not found")
        if teacher.status != "Active":
            raise HTTPException(status_code=400, detail="Cannot assign inactive teacher")
        alloc.teacher_id = data.teacher_id

    if data.section_id is not None:
        alloc.section_id = data.section_id
    if data.status:
        alloc.status = data.status

    db.commit()
    db.refresh(alloc)
    return _to_allocation_out(alloc)


@router.delete("/{allocation_id}")
def delete_subject_allocation(
    allocation_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    alloc = db.query(TeacherSubjectAllocation).filter(
        TeacherSubjectAllocation.id == allocation_id,
        TeacherSubjectAllocation.school_id == school_id
    ).first()
    if not alloc:
        raise HTTPException(status_code=404, detail="Subject allocation not found")

    db.delete(alloc)
    db.commit()

    return {"message": "Subject allocation successfully deleted", "allocation_id": allocation_id}
