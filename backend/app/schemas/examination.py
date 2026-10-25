from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import date, datetime

class ExaminationBase(BaseModel):
    name: str
    exam_type: str = "Half-Yearly" # Unit Test, Quarterly, Half-Yearly, Final, Practical, Custom
    start_date: date
    end_date: date
    description: Optional[str] = None

class ExaminationCreate(ExaminationBase):
    academic_year_id: Optional[int] = None

class ExaminationOut(ExaminationBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    is_published: bool
    published_at: Optional[datetime] = None
    created_at: datetime
    subject_count: int = 0


class ExamSubjectBase(BaseModel):
    class_id: int
    subject_id: int
    exam_date: date
    start_time: str = "09:00"
    end_time: str = "12:00"
    max_marks: float = 100.0
    pass_marks: float = 33.0
    room_number: Optional[str] = "Examination Hall 1"
    invigilator_id: Optional[int] = None

class ExamSubjectCreate(ExamSubjectBase):
    pass

class ExamSubjectOut(ExamSubjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    examination_id: int
    class_name: Optional[str] = None
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    invigilator_name: Optional[str] = None


class MarkEntryItem(BaseModel):
    student_id: int
    marks_obtained: Optional[float] = None
    is_absent: bool = False
    remarks: Optional[str] = None

class BulkMarksEntryRequest(BaseModel):
    records: List[MarkEntryItem]


class StudentMarkItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: int
    student_code: str
    full_name: str
    roll_number: Optional[int] = None
    marks_obtained: Optional[float] = None
    is_absent: bool = False
    grade: Optional[str] = None
    grade_point: Optional[float] = None
    remarks: Optional[str] = None


class ExamSubjectMarksSheetOut(BaseModel):
    exam_subject_id: int
    examination_id: int
    exam_name: str
    class_id: int
    class_name: str
    subject_id: int
    subject_name: str
    subject_code: str
    max_marks: float
    pass_marks: float
    records: List[StudentMarkItem]


class ReportCardSubjectItem(BaseModel):
    subject_name: str
    subject_code: str
    max_marks: float
    pass_marks: float
    marks_obtained: Optional[float] = None
    is_absent: bool = False
    grade: str
    grade_point: float


class ReportCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    examination_id: int
    exam_name: str
    academic_year: str
    student_id: int
    student_name: str
    student_code: str
    admission_number: str
    roll_number: Optional[int] = None
    class_name: str
    section_name: Optional[str] = None
    date_of_birth: Optional[str] = None
    
    total_marks_obtained: float
    total_max_marks: float
    percentage: float
    overall_grade: str
    overall_cgpa: float
    
    attendance_percentage: Optional[float] = None
    class_rank: Optional[int] = None
    teacher_remarks: Optional[str] = None
    principal_remarks: Optional[str] = None
    co_curricular_grades: Optional[Dict[str, str]] = None
    promotion_status: str
    is_published: bool
    published_at: Optional[datetime] = None
    created_at: datetime
    subjects: List[ReportCardSubjectItem] = []


class GenerateReportCardsRequest(BaseModel):
    class_id: int
    section_id: int
    teacher_remarks: Optional[str] = "Exhibits sincere dedication to academics and active classroom participation."
    principal_remarks: Optional[str] = "Promoted with distinction. Commendable academic performance."
