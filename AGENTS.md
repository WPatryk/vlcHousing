# Agent Instructions

Warsaw ➔ Valencia Relocation & Dual-Mode Housing Assistant.

## Commands

- **TypeScript App (Next.js)**:
  - **Dev Server**: `pnpm dev` (serves on `http://localhost:3000`)
  - **Build App**: `pnpm build`
  - **Run Tests (`vitest`)**: `pnpm test`
  - **Seed SQLite DB**: `pnpm db:seed`
- **Legacy Python Services (Optional)**:
  - **Run app**: `.\venv\Scripts\python.exe app.py` (serves on `http://localhost:5000`)
  - **Verify DB & schema**: `.\venv\Scripts\python.exe test_db.py`

## Architecture & Invariants

- **Database**: SQLite database stored at `data/properties.db`, managed via LibSQL + Drizzle ORM (`src/db/schema.ts`, `src/db/index.ts`).
- **Domain Calculations**: Keep financial and legal formulas strictly isolated inside `src/lib/calculators/`:
  - `valencia_rental_costs.ts`: Spanish LAU & Ley 12/2023 rules (1m fianza + max 2m garantía adicional cap, 0€ tenant agency fees, 30-35% DTI seguro de impago solvency formulas, move-in capital runway).
  - `warsaw_rental_yield.ts`: Polish *najem prywatny* 8.5%/12.5% Ryczałt tax, Warsaw Net Rental Yield (PLN ➔ EUR), Effective Spanish Rent offset, multi-partner income aggregation, and live *Seguro de Impago* solvency scoring.
  - `valencia_purchase_costs.ts`: Purchase taxes (10% ITP, IVA+AJD), notary, registry, gestoría, mortgage amortization formulas.
  - `driving_transit_costs.ts`: Route A 2,650 km fuel model, motorway tolls (PL A2, FR A36/A9, ES AP-7 €0), transit hotels, and DGT Modelo 06 100% tax exemption rules.
  - `warsaw_inventory.ts`: Retained Warsaw apartment fixtures/furniture grouping, condition categorization, and official Polish tenant handover protocol (*Protokół zdawczo-odbiorczy*) generator.
- **Partner Ownership**: Multi-user task, cargo inventory, and property tagging for `Patryk`, `Marlena`, and `Both`.
- **Offline Integrations**: Dynamic RFC 5545 `.ics` calendar generator (with alarms) at `/api/export/calendar` and Todoist CSV export at `/api/export/todoist`.
- **UI Architecture**: Hybrid Master Command Center (Top Overview HUD + Active Phase T-30 Tasks + Horizontal Stepper + Modular Sidebar Workspaces).

## Agent Skills for Implementation

- **`/execute-plan`**: Autonomous sequential execution of multi-ticket plans (branching, CC review, verification, master merging).
- **`/tdd`**: Test-driven development for rental solvency calculations, move-in runway formulas, and `.ics` event generation.
- **`/codebase-design`**: Maintain deep modular interfaces between Next.js Server Components, domain calculators, and SQLite persistence.
- **`/domain-modeling`**: Consult and update `CONTEXT.md` whenever terms evolve.

## Issue Tracker

GitHub Issues on `WPatryk/vlcHousing`. See `docs/agents/issue-tracker.md`.
- **Triage labels**: See `docs/agents/triage-labels.md`.
- **Domain docs**: See `docs/agents/domain.md` and `CONTEXT.md`.
