# #70 local verification

## Scope and environment

All work is confined to the historical #66 checkout, branch `feat/70-restore-previous-plan`, HEAD `f50d89184009df6fb9e9db64eb458c03766e9831`. The builder has not committed, pushed, merged, changed PRs/issues, touched another checkout or the shared stash, read `.env.prod`, accessed a remote database, or edited household trip data. The coordinator's pre-existing LEDGER.md change is left alone.

Node v24.21.0; pinned pnpm 9.15.5, including nested scripts through the existing local shim. No install or new package was needed. Public action tests use temporary SQLite files. Browser tests use only `.e2e/properties.db`, recreated and seeded by the E2E command. The new journey uses isolated 3 November noon / 6 November 15:00 settings and restores its fixture afterward. The server uses the existing deterministic `serverNow()` clock and clamps planning forward to later recorded progress.

The local guard was sourced in the same PowerShell command before every test/build/verify/E2E invocation. The E2E port was 3166, checked free before serving. Server start/stop is owned by the existing E2E setup; no other process is stopped.

## Observed red baselines

| Log | Observed failure |
| --- | --- |
| `red-persistence.txt` | Partner readback after reopening lacks the previous complete plan. |
| `red-restore.txt` | Complete-save rejects the not-yet-implemented restore request. |
| `red-current-time.txt` | Without a check-in, preview uses the old departure rather than the current time; `isFromPosition` was false. |
| `red-clearance.txt` | Restore incorrectly succeeds for a released booking whose garage is below the newly measured vehicle height. |

`green-persistence.txt`, `green-restore.txt` and `green-focused.txt` contain focused green results. `clock-check.txt` is a passing extra regression check, not a claimed red baseline. It checks that a server clock behind a newer check-in cannot make recorded driving disappear behind an older plan's future departure. The final full suite includes this case.

## Gate commands and receipts

Commands run from this checkout, each with the local guard in the same PowerShell command:

- `corepack pnpm@9.15.5 exec tsc --noEmit` → `typecheck.txt`.
- `pnpm verify` → `verify.txt` (lint, all unit tests and production compilation).
- `$env:E2E_PORT='3166'; pnpm test:e2e` → `e2e.txt` (full isolated Chromium suite).
- Focused browser run: `pnpm test:e2e e2e/previous_plan.spec.ts e2e/complete_trip_save.spec.ts` → `e2e-focused.txt`: 9/9 passed in 2.9 minutes, no retries, before the last clearance/time-copy refinements. The final full run checks the frozen final source.

Final gate status is recorded below after completion. `SOURCE-MANIFEST.json` pins the 22 changed source/test/current-doc files before the final full E2E run. `complexity-results.json`, `complexity.txt` and `complexity.md` compare every changed/new TS function with HEAD; new/touched functions are <= 10, and the five existing higher functions are unchanged.

The existing unrelated image-optimization and map-hook warnings remain; no unrelated production code was changed.

## Browser proof

Required browser proof uses Playwright Chromium, as explicitly requested by the builder brief. The T3 collaborative browser was also tried in the required order: `preview_status` reported unavailable; `preview_open` succeeded, and navigation reached the isolated login. Two consecutive `preview_snapshot` calls failed with the raw error:

> Preview snapshot failed: Preview automation snapshot timed out after 15000ms.

Playwright is the documented fallback after two failures at the same step. No Chrome DevTools, phone, Safari or Firefox result is claimed.

`e2e/previous_plan.spec.ts` covers 1440x900 and 390x844, in English and Polish, with two authenticated partner contexts. For every combination it proves:

1. A successful ordinary edit captures the previous plan, whose hotel details and link are visible after reload and on the other partner's screen.
2. A newer Wrocław check-in produces a preview from 374 km, not Warsaw, while preserving recorded progress.
3. Restore is disabled until the changed target arrival is accepted. Known offline saving is refused without a queued edit.
4. Restore saves through the complete-save path and keeps the hotel details after reload.
5. A partner holding the old version gets the translated outdated-screen explanation and reload button.
6. A later date makes the previous plan infeasible, with an explanation and disabled restore button.

Screenshots live only in `browser/`. `browser/observations.json` contains all four combinations, measured preview/acceptance/save/reload controls (>= 44 px), and console/page error arrays. The new journey does not overwrite earlier ticket screenshots. The existing complete-save journey additionally proves apply → Undo opens shared preview → restore → reload → partner visibility.

## Final results

Builder full E2E (`e2e.txt`): 98 passed in 12.1m. The builder agent stopped on a usage limit while this run was still going; the coordinator let it finish, confirmed port 3166 was free afterwards, and restored the #66–#69 screenshots it overwrote. Coordinator rerun of all gates: `coord-gates.txt`, `coord-typecheck.txt`, `coord-verify.txt`, `coord-e2e.txt`.

## R2 (repair round 2, review-round-1.md findings)

Base HEAD `8716e111d089cd2fe37340b2788974d8c010640b`; changes uncommitted. Each command was run with the local guard in the same PowerShell command.

- Red baseline `red-r2-profile-save.txt`: on real isolated SQLite, a trip edit (main break 60 → 65) followed by `updateRelocationProfileAction` with the unchanged arrival date and a pet count change left `previousPlan.settings.mainBreakMinutes` at 65 (the current plan) instead of 60. The companion test, where a profile save moves the arrival to 7 November, already passed and still passes: that save captures the plan.
- Green `green-r2-profile-save.txt`: `complete_trip_save`, `trip_persistence`, `cargo_placement` action suites, 48/48.
- `corepack pnpm@9.15.5 exec tsc --noEmit` → `r2-typecheck.txt`: exit 0.
- `pnpm verify` → `r2-verify.txt`: lint (same two existing unrelated warnings), 107 files / 1302 unit tests passed, production build OK, exit 0.
- `$env:E2E_PORT='3166'; pnpm test:e2e` → `r2-e2e.txt`: 98 passed (12.1m), exit 0. Port 3166 was free before the run and free after it. The #66–#69 `browser/` evidence it overwrote was restored with the brief's `git checkout --` command. The #70 `browser/` captures were regenerated by this run.
- Added browser checks: Undo from the re-plan notification focuses the previous-plan heading (`e2e/complete_trip_save.spec.ts`), and the preview's hotel line reads `1: Dresden · <tentative> · hotel · address · link` with no stored id and no empty separators (`e2e/previous_plan.spec.ts`), in EN/PL at 1440x900 and 390x844.
- Complexity: `complexity.md` → "Repair round 2". No new or touched function is above 10.
