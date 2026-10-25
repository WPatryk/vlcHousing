# W2 shared planner types — verification

Branch `feat/41-planner-types`, parent `1050dec`. One new production file: `src/lib/calculators/trip_planner_types.ts` (types only, erased at compile time).

## Why no runtime/browser/DB evidence
The file exports interfaces and type aliases only; nothing executes, so there is no app behaviour, route, schema or UI to run. A runtime test would only assert constants the test sets itself. No database bootstrap, seed, server or `.env` file was used or read.

## Commands (corepack pnpm 9.15.5, remote DB/auth variables blanked, `E2E_DATABASE_PATH` local)
- `pnpm install --frozen-lockfile`: lockfile satisfied; the optional `better-sqlite3` native build failed (node-gyp) on this machine. Tests and build do not need it; this is an environment limit, not caused by the change.
- `tsc --noEmit -p .`: pass.
- Temporary uncommitted consumer (deleted, not committed): built a `PlanTripInput` from `RouteDefinition` with arrival+days anchors, locked stay, daylight provider and equipment; assigned a `TripPlan`, `PlannedDay` and `PlanWarning[]`. `tsc --noEmit` passed.
- `next lint --file src/lib/calculators/trip_planner_types.ts`: no warnings or errors.
- `pnpm verify` equivalent: `pnpm verify` itself cannot run here because its nested `pnpm` resolves to a global v11 that refuses the pinned 9.15.5, so its three stages ran separately via corepack: `lint` pass, `test` 60 files / 696 tests pass, `build` pass. Full output: `verify.log`.

## Contract notes (signature compatibility with ticket #41.2)
- `route: ComposedRoute` in the ticket is `RouteDefinition` from `../routes/route_types`; no duplicate route model was added.
- `feasible`, `lockedStay`, `has3pmsf`, `DaylightProvider` call signature and all ticket property names are unchanged. Inline `blocks`/`stops` shapes are named `PlannedBlock`/`BlockStop`, structurally identical.
- Added: `PlanTripInput` (the ticket's input literal), `TripEquipment`, `PlanWarningCode`, `PlanWarning`.
- Warning codes: the six ticket codes, plus `BLOCK_STRETCHED`, `SEASONAL_RULE_UNVERIFIED`, `WEATHER_TRIGGERED_RULE` and `ARRIVAL_LATE`, so stretched blocks, unverified seasonal applicability or unknown equipment, and informational weather rules are distinguishable and unknown conditions are never reported as compliant.
- `PlanWarning` locators are `atKm`, `ruleId` and `nightIndex`, each tied to a golden scenario (A75 segment, seasonal rule, locked night).
- Anchors: the type permits any subset; the "exactly two" rule is a runtime validation owned by #41.2. Seed `arrival 2026-11-06T15:00+01:00` + 4 days and the days-unset golden (`departure 2026-11-03T07:00+01:00` + arrival) are engine/persistence concerns, not encoded here.
- No planner function exported; #41.2 is not delivered by this change.

## Limitations
Independent review and CI are coordinator-owned. The type-only change cannot prove engine behaviour.
