# MM Education Suite — Backend API Contract & Integration Reference

**Product:** MM Education Suite (MMES)  
**Backend Version:** FastAPI 0.115+ (SQLite & PostgreSQL Compatible)  
**Architecture:** RESTful JSON API with Bearer JWT Auth  
**Total Endpoints Documented:** 380+ Unique Routes (491 Operations)  
**Date:** November 2026

---

## Overview

This document defines the strict, non-negotiable backend API contract that powers the MM Education Suite. All requests must adhere to these parameter signatures, headers, payloads, and response structures. The frontend rebuild will interface with these exact endpoints without requiring backend modifications.

### Global Request Standards

- **Base URL:** `/api/v1`

- **Authorization Header:** `Authorization: Bearer <access_token>`

- **Content-Type:** `application/json` (except multipart uploads for `/storage/upload` and `/admissions/{id}/documents`)

- **Standard Error Responses:**

  - `400 Bad Request`: Validation failure or business rule violation.

  - `401 Unauthorized`: Missing, malformed, or expired JWT bearer token.

  - `403 Forbidden`: Authenticated user lacks required role or specific permission slug.

  - `404 Not Found`: Resource ID does not exist or belongs to another tenant partition.

  - `422 Unprocessable Entity`: Request body violates Pydantic schema validation.


## 1. Authentication & Security

**Primary Frontend Screen:** `/login, Topbar, Profile Menu`  
**Module Scope:** User identity verification, JWT access/refresh token lifecycle, password management, and session revocation.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Login | `—` | `LoginRequest` | `Token` | Public |
| `GET` | `/api/v1/auth/me` | Get Current User Profile | `—` | `—` | `UserOut` | Bearer Token |
| `POST` | `/api/v1/auth/change-password` | Change Password | `—` | `ChangePasswordRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/auth/forgot-password` | Forgot Password | `—` | `ForgotPasswordRequest` | `JSON / Status` | Public |
| `POST` | `/api/v1/auth/reset-password` | Reset Password | `—` | `ResetPasswordRequest` | `JSON / Status` | Public |
| `POST` | `/api/v1/auth/logout` | Logout | `—` | `—` | `JSON / Status` | Bearer Token |


## 2. Administration & Institutional Settings

**Primary Frontend Screen:** `/settings, /academics, /roles, /users, /audit, /dashboard`  
**Module Scope:** Multi-tenant school profile configuration, academic year lifecycles, RBAC permission matrices, administrative audit trails, and backup management.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/schools/current` | Get Current School | `—` | `—` | `SchoolOut` | Bearer Token |
| `PUT` | `/api/v1/schools/current` | Update Current School | `—` | `SchoolUpdate` | `SchoolOut` | Bearer Token |
| `GET` | `/api/v1/schools/settings` | Get School Settings | `—` | `—` | `SchoolSettingOut` | Bearer Token |
| `PUT` | `/api/v1/schools/settings` | Update School Settings | `—` | `SchoolSettingUpdate` | `SchoolSettingOut` | Bearer Token |
| `GET` | `/api/v1/schools/academic-years` | List Academic Years | `—` | `—` | `List[AcademicYearOut]` | Bearer Token |
| `POST` | `/api/v1/schools/academic-years` | Create Academic Year | `—` | `AcademicYearCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/schools/academic-years/{year_id}/activate` | Activate Academic Year | `year_id*` | `—` | `AcademicYearOut` | Bearer Token |
| `GET` | `/api/v1/rbac/roles` | List Roles | `—` | `—` | `List[RoleOut]` | Bearer Token |
| `GET` | `/api/v1/rbac/permissions` | List Permissions | `—` | `—` | `List[PermissionOut]` | Bearer Token |
| `POST` | `/api/v1/rbac/roles/{role_id}/permissions` | Assign Role Permissions | `role_id*` | `AssignRolePermissionsRequest` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/users` | List Users | `skip, limit, role_slug, search` | `—` | `List[UserOut]` | Bearer Token |
| `POST` | `/api/v1/users` | Create User | `—` | `UserCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/dashboard/stats` | Get Dashboard Stats | `—` | `—` | `DashboardStatsOut` | Bearer Token |
| `GET` | `/api/v1/audit/logs` | List Audit Logs | `skip, limit, action, entity_type` | `—` | `List[AuditLogOut]` | Bearer Token |
| `GET` | `/api/v1/academic-years` | List Academic Years | `status` | `—` | `List[AcademicYearOut]` | Bearer Token |
| `POST` | `/api/v1/academic-years` | Create Academic Year | `—` | `AcademicYearCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/academic-years/{id}` | Get Academic Year | `id*` | `—` | `AcademicYearOut` | Bearer Token |
| `PUT` | `/api/v1/academic-years/{id}` | Update Academic Year | `id*` | `AcademicYearUpdate` | `AcademicYearOut` | Bearer Token |
| `DELETE` | `/api/v1/academic-years/{id}` | Delete Academic Year | `id*` | `—` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/academic-years/{id}/status` | Update Academic Year Status | `id*` | `AcademicYearStatusUpdate` | `AcademicYearOut` | Bearer Token |
| `PATCH` | `/api/v1/academic-years/{id}/current` | Set Academic Year Current | `id*` | `AcademicYearCurrentUpdate` | `AcademicYearOut` | Bearer Token |
| `GET` | `/api/v1/backups` | List Database Backups | `—` | `—` | `List[any]` | Bearer Token |
| `POST` | `/api/v1/backups` | Create Database Backup | `—` | `—` | `object` | Bearer Token |
| `POST` | `/api/v1/backups/{filename}/verify` | Verify Backup | `filename*` | `—` | `object` | Bearer Token |
| `POST` | `/api/v1/backups/{filename}/simulate-restore` | Simulate Restore | `filename*` | `—` | `object` | Bearer Token |


## 3. Students & Guardians Registry

**Primary Frontend Screen:** `/students, /student`  
**Module Scope:** Complete student biographical records, multi-guardian relations, academic year transfers, and enrollment histories.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/enrollments` | List Enrollments | `skip, limit, student_id, academic_year_id, class_id, section_id, status` | `—` | `List[EnrollmentOut]` | Bearer Token |
| `POST` | `/api/v1/enrollments` | Create Enrollment | `—` | `EnrollmentCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/enrollments/{id}` | Get Enrollment | `id*` | `—` | `EnrollmentOut` | Bearer Token |
| `PUT` | `/api/v1/enrollments/{id}` | Update Enrollment | `id*` | `EnrollmentUpdate` | `EnrollmentOut` | Bearer Token |
| `POST` | `/api/v1/enrollments/{id}/transfer` | Transfer Student Section | `id*` | `EnrollmentTransfer` | `EnrollmentOut` | Bearer Token |
| `PATCH` | `/api/v1/enrollments/{id}/status` | Update Enrollment Status | `id*` | `EnrollmentStatusUpdate` | `EnrollmentOut` | Bearer Token |
| `GET` | `/api/v1/guardians` | List Guardians | `skip, limit, search` | `—` | `List[GuardianOut]` | Bearer Token |
| `POST` | `/api/v1/guardians` | Create Guardian | `—` | `GuardianCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/guardians/{id}` | Get Guardian | `id*` | `—` | `GuardianOut` | Bearer Token |
| `PUT` | `/api/v1/guardians/{id}` | Update Guardian | `id*` | `GuardianUpdate` | `GuardianOut` | Bearer Token |
| `GET` | `/api/v1/guardians/{id}/children` | Get Guardian Children | `id*` | `—` | `List[StudentOut]` | Bearer Token |
| `GET` | `/api/v1/students` | List Students | `skip, limit, class_id, section_id, academic_year_id, status, search` | `—` | `List[StudentOut]` | Bearer Token |
| `POST` | `/api/v1/students` | Register Student | `—` | `StudentCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/students/{student_id}` | Get Student Details | `student_id*` | `—` | `StudentOut` | Bearer Token |
| `PUT` | `/api/v1/students/{student_id}` | Update Student | `student_id*` | `StudentUpdate` | `StudentOut` | Bearer Token |
| `PATCH` | `/api/v1/students/{student_id}/status` | Update Student Status | `student_id*` | `StudentStatusUpdate` | `StudentOut` | Bearer Token |
| `GET` | `/api/v1/students/{student_id}/enrollments` | Get Student Enrollments | `student_id*` | `—` | `List[EnrollmentOut]` | Bearer Token |
| `GET` | `/api/v1/students/{student_id}/guardians` | Get Student Guardians | `student_id*` | `—` | `List[GuardianOut]` | Bearer Token |
| `POST` | `/api/v1/students/{student_id}/guardians` | Link Student Guardian | `student_id*` | `StudentGuardianLinkCreate` | `List[GuardianOut]` | Bearer Token |
| `DELETE` | `/api/v1/students/{student_id}/guardians/{guardian_id}` | Unlink Student Guardian | `student_id*, guardian_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/students/{student_id}/fee-statement` | Get Student Fee Statement | `student_id*` | `—` | `StudentFeeStatementOut` | Bearer Token |
| `POST` | `/api/v1/students/{student_id}/fee-adjustments` | Create Student Fee Adjustment | `student_id*` | `StudentFeeAdjustmentCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/students/{student_id}/results` | Get Student Examination Results | `student_id*` | `—` | `JSON / Status` | Bearer Token |


