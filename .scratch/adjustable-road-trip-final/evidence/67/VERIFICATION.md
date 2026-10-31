# #67 local verification

## Observed red baselines

- `red-planner.txt`: the old planner returned feasible=true for a two-hour route despite a one-hour allowance on that date (1 failed, 180 passed).
- `red-preview.txt`: the public allowance-preview module did not exist yet (import failure).
- `red-midday.txt`: a midday re-plan ignored the supplied already-driven hour and replenished the dated allowance (1 failed, 185 passed).
- `red-stay-dates.txt`: a proposal could reinterpret a held night on another departure date (1 failed, 2 passed).
- `e2e-focused-first.txt`: the first browser run found that the wrapped scope label included option text in its accessible name; fixed with an explicit accessible name. This was not an assertion downgrade.

## Final gates

All installation/seed/dev/build/verify/E2E commands sourced the checked-in local guard in the same PowerShell invocation. No installation was needed. Node 24.21.0, pnpm 9.15.5 through the existing pinned shim. No remote DB/process configuration was used; temporary SQLite and `.e2e/properties.db` only.

| Gate | Result | Receipt |
| --- | --- | --- |
| Typecheck | PASS, exit 0 | `typecheck.txt` |
| Lint + all unit tests + production build | PASS, exit 0; 1236 tests / 104 files | `verify.txt` |
| Full isolated Playwright suite | PASS, exit 0; 86/86 in 7.6 minutes without retries | `e2e.txt` |
| Complexity | New/touched functions ≤10; existing higher counts unchanged | `complexity.md`, `complexity.json`, `complexity-tests.json` |

Earlier focused receipts are retained in this folder. `observed-projections.txt` records actual saved/document endpoints before pinning the Wrocław projection regression. `SOURCE-MANIFEST.json` identifies the application/test tree for the final gates.

## Browser proof

`e2e-focused.txt` passed all four viewport/language combinations. The full final run repeats these cases. The new journey covers preview, infeasible inspect with disabled save, explicit arrival acceptance, offline refusal, save, reopen, partner visibility, midnight expiry, a remaining-days save, unchanged 373.7 km recorded check-in, and rejection of an outdated partner screen. Controls are measured at least 44×44 CSS px; each case checks zero browser console/page errors. The combined final `browser/observations.json` and per-case JSON files carry the measurements and paths.

T3 preview status initially reported unavailable; preview_open with a local HTTP URL succeeded once the isolated app was running. Two snapshots failed on the same tab with the raw error `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` The documented Playwright Chromium fallback was used. This is Chromium evidence, not DevTools, Safari, Firefox or real-phone acceptance.

## Scope

No commits, pushes, merges, PR/issue edits, other-checkout/stash operations, production environment reads, remote DB access, household setting edits or new dependencies. The live #67 body/comments were read through GitHub and matched the local brief. Existing unrelated lint warnings were left unchanged. No acceptance item is intentionally omitted; independent review/delivery remain with the coordinator.

Final cleanup: the E2E-owned server stopped itself; no listener remains on port 3166. All 19 application/test hashes still match the manifest. The full run regenerated historical #66 browser captures; copies are under `existing-journeys/66`, and all original #66 bytes were restored from unchanged HEAD. Combined browser proof records 20 measured controls, all ≥44×44 px, and zero console/page errors in the four allowance journeys. The live native blocker #66 was confirmed closed.

Technical reference:

- `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` before every build/verify/E2E invocation.
- `corepack pnpm@9.15.5 exec tsc --noEmit`
- `pnpm verify` with `E2E_DATABASE_PATH=.e2e/properties.db` for the final build.
- `pnpm test:e2e` with `E2E_PORT=3166`.
- Read-only checks: `git diff --check`, source hashes, port ownership, unchanged HEAD.

## R2 (repair round after review-round-1.md)

Observed reds against the R1 candidate, then green:

- `red-r2-already-driven.txt` (2 failed): with the reviewer's probe (dep 3 Nov 12:00, departure+arrival pinned, check-in km 1100 at 3 Nov 23:30, now 4 Nov 08:00) a remaining-days rule of 600 min gave a different plan from no rule; and a 4 Nov 08:45 check-in at km 1150 measured today's driving from the saved day start (received `fr-mulhouse`). The second assertion was then pinned to the captured correct endpoint `fr-bourg-en-bresse` (about 30 min credited for 50 km since the evening check-in; no credit would give `fr-orange`). The R1 value `fr-mulhouse` fails it too.
- `red-r2-pre-departure.txt` (2 failed): a feasible allowance with the latest check-in at km 0 on 1 Nov, or km 5 at 3 Nov 11:00 for a 12:00 departure, had `canSave` false.
- `red-r2-rules-absent.txt` (1 failed): a direct `saveTripSettingsAction` without `dayDrivingAllowances` stored `null` over saved rules.
- `green-r2.txt`: those three files pass (54 tests).

Fixes: `trip_workspace.ts#remainingPosition` gives driven-today credit only for a latest check-in from today, measured from the last route check-in before today (`ActivePlanInput.checkins`) else the saved day start; `trip_allowance.ts#isPositionIgnored` only refuses once the trip has started (server recheck uses the same function and now passes stored route check-ins); `saveCompleteTripAction` keeps stored rules when the field is absent; EN/PL copy drops "UTC offset" and shows `pinsNote` when an anchor edit switches pins (asserted in `e2e/driving_allowance.spec.ts`).

| Gate | Result | Receipt |
| --- | --- | --- |
| Typecheck | PASS, exit 0 | `r2-typecheck.txt` |
| `pnpm verify` (with `E2E_DATABASE_PATH=.e2e/properties.db`) | PASS, exit 0; 1241 tests / 104 files | `r2-verify.txt` |
| Full isolated Playwright suite, `E2E_PORT=3166` | PASS, exit 0; 86/86 in 7.6 minutes | `r2-e2e.txt` |
| Complexity | Touched functions ≤10 | `complexity.md` (R2), `complexity.json` |

All commands sourced `assert-local.ps1` in the same PowerShell invocation. One earlier E2E start was stopped by me before completion to fix a complexity overrun; it left no listener on 3166. The E2E run regenerated `evidence/67/browser/` (four per-case observation files record zero console/page errors) and overwrote the #66 captures, which were restored with `git checkout -- .scratch/adjustable-road-trip-final/evidence/66/browser`. An earlier verify run without `E2E_DATABASE_PATH` left the worktree's 0-byte `data/properties.db` untouched; the receipt above is the rerun with the documented variable. No commits, pushes, PR/issue edits, stash use, remote DB access or household data changes.
