from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional, Dict
from datetime import datetime, date
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.school import School, AcademicYear
from app.models.academic import Class, Section
from app.models.student import Student
from app.models.finance import FeeStructure, FeeStructureItem, Invoice, InvoiceItem, Payment, Expense
from app.schemas.finance import (
    FeeStructureCreate,
    FeeStructureOut,
    FeeStructureItemOut,
    InvoiceCreate,
    InvoiceOut,
    InvoiceItemOut,
    PaymentCreate,
    PaymentOut,
    ExpenseCreate,
    ExpenseOut,
    FinancialSummaryOut
)
from app.services.audit_service import log_activity

router = APIRouter()

# Helper for unique numbers
def generate_invoice_number(db: Session, school_id: int) -> str:
    year_str = str(date.today().year)
    count = db.query(Invoice).filter(Invoice.school_id == school_id).count() + 1
    return f"INV-{year_str}-{count:04d}"

def generate_receipt_number(db: Session, school_id: int) -> str:
    year_str = str(date.today().year)
    count = db.query(Payment).filter(Payment.school_id == school_id).count() + 1
    return f"REC-{year_str}-{count:04d}"

def generate_voucher_number(db: Session, school_id: int) -> str:
    year_str = str(date.today().year)
    count = db.query(Expense).filter(Expense.school_id == school_id).count() + 1
    return f"EXP-{year_str}-{count:04d}"


# --- 1. Fee Structures ---
@router.get("/structures", response_model=List[FeeStructureOut])
def list_fee_structures(
    class_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(FeeStructure)
        .options(joinedload(FeeStructure.items), joinedload(FeeStructure.class_obj))
        .filter(FeeStructure.school_id == school_id, FeeStructure.is_deleted == False)
    )
    if class_id:
        query = query.filter((FeeStructure.class_id == class_id) | (FeeStructure.class_id == None))

    structures = query.all()
    results = []
    for s in structures:
        results.append(
            FeeStructureOut(
                id=s.id,
                school_id=s.school_id,
                academic_year_id=s.academic_year_id,
                name=s.name,
                class_id=s.class_id,
                frequency=s.frequency,
                total_amount=s.total_amount,
                is_active=s.is_active,
                class_name=s.class_obj.name if s.class_obj else "All Classes",
                items=[
                    FeeStructureItemOut(
                        id=it.id,
                        fee_structure_id=it.fee_structure_id,
                        fee_category=it.fee_category,
                        name=it.name,
                        amount=it.amount
                    )
                    for it in s.items
                ]
            )
        )
    return results


