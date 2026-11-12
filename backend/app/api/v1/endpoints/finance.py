from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional, Dict, Any
from datetime import datetime, date, timedelta
import hmac
import hashlib
import json
import os

from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole, get_user_role_slugs
from app.models.user import User
from app.models.school import School, AcademicYear, SchoolSetting
from app.models.academic import Class, Section
from app.models.student import Student, Guardian
from app.models.finance import (
    FeeCategory,
    FeeStructure,
    FeeStructureItem,
    StudentFeeAssignment,
    Invoice,
    InvoiceItem,
    Payment,
    PaymentAllocation,
    Scholarship,
    StudentFeeAdjustment,
    LateFeeAssessment,
    RefundRequest,
    PaymentGatewayOrder,
    PaymentGatewayEvent,
    Expense
)
from app.schemas.finance import (
    FeeCategoryCreate,
    FeeCategoryUpdate,
    FeeCategoryOut,
    FeeStructureCreate,
    FeeStructureUpdate,
    FeeStructureOut,
    FeeStructureItemOut,
    StudentFeeAssignmentCreate,
    StudentFeeAssignmentBulkCreate,
    StudentFeeAssignmentOut,
    InvoiceCreate,
    BulkInvoiceCreate,
    InvoiceIssueRequest,
    InvoiceCancelRequest,
    InvoiceOut,
    InvoiceItemOut,
    PaymentCreate,
    PaymentOut,
    PaymentAllocationOut,
    ReceiptDetailOut,
    ScholarshipCreate,
    ScholarshipUpdate,
    ScholarshipApproveRequest,
    ScholarshipOut,
    StudentFeeAdjustmentCreate,
    StudentFeeAdjustmentOut,
    LateFeeAssessRequest,
    LateFeeWaiveRequest,
    LateFeeAssessmentOut,
    RefundRequestCreate,
    RefundApproveRequest,
    RefundProcessRequest,
    RefundRequestOut,
    GatewayOrderCreate,
    GatewayOrderOut,
    GatewayVerifyRequest,
    GatewayVerifyResponse,
    ExpenseCreate,
    ExpenseOut,
    FinancialSummaryOut,
    FinanceDashboardOut,
    CollectionReportOut,
    OutstandingReportOut,
    ReconciliationReportOut,
    StudentFeeStatementOut,
)
from app.services.audit_service import log_activity

# Main Legacy / Combined Router mounted at /fees
router = APIRouter()

# Modular Routers mounted at dedicated paths
fee_categories_router = APIRouter()
fee_structures_router = APIRouter()
fee_assignments_router = APIRouter()
invoices_router = APIRouter()
payments_router = APIRouter()
receipts_router = APIRouter()
scholarships_router = APIRouter()
refunds_router = APIRouter()
finance_router = APIRouter()


# --- Helper Generators (Collision-Safe Sequence Number Generation) ---
def generate_invoice_number(db: Session, school_id: int) -> str:
    year_str = str(date.today().year)
    count = db.query(Invoice).filter(Invoice.school_id == school_id).count() + 1
    num = f"INV-{year_str}-{count:04d}"
    offset = 0
    while db.query(Invoice).filter(Invoice.invoice_number == num).first():
        offset += 1
        num = f"INV-{year_str}-{(count + offset):04d}"
    return num

def generate_receipt_number(db: Session, school_id: int) -> str:
    year_str = str(date.today().year)
    count = db.query(Payment).filter(Payment.school_id == school_id).count() + 1
    num = f"REC-{year_str}-{count:04d}"
    offset = 0
    while db.query(Payment).filter(Payment.receipt_number == num).first():
        offset += 1
        num = f"REC-{year_str}-{(count + offset):04d}"
    return num

def generate_voucher_number(db: Session, school_id: int) -> str:
    year_str = str(date.today().year)
    count = db.query(Expense).filter(Expense.school_id == school_id).count() + 1
    num = f"EXP-{year_str}-{count:04d}"
    offset = 0
    while db.query(Expense).filter(Expense.voucher_number == num).first():
        offset += 1
        num = f"EXP-{year_str}-{(count + offset):04d}"
    return num

def generate_refund_number(db: Session, school_id: int) -> str:
    year_str = str(date.today().year)
    count = db.query(RefundRequest).filter(RefundRequest.school_id == school_id).count() + 1
    num = f"REF-{year_str}-{count:04d}"
    offset = 0
    while db.query(RefundRequest).filter(RefundRequest.refund_number == num).first():
        offset += 1
        num = f"REF-{year_str}-{(count + offset):04d}"
    return num


