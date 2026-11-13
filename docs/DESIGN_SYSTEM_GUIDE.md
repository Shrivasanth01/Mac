# MM Education Suite — Design System Guide

**Product:** MM Education Suite (MMES)  
**Architecture:** Next.js 16 (Turbopack) • Tailwind CSS v4 • TypeScript  
**Design Direction:** Minimal Apple-Inspired  
**Version:** 2.5.0-Enterprise  
**Date:** November 2026  

---

## 1. Introduction

The **MM Education Suite Design System** provides a centralized, reusable set of design tokens, UI primitives, and layout patterns engineered to build fast, accessible, and dignified institutional management software.

All components adhere to our core aesthetic:
- **Clean Whitespace:** Eliminates visual fatigue during long operational sessions.
- **Warm Institutional Contrast:** Walnut Brown (`#76533E`), Warm Ivory (`#F7F4EF`), and Pure White (`#FFFFFF`).
- **Tactile Feedback:** 140ms ease-out transitions for buttons, cards, and modal dismissals.
- **Accessibility:** WCAG AA contrast compliance across all text and state indicators.

---

## 2. Design Tokens & CSS Architecture

All tokens are centrally declared in [`frontend/src/app/globals.css`](file:///c:/Users/shriv/Documents/mm%20school/MM%20Management/frontend/src/app/globals.css):

```css
:root {
  /* Brand Tokens */
  --brand-walnut: #76533E;
  --brand-walnut-hover: #5F4231;
  --brand-walnut-soft: #F2ECE7;
  --bg-ivory: #F7F4EF;
  --text-espresso: #33271F;
  --text-muted: #7E6C60;
  --text-subtle: #A58A73;
  --sandstone: #D8C5B3;
  --sandstone-light: #EBE3DA;
  --white: #FFFFFF;

  /* Semantic Feedback Tokens */
  --success: #2E6F40;
  --success-bg: #EDF7EE;
  --success-border: #C3E6CB;

  --warning: #9E6700;
  --warning-bg: #FFF8E6;
  --warning-border: #FFE29A;

  --error: #A83232;
  --error-bg: #FDE8E8;
  --error-border: #F8B4B4;

  --info: #2A5C8A;
  --info-bg: #EBF3FA;
  --info-border: #BFD7ED;
}
```

### 2.1 Utility Classes
- `.card-minimal` / `.card-premium`: Pure white card, 1px sandstone-light border, subtle 1px elevation, 16px radius (`rounded-2xl`).
- `.card-elevated`: Floating dialog/drawer elevation with soft 20px blur.
- `.erp-input`: Crisp input field, white background, sandstone outline, walnut focus ring.
- `.erp-button-primary`: Solid walnut background with white text and active scale down.
- `.erp-button-secondary`: White background with sandstone border and subtle ivory hover.
- `.tabular-nums`: Forces monospaced digits for dates, currency, and scores.

---

## 3. Shared UI Component Library

Located in [`frontend/src/components/ui/`](file:///c:/Users/shriv/Documents/mm%20school/MM%20Management/frontend/src/components/ui/):

### 3.1 `MMLogo` & `MMMonogram`
Official vector brand asset with multiple layout configurations:

```tsx
import { MMLogo, MMMonogram } from "@/components/ui";

// Full hero presentation on login
<MMLogo variant="login" size="xl" />

// Horizontal header logo with [MMES] pill
<MMLogo variant="horizontal" size="md" />

// Compact icon for collapsed sidebar
<MMLogo variant="compact" size="md" />

// Sidebar tenant presentation with institutional name
<MMLogo
  variant="sidebar"
  institutionName="Delhi Public International School"
  subtitle="MM Education Suite"
/>

// Standalone vector glyph
<MMMonogram size={36} variant="squircle-walnut" />
```

### 3.2 `PageHeader`
Standardized header for all 33 operational views:

```tsx
import { PageHeader, Badge } from "@/components/ui";
import { Plus } from "lucide-react";

<PageHeader
  title="Student Information & Lifecycle Registry"
  subtitle="Comprehensive student records, multi-guardian links, and academic transfers."
  breadcrumbs={[
    { label: "Academics", href: "/academics" },
    { label: "Students" },
  ]}
  badge={<Badge variant="success">Academic Active</Badge>}
  actions={
    <button className="erp-button-primary">
      <Plus className="w-4 h-4" />
      <span>Enroll Student</span>
    </button>
  }
/>
```

### 3.3 `StatCard`
High-density KPI card with Apple-inspired typography:

```tsx
import { StatCard } from "@/components/ui";
import { IndianRupee } from "lucide-react";

<StatCard
  title="Tuition Fee Realized"
  value="₹11,49,900"
  subtitle="Real-time audited collections"
  icon={<IndianRupee className="w-5 h-5" />}
  highlightColor="brown"
  trend={{ value: "+8.4% MoM", positive: true }}
  onClick={() => router.push("/fees")}
/>
```

### 3.4 `Badge`
Accessible semantic pill chips:

```tsx
import { Badge } from "@/components/ui";

<Badge variant="success">Paid in Full</Badge>
<Badge variant="warning">Pending Approval</Badge>
<Badge variant="error">Overdue</Badge>
<Badge variant="info">Circular Notice</Badge>
<Badge variant="neutral">Draft</Badge>
```

### 3.5 `Modal` & `ConfirmDialog`
Accessible keyboard-navigable dialogs with background blur:

```tsx
import { Modal, ConfirmDialog } from "@/components/ui";

// Custom Modal
<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Issue Academic Fee Structure"
  subtitle="Define tuition schedule for Academic Session 2026-2027"
  maxWidth="lg"
  footer={<button className="erp-button-primary">Save Structure</button>}
>
  <form className="space-y-4">{/* inputs */}</form>
</Modal>

// Reusable Confirmation replacing window.confirm()
<ConfirmDialog
  isOpen={showConfirm}
  onClose={() => setShowConfirm(false)}
  onConfirm={handleDelete}
  title="Revoke Teacher Allocation"
  message="Are you sure you want to remove this faculty assignment? Timetable slots will become unassigned."
  confirmLabel="Revoke Assignment"
  variant="danger"
  loading={isDeleting}
/>
```

### 3.6 `ToastProvider` & `useToast`
Accessible non-blocking notification alerts replacing browser alerts:

```tsx
import { useToast } from "@/components/ui";

const toast = useToast();

toast.success("Fee invoice generated successfully.", "Invoice #INV-2026-0042");
toast.error("Export download failed. Please verify dates.");
toast.warning("Attendance cutoff is approaching in 15 minutes.");
toast.info("Report card publication scheduled for 5:00 PM.");
```

---

## 4. Institutional Document & Printable Components

Located in [`frontend/src/components/documents/`](file:///c:/Users/shriv/Documents/mm%20school/MM%20Management/frontend/src/components/documents/):

### 4.1 `InstitutionalDocumentHeader`
```tsx
import { InstitutionalDocumentHeader } from "@/components/documents";

<InstitutionalDocumentHeader
  school={schoolData}
  documentTitle="Official Fee Payment Receipt"
  documentSubtitle="Treasury & Accounts Settlement Voucher"
  documentNumber="RCP-2026-0814"
  date="12 Nov 2026"
/>
```

### 4.2 `InstitutionalDocumentFooter`
```tsx
import { InstitutionalDocumentFooter } from "@/components/documents";

<InstitutionalDocumentFooter
  preparedBy="Accounts & Treasury Officer"
  signatoryTitle="Authorized School Bursar"
  notes="This is an official computer-generated institutional document issued via MM Education Suite (MMES). Valid without physical signature when verified online."
/>
```

---

## 5. Application Shell Architecture

The application layout provides a seamless experience:

```
┌────────────────────────────────────────────────────────────────────────┐
│ Topbar: [Menu]  [School Badge • Active Term]  [Search] [Bell(3)] [User]│
├─────────────────┬──────────────────────────────────────────────────────┤
│ Sidebar:        │ Main Content Canvas (bg-[#F7F4EF]):                  │
│ [MMES Logo]     │                                                      │
│ • Academics     │  <PageHeader />                                      │
│ • Students      │                                                      │
│ • Teachers      │  <div className="grid grid-cols-4 gap-4">            │
│ • Portals       │    <StatCard /> ...                                  │
│ • Finance       │  </div>                                              │
│ • Operations    │                                                      │
│ • Settings      │  <div className="card-minimal">                      │
│                 │    <table className="w-full text-xs">...</table>     │
│ [Collapse Icon] │  </div>                                              │
└─────────────────┴──────────────────────────────────────────────────────┘
```

---

## 6. Role Portal Experience Guidelines

| Role | Target Route | Distinct Operational Experience |
|---|---|---|
| **Administrator / Principal** | `/dashboard` | Operational velocity charts, enrollment distribution, active alerts, live audit ledger. |
| **Teacher / Faculty** | `/teacher` | Assigned classes, pending attendance tasks, CCE grade submissions, faculty messaging. |
| **Student** | `/portal` | Weekly class timetable, homework submissions, printable fee receipts, attendance record. |
| **Parent / Guardian** | `/parent` | Multi-child switcher, fee payment gateway, teacher correspondence, circular notices. |
| **Finance Officer** | `/fees`, `/accounting` | Fee structures, student fee assignments, reconciliation reports, double-entry vouchers. |

---

## 7. Verification & Build Integrity

The design system passes all automated verification gates:
1. **TypeScript & Static Generation:** `npm run build` passes with **34/34 routes statically generated with 0 errors**.
2. **Backend Automated Tests:** `pytest -q` passes with **167 passed, 0 failed**.
3. **Database Integrity:** `PRAGMA integrity_check;` returns `ok`.

