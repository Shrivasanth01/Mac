from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime, date
import random
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole, get_user_role_slugs
from app.models.user import User
from app.models.student import Student, Guardian, StudentGuardian
from app.models.academic import Class, Section, StudentEnrollment
from app.models.school import AcademicYear
from app.schemas.student import (
    StudentOut,
    StudentCreate,
    StudentUpdate,
    StudentStatusUpdate,
    GuardianOut,
    StudentGuardianLinkCreate
)
from app.schemas.academic import EnrollmentOut
from app.services.audit_service import log_activity

router = APIRouter()

def get_guardian_outs(guardian_links) -> List[GuardianOut]:
    guardians = []
    for gl in guardian_links:
        if not gl.guardian or gl.guardian.is_deleted:
            continue
        g = gl.guardian
        guardians.append(
            GuardianOut(
                id=g.id,
                school_id=g.school_id,
                first_name=g.first_name,
                last_name=g.last_name,
                full_name=g.full_name,
                relationship_type=gl.relationship_name or g.relationship_type,
                phone=g.phone,
                alternate_phone=g.alternate_phone,
                email=g.email,
                occupation=g.occupation,
                annual_income=g.annual_income,
                address=g.address,
                city=g.city,
                state=g.state,
                postal_code=g.postal_code,
                emergency_contact=g.emergency_contact,
                status=g.status or "Active",
                is_emergency_contact=g.is_emergency_contact,
                is_authorized_pickup=g.is_authorized_pickup,
                children_count=1
            )
        )
    return guardians


def format_student_out(st: Student) -> StudentOut:
    guardians = get_guardian_outs(st.guardian_links) if st.guardian_links else []
    return StudentOut(
        id=st.id,
        school_id=st.school_id,
        student_id=st.student_id,
        admission_number=st.admission_number,
        first_name=st.first_name,
        middle_name=st.middle_name,
        last_name=st.last_name,
        full_name=st.full_name,
        date_of_birth=st.date_of_birth,
        gender=st.gender,
        blood_group=st.blood_group,
        nationality=st.nationality,
        religion=st.religion,
        mother_tongue=st.mother_tongue,
        category=st.category,
        primary_phone=st.primary_phone,
        emergency_contact=st.emergency_contact,
        email=st.email,
        address=st.address,
        city=st.city,
        state=st.state,
        postal_code=st.postal_code,
        avatar_url=st.avatar_url,
        medical_notes=st.medical_notes,
        academic_year_id=st.academic_year_id,
        class_id=st.class_id,
        section_id=st.section_id,
        roll_number=st.roll_number,
        admission_date=st.admission_date,
        previous_school=st.previous_school,
        status=st.status,
        class_name=st.class_obj.name if st.class_obj else None,
        section_name=st.section_obj.name if st.section_obj else None,
        academic_year_name=st.academic_year.name if st.academic_year else None,
        guardians=guardians
    )


@router.get("", response_model=List[StudentOut])
def list_students(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    class_id: Optional[int] = None,
    section_id: Optional[int] = None,
    academic_year_id: Optional[int] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    user_roles = get_user_role_slugs(current_user)
    if any(r in ["student", "parent"] for r in user_roles):
        if not any(r in ["super_admin", "school_admin", "principal", "teacher", "accountant", "librarian", "transport_manager"] for r in user_roles):
            raise HTTPException(
                status_code=403,
                detail="Access denied: Students and parents must view student information through their designated portals"
            )

    query = (
        db.query(Student)
        .options(
            joinedload(Student.class_obj),
            joinedload(Student.section_obj),
            joinedload(Student.academic_year),
            joinedload(Student.guardian_links).joinedload(StudentGuardian.guardian)
        )
        .filter(Student.school_id == school_id, Student.is_deleted == False)
    )

    if class_id:
        query = query.filter(Student.class_id == class_id)
    if section_id:
        query = query.filter(Student.section_id == section_id)
    if academic_year_id:
        query = query.filter(Student.academic_year_id == academic_year_id)
    if status:
        query = query.filter(Student.status == status)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (Student.first_name.ilike(s)) |
            (Student.last_name.ilike(s)) |
            (Student.student_id.ilike(s)) |
            (Student.admission_number.ilike(s))
        )

    students = query.order_by(Student.id.asc()).offset(skip).limit(limit).all()
    return [format_student_out(st) for st in students]


