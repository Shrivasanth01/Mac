from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import date, datetime

class FeeStructureItemBase(BaseModel):
    fee_category: str # Admission, Tuition, Transport, Examination, Library, Laboratory, Activities, Other
    name: str
    amount: float

class FeeStructureItemCreate(FeeStructureItemBase):
    pass

class FeeStructureItemOut(FeeStructureItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    fee_structure_id: int


class FeeStructureBase(BaseModel):
    name: str
    class_id: Optional[int] = None
    frequency: str = "Quarterly" # Monthly, Quarterly, Term, Annual

class FeeStructureCreate(FeeStructureBase):
    academic_year_id: Optional[int] = None
    items: List[FeeStructureItemCreate] = []

class FeeStructureOut(FeeStructureBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    total_amount: float
    is_active: bool
    class_name: Optional[str] = None
    items: List[FeeStructureItemOut] = []


class InvoiceItemBase(BaseModel):
    fee_category: str
    description: str
    amount: float

class InvoiceItemCreate(InvoiceItemBase):
    pass

class InvoiceItemOut(InvoiceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    invoice_id: int


class InvoiceCreate(BaseModel):
    student_id: int
    class_id: Optional[int] = None
    section_id: Optional[int] = None
    academic_year_id: Optional[int] = None
    title: str
    due_date: date
    discount_amount: float = 0.0
    late_fee_amount: float = 0.0
    notes: Optional[str] = None
    items: List[InvoiceItemCreate]


class PaymentCreate(BaseModel):
    invoice_id: int
    amount: float
    payment_method: str = "UPI" # Cash, UPI, Net Banking, Cheque, Card, Razorpay
    payment_date: Optional[date] = None
    transaction_reference: Optional[str] = None
    notes: Optional[str] = None


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    invoice_id: int
    student_id: int
    receipt_number: str
    amount: float
    payment_method: str
    payment_date: date
    transaction_reference: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: datetime
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    invoice_number: Optional[str] = None
    collected_by_name: Optional[str] = None


class InvoiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    invoice_number: str
    student_id: int
    class_id: Optional[int] = None
    section_id: Optional[int] = None
    title: str
    subtotal_amount: float
    discount_amount: float
    late_fee_amount: float
    total_amount: float
    paid_amount: float
    due_amount: float
    due_date: date
    status: str
    notes: Optional[str] = None
    created_at: datetime
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    items: List[InvoiceItemOut] = []
    payments: List[PaymentOut] = []


class ExpenseCreate(BaseModel):
    academic_year_id: Optional[int] = None
    category: str
    title: str
    amount: float
    payment_method: str = "Bank Transfer"
    expense_date: Optional[date] = None
    vendor_name: Optional[str] = None
    notes: Optional[str] = None


class ExpenseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    voucher_number: str
    category: str
    title: str
    amount: float
    payment_method: str
    expense_date: date
    vendor_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    recorded_by_name: Optional[str] = None


class FinancialSummaryOut(BaseModel):
    total_billed: float
    total_collected: float
    total_outstanding: float
    collection_rate_percentage: float
    total_expenses: float
    net_operating_balance: float
    payment_method_distribution: Dict[str, float]
    category_collection: Dict[str, float]
