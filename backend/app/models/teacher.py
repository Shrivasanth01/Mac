from sqlalchemy import Column, Integer, String, Text, Boolean, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class Teacher(Base, TimestampMixin):
    __tablename__ = "teachers"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, unique=True)
    
    employee_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. "EMP-TCH-001"
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(20), default="Male", nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone = Column(String(50), nullable=False)
    designation = Column(String(100), default="Teacher") # PGT Mathematics, TGT Science, Primary Teacher
    department = Column(String(100), default="Academics") # Science, Mathematics, Humanities, Languages
    qualification = Column(String(255), nullable=True) # M.Sc, B.Ed
    experience_years = Column(Integer, default=0)
    joining_date = Column(Date, nullable=False)
    employment_status = Column(String(50), default="Active") # Active, Probation, On Leave, Resigned
    avatar_url = Column(String(500), nullable=True)
    address = Column(Text, nullable=True)
    specialization = Column(String(255), nullable=True)

    # Relationships
    user = relationship("User")
    mentored_sections = relationship("Section", back_populates="class_teacher")

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    @property
    def status(self) -> str:
        return self.employment_status or "Active"

    @property
    def teacher_id(self) -> str:
        return self.employee_id