## 4. Admissions Governance & Applicant Pipeline

**Primary Frontend Screen:** `/admissions`  
**Module Scope:** Multi-stage admission pipeline from inquiry to document verification, assessment, approval, and official student enrollment.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/admissions` | List Admissions | `skip, limit, stage, class_id, academic_year_id, search` | `—` | `List[AdmissionApplicationOut]` | Bearer Token |
| `POST` | `/api/v1/admissions` | Submit Application | `—` | `AdmissionApplicationCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/admissions/{id}` | Get Admission | `id*` | `—` | `AdmissionApplicationOut` | Bearer Token |
| `PUT` | `/api/v1/admissions/{id}` | Update Application | `id*` | `AdmissionApplicationUpdate` | `AdmissionApplicationOut` | Bearer Token |
| `PUT` | `/api/v1/admissions/{app_id}/stage` | Update Stage | `app_id*` | `AdmissionStageUpdate` | `AdmissionApplicationOut` | Bearer Token |
| `PATCH` | `/api/v1/admissions/{id}/status` | Update Admission Status | `id*` | `AdmissionStatusUpdate` | `AdmissionApplicationOut` | Bearer Token |
| `POST` | `/api/v1/admissions/{id}/approve` | Approve Application | `id*` | `—` | `AdmissionApplicationOut` | Bearer Token |
| `POST` | `/api/v1/admissions/{id}/reject` | Reject Application | `id*` | `—` | `AdmissionApplicationOut` | Bearer Token |
| `POST` | `/api/v1/admissions/{app_id}/enroll` | Convert To Enrollment | `app_id*` | `EnrollApplicantRequest` | `AdmissionApplicationOut` | Bearer Token |
| `GET` | `/api/v1/admissions/{id}/documents` | List Admission Documents | `id*` | `—` | `List[AdmissionDocumentOut]` | Bearer Token |
| `POST` | `/api/v1/admissions/{id}/documents` | Upload Admission Document | `id*` | `AdmissionDocumentCreate` | `JSON / Status` | Bearer Token |


## 5. Classes, Sections & Subject Curriculum

**Primary Frontend Screen:** `/academics, /subjects`  
**Module Scope:** Academic structure definition, grade levels, section capacity management, subject catalogs, and teacher-subject allocations.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/classes` | List Classes | `status, stage` | `—` | `List[ClassOut]` | Bearer Token |
| `POST` | `/api/v1/classes` | Create Class | `—` | `ClassCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/classes/{id}` | Get Class | `id*` | `—` | `ClassOut` | Bearer Token |
| `PUT` | `/api/v1/classes/{id}` | Update Class | `id*` | `ClassUpdate` | `ClassOut` | Bearer Token |
| `DELETE` | `/api/v1/classes/{id}` | Delete Class | `id*` | `—` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/classes/{id}/status` | Update Class Status | `id*` | `ClassStatusUpdate` | `ClassOut` | Bearer Token |
| `GET` | `/api/v1/sections` | List Sections | `class_id, status` | `—` | `List[SectionOut]` | Bearer Token |
| `POST` | `/api/v1/sections` | Create Section | `—` | `SectionCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/sections/{id}` | Get Section | `id*` | `—` | `SectionOut` | Bearer Token |
| `PUT` | `/api/v1/sections/{id}` | Update Section | `id*` | `SectionUpdate` | `SectionOut` | Bearer Token |
| `DELETE` | `/api/v1/sections/{id}` | Delete Section | `id*` | `—` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/sections/{id}/status` | Update Section Status | `id*` | `SectionStatusUpdate` | `SectionOut` | Bearer Token |
| `PATCH` | `/api/v1/sections/{id}/class-teacher` | Assign Class Teacher | `id*` | `SectionClassTeacherUpdate` | `SectionOut` | Bearer Token |
| `GET` | `/api/v1/academics/classes` | List Classes | `—` | `—` | `List[ClassOut]` | Bearer Token |
| `POST` | `/api/v1/academics/classes` | Create Class | `—` | `ClassCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/academics/sections` | Create Section | `—` | `SectionCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/academics/sections/{section_id}` | Update Section | `section_id*` | `SectionUpdate` | `SectionOut` | Bearer Token |
| `GET` | `/api/v1/subjects` | List Subjects | `skip, limit, department, category, subject_type, status, search` | `—` | `List[SubjectOut]` | Bearer Token |
| `POST` | `/api/v1/subjects` | Create Subject | `—` | `SubjectCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/subjects/{subject_id}` | Get Subject Details | `subject_id*` | `—` | `SubjectOut` | Bearer Token |
| `PUT` | `/api/v1/subjects/{subject_id}` | Update Subject | `subject_id*` | `SubjectUpdate` | `SubjectOut` | Bearer Token |
| `DELETE` | `/api/v1/subjects/{subject_id}` | Delete Subject | `subject_id*` | `—` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/subjects/{subject_id}/status` | Toggle Subject Status | `subject_id*` | `SubjectStatusUpdate` | `SubjectOut` | Bearer Token |
| `GET` | `/api/v1/subjects/assignments` | List Class Subject Assignments | `class_id, academic_year_id` | `—` | `List[ClassSubjectOut]` | Bearer Token |
| `POST` | `/api/v1/subjects/assignments` | Assign Subject To Class | `—` | `ClassSubjectAssignRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/subjects/assign` | Assign Subject To Class | `—` | `ClassSubjectAssignRequest` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/subject-allocations` | List Subject Allocations | `academic_year_id, teacher_id, subject_id, class_id, section_id, status` | `—` | `List[SubjectAllocationOut]` | Bearer Token |
| `POST` | `/api/v1/subject-allocations` | Create Subject Allocation | `—` | `SubjectAllocationCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/subject-allocations/{allocation_id}` | Update Subject Allocation | `allocation_id*` | `SubjectAllocationUpdate` | `SubjectAllocationOut` | Bearer Token |
| `DELETE` | `/api/v1/subject-allocations/{allocation_id}` | Delete Subject Allocation | `allocation_id*` | `—` | `JSON / Status` | Bearer Token |


## 6. Attendance Management & Behavioral Alerts

