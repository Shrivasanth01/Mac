# STAGE 14.1 — ROLE-SPECIFIC DASHBOARD DESIGN BLUEPRINT
## MM Education Suite — Purpose-Built Command Centers for Every School Persona

**Product Name:** MM Education Suite  
**Document ID:** MMES-DOC-14-1-DASHBOARDS  
**Date:** November 2026  
**Status:** Certified Dashboard Blueprint  

---

## 1. Executive Design Philosophy: Distinct Personas, Distinct Workspaces

A fundamental flaw of generic school software is treating every user role as an administrator with toggled permissions. In **MM Education Suite**, each institutional role receives a **bespoke, purpose-built command center** designed specifically for their daily mental model and operational workflows:

- **Administrators** need broad operational control, compliance metrics, financial health, and audit trails.
- **Principals** need academic governance, pedagogical trends, teacher workload distribution, and board readiness.
- **Teachers** need an actionable classroom cockpit: today's timetable, pending attendance roll calls, and homework queues.
- **Students** need an encouraging, distraction-free "My Learning" dashboard: periods, assignment deadlines, and grades.
- **Parents** need a reassuring "Family Connect" overview with seamless multi-child switching and clear fee transparency.
- **Finance Officers** need bursar precision: real-time fee realization, outstanding aging, and expense reconciliations.

---

## 2. Administrator Command Center (`/admin`)

### 2.1 Information Architecture & Layout Wireframe
```
+---------------------------------------------------------------------------------------------------+
| EXECUTIVE OPERATIONS OVERVIEW                                            [Quick Action: + Admit]  |
| Real-time campus KPIs, student enrollment, daily attendance, and financial health meters.        |
+---------------------------------------------------------------------------------------------------+
| [ENROLLED STUDENTS]       | [STAFF FACULTY]         | [TODAY ATTENDANCE]      | [FEE REALIZATION] |
| 1,280 Active              | 94 Active (78 Teaching) | 96.8% (1,239 Present)   | 84.2% Collected   |
| +42 vs Last Academic Yr   | 100% Biometric Sync     | 41 Absent | 12 Late     | $34,200 Pending   |
+---------------------------------------------------------------------------------------------------+
| ADMISSIONS PIPELINE (4 Stages)                 | LIVE CAMPUS ATTENDANCE TREND (Last 14 Days)      |
| [Applied: 84] -> [Screened: 42] ->             | 100% |  _/\_/\_                                  |
| [Interview: 18] -> [Admitted: 12]              |  90% | /        \__                              |
| Pipeline Conversion: 14.2%                     |  80% |_________________                          |
+---------------------------------------------------------------------------------------------------+
| CRITICAL OPERATIONAL ALERTS                    | IMMUTABLE ADMINISTRATIVE AUDIT TRAIL             |
| [!] 2 Buses Exceeded Route Time Limit          | * 10:14 AM - Mrs. Verma finalized 10-A attendance|
| [!] Library: 14 Overdue Books > 30 Days        | * 09:45 AM - Fee Receipt #8402 generated ($650)  |
| [i] Hostel B: 2 Vacant Dorm Beds               | * 08:30 AM - System backup verified (240MB)      |
+---------------------------------------------------------------------------------------------------+
```

### 2.2 Functional Specifications
- **Real-Time KPI Strip:** 4 cards highlighting Enrolled Students, Active Staff, Today's Attendance, and Total Fee Realization.
- **Admissions Progression Visualizer:** 4-stage funnel showing live candidate counts with direct links to `/admin/admissions`.
- **Campus Telemetry & Alerts:** Compact alert box showing operational anomalies (fleet delays, overdue inventory).
- **Recent Audit Activity Feed:** Real-time log stream connected to `/api/v1/audit/logs`.
- **API Dependencies:**
  - `GET /api/v1/reports/executive`
  - `GET /api/v1/dashboard/stats`
  - `GET /api/v1/admissions`
  - `GET /api/v1/audit/logs?limit=5`

---

## 3. Principal Leadership Workspace (`/principal`)

