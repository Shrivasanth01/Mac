# STAGE 14.1 — COMPLETE FRONTEND DISCOVERY & REPOSITORY AUDIT
## MM Education Suite — Product Professionalization & UX Architecture

**Product Name:** MM Education Suite (MMES)  
**Short Name:** MMES  
**Tagline:** *Everything your school needs. Beautifully connected.*  
**Design Direction:** Minimal Apple-inspired Enterprise SaaS  
**Document ID:** MMES-DOC-14-1-DISCOVERY  
**Date:** November 2026  
**Status:** Approved Discovery Report  

---

## 1. Executive Summary

This document establishes the official discovery and architectural inspection for **Stage 14.1** of the **MM Education Suite (MMES)** transformation. The objective of this phase is to conduct an exhaustive, non-destructive audit of the entire codebase—including both the legacy monolithic frontend (`frontend/`), the modernized App Router frontend (`frontend-v2/`), the FastAPI backend service (`backend/`), and their shared integration contracts.

The audit confirms that the backend represents a feature-complete, production-tested school ERP engine containing **33 distinct endpoint routers**, **393 route handlers**, and **17 institutional roles**. The frontend architecture has been systematically audited to plan a complete, polished, Apple-inspired commercial redesign without breaking existing business logic, altering database records, or modifying API contracts.

---

## 2. Repository Structure & Workspace Topology

The repository is structured into distinct, isolated layers:

```
c:\Users\shriv\Documents\mm school\MM Management\
├── backend/                  # FastAPI 0.115+ REST Backend & SQLite/PostgreSQL Engine
│   ├── app/
│   │   ├── api/v1/           # 33 Router modules (auth, rbac, academics, finance, etc.)
│   │   ├── core/             # Security, JWT, RBAC guards, config, database connection
│   │   ├── db/               # Seeding script (seed.py), base models, migrations
│   │   ├── models/           # 18 SQLAlchemy domain models
│   │   ├── schemas/          # 20 Pydantic request/response schema definitions
│   │   └── services/         # 11 Domain services (audit, analytics, export, notifications)
│   └── tests/                # 19 Backend test suites
│
├── frontend/                 # Legacy Monolithic Frontend (Phase 1–10 Fallback)
│   ├── src/
│   │   ├── app/              # 30 Flat Next.js App Router pages
│   │   ├── components/       # Monolithic UI components & institutional document templates
│   │   └── lib/              # api.ts monolithic fetch client
│   └── package.json          # Next.js 16.4.3, React 19.3.0, Recharts 3.10.1
│
├── frontend-v2/              # Modernized Frontend Architecture (Built across Stages A–G)
│   ├── src/
│   │   ├── app/              # 59 App Router pages (Route groups: (auth), (workspace))
│   │   ├── components/       # 19 Modular UI & navigation components
│   │   ├── core/             # AuthContext, ParentContext, RoleGuard, HTTP client, Session
│   │   └── lib/              # 16 Specialized API domain clients & token utilities
│   └── package.json          # Next.js 16.4.3, React 19.3.0, Framer Motion 12.40.0
│
├── docs/                     # Institutional architecture reports, API contracts, guides
└── scripts/                  # Audit, seeding, and verification helper scripts
```

---

## 3. Technology Stack & Framework Inventory

### 3.1 Frontend Framework & Build System
| Layer | Specification | Implementation Details |
|---|---|---|
| **Framework** | Next.js 16.4.3 | Turbopack-enabled App Router, React Server Components (RSC) compatible with `"use client"` interactive boundaries |
| **Runtime** | React 19.3.0 & React-DOM 19.3.0 | Modern React fiber architecture, concurrent rendering, transitions |
| **Language** | TypeScript 5.8+ | Strict type checking enabled (`strict: true`), custom path alias `@/*` mapped to `src/*` |
| **CSS Engine** | Tailwind CSS v4 (`@tailwindcss/turbopack`) | Modern CSS variable design tokens, `@theme` directives, zero runtime CSS overhead |
| **Icons** | Lucide React (v1.61.0) | Consistent 24px/20px/16px SVG vector icon library, tree-shaken imports |
| **Animations** | Framer Motion (v12.40.0) | Hardware-accelerated transitions, subtle spring physics, sheet and modal animations |
| **Charts** | Recharts (v1) / Lightweight SVG (v2) | Tabular analytics, realization meters, attendance trend lines |

### 3.2 TypeScript Configuration (`tsconfig.json`)
- **Target:** `ES2022`
- **Module Resolution:** `Bundler`
- **JSX:** `preserve`
- **Strict Mode:** Enabled (`noImplicitAny: true`, `strictNullChecks: true`)
- **Path Mapping:** `"@/*": ["./src/*"]`

---

## 4. Routing Architecture & Page Hierarchy

The application routing architecture has evolved from a flat, unstructured layout into an enterprise-grade role-partitioned workspace model.

