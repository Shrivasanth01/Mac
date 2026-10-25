from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional
from datetime import date, datetime

class AdmissionApplicationBase(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    blood_group: Optional[str] = None
    nationality: str = "Indian"
    category: str = "General"
    address: str
    city: str = "New Delhi"
    state: str = "Delhi"
    postal_code: str = "110075"
    
    parent_name: str
    parent_relationship: str = "Father"
    parent_phone: str
    parent_email: Optional[EmailStr] = None
    parent_occupation: Optional[str] = None
    
    target_academic_year_id: int
    target_class_id: int
    previous_school: Optional[str] = None
    previous_class: Optional[str] = None
    previous_marks_percentage: Optional[float] = None
    stage: str = "Applied"

class AdmissionApplicationCreate(AdmissionApplicationBase):
    pass

class AdmissionStageUpdate(BaseModel):
    stage: str
    interview_date: Optional[datetime] = None
    assessment_score: Optional[float] = None
    reviewer_remarks: Optional[str] = None

class EnrollApplicantRequest(BaseModel):
    section_id: Optional[int] = None
    roll_number: Optional[int] = None
    admission_date: Optional[date] = None

class AdmissionApplicationOut(AdmissionApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    application_number: str
    applicant_full_name: str
    target_class_name: Optional[str] = None
    target_academic_year_name: Optional[str] = None
    interview_date: Optional[datetime] = None
    assessment_score: Optional[float] = None
    reviewer_remarks: Optional[str] = None
    student_id: Optional[int] = None
    created_at: datetime