### 3.1 Information Architecture & Layout Wireframe
```
+---------------------------------------------------------------------------------------------------+
| ACADEMIC GOVERNANCE & INSTITUTIONAL OVERSIGHT                  [Report: Board Exam Readiness]     |
| Pedagogical health, faculty distribution, attendance trends, and curriculum progress.             |
+---------------------------------------------------------------------------------------------------+
| [AVERAGE ACADEMIC INDEX]  | [STUDENT ATTENDANCE]    | [FACULTY WORKLOAD]      | [TERM COMPLETION] |
| 82.4% (Grade A-)          | 97.1% Overall           | 21.4 Periods/Week Avg   | 68% Syllabus Done |
| +3.2% vs Midterm Baseline | 8 At-Risk Students (<75%)| 2 Teacher Leaves Today | 4 Weeks to Finals |
+---------------------------------------------------------------------------------------------------+
| SUBJECT MASTERY MATRIX                         | CURRICULUM SYLLABUS PROGRESS BY CLASS            |
| Mathematics: 79% (Needs Attention in 9-B)     | Class 10 (Board Exam): [==================] 82%  |
| Sciences:    86%                              | Class 9:               [===============---] 68%  |
| Languages:   84%                              | Class 8:               [============------] 60%  |
| Social Sci:  81%                              | Class 7:               [=============-----] 64%  |
+---------------------------------------------------------------------------------------------------+
| PENDING EXECUTIVE APPROVALS                    | INSTITUTIONAL ANNOUNCEMENTS BROADCAST            |
| [Approve] Final Term 1 Marks Publication (10-A)| [Active] Annual Science Fair Circular - Issued   |
| [Approve] Grade 11 Stream Transfers (3 Pndg)  | [Draft]  Winter Vacation Notification            |
+---------------------------------------------------------------------------------------------------+
```

### 3.2 Functional Specifications
- **Academic Index Card:** Evaluates student score distributions across CCE assessments.
- **Syllabus Progress Bars:** Visual realization of curriculum topics covered vs planned term dates.
- **Executive Approvals Queue:** One-click certification for gradebook releases and curriculum exemptions.
- **API Dependencies:**
  - `GET /api/v1/reports/academic`
  - `GET /api/v1/reports/attendance`
  - `GET /api/v1/examinations?status=pending_approval`
  - `GET /api/v1/announcements?target_role=principal`

---

## 4. Teacher Instruction Cockpit (`/educator`)

### 4.1 Information Architecture & Layout Wireframe
```
+---------------------------------------------------------------------------------------------------+
| GOOD MORNING, MR. SHARMA                                       [Action: + Create Assignment]      |
| Today is Tuesday, Period 2 starts in 15 minutes in Room 204 (Class 10-A Mathematics).             |
+---------------------------------------------------------------------------------------------------+
| [TODAY'S TEACHING PERIODS] | [PENDING ATTENDANCE]   | [UNGRADED SUBMISSIONS]  | [CLASS WARDS]     |
| 5 Scheduled Periods        | 1 Class Unsubmitted    | 24 Homework Sheets      | 38 Students (10-A)|
| Next: 10-A (10:15 - 11:00) | Class 10-A (Homeroom)  | Algebra Exercise 4.2    | Class Teacher     |
+---------------------------------------------------------------------------------------------------+
| TODAY'S TIMETABLE SCHEDULE                     | HOMEROOM ATTENDANCE QUICK-MARK (Class 10-A)      |
| * P1: 09:00 - 09:45 | 9-B Maths   | Room 102    | Status: NOT FINALIZED TODAY                     |
| * P2: 10:15 - 11:00 | 10-A Maths  | Room 204    | [Mark All Present] [Review Absentees (2)]       |
| * P3: 11:15 - 12:00 | 10-B Maths  | Room 206    | [ Submit Daily Attendance to Principal ]        |
| * LUNCH BREAK (12:00 - 12:45)                  |                                                  |
| * P4: 12:45 - 01:30 | 11-A Calculus| Lab 1     |                                                  |
+---------------------------------------------------------------------------------------------------+
| PENDING ASSESSMENT MARKS ENTRY                 | ACTIVE HOMEWORK ASSIGNMENTS                      |
| [Grade] Class 10-A Periodic Test 1 (38 Students)| * Chapter 4 Trigonometry (Due Tomorrow) - 22/38  |
| [Grade] Class 9-B Pop Quiz (34 Students)       | * Real Numbers Problem Set (Due Friday) - 8/34   |
+---------------------------------------------------------------------------------------------------+
```