**Primary Frontend Screen:** `/attendance`  
**Module Scope:** Daily and period-level student and staff attendance recording, batch finalization, retroactive corrections, and automated risk alerts.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/attendance` | List Attendance Records | `date, start_date, end_date, academic_year_id, class_id, section_id, student_id, status` | `—` | `List[StudentAttendanceItemOut]` | Bearer Token |
| `GET` | `/api/v1/attendance/students` | Get Daily Attendance Sheet | `class_id*, section_id*, target_date, academic_year_id` | `—` | `StudentAttendanceSheetOut` | Bearer Token |
| `GET` | `/api/v1/attendance/daily` | Get Daily Attendance Sheet | `class_id*, section_id*, target_date, academic_year_id` | `—` | `StudentAttendanceSheetOut` | Bearer Token |
| `POST` | `/api/v1/attendance/students/bulk` | Save Bulk Student Attendance | `—` | `BulkStudentAttendanceRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/attendance/bulk` | Save Bulk Student Attendance | `—` | `BulkStudentAttendanceRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/attendance/finalize` | Finalize Attendance | `—` | `AttendanceFinalizeRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/attendance/reopen` | Reopen Attendance | `—` | `AttendanceReopenRequest` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/attendance/students/{student_id}/history` | Get Student Attendance History | `student_id*, academic_year_id` | `—` | `StudentAttendanceHistoryOut` | Bearer Token |
| `GET` | `/api/v1/attendance/analytics` | Get Attendance Analytics | `academic_year_id, class_id, section_id, target_date` | `—` | `AttendanceAnalyticsOut` | Bearer Token |
| `GET` | `/api/v1/attendance/reports` | Get Attendance Reports | `start_date*, end_date*, academic_year_id, class_id, section_id` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/attendance/low-attendance-alerts` | Get Low Attendance Alerts | `—` | `—` | `List[LowAttendanceAlert]` | Bearer Token |
| `GET` | `/api/v1/attendance/{attendance_id}` | Get Attendance Detail | `attendance_id*` | `—` | `StudentAttendanceItemOut` | Bearer Token |
| `PATCH` | `/api/v1/attendance/{attendance_id}` | Patch Attendance Record | `attendance_id*` | `Multipart / Form` | `StudentAttendanceItemOut` | Bearer Token |
| `POST` | `/api/v1/attendance/{attendance_id}/corrections` | Record Attendance Correction | `attendance_id*` | `AttendanceCorrectionCreate` | `StudentAttendanceItemOut` | Bearer Token |
| `GET` | `/api/v1/attendance-alerts` | List Attendance Alerts | `status, class_id` | `—` | `List[AttendanceAlertOut]` | Bearer Token |
| `POST` | `/api/v1/attendance-alerts/{alert_id}/acknowledge` | Acknowledge Attendance Alert | `alert_id*` | `AttendanceAlertAcknowledgeRequest` | `AttendanceAlertOut` | Bearer Token |
| `POST` | `/api/v1/attendance-alerts/{alert_id}/resolve` | Resolve Attendance Alert | `alert_id*` | `AttendanceAlertResolveRequest` | `AttendanceAlertOut` | Bearer Token |


## 7. Timetable & Schedule Coordination

**Primary Frontend Screen:** `/timetable`  
**Module Scope:** Master weekly timetable grid, period slot allocation, room scheduling, and real-time faculty double-booking conflict detection.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/timetable/periods` | List Periods | `—` | `—` | `List[TimetablePeriodOut]` | Bearer Token |
| `POST` | `/api/v1/timetable/periods` | Create Period | `—` | `TimetablePeriodCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/timetable/grid` | Get Timetable Grid | `section_id, teacher_id, class_id` | `—` | `WeeklyTimetableGrid` | Bearer Token |
| `POST` | `/api/v1/timetable/validate` | Validate Timetable Slot | `—` | `TimetableValidateRequest` | `TimetableValidateResponse` | Bearer Token |
| `POST` | `/api/v1/timetable/publish` | Publish Timetable | `—` | `TimetablePublishRequest` | `TimetablePublishResponse` | Bearer Token |
| `POST` | `/api/v1/timetable/unpublish` | Unpublish Timetable | `—` | `TimetablePublishRequest` | `TimetablePublishResponse` | Bearer Token |
| `GET` | `/api/v1/timetable/workload/{teacher_id}` | Get Teacher Workload | `teacher_id*` | `—` | `TeacherWorkloadOut` | Bearer Token |
| `GET` | `/api/v1/timetable/classes/{class_id}` | Get Class Timetable | `class_id*` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `GET` | `/api/v1/timetable/sections/{section_id}` | Get Section Timetable | `section_id*` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `GET` | `/api/v1/timetable/teachers/{teacher_id}` | Get Teacher Timetable | `teacher_id*` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `GET` | `/api/v1/timetable/entries` | List Timetable Entries | `academic_year_id, class_id, section_id, teacher_id, day_of_week` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `POST` | `/api/v1/timetable/entries` | Create Or Update Timetable Entry | `—` | `TimetableEntryCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/timetable` | List Timetable Entries | `academic_year_id, class_id, section_id, teacher_id, day_of_week` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `POST` | `/api/v1/timetable` | Create Or Update Timetable Entry | `—` | `TimetableEntryCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/timetable/{entry_id}` | Get Timetable Entry | `entry_id*` | `—` | `TimetableEntryOut` | Bearer Token |
| `PUT` | `/api/v1/timetable/{entry_id}` | Update Timetable Entry | `entry_id*` | `TimetableEntryUpdate` | `TimetableEntryOut` | Bearer Token |
| `DELETE` | `/api/v1/timetable/{entry_id}` | Delete Timetable Entry | `entry_id*` | `—` | `JSON / Status` | Bearer Token |
| `DELETE` | `/api/v1/timetable/entries/{entry_id}` | Delete Timetable Entry | `entry_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/timetables/periods` | List Periods | `—` | `—` | `List[TimetablePeriodOut]` | Bearer Token |
| `POST` | `/api/v1/timetables/periods` | Create Period | `—` | `TimetablePeriodCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/timetables/grid` | Get Timetable Grid | `section_id, teacher_id, class_id` | `—` | `WeeklyTimetableGrid` | Bearer Token |
| `POST` | `/api/v1/timetables/validate` | Validate Timetable Slot | `—` | `TimetableValidateRequest` | `TimetableValidateResponse` | Bearer Token |
| `POST` | `/api/v1/timetables/publish` | Publish Timetable | `—` | `TimetablePublishRequest` | `TimetablePublishResponse` | Bearer Token |
| `POST` | `/api/v1/timetables/unpublish` | Unpublish Timetable | `—` | `TimetablePublishRequest` | `TimetablePublishResponse` | Bearer Token |
| `GET` | `/api/v1/timetables/workload/{teacher_id}` | Get Teacher Workload | `teacher_id*` | `—` | `TeacherWorkloadOut` | Bearer Token |
| `GET` | `/api/v1/timetables/classes/{class_id}` | Get Class Timetable | `class_id*` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `GET` | `/api/v1/timetables/sections/{section_id}` | Get Section Timetable | `section_id*` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `GET` | `/api/v1/timetables/teachers/{teacher_id}` | Get Teacher Timetable | `teacher_id*` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `GET` | `/api/v1/timetables/entries` | List Timetable Entries | `academic_year_id, class_id, section_id, teacher_id, day_of_week` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `POST` | `/api/v1/timetables/entries` | Create Or Update Timetable Entry | `—` | `TimetableEntryCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/timetables` | List Timetable Entries | `academic_year_id, class_id, section_id, teacher_id, day_of_week` | `—` | `List[TimetableEntryOut]` | Bearer Token |
| `POST` | `/api/v1/timetables` | Create Or Update Timetable Entry | `—` | `TimetableEntryCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/timetables/{entry_id}` | Get Timetable Entry | `entry_id*` | `—` | `TimetableEntryOut` | Bearer Token |
| `PUT` | `/api/v1/timetables/{entry_id}` | Update Timetable Entry | `entry_id*` | `TimetableEntryUpdate` | `TimetableEntryOut` | Bearer Token |
| `DELETE` | `/api/v1/timetables/{entry_id}` | Delete Timetable Entry | `entry_id*` | `—` | `JSON / Status` | Bearer Token |
| `DELETE` | `/api/v1/timetables/entries/{entry_id}` | Delete Timetable Entry | `entry_id*` | `—` | `JSON / Status` | Bearer Token |


## 8. Examinations, Datesheets & Eligibility

