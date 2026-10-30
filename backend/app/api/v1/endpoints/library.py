from typing import List, Optional
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, or_

from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.student import Student
from app.models.library import (
    Book,
    BookCopy,
    BookIssue,
    BookReservation,
    LibrarySetting
)
from app.schemas.library import (
    BookCreate,
    BookUpdate,
    BookOut,
    BookCopyCreate,
    BookCopyUpdate,
    BookCopyOut,
    BookIssueCreate,
    BookReturnRequest,
    BookRenewRequest,
    FineWaiverRequest,
    BookIssueOut,
    BookReservationCreate,
    BookReservationOut,
    LibrarySettingOut,
    LibrarySettingUpdate,
    LibraryDashboardOut
)

router = APIRouter()

LIBRARIAN_ROLES = ["super_admin", "school_admin", "principal", "librarian"]


def _get_school_id(current_user: User) -> int:
    return current_user.school_id or 1


def _get_or_create_settings(db: Session, school_id: int) -> LibrarySetting:
    setting = db.query(LibrarySetting).filter(LibrarySetting.school_id == school_id).first()
    if not setting:
        setting = LibrarySetting(
            school_id=school_id,
            max_books_student=3,
            max_books_staff=6,
            issue_duration_days_student=14,
            issue_duration_days_staff=30,
            fine_per_day=2.0,
            allow_renewal=True,
            max_renewals=2
        )
        db.add(setting)
        db.commit()
        db.refresh(setting)
    return setting


# ==============================================================================
# DASHBOARD
# ==============================================================================

