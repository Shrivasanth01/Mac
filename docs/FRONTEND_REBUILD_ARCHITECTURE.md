# MM Education Suite — Frontend Rebuild Architecture Specification
## Complete Frontend Re-Engineering Blueprint (Stage A)

**Product:** MM Education Suite (MMES)  
**Target Stack:** Next.js 16.4.3 (Turbopack, App Router) • React 19.3 • TypeScript 5.8 • Tailwind CSS v4  
**Date:** November 2026  
**Status:** Architecture Discovery & Foundation Plan  

---

## 1. Executive Summary & Strategic Objective

The MM School Management System backend represents a mature, feature-complete enterprise platform spanning 22 distinct operational domains, 491 API operations, comprehensive double-entry finance, CCE examination governance, fleet telematics, and multi-tenant security isolation.

However, the existing frontend architecture—while functional and currently passing all tests—was iteratively built as monolithic single-page components. To transform this into **MM Education Suite**—a world-class, commercial-grade institutional SaaS product—we are executing a **ground-up frontend re-engineering**.

### Non-Negotiable Core Principle
> **The backend is immutable and established.** The new frontend will interface with existing RESTful contracts (`/api/v1/*`), existing JWT auth lifecycles, and existing database models without altering schemas, business rules, or backend endpoints. The existing frontend files remain completely intact as a reference and live fallback throughout Stage A and subsequent rebuild phases.

---

## 2. Assessment of Existing Frontend & Architectural Bottlenecks

An audit of `frontend/src` reveals five major architectural bottlenecks in the legacy implementation:

### 2.1 Monolithic Screen Architectures
The legacy pages pack data fetching, complex mathematical derivations, 8–15 separate modal dialog states, table filtering, and inline styling into single massive files:
- `frontend/src/app/fees/page.tsx`: **3,285 lines**
- `frontend/src/app/examinations/page.tsx`: **2,465 lines**
- `frontend/src/app/reports/page.tsx`: **1,635 lines**
- `frontend/src/app/parent/page.tsx`: **1,585 lines**
- `frontend/src/app/portal/page.tsx`: **1,410 lines**
- `frontend/src/app/students/page.tsx`: **1,385 lines**
- `frontend/src/app/admissions/page.tsx`: **1,280 lines**

*Impact:* High cognitive load, difficulty isolating bugs, severe re-render waterfalls, and inability to unit-test sub-components independently.

### 2.2 Monolithic API Client (`lib/api.ts`)
The legacy API client is a single **4,380-line** file containing over 280 interfaces and 150 class methods. A change in a single types definition invalidates the entire module cache.

*Solution:* Sliced API architecture where each domain has its own typed client (`lib/api/students.api.ts`, `lib/api/finance.api.ts`) unified through a common authenticated HTTP client.

### 2.3 Unmanaged Server Cache & Raw `useEffect` Waterfalls
In the legacy frontend, all data is fetched using raw `useEffect` hooks with local `useState`:
- No request deduplication.
- No automatic revalidation on window focus.
- No optimistic UI mutations (users wait for server roundtrips before seeing updates).
- Frequent flashing loading spinners on routine tab navigation.

*Solution:* Implementation of a lightweight, modern query caching layer with standardized query keys and optimistic mutation pipelines.

### 2.4 Modal Stacking Anti-Pattern
Every action (viewing student details, entering marks, recording payments, creating bus stops) triggers a full-screen centered modal dialog. Users lose page context and cannot reference underlying tabular records.

*Solution:* Replacement of modal overload with **Slide-Over Contextual Inspection Panels** (Apple-style right-side sheets) and inline expandable workspaces.

### 2.5 Rigid Navigation vs Contextual Workspaces
The existing navigation is a rigid vertical list of 29 flat links. Whether a user is a School Administrator checking high-level audit logs or a Teacher recording first-period attendance, the layout looks almost identical.

*Solution:* **Persona-Tailored Workspaces** with a global spotlight command bar (`⌘K` / `Ctrl+K`), contextual toolbars, and task-focused dashboards.

---

## 3. Proposed Target Frontend Architecture

The new frontend adopts a strict **Feature-Sliced Architecture (FSA)** with clean separation of concerns:

