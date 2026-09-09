# Ticket #36.3: Client Form State Hardening, Action Error Handling & Toast Feedback

**Module**: `src/components/` & `src/lib/actions/`  
**Branch**: `feat/ticket-36-3-form-state-error-hardening`  
**Assigned Roles**: Frontend Engineer, UX Specialist  
**Skills**: `execute-ticket`, `ponytail`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
Form submissions across modals should never fail silently, enter stuck loading states, or lose user inputs upon unexpected errors.
This ticket hardens all modal and workspace forms across the application with:
1. Standardized client-side form validation before submission.
2. Inline field error alerts and non-blocking toast notifications on Server Action rejection.
3. Loading spinners with disabled submit buttons during pending Server Actions (`isPending`).
4. Automatic clean form resets on successful mutation.
5. Consistent multi-channel modal dismissal (Escape key, backdrop click, $\ge 44\text{px}$ close button).

---

## 🏗️ Architectural Specification

### 1. Form Hardening Scope Across Workspaces
- **Housing Workspace**:
  - `HousingEditModal.tsx`: Validate numeric bounds (price > 0, sqm > 0, deposit >= 0), partner selection, and required title/neighborhood.
  - `PropertyIngestionModal.tsx`: Handle invalid URLs or unparseable screenshot OCR text with actionable fallback tips.
  - `ViewingSchedulerModal.tsx`: Validate appointment date and time selection.
- **Warsaw Handover Workspace**:
  - `HandoverItemModal.tsx`: Validate item name, room assignment, and replacement value in PLN.
  - `HandoverMeterSection.tsx`: Validate meter inputs are numeric and greater than previous baseline readings.
- **Cargo Workspace**:
  - `CargoBoxFormModal.tsx`: Validate box name, weight in kg, and channel assignment.
  - `InspectBoxModal.tsx`: Validate item additions inside boxes.
- **Runway Workspace**:
  - `RunwayExpenseModal.tsx`: Validate expense title, amount, category, and paidBy partner.
- **Settings & Wizard Modals**:
  - `SettingsModal.tsx` & `SetupWizardModal.tsx`: Validate move date format, vehicle payload limit, and household income numbers.

### 2. Standardized Error & Feedback UI
- Wire all form submissions to `showToast({ type: "success" | "error", message })` from `src/lib/ui/toast_store.ts`.
- Ensure server-side validation errors returned via `safe_action.ts` (`fieldErrors`) render directly under their respective input fields in `text-rose-600 text-xs`.

---

## ✅ Acceptance Criteria
- [ ] All 10+ modal forms hardened with client-side validation, loading states, and inline field error display.
- [ ] No form allows submitting invalid negative numbers, empty required strings, or invalid dates.
- [ ] Successful submissions trigger success toasts and close/reset modals automatically.
- [ ] Modal dismissal via Escape key, backdrop click, and close button tested and working across all dialogs.
- [ ] Unit tests for form validation states and modal interactions pass with 0 errors.
- [ ] `pnpm verify` (`lint + test + build`) passes cleanly.