**Primary Frontend Screen:** `/examinations (Exams & Datesheets tabs)`  
**Module Scope:** Exam term creation (Unit Tests, Mid-Term, Half-Yearly, Annual), subject scheduling, hall conflict checking, and attendance eligibility criteria.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/examinations` | List Examinations | `academic_year_id, status, exam_type, search` | `—` | `List[ExaminationOut]` | Bearer Token |
| `POST` | `/api/v1/examinations` | Create Examination | `—` | `ExaminationCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/examinations/{exam_id}` | Get Examination | `exam_id*` | `—` | `ExaminationOut` | Bearer Token |
| `PUT` | `/api/v1/examinations/{exam_id}` | Update Examination | `exam_id*` | `ExaminationUpdate` | `ExaminationOut` | Bearer Token |
| `PATCH` | `/api/v1/examinations/{exam_id}/status` | Update Examination Status | `exam_id*` | `ExaminationStatusUpdate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/examinations/{exam_id}/publish` | Publish Examination | `exam_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/examinations/{exam_id}/date-sheet` | Get Exam Subjects | `exam_id*, class_id, section_id` | `—` | `List[ExamSubjectOut]` | Bearer Token |
| `GET` | `/api/v1/examinations/{exam_id}/subjects` | Get Exam Subjects | `exam_id*, class_id, section_id` | `—` | `List[ExamSubjectOut]` | Bearer Token |
| `POST` | `/api/v1/examinations/{exam_id}/subjects` | Schedule Exam Subject | `exam_id*` | `ExamSubjectCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/examinations/{exam_id}/schedule-subject` | Schedule Exam Subject | `exam_id*` | `ExamSubjectCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/examinations/{exam_id}/eligible-students` | Get Eligible Students | `exam_id*, class_id, section_id` | `—` | `List[StudentEligibilityOut]` | Bearer Token |
| `POST` | `/api/v1/examinations/{exam_id}/register-students` | Register Students | `exam_id*` | `StudentEligibilityUpdateRequest` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/examinations/subjects/{exam_subject_id}/marks-sheet` | Get Exam Subject Marks Sheet | `exam_subject_id*, section_id` | `—` | `ExamSubjectMarksSheetOut` | Bearer Token |
| `POST` | `/api/v1/examinations/subjects/{exam_subject_id}/marks` | Save Exam Subject Marks | `exam_subject_id*` | `BulkMarksEntryRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/examinations/{exam_id}/generate-report-cards` | Calculate Exam Results | `exam_id*` | `GenerateReportCardsRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/examinations/{exam_id}/calculate-results` | Calculate Exam Results | `exam_id*` | `GenerateReportCardsRequest` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/examinations/{exam_id}/results` | List Exam Report Cards | `exam_id*, section_id, class_id` | `—` | `List[ReportCardOut]` | Bearer Token |
| `GET` | `/api/v1/examinations/{exam_id}/report-cards` | List Exam Report Cards | `exam_id*, section_id, class_id` | `—` | `List[ReportCardOut]` | Bearer Token |
| `GET` | `/api/v1/examinations/report-cards/{report_card_id}` | Get Report Card Details | `report_card_id*` | `—` | `ReportCardOut` | Bearer Token |
| `GET` | `/api/v1/examinations/report-cards/{report_card_id}/pdf` | Get Report Card Pdf | `report_card_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/examinations/{exam_id}/analytics` | Get Examination Analytics | `exam_id*, class_id` | `—` | `ExaminationAnalyticsOut` | Bearer Token |
| `GET` | `/api/v1/examination-schedules` | List Schedules | `examination_id, class_id, section_id, date` | `—` | `List[ExamSubjectOut]` | Bearer Token |
| `POST` | `/api/v1/examination-schedules` | Create Schedule | `—` | `ExamSubjectCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/examination-schedules/{schedule_id}` | Update Schedule | `schedule_id*` | `ExamSubjectUpdate` | `ExamSubjectOut` | Bearer Token |
| `DELETE` | `/api/v1/examination-schedules/{schedule_id}` | Delete Schedule | `schedule_id*` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/examination-schedules/validate` | Validate Schedule Conflicts | `—` | `ScheduleConflictCheckRequest` | `ScheduleConflictCheckResult` | Bearer Token |


## 9. Marks Entry, Grading Scales & Report Cards

**Primary Frontend Screen:** `/examinations (Marks, Grading & Report Cards tabs)`  
**Module Scope:** Subject-wise marks entry, lock/publish workflows, grade boundary rules, automated CCE report card generation, and rank analytics.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/marks` | List Marks | `exam_subject_id, examination_id, student_id, status` | `—` | `List[StudentMarkItem]` | Bearer Token |
| `POST` | `/api/v1/marks/bulk` | Bulk Save Marks | `exam_subject_id*` | `BulkMarksEntryRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/marks/submit` | Submit Marks For Review | `—` | `MarksSubmitRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/marks/{exam_subject_id}/return` | Return Marks Submission | `exam_subject_id*` | `MarksReturnRequest` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/marks/{exam_subject_id}/approve` | Approve Marks Submission | `exam_subject_id*` | `MarksApproveRequest` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/results/{report_card_id}` | Get Report Card Details | `report_card_id*` | `—` | `ReportCardOut` | Bearer Token |
| `POST` | `/api/v1/results/{report_card_id}/request-correction` | Request Result Correction | `report_card_id*` | `ResultCorrectionRequestCreate` | `ResultCorrectionRequestOut` | Bearer Token |
| `POST` | `/api/v1/results/corrections/{correction_id}/approve` | Review Result Correction | `correction_id*` | `ResultCorrectionReviewRequest` | `ResultCorrectionRequestOut` | Bearer Token |
| `GET` | `/api/v1/report-cards/{report_card_id}` | Get Report Card Details | `report_card_id*` | `—` | `ReportCardOut` | Bearer Token |
| `GET` | `/api/v1/report-cards` | Query All Report Cards | `examination_id, class_id, section_id, student_id` | `—` | `List[ReportCardOut]` | Bearer Token |
| `GET` | `/api/v1/report-cards/{report_card_id}/pdf` | Get Report Card Pdf | `report_card_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/grading-scales` | List Grading Scales | `—` | `—` | `List[GradingScaleOut]` | Bearer Token |
| `POST` | `/api/v1/grading-scales` | Create Grading Scale | `—` | `GradingScaleCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/grading-scales/{scale_id}` | Get Grading Scale | `scale_id*` | `—` | `GradingScaleOut` | Bearer Token |
| `GET` | `/api/v1/academic-performance/{exam_id}` | Get Examination Analytics | `exam_id*, class_id` | `—` | `ExaminationAnalyticsOut` | Bearer Token |
| `GET` | `/api/v1/academic-performance/reports` | Get Academic Performance Report | `academic_year_id` | `—` | `List[ClassPerformanceItem]` | Bearer Token |


## 10. Fees, Invoicing & Financial Operations

**Primary Frontend Screen:** `/fees, /accounting`  
**Module Scope:** Fee structure master, bulk/individual invoicing, online & cash payment settlement, digital receipts, scholarships, waivers, and refund accounting.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/fee-categories` | List Fee Categories | `search, status_filter` | `—` | `List[FeeCategoryOut]` | Bearer Token |
| `POST` | `/api/v1/fee-categories` | Create Fee Category | `—` | `FeeCategoryCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/fee-categories/{category_id}` | Update Fee Category | `category_id*` | `FeeCategoryUpdate` | `FeeCategoryOut` | Bearer Token |
| `GET` | `/api/v1/fee-structures` | List Fee Structures | `class_id` | `—` | `List[FeeStructureOut]` | Bearer Token |
| `POST` | `/api/v1/fee-structures` | Create Fee Structure | `—` | `FeeStructureCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/fee-structures/{structure_id}` | Get Fee Structure Detail | `structure_id*` | `—` | `FeeStructureOut` | Bearer Token |
| `PUT` | `/api/v1/fee-structures/{structure_id}` | Update Fee Structure | `structure_id*` | `FeeStructureUpdate` | `FeeStructureOut` | Bearer Token |
| `GET` | `/api/v1/fee-assignments` | List Fee Assignments | `student_id, class_id, fee_structure_id` | `—` | `List[StudentFeeAssignmentOut]` | Bearer Token |
| `POST` | `/api/v1/fee-assignments` | Assign Student Fee | `—` | `StudentFeeAssignmentCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/fee-assignments/bulk` | Bulk Assign Fees | `—` | `StudentFeeAssignmentBulkCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/invoices` | List Invoices | `student_id, class_id, section_id, status_filter, search` | `—` | `List[InvoiceOut]` | Bearer Token |
| `POST` | `/api/v1/invoices` | Create Invoice | `—` | `InvoiceCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/invoices/bulk` | Generate Bulk Invoices | `—` | `BulkInvoiceCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/invoices/{invoice_id}` | Get Invoice Detail | `invoice_id*` | `—` | `InvoiceOut` | Bearer Token |
| `POST` | `/api/v1/invoices/{invoice_id}/issue` | Issue Invoice | `invoice_id*` | `Multipart / Form` | `InvoiceOut` | Bearer Token |
| `POST` | `/api/v1/invoices/{invoice_id}/cancel` | Cancel Invoice | `invoice_id*` | `InvoiceCancelRequest` | `InvoiceOut` | Bearer Token |
| `POST` | `/api/v1/invoices/{invoice_id}/assess-late-fee` | Assess Late Fee | `invoice_id*` | `LateFeeAssessRequest` | `InvoiceOut` | Bearer Token |
| `POST` | `/api/v1/invoices/{invoice_id}/waive-late-fee` | Waive Late Fee | `invoice_id*` | `LateFeeWaiveRequest` | `InvoiceOut` | Bearer Token |
| `GET` | `/api/v1/payments` | List Payments | `student_id, invoice_id` | `—` | `List[PaymentOut]` | Bearer Token |
| `POST` | `/api/v1/payments` | Record Payment Alias | `—` | `PaymentCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/payments/manual` | Record Manual Payment | `—` | `PaymentCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/payments/{payment_id}` | Get Payment Detail | `payment_id*` | `—` | `PaymentOut` | Bearer Token |
| `POST` | `/api/v1/payments/gateway/order` | Create Gateway Order | `—` | `GatewayOrderCreate` | `GatewayOrderOut` | Bearer Token |
| `POST` | `/api/v1/payments/gateway/verify` | Verify Gateway Payment | `—` | `GatewayVerifyRequest` | `GatewayVerifyResponse` | Bearer Token |
| `POST` | `/api/v1/payments/gateway/webhook` | Gateway Webhook | `—` | `—` | `JSON / Status` | Public |
| `GET` | `/api/v1/receipts` | List Receipts | `student_id` | `—` | `List[PaymentOut]` | Bearer Token |
| `GET` | `/api/v1/receipts/{payment_id}` | Get Receipt Detail | `payment_id*` | `—` | `ReceiptDetailOut` | Bearer Token |
| `GET` | `/api/v1/receipts/{payment_id}/pdf` | Get Receipt Pdf Html | `payment_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/scholarships` | List Scholarships | `student_id, status_filter` | `—` | `List[ScholarshipOut]` | Bearer Token |
| `POST` | `/api/v1/scholarships` | Create Scholarship | `—` | `ScholarshipCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/scholarships/{scholarship_id}` | Update Scholarship | `scholarship_id*` | `ScholarshipUpdate` | `ScholarshipOut` | Bearer Token |
| `POST` | `/api/v1/scholarships/{scholarship_id}/approve` | Approve Scholarship | `scholarship_id*` | `Multipart / Form` | `ScholarshipOut` | Bearer Token |
| `GET` | `/api/v1/refunds` | List Refund Requests | `—` | `—` | `List[RefundRequestOut]` | Bearer Token |
| `POST` | `/api/v1/refunds` | Create Refund Request | `—` | `RefundRequestCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/refunds/{refund_id}/approve` | Approve Refund | `refund_id*` | `Multipart / Form` | `RefundRequestOut` | Bearer Token |
| `POST` | `/api/v1/refunds/{refund_id}/process` | Process Refund | `refund_id*` | `Multipart / Form` | `RefundRequestOut` | Bearer Token |
| `GET` | `/api/v1/finance/dashboard` | Get Finance Dashboard | `academic_year_id` | `—` | `FinanceDashboardOut` | Bearer Token |
| `GET` | `/api/v1/finance/reports/collections` | Get Collections Report | `start_date, end_date` | `—` | `CollectionReportOut` | Bearer Token |
| `GET` | `/api/v1/finance/reports/outstanding` | Get Outstanding Report | `—` | `—` | `OutstandingReportOut` | Bearer Token |
| `GET` | `/api/v1/finance/reports/reconciliation` | Get Reconciliation Report | `—` | `—` | `ReconciliationReportOut` | Bearer Token |
| `GET` | `/api/v1/fees/structures` | Legacy List Fee Structures | `class_id` | `—` | `List[FeeStructureOut]` | Bearer Token |
| `POST` | `/api/v1/fees/structures` | Legacy Create Fee Structure | `—` | `FeeStructureCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/fees/invoices` | Legacy List Invoices | `student_id, class_id, section_id, status_filter, search` | `—` | `List[InvoiceOut]` | Bearer Token |
| `POST` | `/api/v1/fees/invoices` | Legacy Create Invoice | `—` | `InvoiceCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/fees/payments` | Legacy Record Payment | `—` | `PaymentCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/fees/receipts` | Legacy List Receipts | `student_id` | `—` | `List[PaymentOut]` | Bearer Token |
| `GET` | `/api/v1/fees/expenses` | Legacy List Expenses | `category` | `—` | `List[ExpenseOut]` | Bearer Token |
| `POST` | `/api/v1/fees/expenses` | Legacy Record Expense | `—` | `ExpenseCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/fees/financial-summary` | Legacy Financial Summary | `—` | `—` | `FinancialSummaryOut` | Bearer Token |


