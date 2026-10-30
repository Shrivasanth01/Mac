from datetime import datetime, date
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict


# ==============================================================================
# REPORT LOG & AUDIT SCHEMAS
# ==============================================================================

class ReportLogBase(BaseModel):
    report_type: str
    title: str
    export_format: str = "JSON"
    parameters: Optional[str] = None
    record_count: int = 0
    file_name: Optional[str] = None
    execution_time_ms: int = 0


class ReportLogCreate(ReportLogBase):
    pass


class ReportLogOut(ReportLogBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    generated_by_id: Optional[int] = None
    generated_by_name: Optional[str] = None
    created_at: datetime


# ==============================================================================
# SCHEDULED REPORT SCHEMAS
# ==============================================================================

class ScheduledReportBase(BaseModel):
    title: str
    report_type: str
    frequency: str = "Weekly"  # Daily, Weekly, Monthly
    export_format: str = "PDF"  # CSV, XLSX, PDF
    recipient_role: Optional[str] = None
    recipient_emails: Optional[str] = None
    filters: Optional[str] = None
    is_active: bool = True


class ScheduledReportCreate(ScheduledReportBase):
    pass


class ScheduledReportUpdate(BaseModel):
    title: Optional[str] = None
    frequency: Optional[str] = None
    export_format: Optional[str] = None
    recipient_role: Optional[str] = None
    recipient_emails: Optional[str] = None
    filters: Optional[str] = None
    is_active: Optional[bool] = None


class ScheduledReportOut(ScheduledReportBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_by_id: Optional[int] = None
    created_at: datetime


# ==============================================================================
# EXECUTIVE ANALYTICS SCHEMAS
# ==============================================================================

class ChartPoint(BaseModel):
    name: str
    value: float
    secondary_value: Optional[float] = None
    label: Optional[str] = None


class StudentStatistics(BaseModel):
    total_enrolled: int
    active_students: int
    inactive_students: int
    newly_admitted_count: int
    by_class: List[ChartPoint] = []
    by_gender: List[ChartPoint] = []
    admission_funnel: List[ChartPoint] = []


class StaffStatistics(BaseModel):
    total_teachers: int
    total_staff: int
    active_staff: int
    teacher_to_student_ratio: str
    staff_attendance_pct: float


class AttendanceStatistics(BaseModel):
    today_present: int
    today_absent: int
    today_late: int
    today_attendance_pct: float
    staff_attendance_pct: float
    class_wise_attendance: List[ChartPoint] = []
    monthly_trend: List[ChartPoint] = []


class FinancialStatistics(BaseModel):
    currency_symbol: str = "₹"
    total_fees_assigned: float
    total_invoices_generated: float
    total_amount_collected: float
    total_outstanding_balance: float
    overdue_invoices_count: int
    collection_percentage: float
    category_breakdown: List[ChartPoint] = []
    monthly_collection_trend: List[ChartPoint] = []
    payment_method_breakdown: List[ChartPoint] = []


class AcademicStatistics(BaseModel):
    overall_pass_percentage: float
    average_score_pct: float
    total_marks_recorded: int
    grade_distribution: List[ChartPoint] = []
    class_wise_average: List[ChartPoint] = []
    subject_wise_performance: List[ChartPoint] = []
    students_requiring_attention_count: int


class ModuleStatistics(BaseModel):
    # Transport
    total_vehicles: int
    active_vehicles: int
    total_routes: int
    transport_allocated_students: int
    transport_total_capacity: int
    transport_occupancy_rate: float
    # Library
    total_books: int
    total_copies: int
    issued_books: int
    overdue_books: int
    library_fines_pending: float
    # Hostel
    total_hostels: int
    total_hostel_rooms: int
    total_beds: int
    occupied_beds: int
    available_beds: int
    hostel_occupancy_rate: float
    active_outings: int
    # Inventory
    total_inventory_items: int
    total_stock_units: int
    total_inventory_valuation: float
    low_stock_items_count: int
    open_purchase_orders: int
    assigned_assets_count: int


class ExecutiveAnalyticsOut(BaseModel):
    school_id: int
    school_name: str
    academic_year: str
    generated_at: datetime
    students: StudentStatistics
    staff: StaffStatistics
    attendance: AttendanceStatistics
    finance: FinancialStatistics
    academics: AcademicStatistics
    modules: ModuleStatistics


# ==============================================================================
# STUDENT 360 ANALYTICS SCHEMAS
# ==============================================================================

class Student360AnalyticsOut(BaseModel):
    student_id: int
    student_name: str
    admission_number: str
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    gender: Optional[str] = None
    emergency_contact: Optional[str] = None
    
    # Attendance summary
    attendance_percentage: float
    total_working_days: int
    present_days: int
    absent_days: int
    late_days: int
    attendance_monthly_history: List[ChartPoint] = []
    
    # Academic summary
    overall_percentage: float
    total_exams_taken: int
    exam_gpa_trend: List[ChartPoint] = []
    recent_grades: List[Dict[str, Any]] = []
    
    # Financial status (visible only to authorized roles)
    financial_summary: Optional[Dict[str, Any]] = None
    
    # Homework completion
    homework_assigned: int
    homework_submitted: int
    homework_submission_rate: float
    
    # Phase 8 allocations
    transport_info: Optional[Dict[str, Any]] = None
    hostel_info: Optional[Dict[str, Any]] = None
    library_info: Optional[Dict[str, Any]] = None


# ==============================================================================
# DETAILED REPORT DATASETS
# ==============================================================================

class AcademicReportDataset(BaseModel):
    title: str
    generated_at: datetime
    academic_year: str
    total_students_evaluated: int
    pass_percentage: float
    overall_average: float
    grade_distribution: Dict[str, int]
    class_summaries: List[Dict[str, Any]]
    subject_summaries: List[Dict[str, Any]]
    top_performers: List[Dict[str, Any]]
    students_requiring_attention: List[Dict[str, Any]]


class AttendanceReportDataset(BaseModel):
    title: str
    generated_at: datetime
    start_date: date
    end_date: date
    overall_attendance_pct: float
    total_present_count: int
    total_absent_count: int
    total_late_count: int
    class_attendance_summary: List[Dict[str, Any]]
    chronic_absentees: List[Dict[str, Any]]


class FinancialReportDataset(BaseModel):
    title: str
    generated_at: datetime
    currency_symbol: str
    total_assigned: float
    total_collected: float
    total_outstanding: float
    collection_rate_pct: float
    total_refunded: float
    category_collections: List[Dict[str, Any]]
    payment_methods: List[Dict[str, Any]]
    class_wise_collections: List[Dict[str, Any]]
    overdue_invoices_aging: List[Dict[str, Any]]