### 4.2 Functional Specifications
- **Next Period Highlight Card:** Prominently alerts the teacher to their immediate next classroom, subject, and start time.
- **One-Click Homeroom Attendance Card:** Allows class teachers to mark attendance and finalize with one click.
- **Grading & Assessment Queue:** Lists pending test marks entry directly linked to `/educator/marks`.
- **API Dependencies:**
  - `GET /api/v1/portal/teacher/dashboard`
  - `GET /api/v1/portal/teacher/classes`
  - `GET /api/v1/portal/teacher/examination-tasks`
  - `GET /api/v1/homework?teacher_id=me`

---

## 5. Student "My Learning" Cockpit (`/student`)

### 5.1 Information Architecture & Layout Wireframe
```
+---------------------------------------------------------------------------------------------------+
| WELCOME BACK, AARAV PATEL                                      [Class: 10-A | Roll No: 104]       |
| Term 1 Academic Session 2026–2027 | House: Tagore Blue                                             |
+---------------------------------------------------------------------------------------------------+
| [ATTENDANCE RATE]         | [UPCOMING DEADLINES]    | [NEXT PERIOD]           | [TERM 1 GPA]      |
| 98.2% Present             | 2 Assignments Due       | Chemistry Lab           | 3.8 / 4.0 (A)     |
| 112 / 114 Days Attended   | Math Problem Set (Today)| Starts in 20m (Lab 3)   | Top 5% in Class   |
+---------------------------------------------------------------------------------------------------+
| TODAY'S CLASS SCHEDULE                         | UPCOMING HOMEWORK & ASSIGNMENTS                  |
| * 09:00 - 09:45 | English Literature (Done)    | [!] Mathematics: Quadratic Equations             |
| * 10:15 - 11:00 | Chemistry Lab (In 20m)       |     Due: Today, 5:00 PM  [ Submit Online ]       |
| * 11:15 - 12:00 | Mathematics (Room 204)       | [ ] History: Indian National Movement            |
| * 12:45 - 01:30 | Physical Education (Ground)  |     Due: Thursday, 9:00 AM [ View Assignment ]   |
+---------------------------------------------------------------------------------------------------+
| RECENT EXAMINATION GRADES                      | IMPORTANT SCHOOL CIRCULARS                       |
| Mathematics: 94/100 (Grade A1)                 | * Annual Sports Meet Trials — Friday             |
| Physics:     88/100 (Grade A2)                 | * Library Book Return Reminder Before Term Break |
| English:     91/100 (Grade A1)                 | [ Download Latest Report Card PDF ]              |
+---------------------------------------------------------------------------------------------------+
```

### 5.2 Functional Specifications
- **Clean Learning Timeline:** Today's schedule rendered as chronological period chips with past/active/upcoming states.
- **Assignment Submission Card:** Displays deadline urgency pills (Today = Amber, Overdue = Red).
- **Downloadable Academic Record:** Direct link to generate student term report card PDF.
- **API Dependencies:**
  - `GET /api/v1/portal/student/overview`
  - `GET /api/v1/portal/student/timetable`
  - `GET /api/v1/portal/student/attendance`
  - `GET /api/v1/portal/student/results`

---

## 6. Parent "Family Connect" Dashboard (`/guardian`)

### 6.1 Information Architecture & Layout Wireframe
```
+---------------------------------------------------------------------------------------------------+
| FAMILY CONNECT — PARENT PORTAL                                 [Child Switcher: Aarav Patel (10-A) v]|
| Viewing academic progress, daily attendance and accounts for Aarav Patel.                          |
+---------------------------------------------------------------------------------------------------+
| [TODAY ATTENDANCE]        | [TERM AVERAGE]          | [OUTSTANDING FEES]      | [PENDING HOMEWORK]|
| Present                   | 91.2% (Grade A1)        | $0.00 (All Paid)        | 1 Due Tomorrow    |
| Marked at 08:15 AM        | +2.4% vs Last Term      | Receipt #8402 Paid      | Chemistry Lab Prep|
+---------------------------------------------------------------------------------------------------+
| TODAY'S ATTENDANCE STATUS                      | CURRENT ACADEMIC PROGRESS                        |
| Status: PRESENT IN HOMEROOM 10-A               | Mathematics: [====================] 94%          |
| Entry Time: 08:15 AM (School Bus Route 4)      | Science:     [==================--] 88%          |
| Monthly Rate: 98.2% (Target: >75%)             | English:     [====================] 91%          |
| [ View Attendance Calendar ]                   | [ Download Complete Gradebook PDF ]              |
+---------------------------------------------------------------------------------------------------+
| FEE SUMMARY & INVOICE STATUS                   | DIRECT TEACHER & SCHOOL NOTICES                  |
| Term 1 Tuition:   $1,200.00 (Paid - Oct 12)    | * Message from Class Teacher (Mrs. Verma):       |
| Term 1 Transport: $250.00   (Paid - Oct 12)    |   "Aarav has been selected for the Inter-School  |
| Term 2 Dues:      $0.00 (Due Dec 15)           |   Math Olympiad Team."                           |
| [ Download Payment Receipts ]                  | [ View All Announcements ]                       |
+---------------------------------------------------------------------------------------------------+
```

