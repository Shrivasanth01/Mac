from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional, Dict
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.timetable import TimetablePeriod, TimetableEntry
from app.models.academic import Class, Section
from app.models.teacher import Teacher
from app.models.subject import Subject
from app.schemas.timetable import (
    TimetablePeriodOut,
    TimetablePeriodCreate,
    TimetableEntryOut,
    TimetableEntryCreate,
    WeeklyTimetableGrid
)
from app.services.audit_service import log_activity

router = APIRouter()

DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

@router.get("/periods", response_model=List[TimetablePeriodOut])
def list_periods(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    return db.query(TimetablePeriod).filter(
        TimetablePeriod.school_id == school_id,
        TimetablePeriod.is_deleted == False
    ).order_by(TimetablePeriod.order_index.asc()).all()


@router.post("/periods", response_model=TimetablePeriodOut, status_code=status.HTTP_201_CREATED)
def create_period(
    data: TimetablePeriodCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    period = TimetablePeriod(
        school_id=school_id,
        period_number=data.period_number,
        name=data.name,
        start_time=data.start_time,
        end_time=data.end_time,
        is_break=data.is_break,
        order_index=data.order_index
    )
    db.add(period)
    db.commit()
    db.refresh(period)
    return period


@router.get("/grid", response_model=WeeklyTimetableGrid)
def get_timetable_grid(
    section_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    periods = db.query(TimetablePeriod).filter(
        TimetablePeriod.school_id == school_id,
        TimetablePeriod.is_deleted == False
    ).order_by(TimetablePeriod.order_index.asc()).all()

    query = (
        db.query(TimetableEntry)
        .options(
            joinedload(TimetableEntry.subject),
            joinedload(TimetableEntry.teacher),
            joinedload(TimetableEntry.class_obj),
            joinedload(TimetableEntry.section_obj),
            joinedload(TimetableEntry.period)
        )
        .filter(TimetableEntry.school_id == school_id, TimetableEntry.is_deleted == False)
    )

    if section_id:
        query = query.filter(TimetableEntry.section_id == section_id)
    elif teacher_id:
        query = query.filter(TimetableEntry.teacher_id == teacher_id)

    entries = query.all()

    # Build schedule mapping: day -> period_id -> entry
    schedule: Dict[str, Dict[int, Optional[TimetableEntryOut]]] = {d: {} for d in DAYS_OF_WEEK}
    for p in periods:
        for d in DAYS_OF_WEEK:
            schedule[d][p.id] = None

    for e in entries:
        if e.day_of_week in schedule:
            schedule[e.day_of_week][e.period_id] = TimetableEntryOut(
                id=e.id,
                school_id=e.school_id,
                academic_year_id=e.academic_year_id,
                class_id=e.class_id,
                section_id=e.section_id,
                day_of_week=e.day_of_week,
                period_id=e.period_id,
                subject_id=e.subject_id,
                teacher_id=e.teacher_id,
                room_number=e.room_number,
                subject_name=e.subject.name if e.subject else None,
                subject_code=e.subject.code if e.subject else None,
                teacher_name=e.teacher.full_name if e.teacher else None,
                class_name=e.class_obj.name if e.class_obj else None,
                section_name=e.section_obj.name if e.section_obj else None,
                period_name=e.period.name if e.period else None,
                start_time=e.period.start_time if e.period else None,
                end_time=e.period.end_time if e.period else None
            )

    period_outs = [
        TimetablePeriodOut(
            id=p.id,
            school_id=p.school_id,
            period_number=p.period_number,
            name=p.name,
            start_time=p.start_time,
            end_time=p.end_time,
            is_break=p.is_break,
            order_index=p.order_index
        )
        for p in periods
    ]

    return WeeklyTimetableGrid(
        periods=period_outs,
        days=DAYS_OF_WEEK,
        schedule=schedule
    )


@router.post("/entries", response_model=TimetableEntryOut, status_code=status.HTTP_201_CREATED)
def create_or_update_timetable_entry(
    data: TimetableEntryCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    # 1. Clash Check: Teacher conflict
    teacher_clash = db.query(TimetableEntry).filter(
        TimetableEntry.school_id == school_id,
        TimetableEntry.teacher_id == data.teacher_id,
        TimetableEntry.day_of_week == data.day_of_week,
        TimetableEntry.period_id == data.period_id,
        TimetableEntry.section_id != data.section_id,
        TimetableEntry.is_deleted == False
    ).first()
    if teacher_clash:
        tch = db.query(Teacher).filter(Teacher.id == data.teacher_id).first()
        tch_name = tch.full_name if tch else "Teacher"
        raise HTTPException(
            status_code=400,
            detail=f"Timetable Clash: {tch_name} is already assigned to another section on {data.day_of_week} during this period."
        )

    # 2. Clash Check: Room conflict
    if data.room_number:
        room_clash = db.query(TimetableEntry).filter(
            TimetableEntry.school_id == school_id,
            TimetableEntry.room_number == data.room_number,
            TimetableEntry.day_of_week == data.day_of_week,
            TimetableEntry.period_id == data.period_id,
            TimetableEntry.section_id != data.section_id,
            TimetableEntry.is_deleted == False
        ).first()
        if room_clash:
            raise HTTPException(
                status_code=400,
                detail=f"Room Clash: {data.room_number} is already booked on {data.day_of_week} during this period."
            )

    # 3. Check if section already has an entry at this slot (overwrite/update if exists)
    existing_entry = db.query(TimetableEntry).filter(
        TimetableEntry.section_id == data.section_id,
        TimetableEntry.day_of_week == data.day_of_week,
        TimetableEntry.period_id == data.period_id,
        TimetableEntry.is_deleted == False
    ).first()

    if existing_entry:
        existing_entry.subject_id = data.subject_id
        existing_entry.teacher_id = data.teacher_id
        existing_entry.room_number = data.room_number
        db.commit()
        db.refresh(existing_entry)
        entry = existing_entry
    else:
        entry = TimetableEntry(
            school_id=school_id,
            academic_year_id=data.academic_year_id,
            class_id=data.class_id,
            section_id=data.section_id,
            day_of_week=data.day_of_week,
            period_id=data.period_id,
            subject_id=data.subject_id,
            teacher_id=data.teacher_id,
            room_number=data.room_number
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)

    sub = db.query(Subject).filter(Subject.id == entry.subject_id).first()
    tch = db.query(Teacher).filter(Teacher.id == entry.teacher_id).first()
    cls_obj = db.query(Class).filter(Class.id == entry.class_id).first()
    sec_obj = db.query(Section).filter(Section.id == entry.section_id).first()
    p_obj = db.query(TimetablePeriod).filter(TimetablePeriod.id == entry.period_id).first()

    return TimetableEntryOut(
        id=entry.id,
        school_id=entry.school_id,
        academic_year_id=entry.academic_year_id,
        class_id=entry.class_id,
        section_id=entry.section_id,
        day_of_week=entry.day_of_week,
        period_id=entry.period_id,
        subject_id=entry.subject_id,
        teacher_id=entry.teacher_id,
        room_number=entry.room_number,
        subject_name=sub.name if sub else None,
        subject_code=sub.code if sub else None,
        teacher_name=tch.full_name if tch else None,
        class_name=cls_obj.name if cls_obj else None,
        section_name=sec_obj.name if sec_obj else None,
        period_name=p_obj.name if p_obj else None,
        start_time=p_obj.start_time if p_obj else None,
        end_time=p_obj.end_time if p_obj else None
    )


@router.delete("/entries/{entry_id}")
def delete_timetable_entry(
    entry_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    entry = db.query(TimetableEntry).filter(TimetableEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Timetable entry not found")
    db.delete(entry)
    db.commit()
    return {"message": "Timetable period allocation removed"}
