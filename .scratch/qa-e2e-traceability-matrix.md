# E2E Coverage Status

Updated 2026-09-11. This is a scope and risk register, not a coverage percentage or a record of passing test counts.

## Current implementation

- Playwright runs browser journeys from `e2e/` against desktop Chromium only.
- The committed baseline covers authentication, housing, cargo, Warsaw handover, runway, statutory dossiers, Valencia Landing bureaucracy, Route A transit, and property-ingestion flows.
- `e2e/command_palette.spec.ts` exists in the working tree but is not committed. It is not release coverage.
- Every run recreates and seeds `.e2e/properties.db`; cleanup rejects developer and remote paths. The suite never uses Turso and is a pull-request CI gate.
- `pnpm verify` runs lint, Vitest, and the production build; it does not run Playwright.

## Confirmed browser-coverage limits

| Area | Current status | Required next step |
|---|---|---|
| E2E data | Fresh isolated SQLite seed per run | [RD-40](https://github.com/WPatryk/vlcHousing/issues/18) |
| Core journey assertions | State-based waits and required outcomes in committed baseline | [RD-41](https://github.com/WPatryk/vlcHousing/issues/19) |
| Partner Session Gate | Unauthenticated redirect and valid keypad session access are covered | [RD-42](https://github.com/WPatryk/vlcHousing/issues/20) |
| CI | Chromium E2E is required on pull requests; failures retain diagnostics | [RD-43](https://github.com/WPatryk/vlcHousing/issues/21) |
| Mobile and offline | iPhone-class drawer navigation and registered-worker offline shell | [RD-44](https://github.com/WPatryk/vlcHousing/issues/22) |
| Exports | Anonymous 401 and authenticated calendar, Todoist, backup, and diagnostics contracts | [RD-45](https://github.com/WPatryk/vlcHousing/issues/23) |
| Multi-write and ingestion boundaries | Viewing-to-timeline, idempotent receipt reconciliation, and ingestion success/rejection branches | [RD-46](https://github.com/WPatryk/vlcHousing/issues/24) |

## Deferred scope

- Settings/onboarding E2E requires the isolated-data lifecycle before it can safely create a first-run relocation profile.
- Cross-workspace localization and preference persistence remain a browser-coverage gap and need a follow-up ticket.
- Service-worker cache proof requires registered-worker offline navigation; a synthetic offline event proves only UI state.

## Usage

The baseline is ready for CI. Do not mark a workflow fully protected because a spec exists: a journey must assert a meaningful user-visible outcome against controlled data.