@router.post("", response_model=StudentOut, status_code=status.HTTP_201_CREATED)
def register_student(
    data: StudentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1

    # Generate Student ID & Admission number (collision-safe)
    total_count = db.query(Student).filter(Student.school_id == school_id).count() + 1
    year_prefix = datetime.now().year
    student_id = f"STU{year_prefix}-{total_count:04d}"
    
    # Ensure unique admission_number
    admission_number = None
    for _ in range(20):
        candidate = f"ADM-{year_prefix}-{random.randint(1000, 9999)}"
        if not db.query(Student).filter(Student.admission_number == candidate).first():
            admission_number = candidate
            break
    if not admission_number:
        admission_number = f"ADM-{year_prefix}-{int(time.time() * 1000) % 1000000:06d}"

    # Validate mandatory dates
    if data.date_of_birth >= date.today():
        raise HTTPException(status_code=400, detail="Date of birth must be in the past")

    student = Student(
        school_id=school_id,
        student_id=student_id,
        admission_number=admission_number,
        first_name=data.first_name,
        middle_name=data.middle_name,
        last_name=data.last_name,
        date_of_birth=data.date_of_birth,
        gender=data.gender,
        blood_group=data.blood_group,
        nationality=data.nationality,
        religion=data.religion,
        mother_tongue=data.mother_tongue,
        category=data.category,
        primary_phone=data.primary_phone,
        emergency_contact=data.emergency_contact,
        email=data.email,
        address=data.address,
        city=data.city,
        state=data.state,
        postal_code=data.postal_code,
        avatar_url=data.avatar_url,
        medical_notes=data.medical_notes,
        academic_year_id=data.academic_year_id,
        class_id=data.class_id,
        section_id=data.section_id,
        roll_number=data.roll_number,
        admission_date=data.admission_date,
        previous_school=data.previous_school,
        status=data.status or "Active"
    )
    db.add(student)
    db.flush()

    # Create & link guardians if provided
    for idx, g in enumerate(data.guardians):
        guardian = Guardian(
            school_id=school_id,
            first_name=g.first_name,
            last_name=g.last_name,
            relationship_type=g.relationship_type,
            phone=g.phone,
            alternate_phone=g.alternate_phone,
            email=g.email,
            occupation=g.occupation,
            annual_income=g.annual_income,
            address=g.address,
            city=g.city or "New Delhi",
            state=g.state or "Delhi",
            postal_code=g.postal_code or "110075",
            emergency_contact=g.emergency_contact,
            status="Active",
            is_emergency_contact=g.is_emergency_contact,
            is_authorized_pickup=g.is_authorized_pickup
        )
        db.add(guardian)
        db.flush()

        link = StudentGuardian(
            student_id=student.id,
            guardian_id=guardian.id,
            is_primary=(idx == 0),
            relationship_name=g.relationship_type
        )
        db.add(link)

    # Automatically create initial StudentEnrollment record
    enrollment = StudentEnrollment(
        school_id=school_id,
        student_id=student.id,
        academic_year_id=data.academic_year_id,
        class_id=data.class_id,
        section_id=data.section_id,
        roll_number=data.roll_number,
        enrollment_date=data.admission_date,
        status="Active",
        previous_class=data.previous_school,
        remarks="Initial enrollment on registration"
    )
    db.add(enrollment)

    db.commit()
    db.refresh(student)

    log_activity(
        db=db,
        user=current_user,
        action="STUDENT_ENROLLED",
        entity_type="Student",
        entity_id=str(student.id),
        details={"name": student.full_name, "student_id": student.student_id, "class_id": student.class_id}
    )

    return get_student_details(student.id, current_user, db)


@router.get("/{student_id}", response_model=StudentOut)
def get_student_details(
    student_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    student = (
        db.query(Student)
        .options(
            joinedload(Student.class_obj),
            joinedload(Student.section_obj),
            joinedload(Student.academic_year),
            joinedload(Student.guardian_links).joinedload(StudentGuardian.guardian)
        )
        .filter(Student.id == student_id, Student.is_deleted == False)
        .first()
    )
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    user_roles = get_user_role_slugs(current_user)
    if "student" in user_roles and not any(r in ["super_admin", "school_admin", "principal", "teacher"] for r in user_roles):
        if student.user_id != current_user.id:
            raise HTTPException(
                status_code=403,
                detail="Access denied: You are not authorized to view another student's record"
            )
    if "parent" in user_roles and not any(r in ["super_admin", "school_admin", "principal", "teacher"] for r in user_roles):
        guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id, Guardian.is_deleted == False).first()
        is_linked = False
        if guardian:
            is_linked = db.query(StudentGuardian).filter(
                StudentGuardian.student_id == student.id,
                StudentGuardian.guardian_id == guardian.id
            ).first() is not None
        if not is_linked:
            raise HTTPException(
                status_code=403,
                detail="Access denied: You are not authorized to view unrelated student records"
            )

    return format_student_out(student)


@router.put("/{student_id}", response_model=StudentOut)
def update_student(
    student_id: int,
    data: StudentUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(Student.id == student_id, Student.is_deleted == False).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    update_dict = data.model_dump(exclude_unset=True)
    old_status = student.status
    for field, val in update_dict.items():
        setattr(student, field, val)

    db.commit()
    db.refresh(student)

    if "status" in update_dict and old_status != student.status:
        log_activity(
            db=db,
            user=current_user,
            action="STUDENT_STATUS_CHANGED",
            entity_type="Student",
            entity_id=str(student.id),
            details={"old_status": old_status, "new_status": student.status}
        )

    return get_student_details(student.id, current_user, db)


@router.patch("/{student_id}/status", response_model=StudentOut)
def update_student_status(
    student_id: int,
    data: StudentStatusUpdate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(Student.id == student_id, Student.is_deleted == False).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    old_status = student.status
    student.status = data.status
    db.commit()
    db.refresh(student)

    log_activity(
        db=db,
        user=current_user,
        action="STUDENT_STATUS_UPDATED",
        entity_type="Student",
        entity_id=str(student.id),
        details={"old_status": old_status, "new_status": student.status}
    )
    return get_student_details(student.id, current_user, db)


@router.get("/{student_id}/enrollments", response_model=List[EnrollmentOut])
def get_student_enrollments(
    student_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(Student.id == student_id, Student.is_deleted == False).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    enrollments = (
        db.query(StudentEnrollment)
        .options(
            joinedload(StudentEnrollment.academic_year),
            joinedload(StudentEnrollment.class_obj),
            joinedload(StudentEnrollment.section_obj)
        )
        .filter(StudentEnrollment.student_id == student_id, StudentEnrollment.is_deleted == False)
        .order_by(StudentEnrollment.enrollment_date.desc())
        .all()
    )

    res = []
    for enr in enrollments:
        res.append(
            EnrollmentOut(
                id=enr.id,
                school_id=enr.school_id,
                student_id=enr.student_id,
                student_name=student.full_name,
                admission_number=student.admission_number,
                academic_year_id=enr.academic_year_id,
                academic_year_name=enr.academic_year.name if enr.academic_year else None,
                class_id=enr.class_id,
                class_name=enr.class_obj.name if enr.class_obj else None,
                section_id=enr.section_id,
                section_name=enr.section_obj.name if enr.section_obj else None,
                roll_number=enr.roll_number,
                enrollment_date=enr.enrollment_date,
                status=enr.status,
                previous_class=enr.previous_class,
                remarks=enr.remarks,
                created_at=enr.created_at
            )
        )
    return res


@router.get("/{student_id}/guardians", response_model=List[GuardianOut])
def get_student_guardians(
    student_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    student = (
        db.query(Student)
        .options(joinedload(Student.guardian_links).joinedload(StudentGuardian.guardian))
        .filter(Student.id == student_id, Student.is_deleted == False)
        .first()
    )
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    return get_guardian_outs(student.guardian_links)


@router.post("/{student_id}/guardians", response_model=List[GuardianOut])
def link_student_guardian(
    student_id: int,
    data: StudentGuardianLinkCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    student = db.query(Student).filter(Student.id == student_id, Student.is_deleted == False).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    guardian = db.query(Guardian).filter(Guardian.id == data.guardian_id, Guardian.is_deleted == False).first()
    if not guardian:
        raise HTTPException(status_code=404, detail="Guardian not found")

    # Prevent duplicate guardian relationships
    existing = db.query(StudentGuardian).filter(
        StudentGuardian.student_id == student_id,
        StudentGuardian.guardian_id == data.guardian_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="This guardian is already linked to the student")

    link = StudentGuardian(
        student_id=student_id,
        guardian_id=data.guardian_id,
        is_primary=data.is_primary,
        relationship_name=data.relationship_name
    )
    db.add(link)
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="GUARDIAN_LINKED_TO_STUDENT",
        entity_type="StudentGuardian",
        entity_id=str(link.id),
        details={"student_id": student_id, "guardian_id": data.guardian_id}
    )

    return get_student_guardians(student_id, current_user, db)


@router.delete("/{student_id}/guardians/{guardian_id}", status_code=status.HTTP_200_OK)
def unlink_student_guardian(
    student_id: int,
    guardian_id: int,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    link = db.query(StudentGuardian).filter(
        StudentGuardian.student_id == student_id,
        StudentGuardian.guardian_id == guardian_id
    ).first()
    if not link:
        raise HTTPException(status_code=404, detail="Guardian link not found for this student")

    db.delete(link)
    db.commit()

    log_activity(
        db=db,
        user=current_user,
        action="GUARDIAN_UNLINKED_FROM_STUDENT",
        entity_type="StudentGuardian",
        entity_id=f"{student_id}_{guardian_id}",
        details={"student_id": student_id, "guardian_id": guardian_id}
    )

    return {"message": "Guardian successfully unlinked from student"}


# --- Student Fee Statement & Adjustments ---
from app.models.finance import Invoice, Payment, StudentFeeAdjustment
from app.schemas.finance import StudentFeeStatementOut, StudentFeeAdjustmentCreate, StudentFeeAdjustmentOut, InvoiceOut, InvoiceItemOut, PaymentOut

@router.get("/{student_id}/fee-statement", response_model=StudentFeeStatementOut)
def get_student_fee_statement(
    student_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    student = db.query(Student).filter(Student.id == student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    invoices = (
        db.query(Invoice)
        .options(
            joinedload(Invoice.items),
            joinedload(Invoice.payments),
            joinedload(Invoice.class_obj),
            joinedload(Invoice.section_obj)
        )
        .filter(Invoice.student_id == student_id, Invoice.school_id == school_id, Invoice.is_deleted == False)
        .order_by(Invoice.due_date.asc())
        .all()
    )

    payments = (
        db.query(Payment)
        .options(joinedload(Payment.invoice))
        .filter(Payment.student_id == student_id, Payment.school_id == school_id)
        .order_by(Payment.payment_date.desc())
        .all()
    )

    total_invoiced = sum(i.total_amount for i in invoices if i.status != "Cancelled")
    total_paid = sum(p.amount for p in payments if p.status == "Success")
    total_due = sum(i.due_amount for i in invoices if i.status != "Cancelled")

    invoices_out = [
        InvoiceOut(
            id=i.id,
            school_id=i.school_id,
            academic_year_id=i.academic_year_id,
            invoice_number=i.invoice_number,
            student_id=i.student_id,
            class_id=i.class_id,
            section_id=i.section_id,
            title=i.title,
            subtotal_amount=i.subtotal_amount,
            discount_amount=i.discount_amount,
            scholarship_amount=i.scholarship_amount or 0.0,
            late_fee_amount=i.late_fee_amount,
            tax_amount=i.tax_amount or 0.0,
            total_amount=i.total_amount,
            paid_amount=i.paid_amount,
            due_amount=i.due_amount,
            due_date=i.due_date,
            status=i.status,
            notes=i.notes,
            created_at=i.created_at,
            student_name=student.full_name,
            student_code=student.student_id,
            admission_number=student.admission_number,
            class_name=i.class_obj.name if i.class_obj else None,
            section_name=i.section_obj.name if i.section_obj else None,
            items=[
                InvoiceItemOut(
                    id=it.id,
                    invoice_id=it.invoice_id,
                    fee_category=it.fee_category,
                    description=it.description,
                    amount=it.amount
                )
                for it in i.items
            ],
            payments=[]
        )
        for i in invoices
    ]

    receipts_out = [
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
            student_name=student.full_name,
            student_code=student.student_id,
            invoice_number=p.invoice.invoice_number if p.invoice else None
        )
        for p in payments
    ]

    cls_name = db.query(Class.name).filter(Class.id == student.class_id).scalar() if student.class_id else None
    sec_name = db.query(Section.name).filter(Section.id == student.section_id).scalar() if student.section_id else None

    return StudentFeeStatementOut(
        student_id=student.id,
        student_name=student.full_name,
        student_code=student.student_id,
        admission_number=student.admission_number,
        class_name=cls_name,
        section_name=sec_name,
        total_invoiced=total_invoiced,
        total_paid=total_paid,
        total_outstanding=total_due,
        invoices=invoices_out,
        receipts=receipts_out
    )

@router.post("/{student_id}/fee-adjustments", response_model=StudentFeeAdjustmentOut, status_code=status.HTTP_201_CREATED)
def create_student_fee_adjustment(
    student_id: int,
    data: StudentFeeAdjustmentCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "accountant"])),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    student = db.query(Student).filter(Student.id == student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    adj = StudentFeeAdjustment(
        school_id=school_id,
        student_id=student.id,
        invoice_id=data.invoice_id,
        adjustment_type=data.adjustment_type,
        amount=data.amount,
        reason=data.reason.strip(),
        created_by_id=current_user.id
    )
    db.add(adj)

    # If linked to an invoice, reduce invoice due_amount
    inv = None
    if data.invoice_id:
        inv = db.query(Invoice).filter(Invoice.id == data.invoice_id, Invoice.school_id == school_id).first()
        if inv:
            inv.discount_amount += data.amount
            inv.total_amount = max(0.0, inv.total_amount - data.amount)
            inv.due_amount = max(0.0, inv.due_amount - data.amount)
            if inv.due_amount == 0.0 and inv.total_amount > 0:
                inv.status = "Paid"

    db.commit()
    db.refresh(adj)

    log_activity(
        db=db,
        user=current_user,
        action="FEE_ADJUSTMENT_RECORDED",
        entity_type="StudentFeeAdjustment",
        entity_id=str(adj.id),
        details={"student_id": student.id, "amount": adj.amount, "type": adj.adjustment_type}
    )

    return StudentFeeAdjustmentOut(
        id=adj.id,
        school_id=adj.school_id,
        student_id=adj.student_id,
        invoice_id=adj.invoice_id,
        adjustment_type=adj.adjustment_type,
        amount=adj.amount,
        reason=adj.reason,
        created_at=adj.created_at,
        created_by_name=current_user.full_name,
        student_name=student.full_name,
        invoice_number=inv.invoice_number if inv else None
    )


@router.get("/{student_id}/results")
def get_student_examination_results(
    student_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = current_user.school_id or 1
    role_slugs = get_user_role_slugs(current_user)
    if "student" in role_slugs:
        st = db.query(Student).filter(Student.user_id == current_user.id).first()
        if not st or st.id != student_id:
            raise HTTPException(status_code=403, detail="Access denied. You can only view your own results.")
    elif "parent" in role_slugs:
        guardian = db.query(Guardian).filter(Guardian.user_id == current_user.id).first()
        child_ids = [sg.student_id for sg in guardian.student_links] if guardian else []
        if student_id not in child_ids:
            raise HTTPException(status_code=403, detail="Access denied. You can only view results of your linked children.")

    from app.api.v1.endpoints.examinations import _build_report_card_out
    from app.models.examination import ReportCard
    cards = db.query(ReportCard).filter(
        ReportCard.school_id == school_id,
        ReportCard.student_id == student_id,
        ReportCard.is_published == True
    ).all()
    return [_build_report_card_out(rc, db) for rc in cards]


