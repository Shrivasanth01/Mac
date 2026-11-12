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
    exam_code = Column(String(50), nullable=True, index=True) # Unique exam code within school, e.g. "EXAM-2026-HY"
    exam_type = Column(String(50), nullable=False, default="Half-Yearly") # Unit Test, Monthly Test, Quarterly Examination, Half-Yearly Examination, Annual Examination, Practical Examination, Midterm Examination, Final Examination, Custom Examination
    status = Column(String(50), nullable=False, default="Draft") # Draft, Scheduled, In Progress, Completed, Results Processing, Published, Archived, Cancelled
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    marks_submission_deadline = Column(Date, nullable=True)
    marks_published_date = Column(Date, nullable=True)
    description = Column(Text, nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    applicable_class_ids = Column(JSON, nullable=True) # Optional JSON array of class IDs
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    is_published = Column(Boolean, default=False)
    published_at = Column(DateTime, nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    school = relationship("School")
    academic_year = relationship("AcademicYear")
    created_by = relationship("User", foreign_keys=[created_by_id])
    exam_subjects = relationship("ExamSubject", back_populates="examination", cascade="all, delete-orphan")
    report_cards = relationship("ReportCard", back_populates="examination", cascade="all, delete-orphan")
    registrations = relationship("ExaminationRegistration", back_populates="examination", cascade="all, delete-orphan")


class ExamSubject(Base):
    __tablename__ = "exam_subjects"

    id = Column(Integer, primary_key=True, index=True)
    examination_id = Column(Integer, ForeignKey("examinations.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    exam_date = Column(Date, nullable=False)
    start_time = Column(String(20), nullable=False, default="09:00")
    end_time = Column(String(20), nullable=False, default="12:00")
    
    # Detailed assessment components
    max_theory_marks = Column(Float, nullable=False, default=80.0)
    max_practical_marks = Column(Float, nullable=False, default=0.0)
    max_internal_marks = Column(Float, nullable=False, default=20.0)
    max_marks = Column(Float, nullable=False, default=100.0)
    pass_marks = Column(Float, nullable=False, default=33.0)
    
    is_compulsory = Column(Boolean, default=True)
    is_graded_only = Column(Boolean, default=False)
    contributes_to_total = Column(Boolean, default=True)
    instructions = Column(Text, nullable=True)

    room_number = Column(String(50), nullable=True)
    invigilator_id = Column(Integer, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    examination = relationship("Examination", back_populates="exam_subjects")
    class_obj = relationship("Class")
    section = relationship("Section")
    subject = relationship("Subject")
    invigilator = relationship("Teacher")
    marks = relationship("Mark", back_populates="exam_subject", cascade="all, delete-orphan")


class Mark(Base):
    __tablename__ = "marks"

    id = Column(Integer, primary_key=True, index=True)
    exam_subject_id = Column(Integer, ForeignKey("exam_subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Component breakdown
    theory_marks = Column(Float, nullable=True)
    practical_marks = Column(Float, nullable=True)
    internal_marks = Column(Float, nullable=True)
    marks_obtained = Column(Float, nullable=True) # Null if absent/exempt
    
    is_absent = Column(Boolean, default=False)
    is_exempt = Column(Boolean, default=False)
    grade = Column(String(10), nullable=True) # A1, A2, B1, B2, C1, C2, D, E, AB, EX
    grade_point = Column(Float, nullable=True) # 10.0, 9.0, ... 0.0
    remarks = Column(String(255), nullable=True)
    
    # Workflow status: Draft -> Submitted -> Under Review -> Approved -> Published
    status = Column(String(30), nullable=False, default="Draft")
    submitted_at = Column(DateTime, nullable=True)
    submitted_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    return_reason = Column(Text, nullable=True)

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
    submitted_by = relationship("User", foreign_keys=[submitted_by_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])


class GradingScale(Base):
    __tablename__ = "grading_scales"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False) # e.g. "CBSE Standard 9-Point Scale"
    code = Column(String(50), nullable=False) # e.g. "CBSE_9_POINT"
    scale_type = Column(String(50), nullable=False, default="Percentage") # Percentage, Marks, GPA
    description = Column(Text, nullable=True)
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    school = relationship("School")
    rules = relationship("GradingScaleRule", back_populates="grading_scale", cascade="all, delete-orphan", order_by="desc(GradingScaleRule.min_percentage)")


class GradingScaleRule(Base):
    __tablename__ = "grading_scale_rules"

    id = Column(Integer, primary_key=True, index=True)
    grading_scale_id = Column(Integer, ForeignKey("grading_scales.id", ondelete="CASCADE"), nullable=False)
    grade = Column(String(10), nullable=False) # e.g. "A1", "A+", "A"
    min_percentage = Column(Float, nullable=False) # e.g. 91.0
    max_percentage = Column(Float, nullable=False) # e.g. 100.0
    grade_point = Column(Float, nullable=False, default=0.0) # e.g. 10.0
    description = Column(String(100), nullable=True) # e.g. "Outstanding"
    is_passing = Column(Boolean, default=True)
    is_distinction = Column(Boolean, default=False)

    # Relationships
    grading_scale = relationship("GradingScale", back_populates="rules")


class ExaminationRegistration(Base):
    __tablename__ = "examination_registrations"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    examination_id = Column(Integer, ForeignKey("examinations.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True)
    
    is_eligible = Column(Boolean, default=True)
    ineligibility_reason = Column(Text, nullable=True)
    is_exempt = Column(Boolean, default=False)
    exception_approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    registered_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint("examination_id", "student_id", name="uq_exam_student_registration"),
    )

    # Relationships
    school = relationship("School")
    examination = relationship("Examination", back_populates="registrations")
    student = relationship("Student")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    exception_approved_by = relationship("User", foreign_keys=[exception_approved_by_id])


class ResultCorrectionRequest(Base):
    __tablename__ = "result_correction_requests"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    examination_id = Column(Integer, ForeignKey("examinations.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    mark_id = Column(Integer, ForeignKey("marks.id", ondelete="CASCADE"), nullable=False)
    report_card_id = Column(Integer, ForeignKey("report_cards.id", ondelete="CASCADE"), nullable=True)
    
    old_marks = Column(Float, nullable=True)
    new_marks = Column(Float, nullable=False)
    old_grade = Column(String(10), nullable=True)
    new_grade = Column(String(10), nullable=True)
    reason = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="Pending") # Pending, Approved, Rejected
    
    requested_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    requested_at = Column(DateTime, default=datetime.utcnow)
    reviewed_at = Column(DateTime, nullable=True)
    reviewer_comments = Column(Text, nullable=True)

    # Relationships
    school = relationship("School")
    examination = relationship("Examination")
    student = relationship("Student")
    subject = relationship("Subject")
    mark = relationship("Mark")
    report_card = relationship("ReportCard")
    requested_by = relationship("User", foreign_keys=[requested_by_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])


class ExaminationAuditLog(Base):
    __tablename__ = "examination_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    examination_id = Column(Integer, ForeignKey("examinations.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(100), nullable=False) # e.g. "EXAM_PUBLISHED", "MARKS_APPROVED", "RESULT_CORRECTED"
    actor_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    school = relationship("School")
    examination = relationship("Examination")
    actor = relationship("User")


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