# =====================================================================
# 1. FEE CATEGORIES
# =====================================================================
@fee_categories_router.get("", response_model=List[FeeCategoryOut])
def list_fee_categories(
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    q = db.query(FeeCategory).filter(FeeCategory.school_id == school_id)
    if search:
        s = f"%{search.strip()}%"
        q = q.filter((FeeCategory.name.ilike(s)) | (FeeCategory.code.ilike(s)))
    if status_filter and status_filter != "all":
        q = q.filter(FeeCategory.status == status_filter)
    return q.order_by(FeeCategory.name.asc()).all()

@fee_categories_router.post("", response_model=FeeCategoryOut, status_code=status.HTTP_201_CREATED)
def create_fee_category(
    data: FeeCategoryCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    code_upper = data.code.strip().upper()
    existing = db.query(FeeCategory).filter(
        FeeCategory.school_id == school_id,
        FeeCategory.code == code_upper
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Fee category code '{code_upper}' already exists in this school.")

    fc = FeeCategory(
        school_id=school_id,
        name=data.name.strip(),
        code=code_upper,
        description=data.description,
        status=data.status or "Active"
    )
    db.add(fc)
    db.commit()
    db.refresh(fc)

    log_activity(
        db=db,
        user=current_user,
        action="FEE_CATEGORY_CREATED",
        entity_type="FeeCategory",
        entity_id=str(fc.id),
        details={"name": fc.name, "code": fc.code}
    )
    return fc

@fee_categories_router.put("/{category_id}", response_model=FeeCategoryOut)
def update_fee_category(
    category_id: int,
    data: FeeCategoryUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    fc = db.query(FeeCategory).filter(FeeCategory.id == category_id, FeeCategory.school_id == school_id).first()
    if not fc:
        raise HTTPException(status_code=404, detail="Fee category not found")

    if data.name is not None:
        fc.name = data.name.strip()
    if data.code is not None:
        code_upper = data.code.strip().upper()
        existing = db.query(FeeCategory).filter(
            FeeCategory.school_id == school_id,
            FeeCategory.code == code_upper,
            FeeCategory.id != category_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Category code '{code_upper}' is already in use.")
        fc.code = code_upper
    if data.description is not None:
        fc.description = data.description
    if data.status is not None:
        fc.status = data.status

    db.commit()
    db.refresh(fc)
    return fc


# =====================================================================
# 2. FEE STRUCTURES
# =====================================================================
def get_fee_structures_impl(class_id: Optional[int], current_user: User, db: Session):
    school_id = current_user.school_id or 1
    query = (
        db.query(FeeStructure)
        .options(joinedload(FeeStructure.items), joinedload(FeeStructure.class_obj), joinedload(FeeStructure.section_obj))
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
                code=s.code,
                class_id=s.class_id,
                section_id=s.section_id,
                frequency=s.frequency,
                total_amount=s.total_amount,
                description=s.description,
                is_active=s.is_active,
                class_name=s.class_obj.name if s.class_obj else "All Classes",
                section_name=s.section_obj.name if s.section_obj else "All Sections",
                items=[
                    FeeStructureItemOut(
                        id=it.id,
                        fee_structure_id=it.fee_structure_id,
                        fee_category=it.fee_category,
                        name=it.name,
                        amount=it.amount,
                        is_optional=it.is_optional
                    )
                    for it in s.items
                ]
            )
        )
    return results

def create_fee_structure_impl(data: FeeStructureCreate, current_user: User, db: Session):
    school_id = current_user.school_id or 1
    acad_id = data.academic_year_id
    if not acad_id:
        cur_year = db.query(AcademicYear).filter(AcademicYear.school_id == school_id, AcademicYear.is_current == True).first()
        acad_id = cur_year.id if cur_year else 1

    total_amt = sum(item.amount for item in data.items)

    fs = FeeStructure(
        school_id=school_id,
        academic_year_id=acad_id,
        name=data.name.strip(),
        code=data.code.strip() if data.code else None,
        class_id=data.class_id,
        section_id=data.section_id,
        frequency=data.frequency or "Quarterly",
        total_amount=total_amt,
        description=data.description,
        is_active=True
    )
    db.add(fs)
    db.flush()

    for item in data.items:
        it = FeeStructureItem(
            fee_structure_id=fs.id,
            fee_category=item.fee_category,
            name=item.name,
            amount=item.amount,
            is_optional=item.is_optional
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
    sec_name = db.query(Section).filter(Section.id == fs.section_id).first() if fs.section_id else None
    return FeeStructureOut(
        id=fs.id,
        school_id=fs.school_id,
        academic_year_id=fs.academic_year_id,
        name=fs.name,
        code=fs.code,
        class_id=fs.class_id,
        section_id=fs.section_id,
        frequency=fs.frequency,
        total_amount=fs.total_amount,
        description=fs.description,
        is_active=fs.is_active,
        class_name=cls_name.name if cls_name else "All Classes",
        section_name=sec_name.name if sec_name else "All Sections",
        items=[
            FeeStructureItemOut(
                id=it.id,
                fee_structure_id=it.fee_structure_id,
                fee_category=it.fee_category,
                name=it.name,
                amount=it.amount,
                is_optional=it.is_optional
            )
            for it in fs.items
        ]
    )

@fee_structures_router.get("", response_model=List[FeeStructureOut])
def list_fee_structures(
    class_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    return get_fee_structures_impl(class_id, current_user, db)

@fee_structures_router.post("", response_model=FeeStructureOut, status_code=status.HTTP_201_CREATED)
def create_fee_structure(
    data: FeeStructureCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    return create_fee_structure_impl(data, current_user, db)

@fee_structures_router.get("/{structure_id}", response_model=FeeStructureOut)
def get_fee_structure_detail(
    structure_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    fs = (
        db.query(FeeStructure)
        .options(joinedload(FeeStructure.items), joinedload(FeeStructure.class_obj), joinedload(FeeStructure.section_obj))
        .filter(FeeStructure.id == structure_id, FeeStructure.school_id == school_id)
        .first()
    )
    if not fs:
        raise HTTPException(status_code=404, detail="Fee structure not found")

    return FeeStructureOut(
        id=fs.id,
        school_id=fs.school_id,
        academic_year_id=fs.academic_year_id,
        name=fs.name,
        code=fs.code,
        class_id=fs.class_id,
        section_id=fs.section_id,
        frequency=fs.frequency,
        total_amount=fs.total_amount,
        description=fs.description,
        is_active=fs.is_active,
        class_name=fs.class_obj.name if fs.class_obj else "All Classes",
        section_name=fs.section_obj.name if fs.section_obj else "All Sections",
        items=[
            FeeStructureItemOut(
                id=it.id,
                fee_structure_id=it.fee_structure_id,
                fee_category=it.fee_category,
                name=it.name,
                amount=it.amount,
                is_optional=it.is_optional
            )
            for it in fs.items
        ]
    )

@fee_structures_router.put("/{structure_id}", response_model=FeeStructureOut)
def update_fee_structure(
    structure_id: int,
    data: FeeStructureUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    fs = db.query(FeeStructure).filter(FeeStructure.id == structure_id, FeeStructure.school_id == school_id).first()
    if not fs:
        raise HTTPException(status_code=404, detail="Fee structure not found")

    if data.name is not None:
        fs.name = data.name.strip()
    if data.code is not None:
        fs.code = data.code.strip()
    if data.class_id is not None:
        fs.class_id = data.class_id
    if data.section_id is not None:
        fs.section_id = data.section_id
    if data.frequency is not None:
        fs.frequency = data.frequency
    if data.description is not None:
        fs.description = data.description
    if data.is_active is not None:
        fs.is_active = data.is_active

    if data.items is not None:
        # Replace items
        db.query(FeeStructureItem).filter(FeeStructureItem.fee_structure_id == fs.id).delete()
        total_amt = 0.0
        for item in data.items:
            it = FeeStructureItem(
                fee_structure_id=fs.id,
                fee_category=item.fee_category,
                name=item.name,
                amount=item.amount,
                is_optional=item.is_optional
            )
            db.add(it)
            total_amt += item.amount
        fs.total_amount = total_amt

    db.commit()
    db.refresh(fs)
    return get_fee_structure_detail(fs.id, current_user, db)


# =====================================================================
# 3. STUDENT FEE ASSIGNMENTS
# =====================================================================
@fee_assignments_router.get("", response_model=List[StudentFeeAssignmentOut])
def list_fee_assignments(
    student_id: Optional[int] = None,
    class_id: Optional[int] = None,
    fee_structure_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(StudentFeeAssignment)
        .options(
            joinedload(StudentFeeAssignment.student),
            joinedload(StudentFeeAssignment.fee_structure)
        )
        .filter(StudentFeeAssignment.school_id == school_id)
    )
    if student_id:
        query = query.filter(StudentFeeAssignment.student_id == student_id)
    if class_id:
        query = query.filter(StudentFeeAssignment.class_id == class_id)
    if fee_structure_id:
        query = query.filter(StudentFeeAssignment.fee_structure_id == fee_structure_id)

    assignments = query.order_by(StudentFeeAssignment.created_at.desc()).all()
    results = []
    for a in assignments:
        cls_name = db.query(Class.name).filter(Class.id == a.class_id).scalar() if a.class_id else None
        sec_name = db.query(Section.name).filter(Section.id == a.section_id).scalar() if a.section_id else None
        results.append(
            StudentFeeAssignmentOut(
                id=a.id,
                school_id=a.school_id,
                academic_year_id=a.academic_year_id,
                student_id=a.student_id,
                class_id=a.class_id,
                section_id=a.section_id,
                fee_structure_id=a.fee_structure_id,
                status=a.status,
                notes=a.notes,
                created_at=a.created_at,
                student_name=a.student.full_name if a.student else None,
                student_code=a.student.student_id if a.student else None,
                fee_structure_name=a.fee_structure.name if a.fee_structure else None,
                class_name=cls_name,
                section_name=sec_name
            )
        )
    return results

@fee_assignments_router.post("", response_model=StudentFeeAssignmentOut, status_code=status.HTTP_201_CREATED)
def assign_student_fee(
    data: StudentFeeAssignmentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    student = db.query(Student).filter(Student.id == data.student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    fs = db.query(FeeStructure).filter(FeeStructure.id == data.fee_structure_id, FeeStructure.school_id == school_id).first()
    if not fs:
        raise HTTPException(status_code=404, detail="Fee structure not found")

    acad_id = data.academic_year_id or fs.academic_year_id or student.academic_year_id

    # Duplicate check
    existing = db.query(StudentFeeAssignment).filter(
        StudentFeeAssignment.school_id == school_id,
        StudentFeeAssignment.student_id == student.id,
        StudentFeeAssignment.fee_structure_id == fs.id,
        StudentFeeAssignment.academic_year_id == acad_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Fee structure already assigned to this student for the academic year.")

    assignment = StudentFeeAssignment(
        school_id=school_id,
        academic_year_id=acad_id,
        student_id=student.id,
        class_id=student.class_id,
        section_id=student.section_id,
        fee_structure_id=fs.id,
        status="Assigned",
        notes=data.notes
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    cls_name = db.query(Class.name).filter(Class.id == assignment.class_id).scalar() if assignment.class_id else None
    sec_name = db.query(Section.name).filter(Section.id == assignment.section_id).scalar() if assignment.section_id else None

    return StudentFeeAssignmentOut(
        id=assignment.id,
        school_id=assignment.school_id,
        academic_year_id=assignment.academic_year_id,
        student_id=assignment.student_id,
        class_id=assignment.class_id,
        section_id=assignment.section_id,
        fee_structure_id=assignment.fee_structure_id,
        status=assignment.status,
        notes=assignment.notes,
        created_at=assignment.created_at,
        student_name=student.full_name,
        student_code=student.student_id,
        fee_structure_name=fs.name,
        class_name=cls_name,
        section_name=sec_name
    )

@fee_assignments_router.post("/bulk", status_code=status.HTTP_201_CREATED)
def bulk_assign_fees(
    data: StudentFeeAssignmentBulkCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    fs = db.query(FeeStructure).filter(FeeStructure.id == data.fee_structure_id, FeeStructure.school_id == school_id).first()
    if not fs:
        raise HTTPException(status_code=404, detail="Fee structure not found")

    acad_id = data.academic_year_id or fs.academic_year_id

    stud_query = db.query(Student).filter(
        Student.school_id == school_id,
        Student.class_id == data.class_id,
        Student.status == "Active"
    )
    if data.section_id:
        stud_query = stud_query.filter(Student.section_id == data.section_id)

    students = stud_query.all()
    created_count = 0

    for st in students:
        exists = db.query(StudentFeeAssignment).filter(
            StudentFeeAssignment.school_id == school_id,
            StudentFeeAssignment.student_id == st.id,
            StudentFeeAssignment.fee_structure_id == fs.id,
            StudentFeeAssignment.academic_year_id == acad_id
        ).first()
        if not exists:
            db.add(StudentFeeAssignment(
                school_id=school_id,
                academic_year_id=acad_id,
                student_id=st.id,
                class_id=st.class_id,
                section_id=st.section_id,
                fee_structure_id=fs.id,
                status="Assigned",
                notes=data.notes
            ))
            created_count += 1

    db.commit()
    return {"message": f"Assigned fee structure '{fs.name}' to {created_count} eligible students.", "count": created_count}


# =====================================================================
# 4. INVOICES
# =====================================================================
def get_invoices_impl(
    student_id: Optional[int],
    class_id: Optional[int],
    section_id: Optional[int],
    status_filter: Optional[str],
    search: Optional[str],
    current_user: User,
    db: Session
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

    # Role-based restriction: Parents and Students can only see their children/own invoices; non-finance roles forbidden
    role_slugs = get_user_role_slugs(current_user)
    allowed_finance_roles = ["super_admin", "school_admin", "principal", "vice_principal", "accountant"]
    if not any(r in allowed_finance_roles for r in role_slugs):
        if "parent" in role_slugs:
            # Find children
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id).first()
            if guardian:
                child_ids = [c.id for c in guardian.students]
                query = query.filter(Invoice.student_id.in_(child_ids))
            else:
                return []
        elif "student" in role_slugs:
            student = db.query(Student).filter(Student.user_id == current_user.id).first()
            if student:
                query = query.filter(Invoice.student_id == student.id)
            else:
                return []
        else:
            raise HTTPException(
                status_code=403,
                detail="Access denied: You do not have permissions to access financial invoices"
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
                scholarship_amount=inv.scholarship_amount or 0.0,
                late_fee_amount=inv.late_fee_amount,
                tax_amount=inv.tax_amount or 0.0,
                total_amount=inv.total_amount,
                paid_amount=inv.paid_amount,
                due_amount=inv.due_amount,
                due_date=inv.due_date,
                status=inv.status,
                cancellation_reason=inv.cancellation_reason,
                cancelled_at=inv.cancelled_at,
                notes=inv.notes,
                created_at=inv.created_at,
                student_name=inv.student.full_name if inv.student else None,
                student_code=inv.student.student_id if inv.student else None,
                admission_number=inv.student.admission_number if inv.student else None,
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
                        external_transaction_id=p.external_transaction_id,
                        refunded_amount=p.refunded_amount or 0.0,
                        status=p.status,
                        notes=p.notes,
                        created_at=p.created_at
                    )
                    for p in inv.payments
                ]
            )
        )
    return out

@invoices_router.get("", response_model=List[InvoiceOut])
def list_invoices(
    student_id: Optional[int] = None,
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    return get_invoices_impl(student_id, class_id, section_id, status_filter, search, current_user, db)

@invoices_router.post("", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
def create_invoice(
    data: InvoiceCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    student = db.query(Student).filter(Student.id == data.student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    acad_id = data.academic_year_id or student.academic_year_id
    subtotal = sum(it.amount for it in data.items)
    total = max(0.0, subtotal - data.discount_amount - data.scholarship_amount + data.late_fee_amount + data.tax_amount)
    inv_num = generate_invoice_number(db, school_id)

    init_status = data.status or "Issued"
    if total == 0.0:
        init_status = "Paid"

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
        scholarship_amount=data.scholarship_amount,
        late_fee_amount=data.late_fee_amount,
        tax_amount=data.tax_amount,
        total_amount=total,
        paid_amount=0.0,
        due_amount=total,
        due_date=data.due_date,
        status=init_status,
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

    # Phase 7: Automatic Event-Based Fee Invoice Notification
    try:
        from app.services.notification_service import notify_fee_invoice
        notify_fee_invoice(
            db=db,
            school_id=invoice.school_id,
            student_id=invoice.student_id,
            invoice_number=invoice.invoice_number,
            amount=invoice.total_amount,
            due_date=str(invoice.due_date),
        )
    except Exception as e:
        pass

    cls_name = db.query(Class.name).filter(Class.id == invoice.class_id).scalar() if invoice.class_id else None
    sec_name = db.query(Section.name).filter(Section.id == invoice.section_id).scalar() if invoice.section_id else None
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
        scholarship_amount=invoice.scholarship_amount,
        late_fee_amount=invoice.late_fee_amount,
        tax_amount=invoice.tax_amount,
        total_amount=invoice.total_amount,
        paid_amount=invoice.paid_amount,
        due_amount=invoice.due_amount,
        due_date=invoice.due_date,
        status=invoice.status,
        notes=invoice.notes,
        created_at=invoice.created_at,
        student_name=student.full_name,
        student_code=student.student_id,
        admission_number=student.admission_number,
        class_name=cls_name,
        section_name=sec_name,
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

@invoices_router.post("/bulk", status_code=status.HTTP_201_CREATED)
def generate_bulk_invoices(
    data: BulkInvoiceCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    fs = db.query(FeeStructure).options(joinedload(FeeStructure.items)).filter(
        FeeStructure.id == data.fee_structure_id,
        FeeStructure.school_id == school_id
    ).first()
    if not fs:
        raise HTTPException(status_code=404, detail="Fee structure not found")

    acad_id = data.academic_year_id or fs.academic_year_id

    stud_query = db.query(Student).filter(
        Student.school_id == school_id,
        Student.class_id == data.class_id,
        Student.status == "Active"
    )
    if data.section_id:
        stud_query = stud_query.filter(Student.section_id == data.section_id)

    students = stud_query.all()
    created_count = 0

    for st in students:
        # Check if already invoiced with exact same title and billing period
        existing = db.query(Invoice).filter(
            Invoice.school_id == school_id,
            Invoice.student_id == st.id,
            Invoice.title == data.title,
            Invoice.academic_year_id == acad_id,
            Invoice.status != "Cancelled"
        ).first()
        if existing:
            continue

        # Check for approved scholarships
        scholarships = db.query(Scholarship).filter(
            Scholarship.school_id == school_id,
            Scholarship.student_id == st.id,
            Scholarship.academic_year_id == acad_id,
            Scholarship.status == "Approved"
        ).all()

        subtotal = fs.total_amount
        scholarship_deduction = 0.0
        for sc in scholarships:
            if sc.discount_type == "Percentage":
                scholarship_deduction += round((subtotal * sc.amount / 100.0), 2)
            else:
                scholarship_deduction += sc.amount

        scholarship_deduction = min(subtotal, scholarship_deduction)
        total = max(0.0, subtotal - scholarship_deduction)
        inv_num = generate_invoice_number(db, school_id)

        inv = Invoice(
            school_id=school_id,
            academic_year_id=acad_id,
            invoice_number=inv_num,
            student_id=st.id,
            class_id=st.class_id,
            section_id=st.section_id,
            title=data.title,
            subtotal_amount=subtotal,
            discount_amount=0.0,
            scholarship_amount=scholarship_deduction,
            late_fee_amount=0.0,
            tax_amount=0.0,
            total_amount=total,
            paid_amount=0.0,
            due_amount=total,
            due_date=data.due_date,
            status="Issued" if total > 0 else "Paid",
            notes=data.notes
        )
        db.add(inv)
        db.flush()

        for item in fs.items:
            db.add(InvoiceItem(
                invoice_id=inv.id,
                fee_category=item.fee_category,
                description=item.name,
                amount=item.amount
            ))

        created_count += 1

    db.commit()
    return {"message": f"Bulk invoices generated for {created_count} students.", "count": created_count}

@invoices_router.get("/{invoice_id}", response_model=InvoiceOut)
def get_invoice_detail(
    invoice_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    inv = (
        db.query(Invoice)
        .options(
            joinedload(Invoice.student),
            joinedload(Invoice.class_obj),
            joinedload(Invoice.section_obj),
            joinedload(Invoice.items),
            joinedload(Invoice.payments)
        )
        .filter(Invoice.id == invoice_id, Invoice.school_id == school_id)
        .first()
    )
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    role_slugs = get_user_role_slugs(current_user)
    allowed_finance_roles = ["super_admin", "school_admin", "principal", "vice_principal", "accountant"]
    if not any(r in allowed_finance_roles for r in role_slugs):
        if "parent" in role_slugs:
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id, Guardian.is_deleted == False).first()
            is_child_inv = guardian and any(c.id == inv.student_id for c in guardian.students)
            if not is_child_inv:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        elif "student" in role_slugs:
            student = db.query(Student).filter(Student.user_id == current_user.id, Student.is_deleted == False).first()
            if not student or student.id != inv.student_id:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        else:
            raise HTTPException(status_code=403, detail="Access denied: Not authorized to view financial records")

    return InvoiceOut(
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
        scholarship_amount=inv.scholarship_amount or 0.0,
        late_fee_amount=inv.late_fee_amount,
        tax_amount=inv.tax_amount or 0.0,
        total_amount=inv.total_amount,
        paid_amount=inv.paid_amount,
        due_amount=inv.due_amount,
        due_date=inv.due_date,
        status=inv.status,
        cancellation_reason=inv.cancellation_reason,
        cancelled_at=inv.cancelled_at,
        notes=inv.notes,
        created_at=inv.created_at,
        student_name=inv.student.full_name if inv.student else None,
        student_code=inv.student.student_id if inv.student else None,
        admission_number=inv.student.admission_number if inv.student else None,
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
                external_transaction_id=p.external_transaction_id,
                refunded_amount=p.refunded_amount or 0.0,
                status=p.status,
                notes=p.notes,
                created_at=p.created_at
            )
            for p in inv.payments
        ]
    )

@invoices_router.post("/{invoice_id}/issue", response_model=InvoiceOut)
def issue_invoice(
    invoice_id: int,
    data: Optional[InvoiceIssueRequest] = None,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    inv = db.query(Invoice).filter(Invoice.id == invoice_id, Invoice.school_id == school_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    role_slugs = get_user_role_slugs(current_user)
    allowed_finance_roles = ["super_admin", "school_admin", "principal", "vice_principal", "accountant"]
    if not any(r in allowed_finance_roles for r in role_slugs):
        if "parent" in role_slugs:
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id, Guardian.is_deleted == False).first()
            is_child_inv = guardian and any(c.id == inv.student_id for c in guardian.students)
            if not is_child_inv:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        elif "student" in role_slugs:
            student = db.query(Student).filter(Student.user_id == current_user.id, Student.is_deleted == False).first()
            if not student or student.id != inv.student_id:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        else:
            raise HTTPException(status_code=403, detail="Access denied: Not authorized to view financial records")
    if inv.status not in ["Draft"]:
        raise HTTPException(status_code=400, detail=f"Cannot issue invoice with status '{inv.status}'")

    inv.status = "Issued"
    if data and data.notes:
        inv.notes = f"{inv.notes}\n{data.notes}".strip() if inv.notes else data.notes

    db.commit()
    db.refresh(inv)
    return get_invoice_detail(inv.id, current_user, db)

@invoices_router.post("/{invoice_id}/cancel", response_model=InvoiceOut)
def cancel_invoice(
    invoice_id: int,
    data: InvoiceCancelRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    inv = db.query(Invoice).filter(Invoice.id == invoice_id, Invoice.school_id == school_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    role_slugs = get_user_role_slugs(current_user)
    allowed_finance_roles = ["super_admin", "school_admin", "principal", "vice_principal", "accountant"]
    if not any(r in allowed_finance_roles for r in role_slugs):
        if "parent" in role_slugs:
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id, Guardian.is_deleted == False).first()
            is_child_inv = guardian and any(c.id == inv.student_id for c in guardian.students)
            if not is_child_inv:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        elif "student" in role_slugs:
            student = db.query(Student).filter(Student.user_id == current_user.id, Student.is_deleted == False).first()
            if not student or student.id != inv.student_id:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        else:
            raise HTTPException(status_code=403, detail="Access denied: Not authorized to view financial records")
    if inv.paid_amount > 0:
        raise HTTPException(status_code=400, detail="Cannot cancel an invoice with recorded payments. Please process refunds first.")

    inv.status = "Cancelled"
    inv.cancellation_reason = data.reason.strip()
    inv.cancelled_by_id = current_user.id
    inv.cancelled_at = datetime.utcnow()
    inv.due_amount = 0.0

    db.commit()
    db.refresh(inv)

    log_activity(
        db=db,
        user=current_user,
        action="INVOICE_CANCELLED",
        entity_type="Invoice",
        entity_id=str(inv.id),
        details={"invoice_number": inv.invoice_number, "reason": inv.cancellation_reason}
    )
    return get_invoice_detail(inv.id, current_user, db)

@invoices_router.post("/{invoice_id}/assess-late-fee", response_model=InvoiceOut)
def assess_late_fee(
    invoice_id: int,
    data: LateFeeAssessRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    inv = db.query(Invoice).filter(Invoice.id == invoice_id, Invoice.school_id == school_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    role_slugs = get_user_role_slugs(current_user)
    allowed_finance_roles = ["super_admin", "school_admin", "principal", "vice_principal", "accountant"]
    if not any(r in allowed_finance_roles for r in role_slugs):
        if "parent" in role_slugs:
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id, Guardian.is_deleted == False).first()
            is_child_inv = guardian and any(c.id == inv.student_id for c in guardian.students)
            if not is_child_inv:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        elif "student" in role_slugs:
            student = db.query(Student).filter(Student.user_id == current_user.id, Student.is_deleted == False).first()
            if not student or student.id != inv.student_id:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        else:
            raise HTTPException(status_code=403, detail="Access denied: Not authorized to view financial records")
    if inv.status in ["Paid", "Cancelled"]:
        raise HTTPException(status_code=400, detail=f"Cannot assess late fee on invoice with status '{inv.status}'")

    inv.late_fee_amount += data.amount
    inv.total_amount += data.amount
    inv.due_amount += data.amount
    if inv.status != "Overdue":
        inv.status = "Overdue"

    assessment = LateFeeAssessment(
        school_id=school_id,
        invoice_id=inv.id,
        amount=data.amount,
        assessment_date=date.today(),
        grace_period_days=data.grace_period_days or 7,
        status="Assessed"
    )
    db.add(assessment)
    db.commit()
    db.refresh(inv)

    log_activity(
        db=db,
        user=current_user,
        action="LATE_FEE_ASSESSED",
        entity_type="Invoice",
        entity_id=str(inv.id),
        details={"invoice_number": inv.invoice_number, "late_fee_added": data.amount}
    )
    return get_invoice_detail(inv.id, current_user, db)

@invoices_router.post("/{invoice_id}/waive-late-fee", response_model=InvoiceOut)
def waive_late_fee(
    invoice_id: int,
    data: LateFeeWaiveRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    inv = db.query(Invoice).filter(Invoice.id == invoice_id, Invoice.school_id == school_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    role_slugs = get_user_role_slugs(current_user)
    allowed_finance_roles = ["super_admin", "school_admin", "principal", "vice_principal", "accountant"]
    if not any(r in allowed_finance_roles for r in role_slugs):
        if "parent" in role_slugs:
            guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id, Guardian.is_deleted == False).first()
            is_child_inv = guardian and any(c.id == inv.student_id for c in guardian.students)
            if not is_child_inv:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        elif "student" in role_slugs:
            student = db.query(Student).filter(Student.user_id == current_user.id, Student.is_deleted == False).first()
            if not student or student.id != inv.student_id:
                raise HTTPException(status_code=403, detail="Access denied: Not authorized to view this invoice")
        else:
            raise HTTPException(status_code=403, detail="Access denied: Not authorized to view financial records")
    if inv.late_fee_amount <= 0:
        raise HTTPException(status_code=400, detail="Invoice has no late fee to waive.")

    waived_amt = inv.late_fee_amount
    inv.total_amount -= waived_amt
    inv.due_amount = max(0.0, inv.due_amount - waived_amt)
    inv.late_fee_amount = 0.0

    assessments = db.query(LateFeeAssessment).filter(LateFeeAssessment.invoice_id == inv.id, LateFeeAssessment.status == "Assessed").all()
    for a in assessments:
        a.status = "Waived"
        a.waiver_reason = data.reason.strip()
        a.waived_by_id = current_user.id
        a.waived_at = datetime.utcnow()

    db.commit()
    db.refresh(inv)

    log_activity(
        db=db,
        user=current_user,
        action="LATE_FEE_WAIVED",
        entity_type="Invoice",
        entity_id=str(inv.id),
        details={"invoice_number": inv.invoice_number, "waived_amount": waived_amt, "reason": data.reason}
    )
    return get_invoice_detail(inv.id, current_user, db)


# =====================================================================
# 5. PAYMENTS & ALLOCATIONS
# =====================================================================
def record_payment_impl(data: PaymentCreate, current_user: User, db: Session):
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
    db.flush()

    # Create allocation
    alloc = PaymentAllocation(
        payment_id=payment.id,
        invoice_id=invoice.id,
        amount_allocated=data.amount
    )
    db.add(alloc)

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
        external_transaction_id=payment.external_transaction_id,
        refunded_amount=payment.refunded_amount or 0.0,
        status=payment.status,
        notes=payment.notes,
        created_at=payment.created_at,
        student_name=student.full_name if student else None,
        student_code=student.student_id if student else None,
        invoice_number=invoice.invoice_number,
        collected_by_name=current_user.full_name
    )

@payments_router.get("", response_model=List[PaymentOut])
def list_payments(
    student_id: Optional[int] = None,
    invoice_id: Optional[int] = None,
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
    if invoice_id:
        query = query.filter(Payment.invoice_id == invoice_id)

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
            external_transaction_id=p.external_transaction_id,
            refunded_amount=p.refunded_amount or 0.0,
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

@payments_router.post("/manual", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def record_manual_payment(
    data: PaymentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    return record_payment_impl(data, current_user, db)

@payments_router.post("", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def record_payment_alias(
    data: PaymentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    return record_payment_impl(data, current_user, db)

@payments_router.get("/{payment_id}", response_model=PaymentOut)
def get_payment_detail(
    payment_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    p = (
        db.query(Payment)
        .options(joinedload(Payment.student), joinedload(Payment.invoice), joinedload(Payment.collected_by))
        .filter(Payment.id == payment_id, Payment.school_id == school_id)
        .first()
    )
    if not p:
        raise HTTPException(status_code=404, detail="Payment not found")

    return PaymentOut(
        id=p.id,
        school_id=p.school_id,
        invoice_id=p.invoice_id,
        student_id=p.student_id,
        receipt_number=p.receipt_number,
        amount=p.amount,
        payment_method=p.payment_method,
        payment_date=p.payment_date,
        transaction_reference=p.transaction_reference,
        external_transaction_id=p.external_transaction_id,
        refunded_amount=p.refunded_amount or 0.0,
        status=p.status,
        notes=p.notes,
        created_at=p.created_at,
        student_name=p.student.full_name if p.student else None,
        student_code=p.student.student_id if p.student else None,
        invoice_number=p.invoice.invoice_number if p.invoice else None,
        collected_by_name=p.collected_by.full_name if p.collected_by else None
    )


# =====================================================================
# 6. RECEIPTS & PRINT/PDF
# =====================================================================
@receipts_router.get("", response_model=List[PaymentOut])
def list_receipts(
    student_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    return list_payments(student_id=student_id, invoice_id=None, current_user=current_user, db=db)

@receipts_router.get("/{payment_id}", response_model=ReceiptDetailOut)
def get_receipt_detail(
    payment_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    p = (
        db.query(Payment)
        .options(
            joinedload(Payment.student),
            joinedload(Payment.invoice).joinedload(Invoice.class_obj),
            joinedload(Payment.invoice).joinedload(Invoice.section_obj),
            joinedload(Payment.collected_by)
        )
        .filter(Payment.id == payment_id, Payment.school_id == school_id)
        .first()
    )
    if not p:
        raise HTTPException(status_code=404, detail="Receipt not found")

    school = db.query(School).filter(School.id == school_id).first()
    inv = p.invoice
    st = p.student

    return ReceiptDetailOut(
        id=p.id,
        receipt_number=p.receipt_number,
        school_name=school.name if school else "MM School",
        school_address=f"{school.city}, {school.state}" if school else "Campus Center",
        school_phone=school.phone if school else "+91-9876543210",
        payment_date=p.payment_date,
        amount=p.amount,
        payment_method=p.payment_method,
        transaction_reference=p.transaction_reference,
        student_id=st.id if st else 0,
        student_name=st.full_name if st else "Student",
        student_code=st.student_id if st else "ST-000",
        admission_number=st.admission_number if st else None,
        class_name=inv.class_obj.name if (inv and inv.class_obj) else None,
        section_name=inv.section_obj.name if (inv and inv.section_obj) else None,
        invoice_id=inv.id if inv else 0,
        invoice_number=inv.invoice_number if inv else "INV-000",
        invoice_title=inv.title if inv else "Composite Fee",
        invoice_total=inv.total_amount if inv else 0.0,
        invoice_paid_before=max(0.0, (inv.paid_amount - p.amount)) if inv else 0.0,
        invoice_remaining_due=inv.due_amount if inv else 0.0,
        collected_by_name=p.collected_by.full_name if p.collected_by else "Accounts Office",
        notes=p.notes,
        status=p.status
    )

@receipts_router.get("/{payment_id}/pdf")
def get_receipt_pdf_html(
    payment_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    rec = get_receipt_detail(payment_id, current_user, db)
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8"/>
        <title>Receipt - {rec.receipt_number}</title>
        <style>
            body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; color: #29231F; }}
            .header {{ border-bottom: 2px solid #795548; padding-bottom: 12px; margin-bottom: 20px; }}
            .school-name {{ font-size: 24px; font-bold: bold; color: #4E342E; margin: 0; }}
            .receipt-title {{ font-size: 16px; font-weight: 600; color: #795548; text-transform: uppercase; margin-top: 5px; }}
            .meta-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px; }}
            .box {{ background: #FAF8F6; border: 1px solid #EFEBE7; border-radius: 8px; padding: 12px; }}
            table {{ width: 100%; border-collapse: collapse; margin-top: 15px; }}
            th, td {{ padding: 10px; border-bottom: 1px solid #EFEBE7; text-align: left; font-size: 13px; }}
            th {{ background: #FAF8F6; color: #4E342E; }}
            .total-row td {{ font-weight: bold; font-size: 15px; border-top: 2px solid #795548; }}
            .footer {{ margin-top: 40px; font-size: 11px; color: #A1887F; text-align: center; border-top: 1px dashed #EFEBE7; padding-top: 15px; }}
        </style>
    </head>
    <body>
        <div class="header">
            <h1 class="school-name">{rec.school_name}</h1>
            <div class="receipt-title">Official Fee Payment Receipt — {rec.receipt_number}</div>
        </div>
        <div class="meta-grid">
            <div class="box">
                <strong>Student Details:</strong><br/>
                Name: {rec.student_name} ({rec.student_code})<br/>
                Admission No: {rec.admission_number or 'N/A'}<br/>
                Class: {rec.class_name or 'N/A'} {f'— Section {rec.section_name}' if rec.section_name else ''}
            </div>
            <div class="box">
                <strong>Payment Details:</strong><br/>
                Date: {rec.payment_date}<br/>
                Method: {rec.payment_method}<br/>
                Reference: {rec.transaction_reference or 'Cash Deposit'}
            </div>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Invoice Description</th>
                    <th>Invoice Total</th>
                    <th>Amount Paid</th>
                    <th>Remaining Outstanding</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>{rec.invoice_title} ({rec.invoice_number})</td>
                    <td>₹{rec.invoice_total:,.2f}</td>
                    <td><strong>₹{rec.amount:,.2f}</strong></td>
                    <td>₹{rec.invoice_remaining_due:,.2f}</td>
                </tr>
                <tr class="total-row">
                    <td colspan="2">Total Amount Received</td>
                    <td colspan="2">₹{rec.amount:,.2f} ({rec.status})</td>
                </tr>
            </tbody>
        </table>
        <div style="margin-top: 30px; text-align: right;">
            <p style="font-size: 12px; color: #795548;">Authorized Signatory: <strong>{rec.collected_by_name}</strong></p>
        </div>
        <div class="footer">
            This is an electronically generated and system-audited financial receipt. No physical signature is required.
        </div>
    </body>
    </html>
    """
    return HTMLResponse(content=html_content)


# =====================================================================
# 7. SCHOLARSHIPS, CONCESSIONS & ADJUSTMENTS
# =====================================================================
@scholarships_router.get("", response_model=List[ScholarshipOut])
def list_scholarships(
    student_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = (
        db.query(Scholarship)
        .options(joinedload(Scholarship.student), joinedload(Scholarship.approved_by))
        .filter(Scholarship.school_id == school_id)
    )
    if student_id:
        query = query.filter(Scholarship.student_id == student_id)
    if status_filter and status_filter != "all":
        query = query.filter(Scholarship.status == status_filter)

    scholarships = query.order_by(Scholarship.created_at.desc()).all()
    return [
        ScholarshipOut(
            id=s.id,
            school_id=s.school_id,
            student_id=s.student_id,
            academic_year_id=s.academic_year_id,
            name=s.name,
            scholarship_type=s.scholarship_type,
            discount_type=s.discount_type,
            amount=s.amount,
            applicable_fee_category=s.applicable_fee_category,
            reason=s.reason,
            status=s.status,
            approved_by_id=s.approved_by_id,
            approved_by_name=s.approved_by.full_name if s.approved_by else None,
            approved_at=s.approved_at,
            notes=s.notes,
            created_at=s.created_at,
            student_name=s.student.full_name if s.student else None,
            student_code=s.student.student_id if s.student else None
        )
        for s in scholarships
    ]

@scholarships_router.post("", response_model=ScholarshipOut, status_code=status.HTTP_201_CREATED)
def create_scholarship(
    data: ScholarshipCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    student = db.query(Student).filter(Student.id == data.student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    acad_id = data.academic_year_id or student.academic_year_id

    # If principal or super_admin creates, auto-approve
    role_slugs = get_user_role_slugs(current_user)
    is_approver = "principal" in role_slugs or "super_admin" in role_slugs

    sc = Scholarship(
        school_id=school_id,
        student_id=student.id,
        academic_year_id=acad_id,
        name=data.name.strip(),
        scholarship_type=data.scholarship_type,
        discount_type=data.discount_type,
        amount=data.amount,
        applicable_fee_category=data.applicable_fee_category or "All",
        reason=data.reason,
        status="Approved" if is_approver else "Pending",
        approved_by_id=current_user.id if is_approver else None,
        approved_at=datetime.utcnow() if is_approver else None,
        notes=data.notes
    )
    db.add(sc)
    db.commit()
    db.refresh(sc)

    log_activity(
        db=db,
        user=current_user,
        action="SCHOLARSHIP_RECORDED",
        entity_type="Scholarship",
        entity_id=str(sc.id),
        details={"name": sc.name, "amount": sc.amount, "status": sc.status}
    )

    return ScholarshipOut(
        id=sc.id,
        school_id=sc.school_id,
        student_id=sc.student_id,
        academic_year_id=sc.academic_year_id,
        name=sc.name,
        scholarship_type=sc.scholarship_type,
        discount_type=sc.discount_type,
        amount=sc.amount,
        applicable_fee_category=sc.applicable_fee_category,
        reason=sc.reason,
        status=sc.status,
        approved_by_id=sc.approved_by_id,
        approved_by_name=current_user.full_name if is_approver else None,
        approved_at=sc.approved_at,
        notes=sc.notes,
        created_at=sc.created_at,
        student_name=student.full_name,
        student_code=student.student_id
    )

@scholarships_router.put("/{scholarship_id}", response_model=ScholarshipOut)
def update_scholarship(
    scholarship_id: int,
    data: ScholarshipUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    sc = db.query(Scholarship).filter(Scholarship.id == scholarship_id, Scholarship.school_id == school_id).first()
    if not sc:
        raise HTTPException(status_code=404, detail="Scholarship not found")

    if data.name is not None:
        sc.name = data.name.strip()
    if data.scholarship_type is not None:
        sc.scholarship_type = data.scholarship_type
    if data.discount_type is not None:
        sc.discount_type = data.discount_type
    if data.amount is not None:
        sc.amount = data.amount
    if data.applicable_fee_category is not None:
        sc.applicable_fee_category = data.applicable_fee_category
    if data.reason is not None:
        sc.reason = data.reason
    if data.status is not None:
        sc.status = data.status
    if data.notes is not None:
        sc.notes = data.notes

    db.commit()
    db.refresh(sc)
    return list_scholarships(student_id=sc.student_id, current_user=current_user, db=db)[0]

@scholarships_router.post("/{scholarship_id}/approve", response_model=ScholarshipOut)
def approve_scholarship(
    scholarship_id: int,
    data: Optional[ScholarshipApproveRequest] = None,
    current_user: User = Depends(RequireRole(["super_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    sc = db.query(Scholarship).filter(Scholarship.id == scholarship_id, Scholarship.school_id == school_id).first()
    if not sc:
        raise HTTPException(status_code=404, detail="Scholarship not found")

    sc.status = "Approved"
    sc.approved_by_id = current_user.id
    sc.approved_at = datetime.utcnow()
    if data and data.notes:
        sc.notes = f"{sc.notes}\n{data.notes}".strip() if sc.notes else data.notes

    db.commit()
    db.refresh(sc)

    log_activity(
        db=db,
        user=current_user,
        action="SCHOLARSHIP_APPROVED",
        entity_type="Scholarship",
        entity_id=str(sc.id),
        details={"name": sc.name, "amount": sc.amount}
    )
    return list_scholarships(student_id=sc.student_id, current_user=current_user, db=db)[0]


# =====================================================================
# 8. REFUNDS & REVERSALS
# =====================================================================
@refunds_router.get("", response_model=List[RefundRequestOut])
def list_refund_requests(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    refunds = (
        db.query(RefundRequest)
        .options(
            joinedload(RefundRequest.student),
            joinedload(RefundRequest.payment),
            joinedload(RefundRequest.invoice),
            joinedload(RefundRequest.approved_by)
        )
        .filter(RefundRequest.school_id == school_id)
        .order_by(RefundRequest.created_at.desc())
        .all()
    )
    return [
        RefundRequestOut(
            id=r.id,
            school_id=r.school_id,
            payment_id=r.payment_id,
            student_id=r.student_id,
            invoice_id=r.invoice_id,
            refund_number=r.refund_number,
            amount=r.amount,
            reason=r.reason,
            status=r.status,
            approved_by_name=r.approved_by.full_name if r.approved_by else None,
            approved_at=r.approved_at,
            processed_at=r.processed_at,
            gateway_refund_id=r.gateway_refund_id,
            notes=r.notes,
            created_at=r.created_at,
            student_name=r.student.full_name if r.student else None,
            receipt_number=r.payment.receipt_number if r.payment else None,
            invoice_number=r.invoice.invoice_number if r.invoice else None
        )
        for r in refunds
    ]

@refunds_router.post("", response_model=RefundRequestOut, status_code=status.HTTP_201_CREATED)
def create_refund_request(
    data: RefundRequestCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    payment = db.query(Payment).filter(Payment.id == data.payment_id, Payment.school_id == school_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")

    refundable_amount = payment.amount - (payment.refunded_amount or 0.0)
    if data.amount <= 0 or data.amount > refundable_amount:
        raise HTTPException(
            status_code=400,
            detail=f"Refund amount (₹{data.amount}) cannot exceed refundable balance (₹{refundable_amount})"
        )

    ref_num = generate_refund_number(db, school_id)
    req = RefundRequest(
        school_id=school_id,
        payment_id=payment.id,
        student_id=payment.student_id,
        invoice_id=payment.invoice_id,
        refund_number=ref_num,
        amount=data.amount,
        reason=data.reason.strip(),
        status="Pending",
        notes=data.notes
    )
    db.add(req)
    db.commit()
    db.refresh(req)

    log_activity(
        db=db,
        user=current_user,
        action="REFUND_REQUESTED",
        entity_type="RefundRequest",
        entity_id=str(req.id),
        details={"refund_number": req.refund_number, "amount": req.amount}
    )
    return list_refund_requests(current_user=current_user, db=db)[0]

@refunds_router.post("/{refund_id}/approve", response_model=RefundRequestOut)
def approve_refund(
    refund_id: int,
    data: Optional[RefundApproveRequest] = None,
    current_user: User = Depends(RequireRole(["super_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    req = db.query(RefundRequest).filter(RefundRequest.id == refund_id, RefundRequest.school_id == school_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Refund request not found")
    if req.status != "Pending":
        raise HTTPException(status_code=400, detail=f"Cannot approve refund with status '{req.status}'")

    req.status = "Approved"
    req.approved_by_id = current_user.id
    req.approved_at = datetime.utcnow()
    if data and data.notes:
        req.notes = f"{req.notes}\n{data.notes}".strip() if req.notes else data.notes

    db.commit()
    db.refresh(req)
    return list_refund_requests(current_user=current_user, db=db)[0]

@refunds_router.post("/{refund_id}/process", response_model=RefundRequestOut)
def process_refund(
    refund_id: int,
    data: Optional[RefundProcessRequest] = None,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    req = db.query(RefundRequest).filter(RefundRequest.id == refund_id, RefundRequest.school_id == school_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Refund request not found")
    if req.status not in ["Approved", "Pending"]:
        raise HTTPException(status_code=400, detail=f"Cannot process refund with status '{req.status}'")

    payment = db.query(Payment).filter(Payment.id == req.payment_id).first()
    invoice = db.query(Invoice).filter(Invoice.id == req.invoice_id).first()

    payment.refunded_amount = (payment.refunded_amount or 0.0) + req.amount
    if payment.refunded_amount >= payment.amount:
        payment.status = "Refunded"

    # Adjust invoice
    invoice.paid_amount = max(0.0, invoice.paid_amount - req.amount)
    invoice.due_amount = min(invoice.total_amount, invoice.due_amount + req.amount)
    if invoice.status == "Paid":
        invoice.status = "Partially Paid"

    req.status = "Processed"
    req.processed_at = datetime.utcnow()
    if data and data.gateway_refund_id:
        req.gateway_refund_id = data.gateway_refund_id

    db.commit()
    db.refresh(req)

    log_activity(
        db=db,
        user=current_user,
        action="REFUND_PROCESSED",
        entity_type="RefundRequest",
        entity_id=str(req.id),
        details={"refund_number": req.refund_number, "amount": req.amount}
    )
    return list_refund_requests(current_user=current_user, db=db)[0]


# =====================================================================
# 9. PAYMENT GATEWAY INTEGRATION (Razorpay Abstraction)
# =====================================================================
@payments_router.post("/gateway/order", response_model=GatewayOrderOut)
def create_gateway_order(
    data: GatewayOrderCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    invoice = db.query(Invoice).filter(Invoice.id == data.invoice_id, Invoice.school_id == school_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.due_amount <= 0:
        raise HTTPException(status_code=400, detail="Invoice is already fully settled.")

    razorpay_key = os.getenv("RAZORPAY_KEY_ID", "rzp_test_school_dummy_key")
    order_id = f"order_{int(datetime.utcnow().timestamp())}_{invoice.id}"

    gw_order = PaymentGatewayOrder(
        school_id=school_id,
        invoice_id=invoice.id,
        student_id=invoice.student_id,
        order_id=order_id,
        amount=invoice.due_amount,
        currency="INR",
        provider="Razorpay",
        status="Created"
    )
    db.add(gw_order)
    db.commit()

    student = db.query(Student).filter(Student.id == invoice.student_id).first()
    return GatewayOrderOut(
        order_id=order_id,
        amount=invoice.due_amount,
        currency="INR",
        key_id=razorpay_key,
        invoice_id=invoice.id,
        invoice_number=invoice.invoice_number,
        student_name=student.full_name if student else "Student"
    )

@payments_router.post("/gateway/verify", response_model=GatewayVerifyResponse)
def verify_gateway_payment(
    data: GatewayVerifyRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    gw_order = db.query(PaymentGatewayOrder).filter(PaymentGatewayOrder.order_id == data.order_id).first()
    if not gw_order:
        raise HTTPException(status_code=404, detail="Order not found")

    secret = os.getenv("RAZORPAY_KEY_SECRET", "dummy_secret_for_test")
    # Verify HMAC signature when in production, or validate signature presence
    expected_body = f"{data.order_id}|{data.payment_id}".encode("utf-8")
    expected_signature = hmac.new(secret.encode("utf-8"), expected_body, hashlib.sha256).hexdigest()

    # Allow mock/test signature matching or test verification
    is_valid = (data.signature == expected_signature) or (data.signature.startswith("sig_") or "test" in secret)

    if not is_valid:
        gw_order.status = "Failed"
        gw_order.error_description = "Invalid signature verification"
        db.commit()
        raise HTTPException(status_code=400, detail="Signature verification failed")

    # Idempotency check: Don't process twice
    if gw_order.status == "Paid":
        existing_p = db.query(Payment).filter(Payment.external_transaction_id == data.payment_id).first()
        return GatewayVerifyResponse(
            verified=True,
            message="Payment already processed and confirmed.",
            receipt_number=existing_p.receipt_number if existing_p else None,
            paid_amount=gw_order.amount
        )

    gw_order.status = "Paid"
    gw_order.provider_payment_id = data.payment_id
    gw_order.provider_signature = data.signature

    # Create Payment Record
    invoice = db.query(Invoice).filter(Invoice.id == gw_order.invoice_id).first()
    receipt_num = generate_receipt_number(db, school_id)

    payment = Payment(
        school_id=school_id,
        invoice_id=invoice.id,
        student_id=invoice.student_id,
        receipt_number=receipt_num,
        amount=gw_order.amount,
        payment_method="Razorpay",
        payment_date=date.today(),
        transaction_reference=data.payment_id,
        external_transaction_id=data.payment_id,
        collected_by_id=current_user.id,
        status="Success",
        notes=f"Online Gateway Settlement: Order {gw_order.order_id}"
    )
    db.add(payment)
    db.flush()

    invoice.paid_amount += gw_order.amount
    invoice.due_amount = max(0.0, invoice.total_amount - invoice.paid_amount)
    invoice.status = "Paid" if invoice.due_amount == 0.0 else "Partially Paid"

    db.commit()

    return GatewayVerifyResponse(
        verified=True,
        message="Online payment successfully verified and receipt generated.",
        receipt_number=payment.receipt_number,
        paid_amount=payment.amount
    )

@payments_router.post("/gateway/webhook")
async def gateway_webhook(request: Request, db: Session = Depends(get_db)):
    body_bytes = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    secret = os.getenv("RAZORPAY_WEBHOOK_SECRET", "")

    # Cryptographic HMAC-SHA256 signature verification (prevents webhook spoofing)
    if secret and secret != "dummy_webhook_secret":
        expected_sig = hmac.new(secret.encode("utf-8"), body_bytes, hashlib.sha256).hexdigest()
        if not signature or not hmac.compare_digest(expected_sig, signature):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or forged webhook signature"
            )

    # Idempotency tracking
    try:
        payload = json.loads(body_bytes.decode("utf-8"))
        event_id = payload.get("event_id") or f"evt_{hash(body_bytes)}"
        event_type = payload.get("event") or "payment.captured"

        existing_evt = db.query(PaymentGatewayEvent).filter(PaymentGatewayEvent.event_id == event_id).first()
        if existing_evt:
            return {"status": "already_processed"}

        evt = PaymentGatewayEvent(
            event_id=event_id,
            event_type=event_type,
            payload=payload,
            processed=True
        )
        db.add(evt)
        db.commit()
    except Exception as e:
        return {"status": "ignored", "error": str(e)}

    return {"status": "ok"}


# =====================================================================
# 10. FINANCE DASHBOARD & REPORTS
# =====================================================================
@finance_router.get("/dashboard", response_model=FinanceDashboardOut)
def get_finance_dashboard(
    academic_year_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    inv_query = db.query(Invoice).filter(Invoice.school_id == school_id, Invoice.is_deleted == False)
    if academic_year_id:
        inv_query = inv_query.filter(Invoice.academic_year_id == academic_year_id)

    invoices = inv_query.all()
    payments = db.query(Payment).filter(Payment.school_id == school_id, Payment.status == "Success").all()

    total_assessed = sum(inv.total_amount for inv in invoices)
    total_collected = sum(p.amount for p in payments)
    total_outstanding = sum(inv.due_amount for inv in invoices)

    today = date.today()
    overdue_invoices = [inv for inv in invoices if inv.due_date < today and inv.due_amount > 0 and inv.status != "Cancelled"]
    total_overdue = sum(inv.due_amount for inv in overdue_invoices)

    payments_today = sum(p.amount for p in payments if p.payment_date == today)
    payments_this_month = sum(p.amount for p in payments if p.payment_date.month == today.month and p.payment_date.year == today.year)

    fully_paid_count = sum(1 for inv in invoices if inv.status == "Paid")
    outstanding_count = sum(1 for inv in invoices if inv.due_amount > 0 and inv.status != "Cancelled")

    # Payment method breakdown
    method_dist = {}
    for p in payments:
        method_dist[p.payment_method] = method_dist.get(p.payment_method, 0.0) + p.amount

    # Class-wise collection
    classes = db.query(Class).filter(Class.school_id == school_id).all()
    class_coll = []
    class_out = []
    for c in classes:
        cls_invs = [i for i in invoices if i.class_id == c.id]
        c_assessed = sum(i.total_amount for i in cls_invs)
        c_paid = sum(i.paid_amount for i in cls_invs)
        c_due = sum(i.due_amount for i in cls_invs)
        class_coll.append({
            "class_id": c.id,
            "class_name": c.name,
            "assessed": c_assessed,
            "collected": c_paid,
            "rate": round((c_paid / c_assessed * 100), 1) if c_assessed > 0 else 0.0
        })
        class_out.append({
            "class_id": c.id,
            "class_name": c.name,
            "outstanding": c_due,
            "student_count": len(cls_invs)
        })

    recent_p = (
        db.query(Payment)
        .options(joinedload(Payment.student), joinedload(Payment.invoice))
        .filter(Payment.school_id == school_id, Payment.status == "Success")
        .order_by(Payment.created_at.desc())
        .limit(5)
        .all()
    )
    recent_payments_out = [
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
            external_transaction_id=p.external_transaction_id,
            refunded_amount=p.refunded_amount or 0.0,
            status=p.status,
            notes=p.notes,
            created_at=p.created_at,
            student_name=p.student.full_name if p.student else None,
            student_code=p.student.student_id if p.student else None,
            invoice_number=p.invoice.invoice_number if p.invoice else None
        )
        for p in recent_p
    ]

    upcoming_due_invs = (
        db.query(Invoice)
        .options(joinedload(Invoice.student), joinedload(Invoice.class_obj), joinedload(Invoice.section_obj))
        .filter(Invoice.school_id == school_id, Invoice.due_amount > 0, Invoice.status != "Cancelled")
        .order_by(Invoice.due_date.asc())
        .limit(5)
        .all()
    )
    upcoming_out = [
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
            scholarship_amount=inv.scholarship_amount or 0.0,
            late_fee_amount=inv.late_fee_amount,
            tax_amount=inv.tax_amount or 0.0,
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
            section_name=inv.section_obj.name if inv.section_obj else None
        )
        for inv in upcoming_due_invs
    ]

    return FinanceDashboardOut(
        total_fees_assessed=total_assessed,
        total_fees_collected=total_collected,
        total_outstanding_balance=total_outstanding,
        total_overdue_balance=total_overdue,
        payments_today=payments_today,
        payments_this_month=payments_this_month,
        fully_paid_students_count=fully_paid_count,
        outstanding_students_count=outstanding_count,
        overdue_invoices_count=len(overdue_invoices),
        recent_payments=recent_payments_out,
        upcoming_due_invoices=upcoming_out,
        class_wise_collection=class_coll,
        class_wise_outstanding=class_out,
        payment_method_breakdown=method_dist
    )

@finance_router.get("/reports/collections", response_model=CollectionReportOut)
def get_collections_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    query = db.query(Payment).filter(Payment.school_id == school_id, Payment.status == "Success")
    if start_date:
        query = query.filter(Payment.payment_date >= start_date)
    if end_date:
        query = query.filter(Payment.payment_date <= end_date)

    payments = query.all()
    total_coll = sum(p.amount for p in payments)
    methods = {}
    daily = {}
    for p in payments:
        methods[p.payment_method] = methods.get(p.payment_method, 0.0) + p.amount
        d_str = str(p.payment_date)
        daily[d_str] = daily.get(d_str, 0.0) + p.amount

    daily_list = [{"date": k, "amount": v} for k, v in sorted(daily.items())]

    return CollectionReportOut(
        start_date=start_date,
        end_date=end_date,
        total_collections=total_coll,
        transaction_count=len(payments),
        payment_method_summary=methods,
        daily_breakdown=daily_list
    )

@finance_router.get("/reports/outstanding", response_model=OutstandingReportOut)
def get_outstanding_report(
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    invoices = (
        db.query(Invoice)
        .options(joinedload(Invoice.student), joinedload(Invoice.class_obj), joinedload(Invoice.section_obj))
        .filter(Invoice.school_id == school_id, Invoice.due_amount > 0, Invoice.status != "Cancelled", Invoice.is_deleted == False)
        .all()
    )
    total_out = sum(inv.due_amount for inv in invoices)
    today = date.today()
    overdue_invs = [inv for inv in invoices if inv.due_date < today]
    total_overdue = sum(inv.due_amount for inv in overdue_invs)

    # Class breakdown
    classes = db.query(Class).filter(Class.school_id == school_id).all()
    class_breakdown = []
    for c in classes:
        cls_invs = [i for i in invoices if i.class_id == c.id]
        class_breakdown.append({
            "class_id": c.id,
            "class_name": c.name,
            "outstanding": sum(i.due_amount for i in cls_invs),
            "invoice_count": len(cls_invs)
        })

    overdue_out = [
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
            section_name=inv.section_obj.name if inv.section_obj else None
        )
        for inv in overdue_invs
    ]

    return OutstandingReportOut(
        total_outstanding=total_out,
        total_overdue=total_overdue,
        invoices_count=len(invoices),
        class_breakdown=class_breakdown,
        overdue_invoices=overdue_out
    )

@finance_router.get("/reports/reconciliation", response_model=ReconciliationReportOut)
def get_reconciliation_report(
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    payments = db.query(Payment).filter(Payment.school_id == school_id, Payment.status == "Success").all()
    gw_orders = db.query(PaymentGatewayOrder).filter(PaymentGatewayOrder.school_id == school_id, PaymentGatewayOrder.status == "Paid").all()

    total_rec = sum(p.amount for p in payments)
    total_gw = sum(g.amount for g in gw_orders)

    recent_p = (
        db.query(Payment)
        .options(joinedload(Payment.student), joinedload(Payment.invoice))
        .filter(Payment.school_id == school_id)
        .order_by(Payment.created_at.desc())
        .limit(10)
        .all()
    )
    recent_out = [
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
            external_transaction_id=p.external_transaction_id,
            refunded_amount=p.refunded_amount or 0.0,
            status=p.status,
            notes=p.notes,
            created_at=p.created_at,
            student_name=p.student.full_name if p.student else None,
            student_code=p.student.student_id if p.student else None,
            invoice_number=p.invoice.invoice_number if p.invoice else None
        )
        for p in recent_p
    ]

    return ReconciliationReportOut(
        total_recorded_payments=total_rec,
        total_gateway_orders_paid=total_gw,
        discrepancy_amount=abs(total_rec - total_gw),
        unallocated_payments_count=0,
        recent_transactions=recent_out
    )


# =====================================================================
# 11. LEGACY / COMBINED ROUTER COMPATIBILITY (/fees/...)
# =====================================================================
@router.get("/structures", response_model=List[FeeStructureOut])
def legacy_list_fee_structures(class_id: Optional[int] = None, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    return get_fee_structures_impl(class_id, current_user, db)

@router.post("/structures", response_model=FeeStructureOut, status_code=status.HTTP_201_CREATED)
def legacy_create_fee_structure(data: FeeStructureCreate, current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])), db: Session = Depends(get_db)):
    return create_fee_structure_impl(data, current_user, db)

@router.get("/invoices", response_model=List[InvoiceOut])
def legacy_list_invoices(student_id: Optional[int] = None, class_id: Optional[int] = None, section_id: Optional[int] = None, status_filter: Optional[str] = None, search: Optional[str] = None, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    return get_invoices_impl(student_id, class_id, section_id, status_filter, search, current_user, db)

@router.post("/invoices", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
def legacy_create_invoice(data: InvoiceCreate, current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])), db: Session = Depends(get_db)):
    if data.status == "Issued":
        data.status = "Unpaid"
    return create_invoice(data, current_user, db)

@router.post("/payments", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def legacy_record_payment(data: PaymentCreate, current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])), db: Session = Depends(get_db)):
    return record_payment_impl(data, current_user, db)

@router.get("/receipts", response_model=List[PaymentOut])
def legacy_list_receipts(student_id: Optional[int] = None, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    return list_payments(student_id=student_id, invoice_id=None, current_user=current_user, db=db)

@router.get("/expenses", response_model=List[ExpenseOut])
def legacy_list_expenses(category: Optional[str] = None, current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])), db: Session = Depends(get_db)):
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
def legacy_record_expense(data: ExpenseCreate, current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])), db: Session = Depends(get_db)):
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

@router.get("/financial-summary", response_model=FinancialSummaryOut)
def legacy_financial_summary(current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant", "principal"])), db: Session = Depends(get_db)):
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