## 11. Role-Specific Academic Portals (Teacher, Student, Parent)

**Primary Frontend Screen:** `/teacher, /portal, /parent`  
**Module Scope:** Dedicated persona workspaces for educators (class mentors, attendance, marks submission), students (schedule, submissions, receipts), and guardians (multi-child ledger, teacher messaging).

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/portals/dashboard` | Get Portal Dashboard | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/profile` | Get Current User Portal Profile | `—` | `—` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/portals/profile` | Update Current User Portal Profile | `—` | `Multipart / Form` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/student/overview` | Get Student Portal Overview | `student_id` | `—` | `StudentPortalOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portals/student/profile` | Get Student Profile | `—` | `—` | `StudentProfileOut` | Bearer Token |
| `PUT` | `/api/v1/portals/student/profile` | Update Student Profile | `—` | `StudentProfileUpdate` | `StudentProfileOut` | Bearer Token |
| `GET` | `/api/v1/portals/student/attendance` | Get Student Attendance | `student_id` | `—` | `PortalAttendanceDetailOut` | Bearer Token |
| `GET` | `/api/v1/portals/student/timetable` | Get Student Timetable | `student_id` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/student/results` | Get Student Results | `student_id` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/student/fees` | Get Student Fees | `student_id` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children` | Get Parent Children | `—` | `—` | `List[ChildSummaryItem]` | Bearer Token |
| `GET` | `/api/v1/portals/parent/profile` | Get Parent Profile | `—` | `—` | `ParentProfileOut` | Bearer Token |
| `PUT` | `/api/v1/portals/parent/profile` | Update Parent Profile | `—` | `ParentProfileUpdate` | `ParentProfileOut` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/dashboard` | Get Child Overview | `student_id*` | `—` | `ChildOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/overview` | Get Child Overview | `student_id*` | `—` | `ChildOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/attendance` | Get Parent Child Attendance | `student_id*` | `—` | `PortalAttendanceDetailOut` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/attendance` | Get Parent Child Attendance | `student_id*` | `—` | `PortalAttendanceDetailOut` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/timetable` | Get Parent Child Timetable | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/timetable` | Get Parent Child Timetable | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/results` | Get Parent Child Results | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/results` | Get Parent Child Results | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/fees` | Get Parent Child Fees | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/fees` | Get Parent Child Fees | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/portals/parent/children/{student_id}/pay-fee` | Parent Pay Student Fee | `student_id*` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `POST` | `/api/v1/portals/parent/child/{student_id}/pay-fee` | Parent Pay Student Fee | `student_id*` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `POST` | `/api/v1/portals/student/pay` | Student Pay Fee | `—` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `POST` | `/api/v1/portals/student/pay-fee` | Student Pay Fee | `—` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `GET` | `/api/v1/portals/teacher/dashboard` | Get Teacher Portal Overview | `—` | `—` | `TeacherPortalOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portals/teacher/overview` | Get Teacher Portal Overview | `—` | `—` | `TeacherPortalOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portals/teacher/classes` | Get Teacher Classes | `—` | `—` | `List[TeacherAssignedClassItem]` | Bearer Token |
| `GET` | `/api/v1/portals/teacher/classes/{class_id}/sections/{section_id}/students` | Get Teacher Section Students | `class_id*, section_id*, search` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/teacher/timetable` | Get Teacher Timetable | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/teacher/attendance-tasks` | Get Teacher Attendance Tasks | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/teacher/examination-tasks` | Get Teacher Examination Tasks | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/student/transport` | Get Current Student Transport | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/student/hostel` | Get Current Student Hostel | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/student/library` | Get Current Student Library | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/transport` | Get Parent Child Transport | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/transport` | Get Parent Child Transport | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/hostel` | Get Parent Child Hostel | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/hostel` | Get Parent Child Hostel | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/children/{student_id}/library` | Get Parent Child Library | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portals/parent/child/{student_id}/library` | Get Parent Child Library | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/dashboard` | Get Portal Dashboard | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/profile` | Get Current User Portal Profile | `—` | `—` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/portal/profile` | Update Current User Portal Profile | `—` | `Multipart / Form` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/student/overview` | Get Student Portal Overview | `student_id` | `—` | `StudentPortalOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portal/student/profile` | Get Student Profile | `—` | `—` | `StudentProfileOut` | Bearer Token |
| `PUT` | `/api/v1/portal/student/profile` | Update Student Profile | `—` | `StudentProfileUpdate` | `StudentProfileOut` | Bearer Token |
| `GET` | `/api/v1/portal/student/attendance` | Get Student Attendance | `student_id` | `—` | `PortalAttendanceDetailOut` | Bearer Token |
| `GET` | `/api/v1/portal/student/timetable` | Get Student Timetable | `student_id` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/student/results` | Get Student Results | `student_id` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/student/fees` | Get Student Fees | `student_id` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children` | Get Parent Children | `—` | `—` | `List[ChildSummaryItem]` | Bearer Token |
| `GET` | `/api/v1/portal/parent/profile` | Get Parent Profile | `—` | `—` | `ParentProfileOut` | Bearer Token |
| `PUT` | `/api/v1/portal/parent/profile` | Update Parent Profile | `—` | `ParentProfileUpdate` | `ParentProfileOut` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/dashboard` | Get Child Overview | `student_id*` | `—` | `ChildOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/overview` | Get Child Overview | `student_id*` | `—` | `ChildOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/attendance` | Get Parent Child Attendance | `student_id*` | `—` | `PortalAttendanceDetailOut` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/attendance` | Get Parent Child Attendance | `student_id*` | `—` | `PortalAttendanceDetailOut` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/timetable` | Get Parent Child Timetable | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/timetable` | Get Parent Child Timetable | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/results` | Get Parent Child Results | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/results` | Get Parent Child Results | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/fees` | Get Parent Child Fees | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/fees` | Get Parent Child Fees | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/portal/parent/children/{student_id}/pay-fee` | Parent Pay Student Fee | `student_id*` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `POST` | `/api/v1/portal/parent/child/{student_id}/pay-fee` | Parent Pay Student Fee | `student_id*` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `POST` | `/api/v1/portal/student/pay` | Student Pay Fee | `—` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `POST` | `/api/v1/portal/student/pay-fee` | Student Pay Fee | `—` | `PayFeeRequest` | `PayFeeResponse` | Bearer Token |
| `GET` | `/api/v1/portal/teacher/dashboard` | Get Teacher Portal Overview | `—` | `—` | `TeacherPortalOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portal/teacher/overview` | Get Teacher Portal Overview | `—` | `—` | `TeacherPortalOverviewOut` | Bearer Token |
| `GET` | `/api/v1/portal/teacher/classes` | Get Teacher Classes | `—` | `—` | `List[TeacherAssignedClassItem]` | Bearer Token |
| `GET` | `/api/v1/portal/teacher/classes/{class_id}/sections/{section_id}/students` | Get Teacher Section Students | `class_id*, section_id*, search` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/teacher/timetable` | Get Teacher Timetable | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/teacher/attendance-tasks` | Get Teacher Attendance Tasks | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/teacher/examination-tasks` | Get Teacher Examination Tasks | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/student/transport` | Get Current Student Transport | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/student/hostel` | Get Current Student Hostel | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/student/library` | Get Current Student Library | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/transport` | Get Parent Child Transport | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/transport` | Get Parent Child Transport | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/hostel` | Get Parent Child Hostel | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/hostel` | Get Parent Child Hostel | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/children/{student_id}/library` | Get Parent Child Library | `student_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/portal/parent/child/{student_id}/library` | Get Parent Child Library | `student_id*` | `—` | `JSON / Status` | Bearer Token |


## 12. Communication, Circulars & Notifications

**Primary Frontend Screen:** `/notifications, /announcements, /messages`  
**Module Scope:** Targeted circular announcements (Students, Parents, Teachers), real-time notification alerts, and direct faculty-parent messaging.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/communication/announcements` | List Announcements | `category, audience, class_id` | `—` | `List[AnnouncementOut]` | Bearer Token |
| `POST` | `/api/v1/communication/announcements` | Create Announcement | `—` | `AnnouncementCreate` | `JSON / Status` | Bearer Token |
| `DELETE` | `/api/v1/communication/announcements/{id}` | Delete Announcement | `id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/communication/notifications` | List Notifications | `limit` | `—` | `List[NotificationOut]` | Bearer Token |
| `GET` | `/api/v1/communication/notifications/unread-count` | Get Unread Notifications Count | `—` | `—` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/communication/notifications/{id}/read` | Mark Notification Read | `id*` | `—` | `NotificationOut` | Bearer Token |
| `PUT` | `/api/v1/communication/notifications/{id}/read` | Mark Notification Read | `id*` | `—` | `NotificationOut` | Bearer Token |
| `PUT` | `/api/v1/communication/notifications/read-all` | Mark All Notifications Read | `—` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/communication/notifications/read-all` | Mark All Notifications Read | `—` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/communication/notifications/broadcast` | Broadcast Notification | `title*, message*, notification_type, audience_role` | `—` | `object` | Bearer Token |
| `GET` | `/api/v1/communication/homework` | List Homework | `class_id, section_id, subject_id` | `—` | `List[HomeworkOut]` | Bearer Token |
| `POST` | `/api/v1/communication/homework` | Create Homework | `—` | `HomeworkCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/communication/homework/submit` | Submit Homework | `—` | `HomeworkSubmissionCreate` | `HomeworkSubmissionOut` | Bearer Token |
| `GET` | `/api/v1/communication/messages` | List Messages | `box, student_id, category, limit` | `—` | `List[SchoolMessageOut]` | Bearer Token |
| `POST` | `/api/v1/communication/messages` | Send Message | `—` | `SchoolMessageCreate` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/communication/messages/{id}/read` | Mark Message Read | `id*` | `—` | `SchoolMessageOut` | Bearer Token |
| `PUT` | `/api/v1/communication/messages/{id}/read` | Mark Message Read | `id*` | `—` | `SchoolMessageOut` | Bearer Token |
| `GET` | `/api/v1/communication/messages/recipients` | List Available Message Recipients | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/announcements` | List Announcements | `category, audience, class_id` | `—` | `List[AnnouncementOut]` | Bearer Token |
| `POST` | `/api/v1/announcements` | Create Announcement | `—` | `AnnouncementCreate` | `JSON / Status` | Bearer Token |
| `DELETE` | `/api/v1/announcements/{id}` | Delete Announcement | `id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/notifications` | List Notifications | `limit` | `—` | `List[NotificationOut]` | Bearer Token |
| `GET` | `/api/v1/notifications/unread-count` | Get Unread Notifications Count | `—` | `—` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/notifications/{id}/read` | Mark Notification Read | `id*` | `—` | `NotificationOut` | Bearer Token |
| `PUT` | `/api/v1/notifications/{id}/read` | Mark Notification Read | `id*` | `—` | `NotificationOut` | Bearer Token |
| `PUT` | `/api/v1/notifications/read-all` | Mark All Notifications Read | `—` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/notifications/read-all` | Mark All Notifications Read | `—` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/notifications/broadcast` | Broadcast Notification | `title*, message*, notification_type, audience_role` | `—` | `object` | Bearer Token |
| `GET` | `/api/v1/homework` | List Homework | `class_id, section_id, subject_id` | `—` | `List[HomeworkOut]` | Bearer Token |
| `POST` | `/api/v1/homework` | Create Homework | `—` | `HomeworkCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/homework/submit` | Submit Homework | `—` | `HomeworkSubmissionCreate` | `HomeworkSubmissionOut` | Bearer Token |
| `GET` | `/api/v1/messages` | List Messages | `box, student_id, category, limit` | `—` | `List[SchoolMessageOut]` | Bearer Token |
| `POST` | `/api/v1/messages` | Send Message | `—` | `SchoolMessageCreate` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/messages/{id}/read` | Mark Message Read | `id*` | `—` | `SchoolMessageOut` | Bearer Token |
| `PUT` | `/api/v1/messages/{id}/read` | Mark Message Read | `id*` | `—` | `SchoolMessageOut` | Bearer Token |
| `GET` | `/api/v1/messages/recipients` | List Available Message Recipients | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/notifications/history` | Get Notification History | `skip, limit, type, is_read, priority` | `—` | `NotificationPaginationOut` | Bearer Token |
| `GET` | `/api/v1/notifications/preferences` | Get User Preferences | `user_id` | `—` | `NotificationPreferenceOut` | Bearer Token |
| `PUT` | `/api/v1/notifications/preferences` | Update User Preferences | `user_id` | `NotificationPreferenceUpdate` | `NotificationPreferenceOut` | Bearer Token |
| `GET` | `/api/v1/notifications/delivery-logs` | Get Delivery Logs | `channel, status, event_type, skip, limit` | `—` | `List[NotificationDeliveryLogOut]` | Bearer Token |
| `GET` | `/api/v1/notifications/push-subscriptions` | List Push Subscriptions | `—` | `—` | `List[PushSubscriptionOut]` | Bearer Token |
| `POST` | `/api/v1/notifications/push-subscriptions` | Register Push Subscription | `—` | `PushSubscriptionCreate` | `JSON / Status` | Bearer Token |
| `DELETE` | `/api/v1/notifications/push-subscriptions/{sub_id}` | Delete Push Subscription | `sub_id*` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/notifications/test-send` | Test Notification Delivery | `—` | `TestNotificationSendRequest` | `TestNotificationSendResponse` | Bearer Token |


## 13. Transport & Fleet Management

**Primary Frontend Screen:** `/transport`  
**Module Scope:** Vehicle inventory, driver/attendant compliance, route and stop definition, student route allocation, and daily transit attendance tracking.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/transport/dashboard` | Get Transport Dashboard | `—` | `—` | `TransportDashboardOut` | Bearer Token |
| `GET` | `/api/v1/transport/vehicles` | List Vehicles | `status, vehicle_type` | `—` | `List[VehicleOut]` | Bearer Token |
| `POST` | `/api/v1/transport/vehicles` | Create Vehicle | `—` | `VehicleCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/vehicles/{vehicle_id}` | Get Vehicle Detail | `vehicle_id*` | `—` | `VehicleOut` | Bearer Token |
| `PUT` | `/api/v1/transport/vehicles/{vehicle_id}` | Update Vehicle | `vehicle_id*` | `VehicleUpdate` | `VehicleOut` | Bearer Token |
| `DELETE` | `/api/v1/transport/vehicles/{vehicle_id}` | Delete Vehicle | `vehicle_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/drivers` | List Drivers | `—` | `—` | `List[DriverOut]` | Bearer Token |
| `POST` | `/api/v1/transport/drivers` | Create Driver | `—` | `DriverCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/transport/drivers/{driver_id}` | Update Driver | `driver_id*` | `DriverUpdate` | `DriverOut` | Bearer Token |
| `DELETE` | `/api/v1/transport/drivers/{driver_id}` | Delete Driver | `driver_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/attendants` | List Attendants | `—` | `—` | `List[AttendantOut]` | Bearer Token |
| `POST` | `/api/v1/transport/attendants` | Create Attendant | `—` | `AttendantCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/transport/attendants/{attendant_id}` | Update Attendant | `attendant_id*` | `AttendantUpdate` | `AttendantOut` | Bearer Token |
| `DELETE` | `/api/v1/transport/attendants/{attendant_id}` | Delete Attendant | `attendant_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/routes` | List Routes | `—` | `—` | `List[TransportRouteOut]` | Bearer Token |
| `POST` | `/api/v1/transport/routes` | Create Route | `—` | `TransportRouteCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/transport/routes/{route_id}` | Update Route | `route_id*` | `TransportRouteUpdate` | `TransportRouteOut` | Bearer Token |
| `POST` | `/api/v1/transport/routes/{route_id}/stops` | Add Route Stop | `route_id*` | `TransportStopCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/allocations` | List Transport Allocations | `route_id, status, student_id` | `—` | `List[StudentTransportAllocationOut]` | Bearer Token |
| `POST` | `/api/v1/transport/allocations` | Allocate Student Transport | `—` | `StudentTransportAllocationCreate` | `JSON / Status` | Bearer Token |
| `DELETE` | `/api/v1/transport/allocations/{allocation_id}` | Cancel Transport Allocation | `allocation_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/attendance` | Get Transport Attendance | `route_id, target_date` | `—` | `List[TransportAttendanceOut]` | Bearer Token |
| `POST` | `/api/v1/transport/attendance/bulk` | Record Bulk Transport Attendance | `—` | `BulkTransportAttendanceCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/tracking/live` | Get Live Vehicle Locations | `—` | `—` | `List[VehicleLocationOut]` | Bearer Token |
| `POST` | `/api/v1/transport/tracking/location` | Record Vehicle Location | `—` | `VehicleLocationCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/transport/vehicles/{vehicle_id}/location` | Get Vehicle Latest Location | `vehicle_id*` | `—` | `VehicleLocationOut` | Bearer Token |
| `GET` | `/api/v1/transport/vehicles/{vehicle_id}/locations` | Get Vehicle Location History | `vehicle_id*, limit` | `—` | `List[VehicleLocationOut]` | Bearer Token |


