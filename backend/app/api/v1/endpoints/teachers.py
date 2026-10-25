from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
import random
from app.core.database import get_db
from app.core.security import get_password_hash
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.rbac import Role, UserRole
from app.models.teacher import Teacher
from app.models.academic import Section
from app.schemas.teacher import TeacherOut, TeacherCreate, TeacherUpdate
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("", response_model=List[TeacherOut])
def list_teachers(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    department: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(Teacher)
        .options(joinedload(Teacher.mentored_sections).joinedload(Section.class_obj))
        .filter(Teacher.school_id == school_id, Teacher.is_deleted == False)
    )

    if department:
        query = query.filter(Teacher.department == department)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter((Teacher.first_name.ilike(s)) | (Teacher.last_name.ilike(s)) | (Teacher.employee_id.ilike(s)) | (Teacher.designation.ilike(s)))

    teachers = query.order_by(Teacher.id.asc()).offset(skip).limit(limit).all()

    result = []
    for t in teachers:
        classes = [f"{sec.class_obj.name} - {sec.name}" for sec in t.mentored_sections if sec.class_obj]
        result.append(
            TeacherOut(
                id=t.id,
                school_id=t.school_id,
                employee_id=t.employee_id,
                first_name=t.first_name,
                last_name=t.last_name,
                full_name=t.full_name,
                email=t.email,
                phone=t.phone,
                designation=t.designation,
                department=t.department,
                qualification=t.qualification,
                experience_years=t.experience_years,
                joining_date=t.joining_date,
                employment_status=t.employment_status,
                avatar_url=t.avatar_url,
                address=t.address,
                specialization=t.specialization,
                mentored_classes=classes
            )
        )
    return result


@router.post("", response_model=TeacherOut, status_code=status.HTTP_201_CREATED)
def create_teacher(
    data: TeacherCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    # Check unique email
    existing = db.query(Teacher).filter(Teacher.email == data.email, Teacher.is_deleted == False).first()
    if existing:
        raise HTTPException(status_code=400, detail="Teacher with this email already exists")

    # Generate employee ID
    count = db.query(Teacher).filter(Teacher.school_id == school_id).count() + 1
    emp_id = f"EMP-TCH-{count:04d}"

    user_id = None
    if data.create_user_account:
        username = data.email.split("@")[0].lower()
        user_exists = db.query(User).filter((User.username == username) | (User.email == data.email)).first()
        if not user_exists:
            new_user = User(
                school_id=school_id,
                email=data.email,
                username=username,
                first_name=data.first_name,
                last_name=data.last_name,
                phone=data.phone,
                hashed_password=get_password_hash(data.password or "teacher123"),
                is_staff=True,
                is_active=True
            )
            db.add(new_user)
            db.flush()
            user_id = new_user.id

            teacher_role = db.query(Role).filter(Role.slug == "teacher").first()
            if teacher_role:
                db.add(UserRole(user_id=new_user.id, role_id=teacher_role.id))

    teacher = Teacher(
        school_id=school_id,
        user_id=user_id,
        employee_id=emp_id,
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        phone=data.phone,
        designation=data.designation,
        department=data.department,
        qualification=data.qualification,
        experience_years=data.experience_years,
        joining_date=data.joining_date,
        employment_status=data.employment_status,
        avatar_url=data.avatar_url,
        address=data.address,
        specialization=data.specialization
    )
    db.add(teacher)
    db.commit()
    db.refresh(teacher)

    log_activity(
        db=db,
        user=current_user,
        action="TEACHER_PROFILE_CREATED",
        entity_type="Teacher",
        entity_id=str(teacher.id),
        details={"name": teacher.full_name, "employee_id": teacher.employee_id}
    )

    return TeacherOut(
        id=teacher.id,
        school_id=teacher.school_id,
        employee_id=teacher.employee_id,
        first_name=teacher.first_name,
        last_name=teacher.last_name,
        full_name=teacher.full_name,
        email=teacher.email,
        phone=teacher.phone,
        designation=teacher.designation,
        department=teacher.department,
        qualification=teacher.qualification,
        experience_years=teacher.experience_years,
        joining_date=teacher.joining_date,
        employment_status=teacher.employment_status,
        avatar_url=teacher.avatar_url,
        address=teacher.address,
        specialization=teacher.specialization,
        mentored_classes=[]
    )
