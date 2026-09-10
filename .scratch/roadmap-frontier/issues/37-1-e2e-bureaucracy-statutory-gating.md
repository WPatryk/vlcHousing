# Ticket #37.1: Playwright E2E Test Suite for Valencia Landing & Statutory Bureaucracy Gating

**Module**: `e2e/bureaucracy_gating.spec.ts` & `src/components/workspaces/ValenciaLandingWorkspace.tsx`  
**Branch**: `feat/ticket-37-1-e2e-bureaucracy-statutory-gating`  
**Assigned Roles**: Principal QA Automation Architect, Full-Stack QA Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 1 (Critical User Paths & Statutory Blockers)**

---

## 🎯 Context & Objective
The Valencia Landing workspace manages the 5 critical Spanish bureaucracy streams required for relocation settlement: Empadronamiento, NIE Verde EX-18, SIP Public Healthcare, RIVIA Companion Animal Registration, and SEPA Direct Debit Mandates.

While unit tests validate the underlying validation schemas and calculators, there is currently no browser E2E test verifying statutory prerequisite gating (e.g. active Padrón requirement before EX-18 progression), Cita Previa appointment tab navigation, SIP clinic selection, Spanish IBAN validation, or RIVIA statutory fee calculations. This test suite ensures end-to-end user path protection for all Valencia statutory administrative onboarding.

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/bureaucracy_gating.spec.ts`
Implement test cases covering:
1. **Padrón Prerequisite Lockout & Warning**:
   - Navigate to Valencia Landing workspace (`valencia-landing`).
   - Verify that when Empadronamiento is pending, the EX-18 stream card / modal displays clear prerequisite warnings (<90d Padrón required).
   - Toggle Padrón status to `completed` and verify that EX-18 progression unlocks.
2. **Cita Previa Assistant & Tasa 790 Code 012**:
   - Open Cita Previa modal from workspace header and stream cards.
   - Switch between Padrón, EX-18, and Tasa 790 Code 012 tabs.
   - Validate the €12/applicant bank payment fee checklist and required document verification list.
3. **SIP Healthcare Center Selection & Onboarding Dossier**:
   - Open SIP Healthcare modal (`SipHealthcareModal`).
   - Select canonical neighborhood (*Ruzafa* / *Botànic*), verify assigned Centro de Salud details, and switch between S1 Form NFZ transfer and Alta Autónomo checklists.
4. **SEPA Banking Migration & IBAN Modulo-97 Validation**:
   - Open SEPA Migration modal (`SepaMigrationModal`).
   - Input valid Spanish IBAN format (e.g. `ES91 2100 ...`), verify bank entity identification (CaixaBank/BBVA/Santander), and assert CCC control calculation.
   - Input invalid IBAN and verify inline validation error feedback.
5. **RIVIA Companion Animal 30-Day Registration**:
   - Open RIVIA Pet Registration modal (`RiviaRegistryModal`).
   - Verify 30-day statutory arrival countdown timer.
   - Input 15-digit ISO 11784/11785 microchip number and assert statutory fee breakdown (€25 vet + €14.43 municipal census = €39.43).

---

## ✅ Acceptance Criteria
- [x] Spec `e2e/bureaucracy_gating.spec.ts` created with 5 robust, isolated E2E tests.
- [x] Prerequisite gating from Padrón to EX-18 verified in live DOM.
- [x] Cita Previa, SIP, SEPA, and RIVIA modals tested with valid and invalid inputs.
- [x] Tests execute cleanly in headless Playwright runner (`pnpm test:e2e`).
- [x] Zero regressions across existing Vitest unit test suite (611 tests).
