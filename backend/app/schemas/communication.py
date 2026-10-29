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
    scheduled_publish_date: Optional[date] = None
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
    scheduled_publish_date: Optional[date] = None
    is_published: bool
    attachment_url: Optional[str] = None
    created_at: datetime


class NotificationCreate(BaseModel):
    user_id: int
    title: str
    message: str
    type: str = "General"
    priority: str = "Normal"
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
    priority: str = "Normal"
    channel: str
    link_url: Optional[str] = None
    is_read: bool
    read_at: Optional[datetime] = None
    delivery_status: str
    created_at: datetime


class NotificationPaginationOut(BaseModel):
    total: int
    unread_count: int
    items: List[NotificationOut]
    skip: int
    limit: int


class NotificationPreferenceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    school_id: int
    in_app_enabled: bool
    email_enabled: bool
    sms_enabled: bool
    push_enabled: bool
    attendance_alerts: bool
    fee_reminders: bool
    exam_updates: bool
    homework_alerts: bool
    announcements: bool
    messages: bool


class NotificationPreferenceUpdate(BaseModel):
    in_app_enabled: Optional[bool] = None
    email_enabled: Optional[bool] = None
    sms_enabled: Optional[bool] = None
    push_enabled: Optional[bool] = None
    attendance_alerts: Optional[bool] = None
    fee_reminders: Optional[bool] = None
    exam_updates: Optional[bool] = None
    homework_alerts: Optional[bool] = None
    announcements: Optional[bool] = None
    messages: Optional[bool] = None


class NotificationDeliveryLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    notification_id: Optional[int] = None
    user_id: Optional[int] = None
    channel: str
    recipient_address: Optional[str] = None
    event_type: str
    status: str
    attempt_count: int
    last_attempt_at: datetime
    error_message: Optional[str] = None
    provider_message_id: Optional[str] = None
    created_at: datetime


class PushSubscriptionCreate(BaseModel):
    endpoint: str
    p256dh: str
    auth: str


class PushSubscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int
    endpoint: str
    created_at: datetime


class TestNotificationSendRequest(BaseModel):
    channel: str = "Email"  # Email, SMS, In-App, Push
    recipient: str  # email or phone
    template_type: str = "attendance_absent"  # attendance_absent, fee_reminder, exam_schedule, homework_assigned, announcement
    title: Optional[str] = None
    message: Optional[str] = None


class TestNotificationSendResponse(BaseModel):
    success: bool
    channel: str
    recipient: str
    status: str
    delivery_log_id: Optional[int] = None
    message: str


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


# Phase 6: Student Profile Schemas
class StudentProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    student_id: str
    admission_number: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    full_name: str
    date_of_birth: date
    gender: str
    blood_group: Optional[str] = None
    category: Optional[str] = "General"
    nationality: str = "Indian"
    primary_phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    email: Optional[str] = None
    address: str
    city: str
    state: str
    postal_code: str
    class_id: int
    class_name: str
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    roll_number: Optional[int] = None
    admission_date: date
    academic_year: str
    avatar_url: Optional[str] = None
    medical_notes: Optional[str] = None
    guardians: List[Dict[str, Any]] = []


class StudentProfileUpdate(BaseModel):
    primary_phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    email: Optional[str] = None
    medical_notes: Optional[str] = None


# Phase 6: Parent Profile Schemas
class ParentProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    first_name: str
    last_name: str
    full_name: str
    relationship_type: str = "Parent"
    phone: str
    alternate_phone: Optional[str] = None
    email: Optional[str] = None
    occupation: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    emergency_contact: Optional[str] = None
    linked_children: List[ChildSummaryItem] = []


class ParentProfileUpdate(BaseModel):
    phone: Optional[str] = None
    alternate_phone: Optional[str] = None
    email: Optional[str] = None
    occupation: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    emergency_contact: Optional[str] = None


# Phase 6: Detailed Attendance Record Schema
class PortalAttendanceDetailOut(BaseModel):
    student_id: int
    student_name: str
    attendance_percentage: float
    total_working_days: int
    present_days: int
    absent_days: int
    late_days: int
    half_days: int
    excused_days: int
    daily_records: List[Dict[str, Any]]


# Phase 6: Teacher Portal Schemas
class TeacherAssignedClassItem(BaseModel):
    class_id: int
    class_name: str
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    subject_id: Optional[int] = None
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    is_class_teacher: bool = False
    student_count: int = 0


class TeacherPortalOverviewOut(BaseModel):
    teacher: Dict[str, Any]
    assigned_classes: List[TeacherAssignedClassItem]
    today_timetable: List[Dict[str, Any]]
    weekly_timetable: List[Dict[str, Any]]
    pending_attendance_sections: List[Dict[str, Any]]
    examination_tasks: List[Dict[str, Any]]
    total_weekly_periods: int
    recent_announcements: List[AnnouncementOut]
    unread_notifications_count: int = 0


# Phase 6: School Messaging Schemas
class SchoolMessageCreate(BaseModel):
    recipient_id: int
    student_id: Optional[int] = None
    subject: str
    content: str
    category: str = "General"  # General, Academic Inquiry, Attendance Note, Teacher Feedback
    parent_message_id: Optional[int] = None


class SchoolMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    sender_id: int
    sender_name: str
    sender_role: str
    recipient_id: int
    recipient_name: str
    student_id: Optional[int] = None
    student_name: Optional[str] = None
    subject: str
    content: str
    category: str
    is_read: bool
    read_at: Optional[datetime] = None
    parent_message_id: Optional[int] = None
    created_at: datetime


class PayFeeRequest(BaseModel):
    invoice_id: int
    amount: float
    payment_method: str = "UPI"
    transaction_reference: Optional[str] = None
    notes: Optional[str] = None


class PayFeeResponse(BaseModel):
    success: bool
    message: str
    receipt_number: str
    amount_paid: float
    remaining_due: float
    invoice_status: str
    payment_date: str


