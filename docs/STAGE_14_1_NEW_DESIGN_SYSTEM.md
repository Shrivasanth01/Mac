# STAGE 14.1 — OFFICIAL DESIGN SYSTEM & UI/UX SPECIFICATION
## MM Education Suite — Minimal Apple-Inspired SaaS Design Blueprint

**Product Name:** MM Education Suite  
**Short Name:** MMES  
**Tagline:** *Everything your school needs. Beautifully connected.*  
**Design Direction:** Minimal Apple-inspired  
**Color Identity:** Pure White + Warm Walnut Brown on Warm Ivory  
**Document ID:** MMES-DOC-14-1-DESIGN-SYSTEM  
**Date:** November 2026  
**Status:** Approved Design Foundation  

---

## 1. Design Philosophy: Minimal Apple-Inspired Craft

The MM Education Suite interface is designed around the core principles that have defined the world's most elegant, productive digital tools:

1. **Restraint Over Decoration:** Every visual element must justify its presence. Unnecessary borders, loud shadows, rainbow badges, and noisy background patterns are eliminated in favor of clean whitespace and disciplined hierarchy.
2. **Warmth & Humanity:** Rather than cold clinical grays or generic electric-blue bootstrap themes, the design language uses an organic, calming palette anchored by **Warm Ivory (`#F7F4EF`)**, **Walnut Brown (`#76533E`)**, and **Deep Espresso (`#33271F`)**. This creates an inviting, premium academic atmosphere.
3. **Information Density with Breathing Room:** Educational administrators and teachers process high volumes of tabular and student records. The UI pairs high-density data grids with generous outer margins, clear micro-typography, and distinct typographic contrast.
4. **Natural Physics & Tactile Feedback:** Transitions, sheet drawers, dropdowns, and modals utilize subtle ease-out cubic spring physics (150ms–200ms) that feel instantaneous and tactile without being distracting.
5. **Accessibility by Default:** Every text and interactive element strictly satisfies WCAG 2.1 Level AA (and in text elements, Level AAA) contrast standards.

---

## 2. Official Color Token Architecture

### 2.1 Core Identity Tokens

| Token Name | Hex Code | Tailwind Token | Role & Usage |
|---|---|---|---|
| **Warm Ivory** | `#F7F4EF` | `bg-warmIvory` / `bg-brand-background` | Universal application canvas background. Replaces harsh `#FFFFFF` glare on full-screen layouts. |
| **Pure White** | `#FFFFFF` | `bg-white` / `bg-brand-surface` | Primary elevated surfaces: cards, modals, table rows, form inputs, topbar. |
| **Elevated White**| `#FCFAF7` | `bg-brand-surface-elevated` | Floating sheets, active navigation pills, popovers. |
| **Walnut Brown**| `#76533E` | `bg-brand-primary` / `text-brand-primary` | Primary brand accent: primary action buttons, active navigation indicators, key KPI numbers. |
| **Deep Espresso**| `#33271F` | `text-espresso` / `bg-espresso` | Primary headings, body text, brand monogram badge. Provides rich, warm, readable contrast. |
| **Sandstone** | `#D8C5B3` | `border-sandstone` / `bg-sandstone` | Secondary interactive surfaces, hover states, secondary divider accents. |
| **Muted Taupe** | `#A58A73` | `text-mutedTaupe` | Supporting text, metadata timestamps, table column headers, breadcrumb dividers. |
| **Warm Border** | `#E8E2D9` | `border-warm` / `border-brand-border` | Subtle structural borders (cards, table rows, topbar line). |

### 2.2 Semantic Functional Tokens

Functional state colors are balanced to harmonize with the warm brown brand palette without creating visual jarring:

| Semantic Token | Light Mode Hex | Subtle Badge BG | Usage |
|---|---|---|---|
| **Success** | `#2D6A4F` | `#E8F4EC` | Present attendance, paid fees, approved admissions, active status. |
| **Warning** | `#B45309` | `#FEF3C7` | Pending fee balance, late arrival, draft exam marks, warning alerts. |
| **Danger / Error** | `#DC2626` | `#FEE2E2` | Absent attendance, overdue balance, rejected application, critical audit alert. |
| **Information** | `#2563EB` | `#EFF6FF` | System notifications, upcoming timetable events, circular broadcasts. |
| **Focus Ring** | `rgba(118, 83, 62, 0.25)` | N/A | Accessible focus indicator on inputs, buttons, and selectable rows. |
| **Disabled** | `#9CA3AF` | `#F3F4F6` | Inactive buttons, locked gradebook fields. |

