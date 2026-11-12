from sqlalchemy import Column, Integer, String, Float, Boolean, Date, ForeignKey, DateTime, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, date
from app.core.database import Base


class FeeCategory(Base):
    __tablename__ = "fee_categories"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False) # e.g. "Tuition Fee", "Admission Fee", "Laboratory Fee"
    code = Column(String(50), nullable=False, index=True) # e.g. "TUITION", "ADMISSION", "LAB"
    description = Column(Text, nullable=True)
    status = Column(String(20), default="Active", nullable=False) # Active, Inactive
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    school = relationship("School")


class FeeStructure(Base):
    __tablename__ = "fee_structures"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False) # e.g. "Senior Secondary Science Fee Structure"
    code = Column(String(50), nullable=True) # e.g. "FEE-MID-2026"
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="SET NULL"), nullable=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True)
    frequency = Column(String(50), nullable=False, default="Quarterly") # One-time, Monthly, Quarterly, Half-yearly, Annually, Term
    total_amount = Column(Float, nullable=False, default=0.0)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    school = relationship("School")
    academic_year = relationship("AcademicYear")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    items = relationship("FeeStructureItem", back_populates="fee_structure", cascade="all, delete-orphan")


class FeeStructureItem(Base):
    __tablename__ = "fee_structure_items"

    id = Column(Integer, primary_key=True, index=True)
    fee_structure_id = Column(Integer, ForeignKey("fee_structures.id", ondelete="CASCADE"), nullable=False)
    fee_category = Column(String(50), nullable=False) # Admission, Tuition, Transport, Examination, Library, Laboratory, Activities, Other
    name = Column(String(100), nullable=False) # e.g. "Quarterly Tuition Fee"
    amount = Column(Float, nullable=False, default=0.0)
    is_optional = Column(Boolean, default=False)

    fee_structure = relationship("FeeStructure", back_populates="items")


class StudentFeeAssignment(Base):
    __tablename__ = "student_fee_assignments"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="SET NULL"), nullable=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True)
    fee_structure_id = Column(Integer, ForeignKey("fee_structures.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(50), default="Assigned", nullable=False) # Assigned, Invoiced, Cancelled
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    school = relationship("School")
    academic_year = relationship("AcademicYear")
    student = relationship("Student")
    fee_structure = relationship("FeeStructure")


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    invoice_number = Column(String(50), unique=True, nullable=False, index=True) # e.g. INV-2026-0001
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="SET NULL"), nullable=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True)
    
    title = Column(String(150), nullable=False) # e.g. "Q1 Composite Tuition & Laboratory Fee"
    subtotal_amount = Column(Float, nullable=False, default=0.0)
    discount_amount = Column(Float, nullable=False, default=0.0) # Concession / Discount
    scholarship_amount = Column(Float, nullable=False, default=0.0) # Merit / Scholarship adjustment
    late_fee_amount = Column(Float, nullable=False, default=0.0)
    tax_amount = Column(Float, nullable=False, default=0.0)
    total_amount = Column(Float, nullable=False, default=0.0)
    paid_amount = Column(Float, nullable=False, default=0.0)
    due_amount = Column(Float, nullable=False, default=0.0)
    
    due_date = Column(Date, nullable=False)
    status = Column(String(50), nullable=False, default="Unpaid") # Draft, Issued, Unpaid, Partially Paid, Paid, Overdue, Cancelled
    cancellation_reason = Column(Text, nullable=True)
    cancelled_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    cancelled_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    school = relationship("School")
    academic_year = relationship("AcademicYear")
    student = relationship("Student")
    class_obj = relationship("Class")
    section_obj = relationship("Section")
    items = relationship("InvoiceItem", back_populates="invoice", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="invoice", cascade="all, delete-orphan")


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False, index=True)
    fee_category = Column(String(50), nullable=False)
    description = Column(String(150), nullable=False)
    amount = Column(Float, nullable=False, default=0.0)

    invoice = relationship("Invoice", back_populates="items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    receipt_number = Column(String(50), unique=True, nullable=False, index=True) # e.g. REC-2026-0001
    
    amount = Column(Float, nullable=False)
    payment_method = Column(String(50), nullable=False, default="Cash") # Cash, UPI, Net Banking, Cheque, Card, Razorpay, Bank Transfer
    payment_date = Column(Date, nullable=False, default=date.today)
    transaction_reference = Column(String(100), nullable=True) # UTR, Cheque #, Gateway txn id
    external_transaction_id = Column(String(100), nullable=True) # Gateway payment ID
    refunded_amount = Column(Float, default=0.0)
    collected_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(50), nullable=False, default="Success") # Success, Pending, Failed, Refunded
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    invoice = relationship("Invoice", back_populates="payments")
    student = relationship("Student")
    collected_by = relationship("User")


