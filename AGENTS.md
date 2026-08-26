# Agent Instructions

Valencia property purchase and rental analysis application.

## Commands

- **Run app**: `python app.py` (serves on `http://localhost:5000`)
- **Init / reset DB**: `python backend/database/db_init.py` (re-creates `data/properties.db`)
- **Verify DB & schema**: `python test_db.py`
- **Verify cost calculators**: `python backend/calculators/valencia_costs.py`

## Architecture & Invariants

- **Database**: SQLite via `backend.database.db_init.get_connection()`. Access rows by column name (`sqlite3.Row`). Pass all query parameters via `?` tuples.
- **Domain calculations**: Valencia regional rules apply (10% ITP transfer tax; Spanish LAU rental deposit caps). Keep financial and legal formulas isolated inside `backend/calculators/`.

## Agent skills

### Issue tracker

GitHub Issues on `WPatryk/vlcHousing`. See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical triage roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout (`CONTEXT.md` and `docs/adr/` at root). See `docs/agents/domain.md`.
