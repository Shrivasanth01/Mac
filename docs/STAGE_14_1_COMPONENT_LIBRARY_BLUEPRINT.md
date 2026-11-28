# STAGE 14.1 — REUSABLE COMPONENT LIBRARY BLUEPRINT
## MM Education Suite — Modular Design System Primitives & UI Architecture

**Product Name:** MM Education Suite  
**Document ID:** MMES-DOC-14-1-COMPONENTS  
**Date:** November 2026  
**Status:** Certified Component Blueprint  

---

## 1. Overview & Architectural Principles

The MM Education Suite component library is engineered to provide a cohesive, accessible, and performant user interface across all school portals.

### Design Principles for Primitives
1. **Composability:** Every component exposes flexible slots (`children`, `header`, `footer`) and standard HTML attributes.
2. **Apple-Inspired Interaction Physics:** Tactile button depressions (`active:scale-[0.98]`), gentle focus halos (`focus:ring-2 focus:ring-[#76533E]/25`), and smooth state transitions (150ms).
3. **Accessibility First:** Native ARIA attributes (`aria-expanded`, `aria-selected`, `aria-invalid`), keyboard navigation (`Enter`, `Space`, `Escape`, arrow keys), and high contrast ratios.
4. **TypeScript Strictness:** Fully typed props interfaces with zero `any` usage.

---

## 2. Component Catalog Matrix (24 Core Primitives)

| # | Component Name | File Target | Primary Purpose | Variants / Modes |
|---|---|---|---|---|
| **01** | `Button` | `components/ui/Button.tsx` | Interactive trigger for actions and forms | `primary`, `secondary`, `outline`, `ghost`, `danger`, `icon` (sizes: `sm`, `md`, `lg`) |
| **02** | `Input` | `components/ui/Input.tsx` | Standard textual and numeric data entry | `text`, `number`, `email`, `password`, `search` with prefix/suffix icons |
| **03** | `Select` | `components/ui/Select.tsx` | Dropdown option selector | Single, searchable select, grouped categories |
| **04** | `DatePicker` | `components/ui/DatePicker.tsx` | Academic term and calendar date selection | Single date, date range with quick presets |
| **05** | `Dropdown` | `components/ui/Dropdown.tsx` | Action popovers, row context menus | Right/left aligned, item separators, danger actions |
| **06** | `SearchInput` | `components/ui/SearchInput.tsx` | Instant data filter with clear button | Debounced text filter, keyboard shortcut hint |
| **07** | `CommandPalette`| `components/navigation/CommandPalette.tsx` | Universal keyboard-first navigation (`⌘K`) | Grouped commands: Pages, Actions, Students, Help |
| **08** | `Card` | `components/ui/Card.tsx` | Fundamental content surface container | `default`, `elevated`, `interactive`, `bordered` |
| **09** | `StatCard` | `components/ui/StatCard.tsx` | High-density metric display tile | Metric with secondary change indicator and icon badge |
| **10** | `DataTable` | `components/ui/DataTable.tsx` | Enterprise data grid with sorting & filters | Sortable columns, row selection checkboxes, pagination |
| **11** | `Pagination` | `components/ui/Pagination.tsx` | Data table page traversal controls | Compact (prev/next) and full (page numbers, rows per page) |
| **12** | `FilterBar` | `components/ui/FilterBar.tsx` | Multi-parameter data filtering row | Filter dropdowns, active filter pills with dismiss icon |
| **13** | `Tabs` | `components/ui/Tabs.tsx` | Horizontal view switcher | `underline` (page tabs), `pill` (segmented control) |
| **14** | `Modal` / `Dialog`| `components/ui/Modal.tsx` | Focus-trapped modal overlay window | Standard modal, confirmation dialog, destructive alert |
| **15** | `Drawer` | `components/ui/Drawer.tsx` | Slide-over side sheet | Right slide-over, full-height, scrollable body |
| **16** | `Toast` | `components/ui/Toast.tsx` | Transient feedback notification | `success`, `error`, `warning`, `info` with auto-dismiss |
| **17** | `Tooltip` | `components/ui/Tooltip.tsx` | Contextual hover micro-copy | Positions: `top`, `bottom`, `left`, `right` |
| **18** | `Badge` | `components/ui/Badge.tsx` | Compact status and category tag | `success`, `warning`, `danger`, `neutral`, `brand` |
| **19** | `Avatar` | `components/ui/Avatar.tsx` | User and student identity representation | Image with initials fallback, status dot indicator |
| **20** | `Breadcrumbs` | `components/navigation/Breadcrumbs.tsx` | Hierarchical route location indicator | Segmented links with subtle chevron dividers |
| **21** | `Chart` | `components/ui/Chart.tsx` | Tabular data visualizer | SVG realization gauge, attendance trend sparkline, bar meter |
| **22** | `Skeleton` | `components/ui/Skeleton.tsx` | Zero-layout-shift loading placeholder | `card`, `table-row`, `text`, `avatar` pulse variants |
| **23** | `EmptyState` | `components/ui/EmptyState.tsx` | Contextual placeholder for empty lists | Icon emblem, heading, description, primary action button |
| **24** | `FileUpload` | `components/ui/FileUpload.tsx` | Drag-and-drop document & photo intake | Drag zone, file size validation, progress meter |

