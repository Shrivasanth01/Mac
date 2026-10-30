from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base
from app.models.base import TimestampMixin


class ReportLog(Base, TimestampMixin):
    __tablename__ = "report_logs"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    report_type = Column(String(50), nullable=False, index=True)  # academic, attendance, finance, student_360, transport, library, hostel, inventory
    title = Column(String(200), nullable=False)
    generated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    generated_by_name = Column(String(100), nullable=True)
    parameters = Column(Text, nullable=True)  # JSON-encoded filters
    export_format = Column(String(20), default="JSON", nullable=False)  # JSON, CSV, XLSX, PDF
    record_count = Column(Integer, default=0, nullable=False)
    file_name = Column(String(255), nullable=True)
    execution_time_ms = Column(Integer, default=0, nullable=False)

    # Relationships
    generated_by = relationship("User", foreign_keys=[generated_by_id])


class ScheduledReport(Base, TimestampMixin):
    __tablename__ = "scheduled_reports"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    report_type = Column(String(50), nullable=False, index=True)
    frequency = Column(String(30), default="Weekly", nullable=False)  # Daily, Weekly, Monthly
    export_format = Column(String(20), default="PDF", nullable=False)  # CSV, XLSX, PDF
    recipient_role = Column(String(50), nullable=True)
    recipient_emails = Column(Text, nullable=True)  # Comma-separated email addresses
    filters = Column(Text, nullable=True)  # JSON-encoded filters
    is_active = Column(Boolean, default=True, nullable=False)
    last_run_at = Column(DateTime, nullable=True)
    next_run_at = Column(DateTime, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])
