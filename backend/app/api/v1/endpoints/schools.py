from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School, SchoolSetting, AcademicYear
from app.schemas.school import (
    SchoolOut, SchoolUpdate,
    SchoolSettingOut, SchoolSettingUpdate,
    AcademicYearOut, AcademicYearCreate, AcademicYearUpdate
)
from app.services.audit_service import log_activity

router = APIRouter()

def get_user_school(user: User, db: Session) -> School:
    if user.school_id:
        school = db.query(School).filter(School.id == user.school_id, School.is_deleted == False).first()
        if school:
            return school
    # Fallback for super admin or first school in db
    school = db.query(School).filter(School.is_deleted == False).first()
    if not school:
        raise HTTPException(status_code=404, detail="No active school found. System setup required.")
    return school


@router.get("/current", response_model=SchoolOut)
def get_current_school(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school = get_user_school(current_user, db)
    return school


@router.put("/current", response_model=SchoolOut)
def update_current_school(
    data: SchoolUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school = get_user_school(current_user, db)
    update_data = data.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(school, field, val)
        
    db.commit()
    db.refresh(school)
    
    log_activity(
        db=db,
        user=current_user,
        action="SCHOOL_PROFILE_UPDATED",
        entity_type="School",
        entity_id=str(school.id),
        details=update_data
    )
    return school


@router.get("/settings", response_model=SchoolSettingOut)
def get_school_settings(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school = get_user_school(current_user, db)
    settings = db.query(SchoolSetting).filter(SchoolSetting.school_id == school.id).first()
    if not settings:
        settings = SchoolSetting(school_id=school.id)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.put("/settings", response_model=SchoolSettingOut)
def update_school_settings(
    data: SchoolSettingUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school = get_user_school(current_user, db)
    settings = db.query(SchoolSetting).filter(SchoolSetting.school_id == school.id).first()
    if not settings:
        settings = SchoolSetting(school_id=school.id)
        db.add(settings)
        db.flush()
        
    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        setattr(settings, field, val)
        
    db.commit()
    db.refresh(settings)
    
    log_activity(
        db=db,
        user=current_user,
        action="SCHOOL_SETTINGS_UPDATED",
        entity_type="SchoolSetting",
        entity_id=str(settings.id),
        details=update_dict
    )
    return settings


@router.get("/academic-years", response_model=List[AcademicYearOut])
def list_academic_years(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school = get_user_school(current_user, db)
    years = (
        db.query(AcademicYear)
        .filter(AcademicYear.school_id == school.id, AcademicYear.is_deleted == False)
        .order_by(AcademicYear.start_date.desc())
        .all()
    )
    return years


@router.post("/academic-years", response_model=AcademicYearOut, status_code=status.HTTP_201_CREATED)
def create_academic_year(
    data: AcademicYearCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school = get_user_school(current_user, db)
    
    # If set as current, deactivate others
    if data.is_current:
        db.query(AcademicYear).filter(AcademicYear.school_id == school.id).update({"is_current": False})
        
    year = AcademicYear(
        school_id=school.id,
        name=data.name,
        start_date=data.start_date,
        end_date=data.end_date,
        is_current=data.is_current,
        description=data.description
    )
    db.add(year)
    db.commit()
    db.refresh(year)
    
    log_activity(
        db=db,
        user=current_user,
        action="ACADEMIC_YEAR_CREATED",
        entity_type="AcademicYear",
        entity_id=str(year.id),
        details={"name": year.name, "is_current": year.is_current}
    )
    return year


@router.put("/academic-years/{year_id}/activate", response_model=AcademicYearOut)
def activate_academic_year(
    year_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school = get_user_school(current_user, db)
    year = db.query(AcademicYear).filter(
        AcademicYear.id == year_id,
        AcademicYear.school_id == school.id,
        AcademicYear.is_deleted == False
    ).first()
    
    if not year:
        raise HTTPException(status_code=404, detail="Academic year not found")
        
    db.query(AcademicYear).filter(AcademicYear.school_id == school.id).update({"is_current": False})
    year.is_current = True
    db.commit()
    db.refresh(year)
    
    log_activity(
        db=db,
        user=current_user,
        action="ACADEMIC_YEAR_ACTIVATED",
        entity_type="AcademicYear",
        entity_id=str(year.id),
        details={"name": year.name}
    )
    return year