### 2.3 Contrast & Accessibility Validation
- **Deep Espresso (`#33271F`) on Warm Ivory (`#F7F4EF`):** Contrast ratio **10.8:1** (Exceeds WCAG AAA requirement of 7:1).
- **Deep Espresso (`#33271F`) on Pure White (`#FFFFFF`):** Contrast ratio **12.4:1** (Exceeds WCAG AAA).
- **Walnut Brown (`#76533E`) on Pure White (`#FFFFFF`):** Contrast ratio **5.1:1** (Exceeds WCAG AA requirement of 4.5:1 for body text, AAA for large headings).
- **Pure White (`#FFFFFF`) on Walnut Brown (`#76533E`):** Contrast ratio **5.1:1** (Crisp, high-contrast button labels).

---

## 3. Typography & Spacing System

### 3.1 Interface Typeface: Inter with Tabular Numerals
The primary typeface is **Inter**, configured with OpenType features `cv02`, `cv03`, `cv04`, `cv11` and tabular figures (`tnum`). Tabular figures ensure that numbers in financial tables, attendance rates, and timetables align vertically without jitter.

### 3.2 Typographic Scale

| Level | Size / Line Height | Weight | Letter Spacing | Target Elements |
|---|---|---|---|---|
| **Display** | 32px / 38px | 600 (Semibold) | `-0.025em` | Login brand headline, executive institutional stats |
| **Page Title (H1)** | 24px / 30px | 600 (Semibold) | `-0.02em` | Workspace main page headers |
| **Section Title (H2)**| 18px / 24px | 600 (Semibold) | `-0.015em` | Card group titles, table section headers |
| **Card Header (H3)**| 15px / 20px | 600 (Semibold) | `-0.01em` | Individual card titles, drawer subheadings |
| **Body Large** | 15px / 22px | 400 (Regular) | `0em` | Introductory paragraphs, highlighted lead text |
| **Body (Default)** | 14px / 20px | 400 (Regular) | `0em` | Standard text, form input values, table data |
| **Body Medium** | 14px / 20px | 500 (Medium) | `0em` | Primary button labels, active tab items, table bold text |
| **Supporting / Muted**| 13px / 18px | 400 (Regular) | `0em` | Form helper descriptions, metadata, sidebar category titles |
| **Caption / Badge** | 12px / 16px | 500 (Medium) | `+0.01em` | Status badges, timestamps, table column headers |
| **Tabular Numbers** | 14px / 20px | 500 (Medium) | `tnum` | Fee balances, student roll numbers, timetable periods |

### 3.3 Spacing Scale (4px Base Grid)
- `space-1`: 4px (tight badge padding, icon gap)
- `space-2`: 8px (element spacing inside buttons, small input padding)
- `space-3`: 12px (form input vertical padding, compact card padding)
- `space-4`: 16px (standard card padding, grid gap)
- `space-5`: 20px (generous card padding, drawer spacing)
- `space-6`: 24px (page section gap, table container padding)
- `space-8`: 32px (major layout section separation)
- `space-10`: 40px (page header to content boundary)
- `space-12`: 48px (screen margin on wide displays)

### 3.4 Corner Radius Scale
- `rounded-sm`: 6px (tags, small badges)
- `rounded-md`: 8px (form inputs, secondary buttons, select menus)
- `rounded-lg`: 10px (primary buttons, dropdown popovers)
- `rounded-xl`: 12px (cards, data table containers, modal windows)
- `rounded-2xl`: 16px (login container card, floating sheets)
- `rounded-full`: 9999px (avatars, status pills, floating badges)

### 3.5 Elevation & Ambient Shadows
Apple-inspired elevation relies on layered surface tones and gossamer-soft ambient shadows rather than stark drop-shadows:
- **Level 0 (Flat):** `bg-white border border-[#E8E2D9]` (standard cards and table containers).
- **Level 1 (Hover / Active):** `shadow-[0_2px_8px_rgba(51,39,31,0.04)]` (interactive card hover).
- **Level 2 (Popovers / Dropdowns):** `shadow-[0_8px_24px_rgba(51,39,31,0.08)] border border-[#E8E2D9]` (select menus, command palette).
- **Level 3 (Modals / Drawers):** `shadow-[0_16px_40px_rgba(51,39,31,0.12)] border border-[#E8E2D9]` (dialogs, side sheets).

