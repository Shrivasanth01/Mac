# STAGE 14.1 — IMPLEMENTATION ROADMAP & STAGING STRATEGY
## MM Education Suite — Phased Execution Blueprint (Stages 14.2 – 14.10)

**Product Name:** MM Education Suite (MMES)  
**Document ID:** MMES-DOC-14-1-ROADMAP  
**Date:** November 2026  
**Status:** Certified Implementation Roadmap  

---

## 1. Executive Summary & Phased Execution Strategy

To ensure zero operational disruption, absolute stability of the existing FastAPI backend, and rigorous quality assurance, the frontend transformation of **MM Education Suite** is divided into **9 sequential, milestone-driven stages** following this discovery phase (Stage 14.1).

### Phasing Principles
1. **Incremental Implementation:** Foundational design tokens and core UI primitives are built and verified first.
2. **Bottom-Up Composition:** Primitives feed into the application shell, which then powers role-specific workspaces.
3. **No Breaking Changes:** Each stage must compile cleanly with `npm run build` and pass all automated tests before advancing.
4. **Fallback Preservation:** The legacy `frontend/` directory remains completely intact and deployable until final cutover in Stage 14.10.

---

## 2. Master Implementation Roadmap

```
Stage 14.1: Discovery & Architecture Blueprint (Current - COMPLETE)
   │
   ▼
Stage 14.2: Design Tokens, Core Primitives & Typography Engine
   │
   ▼
Stage 14.3: Application Shell, Command Palette & Unified Navigation
   │
   ▼
Stage 14.4: Administrator & Executive Portal Redesign
   │
   ▼
Stage 14.5: Principal & Academic Leadership Portal Redesign
   │
   ▼
Stage 14.6: Teacher & Classroom Instruction Portal Redesign
   │
   ▼
Stage 14.7: Student Learning Portal ("My Learning") Redesign
   │
   ▼
Stage 14.8: Parent Portal ("Family Connect") Redesign
   │
   ▼
Stage 14.9: Institutional Finance, Bursar & Operations Workspaces Redesign
   │
   ▼
Stage 14.10: End-to-End Integration, System-Wide QA & Production Cutover
```

---

## 3. Detailed Stage Breakdown & Deliverables

### Stage 14.2: Design Tokens, Core Primitives & Typography Engine
- **Focus:** Foundations, styles, and reusable atomic components.
- **Key Deliverables:**
  - Update `frontend-v2/src/app/globals.css` with the complete Tailwind v4 `@theme` block containing Warm Ivory (`#F7F4EF`), Pure White (`#FFFFFF`), Walnut Brown (`#76533E`), Deep Espresso (`#33271F`), Sandstone (`#D8C5B3`), and Muted Taupe (`#A58A73`).
  - Configure Inter font with tabular numerals (`tnum`).
  - Build the 24 atomic UI components documented in the component blueprint (`Button`, `Input`, `Select`, `DataTable`, `Modal`, `Drawer`, `Badge`, `Card`, `Toast`, etc.).
  - Establish component test suite to verify rendering and keyboard interactions.
- **Acceptance Criteria:** `npm run build` succeeds; all UI components render in an isolated preview without errors.

### Stage 14.3: Application Shell, Command Palette & Unified Navigation
- **Focus:** Macro-layout, navigation, and global shortcuts.
- **Key Deliverables:**
  - Redesign `Sidebar.tsx`: Collapsible 240px expanded / 64px rail with Deep Espresso monogram badge and active pill indicators.
  - Redesign `Topbar.tsx`: Sticky 56px header with breadcrumb trail, role switcher, and notification bell.
  - Implement universal `CommandPalette.tsx` (`⌘K` / `Ctrl+K`) supporting instant fuzzy search across all 59 routes and quick actions.
  - Implement mobile off-canvas drawer navigation for viewports `< 1024px`.
- **Acceptance Criteria:** Keyboard navigation, sidebar collapse/expand animations, and role-based link filtering pass verification.

### Stage 14.4: Administrator & Executive Portal Redesign
- **Focus:** Operations command center and governance interfaces (19 pages).
- **Key Deliverables:**
  - Executive Overview dashboard (`/admin`) with tabular KPIs, admissions pipeline, and audit trail feed.
  - Redesign Student, Teacher, and Guardian master directories with sortable, filterable `DataTable` and detail drawers.
  - Redesign Admissions funnel with visual stage progression chips.
  - Redesign Academics, Timetable Matrix, Examinations, and Operations (Transport, Hostel, Library, Inventory).
  - Redesign Governance pages (Users, Roles & RBAC, Monitoring, Audit).
- **Acceptance Criteria:** All administrative CRUD workflows function against actual backend APIs; zero regressions.

### Stage 14.5: Principal & Academic Leadership Portal Redesign
- **Focus:** Academic governance and pedagogical oversight (7 pages).
- **Key Deliverables:**
  - Principal Command Center (`/principal`) with Academic Performance Index, teacher workload distribution, and syllabus progress.
  - Curriculum Oversight (`/principal/academics`) and Teacher Evaluations (`/principal/staff`).
  - Institutional Attendance & Chronic Absenteeism Analytics (`/principal/attendance`).
  - Executive Approvals Queue for examination marks publication and student stream transfers.
