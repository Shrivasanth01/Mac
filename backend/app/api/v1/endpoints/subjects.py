from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.subject import Subject, ClassSubject, TeacherSubjectAllocation
from app.models.timetable import TimetableEntry
from app.models.academic import Class
from app.models.teacher import Teacher
from app.schemas.subject import (
    SubjectOut,
    SubjectCreate,
    SubjectUpdate,
    SubjectStatusUpdate,
    ClassSubjectOut,
    ClassSubjectAssignRequest
)
from app.services.audit_service import log_activity

router = APIRouter()

def _to_subject_out(s: Subject) -> SubjectOut:
    return SubjectOut(
        id=s.id,
        school_id=s.school_id,
        name=s.name,
        code=s.code,
        type=s.type,
        category=s.category,
        department=s.department,
        credit_hours=s.credit_hours,
        description=s.description,
        status=s.status or "Active",
        subject_name=s.name,
        subject_code=s.code,
        subject_type=s.type,
        created_at=s.created_at,
        updated_at=s.updated_at
    )

@router.get("", response_model=List[SubjectOut])
def list_subjects(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    department: Optional[str] = None,
    category: Optional[str] = None,
    subject_type: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = db.query(Subject).filter(Subject.school_id == school_id, Subject.is_deleted == False)

    if department and department != "all":
        query = query.filter(Subject.department == department)
    if category and category != "all":
        query = query.filter(Subject.category == category)
    if subject_type and subject_type != "all":
        query = query.filter(Subject.type.ilike(f"%{subject_type}%"))
    if status and status != "all":
        query = query.filter(Subject.status == status)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter((Subject.name.ilike(s)) | (Subject.code.ilike(s)))

    subjects = query.order_by(Subject.name.asc()).offset(skip).limit(limit).all()
    return [_to_subject_out(s) for s in subjects]


@router.post("", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
def create_subject(
    data: SubjectCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    sub_code = (data.subject_code or data.code or "").strip().upper()
    sub_name = (data.subject_name or data.name or "").strip()
    sub_type = data.subject_type or data.type or "Theory"

    if not sub_code or not sub_name:
        raise HTTPException(status_code=400, detail="Subject name and subject code are required")

    existing = db.query(Subject).filter(
        Subject.school_id == school_id,
        Subject.code == sub_code,
        Subject.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Subject with code '{sub_code}' already exists in this school")

    subject = Subject(
        school_id=school_id,
        name=sub_name,
        code=sub_code,
        type=sub_type,
        category=data.category or "Core",
        department=data.department or "Academics",
        credit_hours=data.credit_hours or 5,
        description=data.description,
        status=data.status or "Active"
    )
    db.add(subject)
    db.commit()
    db.refresh(subject)

    log_activity(
        db=db,
        user=current_user,
        action="SUBJECT_CREATED",
        entity_type="Subject",
        entity_id=str(subject.id),
        details={"name": subject.name, "code": subject.code, "status": subject.status}
    )

    return _to_subject_out(subject)


@router.get("/{subject_id}", response_model=SubjectOut)
def get_subject_details(
    subject_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.school_id == school_id,
        Subject.is_deleted == False
    ).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    return _to_subject_out(subject)


@router.put("/{subject_id}", response_model=SubjectOut)
def update_subject(
    subject_id: int,
    data: SubjectUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.school_id == school_id,
        Subject.is_deleted == False
    ).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    new_code = (data.subject_code or data.code or "").strip().upper()
    if new_code and new_code != subject.code:
        conflict = db.query(Subject).filter(
            Subject.school_id == school_id,
            Subject.code == new_code,
            Subject.id != subject_id,
            Subject.is_deleted == False
        ).first()
        if conflict:
            raise HTTPException(status_code=400, detail=f"Subject code '{new_code}' is already used by another subject")
        subject.code = new_code

    new_name = (data.subject_name or data.name or "").strip()
    if new_name:
        subject.name = new_name
    if data.subject_type or data.type:
        subject.type = data.subject_type or data.type
    if data.category:
        subject.category = data.category
    if data.department:
        subject.department = data.department
    if data.credit_hours is not None:
        subject.credit_hours = data.credit_hours
    if data.description is not None:
        subject.description = data.description
    if data.status:
        subject.status = data.status

    db.commit()
    db.refresh(subject)

    log_activity(
        db=db,
        user=current_user,
        action="SUBJECT_UPDATED",
        entity_type="Subject",
        entity_id=str(subject.id),
        details={"name": subject.name, "code": subject.code}
    )

    return _to_subject_out(subject)


@router.patch("/{subject_id}/status", response_model=SubjectOut)
def toggle_subject_status(
    subject_id: int,
    data: SubjectStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.school_id == school_id,
        Subject.is_deleted == False
    ).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    subject.status = data.status
    db.commit()
    db.refresh(subject)

    log_activity(
        db=db,
        user=current_user,
        action="SUBJECT_STATUS_UPDATED",
        entity_type="Subject",
        entity_id=str(subject.id),
        details={"status": subject.status}
    )

    return _to_subject_out(subject)


@router.delete("/{subject_id}")
def delete_subject(
    subject_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    subject = db.query(Subject).filter(
        Subject.id == subject_id,
        Subject.school_id == school_id,
        Subject.is_deleted == False
    ).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    # Prevent deletion when subjects are referenced by existing academic records
    active_allocations = db.query(ClassSubject).filter(ClassSubject.subject_id == subject_id).count()
    if active_allocations > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete subject '{subject.name}': It is currently assigned to {active_allocations} class curriculum allocation(s). Please unassign it first."
        )

    active_timetable = db.query(TimetableEntry).filter(TimetableEntry.subject_id == subject_id).count()
    if active_timetable > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete subject '{subject.name}': It is scheduled in {active_timetable} timetable period(s)."
        )

    teacher_allocs = db.query(TeacherSubjectAllocation).filter(TeacherSubjectAllocation.subject_id == subject_id).count()
    if teacher_allocs > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete subject '{subject.name}': It is allocated to {teacher_allocs} teacher(s)."
        )

    # Safe soft delete
    subject.is_deleted = True
    subject.status = "Inactive"
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="SUBJECT_DELETED",
        entity_type="Subject",
        entity_id=str(subject.id),
        details={"name": subject.name, "code": subject.code}
    )

    return {"message": f"Subject '{subject.name}' successfully deleted", "subject_id": subject_id}


# Class Subject Assignments (Phase 2 & Phase 3 Compatibility)
@router.get("/assignments", response_model=List[ClassSubjectOut])
def list_class_subject_assignments(
    class_id: Optional[int] = None,
    academic_year_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    query = (
        db.query(ClassSubject)
        .options(
            joinedload(ClassSubject.class_obj),
            joinedload(ClassSubject.subject),
            joinedload(ClassSubject.teacher)
        )
        .filter(ClassSubject.is_deleted == False)
    )

    if class_id:
        query = query.filter(ClassSubject.class_id == class_id)
    if academic_year_id:
        query = query.filter(ClassSubject.academic_year_id == academic_year_id)

    assignments = query.all()

    return [
        ClassSubjectOut(
            id=a.id,
            class_id=a.class_id,
            class_name=a.class_obj.name if a.class_obj else "Class",
            subject_id=a.subject_id,
            subject_name=a.subject.name if a.subject else "Subject",
            subject_code=a.subject.code if a.subject else "",
            academic_year_id=a.academic_year_id,
            teacher_id=a.teacher_id,
            teacher_name=a.teacher.full_name if a.teacher else None,
            is_compulsory=a.is_compulsory,
            status=a.status or "Active"
        )
        for a in assignments
    ]


@router.post("/assignments", response_model=ClassSubjectOut, status_code=status.HTTP_201_CREATED)
@router.post("/assign", response_model=ClassSubjectOut, status_code=status.HTTP_201_CREATED)
def assign_subject_to_class(
    data: ClassSubjectAssignRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    existing = db.query(ClassSubject).filter(
        ClassSubject.class_id == data.class_id,
        ClassSubject.subject_id == data.subject_id
    ).first()

    if existing:
        existing.teacher_id = data.teacher_id
        existing.is_compulsory = data.is_compulsory
        if data.academic_year_id:
            existing.academic_year_id = data.academic_year_id
        existing.status = data.status
        db.commit()
        db.refresh(existing)
        cs = existing
    else:
        cs = ClassSubject(
            class_id=data.class_id,
            subject_id=data.subject_id,
            academic_year_id=data.academic_year_id,
            teacher_id=data.teacher_id,
            is_compulsory=data.is_compulsory,
            status=data.status
        )
        db.add(cs)
        db.commit()
        db.refresh(cs)

    c = db.query(Class).filter(Class.id == cs.class_id).first()
    sub = db.query(Subject).filter(Subject.id == cs.subject_id).first()
    tch = db.query(Teacher).filter(Teacher.id == cs.teacher_id).first() if cs.teacher_id else None

    return ClassSubjectOut(
        id=cs.id,
        class_id=cs.class_id,
        class_name=c.name if c else "Class",
        subject_id=cs.subject_id,
        subject_name=sub.name if sub else "Subject",
        subject_code=sub.code if sub else "",
        academic_year_id=cs.academic_year_id,
        teacher_id=cs.teacher_id,
        teacher_name=tch.full_name if tch else None,
        is_compulsory=cs.is_compulsory,
        status=cs.status or "Active"
    )
