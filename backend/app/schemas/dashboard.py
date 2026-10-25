from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from app.schemas.audit import AuditLogOut

class MetricCard(BaseModel):
    label: str
    value: Any
    change_pct: Optional[float] = None
    change_direction: Optional[str] = None # "up", "down", "neutral"
    period: Optional[str] = "vs last month"
    subtext: Optional[str] = None

class ChartSeriesPoint(BaseModel):
    name: str
    value: float
    secondary_value: Optional[float] = None
    label: Optional[str] = None

class DashboardStatsOut(BaseModel):
    total_students: int = 0
    active_students: int = 0
    total_teachers: int = 0
    total_staff: int = 0
    
    student_attendance_today_pct: float = 0.0
    staff_attendance_today_pct: float = 0.0
    
    admission_enquiries: int = 0
    admission_applications: int = 0
    
    total_fee_collected: float = 0.0
    total_fee_outstanding: float = 0.0
    currency_symbol: str = "₹"
    
    active_academic_year: Optional[str] = None
    
    recent_activities: List[AuditLogOut] = []
    
    # Chart series
    monthly_attendance_trend: List[ChartSeriesPoint] = []
    monthly_fee_collection: List[ChartSeriesPoint] = []
    enrollment_by_level: List[ChartSeriesPoint] = []