## 14. Library & Catalog Management

**Primary Frontend Screen:** `/library`  
**Module Scope:** Book cataloging (ISBN, Dewey/classification), physical barcode copy tracking, circulation (check-out, return, renew), reservations, and late fines.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/library/dashboard` | Get Library Dashboard | `—` | `—` | `LibraryDashboardOut` | Bearer Token |
| `GET` | `/api/v1/library/books` | List Books | `search, category, language, available_only` | `—` | `List[BookOut]` | Bearer Token |
| `POST` | `/api/v1/library/books` | Create Book | `—` | `BookCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/library/books/{book_id}` | Get Book Detail | `book_id*` | `—` | `BookOut` | Bearer Token |
| `PUT` | `/api/v1/library/books/{book_id}` | Update Book | `book_id*` | `BookUpdate` | `BookOut` | Bearer Token |
| `POST` | `/api/v1/library/books/{book_id}/copies` | Add Book Copy | `book_id*` | `BookCopyCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/library/issues` | List Book Issues | `status, member_type, student_id` | `—` | `List[BookIssueOut]` | Bearer Token |
| `POST` | `/api/v1/library/issues` | Issue Book | `—` | `BookIssueCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/library/issues/{issue_id}/return` | Return Book | `issue_id*` | `BookReturnRequest` | `BookIssueOut` | Bearer Token |
| `POST` | `/api/v1/library/issues/{issue_id}/renew` | Renew Book | `issue_id*` | `BookRenewRequest` | `BookIssueOut` | Bearer Token |
| `POST` | `/api/v1/library/issues/{issue_id}/waive-fine` | Waive Library Fine | `issue_id*` | `FineWaiverRequest` | `BookIssueOut` | Bearer Token |
| `GET` | `/api/v1/library/reservations` | List Reservations | `—` | `—` | `List[BookReservationOut]` | Bearer Token |
| `POST` | `/api/v1/library/reservations` | Create Reservation | `—` | `BookReservationCreate` | `JSON / Status` | Bearer Token |
| `DELETE` | `/api/v1/library/reservations/{reservation_id}` | Cancel Reservation | `reservation_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/library/settings` | Get Library Settings | `—` | `—` | `LibrarySettingOut` | Bearer Token |
| `PUT` | `/api/v1/library/settings` | Update Library Settings | `—` | `LibrarySettingUpdate` | `LibrarySettingOut` | Bearer Token |


## 15. Hostel & Residential Accommodation

**Primary Frontend Screen:** `/hostel`  
**Module Scope:** Hostel blocks, room and bed inventory, student residential allocation, daily night roll-call attendance, and leave/outing gate pass approval.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/hostel/dashboard` | Get Hostel Dashboard | `—` | `—` | `HostelDashboardOut` | Bearer Token |
| `GET` | `/api/v1/hostel` | List Hostels | `status, type` | `—` | `List[HostelOut]` | Bearer Token |
| `POST` | `/api/v1/hostel` | Create Hostel | `—` | `HostelCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/hostel/{hostel_id}` | Get Hostel | `hostel_id*` | `—` | `HostelOut` | Bearer Token |
| `PUT` | `/api/v1/hostel/{hostel_id}` | Update Hostel | `hostel_id*` | `HostelUpdate` | `HostelOut` | Bearer Token |
| `DELETE` | `/api/v1/hostel/{hostel_id}` | Delete Hostel | `hostel_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/hostel/{hostel_id}/rooms` | List Hostel Rooms | `hostel_id*` | `—` | `List[HostelRoomOut]` | Bearer Token |
| `POST` | `/api/v1/hostel/{hostel_id}/rooms` | Create Hostel Room | `hostel_id*` | `HostelRoomCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/hostel/rooms/{room_id}` | Update Hostel Room | `room_id*` | `HostelRoomUpdate` | `HostelRoomOut` | Bearer Token |
| `POST` | `/api/v1/hostel/rooms/{room_id}/beds` | Add Bed To Room | `room_id*` | `HostelBedCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/hostel/allocations` | List Hostel Allocations | `hostel_id, student_id, status` | `—` | `List[HostelAllocationOut]` | Bearer Token |
| `POST` | `/api/v1/hostel/allocations` | Allocate Hostel Room | `—` | `HostelAllocationCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/hostel/allocations/{allocation_id}/checkout` | Checkout Student | `allocation_id*` | `HostelCheckoutRequest` | `HostelAllocationOut` | Bearer Token |
| `GET` | `/api/v1/hostel/attendance` | Get Hostel Attendance | `hostel_id, attendance_date` | `—` | `List[HostelAttendanceOut]` | Bearer Token |
| `POST` | `/api/v1/hostel/attendance/bulk` | Record Bulk Hostel Attendance | `—` | `BulkHostelAttendanceCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/hostel/outings` | List Hostel Outings | `hostel_id, student_id, status` | `—` | `List[HostelOutingOut]` | Bearer Token |
| `POST` | `/api/v1/hostel/outings` | Request Hostel Outing | `—` | `HostelOutingCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/hostel/outings/{outing_id}/approve` | Approve Or Complete Outing | `outing_id*` | `HostelOutingApproval` | `HostelOutingOut` | Bearer Token |


