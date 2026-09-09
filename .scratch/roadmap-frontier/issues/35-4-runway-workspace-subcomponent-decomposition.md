# Ticket #35.4: Runway & Financial Workspace Subcomponent Decomposition

**Module**: `src/components/workspaces/`  
**Branch**: `feat/ticket-35-4-runway-workspace-decomposition`  
**Assigned Roles**: Frontend Architect, React/Next.js Specialist  
**Skills**: `execute-ticket`, `ponytail`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
`src/components/workspaces/RunwayWorkspace.tsx` has grown to ~42.1 KB (~900 lines), containing monolithic inline state and rendering for expense tables, partner balance settlement, dual-currency PLN/EUR conversion, and modal forms.
This ticket decomposes `RunwayWorkspace.tsx` into `src/components/workspaces/runway/` with modular subcomponents ($\le 250$ lines/file), maintaining 100% feature parity and component props contracts.

---

## 🏗️ Architectural Specification

### 1. New Subcomponents in `src/components/workspaces/runway/`
- **`RunwayCategoryLedger.tsx`**:
  - Itemized expense table categorized by 9 domains (Housing Deposit, Moving Logistics, Pet Travel, Legal & Admin, Furnishing Buffer, Vehicle Prep, Temporary Stay, Emergency Reserve, Other).
  - Displays dual-currency amounts (EUR and PLN at 4.30 PLN/EUR), paid/unpaid status toggles, partner attribution, and inline edit/delete triggers.
- **`RunwaySettlementCard.tsx`**:
  - Financial allocation card calculating individual vs shared paid amounts and computing who owes whom in EUR and PLN.
- **`RunwaySummaryHUD.tsx`**:
  - Top overview cards: Total Runway Budget, Spent to Date, Remaining Capital Buffer, and Liquid Reserves Coverage.

### 2. Refactored `RunwayWorkspace.tsx`
- Refactor `src/components/workspaces/RunwayWorkspace.tsx` into a lean coordinator ($\le 200$ lines).
- Must preserve exact `RunwayWorkspaceProps` (`expenses`, `selectedPartner`).
- Retain expense creation/edit modal triggers.

---

## ✅ Acceptance Criteria
- [ ] `src/components/workspaces/runway/` contains `RunwayCategoryLedger.tsx`, `RunwaySettlementCard.tsx`, and `RunwaySummaryHUD.tsx`.
- [ ] Each extracted file is $\le 250$ lines with cyclomatic complexity $\text{CC} \le 10$.
- [ ] `RunwayWorkspace.tsx` is reduced to $\le 200$ lines acting as the root layout coordinator.
- [ ] `RunwayWorkspaceProps` and exports remain 100% backward-compatible.
- [ ] Expense addition/editing, settlement math, and dual-currency toggles remain fully functional.
- [ ] Unit tests for the runway subcomponents pass with 0 errors.
- [ ] `pnpm test` and `pnpm build` pass with 0 errors.
