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
