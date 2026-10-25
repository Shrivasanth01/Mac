from sqlalchemy import Column, Integer, String, Text, Boolean, Date, DateTime, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class AdmissionApplication(Base, TimestampMixin):
    __tablename__ = "admission_applications"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    target_academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="RESTRICT"), nullable=False)
    target_class_id = Column(Integer, ForeignKey("classes.id", ondelete="RESTRICT"), nullable=False)
    
    # Application identifiers
    application_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. "ADM-2026-0089"
    
    # Applicant details
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    blood_group = Column(String(10), nullable=True)
    nationality = Column(String(50), default="Indian")
    category = Column(String(50), default="General")
    address = Column(Text, nullable=False)
    city = Column(String(100), default="New Delhi")
    state = Column(String(100), default="Delhi")
    postal_code = Column(String(20), default="110075")
    
    # Parent / Guardian Info
    parent_name = Column(String(100), nullable=False)
    parent_relationship = Column(String(50), default="Father")
    parent_phone = Column(String(50), nullable=False)
    parent_email = Column(String(255), nullable=True)
    parent_occupation = Column(String(100), nullable=True)
    
    # Prior Academics
    previous_school = Column(String(255), nullable=True)
    previous_class = Column(String(50), nullable=True)
    previous_marks_percentage = Column(Float, nullable=True)
    
    # Pipeline Stage:
    # "Enquiry", "Applied", "Under Review", "Interview Scheduled", "Assessment Passed", "Selected", "Waitlisted", "Admission Confirmed", "Enrolled", "Rejected"
    stage = Column(String(50), default="Applied", nullable=False, index=True)
    
    interview_date = Column(DateTime, nullable=True)
    assessment_score = Column(Float, nullable=True) # e.g. 88.5
    reviewer_remarks = Column(Text, nullable=True)
    
    # Link to final Student record once enrolled (prevents duplicate students)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="SET NULL"), nullable=True, unique=True)

    # Relationships
    target_academic_year = relationship("AcademicYear")
    target_class = relationship("Class", back_populates="admission_applications")
    student = relationship("Student", back_populates="admission_application")

    @property
    def applicant_full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()
