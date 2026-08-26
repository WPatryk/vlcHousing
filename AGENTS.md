# Agent Instructions

Warsaw ➔ Valencia Relocation & Dual-Mode Housing Assistant.

## Commands

- **Run app**: `.\venv\Scripts\python.exe app.py` (serves on `http://localhost:5000`)
- **Init / reset DB**: `.\venv\Scripts\python.exe backend/database/db_init.py` (re-creates `data/properties.db`)
- **Verify DB & schema**: `.\venv\Scripts\python.exe test_db.py`
- **Verify purchase calculators**: `.\venv\Scripts\python.exe backend/calculators/valencia_costs.py`
- **Verify rental calculators**: `.\venv\Scripts\python.exe backend/calculators/valencia_rental_costs.py`

## Architecture & Invariants

- **Database**: SQLite via `backend.database.db_init.get_connection()`. Access rows by column name (`sqlite3.Row`). Pass all query parameters via `?` tuples.
- **Domain Calculations**: Keep financial and legal formulas strictly isolated inside `backend/calculators/`:
  - `valencia_costs.py`: Purchase taxes (10% ITP, IVA+AJD), notary, registry, gestoría, mortgage formulas.
  - `valencia_rental_costs.py`: Spanish LAU & Ley 12/2023 rules (1m fianza + max 2m garantía adicional cap, 0€ tenant agency fees, 30-35% DTI seguro de impago solvency formulas, move-in capital runway).
- **Partner Ownership**: Multi-user task and inventory tagging for `Patryk`, `Marlena`, and `Both`.
- **Offline Integrations**: Standard RFC 5545 `.ics` calendar generator (with alarms) and Todoist CSV template export.
- **UI Architecture**: Hybrid Master Command Center (Top Overview HUD + Active Phase T-30 Tasks + Horizontal Stepper + Modular Sidebar Workspaces).

## Agent Skills for Implementation

- **`/tdd`**: Test-driven development for rental solvency calculations, move-in runway formulas, and `.ics` event generation.
- **`/codebase-design`**: Maintain deep modular interfaces between Flask controllers, domain calculators, and SQLite persistence.
- **`/domain-modeling`**: Consult and update `CONTEXT.md` whenever terms evolve.

## Issue Tracker

GitHub Issues on `WPatryk/vlcHousing`. See `docs/agents/issue-tracker.md`.
- **Triage labels**: See `docs/agents/triage-labels.md`.
- **Domain docs**: See `docs/agents/domain.md` and `CONTEXT.md`.
