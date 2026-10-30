# #66 local verification

R1 implementation is committed in 7205b23; the coordinator added review records through dbb50ae472501303fa8305123addb81154661362. Only the R2 repair described below is uncommitted. No commit, push, merge, PR/issue operation, other-worktree operation, real-household edit, .env.prod read or remote-database access was performed by this builder. The earlier sections below retain historical R1 receipts; their old HEAD and manifest are not the current R2 state.

## Environment and isolation

- Bound checkout: `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves`, branch `feat/66-atomic-trip-saves`, unchanged HEAD `8e43331b2f552db1edb3bb0ee536fd2b433d7621` (application base `85797f776f83c6107a07bde1456751e2a959a97a`).
- Node `v24.21.0`; pnpm `9.15.5` through corepack and the batch's nested-command shim. No packages added or install needed.
- The local guard was sourced in the same PowerShell command before each test/bootstrap/build/verify/E2E invocation. It checks TURSO process/config names without exposing values and pins nested pnpm. No `.env.prod` access.
- Unit/action tests use newly created temporary local SQLite files. Build/verify explicitly point `E2E_DATABASE_PATH` to `.e2e/properties.db`; E2E recreates/seeds only that isolated file. Port 3166 was bind-checked before each owned server run. Servers are started/stopped by the existing Playwright setup.

## Observed red

- `red-complete-save.txt`: initial pre-implementation run of the new action tests failed twice: complete-save API did not exist and existing strict settings API did not accept a version. Command: `corepack pnpm@9.15.5 exec vitest run src/db/complete_trip_save.test.ts`.
- `red-arrival-mirror.txt`: the refreshed profile dates test failed with old moveDate `2026-11-06` instead of the refreshed arrival date `2026-11-07`. This was fixed so an old date cannot acquire a newer plan token.
- `red-committed-baseline.txt`: supplementary replay against immutable committed application code, performed after implementation to strengthen the original red evidence using the old public API. Three tests failed for the actual regressions: a second-stay trigger failure left break settings at 65 instead of 60 and the first stay inserted; the second partner's same-route overwrite returned success; an unversioned direct hotel write returned success. Not a mock or a compilation failure.
- Replay source is retained as `BASELINE-REGRESSIONS.test.txt`. Reproduction: archive HEAD's `src` and `vitest.config.ts` into a temporary directory inside this evidence folder, copy the test to its `src/db/regression66.test.ts`, then run `corepack pnpm@9.15.5 exec vitest run --root <snapshot> src/db/regression66.test.ts`. That config resolves all app aliases to the snapshot, while the DB path is an isolated temp file. The generated snapshot is retained under the ignored `node_modules/baseline` directory in this evidence folder. Automatic review rejected a recursive cleanup command, so it was safely retained/moved within the evidence directory rather than deleted.

## Green and final gates

- `green-complete-save.txt`: initial two action regressions pass.
- `complete-save-coverage.txt`: five initial real-SQLite tests pass: mid-save rollback (including original hotel details and plan version), simultaneous same-version writes, signed partner/direct stale write rejection across the complete writer inventory, missing token rejection, fresh/existing SQLite startup migration.
- `focused-initial.txt`: 49 tests in eight action/component suites pass, preserving route/entry/connection/progress/booking behavior.
- `focused-feedback.txt`: ten tests in three suites pass, including one action call/no reversal on rejection, no send/success offline and a stale-undo reload toast.
- `typecheck.txt`: `corepack pnpm@9.15.5 exec tsc --noEmit` exit 0 (successful compiler emits no text).
- `verify.txt`: `corepack pnpm@9.15.5 verify` exit 0: lint, 1219 tests in 101 files, production build. Existing image/dependency warnings in PropertyIngestionModal and ValenciaNeighborhoodMap remain unchanged. `verify-initial.txt` retains the first unit failure caused by the new router dependency in the HeaderHUD render test; that test now supplies the router mock.
- `e2e.txt`: final full `corepack pnpm@9.15.5 test:e2e`, E2E_PORT=3166: exit 0, all 81 tests passed in 6.5 minutes, no retries.
- `complexity.md` and `complexity.json`: installed ESLint measurements. New/touched functions/callbacks <=10; existing large view functions are unchanged. `git diff --check` passes.

## Browser proof

