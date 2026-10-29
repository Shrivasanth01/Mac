from datetime import datetime, date
from typing import Optional
from sqlalchemy import Column, Integer, String, Text, Boolean, Date, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.base import TimestampMixin


class Announcement(Base, TimestampMixin):
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(50), default="General", nullable=False)  # Academic, Circular, Event, Holiday, Emergency, Sports
    priority = Column(String(20), default="Normal", nullable=False)  # Normal, Important, Urgent
    target_audience = Column(String(50), default="All", nullable=False)  # All, Students, Parents, Teachers, Staff
    target_class_id = Column(Integer, ForeignKey("classes.id", ondelete="SET NULL"), nullable=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    published_date = Column(Date, default=date.today, nullable=False)
    is_published = Column(Boolean, default=True, nullable=False)
    scheduled_publish_date = Column(Date, nullable=True)
    attachment_url = Column(String(500), nullable=True)

    # Relationships
    target_class = relationship("Class")
    author = relationship("User")


class Notification(Base, TimestampMixin):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="General", nullable=False)  # Fee Reminder, Attendance Alert, Exam Published, Homework, Announcement, System
    priority = Column(String(20), default="Normal", nullable=False)  # Normal, Important, Urgent
    channel = Column(String(30), default="In-App", nullable=False)  # In-App, SMS, Email, Push
    link_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False, nullable=False)
    read_at = Column(DateTime, nullable=True)
    delivery_status = Column(String(30), default="Delivered", nullable=False)  # Delivered, Pending, Failed
    dedup_key = Column(String(100), nullable=True, index=True)

    # Relationships
    user = relationship("User")


class Homework(Base, TimestampMixin):
    __tablename__ = "homeworks"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True)
    
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    assigned_date = Column(Date, default=date.today, nullable=False)
    due_date = Column(Date, nullable=False)
    attachment_url = Column(String(500), nullable=True)
    max_marks = Column(Integer, default=20, nullable=False)

    # Relationships
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    subject = relationship("Subject")
    teacher = relationship("Teacher")
    submissions = relationship("HomeworkSubmission", back_populates="homework", cascade="all, delete-orphan")


class HomeworkSubmission(Base, TimestampMixin):
    __tablename__ = "homework_submissions"

    id = Column(Integer, primary_key=True, index=True)
    homework_id = Column(Integer, ForeignKey("homeworks.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    submission_date = Column(DateTime, default=datetime.utcnow, nullable=False)
    submission_text = Column(Text, nullable=True)
    attachment_url = Column(String(500), nullable=True)
    status = Column(String(30), default="Submitted", nullable=False)  # Submitted, Graded, Late
    marks_obtained = Column(Float, nullable=True)
    teacher_feedback = Column(Text, nullable=True)

    # Relationships
    homework = relationship("Homework", back_populates="submissions")
    student = relationship("Student")


class SchoolMessage(Base, TimestampMixin):
    __tablename__ = "school_messages"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    recipient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="SET NULL"), nullable=True, index=True)

    subject = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    category = Column(String(50), default="General", nullable=False)  # General, Academic Inquiry, Attendance Note, Teacher Feedback
    is_read = Column(Boolean, default=False, nullable=False)
    read_at = Column(DateTime, nullable=True)
    parent_message_id = Column(Integer, ForeignKey("school_messages.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    sender = relationship("User", foreign_keys=[sender_id])
    recipient = relationship("User", foreign_keys=[recipient_id])
    student = relationship("Student")
    parent_message = relationship("SchoolMessage", remote_side=[id])


class NotificationPreference(Base, TimestampMixin):
    __tablename__ = "notification_preferences"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Channels enabled
    in_app_enabled = Column(Boolean, default=True, nullable=False)
    email_enabled = Column(Boolean, default=True, nullable=False)
    sms_enabled = Column(Boolean, default=False, nullable=False)
    push_enabled = Column(Boolean, default=False, nullable=False)

    # Event categories enabled
    attendance_alerts = Column(Boolean, default=True, nullable=False)
    fee_reminders = Column(Boolean, default=True, nullable=False)
    exam_updates = Column(Boolean, default=True, nullable=False)
    homework_alerts = Column(Boolean, default=True, nullable=False)
    announcements = Column(Boolean, default=True, nullable=False)
    messages = Column(Boolean, default=True, nullable=False)

    # Relationships
    user = relationship("User")


class NotificationDeliveryLog(Base, TimestampMixin):
    __tablename__ = "notification_delivery_logs"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    notification_id = Column(Integer, ForeignKey("notifications.id", ondelete="SET NULL"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    channel = Column(String(30), nullable=False, index=True)  # In-App, Email, SMS, Push
    recipient_address = Column(String(255), nullable=True)  # Masked email or phone for privacy
    event_type = Column(String(50), nullable=False, index=True)  # Attendance Alert, Fee Reminder, etc.
    status = Column(String(30), default="Pending", nullable=False, index=True)  # Pending, Sent, Delivered, Failed, Skipped
    attempt_count = Column(Integer, default=1, nullable=False)
    last_attempt_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    error_message = Column(Text, nullable=True)
    provider_message_id = Column(String(255), nullable=True)


class PushSubscription(Base, TimestampMixin):
    __tablename__ = "push_subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    endpoint = Column(Text, nullable=False)
    p256dh = Column(String(255), nullable=False)
    auth = Column(String(255), nullable=False)

    # Relationships
    user = relationship("User")

