from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any, Dict
from datetime import date, datetime

# School Settings
class SchoolSettingBase(BaseModel):
    timezone: str = "Asia/Kolkata"
    currency_code: str = "INR"
    currency_symbol: str = "₹"
    date_format: str = "DD/MM/YYYY"
    language: str = "en"
    school_start_time: str = "08:00"
    school_end_time: str = "14:30"
    working_days: List[str] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    grading_system: str = "CBSE_9_POINT"
    min_attendance_percentage: int = 75
    fee_grace_period_days: int = 10
    late_fee_per_day: int = 50
    primary_color: str = "#6F4E37"
    secondary_color: str = "#FAF8F5"
    accent_color: str = "#B08968"
    extra_config: Optional[Dict[str, Any]] = None

class SchoolSettingUpdate(BaseModel):
    timezone: Optional[str] = None
    currency_code: Optional[str] = None
    currency_symbol: Optional[str] = None
    date_format: Optional[str] = None
    language: Optional[str] = None
    school_start_time: Optional[str] = None
    school_end_time: Optional[str] = None
    working_days: Optional[List[str]] = None
    grading_system: Optional[str] = None
    min_attendance_percentage: Optional[int] = None
    fee_grace_period_days: Optional[int] = None
    late_fee_per_day: Optional[int] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None
    accent_color: Optional[str] = None
    extra_config: Optional[Dict[str, Any]] = None

class SchoolSettingOut(SchoolSettingBase):
    id: int
    school_id: int
    updated_at: datetime

    class Config:
        from_attributes = True

# Academic Year
class AcademicYearBase(BaseModel):
    name: str
    start_date: date
    end_date: date
    status: str = "Active"
    is_current: bool = False
    description: Optional[str] = None

class AcademicYearCreate(AcademicYearBase):
    pass

class AcademicYearUpdate(BaseModel):
    name: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None
    is_current: Optional[bool] = None
    description: Optional[str] = None

class AcademicYearStatusUpdate(BaseModel):
    status: str

class AcademicYearCurrentUpdate(BaseModel):
    is_current: bool = True

class AcademicYearOut(AcademicYearBase):
    id: int
    school_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# School
class SchoolBase(BaseModel):
    code: str
    name: str
    motto: Optional[str] = None
    logo_url: Optional[str] = None
    email: EmailStr
    phone: str
    alternate_phone: Optional[str] = None
    website: Optional[str] = None
    address: str
    city: str
    state: str
    country: str = "India"
    postal_code: str
    registration_number: Optional[str] = None
    affiliation_number: Optional[str] = None
    board: Optional[str] = "CBSE"

class SchoolCreate(SchoolBase):
    pass

class SchoolUpdate(BaseModel):
    name: Optional[str] = None
    motto: Optional[str] = None
    logo_url: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    alternate_phone: Optional[str] = None
    website: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    postal_code: Optional[str] = None
    registration_number: Optional[str] = None
    affiliation_number: Optional[str] = None
    board: Optional[str] = None

class SchoolOut(SchoolBase):
    id: int
    created_at: datetime
    settings: Optional[SchoolSettingOut] = None

    class Config:
        from_attributes = True
