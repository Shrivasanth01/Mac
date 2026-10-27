from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class Subject(Base, TimestampMixin):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False) # e.g. "Mathematics", "Physics", "English"
    code = Column(String(50), nullable=False, index=True) # e.g. "MATH-10", "ENG-01"
    type = Column(String(50), default="Theory") # Theory, Practical, Theory + Practical, core, elective, language
    category = Column(String(50), default="Core") # Core, Elective, Language, Vocational, Co-Curricular
    department = Column(String(100), default="Academics")
    credit_hours = Column(Integer, default=5)
    description = Column(Text, nullable=True)
    status = Column(String(20), default="Active", nullable=False) # Active, Inactive

    # Relationships
    class_subjects = relationship("ClassSubject", back_populates="subject", cascade="all, delete-orphan")
    teacher_allocations = relationship("TeacherSubjectAllocation", back_populates="subject", cascade="all, delete-orphan")
    timetable_entries = relationship("TimetableEntry", back_populates="subject")

    __table_args__ = (
        UniqueConstraint("school_id", "code", name="uq_school_subject_code"),
    )


class ClassSubject(Base, TimestampMixin):
    __tablename__ = "class_subjects"

    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True)
    is_compulsory = Column(Boolean, default=True)
    status = Column(String(20), default="Active", nullable=False) # Active, Inactive

    # Relationships
    class_obj = relationship("Class")
    subject = relationship("Subject", back_populates="class_subjects")
    teacher = relationship("Teacher")
    academic_year = relationship("AcademicYear")

    __table_args__ = (
        UniqueConstraint("class_id", "subject_id", name="uq_class_subject"),
    )


class TeacherSubjectAllocation(Base, TimestampMixin):
    __tablename__ = "teacher_subject_allocations"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True, index=True)
    status = Column(String(20), default="Active", nullable=False) # Active, Inactive

    # Relationships
    teacher = relationship("Teacher")
    subject = relationship("Subject", back_populates="teacher_allocations")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    academic_year = relationship("AcademicYear")

