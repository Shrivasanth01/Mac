from sqlalchemy import Column, Integer, String, Text, Boolean, Date, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class Guardian(Base, TimestampMixin):
    __tablename__ = "guardians"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    relationship_type = Column(String(50), default="Parent") # Father, Mother, Legal Guardian, Local Guardian
    phone = Column(String(50), nullable=False)
    alternate_phone = Column(String(50), nullable=True)
    email = Column(String(255), nullable=True)
    occupation = Column(String(100), nullable=True)
    annual_income = Column(String(50), nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String(100), default="New Delhi", nullable=True)
    state = Column(String(100), default="Delhi", nullable=True)
    postal_code = Column(String(20), default="110075", nullable=True)
    emergency_contact = Column(String(50), nullable=True)
    status = Column(String(50), default="Active", nullable=False)
    is_emergency_contact = Column(Boolean, default=True)
    is_authorized_pickup = Column(Boolean, default=True)

    # Relationships
    user = relationship("User")
    student_links = relationship("StudentGuardian", back_populates="guardian", cascade="all, delete-orphan")

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()


class Student(Base, TimestampMixin):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, unique=True)
    
    student_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. "STU2026-0001"
    admission_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. "ADM-2026-8801"
    
    first_name = Column(String(100), nullable=False)
    middle_name = Column(String(100), nullable=True)
    last_name = Column(String(100), nullable=False)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False) # Male, Female, Other
    blood_group = Column(String(10), nullable=True) # A+, B+, O+, AB+, etc.
    nationality = Column(String(50), default="Indian")
    religion = Column(String(50), nullable=True)
    mother_tongue = Column(String(50), nullable=True)
    category = Column(String(50), default="General") # General, OBC, SC, ST, EWS
    
    # Contact & Residential
    primary_phone = Column(String(50), nullable=True)
    emergency_contact = Column(String(50), nullable=True)
    email = Column(String(255), nullable=True)
    address = Column(Text, nullable=False)
    city = Column(String(100), default="New Delhi")
    state = Column(String(100), default="Delhi")
    postal_code = Column(String(20), default="110075")
    avatar_url = Column(String(500), nullable=True)
    medical_notes = Column(Text, nullable=True)

    # Academic Placement
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="RESTRICT"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="RESTRICT"), nullable=False, index=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True, index=True)
    roll_number = Column(Integer, nullable=True)
    admission_date = Column(Date, nullable=False)
    previous_school = Column(String(255), nullable=True)
    
    # Lifecycle status: Enquiry, Applied, Admitted, Active, Promoted, Transferred, Withdrawn, Graduated, Alumni
    status = Column(String(50), default="Active", nullable=False, index=True)

    # Relationships
    user = relationship("User")
    class_obj = relationship("Class", back_populates="students")
    section_obj = relationship("Section", back_populates="students")
    academic_year = relationship("AcademicYear")
    guardian_links = relationship("StudentGuardian", back_populates="student", cascade="all, delete-orphan")
    admission_application = relationship("AdmissionApplication", back_populates="student", uselist=False)
    enrollments = relationship("StudentEnrollment", back_populates="student", cascade="all, delete-orphan", order_by="StudentEnrollment.enrollment_date.desc()")

    @property
    def full_name(self) -> str:
        if self.middle_name:
            return f"{self.first_name} {self.middle_name} {self.last_name}".strip()
        return f"{self.first_name} {self.last_name}".strip()


class StudentGuardian(Base, TimestampMixin):
    __tablename__ = "student_guardians"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    guardian_id = Column(Integer, ForeignKey("guardians.id", ondelete="CASCADE"), nullable=False, index=True)
    is_primary = Column(Boolean, default=False)
    relationship_name = Column(String(50), default="Parent")

    student = relationship("Student", back_populates="guardian_links")
    guardian = relationship("Guardian", back_populates="student_links")

    __table_args__ = (
        UniqueConstraint("student_id", "guardian_id", name="uq_student_guardian"),
    )