## 16. Inventory, Procurement & Fixed Assets

**Primary Frontend Screen:** `/inventory`  
**Module Scope:** Supplier directory, item catalog with reorder thresholds, purchase order approval lifecycles, stock movements, and asset employee custody assignments.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/inventory/dashboard` | Get Inventory Dashboard | `—` | `—` | `InventoryDashboardOut` | Bearer Token |
| `GET` | `/api/v1/inventory/suppliers` | List Suppliers | `status` | `—` | `List[SupplierOut]` | Bearer Token |
| `POST` | `/api/v1/inventory/suppliers` | Create Supplier | `—` | `SupplierCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/inventory/suppliers/{supplier_id}` | Update Supplier | `supplier_id*` | `SupplierUpdate` | `SupplierOut` | Bearer Token |
| `DELETE` | `/api/v1/inventory/suppliers/{supplier_id}` | Delete Supplier | `supplier_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/inventory/items` | List Inventory Items | `category, low_stock_only, search` | `—` | `List[InventoryItemOut]` | Bearer Token |
| `POST` | `/api/v1/inventory/items` | Create Inventory Item | `—` | `InventoryItemCreate` | `JSON / Status` | Bearer Token |
| `PUT` | `/api/v1/inventory/items/{item_id}` | Update Inventory Item | `item_id*` | `InventoryItemUpdate` | `InventoryItemOut` | Bearer Token |
| `DELETE` | `/api/v1/inventory/items/{item_id}` | Delete Inventory Item | `item_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/inventory/stock-movements` | List Stock Movements | `item_id, transaction_type` | `—` | `List[StockMovementOut]` | Bearer Token |
| `POST` | `/api/v1/inventory/stock-movements` | Record Stock Movement | `—` | `StockMovementCreate` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/inventory/purchase-orders` | List Purchase Orders | `supplier_id, status` | `—` | `List[PurchaseOrderOut]` | Bearer Token |
| `POST` | `/api/v1/inventory/purchase-orders` | Create Purchase Order | `—` | `PurchaseOrderCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/inventory/purchase-orders/{po_id}/receive` | Receive Purchase Order | `po_id*` | `PurchaseOrderReceiveRequest` | `PurchaseOrderOut` | Bearer Token |
| `GET` | `/api/v1/inventory/assets` | List Asset Assignments | `item_id, status` | `—` | `List[AssetAssignmentOut]` | Bearer Token |
| `POST` | `/api/v1/inventory/assets` | Assign Asset | `—` | `AssetAssignmentCreate` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/inventory/assets/{assignment_id}/return` | Return Asset | `assignment_id*` | `AssetReturnRequest` | `AssetAssignmentOut` | Bearer Token |


## 17. Reports, Data Exports & Executive Analytics

**Primary Frontend Screen:** `/reports`  
**Module Scope:** Cross-departmental executive analytics, multi-format report exports (PDF, Excel, CSV), and automated cron scheduled report delivery.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/reports/executive` | Get Executive Analytics | `—` | `—` | `ExecutiveAnalyticsOut` | Bearer Token |
| `GET` | `/api/v1/reports/student/{student_id}` | Get Student 360 Analytics | `student_id*` | `—` | `Student360AnalyticsOut` | Bearer Token |
| `GET` | `/api/v1/reports/academic` | Get Academic Report | `class_id, exam_id` | `—` | `AcademicReportDataset` | Bearer Token |
| `GET` | `/api/v1/reports/attendance` | Get Attendance Report | `start_date, end_date, class_id` | `—` | `AttendanceReportDataset` | Bearer Token |
| `GET` | `/api/v1/reports/finance` | Get Financial Report | `start_date, end_date` | `—` | `FinancialReportDataset` | Bearer Token |
| `GET` | `/api/v1/reports/modules` | Get Modules Summary | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/reports/export` | Export Report Dataset | `report_type*, format, class_id, start_date, end_date` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/reports/history` | Get Report History | `limit` | `—` | `List[ReportLogOut]` | Bearer Token |
| `GET` | `/api/v1/reports/scheduled` | Get Scheduled Reports | `—` | `—` | `List[ScheduledReportOut]` | Bearer Token |
| `POST` | `/api/v1/reports/scheduled` | Create Scheduled Report | `—` | `ScheduledReportCreate` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/reports/scheduled/{report_id}/toggle` | Toggle Scheduled Report | `report_id*` | `—` | `ScheduledReportOut` | Bearer Token |
| `DELETE` | `/api/v1/reports/scheduled/{report_id}` | Delete Scheduled Report | `report_id*` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/analytics/executive` | Get Executive Analytics | `—` | `—` | `ExecutiveAnalyticsOut` | Bearer Token |
| `GET` | `/api/v1/analytics/student/{student_id}` | Get Student 360 Analytics | `student_id*` | `—` | `Student360AnalyticsOut` | Bearer Token |
| `GET` | `/api/v1/analytics/academic` | Get Academic Report | `class_id, exam_id` | `—` | `AcademicReportDataset` | Bearer Token |
| `GET` | `/api/v1/analytics/attendance` | Get Attendance Report | `start_date, end_date, class_id` | `—` | `AttendanceReportDataset` | Bearer Token |
| `GET` | `/api/v1/analytics/finance` | Get Financial Report | `start_date, end_date` | `—` | `FinancialReportDataset` | Bearer Token |
| `GET` | `/api/v1/analytics/modules` | Get Modules Summary | `—` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/analytics/export` | Export Report Dataset | `report_type*, format, class_id, start_date, end_date` | `—` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/analytics/history` | Get Report History | `limit` | `—` | `List[ReportLogOut]` | Bearer Token |
| `GET` | `/api/v1/analytics/scheduled` | Get Scheduled Reports | `—` | `—` | `List[ScheduledReportOut]` | Bearer Token |
| `POST` | `/api/v1/analytics/scheduled` | Create Scheduled Report | `—` | `ScheduledReportCreate` | `JSON / Status` | Bearer Token |
| `PATCH` | `/api/v1/analytics/scheduled/{report_id}/toggle` | Toggle Scheduled Report | `report_id*` | `—` | `ScheduledReportOut` | Bearer Token |
| `DELETE` | `/api/v1/analytics/scheduled/{report_id}` | Delete Scheduled Report | `report_id*` | `—` | `JSON / Status` | Bearer Token |


