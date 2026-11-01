from fastapi import APIRouter
from app.api.v1.endpoints import (
    auth,
    schools,
    rbac,
    users,
    dashboard,
    audit,
    academics,
    academic_years,
    classes,
    sections,
    enrollments,
    guardians,
    teachers,
    students,
    admissions,
    subjects,
    subject_allocations,
    timetable,
    attendance,
    attendance_alerts,
    examinations,
    finance,
    communication,
    portals,
    notifications,
    transport,
    library,
    hostel,
    inventory,
    reports,
    backup,
    storage,
    monitoring,
)

api_router = APIRouter()

# Phase 1 Endpoints
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(schools.router, prefix="/schools", tags=["School & Settings"])
api_router.include_router(rbac.router, prefix="/rbac", tags=["Roles & Permissions"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(audit.router, prefix="/audit", tags=["Audit Logs"])

# Phase 2 Endpoints
api_router.include_router(academic_years.router, prefix="/academic-years", tags=["Academic Years"])
api_router.include_router(classes.router, prefix="/classes", tags=["Classes"])
api_router.include_router(sections.router, prefix="/sections", tags=["Sections"])
api_router.include_router(enrollments.router, prefix="/enrollments", tags=["Student Enrollments"])
api_router.include_router(guardians.router, prefix="/guardians", tags=["Guardians"])
api_router.include_router(academics.router, prefix="/academics", tags=["Academics & Classes (Legacy)"])
api_router.include_router(teachers.router, prefix="/teachers", tags=["Teachers & Faculty"])
api_router.include_router(students.router, prefix="/students", tags=["Students & Guardians"])
api_router.include_router(admissions.router, prefix="/admissions", tags=["Admissions Pipeline"])

# Phase 3 Endpoints
api_router.include_router(subjects.router, prefix="/subjects", tags=["Subjects & Curriculum"])
api_router.include_router(subject_allocations.router, prefix="/subject-allocations", tags=["Subject Allocations"])
api_router.include_router(timetable.router, prefix="/timetable", tags=["Timetable & Scheduling"])
api_router.include_router(timetable.router, prefix="/timetables", tags=["Timetable & Scheduling (Alias)"])
api_router.include_router(attendance.router, prefix="/attendance", tags=["Attendance Management"])
api_router.include_router(attendance_alerts.router, prefix="/attendance-alerts", tags=["Attendance Alerts"])

# Phase 4 & Phase 5: Complete Examination & Academic Performance Management System
api_router.include_router(examinations.router, prefix="/examinations", tags=["Examinations"])
api_router.include_router(examinations.schedules_router, prefix="/examination-schedules", tags=["Examination Schedules"])
api_router.include_router(examinations.marks_router, prefix="/marks", tags=["Marks Management"])
api_router.include_router(examinations.results_router, prefix="/results", tags=["Examination Results"])
api_router.include_router(examinations.report_cards_router, prefix="/report-cards", tags=["Report Cards"])
api_router.include_router(examinations.grading_scales_router, prefix="/grading-scales", tags=["Grading Scales"])
api_router.include_router(examinations.analytics_router, prefix="/academic-performance", tags=["Academic Performance Analytics"])

# Phase 4 / Phase 5: School Fees & Finance Management System
api_router.include_router(finance.fee_categories_router, prefix="/fee-categories", tags=["Fee Categories"])
api_router.include_router(finance.fee_structures_router, prefix="/fee-structures", tags=["Fee Structures"])
api_router.include_router(finance.fee_assignments_router, prefix="/fee-assignments", tags=["Fee Assignments"])
api_router.include_router(finance.invoices_router, prefix="/invoices", tags=["Invoices"])
api_router.include_router(finance.payments_router, prefix="/payments", tags=["Payments & Receipts"])
api_router.include_router(finance.receipts_router, prefix="/receipts", tags=["Receipts"])
api_router.include_router(finance.scholarships_router, prefix="/scholarships", tags=["Discounts & Scholarships"])
api_router.include_router(finance.refunds_router, prefix="/refunds", tags=["Refunds & Reversals"])
api_router.include_router(finance.finance_router, prefix="/finance", tags=["Finance Dashboard & Reports"])
api_router.include_router(finance.router, prefix="/fees", tags=["Fees & Financial Management (Compatibility)"])

# Phase 6 Endpoints
api_router.include_router(communication.router, prefix="/communication", tags=["Communication & Notifications"])
api_router.include_router(portals.router, prefix="/portals", tags=["Parent, Student & Teacher Portals"])
api_router.include_router(portals.router, prefix="/portal", tags=["Portals (Singular Alias)"])
api_router.include_router(communication.router, prefix="", tags=["Notifications & Messaging (Direct Alias)"])

# Phase 7 Endpoints — Notifications v2 & Preferences
# NOTE: Must be included AFTER the communication.router aliases to ensure the more-specific
# /notifications/history, /preferences etc. paths take priority when routers are evaluated.
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications v2 & Preferences"])

# Phase 8 Endpoints — Transport, Library, Hostel & Inventory Management
api_router.include_router(transport.router, prefix="/transport", tags=["Transport Management"])
api_router.include_router(library.router, prefix="/library", tags=["Library Management"])
api_router.include_router(hostel.router, prefix="/hostel", tags=["Hostel Management"])
api_router.include_router(inventory.router, prefix="/inventory", tags=["Inventory & Assets Management"])

# Phase 9 Endpoints — Advanced Analytics, Reports & Data Exports
api_router.include_router(reports.router, prefix="/reports", tags=["Analytics & Reports"])
api_router.include_router(reports.router, prefix="/analytics", tags=["Analytics & Reports (Alias)"])

# Phase 10 Endpoints — Production Security, Backups & Observability
api_router.include_router(backup.router, prefix="/backups", tags=["Backups & Disaster Recovery"])
api_router.include_router(storage.router, prefix="/storage", tags=["Secure Storage"])
api_router.include_router(monitoring.router, prefix="/monitoring", tags=["Monitoring & Observability"])




