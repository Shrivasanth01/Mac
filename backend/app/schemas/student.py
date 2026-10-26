from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import date, datetime

class GuardianBase(BaseModel):
    first_name: str
    last_name: str
    relationship_type: str = "Father"
    phone: str
    alternate_phone: Optional[str] = None
    email: Optional[EmailStr] = None
    occupation: Optional[str] = None
    annual_income: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = "New Delhi"
    state: Optional[str] = "Delhi"
    postal_code: Optional[str] = "110075"
    emergency_contact: Optional[str] = None
    status: str = "Active"
    is_emergency_contact: bool = True
    is_authorized_pickup: bool = True

class GuardianCreate(GuardianBase):
    pass

class GuardianUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    relationship_type: Optional[str] = None
    phone: Optional[str] = None
    alternate_phone: Optional[str] = None
    email: Optional[EmailStr] = None
    occupation: Optional[str] = None
    annual_income: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    emergency_contact: Optional[str] = None
    status: Optional[str] = None
    is_emergency_contact: Optional[bool] = None
    is_authorized_pickup: Optional[bool] = None

class GuardianOut(GuardianBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: Optional[int] = 1
    full_name: str
    children_count: int = 0

class StudentGuardianLinkCreate(BaseModel):
    guardian_id: int
    is_primary: bool = False
    relationship_name: str = "Parent"

class StudentBase(BaseModel):
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    date_of_birth: date
    gender: str
    blood_group: Optional[str] = None
    nationality: str = "Indian"
    religion: Optional[str] = None
    mother_tongue: Optional[str] = None
    category: str = "General"
    primary_phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    email: Optional[EmailStr] = None
    address: str
    city: str = "New Delhi"
    state: str = "Delhi"
    postal_code: str = "110075"
    avatar_url: Optional[str] = None
    medical_notes: Optional[str] = None
    academic_year_id: int
    class_id: int
    section_id: Optional[int] = None
    roll_number: Optional[int] = None
    admission_date: date
    previous_school: Optional[str] = None
    status: str = "Active"

class StudentCreate(StudentBase):
    guardians: List[GuardianCreate] = []

class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    middle_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    religion: Optional[str] = None
    mother_tongue: Optional[str] = None
    category: Optional[str] = None
    primary_phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    avatar_url: Optional[str] = None
    medical_notes: Optional[str] = None
    class_id: Optional[int] = None
    section_id: Optional[int] = None
    roll_number: Optional[int] = None
    status: Optional[str] = None

class StudentStatusUpdate(BaseModel):
    status: str

class StudentOut(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: str
    admission_number: str
    full_name: str
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    academic_year_name: Optional[str] = None
    guardians: List[GuardianOut] = []
