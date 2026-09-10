# Ticket #38.2: Playwright E2E Test Suite for Onboarding Setup Wizard & Settings Persistence

**Module**: `e2e/setup_wizard_settings.spec.ts` & `src/components/wizard/`  
**Branch**: `feat/ticket-38-2-e2e-onboarding-wizard-and-settings-persistence`  
**Assigned Roles**: Principal QA Automation Architect, Full-Stack QA Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 2 (Interactive UI & Power-User Tools)**

---

## 🎯 Context & Objective
The Relocation Profile engine manages all core parameters across the app: target move date, origin/destination corridors, companion animals (2 cats: Mimi & Gucio), vehicle payload limits, multi-partner B2B income models, and Warsaw rental offsets.

These parameters are configured during first-run via the 5-step `SetupWizardModal` and subsequently edited via `SettingsModal`. This ticket establishes browser E2E test coverage verifying that profile creation, settings overrides, and database health snapshot exports execute cleanly and immediately re-render dependent components (countdown timer, cargo capacity, and solvency figures).

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/setup_wizard_settings.spec.ts`
Implement test cases covering:
1. **First-Run Onboarding Setup Wizard (5-Step Stepper)**:
   - Trigger the Onboarding Setup Wizard modal.
   - Step through Step 1 (Relocation Dates & Cities), Step 2 (Companion Animals), Step 3 (Vehicle Payload), Step 4 (Household B2B Financials), and Step 5 (Summary & Confirmation).
   - Complete setup and assert modal closes with relocation profile initialized in SQLite/LibSQL.
2. **Settings Modal Configuration Overrides**:
   - Open Settings modal from Header HUD gear icon.
   - Switch between General, Vehicle, Housing/Warsaw, and Income tabs.
   - Update target move date to a custom date (e.g. `2026-12-01`).
   - Save changes and verify Header HUD countdown recalculates immediately.
3. **Vehicle Payload Limit Overrides**:
   - In Settings modal, adjust vehicle trunk payload capacity from `180 kg` to `220 kg`.
   - Save and navigate to Cargo workspace (`cargo`).
   - Assert that the Vehicle Payload Budget Gauge reflects the new `220 kg` ceiling.
4. **Household B2B Income Updates & Solvency Dossier Sync**:
   - Update Patryk and Marlena monthly B2B earnings in Settings modal.
   - Save and open Solvency Dossier modal in Housing workspace.
   - Verify that the combined gross/net monthly income and maximum affordable rent update dynamically.
5. **System Health Diagnostics & DB Backup Export**:
   - Open System Diagnostics modal (`DiagnosticsModal`) from Header HUD.
   - Inspect LibSQL / Turso cloud connection telemetry and roundtrip latency.
   - Click "Download Database Snapshot (JSON)" and assert file download initiation.

---

## ✅ Acceptance Criteria
- [ ] Spec `e2e/setup_wizard_settings.spec.ts` created with 5 comprehensive E2E tests.
- [ ] Onboarding wizard 5-step completion, settings overrides, and sync to HUD verified in live DOM.
- [ ] Diagnostics telemetry and backup snapshot trigger verified.
- [ ] Tests pass cleanly in headless Playwright runner (`pnpm test:e2e`).
- [ ] Zero regressions across existing Vitest unit test suite (611 tests).
