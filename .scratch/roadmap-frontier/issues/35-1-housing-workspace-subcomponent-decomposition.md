# Ticket #35.1: Housing Workspace Subcomponent Decomposition

**Module**: `src/components/workspaces/`  
**Branch**: `feat/ticket-35-1-housing-workspace-decomposition`  
**Assigned Roles**: Frontend Architect, React/Next.js Specialist  
**Skills**: `execute-ticket`, `ponytail`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
`src/components/workspaces/HousingWorkspace.tsx` has grown to ~69.5 KB (~1,500 lines), containing monolithic inline state and render trees for filtering, card grids, Kanban boards, table rows, statistical HUDs, and 5 separate modals.
This ticket decomposes `HousingWorkspace.tsx` into a cohesive subdirectory `src/components/workspaces/housing/` where each file is $\le 250$ lines, improving Hot Module Replacement (HMR) and reducing agent token consumption while maintaining 100% functional parity and existing component props contracts.

---

## 🏗️ Architectural Specification

### 1. New Subcomponents in `src/components/workspaces/housing/`
- **`HousingFilters.tsx`**:
  - Filter by search query, status pill selector (`all`, `interested`, `viewing_scheduled`, `applied`, `approved`, `rejected`), price range, bedrooms, total sqm, and partner attribution selector (`all`, `Patryk`, `Marlena`, `Both`).
  - View switcher buttons (Kanban, Grid, Table).
- **`HousingCard.tsx`**:
  - Listing thumbnail/placeholder, title, neighborhood tag, monthly rent, deposit requirement, bedrooms/sqm specs, assigned partner badge (`Added by Patryk/Marlena/Both`), status changer dropdown/buttons, and action buttons (Inquiry, View Details, Edit/Delete).
- **`HousingKanbanView.tsx`**:
  - 5-column Kanban board grouped by status (`interested`, `viewing_scheduled`, `applied`, `approved`, `rejected`).
  - Column count headers and drag/status trigger controls.
- **`HousingTableView.tsx`**:
  - Tabular view of properties with sortable headers (Price, Sqm, Neighborhood, Status, Partner).
- **`HousingStatsHUD.tsx`**:
  - Overview cards: total properties, average monthly rent, move-in capital required (Fianza + Garantía Adicional), and Warsaw rental yield offset comparison.
- **`HousingModalsContainer.tsx`**:
  - Clean coordinator encapsulating:
    - Property Creation / Edit Modal
    - Landlord Inquiry Generator Modal
    - Multi-Channel Property Ingestion / OCR Modal
    - Property Viewing Scheduler Modal
    - Tenant Solvency Dossier Modal
    - LAU Rental Contract Audit Modal

### 2. Refactored `HousingWorkspace.tsx`
- Refactor `src/components/workspaces/HousingWorkspace.tsx` into a lean root coordinator ($\le 200$ lines).
- Must preserve exact `HousingWorkspaceProps` (`properties`, `selectedPartner`, `profile`).
- Maintain existing state and callbacks for property CRUD, modal triggers, and filter state.

---

## ✅ Acceptance Criteria
- [x] `src/components/workspaces/housing/` contains `HousingFilters.tsx`, `HousingCard.tsx`, `HousingKanbanView.tsx`, `HousingTableView.tsx`, `HousingStatsHUD.tsx`, and `HousingModalsContainer.tsx`.
- [x] Each extracted file is $\le 250$ lines with cyclomatic complexity $\text{CC} \le 10$.
- [x] `HousingWorkspace.tsx` is reduced to $\le 200$ lines acting as the root layout coordinator.
- [x] `HousingWorkspaceProps` and exports remain 100% backward-compatible.
- [x] All property filtering, status transitions, view switching, and modal interactions function identically.
- [x] Unit tests for the housing subcomponents pass with 0 errors.
- [x] `pnpm test` and `pnpm build` pass with 0 errors.
