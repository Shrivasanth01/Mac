from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import date, datetime

class AdmissionApplicationBase(BaseModel):
    first_name: str
    applicant_middle_name: Optional[str] = None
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
    remarks: Optional[str] = None

class AdmissionApplicationCreate(AdmissionApplicationBase):
    pass

class AdmissionApplicationUpdate(BaseModel):
    first_name: Optional[str] = None
    applicant_middle_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    category: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    parent_name: Optional[str] = None
    parent_relationship: Optional[str] = None
    parent_phone: Optional[str] = None
    parent_email: Optional[EmailStr] = None
    parent_occupation: Optional[str] = None
    target_academic_year_id: Optional[int] = None
    target_class_id: Optional[int] = None
    previous_school: Optional[str] = None
    previous_class: Optional[str] = None
    previous_marks_percentage: Optional[float] = None
    stage: Optional[str] = None
    remarks: Optional[str] = None

class AdmissionStageUpdate(BaseModel):
    stage: str
    interview_date: Optional[datetime] = None
    assessment_score: Optional[float] = None
    reviewer_remarks: Optional[str] = None

class AdmissionStatusUpdate(BaseModel):
    status: str
    remarks: Optional[str] = None

class EnrollApplicantRequest(BaseModel):
    section_id: Optional[int] = None
    roll_number: Optional[int] = None
    admission_date: Optional[date] = None

class AdmissionDocumentCreate(BaseModel):
    document_type: str
    file_name: str
    file_path: Optional[str] = None
    file_url: Optional[str] = None
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    remarks: Optional[str] = None
    notes: Optional[str] = None

class AdmissionDocumentVerify(BaseModel):
    verification_status: str # Verified, Rejected
    remarks: Optional[str] = None

class AdmissionDocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    admission_id: int
    document_type: str
    file_name: str
    file_path: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    verification_status: str
    verified_by_id: Optional[int] = None
    verified_at: Optional[datetime] = None
    remarks: Optional[str] = None
    created_at: datetime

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
    documents: List[AdmissionDocumentOut] = []
