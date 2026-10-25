from datetime import datetime, date
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict


class AnnouncementCreate(BaseModel):
    title: str
    content: str
    category: str = "General"  # Academic, Circular, Event, Holiday, Emergency, Sports
    priority: str = "Normal"  # Normal, Important, Urgent
    target_audience: str = "All"  # All, Students, Parents, Teachers, Staff
    target_class_id: Optional[int] = None
    published_date: Optional[date] = None
    attachment_url: Optional[str] = None


class AnnouncementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    title: str
    content: str
    category: str
    priority: str
    target_audience: str
    target_class_id: Optional[int] = None
    target_class_name: Optional[str] = None
    author_id: Optional[int] = None
    author_name: Optional[str] = None
    published_date: date
    is_published: bool
    attachment_url: Optional[str] = None
    created_at: datetime


class NotificationCreate(BaseModel):
    user_id: int
    title: str
    message: str
    type: str = "General"
    channel: str = "In-App"
    link_url: Optional[str] = None


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    user_id: int
    title: str
    message: str
    type: str
    channel: str
    link_url: Optional[str] = None
    is_read: bool
    read_at: Optional[datetime] = None
    delivery_status: str
    created_at: datetime


class HomeworkCreate(BaseModel):
    class_id: int
    section_id: Optional[int] = None
    subject_id: int
    title: str
    description: str
    due_date: date
    assigned_date: Optional[date] = None
    max_marks: int = 20
    attachment_url: Optional[str] = None


class HomeworkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    class_id: int
    class_name: Optional[str] = None
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    subject_id: int
    subject_name: Optional[str] = None
    teacher_id: Optional[int] = None
    teacher_name: Optional[str] = None
    title: str
    description: str
    assigned_date: date
    due_date: date
    attachment_url: Optional[str] = None
    max_marks: int
    created_at: datetime
    submission_count: int = 0


class HomeworkSubmissionCreate(BaseModel):
    homework_id: int
    student_id: int
    submission_text: Optional[str] = None
    attachment_url: Optional[str] = None


class HomeworkSubmissionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    homework_id: int
    student_id: int
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    submission_date: datetime
    submission_text: Optional[str] = None
    attachment_url: Optional[str] = None
    status: str
    marks_obtained: Optional[float] = None
    teacher_feedback: Optional[str] = None
    created_at: datetime


# Portal Specific Aggregated Schemas
class ChildSummaryItem(BaseModel):
    id: int
    student_id: str
    admission_number: str
    full_name: str
    roll_number: Optional[int] = None
    class_id: int
    class_name: str
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    avatar_url: Optional[str] = None


class ChildOverviewOut(BaseModel):
    student: ChildSummaryItem
    attendance_percentage: float
    total_present: int
    total_working_days: int
    pending_fee_balance: float
    total_invoiced: float
    total_paid: float
    recent_homework: List[HomeworkOut]
    upcoming_exams: List[Dict[str, Any]]
    published_report_cards: List[Dict[str, Any]]


class StudentPortalOverviewOut(BaseModel):
    student: ChildSummaryItem
    attendance_percentage: float
    total_present: int
    total_working_days: int
    pending_fee_balance: float
    recent_homework: List[HomeworkOut]
    upcoming_exams: List[Dict[str, Any]]
    published_report_cards: List[Dict[str, Any]]
    recent_announcements: List[AnnouncementOut]
