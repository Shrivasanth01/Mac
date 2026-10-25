from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict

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

class TimetableEntryCreate(TimetableEntryBase):
    pass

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
