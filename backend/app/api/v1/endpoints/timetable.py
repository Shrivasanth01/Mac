from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional, Dict, Any
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole, get_user_role_slugs
from app.models.user import User
from app.models.timetable import TimetablePeriod, TimetableEntry, TimetablePublicationHistory
from app.models.academic import Class, Section
from app.models.teacher import Teacher
from app.models.subject import Subject, ClassSubject
from app.schemas.timetable import (
    TimetablePeriodOut,
    TimetablePeriodCreate,
    TimetableEntryOut,
    TimetableEntryCreate,
    TimetableEntryUpdate,
    WeeklyTimetableGrid,
    TimetableValidateRequest,
    TimetableValidateResponse,
    TimetableConflictItem,
    TimetablePublishRequest,
    TimetablePublishResponse,
    TeacherWorkloadOut
)
from app.services.audit_service import log_activity

router = APIRouter()

DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

def _to_entry_out(e: TimetableEntry) -> TimetableEntryOut:
    return TimetableEntryOut(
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
        timetable_type=e.timetable_type or "Regular",
        is_published=e.is_published,
        status=e.status or "Published",
        subject_name=e.subject.name if e.subject else None,
        subject_code=e.subject.code if e.subject else None,
        teacher_name=e.teacher.full_name if e.teacher else None,
        class_name=e.class_obj.name if e.class_obj else None,
        section_name=e.section_obj.name if e.section_obj else None,
        period_name=e.period.name if e.period else None,
        start_time=e.period.start_time if e.period else None,
        end_time=e.period.end_time if e.period else None
    )

def _validate_conflicts(
    db: Session,
    school_id: int,
    academic_year_id: int,
    class_id: int,
    section_id: int,
    day_of_week: str,
    period_id: int,
    subject_id: int,
    teacher_id: int,
    room_number: Optional[str] = None,
    exclude_entry_id: Optional[int] = None
) -> List[TimetableConflictItem]:
    conflicts: List[TimetableConflictItem] = []

    # 1. Period time validation
    period = db.query(TimetablePeriod).filter(TimetablePeriod.id == period_id).first()
    if not period:
        conflicts.append(TimetableConflictItem(conflict_type="InvalidPeriod", message="Selected timetable period does not exist."))
    elif period.start_time >= period.end_time:
        conflicts.append(TimetableConflictItem(conflict_type="InvalidTime", message=f"Period start time ({period.start_time}) must be before end time ({period.end_time})."))

    # 2. Teacher active & school check
    teacher = db.query(Teacher).filter(Teacher.id == teacher_id, Teacher.school_id == school_id, Teacher.is_deleted == False).first()
    if not teacher:
        conflicts.append(TimetableConflictItem(conflict_type="InvalidTeacher", message="Teacher does not belong to this school."))
    elif getattr(teacher, "status", None) != "Active" and getattr(teacher, "employment_status", None) != "Active":
        conflicts.append(TimetableConflictItem(conflict_type="InactiveTeacher", message=f"Teacher '{teacher.full_name}' is inactive and cannot be scheduled."))

    # 3. Subject school check
    subject = db.query(Subject).filter(Subject.id == subject_id, Subject.school_id == school_id, Subject.is_deleted == False).first()
    if not subject:
        conflicts.append(TimetableConflictItem(conflict_type="InvalidSubject", message="Subject does not belong to this school."))

    # 4. Teacher Clash: Teacher assigned to another section on same day and period
    tch_clash_q = db.query(TimetableEntry).filter(
        TimetableEntry.school_id == school_id,
        TimetableEntry.teacher_id == teacher_id,
        TimetableEntry.day_of_week == day_of_week,
        TimetableEntry.period_id == period_id,
        TimetableEntry.section_id != section_id,
        TimetableEntry.is_deleted == False
    )
    if exclude_entry_id:
        tch_clash_q = tch_clash_q.filter(TimetableEntry.id != exclude_entry_id)
    teacher_clash = tch_clash_q.first()
    if teacher_clash:
        t_name = teacher.full_name if teacher else "Teacher"
        c_name = teacher_clash.class_obj.name if teacher_clash.class_obj else "Class"
        s_name = teacher_clash.section_obj.name if teacher_clash.section_obj else "Section"
        conflicts.append(
            TimetableConflictItem(
                conflict_type="TeacherClash",
                message=f"Timetable Clash: {t_name} is already assigned to {c_name} {s_name} on {day_of_week} during this period."
            )
        )

    # 5. Room Clash: Room double booked
    if room_number and room_number.strip():
        rm_clean = room_number.strip()
        rm_clash_q = db.query(TimetableEntry).filter(
            TimetableEntry.school_id == school_id,
            TimetableEntry.room_number.ilike(rm_clean),
            TimetableEntry.day_of_week == day_of_week,
            TimetableEntry.period_id == period_id,
            TimetableEntry.section_id != section_id,
            TimetableEntry.is_deleted == False
        )
        if exclude_entry_id:
            rm_clash_q = rm_clash_q.filter(TimetableEntry.id != exclude_entry_id)
        room_clash = rm_clash_q.first()
        if room_clash:
            c_name = room_clash.class_obj.name if room_clash.class_obj else "Class"
            s_name = room_clash.section_obj.name if room_clash.section_obj else "Section"
            conflicts.append(
                TimetableConflictItem(
                    conflict_type="RoomClash",
                    message=f"Room Clash: {rm_clean} is already booked by {c_name} {s_name} on {day_of_week} during this period."
                )
            )

    return conflicts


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
    if data.start_time >= data.end_time:
        raise HTTPException(status_code=400, detail="Period start time must be before end time")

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
    class_id: Optional[int] = None,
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
    elif class_id:
        query = query.filter(TimetableEntry.class_id == class_id)

    # Restrict unauthenticated / student / parent view if timetable unpublished
    user_roles = get_user_role_slugs(current_user)
    is_admin = any(r in ["super_admin", "school_admin", "principal", "teacher"] for r in user_roles)
    if not is_admin:
        query = query.filter(TimetableEntry.is_published == True)

    entries = query.all()

    schedule: Dict[str, Dict[int, Optional[TimetableEntryOut]]] = {d: {} for d in DAYS_OF_WEEK}
    for p in periods:
        for d in DAYS_OF_WEEK:
            schedule[d][p.id] = None

    is_published = True
    for e in entries:
        if not e.is_published:
            is_published = False
        if e.day_of_week in schedule:
            schedule[e.day_of_week][e.period_id] = _to_entry_out(e)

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
        schedule=schedule,
        is_published=is_published
    )


