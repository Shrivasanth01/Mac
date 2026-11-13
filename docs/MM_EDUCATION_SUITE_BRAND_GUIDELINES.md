# MM Education Suite — Official Brand Guidelines

**Product Name:** MM Education Suite  
**Short Name:** MMES  
**Tagline:** *Everything your school needs. Beautifully connected.*  
**Design Direction:** Minimal Apple-inspired  
**Version:** 1.0 (Commercial Foundation)  
**Date:** November 2026  

---

## 1. Brand Philosophy & Purpose

**MM Education Suite (MMES)** is an enterprise educational management and institutional intelligence platform designed for forward-looking schools, academies, and universities. 

Our brand identity draws inspiration from the timeless, clean design principles celebrated by industrial and software craft leaders:
- **Simplicity Over Clutter:** Interfaces breathe through deliberate whitespace, eliminating gratuitous decorative noise.
- **Dignity & Warmth:** Rather than cold generic tech blues or loud gaming gradients, MMES pairs deep walnut brown with soft ivory surfaces, reflecting the noble heritage and modern vitality of education.
- **Clarity Through Typography:** Information hierarchy is established through precise typographic scale, restrained font weights, and tabular numerals for data accuracy.
- **Purposeful Micro-Interactions:** Subtle hover states, smooth transitions, and tactile feedback make routine administrative work seamless, never distracting.
- **Multi-Tenant Architectural Respect:** The platform proudly presents its own identity while honoring each institution's independent emblem, crest, board affiliations, and local governance.

---

## 2. Official Brand Palette & Color Identity

The MM Education Suite color identity is anchored by the pairing of **Pure White** and **Warm Walnut Brown** over a **Warm Ivory Canvas**:

### 2.1 Core Palette

| Token Name | Hex Code | RGB | Purpose & Surface Usage |
|---|---|---|---|
| **Primary Walnut Brown** | `#76533E` | `rgb(118, 83, 62)` | Primary brand marks, active navigation pills, primary action buttons, focused states. |
| **Walnut Hover** | `#5F4231` | `rgb(95, 66, 49)` | Hover state for primary buttons and interactive elements. |
| **Walnut Soft Tint** | `#F2ECE7` | `rgb(242, 236, 231)` | Subtle badge backgrounds, chip highlights, active icon containers. |
| **Warm Ivory Canvas** | `#F7F4EF` | `rgb(247, 244, 239)` | System-wide application background, document backing, table headers. |
| **Espresso Text** | `#33271F` | `rgb(51, 39, 31)` | Primary typography, headlines, active labels, high-contrast data values. |
| **Muted Taupe Text** | `#7E6C60` | `rgb(126, 108, 96)` | Secondary body text, descriptions, table cell subtext. |
| **Subtle Taupe** | `#A58A73` | `rgb(165, 138, 115)` | Captions, breadcrumb chevrons, placeholder text, uppercase section headers. |
| **Sandstone Border** | `#D8C5B3` | `rgb(216, 197, 179)` | Card borders, input outlines, table divider lines. |
| **Sandstone Light** | `#EBE3DA` | `rgb(235, 227, 218)` | Subtle internal card dividers, modal borders, hairline separators. |
| **Pure White** | `#FFFFFF` | `rgb(255, 255, 255)` | Elevated cards, input field backgrounds, modal dialogs, sheet canvas. |

### 2.2 Semantic & State Palette

Semantic indicators provide instant recognition without overpowering the warm identity:

| Semantic State | Base Color | Soft Background | Border Token | Context |
|---|---|---|---|---|
| **Success** | `#2E6F40` (Forest) | `#EDF7EE` | `#C3E6CB` | Paid invoices, present attendance, active accounts, completed tasks. |
| **Warning** | `#9E6700` (Amber) | `#FFF8E6` | `#FFE29A` | Due dates, partial payments, conflict warnings, pending approvals. |
| **Error / Critical** | `#A83232` (Crimson) | `#FDE8E8` | `#F8B4B4` | Overdue balances, failed validation, absences, emergency alerts. |
| **Information** | `#2A5C8A` (Steel) | `#EBF3FA` | `#BFD7ED` | System notices, scheduled reports, circular announcements, help tips. |
| **Disabled** | `#8C7F73` | `#F7F4EF` | `#D0C7BD` | Inactive controls, locked fields, non-interactive indicators. |

---

## 3. Geometric MM Monogram & Logo System

### 3.1 The "MM" Monogram Concept
The core visual identifier is the **MM Monogram**—a mathematically balanced, architectural vector mark:
- Constructed on a 40×40 grid using continuous harmonic vertical pillars and dual rhythmic peaks.
- Evokes open books, gateway arches, and neoclassical campus architecture while remaining ultra-modern and digital-first.
- Rendered in Walnut Brown (`#76533E`) on an Ivory/White squircle (Apple-standard 10px radius) with a microscopic hairline highlight.