@router.post("/structures", response_model=FeeStructureOut, status_code=status.HTTP_201_CREATED)
def create_fee_structure(
    data: FeeStructureCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    acad_id = data.academic_year_id
    if not acad_id:
        cur_year = db.query(AcademicYear).filter(AcademicYear.school_id == school_id, AcademicYear.is_current == True).first()
        acad_id = cur_year.id if cur_year else 1

    total_amt = sum(item.amount for item in data.items)

    fs = FeeStructure(
        school_id=school_id,
        academic_year_id=acad_id,
        name=data.name,
        class_id=data.class_id,
        frequency=data.frequency,
        total_amount=total_amt,
        is_active=True
    )
    db.add(fs)
    db.flush()

    for item in data.items:
        it = FeeStructureItem(
            fee_structure_id=fs.id,
            fee_category=item.fee_category,
            name=item.name,
            amount=item.amount
        )
        db.add(it)

    db.commit()
    db.refresh(fs)

    log_activity(
        db=db,
        user=current_user,
        action="FEE_STRUCTURE_CREATED",
        entity_type="FeeStructure",
        entity_id=str(fs.id),
        details={"name": fs.name, "total_amount": fs.total_amount}
    )

    cls_name = db.query(Class).filter(Class.id == fs.class_id).first() if fs.class_id else None
    return FeeStructureOut(
        id=fs.id,
        school_id=fs.school_id,
        academic_year_id=fs.academic_year_id,
        name=fs.name,
        class_id=fs.class_id,
        frequency=fs.frequency,
        total_amount=fs.total_amount,
        is_active=fs.is_active,
        class_name=cls_name.name if cls_name else "All Classes",
        items=[
            FeeStructureItemOut(
                id=it.id,
                fee_structure_id=it.fee_structure_id,
                fee_category=it.fee_category,
                name=it.name,
                amount=it.amount
            )
            for it in fs.items
        ]
    )


# --- 2. Invoices ---
@router.get("/invoices", response_model=List[InvoiceOut])
def list_invoices(
    student_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(Invoice)
        .options(
            joinedload(Invoice.student),
            joinedload(Invoice.class_obj),
            joinedload(Invoice.section_obj),
            joinedload(Invoice.items),
            joinedload(Invoice.payments)
        )
        .filter(Invoice.school_id == school_id, Invoice.is_deleted == False)
    )

    if student_id:
        query = query.filter(Invoice.student_id == student_id)
    if class_id:
        query = query.filter(Invoice.class_id == class_id)
    if section_id:
        query = query.filter(Invoice.section_id == section_id)
    if status_filter and status_filter != "all":
        query = query.filter(Invoice.status == status_filter)
    if search:
        s = f"%{search.strip()}%"
        query = query.join(Student).filter(
            (Invoice.invoice_number.ilike(s)) |
            (Student.first_name.ilike(s)) |
            (Student.last_name.ilike(s)) |
            (Student.student_id.ilike(s))
        )

    invoices = query.order_by(Invoice.created_at.desc()).all()
    out = []
    for inv in invoices:
        out.append(
            InvoiceOut(
                id=inv.id,
                school_id=inv.school_id,
                academic_year_id=inv.academic_year_id,
                invoice_number=inv.invoice_number,
                student_id=inv.student_id,
                class_id=inv.class_id,
                section_id=inv.section_id,
                title=inv.title,
                subtotal_amount=inv.subtotal_amount,
                discount_amount=inv.discount_amount,
                late_fee_amount=inv.late_fee_amount,
                total_amount=inv.total_amount,
                paid_amount=inv.paid_amount,
                due_amount=inv.due_amount,
                due_date=inv.due_date,
                status=inv.status,
                notes=inv.notes,
                created_at=inv.created_at,
                student_name=inv.student.full_name if inv.student else None,
                student_code=inv.student.student_id if inv.student else None,
                class_name=inv.class_obj.name if inv.class_obj else None,
                section_name=inv.section_obj.name if inv.section_obj else None,
                items=[
                    InvoiceItemOut(
                        id=it.id,
                        invoice_id=it.invoice_id,
                        fee_category=it.fee_category,
                        description=it.description,
                        amount=it.amount
                    )
                    for it in inv.items
                ],
                payments=[
                    PaymentOut(
                        id=p.id,
                        school_id=p.school_id,
                        invoice_id=p.invoice_id,
                        student_id=p.student_id,
                        receipt_number=p.receipt_number,
                        amount=p.amount,
                        payment_method=p.payment_method,
                        payment_date=p.payment_date,
                        transaction_reference=p.transaction_reference,
                        status=p.status,
                        notes=p.notes,
                        created_at=p.created_at
                    )
                    for p in inv.payments
                ]
            )
        )
    return out


@router.post("/invoices", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
def create_invoice(
    data: InvoiceCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    student = db.query(Student).filter(Student.id == data.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    acad_id = data.academic_year_id or student.academic_year_id
    subtotal = sum(it.amount for it in data.items)
    total = max(0.0, subtotal - data.discount_amount + data.late_fee_amount)
    inv_num = generate_invoice_number(db, school_id)

    invoice = Invoice(
        school_id=school_id,
        academic_year_id=acad_id,
        invoice_number=inv_num,
        student_id=data.student_id,
        class_id=data.class_id or student.class_id,
        section_id=data.section_id or student.section_id,
        title=data.title,
        subtotal_amount=subtotal,
        discount_amount=data.discount_amount,
        late_fee_amount=data.late_fee_amount,
        total_amount=total,
        paid_amount=0.0,
        due_amount=total,
        due_date=data.due_date,
        status="Unpaid" if total > 0 else "Paid",
        notes=data.notes
    )
    db.add(invoice)
    db.flush()

    for item in data.items:
        db.add(
            InvoiceItem(
                invoice_id=invoice.id,
                fee_category=item.fee_category,
                description=item.description,
                amount=item.amount
            )
        )

    db.commit()
    db.refresh(invoice)

    log_activity(
        db=db,
        user=current_user,
        action="INVOICE_GENERATED",
        entity_type="Invoice",
        entity_id=str(invoice.id),
        details={"invoice_number": invoice.invoice_number, "total_amount": invoice.total_amount}
    )

    return InvoiceOut(
        id=invoice.id,
        school_id=invoice.school_id,
        academic_year_id=invoice.academic_year_id,
        invoice_number=invoice.invoice_number,
        student_id=invoice.student_id,
        class_id=invoice.class_id,
        section_id=invoice.section_id,
        title=invoice.title,
        subtotal_amount=invoice.subtotal_amount,
        discount_amount=invoice.discount_amount,
        late_fee_amount=invoice.late_fee_amount,
        total_amount=invoice.total_amount,
        paid_amount=invoice.paid_amount,
        due_amount=invoice.due_amount,
        due_date=invoice.due_date,
        status=invoice.status,
        notes=invoice.notes,
        created_at=invoice.created_at,
        student_name=student.full_name,
        student_code=student.student_id,
        class_name=student.class_obj.name if student.class_obj else None,
        section_name=student.section_obj.name if student.section_obj else None,
        items=[
            InvoiceItemOut(
                id=it.id,
                invoice_id=it.invoice_id,
                fee_category=it.fee_category,
                description=it.description,
                amount=it.amount
            )
            for it in invoice.items
        ],
        payments=[]
    )


# --- 3. Payments & Receipts ---
@router.post("/payments", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def record_fee_payment(
    data: PaymentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    invoice = db.query(Invoice).filter(Invoice.id == data.invoice_id, Invoice.school_id == school_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than 0")

    if data.amount > invoice.due_amount:
        raise HTTPException(
            status_code=400,
            detail=f"Payment amount (₹{data.amount}) exceeds outstanding balance (₹{invoice.due_amount})"
        )

    receipt_num = generate_receipt_number(db, school_id)
    pay_date = data.payment_date or date.today()

    payment = Payment(
        school_id=school_id,
        invoice_id=invoice.id,
        student_id=invoice.student_id,
        receipt_number=receipt_num,
        amount=data.amount,
        payment_method=data.payment_method,
        payment_date=pay_date,
        transaction_reference=data.transaction_reference,
        collected_by_id=current_user.id,
        status="Success",
        notes=data.notes
    )
    db.add(payment)

    # Update Invoice Balance
    invoice.paid_amount += data.amount
    invoice.due_amount = max(0.0, invoice.total_amount - invoice.paid_amount)
    if invoice.due_amount == 0.0:
        invoice.status = "Paid"
    else:
        invoice.status = "Partially Paid"

    db.commit()
    db.refresh(payment)

    log_activity(
        db=db,
        user=current_user,
        action="FEE_PAYMENT_COLLECTED",
        entity_type="Payment",
        entity_id=str(payment.id),
        details={
            "receipt_number": payment.receipt_number,
            "amount": payment.amount,
            "invoice_number": invoice.invoice_number
        }
    )

    student = db.query(Student).filter(Student.id == invoice.student_id).first()
    return PaymentOut(
        id=payment.id,
        school_id=payment.school_id,
        invoice_id=payment.invoice_id,
        student_id=payment.student_id,
        receipt_number=payment.receipt_number,
        amount=payment.amount,
        payment_method=payment.payment_method,
        payment_date=payment.payment_date,
        transaction_reference=payment.transaction_reference,
        status=payment.status,
        notes=payment.notes,
        created_at=payment.created_at,
        student_name=student.full_name if student else None,
        student_code=student.student_id if student else None,
        invoice_number=invoice.invoice_number,
        collected_by_name=current_user.full_name
    )


@router.get("/receipts", response_model=List[PaymentOut])
def list_receipts(
    student_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(Payment)
        .options(joinedload(Payment.student), joinedload(Payment.invoice), joinedload(Payment.collected_by))
        .filter(Payment.school_id == school_id)
    )
    if student_id:
        query = query.filter(Payment.student_id == student_id)

    payments = query.order_by(Payment.created_at.desc()).all()
    return [
        PaymentOut(
            id=p.id,
            school_id=p.school_id,
            invoice_id=p.invoice_id,
            student_id=p.student_id,
            receipt_number=p.receipt_number,
            amount=p.amount,
            payment_method=p.payment_method,
            payment_date=p.payment_date,
            transaction_reference=p.transaction_reference,
            status=p.status,
            notes=p.notes,
            created_at=p.created_at,
            student_name=p.student.full_name if p.student else None,
            student_code=p.student.student_id if p.student else None,
            invoice_number=p.invoice.invoice_number if p.invoice else None,
            collected_by_name=p.collected_by.full_name if p.collected_by else None
        )
        for p in payments
    ]


# --- 4. Expenses & Accounting ---
@router.get("/expenses", response_model=List[ExpenseOut])
def list_expenses(
    category: Optional[str] = None,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = db.query(Expense).options(joinedload(Expense.recorded_by)).filter(Expense.school_id == school_id)
    if category and category != "all":
        query = query.filter(Expense.category == category)

    expenses = query.order_by(Expense.expense_date.desc()).all()
    return [
        ExpenseOut(
            id=ex.id,
            school_id=ex.school_id,
            academic_year_id=ex.academic_year_id,
            voucher_number=ex.voucher_number,
            category=ex.category,
            title=ex.title,
            amount=ex.amount,
            payment_method=ex.payment_method,
            expense_date=ex.expense_date,
            vendor_name=ex.vendor_name,
            notes=ex.notes,
            created_at=ex.created_at,
            recorded_by_name=ex.recorded_by.full_name if ex.recorded_by else None
        )
        for ex in expenses
    ]


@router.post("/expenses", response_model=ExpenseOut, status_code=status.HTTP_201_CREATED)
def record_expense(
    data: ExpenseCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    acad_id = data.academic_year_id
    if not acad_id:
        cur_year = db.query(AcademicYear).filter(AcademicYear.school_id == school_id, AcademicYear.is_current == True).first()
        acad_id = cur_year.id if cur_year else 1

    voucher = generate_voucher_number(db, school_id)
    exp = Expense(
        school_id=school_id,
        academic_year_id=acad_id,
        voucher_number=voucher,
        category=data.category,
        title=data.title,
        amount=data.amount,
        payment_method=data.payment_method,
        expense_date=data.expense_date or date.today(),
        vendor_name=data.vendor_name,
        notes=data.notes,
        recorded_by_id=current_user.id
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)

    log_activity(
        db=db,
        user=current_user,
        action="EXPENSE_RECORDED",
        entity_type="Expense",
        entity_id=str(exp.id),
        details={"voucher_number": exp.voucher_number, "amount": exp.amount}
    )

    return ExpenseOut(
        id=exp.id,
        school_id=exp.school_id,
        academic_year_id=exp.academic_year_id,
        voucher_number=exp.voucher_number,
        category=exp.category,
        title=exp.title,
        amount=exp.amount,
        payment_method=exp.payment_method,
        expense_date=exp.expense_date,
        vendor_name=exp.vendor_name,
        notes=exp.notes,
        created_at=exp.created_at,
        recorded_by_name=current_user.full_name
    )


# --- 5. Financial Summary ---
@router.get("/financial-summary", response_model=FinancialSummaryOut)
def get_financial_summary(
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    invoices = db.query(Invoice).filter(Invoice.school_id == school_id, Invoice.is_deleted == False).all()
    payments = db.query(Payment).filter(Payment.school_id == school_id, Payment.status == "Success").all()
    expenses = db.query(Expense).filter(Expense.school_id == school_id).all()

    total_billed = sum(inv.total_amount for inv in invoices)
    total_collected = sum(p.amount for p in payments)
    total_outstanding = sum(inv.due_amount for inv in invoices)
    total_expenses = sum(ex.amount for ex in expenses)
    collection_rate = round((total_collected / total_billed * 100), 1) if total_billed > 0 else 0.0

    methods_dist = {}
    for p in payments:
        methods_dist[p.payment_method] = methods_dist.get(p.payment_method, 0.0) + p.amount

    # Category collections from invoice items
    cat_dist = {}
    for inv in invoices:
        for it in inv.items:
            cat_dist[it.fee_category] = cat_dist.get(it.fee_category, 0.0) + it.amount

    return FinancialSummaryOut(
        total_billed=total_billed,
        total_collected=total_collected,
        total_outstanding=total_outstanding,
        collection_rate_percentage=collection_rate,
        total_expenses=total_expenses,
        net_operating_balance=total_collected - total_expenses,
        payment_method_distribution=methods_dist,
        category_collection=cat_dist
    )
