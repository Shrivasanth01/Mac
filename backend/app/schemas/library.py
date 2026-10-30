from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


# Book Copy Schemas
class BookCopyBase(BaseModel):
    accession_number: str
    copy_number: int = 1
    status: str = "Available"  # Available, Issued, Reserved, Lost, Damaged, Under Repair
    condition: str = "Good"   # New, Good, Fair, Damaged
    barcode: Optional[str] = None


class BookCopyCreate(BookCopyBase):
    pass


class BookCopyUpdate(BaseModel):
    status: Optional[str] = None
    condition: Optional[str] = None
    barcode: Optional[str] = None


class BookCopyOut(BookCopyBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    book_id: int
    book_title: Optional[str] = None
    author: Optional[str] = None
    created_at: datetime


# Book Schemas
class BookBase(BaseModel):
    title: str
    isbn: Optional[str] = None
    author: str
    publisher: Optional[str] = None
    edition: Optional[str] = None
    category: str = "General"
    language: str = "English"
    publication_year: Optional[int] = None
    description: Optional[str] = None
    cover_image_url: Optional[str] = None
    shelf_location: Optional[str] = None
    total_copies: int = 1
    status: str = "Active"


class BookCreate(BookBase):
    initial_accession_prefix: Optional[str] = "ACC"


class BookUpdate(BaseModel):
    title: Optional[str] = None
    isbn: Optional[str] = None
    author: Optional[str] = None
    publisher: Optional[str] = None
    edition: Optional[str] = None
    category: Optional[str] = None
    language: Optional[str] = None
    publication_year: Optional[int] = None
    description: Optional[str] = None
    cover_image_url: Optional[str] = None
    shelf_location: Optional[str] = None
    status: Optional[str] = None


class BookOut(BookBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    available_copies: int
    copies: Optional[List[BookCopyOut]] = []
    created_at: datetime


# Book Issue Schemas
class BookIssueCreate(BaseModel):
    copy_id: Optional[int] = None
    accession_number: Optional[str] = None
    book_id: Optional[int] = None
    member_type: str = "Student"  # Student, Staff
    student_id: Optional[int] = None
    user_id: Optional[int] = None
    issue_date: Optional[date] = None
    due_date: Optional[date] = None
    remarks: Optional[str] = None


class BookReturnRequest(BaseModel):
    return_date: Optional[date] = None
    condition: Optional[str] = "Good"
    fine_paid: bool = False
    fine_waived: bool = False
    waiver_reason: Optional[str] = None
    remarks: Optional[str] = None


class BookRenewRequest(BaseModel):
    additional_days: Optional[int] = 14
    remarks: Optional[str] = None


class FineWaiverRequest(BaseModel):
    waiver_reason: str


class BookIssueOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    book_id: int
    book_title: Optional[str] = None
    book_author: Optional[str] = None
    copy_id: int
    accession_number: Optional[str] = None
    member_type: str
    student_id: Optional[int] = None
    student_name: Optional[str] = None
    student_admission_number: Optional[str] = None
    class_name: Optional[str] = None
    user_id: Optional[int] = None
    user_name: Optional[str] = None
    issue_date: date
    due_date: date
    return_date: Optional[date] = None
    status: str
    overdue_days: int
    fine_per_day: float
    fine_amount: float
    fine_paid: bool
    fine_waived: bool
    waiver_reason: Optional[str] = None
    renewed_count: int
    remarks: Optional[str] = None
    created_at: datetime


# Reservation Schemas
class BookReservationCreate(BaseModel):
    book_id: int
    student_id: Optional[int] = None
    user_id: Optional[int] = None


class BookReservationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    book_id: int
    book_title: Optional[str] = None
    student_id: Optional[int] = None
    student_name: Optional[str] = None
    user_id: Optional[int] = None
    user_name: Optional[str] = None
    reservation_date: date
    expiry_date: Optional[date] = None
    status: str
    priority: int
    created_at: datetime


# Library Setting Schemas
class LibrarySettingBase(BaseModel):
    max_books_student: int = 3
    max_books_staff: int = 6
    issue_duration_days_student: int = 14
    issue_duration_days_staff: int = 30
    fine_per_day: float = 2.0
    allow_renewal: bool = True
    max_renewals: int = 2


class LibrarySettingUpdate(BaseModel):
    max_books_student: Optional[int] = None
    max_books_staff: Optional[int] = None
    issue_duration_days_student: Optional[int] = None
    issue_duration_days_staff: Optional[int] = None
    fine_per_day: Optional[float] = None
    allow_renewal: Optional[bool] = None
    max_renewals: Optional[int] = None


class LibrarySettingOut(LibrarySettingBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int


# Library Dashboard Reports Schema
class LibraryDashboardOut(BaseModel):
    total_books: int
    total_copies: int
    available_copies: int
    issued_copies: int
    overdue_issues: int
    lost_or_damaged: int
    total_reservations: int
    total_fines_accrued: float
    total_fines_collected: float
    categories_breakdown: dict = {}