### 3.2 Logo Configurations

```
1. Primary Stacked:
   [ MM Squircle ]
   MM Education Suite
   Everything your school needs. Beautifully connected.

2. Horizontal Compact:
   [ MM Squircle ] MM Education Suite  [MMES]

3. Sidebar Identity:
   [ MM Squircle ] [Institution Name]
                   MM Education Suite • MMES

4. Favicon / App Icon:
   [ MM Squircle ] (32x32 / 48x48 / SVG)
```

### 3.3 Clear Space & Minimum Sizes
- **Clear Space:** Maintain minimum padding equal to 25% of the monogram width on all sides.
- **Minimum Digital Size:**
  - Full Logo with Wordmark: 140px width.
  - Compact Monogram: 24px × 24px.
  - Favicon: 16px × 16px (rendered via SVG vector).
- **Misuse to Avoid:**
  - Do NOT skew, stretch, or rotate the monogram.
  - Do NOT place the walnut monogram on high-saturation colored backgrounds.
  - Do NOT add heavy drop shadows, neon glows, or 3D extrusions.

---

## 4. Typography System

The primary typeface is **Inter** (`font-sans`), selected for its crisp legibility on high-resolution displays:

| Style | Size | Weight | Line Height | Tracking | Usage |
|---|---|---|---|---|---|
| **Display** | 24px–32px | Semibold (600) | 1.2 | -0.025em | Login titles, executive hero statistics. |
| **Page Heading** | 20px–24px | Semibold (600) | 1.25 | -0.02em | PageHeader primary titles. |
| **Section Title** | 15px–16px | Semibold (600) | 1.3 | -0.01em | Card headers, modal titles, table titles. |
| **Body (Default)** | 13px (0.8125rem) | Normal (400) | 1.5 | normal | General interface copy, forms, table rows. |
| **Body (Medium)** | 13px (0.8125rem) | Medium (500) | 1.5 | normal | Button labels, table primary identifiers. |
| **Caption / Label** | 11px–12px | Normal (400) | 1.4 | normal | Subtext, field descriptions, timestamps. |
| **Micro Tag** | 10px | Semibold (600) | 1.2 | +0.05em | Uppercase table headers, section dividers, badges. |
| **Tabular Numbers** | 12px–28px | Medium / Semibold | 1.2 | `tnum` | Financial figures, roll numbers, percentages. |

> [!NOTE]
> Always enable `tabular-nums` (`font-feature-settings: "tnum" 1;`) on monetary values, attendance statistics, dates, and analytical counters to ensure vertical digit alignment.

---

## 5. Multi-Tenant Independence Architecture

A critical architectural tenet of **MM Education Suite** is the strict boundary between platform branding and institutional identity:

1. **Platform Branding (MMES):**
   - Visible on the login portal, sidebar footer, system diagnostics, and bottom legal/license disclaimers.
   - Communicates reliability, modern engineering, and unified suite connectivity.
2. **Tenant Institution Identity (e.g., Delhi Public International School):**
   - Configurable per database tenant record (`schools` table).
   - Displayed prominently in the application topbar context badge, printable fee receipts, official CCE report cards, transfer certificates, and parent correspondence.
   - The school's official board affiliation (CBSE, ICSE, IB, State Board) and registration number are dynamically rendered on all formal print documents without hardcoded dependencies.

---

## 6. Official Document & Print Standards

All printable documents generated by MM Education Suite follow rigorous typographical standards:
- **Clean Vector Margins:** Built for standard ISO A4 paper (210mm × 297mm).
- **Headers ([`InstitutionalDocumentHeader`](file:///c:/Users/shriv/Documents/mm%20school/MM%20Management/frontend/src/components/documents/InstitutionalDocumentHeader.tsx)):**
  - Crisp school name and affiliation header.
  - Dedicated reference number and generation date box.
  - High-contrast formal badge (e.g., *Official Fee Payment Receipt*, *Continuous & Comprehensive Evaluation Report Card*).
- **Footers ([`InstitutionalDocumentFooter`](file:///c:/Users/shriv/Documents/mm%20school/MM%20Management/frontend/src/components/documents/InstitutionalDocumentFooter.tsx)):**
  - Signatory line with designated institutional office.
  - Circular institutional seal placement marker.
  - Formal computerized verification clause:
    > *"This is a computer-generated institutional document issued via MM Education Suite (MMES). Official signatures and institutional seals may be validated through the registrar's office."*