- **Acceptance Criteria:** Principal workspace reflects high-level pedagogical analytics and approval workflows without administrative clutter.

### Stage 14.6: Teacher & Classroom Instruction Portal Redesign
- **Focus:** Educator daily cockpit and classroom workflows (8 pages).
- **Key Deliverables:**
  - Educator Cockpit (`/educator`) highlighting next teaching period, room number, and pending attendance alerts.
  - Daily Period Schedule (`/educator/schedule`) with chronological period blocks.
  - Homeroom Attendance Quick-Mark (`/educator/attendance`) supporting bulk mark-present and one-click finalization.
  - Homework Assignment Creator & Submissions Queue (`/educator/homework`).
  - Assessment Marks Entry Gradebook (`/educator/marks`) with auto-calculating totals.
- **Acceptance Criteria:** Teachers can record attendance and enter examination marks in under 60 seconds with full backend persistence.

### Stage 14.7: Student Learning Portal ("My Learning") Redesign
- **Focus:** Student-first learning cockpit and academic transparency (8 pages).
- **Key Deliverables:**
  - My Learning dashboard (`/student`) with today's timetable, pending homework deadlines, and attendance meter.
  - Timetable view (`/student/timetable`) with room and teacher badges.
  - Homework submission portal (`/student/homework`) with online text/file upload.
  - Examination results and term report card PDF download (`/student/results`).
  - Fee status summary (`/student/fees`) and school circulars (`/student/announcements`).
- **Acceptance Criteria:** Students can submit homework, view grades, and download report cards with an encouraging, distraction-free interface.

### Stage 14.8: Parent Portal ("Family Connect") Redesign
- **Focus:** Guardian reassurance, sibling switching, and fee transparency (9 pages).
- **Key Deliverables:**
  - Family Connect dashboard (`/guardian`) with instant multi-child switcher (`ParentContext`).
  - Real-time daily attendance confidence card (arrival time, bus route, status).
  - Academic progress meters and term examination results.
  - Transparent fee ledger (`/guardian/fees`) displaying itemized tuition/transport billing, receipts, and outstanding dues.
  - Direct communication channel with class teachers and administrative notices.
- **Acceptance Criteria:** Sibling switching instantly updates attendance, timetable, results, and fee balances with zero page reload.

### Stage 14.9: Institutional Finance, Bursar & Operations Workspaces Redesign
- **Focus:** Double-entry ledger, receipting, expenses, and campus facilities (6 finance + 4 operations pages).
- **Key Deliverables:**
  - Bursar Command Center (`/finance`) with real-time fee realization meter, collections run-rate, and arrears aging breakdown.
  - Fee Collections Register (`/finance/collections`) with quick cash/cheque/bank receipting drawer.
  - Invoices & Fee Structure Assignments (`/finance/invoices`).
  - Operational Expense Vouchers (`/finance/expenses`) and Procurement Orders (`/finance/procurement`).
  - Financial Audit & Defaulters Reports (`/finance/reports`).
- **Acceptance Criteria:** Accurate fee balances, receipt PDF generation, and double-entry expense reconciliation verified.

### Stage 14.10: End-to-End Integration, System-Wide QA & Production Cutover
- **Focus:** System-wide audit, cross-browser validation, accessibility certification, and cutover.
- **Key Deliverables:**
  - Execute end-to-end user acceptance testing across all 17 roles and 59 routes.
  - Audit WCAG 2.1 AA accessibility compliance, keyboard navigation, and contrast ratios.
  - Performance benchmarking (Lighthouse score > 90 across Performance, Accessibility, Best Practices).
  - Production deployment build verification (`npm run build`).
  - Provide cutover guide to route production traffic to `frontend-v2/` while safely archiving `frontend/`.
- **Acceptance Criteria:** Zero console errors, zero failed tests, 100% route coverage, final stakeholder sign-off.

---

## 4. Risk Mitigation & Rollback Protocol

| Risk Category | Potential Impact | Mitigation Strategy |
|---|---|---|
| **API Contract Mismatch** | Frontend component fails to parse backend response | Strict adherence to `docs/STAGE_14_1_API_DEPENDENCY_MAP.md` and Pydantic schemas. Client-level `ApiError` normalization prevents crashes. |
| **RBAC Route Leakage** | Unauthorized role views sensitive financial/student data | Mandatory `RoleGuard.tsx` wrapping all workspaces; backend permissions enforcement remains active on every endpoint. |
| **Multi-Child State Desync** | Guardian views Child A's attendance with Child B's fee ledger | `ParentContext` strictly synchronizes all sub-routes to `selectedChildId`; route change invalidates and re-fetches ward-specific caches. |
| **Build Regression** | TypeScript or CSS compilation errors break staging build | Automated verification with `npm run build` at every stage boundary. |
| **Emergency Rollback** | Critical defect discovered in production | Web server proxy can be instantly pointed back to `frontend/` within 30 seconds with zero data loss. |
