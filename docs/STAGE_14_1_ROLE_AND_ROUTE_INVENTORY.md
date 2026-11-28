# STAGE 14.1 — COMPLETE USER ROLE & ROUTE INVENTORY
## MM Education Suite — Institutional Governance & Route Architecture

**Product Name:** MM Education Suite (MMES)  
**Document ID:** MMES-DOC-14-1-ROLES-ROUTES  
**Date:** November 2026  
**Status:** Certified Role & Route Catalog  

---

## 1. Official Role Hierarchy & Permissions Matrix

The MM Education Suite backend enforces an enterprise Role-Based Access Control (RBAC) model seeded in `backend/app/db/seed.py` and reflected in `frontend-v2/src/core/rbac/roles.ts`. There are **17 distinct institutional roles** mapped across **6 dedicated operational workspaces**.

### 1.1 Complete System Roles Catalog

| # | Role Display Name | Role Slug | Default Workspace | Operational Scope & Permissions Summary |
|---|---|---|---|---|
| **01** | Super Admin | `super_admin` | `admin` | Unrestricted multi-school governance, database maintenance, system observability, global audit logs, tenant onboarding. |
| **02** | School Admin | `school_admin` | `admin` | Full operational authority over single school instance: users, staff, academic calendar, transport, hostel, inventory, settings. |
| **03** | Principal | `principal` | `principal` | Academic executive governance: curriculum approvals, teacher performance, examination results certification, admissions review. |
| **04** | Vice Principal | `vice_principal` | `principal` | Daily student discipline, teacher attendance oversight, timetable execution, academic coordination. |
| **05** | Academic Coordinator | `academic_coordinator` | `principal` | Curriculum mapping, syllabus progress tracking, timetable conflict resolution, examination scheduling. |
| **06** | Teacher | `teacher` | `educator` | Subject instruction, assigned section timetable, assignment/homework creation, subject marks entry, student attendance. |
| **07** | Class Teacher | `class_teacher` | `educator` | Daily homeroom attendance finalization, student profile reviews, behavioral remarks, consolidated report card generation. |
| **08** | Accountant | `accountant` | `finance` | Fee collections, offline cash/cheque receipt issuance, invoice generation, expense recording, bursar reports, fee waivers. |
| **09** | HR Manager | `hr_manager` | `admin` | Teacher and staff onboarding, employment records, leave applications, biometric attendance reconciliation, payroll preparation. |
| **10** | Receptionist | `receptionist` | `admin` | Front desk visitor logs, admission enquiry intake, parent reception, general circular distribution. |
| **11** | Librarian | `librarian` | `admin` | Library catalog management, book acquisition, barcode issuing, borrowing ledger, overdue fines tracking. |
| **12** | Transport Manager | `transport_manager` | `admin` | Bus fleet management, routes, stop allocation, driver rosters, vehicle compliance, telematics logs. |
| **13** | Hostel Warden | `hostel_warden` | `admin` | Dormitory allocations, room capacity, hostel meal logs, nightly roll calls, warden incident reports. |
| **14** | Medical Staff / Nurse | `medical_staff` | `admin` | Campus clinic logs, student medical histories, allergy alerts, vaccination tracking, emergency incident reports. |
| **15** | Student | `student` | `student` | My Learning cockpit: daily timetable, homework submissions, attendance record, examination dates, published report cards. |
| **16** | Parent / Guardian | `parent` | `guardian` | Family Connect: multi-child switching, fee dues & payment receipts, daily attendance notifications, academic progress charts. |
| **17** | Support Staff | `support_staff` | `admin` | Campus sanitation, security logs, general maintenance requisitions. |

---

## 2. Workspace Mapping & Access Control Rules

The application uses an intelligent multi-workspace resolution engine (`getAllowedWorkspaces(roles)`):