```
frontend/src/
├── app/                              # Next.js App Router (Thin routing shell)
│   ├── (auth)/
│   │   ├── login/                    # Minimalist Apple-inspired login
│   │   └── forgot-password/
│   ├── (workspace)/                  # Authenticated application shell
│   │   ├── dashboard/                # Executive Command Center (Admin/Principal)
│   │   ├── teacher/                  # Educator Studio
│   │   ├── portal/                   # Student Learning Hub
│   │   ├── parent/                   # Family Gateway
│   │   ├── finance/                  # Treasury Workbench (Fees, Invoices, Accounting)
│   │   ├── academics/                # Curriculum, Classes, Timetable
│   │   ├── admissions/               # Applicant Funnel Pipeline
│   │   ├── students/                 # Student Directory & Lifecycle
│   │   ├── examinations/             # CCE Exams, Marks, Report Cards
│   │   ├── operations/               # Transport, Library, Hostel, Inventory
│   │   ├── communication/            # Notices, Circulars, Messages
│   │   ├── analytics/                # Reports & Intelligence
│   │   ├── monitoring/               # System Observability & Audit
│   │   └── settings/                 # Institutional Configuration & RBAC
│   ├── layout.tsx                    # Root HTML, Fonts, Global Providers
│   └── globals.css                   # MMES Design Tokens & Base Utilities
│
├── core/                             # Foundational application infrastructure
│   ├── auth/                         # Token management, refresh loops, session hooks
│   ├── rbac/                         # Permission gates, role capabilities, route guards
│   ├── config/                       # Brand constants, environment, endpoints
│   └── errors/                       # Global error boundaries, logging triggers
│
├── lib/
│   ├── api/                          # Domain-sliced API clients
│   │   ├── client.ts                 # Base fetch wrapper with auth interceptors
│   │   ├── auth.api.ts
│   │   ├── students.api.ts
│   │   ├── academics.api.ts
│   │   ├── admissions.api.ts
│   │   ├── attendance.api.ts
│   │   ├── timetable.api.ts
│   │   ├── examinations.api.ts
│   │   ├── finance.api.ts
│   │   ├── portals.api.ts
│   │   ├── communication.api.ts
│   │   ├── transport.api.ts
│   │   ├── library.api.ts
│   │   ├── hostel.api.ts
│   │   ├── inventory.api.ts
│   │   ├── reports.api.ts
│   │   └── monitoring.api.ts
│   ├── formatters/                   # Currency (INR), dates, academic roll numbers
│   └── utils/                        # Class merging, DOM helpers, file downloaders
│
├── components/
│   ├── ui/                           # Atomic Apple-inspired UI primitives
│   │   ├── Button/                   # Primary, Secondary, Ghost, Destructive
│   │   ├── Input/                    # Text, Number, Search, Password
│   │   ├── Select/                   # Searchable Combobox, Multi-select
│   │   ├── Badge/                    # Semantic status chips
│   │   ├── Card/                     # Minimal white surfaces with sandstone border
│   │   ├── Drawer/                   # Right slide-over inspection sheets
│   │   ├── Modal/                    # Centered accessible dialogs
│   │   ├── DataTable/                # Virtualized table with sort, filter, selection
│   │   ├── StatCard/                 # KPI cards with tabular numerals & micro-trends
│   │   ├── Tabs/                     # Apple-style segmented controls
│   │   ├── CommandBar/               # Global Command-K spotlight palette
│   │   ├── Toast/                    # Accessible non-blocking notifications
│   │   └── Skeleton/                 # Shimmer placeholder loaders
│   ├── layout/                       # Application shell components
│   │   ├── AppShell.tsx              # Unified layout container
│   │   ├── Sidebar.tsx               # Compact, expandable navigation dock
│   │   ├── Topbar.tsx                # Context bar, school badge, spotlight trigger
│   │   ├── CommandPalette.tsx        # Global ⌘K search component
│   │   └── Breadcrumbs.tsx           # Hierarchical navigational trail
│   └── documents/                    # Official print layouts
│       ├── InstitutionalDocumentHeader.tsx
│       └── InstitutionalDocumentFooter.tsx
│
├── features/                         # Feature domain modules (Business logic + UI)
│   ├── admissions/                   # Funnel kanban, applicant review, document verification
│   ├── attendance/                   # Daily grid, period sheet, behavioral alert resolver
│   ├── examinations/                 # Datesheet planner, mark entry matrix, CCE card preview
│   ├── finance/                      # Invoice generator, payment collector, ledger reconcile
│   ├── students/                     # Profile dossier, guardian links, transfer wizard
│   ├── timetable/                    # Drag-and-drop schedule, conflict inspector
│   └── transport/                    # Fleet tracker, stop sequence editor, passenger manifest
│
└── types/                            # TypeScript domain definitions
    ├── auth.types.ts
    ├── student.types.ts
    ├── finance.types.ts
    ├── exam.types.ts
    └── common.types.ts
```

