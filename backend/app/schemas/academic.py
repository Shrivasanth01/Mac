from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import date, datetime

class SectionBase(BaseModel):
    name: str
    room_number: Optional[str] = None
    capacity: int = 40
    class_teacher_id: Optional[int] = None
    status: str = "Active"

class SectionCreate(SectionBase):
    class_id: int
    school_id: Optional[int] = None

class SectionUpdate(BaseModel):
    name: Optional[str] = None
    room_number: Optional[str] = None
    capacity: Optional[int] = None
    class_teacher_id: Optional[int] = None
    status: Optional[str] = None

class SectionStatusUpdate(BaseModel):
    status: str

class SectionClassTeacherUpdate(BaseModel):
    class_teacher_id: Optional[int] = None

class SectionOut(SectionBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    class_id: int
    school_id: Optional[int] = 1
    class_teacher_name: Optional[str] = None
    student_count: int = 0

class ClassBase(BaseModel):
    name: str
    code: str
    stage: str = "Secondary"
    order_index: int = 1
    display_order: Optional[int] = 1
    status: str = "Active"
    description: Optional[str] = None

class ClassCreate(ClassBase):
    pass

class ClassUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    stage: Optional[str] = None
    order_index: Optional[int] = None
    display_order: Optional[int] = None
    status: Optional[str] = None
    description: Optional[str] = None

class ClassStatusUpdate(BaseModel):
    status: str

class ClassOut(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    sections: List[SectionOut] = []
    total_students: int = 0

# Enrollment schemas
class EnrollmentCreate(BaseModel):
    student_id: int
    academic_year_id: int
    class_id: int
    section_id: Optional[int] = None
    roll_number: Optional[int] = None
    enrollment_date: Optional[date] = None
    previous_class: Optional[str] = None
    remarks: Optional[str] = None

class EnrollmentUpdate(BaseModel):
    class_id: Optional[int] = None
    section_id: Optional[int] = None
    roll_number: Optional[int] = None
    status: Optional[str] = None
    remarks: Optional[str] = None

class EnrollmentTransfer(BaseModel):
    target_section_id: Optional[int] = None
    section_id: Optional[int] = None
    target_class_id: Optional[int] = None
    class_id: Optional[int] = None
    new_roll_number: Optional[int] = None
    roll_number: Optional[int] = None
    remarks: Optional[str] = None

class EnrollmentStatusUpdate(BaseModel):
    status: str

class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    student_name: Optional[str] = None
    admission_number: Optional[str] = None
    academic_year_id: int
    academic_year_name: Optional[str] = None
    class_id: int
    class_name: Optional[str] = None
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    roll_number: Optional[int] = None
    enrollment_date: date
    status: str
    previous_class: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime
