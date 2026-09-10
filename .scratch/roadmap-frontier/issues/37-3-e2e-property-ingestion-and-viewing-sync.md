# Ticket #37.3: Playwright E2E Test Suite for Multi-Channel Property Ingestion & Viewing Sync

**Module**: `e2e/property_ingestion_modes.spec.ts` & `src/components/workspaces/HousingWorkspace.tsx`  
**Branch**: `feat/ticket-37-3-e2e-property-ingestion-and-viewing-sync`  
**Assigned Roles**: Principal QA Automation Architect, Full-Stack QA Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 1 (Critical User Paths & Statutory Blockers)**

---

## 🎯 Context & Objective
The Housing Hunter workspace includes advanced ingestion mechanisms (Raw HTML/text snippet paste, screenshot OCR parsing modal, and bookmarklet helper) as well as operational features like property viewing scheduling with automatic synchronization to the Timeline milestones, LAU contract compliance audits, and multi-property bulk table deletion.

While manual creation and URL input triggers are tested in `housing_lifecycle.spec.ts`, this ticket provides complete E2E test coverage for raw snippet parsing, OCR simulation review, viewing synchronization to the Timeline workspace, LAU contract compliance auditing, and multi-property bulk deletion.

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/property_ingestion_modes.spec.ts`
Implement test cases covering:
1. **Raw Text / Snippet Ingestion Parsing**:
   - Open `PropertyIngestionModal` and switch to "Paste raw snippet" tab.
   - Paste sample listing clipboard text (e.g. `Piso en Ruzafa, 1200€/mes, 85m2, 2 hab, 1 baño, amueblado, exterior, ascensor, fianza 1 mes`).
   - Click parse and assert extracted fields populate accurately in candidate form.
   - Save and verify property appears in the Housing pipeline.
2. **Screenshot OCR Ingestion Modal Flow**:
   - Switch to "Screenshot OCR" tab in ingestion modal.
   - Trigger OCR simulation parse.
   - Assert pre-filled values and confirm review before adding to candidate properties.
3. **Property Viewing Scheduling & Timeline Milestone Sync**:
   - Click "Schedule Viewing" on a candidate property.
   - Select date, time, viewing type (in-person vs virtual video), and attendee.
   - Submit viewing and assert property status updates to `contacted` with scheduled date.
   - Switch to Timeline workspace (`timeline`) and assert that a corresponding viewing milestone is created with matching details.
4. **LAU Contract Auditor Compliance Evaluation**:
   - Open LAU Contract Auditor modal from Housing header.
   - Input monthly rent, deposit amount, and extra guarantee months.
   - Test compliance evaluation: assert 0€ tenant fee banner, deposit cap validation (1m fianza + max 2m guarantee), and IRAV rent indexation guidelines.
5. **Table View Multi-Property Bulk Selection & Deletion**:
   - Switch to Table view in Housing workspace.
   - Create 2 test properties.
   - Select multiple properties using table checkboxes.
   - Click bulk delete button and confirm dialog.
   - Assert selected properties are deleted and UI reconciles.

---

## ✅ Acceptance Criteria
- [x] Spec `e2e/property_ingestion_modes.spec.ts` created with 5 comprehensive E2E tests.
- [x] Snippet parsing, OCR modal review, viewing milestone synchronization, LAU auditor, and bulk deletion verified in live DOM.
- [x] Tests pass cleanly in headless Playwright runner (`pnpm test:e2e`).
- [x] Zero regressions across existing Vitest unit test suite (611 tests).
