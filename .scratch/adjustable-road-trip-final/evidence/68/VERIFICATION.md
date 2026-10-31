# #68 local verification

Builder: Claude Opus 5.5 (GPT out of usage). Base HEAD `fde6488`. Everything below is uncommitted.

## Observed red baselines

- `red-planner.txt`: 7 new planner tests failed before the change. The planner ignored `dayDepartureTimes`: day 2 started at 07:00 instead of 09:30, the derived departure did not move, the final day still started early, and an invalid time was accepted.
- `red-preview-and-save.txt`: 14 failed. `previewDepartureException` did not exist; the workspace did not wait for today's departure time; the server rejected `dayDepartureTimes` as an unknown key; the `day_departure_times` column did not exist. The "booked night" server case passed for the wrong reason (the strict schema rejected the key). It was rewritten as the held-stop case, and the mutation run below proves it.
- `red-server-gate-mutation.txt`: with the server departure gate disabled (temporary edit, reverted), 2 tests failed: the past-date and held-stop rejections. This shows they depend on the server check, not on other validation.
- `e2e-focused-first.txt`: the first focused browser run of the new spec plus the #67 spec passed 8/8. No browser red was captured: the spec was written after the UI.

## Final gates

Every run sourced `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in the same PowerShell invocation. Node 24.21.0, pnpm 9.15.5 (pinned shim). No install was needed. Data was local only: temporary SQLite in unit tests and `.e2e/properties.db` for E2E.

| Gate | Result | Receipt |
| --- | --- | --- |
| `corepack pnpm@9.15.5 exec tsc --noEmit` | PASS, exit 0 | `typecheck.txt` |
| `pnpm verify` (with `E2E_DATABASE_PATH=.e2e/properties.db`) | PASS, exit 0; lint, 1264 tests / 104 files, build | `verify.txt` |
| `pnpm test:e2e` with `E2E_PORT=3166` | PASS, exit 0; 90/90 in 8.6 min, no retries | `e2e.txt` |
| Focused unit (5 files) | PASS, 265 tests | `green-focused.txt` |
| Complexity | New/touched ≤ 10; existing higher counts unchanged | `complexity.md`, `complexity.json`, `complexity-tests.json` |

After the full run, the overwritten #66/#67 captures were restored with `git checkout -- .scratch/adjustable-road-trip-final/evidence/66/browser .scratch/adjustable-road-trip-final/evidence/67/browser`. No listener remains on 3166; the E2E-owned server stopped itself.

## Browser proof

The proof is Playwright Chromium on the isolated app (`e2e/departure_exception.spec.ts`), 1440×900 and 390×844, EN and PL. The browser clock was fixed at 1 Nov 2026 10:00. The fixture is departure 3 Nov 12:00 plus target arrival 6 Nov 15:00 (Hermsdorf), with a held Béziers stop on night 3.

Each case covers these steps:

- The date choices are 4–6 Nov; the pinned 3 Nov is not offered.
- The `type="time"` input starts at 07:00.
- Setting 09:30 on 4 Nov shows the preview, refuses saving while offline, then saves. The 4 Nov day card shows 09:30 and the 5 Nov card shows 07:00.
- After a reload the saved time shows.
- 13:00 on 6 Nov lists the held Béziers night as a conflict and saving is disabled.
- Moving the arrival to 22:00 clears the conflict, and saving needs the acceptance checkbox.
- The partner's reloaded view shows both times.
- "Use the normal start" clears 4 Nov.
- The partner's now-outdated screen is rejected.
- In the database, only the 6 Nov exception remains, the arrival is 22:00, and the held stop is unchanged.

`browser/observations.json` combines the four cases. It records 24 measured controls (all ≥ 44 px) and zero console/page errors. The captures are `preview`, `reloaded`, `conflict`, `confirmation`, `partner` and `cleared` for each `<width>-<language>`. T3 preview tools were not used; the Playwright Chromium fallback is the evidence. This is not DevTools, Safari, Firefox or phone acceptance.

## Scope

- No commits, pushes, PR/issue edits, stash use, other checkouts, `.env.prod`, remote DB, household data changes or new packages.
- `LEDGER.md` and `RESUME.md` were modified by the coordinator during this run; the builder did not edit them.
- `inspect-plan.ts` is the read-only script used to capture the expected real-route values (`tsx`).

## R2 — review round 1 fixes

Base HEAD `d5435cf`. Everything below is uncommitted.

### Fixes

1. Server clock (blocking). `src/lib/server_clock.ts#serverNow()` is the one server "now" for trip-plan checks; `assertDayRulesWrite` (the #67 and #68 save gate) uses it. It honours `E2E_NOW` only when `E2E_DATABASE_PATH` is set and `NODE_ENV` is not `production`. `e2e/server.ts` sets `E2E_NOW` to `SERVER_NOW` = 2026-11-01T10:00:00+01:00 for its isolated server. No other spec needed a new fixed instant: only `assertDayRulesWrite` read the server clock for a trip plan, and only the #67/#68 journeys change day rules.
2. `previewDepartureException` moves `now` forward to the latest check-in (`effectiveNow`) before refusing dates and building plans; `DepartureSection` does the same before listing dates.

### Observed red

- `red-r2-clock-and-effective-now.txt`: `server_clock.test.ts` failed (module missing), and the new `trip_allowance.test.ts` case ("refuses a date that a check-in has already reached even when this phone's clock is earlier": check-in 4 Nov 08:00, phone 3 Nov 22:00) failed with `isDateRefused` false.
- `red-r2-e2e-server-clock-shifted.txt`: the departure-exception and driving-allowance specs with every Node process's clock moved to 20 Nov 2026 by the throwaway preload `shift-clock.cjs` (`NODE_OPTIONS=--require …`, `SHIFT_CLOCK_TO=2026-11-20T09:00:00Z`; the log shows `[shift-clock] … now 2026-11-20T09:00…` for the Next.js processes), before `e2e/server.ts` set `E2E_NOW`. 8/8 failed at the server save: "Saved departure times: 2026-11-04 09:30" and the after-midnight "Saved allowances: …" never appeared.

### Green

- `green-r2-e2e-server-clock-shifted.txt`: the same shifted run after the fix: 8/8 passed in 2.1 min. This proves the journeys no longer depend on the real date, including after the 7 Nov 15:00 arrival.
- `green-r2-focused.txt`: `server_clock.test.ts`, `trip_allowance.test.ts`, `complete_trip_save.test.ts`: 35 passed.

### Gates

Each run sourced `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in the same PowerShell invocation, with `NODE_OPTIONS` cleared (no clock shift).

| Gate | Result | Receipt |
| --- | --- | --- |
| `corepack pnpm@9.15.5 exec tsc --noEmit` | PASS, exit 0 | `r2-typecheck.txt` |
| `pnpm verify` (with `E2E_DATABASE_PATH=.e2e/properties.db`) | PASS, exit 0; lint, 1269 tests / 105 files, build | `r2-verify.txt` |
| `pnpm test:e2e` with `E2E_PORT=3166` | PASS, exit 0; 90/90 in 8.6 min, no retries; no listener left on 3166 | `r2-e2e.txt` |
| Complexity | Touched ≤ 10 (`serverNow` 4, `previewDepartureException` 5, `DepartureSection` 6) | `complexity.md` R2, `complexity-r2.json` |

The browser captures in `browser/` were regenerated by the full run. Afterwards the #66/#67 captures were restored with `git checkout -- .scratch/adjustable-road-trip-final/evidence/66/browser .scratch/adjustable-road-trip-final/evidence/67/browser`.
