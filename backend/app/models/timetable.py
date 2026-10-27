from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class TimetablePeriod(Base, TimestampMixin):
    __tablename__ = "timetable_periods"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    period_number = Column(Integer, nullable=False) # 0 for Assembly, 1..8 for periods
    name = Column(String(50), nullable=False) # "Assembly", "Period 1", "Lunch Break"
    start_time = Column(String(10), nullable=False) # "08:00"
    end_time = Column(String(10), nullable=False) # "08:45"
    is_break = Column(Boolean, default=False)
    order_index = Column(Integer, default=1)

    # Relationships
    entries = relationship("TimetableEntry", back_populates="period", cascade="all, delete-orphan")


class TimetableEntry(Base, TimestampMixin):
    __tablename__ = "timetable_entries"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="CASCADE"), nullable=False, index=True)
    
    day_of_week = Column(String(20), nullable=False, index=True) # Monday, Tuesday, Wednesday, Thursday, Friday, Saturday
    period_id = Column(Integer, ForeignKey("timetable_periods.id", ondelete="CASCADE"), nullable=False, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    room_number = Column(String(50), nullable=True)
    timetable_type = Column(String(50), default="Regular", nullable=False) # Regular, Exam, Practical, Special
    is_published = Column(Boolean, default=True, nullable=False)
    status = Column(String(20), default="Published", nullable=False) # Draft, Published

    # Relationships
    period = relationship("TimetablePeriod", back_populates="entries")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    subject = relationship("Subject", back_populates="timetable_entries")
    teacher = relationship("Teacher")

    __table_args__ = (
        # Prevent Section Conflict: A section cannot have 2 classes at the same period on the same day
        UniqueConstraint("section_id", "day_of_week", "period_id", name="uq_section_day_period"),
        # Prevent Teacher Conflict: A teacher cannot teach in 2 sections at the same period on the same day
        UniqueConstraint("teacher_id", "day_of_week", "period_id", name="uq_teacher_day_period"),
    )


class TimetablePublicationHistory(Base, TimestampMixin):
    __tablename__ = "timetable_publication_history"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="CASCADE"), nullable=False)
    action = Column(String(50), nullable=False) # Published, Unpublished, Draft Saved
    published_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    notes = Column(String(255), nullable=True)

    # Relationships
    published_by = relationship("User")
    class_obj = relationship("Class")
    section_obj = relationship("Section")

