# Ticket #36.1: Full-App Interactive Browser Smoke & Form Mutation Audit

**Module**: `src/components/` & Browser Verification  
**Branch**: `feat/ticket-36-1-browser-smoke-mutation-audit`  
**Assigned Roles**: QA Architect, Frontend Specialist  
**Skills**: `execute-ticket`, `chrome-devtools`, `a11y-debugging`

---

## 🎯 Context & Objective
Following the modular decomposition of workspaces in Wave 4, we must systematically audit every interactive element, form submission, and modal dialog across the entire application using Chrome DevTools MCP.
Specifically, verify that creating new listings on the Valencia housing tracker (manual, URL scrape, OCR image paste), updating Warsaw handover utility meters, toggling cargo box statuses with optimistic Undo, adding expenses with partner split math, and generating statutory A4 dossiers work seamlessly with zero runtime exceptions.

---

## 🏗️ Architectural Specification & Verification Matrix

### 1. Workspace-by-Workspace Smoke Checklist
1. **Login & Partner Session Gate (`/login`)**:
   - Verify PIN pad entry for Patryk (`0070`) and Marlena (`7496`).
   - Verify invalid PIN attempts show error message and rate limit countdown.
   - Verify successful unlock sets 90-day cookie and redirects to `/`.
2. **Housing Workspace**:
   - Verify "Add Property" manual modal: title, price, deposit, bedrooms, bathrooms, total sqm, neighborhood, partner attribution.
   - Verify "Import Listing" URL parser and screenshot/clipboard image OCR modal.
   - Verify Kanban column drag/status switching and Table view inline status toggles.
   - Verify Landlord Inquiry modal tone generation (*Formal*, *Warm*, *WhatsApp*).
   - Verify Solvency Dossier and LAU Lease Audit modal openers.
3. **Warsaw Handover Workspace**:
   - Verify meter reading inputs (Electricity kWh, Cold Water m³, Hot Water m³, Heating GJ) calculate deltas.
   - Verify fixture additions, condition state toggling, and key counters.
   - Verify A4 Handover Protocol print preview modal opens with all filled data.
4. **Cargo & Logistics Workspace**:
   - Verify "New Cargo Box" creation with channel selection (Trunk, Freight, Sell, Buy).
   - Verify optimistic packing toggle with instant Toast notification and Undo callback.
   - Verify vehicle payload budget gauge responds dynamically to box weight adjustments.
5. **Runway & Financial Workspace**:
   - Verify adding a new expense with category selection and partner allocation.
   - Verify dual-currency PLN/EUR toggles and partner settlement balance calculation.
6. **Pet Transit Workspace**:
   - Verify 15-digit ISO microchip validation and 21-day rabies quarantine date calculation for Mimi & Gucio.
   - Verify Pet Travel Pass print view.
7. **Valencia Landing Workspace**:
   - Verify Cita Previa Assistant (Padrón & EX-18), RIVIA Pet Register, SIP Healthcare Dossier, SEPA Direct Debit Mandate, and DGT Modelo 06 Tax Exemption modals.
8. **Global Controls & Command Palette (`Cmd+K`)**:
   - Verify `Cmd+K` keyboard shortcut, fuzzy search, partner filtering, and instant workspace tab jumping.
   - Verify HeaderHUD settings gear, language toggle (PL ⇄ EN), and Relocation Readiness Index drawer.

### 2. Multi-Channel Modal Dismissal Invariant
Every modal must close cleanly via:
1. `Escape` keyboard press.
2. Backdrop click.
3. Explicit `Close` / `X` button ($\ge 44\text{px}$ touch target).

---

## ✅ Acceptance Criteria
- [ ] Systematic Chrome DevTools MCP browser walk-through executed across all 9 workspaces and 25+ modals.
- [ ] Adding, editing, and deleting candidate properties on Housing Workspace verified with zero errors.
- [ ] All form submissions update SQLite/LibSQL state and revalidate UI immediately.
- [ ] Zero unhandled JavaScript errors or hydration mismatches in browser console.
- [ ] Any identified UI or form submission bugs fixed and verified.
- [ ] `pnpm verify` (`lint + test + build`) passes cleanly.
