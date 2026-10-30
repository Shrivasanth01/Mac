from sqlalchemy import Column, Integer, String, Text, Float, Boolean, Date, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, date
from app.core.database import Base
from app.models.base import TimestampMixin


class Book(Base, TimestampMixin):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False, index=True)
    isbn = Column(String(50), nullable=True, index=True)
    author = Column(String(150), nullable=False, index=True)
    publisher = Column(String(100), nullable=True)
    edition = Column(String(50), nullable=True)
    category = Column(String(50), default="General", nullable=False, index=True)  # Science, Mathematics, Literature, History, Computer Science, Fiction, Reference
    language = Column(String(50), default="English", nullable=False)
    publication_year = Column(Integer, nullable=True)
    description = Column(Text, nullable=True)
    cover_image_url = Column(String(500), nullable=True)
    shelf_location = Column(String(50), nullable=True)  # Rack 4, Shelf B
    total_copies = Column(Integer, default=1, nullable=False)
    available_copies = Column(Integer, default=1, nullable=False)
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive, Archived

    # Relationships
    copies = relationship("BookCopy", back_populates="book", cascade="all, delete-orphan")
    issues = relationship("BookIssue", back_populates="book")
    reservations = relationship("BookReservation", back_populates="book")


class BookCopy(Base, TimestampMixin):
    __tablename__ = "book_copies"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    book_id = Column(Integer, ForeignKey("books.id", ondelete="CASCADE"), nullable=False, index=True)
    accession_number = Column(String(50), nullable=False, index=True)  # Unique copy identifier / barcode
    copy_number = Column(Integer, default=1, nullable=False)
    status = Column(String(30), default="Available", nullable=False)  # Available, Issued, Reserved, Lost, Damaged, Under Repair
    condition = Column(String(30), default="Good", nullable=False)   # New, Good, Fair, Damaged
    barcode = Column(String(100), nullable=True)

    # Relationships
    book = relationship("Book", back_populates="copies")
    issues = relationship("BookIssue", back_populates="copy")


class BookIssue(Base, TimestampMixin):
    __tablename__ = "book_issues"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    book_id = Column(Integer, ForeignKey("books.id", ondelete="CASCADE"), nullable=False, index=True)
    copy_id = Column(Integer, ForeignKey("book_copies.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Member identification (can be Student or Staff/User)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="SET NULL"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    member_type = Column(String(20), default="Student", nullable=False)  # Student, Staff

    issue_date = Column(Date, default=date.today, nullable=False)
    due_date = Column(Date, nullable=False)
    return_date = Column(Date, nullable=True)
    status = Column(String(30), default="Issued", nullable=False)  # Issued, Returned, Overdue, Lost
    
    overdue_days = Column(Integer, default=0, nullable=False)
    fine_per_day = Column(Float, default=2.0, nullable=False)
    fine_amount = Column(Float, default=0.0, nullable=False)
    fine_paid = Column(Boolean, default=False, nullable=False)
    fine_waived = Column(Boolean, default=False, nullable=False)
    waived_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    waiver_reason = Column(String(255), nullable=True)
    
    renewed_count = Column(Integer, default=0, nullable=False)
    remarks = Column(Text, nullable=True)

    issued_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    returned_to_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    book = relationship("Book", back_populates="issues")
    copy = relationship("BookCopy", back_populates="issues")
    student = relationship("Student")
    user = relationship("User", foreign_keys=[user_id])
    issued_by = relationship("User", foreign_keys=[issued_by_id])
    returned_to = relationship("User", foreign_keys=[returned_to_id])
    waived_by = relationship("User", foreign_keys=[waived_by_id])


class BookReservation(Base, TimestampMixin):
    __tablename__ = "book_reservations"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    book_id = Column(Integer, ForeignKey("books.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="SET NULL"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    reservation_date = Column(Date, default=date.today, nullable=False)
    expiry_date = Column(Date, nullable=True)
    status = Column(String(30), default="Pending", nullable=False)  # Pending, Fulfilled, Expired, Cancelled
    priority = Column(Integer, default=1, nullable=False)

    # Relationships
    book = relationship("Book", back_populates="reservations")
    student = relationship("Student")
    user = relationship("User")


class LibrarySetting(Base, TimestampMixin):
    __tablename__ = "library_settings"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    max_books_student = Column(Integer, default=3, nullable=False)
    max_books_staff = Column(Integer, default=6, nullable=False)
    issue_duration_days_student = Column(Integer, default=14, nullable=False)
    issue_duration_days_staff = Column(Integer, default=30, nullable=False)
    fine_per_day = Column(Float, default=2.0, nullable=False)
    allow_renewal = Column(Boolean, default=True, nullable=False)
    max_renewals = Column(Integer, default=2, nullable=False)

