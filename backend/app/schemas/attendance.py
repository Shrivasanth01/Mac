from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict
from datetime import date

class AttendanceRecordItem(BaseModel):
    student_id: int
    status: str = "Present" # Present, Absent, Late, Half-Day, Leave
    remarks: Optional[str] = None

class BulkStudentAttendanceRequest(BaseModel):
    class_id: int
    section_id: int
    date: date
    records: List[AttendanceRecordItem]

class StudentAttendanceSheetItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: int
    student_code: str
    full_name: str
    roll_number: Optional[int] = None
    status: Optional[str] = "Present" # None if not yet marked
    remarks: Optional[str] = None

class StudentAttendanceSheetOut(BaseModel):
    date: date
    class_id: int
    class_name: str
    section_id: int
    section_name: str
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    attendance_percentage: float
    records: List[StudentAttendanceSheetItem]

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
