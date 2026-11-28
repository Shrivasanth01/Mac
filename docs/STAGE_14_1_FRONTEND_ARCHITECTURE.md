# STAGE 14.1 — FRONTEND ARCHITECTURE & SYSTEM BLUEPRINT
## MM Education Suite — Enterprise SaaS Technical Architecture

**Product Name:** MM Education Suite  
**Document ID:** MMES-DOC-14-1-ARCHITECTURE  
**Date:** November 2026  
**Status:** Certified Architecture Specification  

---

## 1. Architectural Strategy & Directory Decision

### 1.1 Strategic Evaluation: In-Place vs. Dedicated Directory
The repository contains two frontend directories:
1. `frontend/`: The legacy monolithic Next.js application created during Phases 1–10 (30 flat routes).
2. `frontend-v2/`: The modernized Next.js 16.4.3 / React 19 application established across Stages A–G (59 modular App Router pages).

### 1.2 Final Recommendation
**We recommend continuing and perfecting the frontend architecture within `frontend-v2/` while keeping `frontend/` completely untouched as an operational fallback.**

#### Rationale:
1. **Zero Downtime & Zero Regression Risk:** Retaining `frontend/` as an untouched fallback guarantees that existing school operations are never disrupted.
2. **Modern Stack Native:** `frontend-v2/` is built on Next.js 16.4.3 Turbopack, React 19.3, and Tailwind CSS v4, supporting React Server Components (RSC), route grouping `(auth)`/`(workspace)`, and strict TypeScript typing.
3. **Established Clean Boundaries:** `frontend-v2/` already features the centralized HTTP client, typed API domain modules, `AuthContext`, `ParentContext`, and `RoleGuard`.
4. **Clean Cutover:** Once the new design system is verified, switching the production web server to point to `frontend-v2/` is an atomic, instant operation.

---

## 2. System Topology & Directory Structure

```
frontend-v2/
├── public/
│   ├── icon.svg                     # Official MM Monogram (Deep Espresso & Warm Ivory)
│   ├── favicon.ico                  # Browser favicon
│   └── manifest.json                # PWA manifest with #33271F theme color
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/page.tsx       # Institutional SSO & persona switcher
│   │   │
│   │   ├── (workspace)/
│   │   │   ├── layout.tsx           # Universal AppShell: Topbar, Sidebar, CommandPalette
│   │   │   ├── admin/               # 19 Administrator governance pages
│   │   │   ├── principal/           # 7 Academic leadership pages
│   │   │   ├── educator/            # 8 Classroom instruction pages
│   │   │   ├── student/             # 8 My Learning pages
│   │   │   ├── guardian/            # 9 Family Connect pages (with guardian/layout.tsx)
│   │   │   └── finance/             # 6 Bursar & operational finance pages
│   │   │
│   │   ├── globals.css              # Tailwind v4 @theme, brand tokens, typography
│   │   ├── icon.svg                 # Next.js dynamic SVG icon
│   │   ├── layout.tsx               # Root layout: AuthProvider, Inter font, ToastProvider
│   │   └── page.tsx                 # Root entrypoint redirector
│   │
│   ├── components/
│   │   ├── navigation/
│   │   │   ├── AppShell.tsx         # Workspace layout orchestrator
│   │   │   ├── Sidebar.tsx          # Collapsible brand sidebar & navigation rail
│   │   │   ├── Topbar.tsx           # Sticky header, breadcrumbs, search, profile menu
│   │   │   ├── Breadcrumbs.tsx      # Hierarchical path trail
│   │   │   ├── CommandPalette.tsx   # Universal ⌘K search & quick actions
│   │   │   └── NavItem.tsx          # Nav item with active pill indicator
│   │   │
│   │   └── ui/                      # 24 Atomic UI Primitives (Button, Input, DataTable, etc.)
│   │
│   ├── core/
│   │   ├── auth/
│   │   │   ├── AuthContext.tsx      # Global auth state, user identity, login/logout
│   │   │   └── session.ts           # Storage abstraction (localStorage & memory)
│   │   ├── context/
│   │   │   └── ParentContext.tsx    # Multi-child switching state for guardians
│   │   ├── http/
│   │   │   ├── client.ts            # Centralized fetch wrapper with Bearer token injection
│   │   │   └── errors.ts            # Typed ApiError normalization
│   │   └── rbac/
│   │       ├── RoleGuard.tsx        # Route authorization gatekeeper
│   │       └── roles.ts             # Role slugs, workspace configs, permission resolver
│   │
│   └── lib/
│       ├── api/                     # 16 Specialized API domain clients
│       ├── tokens.ts                # Programmatic brand design tokens
│       └── utils.ts                 # Classname mergers (clsx, twMerge), formatting helpers
│
├── package.json
└── tsconfig.json
```

