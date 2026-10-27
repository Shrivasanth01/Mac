from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Dict, Any
from datetime import date, datetime

# --- 1. Fee Categories ---
class FeeCategoryBase(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    status: str = "Active"

class FeeCategoryCreate(FeeCategoryBase):
    pass

class FeeCategoryUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

class FeeCategoryOut(FeeCategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None


# --- 2. Fee Structures & Items ---
class FeeStructureItemBase(BaseModel):
    fee_category: str # Admission, Tuition, Transport, Examination, Library, Laboratory, Activities, Other
    name: str
    amount: float
    is_optional: bool = False

class FeeStructureItemCreate(FeeStructureItemBase):
    pass

class FeeStructureItemOut(FeeStructureItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    fee_structure_id: int


class FeeStructureBase(BaseModel):
    name: str
    code: Optional[str] = None
    class_id: Optional[int] = None
    section_id: Optional[int] = None
    frequency: str = "Quarterly" # One-time, Monthly, Quarterly, Half-yearly, Annually, Term
    description: Optional[str] = None

class FeeStructureCreate(FeeStructureBase):
    academic_year_id: Optional[int] = None
    items: List[FeeStructureItemCreate] = []

class FeeStructureUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    class_id: Optional[int] = None
    section_id: Optional[int] = None
    frequency: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    items: Optional[List[FeeStructureItemCreate]] = None

class FeeStructureOut(FeeStructureBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    total_amount: float
    is_active: bool
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    items: List[FeeStructureItemOut] = []


# --- 3. Student Fee Assignments ---
class StudentFeeAssignmentCreate(BaseModel):
    student_id: int
    fee_structure_id: int
    academic_year_id: Optional[int] = None
    notes: Optional[str] = None

class StudentFeeAssignmentBulkCreate(BaseModel):
    class_id: int
    section_id: Optional[int] = None
    fee_structure_id: int
    academic_year_id: Optional[int] = None
    notes: Optional[str] = None

class StudentFeeAssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    academic_year_id: int
    student_id: int
    class_id: Optional[int] = None
    section_id: Optional[int] = None
    fee_structure_id: int
    status: str
    notes: Optional[str] = None
    created_at: datetime
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    fee_structure_name: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None


# --- 4. Invoices ---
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
    scholarship_amount: float = 0.0
    late_fee_amount: float = 0.0
    tax_amount: float = 0.0
    notes: Optional[str] = None
    status: Optional[str] = "Issued"
    items: List[InvoiceItemCreate]

class BulkInvoiceCreate(BaseModel):
    academic_year_id: Optional[int] = None
    class_id: int
    section_id: Optional[int] = None
    fee_structure_id: int
    title: str
    due_date: date
    notes: Optional[str] = None

class InvoiceIssueRequest(BaseModel):
    notes: Optional[str] = None

class InvoiceCancelRequest(BaseModel):
    reason: str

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
    external_transaction_id: Optional[str] = None
    refunded_amount: Optional[float] = 0.0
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
    scholarship_amount: Optional[float] = 0.0
    late_fee_amount: float
    tax_amount: Optional[float] = 0.0
    total_amount: float
    paid_amount: float
    due_amount: float
    due_date: date
    status: str
    cancellation_reason: Optional[str] = None
    cancelled_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    admission_number: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    items: List[InvoiceItemOut] = []
    payments: List[PaymentOut] = []


class StudentFeeStatementOut(BaseModel):
    student_id: int
    student_name: str
    student_code: str
    admission_number: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    total_invoiced: float
    total_paid: float
    total_outstanding: float
    invoices: List[InvoiceOut]
    receipts: List[PaymentOut]


# --- 5. Payments, Allocations & Receipts ---
class PaymentCreate(BaseModel):
    invoice_id: int
    amount: float
    payment_method: str = "UPI" # Cash, UPI, Net Banking, Cheque, Card, Razorpay, Bank Transfer
    payment_date: Optional[date] = None
    transaction_reference: Optional[str] = None
    notes: Optional[str] = None

class MultiInvoicePaymentItem(BaseModel):
    invoice_id: int
    amount: float

class MultiInvoicePaymentCreate(BaseModel):
    student_id: int
    total_amount: float
    payment_method: str = "Cash"
    payment_date: Optional[date] = None
    transaction_reference: Optional[str] = None
    notes: Optional[str] = None
    allocations: List[MultiInvoicePaymentItem]

class PaymentAllocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    payment_id: int
    invoice_id: int
    amount_allocated: float
    created_at: datetime
    invoice_number: Optional[str] = None

class ReceiptDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    receipt_number: str
    school_name: str
    school_address: Optional[str] = None
    school_phone: Optional[str] = None
    payment_date: date
    amount: float
    payment_method: str
    transaction_reference: Optional[str] = None
    student_id: int
    student_name: str
    student_code: str
    admission_number: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    invoice_id: int
    invoice_number: str
    invoice_title: str
    invoice_total: float
    invoice_paid_before: float
    invoice_remaining_due: float
    collected_by_name: Optional[str] = None
    notes: Optional[str] = None
    status: str


# --- 6. Discounts & Scholarships ---
class ScholarshipCreate(BaseModel):
    student_id: int
    academic_year_id: Optional[int] = None
    name: str # e.g. "Merit Concession", "Sibling Discount"
    scholarship_type: str = "Merit" # Merit, Need-based, Sibling, Staff-child, Concession, Waiver
    discount_type: str = "Percentage" # Percentage, Fixed
    amount: float # percentage e.g. 25.0 or flat 5000.0
    applicable_fee_category: str = "All"
    reason: Optional[str] = None
    notes: Optional[str] = None

class ScholarshipUpdate(BaseModel):
    name: Optional[str] = None
    scholarship_type: Optional[str] = None
    discount_type: Optional[str] = None
    amount: Optional[float] = None
    applicable_fee_category: Optional[str] = None
    reason: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class ScholarshipApproveRequest(BaseModel):
    notes: Optional[str] = None

class ScholarshipOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    academic_year_id: int
    name: str
    scholarship_type: str
    discount_type: str
    amount: float
    applicable_fee_category: str
    reason: Optional[str] = None
    status: str
    approved_by_id: Optional[int] = None
    approved_by_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    student_name: Optional[str] = None
    student_code: Optional[str] = None


class StudentFeeAdjustmentCreate(BaseModel):
    student_id: int
    invoice_id: Optional[int] = None
    adjustment_type: str = "Credit Note" # Credit Note, Waiver, Correction
    amount: float
    reason: str

class StudentFeeAdjustmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    invoice_id: Optional[int] = None
    adjustment_type: str
    amount: float
    reason: str
    created_at: datetime
    created_by_name: Optional[str] = None
    student_name: Optional[str] = None
    invoice_number: Optional[str] = None


# --- 7. Late Fees & Overdue ---
class LateFeeAssessRequest(BaseModel):
    amount: float
    grace_period_days: Optional[int] = 7
    notes: Optional[str] = None

class LateFeeWaiveRequest(BaseModel):
    reason: str

class LateFeeAssessmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    invoice_id: int
    amount: float
    assessment_date: date
    grace_period_days: int
    status: str
    waiver_reason: Optional[str] = None
    waived_by_name: Optional[str] = None
    waived_at: Optional[datetime] = None
    created_at: datetime


# --- 8. Refunds & Reversals ---
class RefundRequestCreate(BaseModel):
    payment_id: int
    amount: float
    reason: str
    notes: Optional[str] = None

class RefundApproveRequest(BaseModel):
    notes: Optional[str] = None

class RefundProcessRequest(BaseModel):
    gateway_refund_id: Optional[str] = None
    notes: Optional[str] = None

class RefundRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    payment_id: int
    student_id: int
    invoice_id: int
    refund_number: str
    amount: float
    reason: str
    status: str
    approved_by_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    processed_at: Optional[datetime] = None
    gateway_refund_id: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    student_name: Optional[str] = None
    receipt_number: Optional[str] = None
    invoice_number: Optional[str] = None


# --- 9. Payment Gateway ---
class GatewayOrderCreate(BaseModel):
    invoice_id: int

class GatewayOrderOut(BaseModel):
    order_id: str
    amount: float
    currency: str
    key_id: str
    invoice_id: int
    invoice_number: str
    student_name: str

class GatewayVerifyRequest(BaseModel):
    order_id: str
    payment_id: str
    signature: str

class GatewayVerifyResponse(BaseModel):
    verified: bool
    message: str
    receipt_number: Optional[str] = None
    paid_amount: Optional[float] = None


# --- 10. Expenses & Accounting ---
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


# --- 11. Dashboards & Reports ---
class FinancialSummaryOut(BaseModel):
    total_billed: float
    total_collected: float
    total_outstanding: float
    collection_rate_percentage: float
    total_expenses: float
    net_operating_balance: float
    payment_method_distribution: Dict[str, float]
    category_collection: Dict[str, float]

class FinanceDashboardOut(BaseModel):
    total_fees_assessed: float
    total_fees_collected: float
    total_outstanding_balance: float
    total_overdue_balance: float
    payments_today: float
    payments_this_month: float
    fully_paid_students_count: int
    outstanding_students_count: int
    overdue_invoices_count: int
    recent_payments: List[PaymentOut]
    upcoming_due_invoices: List[InvoiceOut]
    class_wise_collection: List[Dict[str, Any]]
    class_wise_outstanding: List[Dict[str, Any]]
    payment_method_breakdown: Dict[str, float]

class CollectionReportOut(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    total_collections: float
    transaction_count: int
    payment_method_summary: Dict[str, float]
    daily_breakdown: List[Dict[str, Any]]

class OutstandingReportOut(BaseModel):
    total_outstanding: float
    total_overdue: float
    invoices_count: int
    class_breakdown: List[Dict[str, Any]]
    overdue_invoices: List[InvoiceOut]

class ReconciliationReportOut(BaseModel):
    total_recorded_payments: float
    total_gateway_orders_paid: float
    discrepancy_amount: float
    unallocated_payments_count: int
    recent_transactions: List[PaymentOut]
