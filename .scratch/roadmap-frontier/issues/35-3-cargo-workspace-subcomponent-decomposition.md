# Ticket #35.3: Cargo Workspace Subcomponent Decomposition

**Module**: `src/components/workspaces/`  
**Branch**: `feat/ticket-35-3-cargo-workspace-decomposition`  
**Assigned Roles**: Frontend Architect, React/Next.js Specialist  
**Skills**: `execute-ticket`, `ponytail`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
`src/components/workspaces/CargoWorkspace.tsx` has grown to ~50.4 KB (~1,100 lines), combining packing channel filtering, box cards, payload weight calculation, DPD dispatch hub, and box item modals into a single file.
This ticket decomposes `CargoWorkspace.tsx` into `src/components/workspaces/cargo/` with modular subcomponents ($\le 250$ lines/file), maintaining 100% feature parity, optimistic updates, and component props contracts.

---

## 🏗️ Architectural Specification

### 1. New Subcomponents in `src/components/workspaces/cargo/`
- **`CargoBoxCard.tsx`**:
  - Individual box card rendering box ID (`Box #01`), name, channel badge, weight (kg), status toggle (`packed` / `open`), optimistic toast trigger with Undo, DPD tracking deep-link, and edit/delete actions.
- **`PayloadBudgetGauge.tsx`**:
  - Visual gauge displaying vehicle trunk payload weight against the profile limit (e.g. 350 kg) with Green (<75%), Amber (75–100%), and Red (>100%) alerts.
- **`DpdDispatchSection.tsx`**:
  - Freight shipment section with auto-generated tracking links (`https://tracktrace.dpd.com.pl/...`), box sealing checklist, and courier contact notes.
- **`CargoChannelTabs.tsx`**:
  - Channel switcher tabs (Car Trunk, Courier Freight, Sell/Donate in Warsaw, Buy in Valencia) with item counts and total weight per channel.

### 2. Refactored `CargoWorkspace.tsx`
- Refactor `src/components/workspaces/CargoWorkspace.tsx` into a lean coordinator ($\le 200$ lines).
- Must preserve exact `CargoWorkspaceProps` (`cargoBoxes`, `selectedPartner`, `profile`).
- Retain box addition and item edit modals.

---

## ✅ Acceptance Criteria
- [x] `src/components/workspaces/cargo/` contains `CargoBoxCard.tsx`, `PayloadBudgetGauge.tsx`, `DpdDispatchSection.tsx`, and `CargoChannelTabs.tsx`.
- [x] Each extracted file is $\le 250$ lines with cyclomatic complexity $\text{CC} \le 10$.
- [x] `CargoWorkspace.tsx` is reduced to $\le 200$ lines acting as the root layout coordinator.
- [x] `CargoWorkspaceProps` and exports remain 100% backward-compatible.
- [x] Optimistic box packing toggle, DPD tracking links, and payload calculations remain fully functional.
- [x] Unit tests for the cargo subcomponents pass with 0 errors.
- [x] `pnpm test` and `pnpm build` pass with 0 errors.