class PaymentAllocation(Base):
    __tablename__ = "payment_allocations"

    id = Column(Integer, primary_key=True, index=True)
    payment_id = Column(Integer, ForeignKey("payments.id", ondelete="CASCADE"), nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    amount_allocated = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    payment = relationship("Payment")
    invoice = relationship("Invoice")


class Scholarship(Base):
    __tablename__ = "scholarships"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(150), nullable=False) # e.g. "Merit Concession", "Staff Child Discount", "Need-Based Waiver"
    scholarship_type = Column(String(50), nullable=False, default="Merit") # Merit, Need-based, Sibling, Staff-child, Concession, Waiver
    discount_type = Column(String(20), nullable=False, default="Percentage") # Percentage, Fixed
    amount = Column(Float, nullable=False) # e.g. 20.0 (for 20%) or 5000.0 (flat)
    applicable_fee_category = Column(String(50), default="All") # Tuition, All, etc.
    reason = Column(Text, nullable=True)
    status = Column(String(30), default="Pending", nullable=False) # Pending, Approved, Rejected
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    school = relationship("School")
    student = relationship("Student")
    academic_year = relationship("AcademicYear")
    approved_by = relationship("User")


class StudentFeeAdjustment(Base):
    __tablename__ = "student_fee_adjustments"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="SET NULL"), nullable=True)
    adjustment_type = Column(String(50), nullable=False) # Credit Note, Waiver, Correction
    amount = Column(Float, nullable=False)
    reason = Column(Text, nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    school = relationship("School")
    student = relationship("Student")
    invoice = relationship("Invoice")
    created_by = relationship("User")


class LateFeeAssessment(Base):
    __tablename__ = "late_fee_assessments"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    amount = Column(Float, nullable=False)
    assessment_date = Column(Date, default=date.today)
    grace_period_days = Column(Integer, default=7)
    status = Column(String(30), default="Assessed", nullable=False) # Assessed, Waived
    waiver_reason = Column(Text, nullable=True)
    waived_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    waived_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    school = relationship("School")
    invoice = relationship("Invoice")
    waived_by = relationship("User")


class RefundRequest(Base):
    __tablename__ = "refund_requests"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    payment_id = Column(Integer, ForeignKey("payments.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    refund_number = Column(String(50), unique=True, nullable=False, index=True) # e.g. REF-2026-0001
    amount = Column(Float, nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(String(30), default="Pending", nullable=False) # Pending, Approved, Processed, Rejected
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    processed_at = Column(DateTime, nullable=True)
    gateway_refund_id = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    school = relationship("School")
    payment = relationship("Payment")
    student = relationship("Student")
    invoice = relationship("Invoice")
    approved_by = relationship("User")


class PaymentGatewayOrder(Base):
    __tablename__ = "payment_gateway_orders"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    order_id = Column(String(100), unique=True, nullable=False, index=True) # order_xxx
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="INR")
    provider = Column(String(50), default="Razorpay")
    status = Column(String(30), default="Created") # Created, Paid, Failed
    provider_payment_id = Column(String(100), nullable=True)
    provider_signature = Column(String(255), nullable=True)
    error_description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    school = relationship("School")
    invoice = relationship("Invoice")
    student = relationship("Student")


class PaymentGatewayEvent(Base):
    __tablename__ = "payment_gateway_events"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, default=1, index=True)
    event_id = Column(String(100), unique=True, nullable=False, index=True) # e.g. evt_xxx
    event_type = Column(String(100), nullable=False) # payment.captured, payment.failed, refund.processed
    payload = Column(JSON, nullable=True)
    processed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    voucher_number = Column(String(50), unique=True, nullable=False, index=True) # e.g. EXP-2026-0001
    
    category = Column(String(100), nullable=False) # Salaries & Faculty, Campus Maintenance, Lab Supplies, Utilities, Transport & Fuel, Library
    title = Column(String(150), nullable=False)
    amount = Column(Float, nullable=False)
    payment_method = Column(String(50), nullable=False, default="Bank Transfer") # Bank Transfer, Cheque, UPI, Cash
    expense_date = Column(Date, nullable=False, default=date.today)
    vendor_name = Column(String(150), nullable=True)
    recorded_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    school = relationship("School")
    academic_year = relationship("AcademicYear")
    recorded_by = relationship("User")