1. **Super Admin & School Admin:** Full oversight access across all 6 workspaces (`admin`, `principal`, `educator`, `finance`, `student`, `guardian`).
2. **Principal & Vice Principal:** Access to `principal` and `educator` workspaces.
3. **Teachers & Faculty:** Access to `educator` workspace.
4. **Accountants & Bursars:** Access to `finance` workspace.
5. **Students:** Access strictly isolated to `student` workspace.
6. **Guardians:** Access strictly isolated to `guardian` workspace.

---

## 3. Complete Route Inventory: Modern Frontend (`frontend-v2`)

The modern frontend comprises **59 routes** organized into distinct route groups.

### 3.1 Authentication & Root
| Route URL | Source File Path | Allowed Roles | Primary Function | Navigation Category |
|---|---|---|---|---|
| `/` | `src/app/page.tsx` | All (Public/Auth) | Root entry redirector based on authenticated role | Entrypoint |
| `/login` | `src/app/(auth)/login/page.tsx` | Public | Single Sign-On, demo credentials drawer, role preview | Authentication |

### 3.2 Executive & Administration Workspace (`/admin`)
| Route URL | Source File Path | Allowed Roles | Primary Function | Navigation Category |
|---|---|---|---|---|
| `/admin` | `src/app/(workspace)/admin/page.tsx` | `super_admin`, `school_admin` | Operational command center, institutional KPIs | Executive |
| `/admin/admissions` | `src/app/(workspace)/admin/admissions/page.tsx` | `super_admin`, `school_admin` | Admissions funnel, application stages & approvals | People & Admissions |
| `/admin/students` | `src/app/(workspace)/admin/students/page.tsx` | `super_admin`, `school_admin` | Master student directory, enrollment records | People & Admissions |
| `/admin/teachers` | `src/app/(workspace)/admin/teachers/page.tsx` | `super_admin`, `school_admin`, `hr_manager` | Faculty directory, qualifications, assignments | People & Admissions |
| `/admin/parents` | `src/app/(workspace)/admin/parents/page.tsx` | `super_admin`, `school_admin` | Guardian directory, family linking records | People & Admissions |
| `/admin/academics` | `src/app/(workspace)/admin/academics/page.tsx` | `super_admin`, `school_admin`, `academic_coordinator` | Classes, sections, subjects & academic years | Academics |
| `/admin/timetable` | `src/app/(workspace)/admin/timetable/page.tsx` | `super_admin`, `school_admin`, `academic_coordinator` | Master timetable grid, teacher allocations | Academics |
| `/admin/examinations` | `src/app/(workspace)/admin/examinations/page.tsx` | `super_admin`, `school_admin` | Exam schedules, grading scales, report card generation | Academics |
| `/admin/attendance` | `src/app/(workspace)/admin/attendance/page.tsx` | `super_admin`, `school_admin` | School-wide attendance matrix, daily analytics | Academics |
| `/admin/transport` | `src/app/(workspace)/admin/transport/page.tsx` | `super_admin`, `school_admin`, `transport_manager` | Bus routes, fleet inventory, student transit passes | Operations |
| `/admin/hostel` | `src/app/(workspace)/admin/hostel/page.tsx` | `super_admin`, `school_admin`, `hostel_warden` | Campus hostels, room capacity, bed assignments | Operations |
| `/admin/library` | `src/app/(workspace)/admin/library/page.tsx` | `super_admin`, `school_admin`, `librarian` | Library book catalog, borrowing cards, returns | Operations |
| `/admin/inventory` | `src/app/(workspace)/admin/inventory/page.tsx` | `super_admin`, `school_admin` | Assets, procurement orders, stock movements | Operations |
| `/admin/announcements` | `src/app/(workspace)/admin/announcements/page.tsx` | `super_admin`, `school_admin` | School-wide circulars, push notifications | Communication |
| `/admin/reports` | `src/app/(workspace)/admin/reports/page.tsx` | `super_admin`, `school_admin` | Executive reports, enrollment trends, compliance | Intelligence |
| `/admin/users` | `src/app/(workspace)/admin/users/page.tsx` | `super_admin`, `school_admin` | User account provisioning, password management | Governance |
| `/admin/roles` | `src/app/(workspace)/admin/roles/page.tsx` | `super_admin` | System roles, permission matrix, RBAC auditing | Governance |
| `/admin/monitoring` | `src/app/(workspace)/admin/monitoring/page.tsx` | `super_admin` | API latency, server metrics, database health | Governance |
| `/admin/audit` | `src/app/(workspace)/admin/audit/page.tsx` | `super_admin`, `school_admin` | Immutable security audit trail, user activity | Governance |

