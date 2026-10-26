from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import date

class TeacherBase(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: Optional[date] = None
    gender: Optional[str] = "Male"
    email: EmailStr
    phone: str
    designation: str = "Teacher"
    department: str = "Academics"
    qualification: Optional[str] = None
    experience_years: int = 0
    joining_date: date
    employment_status: str = "Active"
    avatar_url: Optional[str] = None
    address: Optional[str] = None
    specialization: Optional[str] = None

class TeacherCreate(TeacherBase):
    create_user_account: bool = True
    password: Optional[str] = "teacher123"

class TeacherUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    qualification: Optional[str] = None
    experience_years: Optional[int] = None
    employment_status: Optional[str] = None
    avatar_url: Optional[str] = None
    address: Optional[str] = None
    specialization: Optional[str] = None

class TeacherStatusUpdate(BaseModel):
    employment_status: str

class TeacherOut(TeacherBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    employee_id: str
    full_name: str
    mentored_classes: List[str] = []
