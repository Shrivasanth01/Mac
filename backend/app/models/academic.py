from sqlalchemy import Column, Integer, String, Text, Boolean, Date, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class Class(Base, TimestampMixin):
    __tablename__ = "classes"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False) # e.g. "Class 1", "Class 10"
    code = Column(String(50), nullable=False) # e.g. "CLS-10"
    stage = Column(String(50), default="Secondary") # Primary, Middle, Secondary, Senior Secondary
    order_index = Column(Integer, default=1)
    display_order = Column(Integer, default=1)
    status = Column(String(50), default="Active", nullable=False) # Active, Inactive
    description = Column(String(255), nullable=True)

    # Relationships
    sections = relationship("Section", back_populates="class_obj", cascade="all, delete-orphan", order_by="Section.name")
    students = relationship("Student", back_populates="class_obj")
    admission_applications = relationship("AdmissionApplication", back_populates="target_class")
    enrollments = relationship("StudentEnrollment", back_populates="class_obj")


class Section(Base, TimestampMixin):
    __tablename__ = "sections"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, default=1, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(50), nullable=False) # e.g. "A", "B", "C"
    room_number = Column(String(50), nullable=True)
    capacity = Column(Integer, default=40, nullable=False)
    class_teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(50), default="Active", nullable=False) # Active, Inactive

    # Relationships
    class_obj = relationship("Class", back_populates="sections")
    class_teacher = relationship("Teacher", back_populates="mentored_sections", foreign_keys=[class_teacher_id])
    students = relationship("Student", back_populates="section_obj")
    enrollments = relationship("StudentEnrollment", back_populates="section_obj")

    __table_args__ = (
        UniqueConstraint("class_id", "name", name="uq_class_section_name"),
    )


class StudentEnrollment(Base, TimestampMixin):
    __tablename__ = "student_enrollments"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="RESTRICT"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="RESTRICT"), nullable=False, index=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True, index=True)
    roll_number = Column(Integer, nullable=True)
    enrollment_date = Column(Date, nullable=False)
    status = Column(String(50), default="Active", nullable=False) # Active, Completed, Promoted, Transferred, Withdrawn
    previous_class = Column(String(50), nullable=True)
    remarks = Column(Text, nullable=True)

    # Relationships
    student = relationship("Student", back_populates="enrollments")
    academic_year = relationship("AcademicYear")
    class_obj = relationship("Class", back_populates="enrollments")
    section_obj = relationship("Section", back_populates="enrollments")

    __table_args__ = (
        UniqueConstraint("student_id", "academic_year_id", name="uq_student_academic_year_enrollment"),
    )
