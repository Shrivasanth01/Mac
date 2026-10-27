from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime

class SubjectBase(BaseModel):
    name: str
    code: str
    type: str = "Theory" # Core, Elective, Practical, Language, Other, Theory, etc.
    category: str = "Core" # Core, Elective, Language, Vocational, Co-Curricular
    department: str = "Academics"
    credit_hours: int = 5
    description: Optional[str] = None
    status: str = "Active" # Active, Inactive

class SubjectCreate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    type: Optional[str] = "Theory"
    subject_type: Optional[str] = None
    category: Optional[str] = "Core"
    department: Optional[str] = "Academics"
    credit_hours: Optional[int] = 5
    description: Optional[str] = None
    status: Optional[str] = "Active"

class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    type: Optional[str] = None
    subject_type: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    credit_hours: Optional[int] = None
    description: Optional[str] = None
    status: Optional[str] = None

class SubjectStatusUpdate(BaseModel):
    status: str # Active, Inactive

class SubjectOut(SubjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    subject_type: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class ClassSubjectAssignRequest(BaseModel):
    class_id: int
    subject_id: int
    academic_year_id: Optional[int] = None
    teacher_id: Optional[int] = None
    is_compulsory: bool = True
    status: str = "Active"

class ClassSubjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    class_id: int
    class_name: str
    subject_id: int
    subject_name: str
    subject_code: str
    academic_year_id: Optional[int] = None
    teacher_id: Optional[int] = None
    teacher_name: Optional[str] = None
    is_compulsory: bool = True
    status: str = "Active"

class SubjectAllocationCreate(BaseModel):
    academic_year_id: int
    teacher_id: int
    subject_id: int
    class_id: int
    section_id: Optional[int] = None
    status: str = "Active"

class SubjectAllocationUpdate(BaseModel):
    teacher_id: Optional[int] = None
    status: Optional[str] = None
    section_id: Optional[int] = None

class SubjectAllocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    academic_year_name: Optional[str] = None
    teacher_id: int
    teacher_name: str
    teacher_code: Optional[str] = None
    subject_id: int
    subject_name: str
    subject_code: str
    class_id: int
    class_name: str
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None
