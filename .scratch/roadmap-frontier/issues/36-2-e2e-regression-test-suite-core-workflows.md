# Ticket #36.2: E2E Regression Test Suite for Core Workflows

**Module**: `tests/e2e/` & Vitest / Playwright Integration  
**Branch**: `feat/ticket-36-2-e2e-regression-test-suite`  
**Assigned Roles**: Test Automation Architect, Backend/Frontend Specialist  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
To prevent future regressions across feature development and architectural refactoring, we need an automated end-to-end regression test harness testing complete user workflows from database seed through Server Actions, UI calculations, and print dossier pre-flight validation.

---

## 🏗️ Architectural Specification

### 1. Test Harness Setup (`tests/e2e/`)
- Implement a comprehensive workflow regression suite simulating real browser user journeys against the actual LibSQL/SQLite test database:
  - `tests/e2e/auth_session_journey.test.ts`: Partner login, PIN rate limiting, cookie verification, context switching.
  - `tests/e2e/housing_lifecycle_journey.test.ts`: Property creation, editing, status pipeline (Interested ➔ Scheduled ➔ Applied ➔ Approved), solvency underwriting verification, LAU lease compliance scoring, and property deletion.
  - `tests/e2e/cargo_payload_journey.test.ts`: Box creation, item allocation, weight accumulation against 350 kg payload limit, status toggling, and DPD tracking link generation.
  - `tests/e2e/handover_meter_journey.test.ts`: Meter readings (Electricity, Cold/Hot Water, Heating), room fixture inventory addition/editing, key count tallies, and protocol data completeness.
  - `tests/e2e/runway_settlement_journey.test.ts`: Expense logging, 9-category aggregation, dual-currency PLN/EUR conversion, and partner settlement math.
  - `tests/e2e/statutory_dossiers_journey.test.ts`: Pre-flight completeness checks for all 10 dossiers (Solvency, Warsaw Handover, Pet Pass, Road Emergency, DGT Matriculation, LAU Audit, SIP Healthcare, SEPA Mandate, RIVIA Registration, Pocket Card).

### 2. Regression Protection Invariants
- Each test journey must assert:
  1. Server action executes and returns valid payload.
  2. Database state persists correctly in SQLite.
  3. UI state or domain calculator produces expected outputs.
  4. Optimistic state transitions reconcile cleanly.

### 3. CI & Verification Integration
- Ensure all E2E journeys execute under `pnpm test` and `pnpm verify`.
- Zero timeouts or flaky async handles.

---

## ✅ Acceptance Criteria
- [ ] `tests/e2e/` contains 6 comprehensive user journey regression test suites.
- [ ] Full coverage of Housing CRUD, Cargo payload, Handover protocol, Runway finances, Auth session, and Statutory dossiers.
- [ ] All new E2E tests pass with 0 failures under `pnpm test`.
- [ ] Integrated into `pnpm verify` and `.github/workflows/ci.yml`.
- [ ] Production build (`pnpm build`) succeeds with zero errors.