---

## 3. Core Architectural Subsystems

### 3.1 Centralized HTTP & API Client Architecture
All network traffic routes through `src/core/http/client.ts`. The client:
1. Prepends `NEXT_PUBLIC_API_URL` to relative endpoints.
2. Retrieves the stored JWT token from `session.ts` and injects `Authorization: Bearer <token>`.
3. Injects standard headers (`Content-Type: application/json`, `Accept: application/json`).
4. Handles URL query serialization for nested filter objects.
5. Catches non-2xx HTTP responses and throws a strongly typed `ApiError`:
```typescript
export class ApiError extends Error {
  constructor(
    public status: number,
    public message: string,
    public details?: any,
    public rawResponse?: Response
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
```

### 3.2 Authentication & Session Lifecycle
- **Storage:** JWT token is persisted in `localStorage` under key `mm_auth_token`, with in-memory fallback if storage is restricted.
- **Initialization:** Upon app boot, `AuthContext` reads the token, decodes the payload, and asynchronously calls `GET /api/v1/auth/me` to hydrate full user details, roles, and school information.
- **Session Expiry:** A 401 response from any API call triggers an automatic session purge and a graceful redirect to `/login?session_expired=true`.

### 3.3 Dynamic Role-Based Routing & Access Control
- `src/core/rbac/roles.ts` defines the canonical workspace mappings:
  - `getAllowedWorkspaces(roles: string[]): WorkspaceId[]`
  - `isRouteAllowedForRoles(pathname: string, roles: string[]): boolean`
- `RoleGuard.tsx` wraps each workspace layout. If an authenticated user attempts to access an unauthorized route (e.g., a student visiting `/admin/finance`), the guard intercepts the navigation and redirects them to their allowed default workspace.

### 3.4 Multi-Child Family Connect Architecture
For the Guardian workspace, `ParentContext.tsx` wraps `src/app/(workspace)/guardian/layout.tsx`:
- Fetches all wards linked to the authenticated guardian via `GET /api/v1/portal/parent/children`.
- Maintains the currently selected child ID in context and local storage.
- All child-specific sub-routes (`/guardian/academics`, `/guardian/attendance`, `/guardian/results`, `/guardian/fees`) consume `selectedChildId` to load data automatically without requiring manual URL manipulation.

---

## 4. State Management Strategy

To maintain maximum performance and avoid unnecessary external dependencies (like Redux or Zustand), the architecture implements a pragmatic, tiered state model:

| State Tier | Implementation | Scope & Responsibility |
|---|---|---|
| **Identity & Auth** | React Context (`AuthContext`) | Current user, active school, role slugs, login state |
| **Workspace Context**| React Context (`ParentContext`)| Selected ward in parent portal, global notifications |
| **Route & Filter State**| URL Search Params (`useSearchParams`)| Table search queries, active tabs, pagination, date ranges |
| **Interactive UI State**| React Hooks (`useState`, `useReducer`)| Modal visibility, drawer state, multi-select rows, form drafts |
| **Server Data Caching**| Direct Client-Side Async with SWR-like pattern | Component-level data fetching with loading skeletons |

---

## 5. Error Boundaries & Fault Isolation

Every major workspace and data view is wrapped in an `ErrorBoundary.tsx`:
- If an individual table or chart component fails to render, the error boundary catches the exception locally and presents an inline retry state (`Something went wrong in this module. [Retry]`).
- The outer application shell, topbar, sidebar, and other workspace modules remain completely functional, preventing application-wide white-screen crashes.

---

## 6. Accessibility & Responsive Engineering

- **Keyboard Navigation:** Full tab order across inputs, buttons, and navigation elements. Modals and drawers feature focus traps with automatic return on close.
- **Screen Reader Support:** Semantic HTML tags (`<header>`, `<nav>`, `<main>`, `<aside>`, `<table>`), ARIA labels on icon buttons, and `aria-live` regions on toast notifications.
- **Responsive Layout System:**
  - **Desktop (>= 1280px):** Full 240px expanded sidebar, 3 or 4-column KPI cards, multi-column data tables.
  - **Laptop / Tablet (1024px–1279px):** Collapsed 64px icon rail with hover tooltips, 2-column KPI cards.
  - **Mobile (< 1024px):** Off-canvas slide-out sheet sidebar triggered by hamburger icon, single-column stacked cards, horizontally scrollable data tables.
