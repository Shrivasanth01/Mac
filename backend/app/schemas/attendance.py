from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import date, datetime

class AttendanceRecordItem(BaseModel):
    student_id: int
    status: str = "Present" # Present, Absent, Late, Excused, Half Day, Leave
    remarks: Optional[str] = None

class BulkStudentAttendanceRequest(BaseModel):
    class_id: int
    section_id: int
    date: date
    academic_year_id: Optional[int] = None
    records: List[AttendanceRecordItem]

class AttendanceCorrectionHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    attendance_id: int
    previous_status: str
    new_status: str
    reason: str
    updated_by_id: Optional[int] = None
    updated_by_name: Optional[str] = None
    created_at: datetime

class AttendanceCorrectionCreate(BaseModel):
    new_status: str
    reason: str

class StudentAttendanceItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    roll_number: Optional[int] = None
    class_id: int
    class_name: Optional[str] = None
    section_id: int
    section_name: Optional[str] = None
    date: date
    status: str
    remarks: Optional[str] = None
    marked_by_id: Optional[int] = None
    is_finalized: bool = False
    finalized_at: Optional[datetime] = None
    corrections: List[AttendanceCorrectionHistoryOut] = []

class StudentAttendanceSheetItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    attendance_id: Optional[int] = None
    student_id: int
    student_code: str
    full_name: str
    roll_number: Optional[int] = None
    status: Optional[str] = "Present"
    remarks: Optional[str] = None
    is_finalized: bool = False

class StudentAttendanceSheetOut(BaseModel):
    date: date
    class_id: int
    class_name: str
    section_id: int
    section_name: str
    academic_year_id: Optional[int] = None
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int = 0
    half_day_count: int = 0
    leave_count: int = 0
    attendance_percentage: float
    is_finalized: bool = False
    records: List[StudentAttendanceSheetItem]

class AttendanceFinalizeRequest(BaseModel):
    class_id: int
    section_id: int
    date: date
    academic_year_id: Optional[int] = None
    notes: Optional[str] = None

class AttendanceReopenRequest(BaseModel):
    class_id: int
    section_id: int
    date: date
    reason: str

class StudentAttendanceHistoryOut(BaseModel):
    student_id: int
    student_code: str
    student_name: str
    class_name: str
    section_name: Optional[str] = None
    total_days: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    half_day_count: int
    attendance_percentage: float
    history: List[Dict[str, Any]]

class AttendanceClassBreakdown(BaseModel):
    class_id: int
    class_name: str
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    attendance_percentage: float

class AttendanceSectionBreakdown(BaseModel):
    section_id: int
    section_name: str
    class_name: str
    total_students: int
    present_count: int
    absent_count: int
    attendance_percentage: float

class AttendanceAnalyticsOut(BaseModel):
    total_enrolled: int
    present_today: int
    absent_today: int
    late_today: int
    excused_today: int
    half_day_today: int
    overall_percentage: float
    repeated_absences_count: int
    class_breakdown: List[AttendanceClassBreakdown]
    section_breakdown: List[AttendanceSectionBreakdown]

class AttendanceAlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    student_code: str
    student_name: str
    class_name: str
    section_name: Optional[str] = None
    consecutive_absences: int
    last_attendance_date: date
    status: str # Pending, Acknowledged, Resolved
    notes: Optional[str] = None
    acknowledged_by_name: Optional[str] = None
    acknowledged_at: Optional[datetime] = None
    resolved_by_name: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

class AttendanceAlertAcknowledgeRequest(BaseModel):
    notes: Optional[str] = None

class AttendanceAlertResolveRequest(BaseModel):
    resolution_notes: str

class LowAttendanceAlert(BaseModel):
    student_id: int
    student_code: str
    full_name: str
    class_name: str
    section_name: Optional[str] = None
    total_working_days: int
    days_present: int
    attendance_percentage: float
    parent_phone: Optional[str] = None

class StaffAttendanceRecordItem(BaseModel):
    user_id: int
    status: str = "Present"
    check_in_time: Optional[str] = "08:00"
    check_out_time: Optional[str] = "14:30"
    remarks: Optional[str] = None

class BulkStaffAttendanceRequest(BaseModel):
    date: date
    records: List[StaffAttendanceRecordItem]
