# Ticket #35.2: Warsaw Handover Workspace Subcomponent Decomposition

**Module**: `src/components/workspaces/`  
**Branch**: `feat/ticket-35-2-handover-workspace-decomposition`  
**Assigned Roles**: Frontend Architect, React/Next.js Specialist  
**Skills**: `execute-ticket`, `ponytail`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
`src/components/workspaces/WarsawHandoverWorkspace.tsx` has grown to ~53.1 KB (~1,200 lines), containing monolithic inline state and render trees for utility meter readings, room-by-room inventory lists, condition categorization, key/remote tallies, and A4 print triggers.
This ticket decomposes `WarsawHandoverWorkspace.tsx` into a clean subfolder `src/components/workspaces/handover/` with atomic components ($\le 250$ lines/file), improving maintainability and reducing agent token consumption while keeping 100% backward compatibility.

---

## 🏗️ Architectural Specification

### 1. New Subcomponents in `src/components/workspaces/handover/`
- **`HandoverMeterSection.tsx`**:
  - Utility meter reading inputs (Electricity kWh, Cold Water m³, Hot Water m³, Heating GJ) with auto-diff from baseline and photo attachment triggers.
- **`HandoverRoomInventory.tsx`**:
  - Room-by-room item catalog (Living Room, Bedroom, Kitchen, Bathroom, Hallway), condition badges (*Idealny*, *Dobry*, *Do naprawy*), replacement values, and inline edit/delete.
- **`HandoverKeySection.tsx`**:
  - Apartment key counters, mailbox keys, trash chip, and garage remote tallies.
- **`HandoverSummaryHUD.tsx`**:
  - Header statistics: total item count, retained valuation totals (PLN / EUR at 4.30 PLN/EUR), meter completeness status, and print protocol trigger.

### 2. Refactored `WarsawHandoverWorkspace.tsx`
- Refactor `src/components/workspaces/WarsawHandoverWorkspace.tsx` into a lean root coordinator ($\le 200$ lines).
- Must preserve exact `WarsawHandoverWorkspaceProps` (`inventoryItems`, `meterReadings`, `selectedPartner`).
- Retain print modal opening logic and server action dispatchers.

---

## ✅ Acceptance Criteria
- [ ] `src/components/workspaces/handover/` contains `HandoverMeterSection.tsx`, `HandoverRoomInventory.tsx`, `HandoverKeySection.tsx`, and `HandoverSummaryHUD.tsx`.
- [ ] Each extracted file is $\le 250$ lines with cyclomatic complexity $\text{CC} \le 10$.
- [ ] `WarsawHandoverWorkspace.tsx` is reduced to $\le 200$ lines acting as the root layout coordinator.
- [ ] `WarsawHandoverWorkspaceProps` and exports remain 100% backward-compatible.
- [ ] Meter reading inputs, inventory additions, condition updates, and print triggers operate seamlessly.
- [ ] Unit tests for the handover subcomponents pass with 0 errors.
- [ ] `pnpm test` and `pnpm build` pass with 0 errors.
