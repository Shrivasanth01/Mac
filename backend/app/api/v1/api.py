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
    timetable,
    attendance,
    examinations,
    finance,
    communication,
    portals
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
api_router.include_router(timetable.router, prefix="/timetable", tags=["Timetable & Scheduling"])
api_router.include_router(attendance.router, prefix="/attendance", tags=["Attendance Management"])

# Phase 4 Endpoints
api_router.include_router(examinations.router, prefix="/examinations", tags=["Examinations & Report Cards"])

# Phase 5 Endpoints
api_router.include_router(finance.router, prefix="/fees", tags=["Fees & Financial Management"])

# Phase 6 Endpoints
api_router.include_router(communication.router, prefix="/communication", tags=["Communication & Notifications"])
api_router.include_router(portals.router, prefix="/portals", tags=["Parent & Student Portals"])