### 3.3 Principal Leadership Workspace (`/principal`)
| Route URL | Source File Path | Allowed Roles | Primary Function | Navigation Category |
|---|---|---|---|---|
| `/principal` | `src/app/(workspace)/principal/page.tsx` | `principal`, `vice_principal`, `super_admin` | Pedagogical command center, academic health | Leadership |
| `/principal/academics` | `src/app/(workspace)/principal/academics/page.tsx` | `principal`, `vice_principal` | Curriculum oversight, syllabus progress tracking | Academic Oversight |
| `/principal/admissions` | `src/app/(workspace)/principal/admissions/page.tsx` | `principal`, `vice_principal` | Admission final approvals, capacity planning | Administration |
| `/principal/staff` | `src/app/(workspace)/principal/staff/page.tsx` | `principal`, `vice_principal` | Faculty performance, workload distribution | Faculty Governance |
| `/principal/attendance` | `src/app/(workspace)/principal/attendance/page.tsx` | `principal`, `vice_principal` | Institutional attendance rates, chronic absenteeism | Student Affairs |
| `/principal/reports` | `src/app/(workspace)/principal/reports/page.tsx` | `principal`, `vice_principal` | Board examination readiness, academic analytics | Institutional Intelligence |
| `/principal/announcements` | `src/app/(workspace)/principal/announcements/page.tsx` | `principal`, `vice_principal` | Principal circulars, urgent administrative broadcasts | Communication |

### 3.4 Teacher & Classroom Workspace (`/educator`)
| Route URL | Source File Path | Allowed Roles | Primary Function | Navigation Category |
|---|---|---|---|---|
| `/educator` | `src/app/(workspace)/educator/page.tsx` | `teacher`, `class_teacher` | Educator daily cockpit: today's schedule, pending tasks | Instruction |
| `/educator/schedule` | `src/app/(workspace)/educator/schedule/page.tsx` | `teacher`, `class_teacher` | Personal teaching schedule & period timetable | Instruction |
| `/educator/classes` | `src/app/(workspace)/educator/classes/page.tsx` | `teacher`, `class_teacher` | Assigned subjects, sections & class syllabi | Instruction |
| `/educator/students` | `src/app/(workspace)/educator/students/page.tsx` | `teacher`, `class_teacher` | Student rosters, academic notes & parent contacts | Class Management |
| `/educator/attendance` | `src/app/(workspace)/educator/attendance/page.tsx` | `teacher`, `class_teacher` | Class attendance register, bulk attendance marking | Class Management |
| `/educator/homework` | `src/app/(workspace)/educator/homework/page.tsx` | `teacher`, `class_teacher` | Homework assignment creator & submission tracker | Academics |
| `/educator/marks` | `src/app/(workspace)/educator/marks/page.tsx` | `teacher`, `class_teacher` | Assessment grading entry, gradebook submit | Evaluation |
| `/educator/communication` | `src/app/(workspace)/educator/communication/page.tsx` | `teacher`, `class_teacher` | Class announcements, guardian direct messaging | Communication |