---

## 3. Detailed Component Specifications & Code Contracts

### 3.1 Button Component (`Button.tsx`)
```typescript
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}
```
- **Styles:**
  - `primary`: `bg-[#76533E] text-white hover:bg-[#604230] shadow-sm active:scale-[0.98]`
  - `secondary`: `bg-[#F7F4EF] text-[#33271F] border border-[#E8E2D9] hover:bg-[#EAE4DC]`
  - `outline`: `bg-transparent text-[#76533E] border border-[#76533E]/40 hover:bg-[#76533E]/5`
  - `ghost`: `bg-transparent text-[#33271F] hover:bg-[#F7F4EF]`
  - `danger`: `bg-[#DC2626] text-white hover:bg-[#B91C1C] shadow-sm`

### 3.2 Form Input (`Input.tsx`)
```typescript
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}
```
- **Styles:** `bg-white border border-[#E8E2D9] rounded-lg px-3 py-2 text-sm text-[#33271F] placeholder:text-[#A58A73] focus:outline-none focus:ring-2 focus:ring-[#76533E]/20 focus:border-[#76533E] transition-all`
- **Error State:** `border-[#DC2626] focus:ring-[#DC2626]/20 focus:border-[#DC2626]`

### 3.3 Data Table Component (`DataTable.tsx`)
```typescript
export interface ColumnDef<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (item: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  keyExtractor: (item: T) => string | number;
  selectable?: boolean;
  selectedIds?: Set<string | number>;
  onSelectionChange?: (selectedIds: Set<string | number>) => void;
  isLoading?: boolean;
  emptyState?: React.ReactNode;
  pagination?: {
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalRecords: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
  };
}
```
- **Features:** Clean column borders (`border-b border-[#E8E2D9]`), subtle row hover (`hover:bg-[#F7F4EF]/50`), sticky table header, and tabular number formatting.

### 3.4 Modal / Dialog Window (`Modal.tsx`)
```typescript
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}
```
- **Physics:** Backdrop blur (`backdrop-blur-sm bg-black/30`), subtle spring entrance scale from `0.97` to `1.0`, automatic focus trap, and Escape key listener.

### 3.5 Status Badge (`Badge.tsx`)
```typescript
export interface BadgeProps {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand';
  size?: 'sm' | 'md';
  children: React.ReactNode;
  dot?: boolean;
}
```
- **Pill Styles:**
  - `success`: `bg-[#E8F4EC] text-[#2D6A4F] border border-[#2D6A4F]/20`
  - `warning`: `bg-[#FEF3C7] text-[#B45309] border border-[#B45309]/20`
  - `danger`: `bg-[#FEE2E2] text-[#DC2626] border border-[#DC2626]/20`
  - `brand`: `bg-[#76533E]/10 text-[#76533E] border border-[#76533E]/20`
  - `neutral`: `bg-[#F7F4EF] text-[#33271F] border border-[#E8E2D9]`

### 3.6 Slide-Over Drawer (`Drawer.tsx`)
```typescript
export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: 'md' | 'lg' | 'xl';
}
```
- **Physics:** Slide-in from screen right with Framer Motion (`x: 0`, transition: `spring, damping: 25, stiffness: 250`).
- **Use Cases:** Student profile preview, Quick payment entry, Homework details drawer.

### 3.7 Universal Command Palette (`CommandPalette.tsx`)
- **Keybinding:** Global listener for `Meta+K` (Mac) and `Ctrl+K` (Windows).
- **Features:** Instant fuzzy search across all portal routes, recent students, quick actions (`+ Add Student`, `+ Record Attendance`, `+ Pay Fee`), and workspace switching.

---

## 4. Visual Verification & Production Integration

All components are designed to compile with **Next.js 16.4.3 Turbopack** and **Tailwind CSS v4** with zero hydration mismatch warnings and 100% type safety.