- T3 preview opened and navigated to the isolated app; two snapshot calls timed out. Exact error and fallback are in `browser-tools.md`. Playwright Chromium is the documented fallback.
- `e2e/complete_trip_save.spec.ts` uses actual signed Patryk/Marlena sessions, not mocked save actions, with 1440×900 and 390×844 viewports in EN and PL. It verifies same-route stale rejection, reload to the saved value, offline refusal without a queued/successful edit, forced SQLite save failure with honest UI feedback, apply/undo, reload and partner-visible held stops.
- Screenshots in `browser/`: outdated, reloaded, failed and applied for each viewport/language. Per-case JSON contains reload/apply control dimensions and browser console/page errors; combined `observations.json` records the completed final run. The latest completed focused pass measured save, hotel-rate input, apply, undo and reload controls at >=44px in both dimensions, with zero touched console/page errors. The final full run refreshed these same observations: all 20 measured controls satisfy 44px in both directions, and all four cases have zero console/page errors. No Safari/Firefox/DevTools/physical-phone acceptance claimed.
- Initial E2E command used `test:e2e -- <file>`; the package script ran all 81 tests rather than filtering. `e2e-focused.txt` retains the resulting partial run: 24 passed, then the dev server disappeared during the last new case and later cases got connection-refused errors (cause not proven; source/HMR edits were concurrent). A clean truly focused run using `exec playwright test e2e/complete_trip_save.spec.ts` passed 4/4 in `e2e-focused-rerun.txt`. Final full run holds source unchanged.
- Expected server-side aborted-request messages can occur when the test switches the browser offline while a read is pending. These are not claimed as successful edits; each browser's measured console/page error list is checked separately.

## Decisions and remaining delivery work

See `WRITER-INVENTORY.md` and `HANDOFF.md`. Check-ins/undo keep their existing offline contract and do not participate in plan versioning. Whole-profile forms carrying a date require the version even when unchanged. No booking is automatically cancelled/replaced.

Coordinator still owns independent review, committing, PR/CI and delivery. Builder leaves all changes uncommitted and does not start #67. No remote deployment or household/phone verification is claimed.

## Final-gate repairs

`e2e-attempt2.txt` retains 79 passes / 2 failures. The offline Polish-entry guard expected its specific queued-progress message but the new generic offline guard ran first; the specific route guard now runs before the connectivity assertion. No guard was removed and the expectation was preserved.

The other failure was `SQLITE_BUSY` during bootstrap on a page reload. Inspection of installed `drizzle-orm/libsql/session.js` shows `transaction(..., _config)` ignores the configuration and calls `client.transaction()` (default write); the new read snapshots therefore competed with startup for a write reservation. Reads now use `db.batch` over SELECT statements: the installed `@libsql/client/lib-esm/sqlite3.js` defaults batches to deferred mode and executes them as one snapshot without holding a write reservation between awaited app callbacks. Plan/stay writes still use the required write transaction/CAS. A new real-SQLite public-action regression holds a write reservation and proves getTripStateAction can still read; `focused-read-and-offline.txt` passes 19 tests across the action and settings suites.

The required suite also revealed a pre-existing town-check-in test that overwrote historical #65 screenshots/JSON. `red-history-artifacts.txt` records the generated diff. Those exact files were clean at builder start and restored to HEAD. Only the test's capture destination changed, to testInfo.outputPath("browser"); assertions remain unchanged. No earlier-batch record is part of the final diff.

Mobile failure screenshot framing was adjusted to center the error below the existing sticky header. The same journey now measures save, hotel input, apply, undo and reload controls (at least three concrete callers justify the local size helper). Source was held unchanged while the repaired browser checks ran.

Final writer-feedback audit: red-automatic-adoption.txt observes the existing silent stale upgrade response on a rendered CommandCenterApp (no reload button). The new component regression passes in EN and PL (green-automatic-adoption.txt); the automatic upgrade uses the same outdated-screen reload toast rather than silently leaving the older route visible. This is a #64 writer already required by the #66 inventory, not a new feature.

SOURCE-MANIFEST.json records the hashes of every changed application/test file during the final run; the completion receipt checks that they remained unchanged. Documentation/evidence edits do not alter that source manifest.

Completion: final gates passed on the uncommitted tree; all 36 changed application/test hashes remained unchanged. The E2E setup stopped its server, and port 3166 has no listener. Earlier-batch records have no diff. No implementation acceptance item remains unmet locally. Independent review/commit/PR/CI/merge remain with the coordinator; no production or phone acceptance is claimed.

## Repair round 2 (current)

Starting checkout/branch match the brief. HEAD remains dbb50ae472501303fa8305123addb81154661362. R1 application changes are committed in 7205b23; R2 changes are deliberately uncommitted. Node v24.21.0, pinned pnpm 9.15.5. The same local guard was sourced in each PowerShell invocation; builds use E2E_DATABASE_PATH=.e2e/properties.db and browser runs use port 3166. No real-household/remote DB or prohibited checkout/stash operation.

### Observed red before repair

- red-r2-held-release.txt: the actual existing complete-save browser journey releases a held stop, then attempts a settings save on the same screen. The save has no successful status (the stale captured version rejects it). The regression is through the real UI/server/local SQLite, not a mock. Command: corepack pnpm@9.15.5 exec playwright test e2e/complete_trip_save.spec.ts --grep '1440 in en'.
- red-r2-route-message.txt: a real SQLite action test first saves a new entry leg, then resubmits the old version/entry leg. Observed generic outdated-plan error instead of the pinned ROUTE_CHANGED_ERROR text. Command: corepack pnpm@9.15.5 exec vitest run src/db/complete_trip_save.test.ts -t 'route explanation'.
- red-r2-offline-setup.txt: rendered setup in EN/PL cannot find the offline explanation; the existing catch only emits a generic toast. Command: corepack pnpm@9.15.5 exec vitest run src/components/wizard/SetupWizardModal.test.tsx.