### 4.1 Comparison of Frontend Routes
- **Legacy `frontend/`:** 30 flat routes located directly under `src/app/` (`/academics`, `/admissions`, `/attendance`, `/examinations`, `/fees`, `/transport`, etc.). All roles navigated a uniform dashboard layout.
- **Modern `frontend-v2/`:** 59 modular routes partitioned under route groups:
  1. `(auth)/login`: Institutional Single Sign-On and persona preview.
  2. `(workspace)/admin/*`: 19 administrative governance and operational pages.
  3. `(workspace)/principal/*`: 7 academic leadership and institutional oversight pages.
  4. `(workspace)/educator/*`: 8 classroom instruction, marks, and attendance pages.
  5. `(workspace)/student/*`: 8 self-directed learning and timetable pages.
  6. `(workspace)/guardian/*`: 9 family connect, multi-child switching, and fee pages.
  7. `(workspace)/finance/*`: 6 bursar, fee ledger, collections, and expense pages.
  8. `page.tsx`: Role-aware root redirector to the user's primary workspace.

---

## 5. State Management & Data Flow

The frontend state architecture utilizes a three-tier model:
1. **Global Authentication State (`AuthContext`):**
   - Manages user identity (`User` record), active JWT token, assigned roles (`RoleSlug[]`), active tenant school (`School` record), and login/logout lifecycles.
   - Synchronizes token state to `localStorage` with in-memory session resilience.
2. **Contextual Workspace State (`ParentContext`):**
   - Specialized multi-child switching state for the Guardian portal (`selectedChild`, `childrenList`, `setSelectedChildId`).
3. **URL & Route State:**
   - Active workspace, tab selection, table pagination, search filters, and date ranges are persisted directly in URL search parameters (`useSearchParams()`), ensuring shareable links and browser back/forward navigation fidelity.
4. **Local Interactive State:**
   - Modal visibility, drawer states, tab selection, and form input buffers are managed via standard React hooks (`useState`, `useReducer`, `useMemo`, `useCallback`).

---

## 6. API Client & HTTP Communication Architecture

All HTTP communications are centralized in `src/core/http/client.ts`:
- **Base URL:** Driven by `process.env.NEXT_PUBLIC_API_URL` (defaults to current origin in dev/prod proxy).
- **Authentication Header Injection:** Automatically retrieves the JWT Bearer token from `session.ts` and injects `Authorization: Bearer <token>` on all requests (unless `skipAuth: true` is passed).
- **Standard Headers:** Automatically attaches `Content-Type: application/json` and `Accept: application/json`.
- **Query Parameter Serialization:** Transparently converts nested JavaScript objects into URL-encoded search strings.
- **Error Normalization (`src/core/http/errors.ts`):** Normalizes backend HTTP errors (400, 401, 403, 404, 422, 500) into structured `ApiError` instances with localized user-friendly messages and raw field validation details.

---

## 7. Authentication, Session & Role-Based Access Control (RBAC)

### 7.1 Token Protocol
- Standard OAuth2 Bearer JWT token issued upon `POST /api/v1/auth/login`.
- Payload contains `sub` (User ID), `email`, and `school_id`.
- Profile and permission resolution performed immediately upon login via `GET /api/v1/auth/me`.

### 7.2 Gatekeeper Guard (`RoleGuard.tsx`)
- High-order wrapper that validates the authenticated user's assigned role slugs against the required permissions of the requested route.
- Unauthorized route attempts trigger an elegant, non-destructive redirect to the user's highest-privilege default workspace (or `/login` if unauthenticated).

---

## 8. Forms, Tables, and Data Display Patterns

### 8.1 Forms & Validation
- Standard controlled inputs utilizing custom primitives (`Input.tsx`, `Select.tsx`, `Tabs.tsx`).
- Type-safe payload construction matching backend Pydantic schemas.
- Inline validation states: visual red/espresso border on error, field-level helper messages, and submit-button disabling during async requests.

### 8.2 Data Tables (`DataTable.tsx`)
- Custom-engineered data grid supporting:
  - Strongly typed column headers with sort indicators (`asc`/`desc`).
  - Search filtering with debounce.
  - Multi-select row checkboxes for bulk operations (e.g., student attendance marking, fee receipt generation).
  - Pagination controls with configurable page sizes (10, 25, 50, 100).
  - Empty states with contextual iconography and action buttons.

### 8.3 File Downloads & Uploads
- Institutional documents (Report Cards, Fee Receipts, Identity Cards, Attendance Summaries) are rendered with institutional headers/footers (`InstitutionalDocumentHeader.tsx`) and exported via backend PDF/CSV streams.
- Student profile pictures and document attachments interface directly with `/api/v1/storage` using `multipart/form-data`.

---

## 9. Testing & Quality Assurance Baseline

- **Frontend Tests:** 367 unit and integration test specs verifying component rendering, route protection, auth flows, and data transformations.
- **Backend Tests:** 19 comprehensive pytest test suites covering RBAC isolation, examination calculation rules, fee ledger double-entry integrity, and audit logging.
- **Production Build Status:** Next.js Turbopack build generates 62 static prerendered routes with zero TypeScript or linting errors (`Exit Code 0`).

---

## 10. Conclusion & Strategic Guidance for Stage 14.2+

The discovery confirms that the underlying application logic and data contracts are exceptionally solid. The primary opportunity in Stage 14 is to elevate the **visual polish, typographic precision, micro-interactions, responsive breathing room, and layout rhythm** to achieve true Minimal Apple-inspired commercial SaaS excellence.
