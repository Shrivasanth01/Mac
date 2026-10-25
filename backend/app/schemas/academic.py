from pydantic import BaseModel, ConfigDict
from typing import Optional, List

class SectionBase(BaseModel):
    name: str
    room_number: Optional[str] = None
    capacity: int = 40
    class_teacher_id: Optional[int] = None

class SectionCreate(SectionBase):
    class_id: int

class SectionUpdate(BaseModel):
    name: Optional[str] = None
    room_number: Optional[str] = None
    capacity: Optional[int] = None
    class_teacher_id: Optional[int] = None

class SectionOut(SectionBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    class_id: int
    class_teacher_name: Optional[str] = None
    student_count: int = 0

class ClassBase(BaseModel):
    name: str
    code: str
    stage: str = "Secondary"
    order_index: int = 1
    description: Optional[str] = None

class ClassCreate(ClassBase):
    pass

class ClassUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    stage: Optional[str] = None
    order_index: Optional[int] = None
    description: Optional[str] = None

class ClassOut(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    sections: List[SectionOut] = []
    total_students: int = 0
