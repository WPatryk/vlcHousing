# Ticket #36.2: Playwright E2E Regression Test Suite for Core Workflows

**Module**: `e2e/` & Playwright Test Runner  
**Branch**: `feat/ticket-36-2-e2e-regression-test-suite`  
**Assigned Roles**: Test Automation Architect, Quality Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
To prevent future regressions across feature development, refactoring, and parallel wave integrations, we need an automated end-to-end regression test harness built with **Playwright**.
Playwright will drive real browser sessions against the Next.js local server to validate complete user journeys: PIN authentication, housing property ingestion/CRUD, cargo payload calculations, Warsaw handover meter readings, financial runway split settlements, and statutory A4 printable dossiers.

---

## 🏗️ Architectural Specification

### 1. Playwright Setup & Configuration (`playwright.config.ts`)
- Configure `playwright.config.ts`:
  - Base URL: `http://localhost:3000`.
  - Automatic `webServer` orchestration (`command: 'pnpm dev'`, `port: 3000`, `reuseExistingServer: !process.env.CI`).
  - Headless execution with mobile viewport and desktop Chrome/Chromium coverage.
  - Video and trace recording on failure (`trace: 'on-first-retry'`).

### 2. Core Playwright User Journey Specs (`e2e/`)
- **`e2e/auth_session.spec.ts`**:
  - Partner profile selection (`Patryk` / `Marlena`).
  - Keypad PIN entry (`0070` / `7496`), rate limiting lockout checks on invalid attempts, 90-day session cookie verification, and context switching.
- **`e2e/housing_lifecycle.spec.ts`**:
  - Add property manually (title, neighborhood, rent, deposit, partner attribution).
  - Test listing import modal (URL scraper and clipboard image paste).
  - Status pipeline progression (Interested ➔ Scheduled ➔ Applied ➔ Approved ➔ Rejected) in both Kanban and Table views.
  - Solvency Score recalculation and Landlord Inquiry tone generator modal.
  - Property deletion and optimistic UI reconciliation.
- **`e2e/cargo_payload.spec.ts`**:
  - Create cargo boxes with channel allocation (Trunk, Freight, Sell, Buy).
  - Optimistic status toggle (`open` ➔ `packed`) with Toast notification and instant Undo action.
  - Vehicle trunk payload gauge updates (Green <75%, Amber 75-100%, Red >100%) as box weights change.
  - DPD parcel tracking URL generation and sealing checklist modal.
- **`e2e/warsaw_handover.spec.ts`**:
  - Meter reading entry (Electricity kWh, Cold/Hot Water m³, Heating GJ) with auto-diff calculation.
  - Room inventory items addition, condition badge updates, and key counters.
  - A4 Handover Protocol print view preview validation.
- **`e2e/runway_settlement.spec.ts`**:
  - Expense creation across 9 categories, paid status toggles, and partner allocation.
  - Dual-currency PLN ⇄ EUR live conversions (4.30 PLN/EUR).
  - Settlement balance card verification (who owes whom in EUR & PLN).
- **`e2e/statutory_dossiers.spec.ts`**:
  - Master Dossier binder navigation.
  - In-app A4 zoomable previewer and pre-flight validation rules across Cita Previa, SIP Healthcare, RIVIA Pet Register, SEPA Direct Debit, and DGT Modelo 06 dossiers.

### 3. CI & Verification Scripts (`package.json`)
- Add `"test:e2e": "playwright test"` to `package.json`.
- Add `"test:e2e:ui": "playwright test --ui"` for interactive debugging.
- Integrate into GitHub Actions (`.github/workflows/ci.yml`).

---

## ✅ Acceptance Criteria
- [x] `@playwright/test` configured with clean `playwright.config.ts` and automated dev server orchestration.
- [x] 6 comprehensive Playwright test specs implemented in `e2e/` covering all core user journeys.
- [x] All Playwright E2E tests pass cleanly in headless mode (`pnpm test:e2e`).
- [x] `package.json` updated with `"test:e2e"` script.
- [x] Production build and existing Vitest unit test suite (573 tests) remain 100% passing.