### 3.5 Student "My Learning" Workspace (`/student`)
| Route URL | Source File Path | Allowed Roles | Primary Function | Navigation Category |
|---|---|---|---|---|
| `/student` | `src/app/(workspace)/student/page.tsx` | `student` | My Learning dashboard: timetable, upcoming deadlines | Learning |
| `/student/timetable` | `src/app/(workspace)/student/timetable/page.tsx` | `student` | Weekly period schedule, room & teacher details | Schedule |
| `/student/homework` | `src/app/(workspace)/student/homework/page.tsx` | `student` | Assignments list, submission portal, teacher feedback | Assignments |
| `/student/attendance` | `src/app/(workspace)/student/attendance/page.tsx` | `student` | Personal attendance percentage meter, calendar log | Records |
| `/student/results` | `src/app/(workspace)/student/results/page.tsx` | `student` | Examination grades, subject marks, report cards | Academics |
| `/student/fees` | `src/app/(workspace)/student/fees/page.tsx` | `student` | Fee status, term invoice summaries, receipt downloads | Accounts |
| `/student/announcements` | `src/app/(workspace)/student/announcements/page.tsx` | `student` | School circulars, exam dates, holiday schedules | Updates |
| `/student/profile` | `src/app/(workspace)/student/profile/page.tsx` | `student` | Personal information, emergency contact, house details | Identity |

### 3.6 Parent "Family Connect" Workspace (`/guardian`)
| Route URL | Source File Path | Allowed Roles | Primary Function | Navigation Category |
|---|---|---|---|---|
| `/guardian` | `src/app/(workspace)/guardian/page.tsx` | `parent` | Family overview, active child summary, quick actions | Family |
| `/guardian/children` | `src/app/(workspace)/guardian/children/page.tsx` | `parent` | Multi-child switcher, student profile overviews | Ward Governance |
| `/guardian/academics` | `src/app/(workspace)/guardian/academics/page.tsx` | `parent` | Child class timetable, subjects, assigned teachers | Academic Progress |
| `/guardian/attendance` | `src/app/(workspace)/guardian/attendance/page.tsx` | `parent` | Real-time attendance notifications, monthly calendar | Attendance |
| `/guardian/homework` | `src/app/(workspace)/guardian/homework/page.tsx` | `parent` | Pending homework, completion statuses, due dates | Learning Support |
| `/guardian/results` | `src/app/(workspace)/guardian/results/page.tsx` | `parent` | Assessment reports, term grades, report card PDF | Performance |
| `/guardian/fees` | `src/app/(workspace)/guardian/fees/page.tsx` | `parent` | Outstanding balance, fee breakdowns, payment receipts | Accounts |
| `/guardian/communication` | `src/app/(workspace)/guardian/communication/page.tsx` | `parent` | Teacher messages, school notices, emergency alerts | Communication |
| `/guardian/profile` | `src/app/(workspace)/guardian/profile/page.tsx` | `parent` | Family contact information, authorized pickups | Identity |

### 3.7 Institutional Finance Workspace (`/finance`)
| Route URL | Source File Path | Allowed Roles | Primary Function | Navigation Category |
|---|---|---|---|---|
| `/finance` | `src/app/(workspace)/finance/page.tsx` | `accountant`, `super_admin`, `school_admin` | Bursar dashboard, collections vs outstanding, KPIs | Overview |
| `/finance/invoices` | `src/app/(workspace)/finance/invoices/page.tsx` | `accountant`, `super_admin`, `school_admin` | Fee invoice generation, student term assignments | Billings |
| `/finance/collections` | `src/app/(workspace)/finance/collections/page.tsx` | `accountant`, `super_admin`, `school_admin` | Payment intake, cash/cheque/bank receipting | Realization |
| `/finance/expenses` | `src/app/(workspace)/finance/expenses/page.tsx` | `accountant`, `super_admin`, `school_admin` | Operational expenses, vendor vouchers, ledger | Outflows |
| `/finance/procurement` | `src/app/(workspace)/finance/procurement/page.tsx` | `accountant`, `super_admin`, `school_admin` | Purchase orders, inventory invoices, supplier terms | Procurement |
| `/finance/reports` | `src/app/(workspace)/finance/reports/page.tsx` | `accountant`, `super_admin`, `school_admin` | Defaulter lists, collection aging, financial audit | Financial Intelligence |

