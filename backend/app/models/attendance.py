from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class StudentAttendance(Base, TimestampMixin):
    __tablename__ = "student_attendance"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="CASCADE"), nullable=False, index=True)
    
    date = Column(Date, nullable=False, index=True)
    status = Column(String(20), default="Present", nullable=False) # Present, Absent, Late, Half-Day, Leave
    remarks = Column(String(255), nullable=True)
    marked_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    student = relationship("Student")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    marked_by = relationship("User")

    __table_args__ = (
        UniqueConstraint("student_id", "date", name="uq_student_date_attendance"),
    )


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