## 18. Secure File Storage & Document Vault

**Primary Frontend Screen:** `Integrated across Admissions, Students, and Documents`  
**Module Scope:** Secure multipart document uploads, isolated institutional tenant namespaces, hash-verified storage, and streaming file downloads.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/storage/upload` | Upload Document | `—` | `Multipart / Form` | `JSON / Status` | Bearer Token |
| `GET` | `/api/v1/storage/{file_path}` | Get Secure File | `file_path*` | `—` | `JSON / Status` | Bearer Token |


## 19. Monitoring, Observability & Health Checks

**Primary Frontend Screen:** `/monitoring`  
**Module Scope:** System vitals (CPU, memory, disk), database connection pool health, slow query tracking, error frequency meters, and live audit log stream.

| Method | Endpoint | Summary | Query / Path Parameters | Request Payload | Response Schema | Required Auth |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/monitoring/health` | Api Health | `—` | `—` | `JSON / Status` | Public |
| `GET` | `/api/v1/monitoring/ready` | Api Ready | `—` | `—` | `JSON / Status` | Public |
| `GET` | `/api/v1/monitoring/system-status` | Get System Observability Status | `—` | `—` | `object` | Bearer Token |
| `POST` | `/api/v1/monitoring/db-integrity-check` | Run Db Integrity Check | `—` | `—` | `JSON / Status` | Bearer Token |
| `POST` | `/api/v1/monitoring/client-error` | Report Client Error | `—` | `Multipart / Form` | `JSON / Status` | Public |

