from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey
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
    description = Column(String(255), nullable=True)

    # Relationships
    sections = relationship("Section", back_populates="class_obj", cascade="all, delete-orphan", order_by="Section.name")
    students = relationship("Student", back_populates="class_obj")
    admission_applications = relationship("AdmissionApplication", back_populates="target_class")


class Section(Base, TimestampMixin):
    __tablename__ = "sections"

    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(50), nullable=False) # e.g. "A", "B", "C"
    room_number = Column(String(50), nullable=True)
    capacity = Column(Integer, default=40, nullable=False)
    class_teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    class_obj = relationship("Class", back_populates="sections")
    class_teacher = relationship("Teacher", back_populates="mentored_sections", foreign_keys=[class_teacher_id])
    students = relationship("Student", back_populates="section_obj")
