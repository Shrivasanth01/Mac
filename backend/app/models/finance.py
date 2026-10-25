from sqlalchemy import Column, Integer, String, Float, Boolean, Date, ForeignKey, DateTime, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, date
from app.core.database import Base

class FeeStructure(Base):
    __tablename__ = "fee_structures"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False) # e.g. "Senior Secondary Science Fee Structure"
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="SET NULL"), nullable=True)
    frequency = Column(String(50), nullable=False, default="Quarterly") # Monthly, Quarterly, Term, Annual
    total_amount = Column(Float, nullable=False, default=0.0)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    school = relationship("School")
    academic_year = relationship("AcademicYear")
    class_obj = relationship("Class")
    items = relationship("FeeStructureItem", back_populates="fee_structure", cascade="all, delete-orphan")


class FeeStructureItem(Base):
    __tablename__ = "fee_structure_items"

    id = Column(Integer, primary_key=True, index=True)
    fee_structure_id = Column(Integer, ForeignKey("fee_structures.id", ondelete="CASCADE"), nullable=False)
    fee_category = Column(String(50), nullable=False) # Admission, Tuition, Transport, Examination, Library, Laboratory, Activities, Other
    name = Column(String(100), nullable=False) # e.g. "Quarterly Tuition Fee"
    amount = Column(Float, nullable=False, default=0.0)

    fee_structure = relationship("FeeStructure", back_populates="items")


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    academic_year_id = Column(Integer, ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False)
    invoice_number = Column(String(50), unique=True, nullable=False, index=True) # e.g. INV-2026-0001
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="SET NULL"), nullable=True)
    section_id = Column(Integer, ForeignKey("sections.id", ondelete="SET NULL"), nullable=True)
    
    title = Column(String(150), nullable=False) # e.g. "Q1 Composite Tuition & Laboratory Fee"
    subtotal_amount = Column(Float, nullable=False, default=0.0)
    discount_amount = Column(Float, nullable=False, default=0.0) # Concession / Merit Scholarship
    late_fee_amount = Column(Float, nullable=False, default=0.0)
    total_amount = Column(Float, nullable=False, default=0.0)
    paid_amount = Column(Float, nullable=False, default=0.0)
    due_amount = Column(Float, nullable=False, default=0.0)
    
    due_date = Column(Date, nullable=False)
    status = Column(String(50), nullable=False, default="Unpaid") # Unpaid, Partially Paid, Paid, Overdue, Cancelled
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
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    fee_category = Column(String(50), nullable=False)
    description = Column(String(150), nullable=False)
    amount = Column(Float, nullable=False, default=0.0)

    invoice = relationship("Invoice", back_populates="items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False)
    receipt_number = Column(String(50), unique=True, nullable=False, index=True) # e.g. REC-2026-0001
    
    amount = Column(Float, nullable=False)
    payment_method = Column(String(50), nullable=False, default="Cash") # Cash, UPI, Net Banking, Cheque, Card, Razorpay
    payment_date = Column(Date, nullable=False, default=date.today)
    transaction_reference = Column(String(100), nullable=True) # UTR or Bank Cheque / Ref
    collected_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(50), nullable=False, default="Success") # Success, Pending, Failed, Refunded
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    invoice = relationship("Invoice", back_populates="payments")
    student = relationship("Student")
    collected_by = relationship("User")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False)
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