### 6.2 Functional Specifications
- **Multi-Child Switcher (`ParentContext`):** Prominently placed top selector allowing instant switching between siblings with zero page reload.
- **Attendance Confidence Card:** Instantly informs the parent whether their ward has safely arrived at school today.
- **Transparent Fee Status:** Displays clear breakdown of billed items, payments received, and zero-confusion balances.
- **API Dependencies:**
  - `GET /api/v1/portal/parent/children`
  - `GET /api/v1/portal/parent/children/{studentId}/dashboard`
  - `GET /api/v1/portal/parent/children/{studentId}/attendance`
  - `GET /api/v1/portal/parent/children/{studentId}/fees`

---

## 7. Institutional Finance Dashboard (`/finance`)

### 7.1 Information Architecture & Layout Wireframe
```
+---------------------------------------------------------------------------------------------------+
| INSTITUTIONAL BURSAR & FINANCIAL LEDGER                        [Action: + Issue Receipt Voucher]  |
| Real-time fee billing, cash collections, outstanding balance aging, and operational expenditure.   |
+---------------------------------------------------------------------------------------------------+
| [TOTAL BILLED]            | [TOTAL REALIZED]        | [OUTSTANDING ARREARS]   | [COLLECTION RATE] |
| $482,000.00               | $406,200.00             | $75,800.00              | 84.27%            |
| Term 1 & 2 Invoices       | Cash/Cheque/Bank Sync   | 64 Students Overdue     | Target: 90.00%    |
+---------------------------------------------------------------------------------------------------+
| MONTHLY COLLECTION RUN RATE (Cash vs Bank)     | OUTSTANDING ARREARS AGING BREAKDOWN              |
| $120k |     _.-''                              | Current (0-30 Days):   $42,100 (34 Students)     |
|  $80k |  _.-'                                  | Overdue (31-60 Days):  $21,500 (18 Students)     |
|  $40k |_.-'                                    | Chronic (>60 Days):    $12,200 (12 Students)     |
|   $0k |__________________                      | [ Generate Defaulters Notice List ]              |
+---------------------------------------------------------------------------------------------------+
| RECENT PAYMENT RECEIPTS ISSUED                 | OPERATIONAL EXPENSE VOUCHERS                     |
| * #8402 - Aarav Patel (10-A)   - $650.00 (Cash)| * EV-104 - Lab Chemical Supplies      - $420.00  |
| * #8401 - Priya Singh (8-B)    - $450.00 (Bank)| * EV-103 - Bus Fleet Diesel (Oct)     - $1,850.00|
| * #8400 - Rohan Gupta (11-A)   - $800.00 (Cheq)| * EV-102 - Campus Fiber Internet      - $210.00  |
| [ View Collections Register ]                  | [ Record New Expense Voucher ]                   |
+---------------------------------------------------------------------------------------------------+
```

### 7.2 Functional Specifications
- **Realization Gauge:** Visual percentage meter indicating realized revenue against invoiced billing.
- **Arrears Aging Analysis:** 3-tier categorization (0–30 days, 31–60 days, >60 days) to assist bursar follow-up.
- **Quick Receipt Generator:** Directly opens cash/cheque receipt drawer.
- **API Dependencies:**
  - `GET /api/v1/finance/dashboard`
  - `GET /api/v1/finance/reports/collections`
  - `GET /api/v1/finance/reports/outstanding`
  - `POST /api/v1/fees/expenses`