@router.post("/validate", response_model=TimetableValidateResponse)
def validate_timetable_slot(
    data: TimetableValidateRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    conflicts = _validate_conflicts(
        db=db,
        school_id=school_id,
        academic_year_id=data.academic_year_id,
        class_id=data.class_id,
        section_id=data.section_id,
        day_of_week=data.day_of_week,
        period_id=data.period_id,
        subject_id=data.subject_id,
        teacher_id=data.teacher_id,
        room_number=data.room_number,
        exclude_entry_id=data.entry_id
    )
    return TimetableValidateResponse(
        is_valid=(len(conflicts) == 0),
        conflicts=conflicts
    )


@router.post("/publish", response_model=TimetablePublishResponse)
def publish_timetable(
    req: TimetablePublishRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entries = db.query(TimetableEntry).filter(
        TimetableEntry.school_id == school_id,
        TimetableEntry.academic_year_id == req.academic_year_id,
        TimetableEntry.class_id == req.class_id,
        TimetableEntry.section_id == req.section_id
    ).all()

    for e in entries:
        e.is_published = True
        e.status = "Published"

    history = TimetablePublicationHistory(
        school_id=school_id,
        academic_year_id=req.academic_year_id,
        class_id=req.class_id,
        section_id=req.section_id,
        action="Published",
        published_by_id=current_user.id,
        notes=req.notes
    )
    db.add(history)
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="TIMETABLE_PUBLISHED",
        entity_type="Timetable",
        entity_id=f"{req.class_id}-{req.section_id}",
        details={"entries_published": len(entries)}
    )

    return TimetablePublishResponse(
        academic_year_id=req.academic_year_id,
        class_id=req.class_id,
        section_id=req.section_id,
        is_published=True,
        status="Published",
        message=f"Timetable successfully published with {len(entries)} periods",
        entries_affected=len(entries)
    )


@router.post("/unpublish", response_model=TimetablePublishResponse)
def unpublish_timetable(
    req: TimetablePublishRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entries = db.query(TimetableEntry).filter(
        TimetableEntry.school_id == school_id,
        TimetableEntry.academic_year_id == req.academic_year_id,
        TimetableEntry.class_id == req.class_id,
        TimetableEntry.section_id == req.section_id
    ).all()

    for e in entries:
        e.is_published = False
        e.status = "Draft"

    history = TimetablePublicationHistory(
        school_id=school_id,
        academic_year_id=req.academic_year_id,
        class_id=req.class_id,
        section_id=req.section_id,
        action="Unpublished",
        published_by_id=current_user.id,
        notes=req.notes
    )
    db.add(history)
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="TIMETABLE_UNPUBLISHED",
        entity_type="Timetable",
        entity_id=f"{req.class_id}-{req.section_id}",
        details={"entries_unpublished": len(entries)}
    )

    return TimetablePublishResponse(
        academic_year_id=req.academic_year_id,
        class_id=req.class_id,
        section_id=req.section_id,
        is_published=False,
        status="Draft",
        message=f"Timetable unpublished and reverted to draft for {len(entries)} periods",
        entries_affected=len(entries)
    )


@router.get("/workload/{teacher_id}", response_model=TeacherWorkloadOut)
def get_teacher_workload(
    teacher_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    teacher = db.query(Teacher).filter(
        Teacher.id == teacher_id,
        Teacher.school_id == school_id,
        Teacher.is_deleted == False
    ).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    entries = (
        db.query(TimetableEntry)
        .options(
            joinedload(TimetableEntry.subject),
            joinedload(TimetableEntry.class_obj),
            joinedload(TimetableEntry.section_obj),
            joinedload(TimetableEntry.period)
        )
        .filter(TimetableEntry.teacher_id == teacher_id, TimetableEntry.school_id == school_id, TimetableEntry.is_deleted == False)
        .all()
    )

    assigned_subjects = sorted(list(set(e.subject.name for e in entries if e.subject)))
    assigned_sections = sorted(list(set(f"{e.class_obj.name} - {e.section_obj.name}" for e in entries if e.class_obj and e.section_obj)))

    daily_distribution = {d: 0 for d in DAYS_OF_WEEK}
    daily_schedule: Dict[str, List[Dict[str, Any]]] = {d: [] for d in DAYS_OF_WEEK}

    for e in entries:
        if e.day_of_week in daily_distribution:
            daily_distribution[e.day_of_week] += 1
            daily_schedule[e.day_of_week].append({
                "period_id": e.period_id,
                "period_name": e.period.name if e.period else "",
                "time": f"{e.period.start_time} - {e.period.end_time}" if e.period else "",
                "subject": e.subject.name if e.subject else "",
                "class_section": f"{e.class_obj.name} {e.section_obj.name}" if e.class_obj and e.section_obj else "",
                "room": e.room_number or "N/A"
            })

    total_periods = len(entries)
    max_load = 30
    is_overloaded = total_periods > max_load

    return TeacherWorkloadOut(
        teacher_id=teacher.id,
        teacher_name=teacher.full_name,
        teacher_code=teacher.teacher_id,
        assigned_subjects=assigned_subjects,
        assigned_sections=assigned_sections,
        total_periods_per_week=total_periods,
        max_weekly_load=max_load,
        is_overloaded=is_overloaded,
        daily_distribution=daily_distribution,
        daily_schedule=daily_schedule,
        conflicts=[]
    )


@router.get("/classes/{class_id}", response_model=List[TimetableEntryOut])
def get_class_timetable(
    class_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entries = (
        db.query(TimetableEntry)
        .options(
            joinedload(TimetableEntry.subject),
            joinedload(TimetableEntry.teacher),
            joinedload(TimetableEntry.class_obj),
            joinedload(TimetableEntry.section_obj),
            joinedload(TimetableEntry.period)
        )
        .filter(TimetableEntry.class_id == class_id, TimetableEntry.school_id == school_id, TimetableEntry.is_deleted == False)
        .all()
    )
    return [_to_entry_out(e) for e in entries]


@router.get("/sections/{section_id}", response_model=List[TimetableEntryOut])
def get_section_timetable(
    section_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entries = (
        db.query(TimetableEntry)
        .options(
            joinedload(TimetableEntry.subject),
            joinedload(TimetableEntry.teacher),
            joinedload(TimetableEntry.class_obj),
            joinedload(TimetableEntry.section_obj),
            joinedload(TimetableEntry.period)
        )
        .filter(TimetableEntry.section_id == section_id, TimetableEntry.school_id == school_id, TimetableEntry.is_deleted == False)
        .all()
    )
    return [_to_entry_out(e) for e in entries]


@router.get("/teachers/{teacher_id}", response_model=List[TimetableEntryOut])
def get_teacher_timetable(
    teacher_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entries = (
        db.query(TimetableEntry)
        .options(
            joinedload(TimetableEntry.subject),
            joinedload(TimetableEntry.teacher),
            joinedload(TimetableEntry.class_obj),
            joinedload(TimetableEntry.section_obj),
            joinedload(TimetableEntry.period)
        )
        .filter(TimetableEntry.teacher_id == teacher_id, TimetableEntry.school_id == school_id, TimetableEntry.is_deleted == False)
        .all()
    )
    return [_to_entry_out(e) for e in entries]


@router.get("", response_model=List[TimetableEntryOut])
@router.get("/entries", response_model=List[TimetableEntryOut])
def list_timetable_entries(
    academic_year_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    day_of_week: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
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

    if academic_year_id:
        query = query.filter(TimetableEntry.academic_year_id == academic_year_id)
    if class_id:
        query = query.filter(TimetableEntry.class_id == class_id)
    if section_id:
        query = query.filter(TimetableEntry.section_id == section_id)
    if teacher_id:
        query = query.filter(TimetableEntry.teacher_id == teacher_id)
    if day_of_week:
        query = query.filter(TimetableEntry.day_of_week == day_of_week)

    return [_to_entry_out(e) for e in query.all()]


@router.post("", response_model=TimetableEntryOut, status_code=status.HTTP_201_CREATED)
@router.post("/entries", response_model=TimetableEntryOut, status_code=status.HTTP_201_CREATED)
def create_or_update_timetable_entry(
    data: TimetableEntryCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    conflicts = _validate_conflicts(
        db=db,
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
    if conflicts:
        raise HTTPException(status_code=400, detail=conflicts[0].message)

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
        existing_entry.timetable_type = data.timetable_type or "Regular"
        existing_entry.is_published = data.is_published
        existing_entry.status = data.status or "Published"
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
            room_number=data.room_number,
            timetable_type=data.timetable_type or "Regular",
            is_published=data.is_published,
            status=data.status or "Published"
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)

    entry = (
        db.query(TimetableEntry)
        .options(
            joinedload(TimetableEntry.subject),
            joinedload(TimetableEntry.teacher),
            joinedload(TimetableEntry.class_obj),
            joinedload(TimetableEntry.section_obj),
            joinedload(TimetableEntry.period)
        )
        .filter(TimetableEntry.id == entry.id)
        .first()
    )

    log_activity(
        db=db,
        user=current_user,
        action="TIMETABLE_ENTRY_SAVED",
        entity_type="TimetableEntry",
        entity_id=str(entry.id),
        details={"day": entry.day_of_week, "room": entry.room_number}
    )

    return _to_entry_out(entry)


# Parameterized integer ID endpoints must be defined LAST
@router.get("/{entry_id}", response_model=TimetableEntryOut)
def get_timetable_entry(
    entry_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entry = (
        db.query(TimetableEntry)
        .options(
            joinedload(TimetableEntry.subject),
            joinedload(TimetableEntry.teacher),
            joinedload(TimetableEntry.class_obj),
            joinedload(TimetableEntry.section_obj),
            joinedload(TimetableEntry.period)
        )
        .filter(TimetableEntry.id == entry_id, TimetableEntry.school_id == school_id, TimetableEntry.is_deleted == False)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Timetable entry not found")
    return _to_entry_out(entry)


@router.put("/{entry_id}", response_model=TimetableEntryOut)
def update_timetable_entry(
    entry_id: int,
    data: TimetableEntryUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entry = db.query(TimetableEntry).filter(
        TimetableEntry.id == entry_id,
        TimetableEntry.school_id == school_id,
        TimetableEntry.is_deleted == False
    ).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Timetable entry not found")

    new_tch = data.teacher_id if data.teacher_id is not None else entry.teacher_id
    new_sub = data.subject_id if data.subject_id is not None else entry.subject_id
    new_rm = data.room_number if data.room_number is not None else entry.room_number

    conflicts = _validate_conflicts(
        db=db,
        school_id=school_id,
        academic_year_id=entry.academic_year_id,
        class_id=entry.class_id,
        section_id=entry.section_id,
        day_of_week=entry.day_of_week,
        period_id=entry.period_id,
        subject_id=new_sub,
        teacher_id=new_tch,
        room_number=new_rm,
        exclude_entry_id=entry.id
    )
    if conflicts:
        raise HTTPException(status_code=400, detail=conflicts[0].message)

    if data.subject_id is not None:
        entry.subject_id = data.subject_id
    if data.teacher_id is not None:
        entry.teacher_id = data.teacher_id
    if data.room_number is not None:
        entry.room_number = data.room_number
    if data.timetable_type is not None:
        entry.timetable_type = data.timetable_type
    if data.is_published is not None:
        entry.is_published = data.is_published
    if data.status is not None:
        entry.status = data.status

    db.commit()
    db.refresh(entry)
    return get_timetable_entry(entry.id, current_user, db)


@router.delete("/{entry_id}")
@router.delete("/entries/{entry_id}")
def delete_timetable_entry(
    entry_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    entry = db.query(TimetableEntry).filter(
        TimetableEntry.id == entry_id,
        TimetableEntry.school_id == school_id
    ).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Timetable entry not found")

    db.delete(entry)
    db.commit()
    return {"message": "Timetable period allocation removed", "entry_id": entry_id}
