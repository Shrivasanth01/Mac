from sqlalchemy import Column, Integer, String, Text, Boolean, Date, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin

class School(Base, TimestampMixin):
    __tablename__ = "schools"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    motto = Column(String(255), nullable=True)
    logo_url = Column(String(500), nullable=True)
    
    # Contact & Location
    email = Column(String(255), nullable=False)
    phone = Column(String(50), nullable=False)
    alternate_phone = Column(String(50), nullable=True)
    website = Column(String(255), nullable=True)
    address = Column(Text, nullable=False)
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    country = Column(String(100), default="India", nullable=False)
    postal_code = Column(String(20), nullable=False)
    
    # Legal & Affiliation
    registration_number = Column(String(100), nullable=True)
    affiliation_number = Column(String(100), nullable=True)
    board = Column(String(50), default="CBSE", nullable=True) # CBSE, ICSE, State, IB, Cambridge
    
    # Relationships
    settings = relationship("SchoolSetting", back_populates="school", uselist=False, cascade="all, delete-orphan")
    academic_years = relationship("AcademicYear", back_populates="school", cascade="all, delete-orphan")
    users = relationship("User", back_populates="school")


class SchoolSetting(Base, TimestampMixin):
    __tablename__ = "school_settings"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), unique=True, nullable=False)
    
    # Locale & Regional
    timezone = Column(String(50), default="Asia/Kolkata", nullable=False)
    currency_code = Column(String(10), default="INR", nullable=False)
    currency_symbol = Column(String(10), default="₹", nullable=False)
    date_format = Column(String(20), default="DD/MM/YYYY", nullable=False)
    language = Column(String(20), default="en", nullable=False)
    
    # Schedule & Timings
    school_start_time = Column(String(10), default="08:00", nullable=False)
    school_end_time = Column(String(10), default="14:30", nullable=False)
    working_days = Column(JSON, default=lambda: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"])
    
    # Academic & Grading
    grading_system = Column(String(50), default="CBSE_9_POINT", nullable=False) # CBSE_9_POINT, PERCENTAGE, GPA_4
    min_attendance_percentage = Column(Integer, default=75, nullable=False)
    
    # Fee Rules
    fee_grace_period_days = Column(Integer, default=10, nullable=False)
    late_fee_per_day = Column(Integer, default=50, nullable=False)
    
    # Branding & Customization
    primary_color = Column(String(20), default="#6F4E37", nullable=False)
    secondary_color = Column(String(20), default="#FAF8F5", nullable=False)
    accent_color = Column(String(20), default="#B08968", nullable=False)
    
    # Extra policies / configurations
    extra_config = Column(JSON, default=dict, nullable=True)

    school = relationship("School", back_populates="settings")


class AcademicYear(Base, TimestampMixin):
    __tablename__ = "academic_years"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(50), nullable=False) # e.g. "2026-2027"
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    status = Column(String(50), default="Active", nullable=False) # Active, Inactive, Completed
    is_current = Column(Boolean, default=False, nullable=False)
    description = Column(String(255), nullable=True)

    school = relationship("School", back_populates="academic_years")