---

## 4. Legacy Route Mapping Matrix

This table maps the 30 legacy routes in `frontend/` to their designated replacements in `frontend-v2/`:

| Legacy Route (`frontend/`) | Replaced By Modern Route (`frontend-v2/`) | Functional Evolution |
|---|---|---|
| `/login` | `/login` | Transformed from plain form to Apple-inspired hero login with demo persona switcher. |
| `/dashboard` | `/admin`, `/principal`, `/educator`, `/student`, `/guardian`, `/finance` | Split into 6 dedicated, role-tailored command centers rather than a generic card screen. |
| `/students` | `/admin/students` | Upgraded to sortable, filterable DataTable with multi-select and profile drawer. |
| `/teachers` | `/admin/teachers` | Upgraded with qualification tags, subject allocations, and staff records. |
| `/parent` | `/guardian` | Re-architected with seamless multi-child switching via `ParentContext`. |
| `/student` | `/student` | Re-engineered into a student-first "My Learning" cockpit. |
| `/teacher` | `/educator` | Focused on daily timetable execution, attendance submission, and homework tracking. |
| `/academics` | `/admin/academics` & `/principal/academics` | Separated operational class/section creation from principal curriculum monitoring. |
| `/subjects` | `/admin/academics` | Consolidated into unified Curriculum & Classes management tab. |
| `/timetable` | `/admin/timetable` & `/educator/schedule` | Separated master school matrix planner from teacher personal schedule view. |
| `/attendance` | `/admin/attendance` & `/educator/attendance` | Separated executive attendance analytics from educator bulk register marking. |
| `/examinations` | `/admin/examinations` & `/educator/marks` | Separated exam schedule setup from teacher gradebook marks entry. |
| `/fees` | `/finance` & `/guardian/fees` | Separated institutional bursar ledger from parent billing view. |
| `/accounting` | `/finance/expenses` & `/finance/reports` | Integrated into double-entry accounting workspace with expense vouchers. |
| `/admissions` | `/admin/admissions` | Enhanced with visual multi-stage pipeline (Applied, Screened, Interview, Admitted). |
| `/announcements` | `/admin/announcements` & `/principal/announcements` | Elevated with targeted role-filtering (Staff, Students, Parents, All). |
| `/messages` | `/educator/communication` & `/guardian/communication` | Upgraded into role-safe communication threads. |
| `/notifications` | Topbar Command Center | Centralized into universal slide-over notification drawer across all pages. |
| `/transport` | `/admin/transport` | Enhanced with bus capacity meters, driver contacts, and stop listings. |
| `/library` | `/admin/library` | Enhanced with barcode search, borrowing cards, and overdue fines calculation. |
| `/hostel` | `/admin/hostel` | Enhanced with room occupancy visualizers and hostel roll calls. |
| `/inventory` | `/admin/inventory` & `/finance/procurement` | Connected directly to supplier purchase orders and stock movement vouchers. |
| `/reports` | `/admin/reports` & `/principal/reports` | Standardized with institutional headers, PDF export streams, and tabular KPIs. |
| `/users` | `/admin/users` | Added role assignment dialogs, credential resets, and account status toggles. |
| `/roles` | `/admin/roles` | Added interactive RBAC permission matrix viewer. |
| `/monitoring` | `/admin/monitoring` | Real-time API response time indicators, memory consumption, and error logs. |
| `/audit` | `/admin/audit` | Filterable, immutable security event audit log with IP, actor, and payload diffs. |
| `/settings` | Topbar School Profile | Integrated into universal school identity modal. |
| `/portal` | Role-based default route | Obsolete route replaced by automatic role-aware router. |
