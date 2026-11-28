# STAGE 14.1 — API DEPENDENCY & ENDPOINT INTEGRATION MAP
## MM Education Suite — Backend Contract & Integration Reference

**Product Name:** MM Education Suite (MMES)  
**Document ID:** MMES-DOC-14-1-API-MAP  
**Date:** November 2026  
**Status:** Certified API Contract Reference  

---

## 1. Executive Summary & Integration Principles

This document establishes the complete, verified API dependency mapping between the **MM Education Suite** frontend and the underlying **FastAPI 0.115+** backend engine.

### Strict Integration Principles
1. **Zero Backend Modifications:** The frontend interfaces exclusively with established backend route contracts without modifying parameters, response envelopes, or database logic.
2. **Zero Mock Data in Production:** All API modules call actual backend endpoints over HTTP.
3. **Standard Token Passing:** All authenticated endpoints accept `Authorization: Bearer <jwt_token>` issued by `/api/v1/auth/login`.
4. **Structured Error Handling:** Error responses adhering to RFC 7807 / standard FastAPI HTTP exceptions (`{ "detail": string | object }`) are normalized into typed `ApiError` instances.

---

## 2. API Client Module Inventory

The frontend partitions API operations into **16 specialized client modules** residing under `frontend-v2/src/lib/api/`:

| Module File | Domain Scope | Method Calls | Backend Target Routers |
|---|---|---|---|
| `auth.api.ts` | Authentication, SSO, Password Reset | 3 | `endpoints/auth.py` |
| `admin.api.ts` | Executive Command Center Analytics | 1 | `endpoints/reports.py` |
| `principal.api.ts` | Academic Leadership Reports | 3 | `endpoints/reports.py` |
| `students.api.ts` | Student Directory & Profile Management | 5 | `endpoints/students.py` |
| `admissions.api.ts` | Admissions Pipeline & Status Progression | 5 | `endpoints/admissions.py` |
| `academics.api.ts` | Classes, Sections, Subjects, Terms | 4 | `endpoints/classes.py`, `sections.py`, `subjects.py`, `academic_years.py` |
| `timetable.api.ts` | Master Period Grid & Teacher Schedules | 3 | `endpoints/timetable.py` |
| `attendance.api.ts` | Daily Homeroom & Student Attendance | 3 | `endpoints/attendance.py` |
| `examinations.api.ts` | Exam Schedules & Marks Publishing | 4 | `endpoints/examinations.py` |
| `teacher.api.ts` | Educator Cockpit, Classes, Homework | 8 | `endpoints/portals.py`, `examinations.py`, `attendance.py` |
| `student.api.ts` | My Learning Cockpit, Homework Submission | 7 | `endpoints/portals.py` |
| `parent.api.ts` | Family Connect, Multi-child Switching | 7 | `endpoints/portals.py` |
| `finance.api.ts` | Bursar Dashboard, Receipts, Expenses | 4 | `endpoints/finance.py` |
| `operations.api.ts` | Fleet, Hostels, Library & Inventory | 11 | `endpoints/transport.py`, `library.py`, `hostel.py`, `inventory.py` |
| `communication.api.ts`| Circulars & Announcements | 3 | `endpoints/communication.py` |
| `system.api.ts` | User Accounts, RBAC Roles, Audit Logs | 3 | `endpoints/users.py`, `rbac.py`, `audit.py` |
| **Total** | **Comprehensive Institutional SaaS** | **74 Calls** | **33 Backend Modules (393 Routes)** |

---

## 3. Detailed Endpoint Dependency Catalog

### 3.1 Authentication & Session (`auth.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `login` | `POST` | `/api/v1/auth/login` | Form: `username`, `password` | `{ access_token: string, token_type: "bearer" }` | 200, 401 |
| `getMe` | `GET` | `/api/v1/auth/me` | None (Bearer JWT) | `User` record with roles, school details, profile info | 200, 401 |
| `changePassword`| `POST` | `/api/v1/auth/change-password` | `{ current_password, new_password }` | `{ message: string }` | 200, 400, 401 |

