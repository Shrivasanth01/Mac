from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional, List, Dict, Any
from datetime import date, datetime

# --- Examination Schemas ---
class ExaminationBase(BaseModel):
    name: str
    exam_code: Optional[str] = None
    exam_type: str = "Half-Yearly" # Unit Test, Monthly Test, Quarterly Examination, Half-Yearly Examination, Annual Examination, Practical Examination, Midterm Examination, Final Examination, Custom Examination
    start_date: date
    end_date: date
    marks_submission_deadline: Optional[date] = None
    marks_published_date: Optional[date] = None
    description: Optional[str] = None
    applicable_class_ids: Optional[List[int]] = None


class ExaminationCreate(ExaminationBase):
    academic_year_id: Optional[int] = None


class ExaminationUpdate(BaseModel):
    name: Optional[str] = None
    exam_code: Optional[str] = None
    exam_type: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    marks_submission_deadline: Optional[date] = None
    marks_published_date: Optional[date] = None
    description: Optional[str] = None
    applicable_class_ids: Optional[List[int]] = None


class ExaminationStatusUpdate(BaseModel):
    status: str # Draft, Scheduled, In Progress, Completed, Results Processing, Published, Archived, Cancelled
    cancellation_reason: Optional[str] = None


class ExaminationOut(ExaminationBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    academic_year_name: Optional[str] = None
    status: str = "Draft"
    cancellation_reason: Optional[str] = None
    is_published: bool
    published_at: Optional[datetime] = None
    created_at: datetime
    subject_count: int = 0
    total_registered_students: int = 0


# --- Exam Subject & Scheduling Schemas ---
class ExamSubjectBase(BaseModel):
    class_id: int
    section_id: Optional[int] = None
    subject_id: int
    exam_date: date
    start_time: str = "09:00"
    end_time: str = "12:00"
    max_theory_marks: Optional[float] = None
    max_practical_marks: Optional[float] = None
    max_internal_marks: Optional[float] = None
    max_marks: float = 100.0
    pass_marks: float = 33.0
    is_compulsory: bool = True
    is_graded_only: bool = False
    contributes_to_total: bool = True
    instructions: Optional[str] = None
    room_number: Optional[str] = "Examination Hall 1"
    invigilator_id: Optional[int] = None


class ExamSubjectCreate(ExamSubjectBase):
    examination_id: Optional[int] = None


class ExamSubjectUpdate(BaseModel):
    exam_date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    max_theory_marks: Optional[float] = None
    max_practical_marks: Optional[float] = None
    max_internal_marks: Optional[float] = None
    max_marks: Optional[float] = None
    pass_marks: Optional[float] = None
    is_compulsory: Optional[bool] = None
    is_graded_only: Optional[bool] = None
    contributes_to_total: Optional[bool] = None
    instructions: Optional[str] = None
    room_number: Optional[str] = None
    invigilator_id: Optional[int] = None


class ExamSubjectOut(ExamSubjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    examination_id: int
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    invigilator_name: Optional[str] = None


class ScheduleConflictCheckRequest(BaseModel):
    examination_id: int
    exam_date: date
    start_time: str
    end_time: str
    room_number: Optional[str] = None
    invigilator_id: Optional[int] = None
    class_id: int
    section_id: Optional[int] = None
    exclude_schedule_id: Optional[int] = None


class ScheduleConflictCheckResult(BaseModel):
    has_conflict: bool
    conflicts: List[str] = []


# --- Student Eligibility Schemas ---
class StudentEligibilityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    registration_id: Optional[int] = None
    student_id: int
    student_code: str
    full_name: str
    admission_number: str
    class_id: int
    class_name: str
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    roll_number: Optional[int] = None
    attendance_percentage: float = 100.0
    is_eligible: bool = True
    ineligibility_reason: Optional[str] = None
    is_exempt: bool = False


class StudentEligibilityUpdateRequest(BaseModel):
    student_ids: List[int]
    is_eligible: bool = True
    ineligibility_reason: Optional[str] = None
    is_exempt: bool = False


# --- Marks Entry & Workflow Schemas ---
class MarkEntryItem(BaseModel):
    student_id: int
    theory_marks: Optional[float] = None
    practical_marks: Optional[float] = None
    internal_marks: Optional[float] = None
    marks_obtained: Optional[float] = None
    is_absent: bool = False
    is_exempt: bool = False
    remarks: Optional[str] = None


class BulkMarksEntryRequest(BaseModel):
    records: List[MarkEntryItem]
    submit_for_review: bool = False


class StudentMarkItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: Optional[int] = None
    student_id: int
    student_code: str
    full_name: str
    roll_number: Optional[int] = None
    theory_marks: Optional[float] = None
    practical_marks: Optional[float] = None
    internal_marks: Optional[float] = None
    marks_obtained: Optional[float] = None
    is_absent: bool = False
    is_exempt: bool = False
    grade: Optional[str] = None
    grade_point: Optional[float] = None
    remarks: Optional[str] = None
    status: str = "Draft"
    return_reason: Optional[str] = None


class ExamSubjectMarksSheetOut(BaseModel):
    exam_subject_id: int
    examination_id: int
    exam_name: str
    class_id: int
    class_name: str
    section_id: Optional[int] = None
    section_name: Optional[str] = None
    subject_id: int
    subject_name: str
    subject_code: str
    max_theory_marks: float = 80.0
    max_practical_marks: float = 0.0
    max_internal_marks: float = 20.0
    max_marks: float = 100.0
    pass_marks: float = 33.0
    submission_status: str = "Draft"
    records: List[StudentMarkItem]


class MarksSubmitRequest(BaseModel):
    exam_subject_id: int
    comments: Optional[str] = None


class MarksReturnRequest(BaseModel):
    reason: str


class MarksApproveRequest(BaseModel):
    comments: Optional[str] = None


# --- Grading Scale Schemas ---
class GradingScaleRuleBase(BaseModel):
    grade: str
    min_percentage: float
    max_percentage: float
    grade_point: float = 0.0
    description: Optional[str] = None
    is_passing: bool = True
    is_distinction: bool = False


class GradingScaleRuleOut(GradingScaleRuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    grading_scale_id: int


class GradingScaleCreate(BaseModel):
    name: str
    code: str
    scale_type: str = "Percentage"
    description: Optional[str] = None
    is_default: bool = False
    rules: List[GradingScaleRuleBase] = []


class GradingScaleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    name: str
    code: str
    scale_type: str
    description: Optional[str] = None
    is_default: bool
    created_at: datetime
    rules: List[GradingScaleRuleOut] = []


# --- Report Cards & Calculation Schemas ---
class ReportCardSubjectItem(BaseModel):
    subject_name: str
    subject_code: str
    max_theory_marks: Optional[float] = None
    theory_marks_obtained: Optional[float] = None
    max_practical_marks: Optional[float] = None
    practical_marks_obtained: Optional[float] = None
    max_internal_marks: Optional[float] = None
    internal_marks_obtained: Optional[float] = None
    max_marks: float
    pass_marks: float
    marks_obtained: Optional[float] = None
    is_absent: bool = False
    is_exempt: bool = False
    grade: str
    grade_point: float
    result: str = "Pass" # Pass, Fail, Exempt, Absent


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
    section_id: Optional[int] = None
    grading_scale_id: Optional[int] = None
    teacher_remarks: Optional[str] = "Exhibits sincere dedication to academics and active classroom participation."
    principal_remarks: Optional[str] = "Promoted with distinction. Commendable academic performance."


class ResultCorrectionRequestCreate(BaseModel):
    mark_id: int
    new_marks: float
    reason: str


class ResultCorrectionReviewRequest(BaseModel):
    action: str # "Approve" or "Reject"
    comments: Optional[str] = None


class ResultCorrectionRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    examination_id: int
    exam_name: str
    student_id: int
    student_name: str
    subject_name: str
    old_marks: Optional[float] = None
    new_marks: float
    old_grade: Optional[str] = None
    new_grade: Optional[str] = None
    reason: str
    status: str
    requested_by_name: Optional[str] = None
    approved_by_name: Optional[str] = None
    requested_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewer_comments: Optional[str] = None


# --- Analytics Schemas ---
class SubjectAverageItem(BaseModel):
    subject_id: int
    subject_name: str
    subject_code: str
    average_percentage: float
    highest_marks: float
    lowest_marks: float
    pass_count: int
    fail_count: int


class ClassPerformanceItem(BaseModel):
    class_id: int
    class_name: str
    student_count: int
    pass_count: int
    fail_count: int
    pass_percentage: float
    average_percentage: float


class StudentSupportItem(BaseModel):
    student_id: int
    student_name: str
    class_name: str
    admission_number: str
    percentage: float
    failed_subjects: List[str] = []


class ExaminationAnalyticsOut(BaseModel):
    total_eligible: int
    total_assessed: int
    passed_count: int
    failed_count: int
    pass_percentage: float
    average_percentage: float
    highest_score: float
    lowest_score: float
    grade_distribution: Dict[str, int]
    subject_averages: List[SubjectAverageItem] = []
    class_performance: List[ClassPerformanceItem] = []
    students_requiring_support: List[StudentSupportItem] = []
