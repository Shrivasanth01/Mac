from app.core.database import Base
from app.models.base import TimestampMixin
from app.models.school import School, SchoolSetting, AcademicYear
from app.models.rbac import Role, Permission, RolePermission, UserRole
from app.models.user import User
from app.models.audit import AuditLog
from app.models.academic import Class, Section, StudentEnrollment
from app.models.teacher import Teacher
from app.models.student import Student, Guardian, StudentGuardian
from app.models.admission import AdmissionApplication, AdmissionDocument
from app.models.subject import Subject, ClassSubject
from app.models.timetable import TimetablePeriod, TimetableEntry
from app.models.attendance import StudentAttendance, StaffAttendance
from app.models.examination import (
    Examination,
    ExamSubject,
    Mark,
    ReportCard,
    GradingScale,
    GradingScaleRule,
    ExaminationRegistration,
    ResultCorrectionRequest,
    ExaminationAuditLog
)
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
from app.models.communication import Announcement, Notification, Homework, HomeworkSubmission, SchoolMessage
from app.models.transport import (
    Vehicle,
    Driver,
    Attendant,
    TransportRoute,
    TransportStop,
    StudentTransportAllocation,
    TransportAttendance,
    VehicleLocation
)
from app.models.library import (
    Book,
    BookCopy,
    BookIssue,
    BookReservation,
    LibrarySetting
)
from app.models.hostel import (
    Hostel,
    HostelRoom,
    HostelBed,
    HostelAllocation,
    HostelAttendance,
    HostelOuting
)
from app.models.inventory import (
    Supplier,
    InventoryItem,
    PurchaseOrder,
    PurchaseOrderItem,
    InventoryStockMovement,
    AssetAssignment
)
from app.models.report import (
    ReportLog,
    ScheduledReport
)

__all__ = [
    "Base",
    "TimestampMixin",
    "School",
    "SchoolSetting",
    "AcademicYear",
    "Role",
    "Permission",
    "RolePermission",
    "UserRole",
    "User",
    "AuditLog",
    "Class",
    "Section",
    "StudentEnrollment",
    "Teacher",
    "Student",
    "Guardian",
    "StudentGuardian",
    "AdmissionApplication",
    "AdmissionDocument",
    "Subject",
    "ClassSubject",
    "TimetablePeriod",
    "TimetableEntry",
    "StudentAttendance",
    "StaffAttendance",
    "Examination",
    "ExamSubject",
    "Mark",
    "ReportCard",
    "GradingScale",
    "GradingScaleRule",
    "ExaminationRegistration",
    "ResultCorrectionRequest",
    "ExaminationAuditLog",
    "FeeCategory",
    "FeeStructure",
    "FeeStructureItem",
    "StudentFeeAssignment",
    "Invoice",
    "InvoiceItem",
    "Payment",
    "PaymentAllocation",
    "Scholarship",
    "StudentFeeAdjustment",
    "LateFeeAssessment",
    "RefundRequest",
    "PaymentGatewayOrder",
    "PaymentGatewayEvent",
    "Expense",
    "Announcement",
    "Notification",
    "Homework",
    "HomeworkSubmission",
    "SchoolMessage",
    "Vehicle",
    "Driver",
    "Attendant",
    "TransportRoute",
    "TransportStop",
    "StudentTransportAllocation",
    "TransportAttendance",
    "VehicleLocation",
    "Book",
    "BookCopy",
    "BookIssue",
    "BookReservation",
    "LibrarySetting",
    "Hostel",
    "HostelRoom",
    "HostelBed",
    "HostelAllocation",
    "HostelAttendance",
    "HostelOuting",
    "Supplier",
    "InventoryItem",
    "PurchaseOrder",
    "PurchaseOrderItem",
    "InventoryStockMovement",
    "AssetAssignment",
    "ReportLog",
    "ScheduledReport",
]

