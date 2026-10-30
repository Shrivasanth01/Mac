from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


# Hostel Bed Schemas
class HostelBedBase(BaseModel):
    bed_number: str
    is_occupied: bool = False
    status: str = "Available"  # Available, Occupied, Maintenance


class HostelBedCreate(HostelBedBase):
    pass


class HostelBedOut(HostelBedBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    room_id: int
    created_at: datetime


# Hostel Room Schemas
class HostelRoomBase(BaseModel):
    room_number: str
    floor: int = 1
    room_type: str = "Double"  # Single, Double, Triple, Four-bed, Dormitory
    capacity: int = 2
    facilities: Optional[str] = None
    rent_per_term: float = 0.0
    status: str = "Available"


class HostelRoomCreate(HostelRoomBase):
    pass


class HostelRoomUpdate(BaseModel):
    room_number: Optional[str] = None
    floor: Optional[int] = None
    room_type: Optional[str] = None
    capacity: Optional[int] = None
    facilities: Optional[str] = None
    rent_per_term: Optional[float] = None
    status: Optional[str] = None


class HostelRoomOut(HostelRoomBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    hostel_id: int
    available_beds: int
    beds: Optional[List[HostelBedOut]] = []
    created_at: datetime


# Hostel Schemas
class HostelBase(BaseModel):
    name: str
    type: str = "Boys"  # Boys, Girls, Co-ed
    building_name: Optional[str] = None
    address: Optional[str] = None
    warden_name: Optional[str] = None
    warden_phone: Optional[str] = None
    warden_id: Optional[int] = None
    status: str = "Active"


class HostelCreate(HostelBase):
    pass


class HostelUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    building_name: Optional[str] = None
    address: Optional[str] = None
    warden_name: Optional[str] = None
    warden_phone: Optional[str] = None
    warden_id: Optional[int] = None
    status: Optional[str] = None


class HostelOut(HostelBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    total_rooms: int
    total_capacity: Optional[int] = 0
    available_beds: Optional[int] = 0
    occupied_beds: Optional[int] = 0
    rooms: Optional[List[HostelRoomOut]] = []
    created_at: datetime


# Student Hostel Allocation Schemas
class HostelAllocationCreate(BaseModel):
    student_id: int
    hostel_id: int
    room_id: int
    bed_id: Optional[int] = None
    check_in_date: Optional[date] = None
    expected_checkout_date: Optional[date] = None
    emergency_contact: Optional[str] = None
    medical_dietary_notes: Optional[str] = None


class HostelCheckoutRequest(BaseModel):
    actual_checkout_date: Optional[date] = None
    remarks: Optional[str] = None


class HostelAllocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    student_name: Optional[str] = None
    student_admission_number: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    hostel_id: int
    hostel_name: Optional[str] = None
    room_id: int
    room_number: Optional[str] = None
    bed_id: Optional[int] = None
    bed_number: Optional[str] = None
    application_date: date
    approval_status: str
    check_in_date: date
    expected_checkout_date: Optional[date] = None
    actual_checkout_date: Optional[date] = None
    status: str
    emergency_contact: Optional[str] = None
    medical_dietary_notes: Optional[str] = None
    created_at: datetime


# Hostel Attendance Schemas
class HostelAttendanceCreate(BaseModel):
    student_id: int
    hostel_id: int
    room_id: Optional[int] = None
    date: date
    status: str = "Present"  # Present, Absent, On Leave, Late
    remarks: Optional[str] = None


class BulkHostelAttendanceCreate(BaseModel):
    hostel_id: int
    date: date
    records: List[dict]  # [{"student_id": 1, "room_id": 2, "status": "Present", "remarks": "..."}]


class HostelAttendanceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    student_name: Optional[str] = None
    hostel_id: int
    hostel_name: Optional[str] = None
    room_id: Optional[int] = None
    room_number: Optional[str] = None
    date: date
    status: str
    remarks: Optional[str] = None
    created_at: datetime


# Hostel Outing / Leave Schemas
class HostelOutingCreate(BaseModel):
    student_id: int
    hostel_id: int
    outing_type: str = "Day Outing"  # Day Outing, Night Outing, Vacation, Emergency
    reason: str
    departure_date: datetime
    expected_return_date: datetime
    emergency_contact: Optional[str] = None
    remarks: Optional[str] = None


class HostelOutingApproval(BaseModel):
    action: str  # approve_parent, approve_warden, reject, return
    actual_return_date: Optional[datetime] = None
    remarks: Optional[str] = None


class HostelOutingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    student_name: Optional[str] = None
    class_name: Optional[str] = None
    hostel_id: int
    hostel_name: Optional[str] = None
    outing_type: str
    reason: str
    departure_date: datetime
    expected_return_date: datetime
    actual_return_date: Optional[datetime] = None
    parent_approved: bool
    warden_approved: bool
    status: str
    late_return_minutes: int
    emergency_contact: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime


# Hostel Dashboard Reports Schema
class HostelDashboardOut(BaseModel):
    total_hostels: int
    total_rooms: int
    total_beds: int
    occupied_beds: int
    available_beds: int
    occupancy_rate: float
    total_active_residents: int
    today_present: int
    today_absent: int
    today_on_leave: int
    active_outings: int

