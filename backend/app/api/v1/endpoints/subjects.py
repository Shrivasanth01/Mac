from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.subject import Subject, ClassSubject
from app.models.academic import Class
from app.models.teacher import Teacher
from app.schemas.subject import SubjectOut, SubjectCreate, SubjectUpdate, ClassSubjectOut, ClassSubjectAssignRequest
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("", response_model=List[SubjectOut])
def list_subjects(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    department: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = db.query(Subject).filter(Subject.school_id == school_id, Subject.is_deleted == False)

    if department:
        query = query.filter(Subject.department == department)
    if category:
        query = query.filter(Subject.category == category)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter((Subject.name.ilike(s)) | (Subject.code.ilike(s)))

    return query.order_by(Subject.name.asc()).offset(skip).limit(limit).all()


@router.post("", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
def create_subject(
    data: SubjectCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    existing = db.query(Subject).filter(
        Subject.school_id == school_id,
        Subject.code == data.code,
        Subject.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Subject with this code already exists")

    subject = Subject(
        school_id=school_id,
        name=data.name,
        code=data.code,
        type=data.type,
        category=data.category,
        department=data.department,
        credit_hours=data.credit_hours,
        description=data.description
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
        details={"name": subject.name, "code": subject.code}
    )

    return subject


@router.get("/assignments", response_model=List[ClassSubjectOut])
def list_class_subject_assignments(
    class_id: Optional[int] = None,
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

    assignments = query.all()

    return [
        ClassSubjectOut(
            id=a.id,
            class_id=a.class_id,
            class_name=a.class_obj.name if a.class_obj else "Class",
            subject_id=a.subject_id,
            subject_name=a.subject.name if a.subject else "Subject",
            subject_code=a.subject.code if a.subject else "",
            teacher_id=a.teacher_id,
            teacher_name=a.teacher.full_name if a.teacher else None,
            is_compulsory=a.is_compulsory
        )
        for a in assignments
    ]


@router.post("/assignments", response_model=ClassSubjectOut, status_code=status.HTTP_201_CREATED)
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
        db.commit()
        db.refresh(existing)
        cs = existing
    else:
        cs = ClassSubject(
            class_id=data.class_id,
            subject_id=data.subject_id,
            teacher_id=data.teacher_id,
            is_compulsory=data.is_compulsory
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
        teacher_id=cs.teacher_id,
        teacher_name=tch.full_name if tch else None,
        is_compulsory=cs.is_compulsory
    )
