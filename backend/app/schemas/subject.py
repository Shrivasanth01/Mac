from pydantic import BaseModel, ConfigDict
from typing import Optional, List

class SubjectBase(BaseModel):
    name: str
    code: str
    type: str = "Theory" # Theory, Practical, Theory + Practical
    category: str = "Core" # Core, Elective, Language, Vocational, Co-Curricular
    department: str = "Academics"
    credit_hours: int = 5
    description: Optional[str] = None

class SubjectCreate(SubjectBase):
    pass

class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    type: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    credit_hours: Optional[int] = None
    description: Optional[str] = None

class SubjectOut(SubjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int

class ClassSubjectAssignRequest(BaseModel):
    class_id: int
    subject_id: int
    teacher_id: Optional[int] = None
    is_compulsory: bool = True

class ClassSubjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    class_id: int
    class_name: str
    subject_id: int
    subject_name: str
    subject_code: str
    teacher_id: Optional[int] = None
    teacher_name: Optional[str] = None
    is_compulsory: bool = True
