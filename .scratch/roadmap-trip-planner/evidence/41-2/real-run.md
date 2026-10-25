# #41.2 real-run evidence (round 2 supersedes round 1)

Worktree `D:/workspace/vlcHousing/worktrees/41-2-trip-planner-engine`, branch `feat/41-2-trip-planner-engine`, base `b02ab0c`, round-2 starting head `bc6c90e`. `TURSO_DATABASE_URL` was asserted unset in the shell and absent from `.env.local` (0 `TURSO*` keys; only APP_PIN_PATRYK, APP_PIN_MARLENA, SESSION_SECRET, CALENDAR_TOKEN, git-ignored) before the dev server and verify. Local `data/properties.db` only; no `.env.prod`, no remote database, no secret printed.

## Process note
The time helpers (`trip_planner_time.ts`) were written before their tests in round 1; that was a TDD lapse and is not retroactively claimed as test-first (`trip_planner_time.test.ts` was added afterwards). Round 2 followed failure-first: regressions for all six review findings were written and run red before any engine change ([round2-red.txt](round2-red.txt): 29 failed / 97 passed of 126), then fixed ([round2-green-focused.txt](round2-green-focused.txt): 133 passed in the two #41.2 test files).

## Round 2: findings and what changed
1. **Earlier final day.** For arrival + days, the final day starts at `pin - elapsed` when that is earlier than the regular start, not before the previous day ends, and only in plans that otherwise meet the caps. Golden 2 (arrival 2026-11-06 15:00 + 3 days) is now feasible: days start 2026-11-04 07:00 and 2026-11-05 07:00, the final day (Lyon → Valencia) starts **2026-11-06 04:10** and ends 15:00, slack 0, `BLOCK_STRETCHED` present, no `ARRIVAL_LATE`/`DAILY_CAP_EXCEEDED`. Departure + arrival keeps the 07:00 floor.
2. **Overnight continuation.** Bounded depth-first search, nearest candidate first (ties earlier), failed (day, km, start) states memoised; no committing without a feasible continuation. Regressions: 800/1000/2000 km candidates, 2500 km, 3 days, pace 100 → nights 1000, 2000; a fixed-waypoint variant (lock at 2000 km) → nights 900, 1700.
3. **Repeat nights.** A lock at the current km is a zero-driving day; only a lock behind the vehicle is `LOCKED_STAY_UNREACHABLE`.
4. **Route validation.** Ordered chain, unique ids, finite coordinates, finite positive `roadKm` and `speedLimitKmh`, else `INVALID_INPUT`. NaN toll prices stay allowed (tolls are not read).
5. **Calendar validation.** Components are parsed from the text and must survive UTC round-trip (Feb 30 / Apr 31 / hour 24 reject), offsets checked; `Date.parse` no longer normalises user input. Leap day 2028-02-29 accepted.
6. **Seasonal rules.** Applicability is judged from the local dates (rule's country zone) between which each affected segment is actually driven; entering and leaving the window both flag, arriving exactly at midnight does not count as driving on the new date.

Historical tests were not flattened: the two noon-arrival tests that encoded the 07:00 floor now pin departure explicitly (all three agreeing pins), and a new test shows the arrival + days variant meets the same noon arrival by leaving Béziers at 04:38.

## 1. Real-module probe (actual catalog, success and rejection)
`npx tsx .scratch/roadmap-trip-planner/evidence/41-2/tools/probe.ts` → [probe-output.txt](probe-output.txt). Golden 2 on R1 S8/A4: feasible, **days 2026-11-04 07:00 → 17:56 (Nuremberg), 2026-11-05 07:00 → 16:04 (Lyon), 2026-11-06 04:10 → 15:00**, derived departure 2026-11-04T07:00+01:00. Golden 1 (4 days, departs 11-03 07:00, arrives 14:22, slack 38), golden 3 (2 days, infeasible `DAILY_CAP_EXCEEDED`, late) unchanged. New rows: two nights at Dresden (second day 07:00 → 07:00, 647.2 → 647.2 km, locked), R2 A75 driven 23:00 on Oct 31 into Nov 1 → `SEASONAL_RULE_UNMET` (same drive on the Oct 31 morning → none), rejection of 30 February, NaN speed limit and negative distance (`INVALID_ANCHORS` / `INVALID_INPUT`), leap day 2028-02-29 accepted, catalog NaN tolls still planning.

## 2. Remaining catalog accommodations (disclosed, not conflicts)
- The catalog has no `typicalGarageHeightM`; golden 6 uses a fixture route with heights set.
- It has no Narbonne node; golden 5 uses `fr-beziers`, the nearest overnight candidate.
- Golden 2 is no longer a spec/data conflict: it passes with the ticket's own earlier-final-day clause on the unchanged catalog and shared types.

## 3. Live app: unchanged foundation only (no planner UI exists; none claimed)
Engine is pure and not wired to any screen. Regression smoke that the app still runs on the unchanged foundation: `next dev -p 3042` ([round2-dev-server.txt](round2-dev-server.txt)), local DB. T3 preview: `preview_open` ok; `preview_snapshot` failed twice with the identical raw error `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.`, so the existing Playwright script ([tools/smoke.mjs](tools/smoke.mjs), signed-cookie pattern) was used ([round2-smoke-output.txt](round2-smoke-output.txt), screenshots round2-smoke-desktop.png / round2-smoke-mobile.png). Console errors and page errors are both collected:
- 1440x900: HTTP 200 `/`, 0 console/page errors.
- 390x844: HTTP 200 `/`, 0 console/page errors.
Dev server stopped afterwards.

## 4. Full E2E decision
No UI, schema, server-action, translation or E2E-harness file changed (only `src/lib/calculators/trip_planner*.ts`, its tests, the ticket checkboxes and evidence), no concrete broader risk, so `pnpm test:e2e` was not re-run; pure-logic proof is the batch requirement for this ticket.

## 5. Gates (all at this round-2 head)
- Install: the committed [install-frozen.txt](install-frozen.txt) (round 1) shows the optional `better-sqlite3` lifecycle script failing (no prebuilt binary, no Visual Studio) while the top-level command ends `EXIT=0`. Nothing about when that failure first appeared is claimed. `node_modules` was already installed; no reinstall in round 2.
- pnpm: bare `pnpm` resolved to the temporary PATH shim, `shim pnpm -v` = 9.15.5 ([round2-pnpm-resolution.txt](round2-pnpm-resolution.txt)). An earlier attempt from Git Bash did not pick up the shim (the log opens with a pnpm ≥10 warning); it was discarded and `corepack pnpm verify` was re-run from PowerShell with the shim on PATH.
- `pnpm verify` ([round2-verify-actual.txt](round2-verify-actual.txt)): **EXIT=0**; lint with the same 2 pre-existing warnings (`no-img-element`, `exhaustive-deps`); **62 files / 829 tests** passed; build compiled.
- `tsc --noEmit`: clean ([round2-typecheck.txt](round2-typecheck.txt)). Scoped lint: clean ([round2-scoped-lint.txt](round2-scoped-lint.txt)).
- Complexity ([round2-complexity-le10.txt](round2-complexity-le10.txt)): ESLint `complexity` passes at 10 and at 7; failures begin at 6, so the highest is **7**.
- Earlier round-1 mutation checks are not re-run.

## Round 3 (review 2 findings; round-2 sections above are history and are not rewritten)
Head at start `c2c9db1`. Regressions for all seven findings were written first and run red ([round3-red.txt](round3-red.txt): 12 failed / 135 passed, the 1e12-day cases excluded because the old engine never returns; [round3-red-long-input.txt](round3-red-long-input.txt): that case was killed by a 25 s timeout, exit 124). Then fixed ([round3-green-focused.txt](round3-green-focused.txt): **154 tests** in the two #41.2 files).

Changed scheduling semantics:
1. **Hotels and rest nights.** A night can be spent at an overnight candidate or a locked node; staying where the vehicle is (a rest day) and arriving at a locked hotel before its night are normal choices, ranked like any other. A lock is attached only to its own night (no fabricated locked nights); the old overflow fallback that marked an earlier night as locked is gone.
2. **Fixed horizon.** A pinned day count yields exactly that many days (zero-driving rest days are valid, no forced driving). Only the cap-ignoring best effort with no hotel to rest at can end early, and then `derived.days` is the real count.
3. **One-day early start.** The earlier-final-day rule also covers day 1 = final day of arrival + days (never before local midnight; explicit departure and position times untouched); `derived.departureAt` follows.
4. **Forbidden darkness** is checked inside the search; dark-free sequences are tried first, best effort only after all fail.
5. **Long input.** Iterative search with an explicit stack; locks are entries, not calendar slots; pinned days beyond the representable calendar (years 0100-9999) reject with `INVALID_ANCHORS` before any iteration; cached `Intl` formatters. No trip-length cap otherwise.
6. **Derived arithmetic.** Cumulative km and total driving time must be finite and fit the calendar span, else `INVALID_INPUT`; NaN tolls still allowed.
7. **Segment boundary stops.** A mid-block stop at a segment boundary delays entering the next segment and not leaving the previous one.

Evidence: real-module probe [round3-probe-output.txt](round3-probe-output.txt) (golden 2 still 04:10 → 15:00 slack 0; golden 1 unchanged; free-night gap, fixed horizon, 06:30 one-day start, forbid-dark 800 km choice, numeric/date rejections, stop boundary). Long-input check [round3-longinput.txt](round3-longinput.txt): all 1e12 / MAX_SAFE_INTEGER / 4,000,000-day cases reject as `TripPlanError INVALID_ANCHORS` in ≤1 ms; 4,000 consecutive locked nights plan in ~0.3-0.5 s; far-future arrival 9999-12-31 finds 4 days in ~2 ms.

Gates: bare `pnpm` = temp shim, 9.15.5 ([round3-pnpm-resolution.txt](round3-pnpm-resolution.txt)); `pnpm verify` from PowerShell: **EXIT=0**, 62 files / **850 tests**, build compiled, same 2 pre-existing lint warnings ([round3-verify-actual.txt](round3-verify-actual.txt)). `tsc --noEmit` clean ([round3-typecheck.txt](round3-typecheck.txt)); scoped lint clean ([round3-scoped-lint.txt](round3-scoped-lint.txt)); ESLint complexity passes at 10, 8 and 7, first failures at 6, highest **7** ([round3-complexity.txt](round3-complexity.txt)).

Live app (unchanged foundation only; no planner UI exists or is claimed): `next dev -p 3042`, local DB, `TURSO_DATABASE_URL` unset and 0 TURSO keys in `.env.local` ([round3-dev-server.txt](round3-dev-server.txt)). T3 `preview_open` worked; `preview_snapshot` failed twice with the identical raw error `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.`, so the existing Playwright script ran ([round3-smoke-output.txt](round3-smoke-output.txt), round3-smoke-desktop.png / round3-smoke-mobile.png): 1440x900 and 390x844 HTTP 200, 0 console errors, 0 page errors. Dev server stopped. Full E2E not re-run: no UI/schema/E2E-harness file changed.