@router.get("/dashboard", response_model=LibraryDashboardOut)
def get_library_dashboard(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    total_books = db.query(Book).filter(Book.school_id == school_id, Book.is_deleted == False).count()
    total_copies = db.query(BookCopy).filter(BookCopy.school_id == school_id, BookCopy.is_deleted == False).count()
    available_copies = db.query(BookCopy).filter(BookCopy.school_id == school_id, BookCopy.status == "Available", BookCopy.is_deleted == False).count()
    issued_copies = db.query(BookCopy).filter(BookCopy.school_id == school_id, BookCopy.status == "Issued", BookCopy.is_deleted == False).count()
    
    today = date.today()
    overdue_issues = db.query(BookIssue).filter(
        BookIssue.school_id == school_id,
        BookIssue.status == "Issued",
        BookIssue.due_date < today
    ).count()

    lost_or_damaged = db.query(BookCopy).filter(
        BookCopy.school_id == school_id,
        BookCopy.status.in_(["Lost", "Damaged"]),
        BookCopy.is_deleted == False
    ).count()

    total_reservations = db.query(BookReservation).filter(
        BookReservation.school_id == school_id,
        BookReservation.status == "Pending"
    ).count()

    fines_accrued = db.query(func.sum(BookIssue.fine_amount)).filter(
        BookIssue.school_id == school_id
    ).scalar() or 0.0

    fines_collected = db.query(func.sum(BookIssue.fine_amount)).filter(
        BookIssue.school_id == school_id,
        BookIssue.fine_paid == True
    ).scalar() or 0.0

    # Categories breakdown
    cat_counts = db.query(Book.category, func.count(Book.id)).filter(
        Book.school_id == school_id,
        Book.is_deleted == False
    ).group_by(Book.category).all()
    categories_breakdown = {cat: cnt for cat, cnt in cat_counts}

    return LibraryDashboardOut(
        total_books=total_books,
        total_copies=total_copies,
        available_copies=available_copies,
        issued_copies=issued_copies,
        overdue_issues=overdue_issues,
        lost_or_damaged=lost_or_damaged,
        total_reservations=total_reservations,
        total_fines_accrued=float(fines_accrued),
        total_fines_collected=float(fines_collected),
        categories_breakdown=categories_breakdown
    )


# ==============================================================================
# BOOK CATALOGUE
# ==============================================================================

@router.get("/books", response_model=List[BookOut])
def list_books(
    search: Optional[str] = None,
    category: Optional[str] = None,
    language: Optional[str] = None,
    available_only: bool = False,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(Book).filter(Book.school_id == school_id, Book.is_deleted == False)

    if category and category != "all":
        query = query.filter(Book.category.ilike(category))
    if language and language != "all":
        query = query.filter(Book.language.ilike(language))
    if available_only:
        query = query.filter(Book.available_copies > 0)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(or_(
            Book.title.ilike(s),
            Book.author.ilike(s),
            Book.isbn.ilike(s),
            Book.publisher.ilike(s)
        ))

    books = query.order_by(Book.title).all()
    results = []
    for b in books:
        copies_out = [
            BookCopyOut(
                id=c.id,
                school_id=c.school_id,
                book_id=c.book_id,
                accession_number=c.accession_number,
                copy_number=c.copy_number,
                status=c.status,
                condition=c.condition,
                barcode=c.barcode,
                created_at=c.created_at
            ) for c in b.copies if not c.is_deleted
        ]
        bo = BookOut.model_validate(b)
        bo.copies = copies_out
        results.append(bo)
    return results


@router.post("/books", response_model=BookOut, status_code=status.HTTP_201_CREATED)
def create_book(
    payload: BookCreate,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    book = Book(
        school_id=school_id,
        title=payload.title,
        isbn=payload.isbn,
        author=payload.author,
        publisher=payload.publisher,
        edition=payload.edition,
        category=payload.category,
        language=payload.language,
        publication_year=payload.publication_year,
        description=payload.description,
        cover_image_url=payload.cover_image_url,
        shelf_location=payload.shelf_location,
        total_copies=payload.total_copies,
        available_copies=payload.total_copies,
        status=payload.status
    )
    db.add(book)
    db.commit()
    db.refresh(book)

    # Automatically create the initial physical copies with accession numbers
    prefix = payload.initial_accession_prefix or "ACC"
    for i in range(1, payload.total_copies + 1):
        copy = BookCopy(
            school_id=school_id,
            book_id=book.id,
            accession_number=f"{prefix}-{book.id:04d}-{i:02d}",
            copy_number=i,
            status="Available",
            condition="Good",
            barcode=f"BC-{book.id}-{i}"
        )
        db.add(copy)
    db.commit()
    db.refresh(book)

    copies_out = [BookCopyOut.model_validate(c) for c in book.copies]
    bo = BookOut.model_validate(book)
    bo.copies = copies_out
    return bo


@router.get("/books/{book_id}", response_model=BookOut)
def get_book_detail(
    book_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    book = db.query(Book).filter(Book.id == book_id, Book.school_id == school_id, Book.is_deleted == False).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")
    
    copies_out = [BookCopyOut.model_validate(c) for c in book.copies if not c.is_deleted]
    bo = BookOut.model_validate(book)
    bo.copies = copies_out
    return bo


@router.put("/books/{book_id}", response_model=BookOut)
def update_book(
    book_id: int,
    payload: BookUpdate,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    book = db.query(Book).filter(Book.id == book_id, Book.school_id == school_id, Book.is_deleted == False).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")

    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(book, key, val)
    db.commit()
    db.refresh(book)
    return book


@router.post("/books/{book_id}/copies", response_model=BookCopyOut, status_code=status.HTTP_201_CREATED)
def add_book_copy(
    book_id: int,
    payload: BookCopyCreate,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    book = db.query(Book).filter(Book.id == book_id, Book.school_id == school_id, Book.is_deleted == False).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")

    # Check accession number uniqueness
    existing = db.query(BookCopy).filter(
        BookCopy.school_id == school_id,
        BookCopy.accession_number == payload.accession_number.strip().upper()
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Accession number '{payload.accession_number}' already exists.")

    copy_count = db.query(BookCopy).filter(BookCopy.book_id == book_id, BookCopy.is_deleted == False).count()

    copy = BookCopy(
        school_id=school_id,
        book_id=book_id,
        accession_number=payload.accession_number.strip().upper(),
        copy_number=copy_count + 1,
        status="Available",
        condition=payload.condition or "Good",
        barcode=payload.barcode or f"BC-{book_id}-{copy_count + 1}"
    )
    db.add(copy)

    # Increment book copies
    book.total_copies += 1
    book.available_copies += 1
    db.commit()
    db.refresh(copy)
    return copy


# ==============================================================================
# LIBRARY CIRCULATION (ISSUE, RETURN, RENEW, WAIVER)
# ==============================================================================

@router.get("/issues", response_model=List[BookIssueOut])
def list_book_issues(
    status: Optional[str] = None,
    member_type: Optional[str] = None,
    student_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(BookIssue).filter(BookIssue.school_id == school_id, BookIssue.is_deleted == False)

    if status and status != "all":
        query = query.filter(BookIssue.status == status)
    if member_type:
        query = query.filter(BookIssue.member_type == member_type)
    if student_id:
        query = query.filter(BookIssue.student_id == student_id)

    issues = query.order_by(desc(BookIssue.issue_date)).all()
    results = []
    today = date.today()
    for iss in issues:
        # Dynamic overdue calculation if still issued
        if iss.status == "Issued" and iss.due_date < today:
            overdue = (today - iss.due_date).days
            fine = round(overdue * iss.fine_per_day, 2)
            iss.overdue_days = overdue
            iss.fine_amount = fine

        results.append(BookIssueOut(
            id=iss.id,
            school_id=iss.school_id,
            book_id=iss.book_id,
            book_title=iss.book.title if iss.book else None,
            book_author=iss.book.author if iss.book else None,
            copy_id=iss.copy_id,
            accession_number=iss.copy.accession_number if iss.copy else None,
            member_type=iss.member_type,
            student_id=iss.student_id,
            student_name=iss.student.full_name if iss.student else None,
            student_admission_number=iss.student.admission_number if iss.student else None,
            class_name=iss.student.class_obj.name if iss.student and iss.student.class_obj else None,
            user_id=iss.user_id,
            user_name=iss.user.full_name if iss.user else None,
            issue_date=iss.issue_date,
            due_date=iss.due_date,
            return_date=iss.return_date,
            status=iss.status,
            overdue_days=iss.overdue_days,
            fine_per_day=iss.fine_per_day,
            fine_amount=iss.fine_amount,
            fine_paid=iss.fine_paid,
            fine_waived=iss.fine_waived,
            waiver_reason=iss.waiver_reason,
            renewed_count=iss.renewed_count,
            remarks=iss.remarks,
            created_at=iss.created_at
        ))
    return results


@router.post("/issues", response_model=BookIssueOut, status_code=status.HTTP_201_CREATED)
def issue_book(
    payload: BookIssueCreate,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    settings = _get_or_create_settings(db, school_id)

    # 1. Locate specific physical copy
    copy = None
    if payload.copy_id:
        copy = db.query(BookCopy).filter(BookCopy.id == payload.copy_id, BookCopy.school_id == school_id).first()
    elif payload.accession_number:
        copy = db.query(BookCopy).filter(
            BookCopy.accession_number == payload.accession_number.strip().upper(),
            BookCopy.school_id == school_id
        ).first()
    elif payload.book_id:
        copy = db.query(BookCopy).filter(
            BookCopy.book_id == payload.book_id,
            BookCopy.school_id == school_id,
            BookCopy.status == "Available",
            BookCopy.is_deleted == False
        ).first()

    if not copy:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No available physical copy found for the requested book/accession number."
        )

    # 2. Check that the copy is Available (prevent duplicate active issue of the same physical copy!)
    if copy.status != "Available":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Book copy '{copy.accession_number}' is not available (Current Status: {copy.status})."
        )

    # 3. Check borrower borrowing limit
    if payload.member_type == "Student":
        if not payload.student_id:
            raise HTTPException(status_code=400, detail="Student ID is required for student borrowing.")
        student = db.query(Student).filter(Student.id == payload.student_id, Student.school_id == school_id).first()
        if not student:
            raise HTTPException(status_code=404, detail="Student not found.")
        
        active_borrowed = db.query(BookIssue).filter(
            BookIssue.student_id == payload.student_id,
            BookIssue.school_id == school_id,
            BookIssue.status == "Issued"
        ).count()
        if active_borrowed >= settings.max_books_student:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Borrowing limit reached: Student already has {active_borrowed} active book loans (Limit: {settings.max_books_student})."
            )
        duration_days = settings.issue_duration_days_student
    else:
        active_borrowed = db.query(BookIssue).filter(
            BookIssue.user_id == payload.user_id,
            BookIssue.school_id == school_id,
            BookIssue.status == "Issued"
        ).count()
        if active_borrowed >= settings.max_books_staff:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Borrowing limit reached: Staff member already has {active_borrowed} active book loans (Limit: {settings.max_books_staff})."
            )
        duration_days = settings.issue_duration_days_staff

    iss_date = payload.issue_date or date.today()
    due_date = payload.due_date or (iss_date + timedelta(days=duration_days))

    # 4. Create Issue record
    issue = BookIssue(
        school_id=school_id,
        book_id=copy.book_id,
        copy_id=copy.id,
        member_type=payload.member_type,
        student_id=payload.student_id,
        user_id=payload.user_id,
        issue_date=iss_date,
        due_date=due_date,
        status="Issued",
        fine_per_day=settings.fine_per_day,
        fine_amount=0.0,
        remarks=payload.remarks,
        issued_by_id=current_user.id
    )
    db.add(issue)

    # 5. Update Copy and Book availability
    copy.status = "Issued"
    book = copy.book
    book.available_copies = max(0, book.available_copies - 1)

    db.commit()
    db.refresh(issue)

    return BookIssueOut(
        id=issue.id,
        school_id=issue.school_id,
        book_id=issue.book_id,
        book_title=book.title,
        book_author=book.author,
        copy_id=copy.id,
        accession_number=copy.accession_number,
        member_type=issue.member_type,
        student_id=issue.student_id,
        student_name=issue.student.full_name if issue.student else None,
        student_admission_number=issue.student.admission_number if issue.student else None,
        user_id=issue.user_id,
        issue_date=issue.issue_date,
        due_date=issue.due_date,
        status=issue.status,
        overdue_days=0,
        fine_per_day=issue.fine_per_day,
        fine_amount=0.0,
        fine_paid=False,
        fine_waived=False,
        renewed_count=0,
        remarks=issue.remarks,
        created_at=issue.created_at
    )


@router.post("/issues/{issue_id}/return", response_model=BookIssueOut)
def return_book(
    issue_id: int,
    payload: BookReturnRequest,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    issue = db.query(BookIssue).filter(BookIssue.id == issue_id, BookIssue.school_id == school_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Book issue record not found.")
    if issue.status == "Returned":
        raise HTTPException(status_code=400, detail="This book copy has already been returned.")

    ret_date = payload.return_date or date.today()
    issue.return_date = ret_date
    issue.status = "Returned"
    issue.returned_to_id = current_user.id

    # Overdue and Fine calculation
    if ret_date > issue.due_date:
        overdue_days = (ret_date - issue.due_date).days
        fine = round(overdue_days * issue.fine_per_day, 2)
        issue.overdue_days = overdue_days
        issue.fine_amount = fine
    else:
        issue.overdue_days = 0
        issue.fine_amount = 0.0

    if payload.fine_waived:
        issue.fine_waived = True
        issue.waived_by_id = current_user.id
        issue.waiver_reason = payload.waiver_reason or "Approved waiver"
    elif payload.fine_paid:
        issue.fine_paid = True

    if payload.remarks:
        issue.remarks = f"{issue.remarks or ''} [Return: {payload.remarks}]".strip()

    # Update physical copy and book availability
    copy = issue.copy
    if copy:
        copy.status = "Available"
        if payload.condition:
            copy.condition = payload.condition

    book = issue.book
    if book:
        book.available_copies = min(book.total_copies, book.available_copies + 1)

    db.commit()
    db.refresh(issue)

    return BookIssueOut(
        id=issue.id,
        school_id=issue.school_id,
        book_id=issue.book_id,
        book_title=book.title if book else None,
        book_author=book.author if book else None,
        copy_id=issue.copy_id,
        accession_number=copy.accession_number if copy else None,
        member_type=issue.member_type,
        student_id=issue.student_id,
        student_name=issue.student.full_name if issue.student else None,
        student_admission_number=issue.student.admission_number if issue.student else None,
        user_id=issue.user_id,
        issue_date=issue.issue_date,
        due_date=issue.due_date,
        return_date=issue.return_date,
        status=issue.status,
        overdue_days=issue.overdue_days,
        fine_per_day=issue.fine_per_day,
        fine_amount=issue.fine_amount,
        fine_paid=issue.fine_paid,
        fine_waived=issue.fine_waived,
        waiver_reason=issue.waiver_reason,
        renewed_count=issue.renewed_count,
        remarks=issue.remarks,
        created_at=issue.created_at
    )


@router.post("/issues/{issue_id}/renew", response_model=BookIssueOut)
def renew_book(
    issue_id: int,
    payload: BookRenewRequest,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    settings = _get_or_create_settings(db, school_id)

    issue = db.query(BookIssue).filter(BookIssue.id == issue_id, BookIssue.school_id == school_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Book issue record not found.")
    if issue.status != "Issued":
        raise HTTPException(status_code=400, detail="Cannot renew a book that is not currently active.")

    if not settings.allow_renewal:
        raise HTTPException(status_code=400, detail="Book renewals are currently disabled by library policy.")

    if issue.renewed_count >= settings.max_renewals:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum renewal limit ({settings.max_renewals}) reached for this book loan."
        )

    additional = payload.additional_days or 14
    issue.due_date = issue.due_date + timedelta(days=additional)
    issue.renewed_count += 1
    if payload.remarks:
        issue.remarks = f"{issue.remarks or ''} [Renewed: {payload.remarks}]".strip()

    db.commit()
    db.refresh(issue)

    return BookIssueOut(
        id=issue.id,
        school_id=issue.school_id,
        book_id=issue.book_id,
        book_title=issue.book.title if issue.book else None,
        book_author=issue.book.author if issue.book else None,
        copy_id=issue.copy_id,
        accession_number=issue.copy.accession_number if issue.copy else None,
        member_type=issue.member_type,
        student_id=issue.student_id,
        student_name=issue.student.full_name if issue.student else None,
        user_id=issue.user_id,
        issue_date=issue.issue_date,
        due_date=issue.due_date,
        status=issue.status,
        overdue_days=0,
        fine_per_day=issue.fine_per_day,
        fine_amount=issue.fine_amount,
        fine_paid=issue.fine_paid,
        fine_waived=issue.fine_waived,
        renewed_count=issue.renewed_count,
        remarks=issue.remarks,
        created_at=issue.created_at
    )


@router.post("/issues/{issue_id}/waive-fine", response_model=BookIssueOut)
def waive_library_fine(
    issue_id: int,
    payload: FineWaiverRequest,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    issue = db.query(BookIssue).filter(BookIssue.id == issue_id, BookIssue.school_id == school_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Book issue record not found.")

    issue.fine_waived = True
    issue.waived_by_id = current_user.id
    issue.waiver_reason = payload.waiver_reason
    db.commit()
    db.refresh(issue)

    return BookIssueOut(
        id=issue.id,
        school_id=issue.school_id,
        book_id=issue.book_id,
        book_title=issue.book.title if issue.book else None,
        book_author=issue.book.author if issue.book else None,
        copy_id=issue.copy_id,
        accession_number=issue.copy.accession_number if issue.copy else None,
        member_type=issue.member_type,
        student_id=issue.student_id,
        student_name=issue.student.full_name if issue.student else None,
        user_id=issue.user_id,
        issue_date=issue.issue_date,
        due_date=issue.due_date,
        return_date=issue.return_date,
        status=issue.status,
        overdue_days=issue.overdue_days,
        fine_per_day=issue.fine_per_day,
        fine_amount=issue.fine_amount,
        fine_paid=issue.fine_paid,
        fine_waived=issue.fine_waived,
        waiver_reason=issue.waiver_reason,
        renewed_count=issue.renewed_count,
        remarks=issue.remarks,
        created_at=issue.created_at
    )


# ==============================================================================
# RESERVATIONS
# ==============================================================================

@router.get("/reservations", response_model=List[BookReservationOut])
def list_reservations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    reservations = db.query(BookReservation).filter(
        BookReservation.school_id == school_id,
        BookReservation.is_deleted == False
    ).order_by(BookReservation.priority).all()

    results = []
    for r in reservations:
        results.append(BookReservationOut(
            id=r.id,
            school_id=r.school_id,
            book_id=r.book_id,
            book_title=r.book.title if r.book else None,
            student_id=r.student_id,
            student_name=r.student.full_name if r.student else None,
            user_id=r.user_id,
            user_name=r.user.full_name if r.user else None,
            reservation_date=r.reservation_date,
            expiry_date=r.expiry_date,
            status=r.status,
            priority=r.priority,
            created_at=r.created_at
        ))
    return results


@router.post("/reservations", response_model=BookReservationOut, status_code=status.HTTP_201_CREATED)
def create_reservation(
    payload: BookReservationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    book = db.query(Book).filter(Book.id == payload.book_id, Book.school_id == school_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")

    res_count = db.query(BookReservation).filter(
        BookReservation.book_id == payload.book_id,
        BookReservation.status == "Pending"
    ).count()

    res = BookReservation(
        school_id=school_id,
        book_id=payload.book_id,
        student_id=payload.student_id,
        user_id=payload.user_id or current_user.id,
        reservation_date=date.today(),
        expiry_date=date.today() + timedelta(days=7),
        status="Pending",
        priority=res_count + 1
    )
    db.add(res)
    db.commit()
    db.refresh(res)

    return BookReservationOut(
        id=res.id,
        school_id=res.school_id,
        book_id=res.book_id,
        book_title=book.title,
        student_id=res.student_id,
        user_id=res.user_id,
        reservation_date=res.reservation_date,
        expiry_date=res.expiry_date,
        status=res.status,
        priority=res.priority,
        created_at=res.created_at
    )


@router.delete("/reservations/{reservation_id}")
def cancel_reservation(
    reservation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    r = db.query(BookReservation).filter(BookReservation.id == reservation_id, BookReservation.school_id == school_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found.")
    r.status = "Cancelled"
    db.commit()
    return {"message": "Reservation cancelled successfully."}


# ==============================================================================
# SETTINGS
# ==============================================================================

@router.get("/settings", response_model=LibrarySettingOut)
def get_library_settings(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    return _get_or_create_settings(db, school_id)


@router.put("/settings", response_model=LibrarySettingOut)
def update_library_settings(
    payload: LibrarySettingUpdate,
    current_user: User = Depends(RequireRole(LIBRARIAN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    setting = _get_or_create_settings(db, school_id)

    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(setting, key, val)
    db.commit()
    db.refresh(setting)
    return setting

