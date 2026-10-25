from sqlalchemy import Column, Integer, String, Float, Boolean, Date, ForeignKey, DateTime, Text, JSON, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class Examination(Base):
    __tablename__ = "examinations"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False) # e.g., "Half-Yearly Examination 2026-27"
    exam_type = Column(String(50), nullable=False, default="Half-Yearly") # Unit Test, Quarterly, Half-Yearly, Final, Practical, Custom
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    description = Column(Text, nullable=True)
    is_published = Column(Boolean, default=False)
    published_at = Column(DateTime, nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    school = relationship("School")
    academic_year = relationship("AcademicYear")
    exam_subjects = relationship("ExamSubject", back_populates="examination", cascade="all, delete-orphan")
    report_cards = relationship("ReportCard", back_populates="examination", cascade="all, delete-orphan")


class ExamSubject(Base):
    __tablename__ = "exam_subjects"

    id = Column(Integer, primary_key=True, index=True)
    examination_id = Column(Integer, ForeignKey("examinations.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    exam_date = Column(Date, nullable=False)
    start_time = Column(String(20), nullable=False, default="09:00")
    end_time = Column(String(20), nullable=False, default="12:00")
    max_marks = Column(Float, nullable=False, default=100.0)
    pass_marks = Column(Float, nullable=False, default=33.0)
    room_number = Column(String(50), nullable=True)
    invigilator_id = Column(Integer, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    examination = relationship("Examination", back_populates="exam_subjects")
    class_obj = relationship("Class")
    subject = relationship("Subject")
    invigilator = relationship("Teacher")
    marks = relationship("Mark", back_populates="exam_subject", cascade="all, delete-orphan")


class Mark(Base):
    __tablename__ = "marks"

    id = Column(Integer, primary_key=True, index=True)
    exam_subject_id = Column(Integer, ForeignKey("exam_subjects.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    marks_obtained = Column(Float, nullable=True) # Null if absent
    is_absent = Column(Boolean, default=False)
    grade = Column(String(10), nullable=True) # A1, A2, B1, B2, C1, C2, D, E
    grade_point = Column(Float, nullable=True) # 10.0, 9.0, ... 0.0
    remarks = Column(String(255), nullable=True)
    entered_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("exam_subject_id", "student_id", name="uq_exam_subject_student_mark"),
    )

    # Relationships
    exam_subject = relationship("ExamSubject", back_populates="marks")
    student = relationship("Student")
    entered_by = relationship("User", foreign_keys=[entered_by_id])
    verified_by = relationship("User", foreign_keys=[verified_by_id])


class ReportCard(Base):
    __tablename__ = "report_cards"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    examination_id = Column(Integer, ForeignKey("examinations.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True)
    
    total_marks_obtained = Column(Float, nullable=False, default=0.0)
    total_max_marks = Column(Float, nullable=False, default=0.0)
    percentage = Column(Float, nullable=False, default=0.0)
    overall_grade = Column(String(10), nullable=False, default="D")
    overall_cgpa = Column(Float, nullable=False, default=0.0)
    
    attendance_percentage = Column(Float, nullable=True)
    class_rank = Column(Integer, nullable=True)
    teacher_remarks = Column(Text, nullable=True)
    principal_remarks = Column(Text, nullable=True)
    co_curricular_grades = Column(JSON, nullable=True) # e.g. {"Art Education": "A1", "Health & PE": "A", "Discipline": "A1"}
    promotion_status = Column(String(50), nullable=False, default="In Progress") # Promoted, Detained, In Progress
    is_published = Column(Boolean, default=False)
    published_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("examination_id", "student_id", name="uq_exam_student_report_card"),
    )

    # Relationships
    examination = relationship("Examination", back_populates="report_cards")
    student = relationship("Student")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