---

## 4. Application Shell Blueprint

The redesigned application shell provides a unified, clutter-free framework across all user roles:

```
+-----------------------------------------------------------------------------------------+
| [MM] MM Education Suite  |  Admin > Students > Directory  | [Search ⌘K]  (Bell) (Profile) | (Topbar: 56px)
+-----------------------------------------------------------------------------------------+
| [COLLAPSIBLE SIDEBAR: 240px / 64px]    | [MAIN WORKSPACE CANVAS: Warm Ivory #F7F4EF]      |
|                                        |                                                  |
| * EXECUTIVE                            | Page Header: Student Directory                   |
|   - Executive Overview                 | Master institutional student roster and records  |
|                                        | [Action: + Add Student] [Export CSV]             |
| * PEOPLE & ADMISSIONS                  |                                                  |
|   - Admissions Funnel                  | +----------------------------------------------+ |
|   - Student Directory (Active)         | | KPI: 1,240 Enrolled  | 98.4% Attendance      | |
|   - Faculty & Staff                    | +----------------------------------------------+ |
|   - Guardians & Parents                |                                                  |
|                                        | +----------------------------------------------+ |
| * ACADEMICS                            | | Search & Filters Bar                         | |
|   - Curriculum & Classes               | +----------------------------------------------+ |
|   - Timetable Matrix                   | | Data Table (Pure White Card)                 | |
|   - Examinations                       | | Roll | Name | Class | Status | Actions       | |
|                                        | | 101  | Aarav| 10-A  | Active | [...]         | |
| * OPERATIONS                           | +----------------------------------------------+ |
|   - Fleet & Transport                  |                                                  |
|   - Hostels & Library                  |                                                  |
+-----------------------------------------------------------------------------------------+
```

### 4.1 Collapsible Brand Sidebar (`Sidebar.tsx`)
- **Header:** Deep Espresso (`#33271F`) monogram badge with Warm Ivory geometric **MM** monogram (`40x40px`, `rounded-xl`), accompanied by "MM Education Suite" in semibold Inter with a subtle tenant school subtitle (e.g., "Delhi Public Academy").
- **Navigation Groups:** Clear uppercase category labels (`EXECUTIVE`, `PEOPLE & ADMISSIONS`, `ACADEMICS`, `OPERATIONS`, `GOVERNANCE`) with 11px muted tracking.
- **Navigation Items:** Clean 36px height items with Lucide icons (18px), title, optional count badge, and a smooth active pill indicator (`bg-[#76533E]/10 text-[#76533E] font-medium`).
- **Collapsed Mode (Rail):** Expands on toggle or hover; displays icon-only with instant tooltip popovers.
- **Mobile Responsive:** Off-canvas slide-out sheet triggered by hamburger toggle on `< 1024px` viewports.

### 4.2 Topbar Header (`Topbar.tsx`)
- **Height:** 56px fixed sticky header with `backdrop-blur-md bg-white/80 border-b border-[#E8E2D9]`.
- **Breadcrumb Navigation:** Dynamic trail indicating current workspace and sub-page path with forward-slash dividers.
- **Global Command Search:** Command palette trigger button showing `Search anything... ⌘K`.
- **Notification Center:** Bell icon with unread count pill opening a clean slide-over notification drawer.
- **User Profile & Role Switcher:** Displays user avatar initials, user name, active role badge, and a dropdown menu with:
  - Active School Switcher / Info
  - Change Password Dialog
  - Switch Workspace (for users with multi-role permissions like School Admin/Principal)
  - Sign Out (`POST /api/v1/auth/logout`)

### 4.3 Standardized Workspace Page Canvas
Every page follows a disciplined three-section layout:
1. **Header & Contextual Action Bar:** Page title (24px semibold), descriptive subtitle (14px muted), and up to two primary contextual actions (e.g., `+ Add Student`, `Download Report PDF`).
2. **Tabular KPI / Summary Cards:** Compact 3 or 4-column metric ribbon displaying real-time operational indices.
3. **Primary Content Container:** High-density `DataTable`, timetable grid, or form layout enclosed in a `bg-white rounded-xl border border-[#E8E2D9]` surface.
