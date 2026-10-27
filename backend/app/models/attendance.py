from sqlalchemy import Column, Integer, String, Text, Date, DateTime, Boolean, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base
from app.models.base import TimestampMixin

class StudentAttendance(Base, TimestampMixin):
    __tablename__ = "student_attendance"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True, index=True)
    
    date = Column(Date, nullable=False, index=True)
    status = Column(String(20), default="Present", nullable=False) # Present, Absent, Late, Excused, Half Day, Leave
    remarks = Column(String(255), nullable=True)
    marked_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    is_finalized = Column(Boolean, default=False, nullable=False)
    finalized_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    finalized_at = Column(DateTime, nullable=True)

    # Relationships
    student = relationship("Student")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    marked_by = relationship("User", foreign_keys=[marked_by_id])
    finalized_by = relationship("User", foreign_keys=[finalized_by_id])
    corrections = relationship("AttendanceCorrectionHistory", back_populates="attendance", cascade="all, delete-orphan", order_by="desc(AttendanceCorrectionHistory.created_at)")

    __table_args__ = (
        UniqueConstraint("student_id", "date", name="uq_student_date_attendance"),
    )


class AttendanceCorrectionHistory(Base):
    __tablename__ = "attendance_correction_history"

    id = Column(Integer, primary_key=True, index=True)
    attendance_id = Column(Integer, ForeignKey("student_attendance.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_status = Column(String(20), nullable=False)
    new_status = Column(String(20), nullable=False)
    reason = Column(String(255), nullable=False)
    updated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    attendance = relationship("StudentAttendance", back_populates="corrections")
    updated_by = relationship("User")


class AttendanceAlert(Base, TimestampMixin):
    __tablename__ = "attendance_alerts"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="SET NULL"), nullable=True, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="CASCADE"), nullable=False)
    
    consecutive_absences = Column(Integer, default=3, nullable=False)
    last_attendance_date = Column(Date, nullable=False)
    status = Column(String(20), default="Pending", nullable=False) # Pending, Acknowledged, Resolved
    notes = Column(Text, nullable=True)
    
    acknowledged_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    # Relationships
    student = relationship("Student")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    acknowledged_by = relationship("User", foreign_keys=[acknowledged_by_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_id])


class AttendanceSetting(Base, TimestampMixin):
    __tablename__ = "attendance_settings"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    consecutive_absence_threshold = Column(Integer, default=3, nullable=False)
    min_attendance_percentage = Column(Integer, default=75, nullable=False)
    exclude_excused_from_denominator = Column(Boolean, default=False, nullable=False)



class StaffAttendance(Base, TimestampMixin):
    __tablename__ = "staff_attendance"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    
    date = Column(Date, nullable=False, index=True)
    status = Column(String(20), default="Present", nullable=False) # Present, Absent, Late, Half-Day, Leave
    check_in_time = Column(String(10), nullable=True)
    check_out_time = Column(String(10), nullable=True)
    remarks = Column(String(255), nullable=True)
    marked_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    marked_by = relationship("User", foreign_keys=[marked_by_id])

    __table_args__ = (
        UniqueConstraint("user_id", "date", name="uq_staff_date_attendance"),
    )