### Repairs and green evidence

1. RoadTripWorkspace includes planVersion in both the settings panel and hotel-vault keys. A refreshed version resets the entire draft and token together, including a draft with edits in progress. It never attaches a newer token to old unsaved fields. General settings/onboarding already reset their drafts alongside version changes. Existing two-partner checks still prove rejection without refresh.
2. The complete-save action reads and checks the stored route/entry/connection in its existing write transaction before claiming the version; the conditional version increment still occurs before every mutation. The specific route explanation is restored in the entry-leg and transit-execution E2Es. The town-check-in E2E had no rewritten stale-route assertion and is unchanged. Same-route stale and concurrent saves still reject, and the action test compares the complete saved snapshot before/after a stale route rejection.
3. HANDOFF.md and this record distinguish historical committed R1 work from uncommitted R2 work. RESUME.md labels its old uncommitted notes as historical. No domain/schema/writer API changed, so AGENTS.md and CONTEXT.md do not need changes.
4. Setup catches use tripWriteError and inline TripWriteFeedback. EN/PL component checks verify the offline explanation, no request and no successful close. The browser journey captures the visible explanation in both languages and viewports.

- green-r2-focused.txt: 9 tests pass across the real SQLite complete-save suite and the new setup component suite.
- green-r2-journey.txt: 4 pass / 3 fail in the first focused run. All three failures were the newly added booking screenshot scroll seeing a detached card during the expected remount. The capture now scrolls the locator's current element with evaluate. No production behavior was changed for that test failure.
- green-r2-journey-rerun.txt: repaired mobile Polish journey plus the EN/PL desktop/mobile offline-setup capture pass (2 tests). The final full suite below covers the whole matrix again.
- The extended complete-save journey checks release held stop -> reset edited draft -> save settings -> book hotel, alongside all existing apply/undo/failure/stale-partner checks.
- Browser proof is Playwright Chromium as required by the brief. Existing complete-save screenshots/observations are refreshed, with additional r2-booked-* and r2-setup-offline-* screenshots. The Polish mobile setup screenshot was visually inspected: the offline explanation is readable inside the dialog. No DevTools, Safari/Firefox or physical-phone acceptance is claimed.

### Required full gates

All commands ran in sequence in one PowerShell invocation after sourcing assert-local.ps1. Application/test source stayed unchanged for these gates; R2-SOURCE-MANIFEST.json records the nine source/test files (R1 SOURCE-MANIFEST.json remains historical).

- r2-typecheck.txt: corepack pnpm@9.15.5 exec tsc --noEmit, exit 0 (successful compiler emits no output).
- r2-verify.txt: corepack pnpm@9.15.5 verify, exit 0; lint, 1222 tests in 102 files, production build. Existing unrelated image/hook warnings remain unchanged.
- r2-e2e.txt: corepack pnpm@9.15.5 test:e2e, E2E_PORT=3166, exit 0: all 82 tests passed in 6.7 minutes, no retries. This includes the repaired route assertion and every downstream/mobile test that failed in attempt 1.
- complexity.md, r2-complexity-before.json and r2-complexity.json: complete-save transaction 8 -> 9, workspace 8 -> 8, setup save handler 8 -> 8, all new test logic <=3. Existing setup JSX view stays 63; no increase. No dependency or unrelated refactor.

The coordinator owns independent review and delivery. No #67 work, commits, pushes, merges or PR/issue operations are part of this repair.

First full E2E attempt is retained in r2-e2e-attempt1.txt: 74 passed, 5 failed, 3 did not run. The transit-execution stale-route journey still expected the generic version message and therefore stopped before restoring R1. Subsequent distance/offline journeys saw the leftover R2 corridor (2,893 km rather than 2,767 km); the final mobile route-switch journey also timed out in that state. The original specific-route assertion from master was restored in transit_execution.spec.ts. No distance constant or product behavior was changed. All three required gates were restarted after that one-line test correction; final results go in the required r2-* logs above.

R2 completion: typecheck exit 0; verify exit 0; all 82 E2E tests pass in 6.7m without retries. All nine application/test hashes remain unchanged against R2-SOURCE-MANIFEST.json. The owned Playwright server has stopped (no listener on 3166). Final git diff --check passes. HEAD remains dbb50ae; R2 is uncommitted and ready for coordinator review. No local acceptance item remains unmet.

## Coordinator note (after merge)

"R2 is uncommitted / HEAD remains dbb50ae" above is the builder's pre-commit state. R2 was committed as f74ffa6, reviewed CLEAR, merged via PR #77 (3430f8fc20601ec269a422849b9868e26c1d69d2). Coordinator gates on f74ffa6's tree: coord-r2-typecheck/verify/e2e (tsc 0, verify 0 with 1222 tests, E2E 82/82).
