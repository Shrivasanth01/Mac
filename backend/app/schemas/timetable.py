from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any

class TimetablePeriodBase(BaseModel):
    period_number: int
    name: str
    start_time: str
    end_time: str
    is_break: bool = False
    order_index: int = 1

class TimetablePeriodCreate(TimetablePeriodBase):
    pass

class TimetablePeriodOut(TimetablePeriodBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int

class TimetableEntryBase(BaseModel):
    academic_year_id: int
    class_id: int
    section_id: int
    day_of_week: str # Monday..Saturday
    period_id: int
    subject_id: int
    teacher_id: int
    room_number: Optional[str] = None
    timetable_type: str = "Regular"
    is_published: bool = True
    status: str = "Published"

class TimetableEntryCreate(TimetableEntryBase):
    pass

class TimetableEntryUpdate(BaseModel):
    subject_id: Optional[int] = None
    teacher_id: Optional[int] = None
    room_number: Optional[str] = None
    timetable_type: Optional[str] = None
    is_published: Optional[bool] = None
    status: Optional[str] = None

class TimetableEntryOut(TimetableEntryBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    teacher_name: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    period_name: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None

class WeeklyTimetableGrid(BaseModel):
    periods: List[TimetablePeriodOut]
    days: List[str]
    # grid: day -> period_id -> entry
    schedule: Dict[str, Dict[int, Optional[TimetableEntryOut]]]
    is_published: bool = True

class TimetableValidateRequest(BaseModel):
    academic_year_id: int
    class_id: int
    section_id: int
    day_of_week: str
    period_id: int
    subject_id: int
    teacher_id: int
    room_number: Optional[str] = None
    entry_id: Optional[int] = None

class TimetableConflictItem(BaseModel):
    conflict_type: str # TeacherClash, SectionClash, RoomClash, InactiveTeacher, InvalidTime, SubjectNotAllocated
    message: str
    severity: str = "Error" # Error or Warning

class TimetableValidateResponse(BaseModel):
    is_valid: bool
    conflicts: List[TimetableConflictItem] = []

class TimetablePublishRequest(BaseModel):
    academic_year_id: int
    class_id: int
    section_id: int
    action: str = "Publish" # Publish or Unpublish
    notes: Optional[str] = None

class TimetablePublishResponse(BaseModel):
    academic_year_id: int
    class_id: int
    section_id: int
    is_published: bool
    status: str
    message: str
    entries_affected: int

class TeacherWorkloadOut(BaseModel):
    teacher_id: int
    teacher_name: str
    teacher_code: Optional[str] = None
    assigned_subjects: List[str]
    assigned_sections: List[str]
    total_periods_per_week: int
    max_weekly_load: int = 30
    is_overloaded: bool = False
    daily_distribution: Dict[str, int]
    daily_schedule: Dict[str, List[Dict[str, Any]]]
    conflicts: List[str] = []
