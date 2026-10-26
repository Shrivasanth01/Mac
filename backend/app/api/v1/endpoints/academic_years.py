from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School, AcademicYear
from app.models.academic import StudentEnrollment
from app.schemas.school import (
    AcademicYearOut,
    AcademicYearCreate,
    AcademicYearUpdate,
    AcademicYearStatusUpdate,
    AcademicYearCurrentUpdate
)
from app.services.audit_service import log_activity

router = APIRouter()

def get_user_school_id(user: User, db: Session) -> int:
    if user.school_id:
        return user.school_id
    school = db.query(School).filter(School.is_deleted == False).first()
    return school.id if school else 1


@router.get("", response_model=List[AcademicYearOut])
def list_academic_years(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    query = db.query(AcademicYear).filter(
        AcademicYear.school_id == school_id,
        AcademicYear.is_deleted == False
    )
    if status:
        query = query.filter(AcademicYear.status == status)
    return query.order_by(AcademicYear.start_date.desc()).all()


@router.get("/{id}", response_model=AcademicYearOut)
def get_academic_year(
    id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    ay = db.query(AcademicYear).filter(
        AcademicYear.id == id,
        AcademicYear.school_id == school_id,
        AcademicYear.is_deleted == False
    ).first()
    if not ay:
        raise HTTPException(status_code=404, detail="Academic year not found")
    return ay


@router.post("", response_model=AcademicYearOut, status_code=status.HTTP_201_CREATED)
def create_academic_year(
    data: AcademicYearCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)

    # Date validation: start_date must be before end_date
    if data.start_date >= data.end_date:
        raise HTTPException(
            status_code=400,
            detail="Start date must be strictly before end date"
        )

    # Check for name uniqueness within school
    existing = db.query(AcademicYear).filter(
        AcademicYear.school_id == school_id,
        AcademicYear.name == data.name,
        AcademicYear.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Academic year with this name already exists")

    # If is_current is set, unset all other active years in this school
    if data.is_current:
        db.query(AcademicYear).filter(
            AcademicYear.school_id == school_id
        ).update({"is_current": False})

    ay = AcademicYear(
        school_id=school_id,
        name=data.name,
        start_date=data.start_date,
        end_date=data.end_date,
        status=data.status or "Active",
        is_current=data.is_current,
        description=data.description
    )
    db.add(ay)
    db.commit()
    db.refresh(ay)

    log_activity(
        db=db,
        user=current_user,
        action="ACADEMIC_YEAR_CREATED",
        entity_type="AcademicYear",
        entity_id=str(ay.id),
        details={"name": ay.name, "is_current": ay.is_current}
    )
    return ay


@router.put("/{id}", response_model=AcademicYearOut)
def update_academic_year(
    id: int,
    data: AcademicYearUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    ay = db.query(AcademicYear).filter(
        AcademicYear.id == id,
        AcademicYear.school_id == school_id,
        AcademicYear.is_deleted == False
    ).first()
    if not ay:
        raise HTTPException(status_code=404, detail="Academic year not found")

    update_dict = data.model_dump(exclude_unset=True)

    # Validate dates if both or either updated
    new_start = update_dict.get("start_date", ay.start_date)
    new_end = update_dict.get("end_date", ay.end_date)
    if new_start >= new_end:
        raise HTTPException(status_code=400, detail="Start date must be strictly before end date")

    if update_dict.get("is_current") is True:
        db.query(AcademicYear).filter(
            AcademicYear.school_id == school_id
        ).update({"is_current": False})

    for field, val in update_dict.items():
        setattr(ay, field, val)

    db.commit()
    db.refresh(ay)

    log_activity(
        db=db,
        user=current_user,
        action="ACADEMIC_YEAR_UPDATED",
        entity_type="AcademicYear",
        entity_id=str(ay.id),
        details=update_dict
    )
    return ay


@router.patch("/{id}/status", response_model=AcademicYearOut)
def update_academic_year_status(
    id: int,
    data: AcademicYearStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    ay = db.query(AcademicYear).filter(
        AcademicYear.id == id,
        AcademicYear.school_id == school_id,
        AcademicYear.is_deleted == False
    ).first()
    if not ay:
        raise HTTPException(status_code=404, detail="Academic year not found")

    ay.status = data.status
    db.commit()
    db.refresh(ay)

    log_activity(
        db=db,
        user=current_user,
        action="ACADEMIC_YEAR_STATUS_UPDATED",
        entity_type="AcademicYear",
        entity_id=str(ay.id),
        details={"status": ay.status}
    )
    return ay


@router.patch("/{id}/current", response_model=AcademicYearOut)
def set_academic_year_current(
    id: int,
    data: AcademicYearCurrentUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    ay = db.query(AcademicYear).filter(
        AcademicYear.id == id,
        AcademicYear.school_id == school_id,
        AcademicYear.is_deleted == False
    ).first()
    if not ay:
        raise HTTPException(status_code=404, detail="Academic year not found")

    if data.is_current:
        db.query(AcademicYear).filter(
            AcademicYear.school_id == school_id
        ).update({"is_current": False})
        ay.is_current = True
    else:
        ay.is_current = False

    db.commit()
    db.refresh(ay)

    log_activity(
        db=db,
        user=current_user,
        action="ACADEMIC_YEAR_CURRENT_UPDATED",
        entity_type="AcademicYear",
        entity_id=str(ay.id),
        details={"is_current": ay.is_current}
    )
    return ay


@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_academic_year(
    id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin"])),
    db: Session = Depends(get_db)
):
    school_id = get_user_school_id(current_user, db)
    ay = db.query(AcademicYear).filter(
        AcademicYear.id == id,
        AcademicYear.school_id == school_id,
        AcademicYear.is_deleted == False
    ).first()
    if not ay:
        raise HTTPException(status_code=404, detail="Academic year not found")

    # Prevent deleting academic years that contain active enrollments
    active_enrollments = db.query(StudentEnrollment).filter(
        StudentEnrollment.academic_year_id == ay.id,
        StudentEnrollment.is_deleted == False
    ).count()
    if active_enrollments > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete academic year containing {active_enrollments} active student enrollments."
        )

    ay.is_deleted = True
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="ACADEMIC_YEAR_DELETED",
        entity_type="AcademicYear",
        entity_id=str(ay.id),
        details={"name": ay.name}
    )
    return {"message": "Academic year successfully deleted", "id": id}