---

## 4. Modern Data Layer & Query Architecture

### 4.1 Base Authenticated Client (`lib/api/client.ts`)
A lightweight, typed wrapper over browser `fetch`:
- **Automatic Token Injection:** Attaches `Authorization: Bearer <token>` on all `/api/v1/*` calls.
- **Unified Error Handling:** Catches 401 Unauthorized and safely triggers session refresh or redirection.
- **Tenant Context Preservation:** Transparently handles multi-school tenant headers when operating in multi-campus mode.

### 4.2 Standardized Query Keys & Caching
All remote data is accessed through typed custom hooks with predictable cache invalidation keys:
- `['students', { classId, sectionId, search }]`
- `['invoices', { status, studentId }]`
- `['attendance', { date, sectionId }]`
- `['examination', examId, 'datesheet']`

When an action occurs (e.g., student marks saved), only the specific cache key `['marks', examSubjectId]` is invalidated, preventing full-screen reloads.

---

## 5. Next-Generation User Experience Paradigms

### 5.1 Global Command Bar (`⌘K` / `Ctrl+K`)
An Apple Spotlight-inspired search bar accessible anywhere in the application:
- Search students by name, roll number, or admission ID.
- Search invoices by invoice number or guardian contact.
- Jump to any screen instantly without browsing menus.
- Trigger quick actions: *"Enroll Student"*, *"Record Fee Payment"*, *"Send Emergency Alert"*, *"Generate Report Card"*.

### 5.2 Slide-Over Detail Drawers (Replacing Modals)
When a user clicks a student row, invoice, or bus route:
- Instead of a jarring modal popup, an elegant **right-hand slide-over drawer** opens smoothly.
- The user can inspect the full profile, view fee ledgers, and edit records while the main table remains visible in the background.

### 5.3 Segmented Control Tabs (Replacing Clunky Sub-Menus)
Sub-views within a screen (e.g., Examinations: Datesheet, Eligibility, Marks, Grading, Report Cards) use iOS/macOS-style **segmented controls** with smooth active pill transitions.

---

## 6. Role-Specific Workspace Blueprints

| Persona | Core Workspace Concept | Primary Daily Workflows |
|---|---|---|
| **School Administrator** | **Executive Operations Command Center** | System health, fee recovery metrics, daily staff/student attendance velocity, real-time audit ledger, quick configuration. |
| **Principal / Academic Head** | **Academic Leadership Console** | Curriculum completion tracking, CCE examination approvals, teacher allocations, disciplinary & attendance alerts. |
| **Educator / Teacher** | **Educator Studio** | Class mentor roster, 1-click period attendance, quick marks submission matrix, homework publishing & grading. |
| **Student** | **Student Learning Hub** | Today's schedule & room allocation, pending homework tasks, digital report card vault, fee clearance receipts. |
| **Parent / Guardian** | **Family Gateway** | Multi-child switcher, real-time attendance regularity, online tuition settlement, direct faculty messaging. |
| **Finance Officer / Bursar** | **Treasury Workbench** | Invoicing queue, fee collection counter with instant receipt generation, bank reconciliation, expense ledger. |
| **Operations (Transport/Library/Hostel)** | **Operational Stations** | Dedicated high-density consoles for fleet tracking, circulation desks, bed allocations, and stock movements. |

---

## 7. Migration, Verification & Fallback Strategy

To ensure zero downtime and protect the integrity of ongoing school operations, the rebuild will follow a **non-destructive, dual-track rollout**:

1. **Non-Destructive Coexistence:**
   - Existing frontend files in `frontend/src/app` remain intact and functional.
   - The new architecture components and features are established in structured modular directories (`frontend/src/features/`, `frontend/src/core/`, `frontend/src/lib/api/`).
2. **Side-by-Side Verification:**
   - Each newly designed screen will be verified against the exact same backend API endpoints and SQLite database.
   - Both `npm run build` and `pytest -q` must continue to pass with 100% success rate on every iteration.
3. **Seamless Transition:**
   - Once all persona workspaces are validated, the route pointers in `frontend/src/app` are transitioned to consume the feature-sliced components cleanly.

---

## 8. Summary of Technical Boundaries
- **No changes to FastAPI backend code.**
- **No changes to SQLite database tables or schemas.**
- **No hardcoded mock data.**
- **Preserve all existing permissions and RBAC rules.**
- **Strict adherence to the official MM Education Suite visual tokens.**