### 3.2 Student Management (`students.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getStudents` | `GET` | `/api/v1/students` | `?search=&status=&class_id=` | `StudentRecord[]` (array of student demographic records) | 200, 401, 403 |
| `getStudent` | `GET` | `/api/v1/students/{id}` | Path: `id` | `StudentRecord` (full demographic & guardian links) | 200, 404 |
| `createStudent` | `POST` | `/api/v1/students` | `StudentRecord` payload | `StudentRecord` (newly created with generated admission #) | 201, 422 |
| `updateStudent` | `PUT` | `/api/v1/students/{id}` | Path: `id`, Body: partial record | `StudentRecord` (updated record) | 200, 404, 422 |
| `updateStatus` | `PATCH` | `/api/v1/students/{id}/status` | Path: `id`, Body: `{ status }` | `{ id, status, updated_at }` | 200, 400 |

### 3.3 Admissions Pipeline (`admissions.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getAdmissions` | `GET` | `/api/v1/admissions` | `?stage=&status=&search=` | `AdmissionApplication[]` | 200, 401 |
| `getAdmission` | `GET` | `/api/v1/admissions/{id}` | Path: `id` | `AdmissionApplication` | 200, 404 |
| `createAdmission` | `POST` | `/api/v1/admissions` | `AdmissionApplication` payload | `AdmissionApplication` | 201, 422 |
| `updateStage` | `PUT` | `/api/v1/admissions/{id}/stage` | Path: `id`, Body: `{ stage }` | `AdmissionApplication` | 200, 400 |
| `updateStatus` | `PATCH` | `/api/v1/admissions/{id}/status` | Path: `id`, Body: `{ status, remarks }` | `AdmissionApplication` | 200, 400 |

### 3.4 Curriculum & Academics (`academics.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getClasses` | `GET` | `/api/v1/classes` | None | `ClassItem[]` (ID, name, numeric order) | 200, 401 |
| `getSections` | `GET` | `/api/v1/sections` | `?class_id=` | `SectionItem[]` (ID, name, class_id, capacity) | 200, 401 |
| `getSubjects` | `GET` | `/api/v1/subjects` | None | `SubjectItem[]` (ID, code, name, type) | 200, 401 |
| `getAcademicYears`| `GET` | `/api/v1/academic-years` | None | `AcademicYearItem[]` (ID, name, is_current) | 200, 401 |

### 3.5 Timetable Matrix (`timetable.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getPeriods` | `GET` | `/api/v1/timetable/periods` | None | `PeriodDefinition[]` (period #, start, end, is_break) | 200, 401 |
| `getGrid` | `GET` | `/api/v1/timetable/grid` | `?class_id=&section_id=` | `TimetableGrid` (day-of-week period matrix) | 200, 401 |
| `publishTimetable`| `POST` | `/api/v1/timetable/publish` | `{ class_id, section_id }` | `{ success: boolean, published_at: string }` | 200, 400 |

### 3.6 Attendance Management (`attendance.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getDailyAttendance`| `GET` | `/api/v1/attendance/daily` | `?class_id=&section_id=&date=` | `DailyAttendanceSummary` & student list | 200, 401 |
| `recordBulkV2` | `POST` | `/api/v1/attendance/students/bulk` | `{ date, records: [{ student_id, status, remarks }] }` | `{ success: boolean, updated_count: number }` | 200, 422 |
| `finalizeDaily` | `POST` | `/api/v1/attendance/finalize` | `{ class_id, section_id, date }` | `{ finalized: true, finalized_by: string }` | 200, 400 |

### 3.7 Examinations & Evaluation (`examinations.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getExaminations`| `GET` | `/api/v1/examinations` | None | `ExaminationItem[]` (terms, academic year, status) | 200, 401 |
| `getExamination` | `GET` | `/api/v1/examinations/{id}` | Path: `id` | `ExaminationDetail` (schedules, subjects, grading) | 200, 404 |
| `createExamination`| `POST`| `/api/v1/examinations` | Examination payload | `ExaminationItem` | 201, 422 |
| `publishResults` | `PUT` | `/api/v1/examinations/{id}/publish` | Path: `id` | `{ published: true, published_at: string }` | 200, 400 |

### 3.8 Teacher & Instruction Cockpit (`teacher.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getDashboard` | `GET` | `/api/v1/portal/teacher/dashboard` | None | `TeacherDashboardData` (today's schedule, pending tasks) | 200, 401 |
| `getClasses` | `GET` | `/api/v1/portal/teacher/classes` | None | `AssignedClass[]` (classes & sections assigned to user) | 200, 401 |
| `getClassStudents`| `GET` | `/api/v1/portal/teacher/classes/{classId}/sections/{sectionId}/students` | Paths: `classId`, `sectionId` | `StudentItem[]` | 200, 404 |
| `getExamTasks` | `GET` | `/api/v1/portal/teacher/examination-tasks` | None | `ExamTask[]` (pending grading subjects) | 200, 401 |
| `submitMarks` | `POST` | `/api/v1/examinations/subjects/{examSubjectId}/marks` | Path: `examSubjectId`, Body: `{ marks: [...] }` | `{ saved: boolean, count: number }` | 200, 422 |
| `getHomework` | `GET` | `/api/v1/homework` | `?class_id=&section_id=` | `HomeworkItem[]` | 200, 401 |
| `createHomework`| `POST` | `/api/v1/homework` | `{ class_id, section_id, title, description, due_date }` | `HomeworkItem` | 201, 422 |
| `recordAttendance`| `POST` | `/api/v1/attendance/students/bulk` | `{ date, records: [...] }` | `{ success: boolean }` | 200, 422 |

### 3.9 Student "My Learning" Portal (`student.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getOverview` | `GET` | `/api/v1/portal/student/overview` | None | `StudentOverview` (KPIs, next classes, notices) | 200, 401 |
| `getTimetable` | `GET` | `/api/v1/portal/student/timetable` | None | `StudentTimetable` (weekly timetable grid) | 200, 401 |
| `getAttendance`| `GET` | `/api/v1/portal/student/attendance` | None | `AttendanceStats` (rate, present/absent days, calendar) | 200, 401 |
| `getResults` | `GET` | `/api/v1/portal/student/results` | None | `StudentExamResults` (terms, grades, report card links) | 200, 401 |
| `getFees` | `GET` | `/api/v1/portal/student/fees` | None | `StudentFeeSummary` (invoices, balances, receipts) | 200, 401 |
| `getProfile` | `GET` | `/api/v1/portal/student/profile` | None | `StudentProfile` (demographics, house, emergency info) | 200, 401 |
| `submitHomework`| `POST`| `/api/v1/homework/submit` | `{ homework_id, submission_text, file_url }` | `{ submitted: true, submitted_at: string }` | 200, 422 |

### 3.10 Parent "Family Connect" Portal (`parent.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getChildren` | `GET` | `/api/v1/portal/parent/children` | None | `ChildSummary[]` (all wards linked to parent account) | 200, 401 |
| `getChildDashboard`| `GET`| `/api/v1/portal/parent/children/{studentId}/dashboard` | Path: `studentId` | `ChildDashboardData` (KPIs, active notices, today's schedule) | 200, 404 |
| `getChildAttendance`| `GET`| `/api/v1/portal/parent/children/{studentId}/attendance` | Path: `studentId` | `ChildAttendanceData` (rate, calendar history) | 200, 404 |
| `getChildTimetable`| `GET` | `/api/v1/portal/parent/children/{studentId}/timetable` | Path: `studentId` | `ChildTimetableData` | 200, 404 |
| `getChildResults` | `GET`| `/api/v1/portal/parent/children/{studentId}/results` | Path: `studentId` | `ChildResultsData` (term cards, grade breakdown) | 200, 404 |
| `getChildFees` | `GET` | `/api/v1/portal/parent/children/{studentId}/fees` | Path: `studentId` | `ChildFeeData` (total billed, paid, pending balance) | 200, 404 |
| `getProfile` | `GET` | `/api/v1/portal/parent/profile` | None | `ParentProfile` (guardian records, linked wards) | 200, 401 |

### 3.11 Institutional Finance & Operations (`finance.api.ts` & `operations.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getDashboard` | `GET` | `/api/v1/finance/dashboard` | None | `FinanceDashboardData` (collections, dues, vouchers) | 200, 401 |
| `recordExpense`| `POST` | `/api/v1/fees/expenses` | `{ category, amount, payment_mode, reference, date }` | `ExpenseVoucher` | 201, 422 |
| `getCollectionsReport`| `GET`| `/api/v1/finance/reports/collections` | `?start_date=&end_date=` | `CollectionsReport` | 200, 401 |
| `getOutstandingReport`| `GET`| `/api/v1/finance/reports/outstanding` | `?class_id=` | `OutstandingReport` | 200, 401 |
| `getTransportDash` | `GET` | `/api/v1/transport/dashboard` | None | `TransportDashboard` (buses, routes, riders) | 200, 401 |
| `getLibraryDash` | `GET` | `/api/v1/library/dashboard` | None | `LibraryDashboard` (books, borrowed, overdue) | 200, 401 |
| `getHostelDash` | `GET` | `/api/v1/hostel/dashboard` | None | `HostelDashboard` (rooms, beds occupied, meal log) | 200, 401 |
| `getInventoryDash`| `GET` | `/api/v1/inventory/dashboard` | None | `InventoryDashboard` (stock items, purchase orders) | 200, 401 |
| `getSuppliers` | `GET` | `/api/v1/inventory/suppliers` | None | `SupplierItem[]` | 200, 401 |
| `createPO` | `POST` | `/api/v1/inventory/purchase-orders` | Purchase order payload | `PurchaseOrderItem` | 201, 422 |
| `receivePO` | `POST` | `/api/v1/inventory/purchase-orders/{id}/receive` | Path: `id` | `{ received: true, received_at: string }` | 200, 400 |

### 3.12 Governance, System Observability & Communications (`system.api.ts`, `communication.api.ts`)
| Operation | Method | URI Endpoint | Query / Body Payload | Response Model / Structure | Status Codes |
|---|---|---|---|---|---|
| `getUsers` | `GET` | `/api/v1/users` | `?search=&role=` | `UserRecord[]` | 200, 401 |
| `getRoles` | `GET` | `/api/v1/rbac/roles` | None | `RoleDefinition[]` with permissions | 200, 401 |
| `getAuditLogs` | `GET` | `/api/v1/audit/logs` | `?search=&action=&page=` | `AuditLogEntry[]` | 200, 401 |
| `getAnnouncements`| `GET`| `/api/v1/announcements` | None | `AnnouncementItem[]` | 200, 401 |
| `createAnnouncement`|`POST`| `/api/v1/announcements` | `{ title, message, target_role, expires_at }` | `AnnouncementItem` | 201, 422 |
| `deleteAnnouncement`|`DELETE`|`/api/v1/announcements/{id}` | Path: `id` | `{ success: boolean }` | 200, 404 |

---

## 4. Cross-Reference Verification

Every single endpoint documented above has been cross-referenced against `backend/app/api/v1/api.py` and its corresponding router files. Zero endpoints depend on mock data, placeholder JSON responses, or stub services.
