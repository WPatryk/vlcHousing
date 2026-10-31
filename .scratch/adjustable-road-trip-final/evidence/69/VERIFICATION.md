# #69 verification

## Scope and environment

Builder: GPT, working only in the assigned checkout on `feat/69-tonight-stop-hotel-search`. HEAD remains `68bd2461934d209f1f462d2760f4cce80648ac4e`. Full changed-file list: `CHANGED-FILES.md`; final application/test/doc hashes: `SOURCE-MANIFEST.json`. Coordinator changes to LEDGER.md and RESUME.md were left alone.

Node v24.21.0, pnpm 9.15.5 (`environment.txt`). Every seed/dev/build/verify/E2E command ran `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` first in the same PowerShell command. No install or new package was needed. Database tests use fresh OS-temp SQLite; browser tests use `.e2e/properties.db`, recreated by the documented E2E command. The last verify/build also explicitly used `.e2e/verify-69.db`. No production/remote database or household trip data was used or edited. No other worktree, stash, `.env.prod`, commit, push, merge or PR/issue write was touched.

## Observed red baselines

- `red-planner.txt`: the first public candidate/search test failed because the feature did not exist (`Cannot find module './tonight_stop'`).
- `red-hotel.txt`: the real isolated SQLite action rejected the new booking URL; expected successful tentative save, received failure. Adding the nullable column and validation made it pass.
- `red-preview.txt` and `red-position-rules.txt`: temporary placeholders captured the actual planner outputs before pinning expectations. Normal noon-departure choices were Dresden (370 wheel minutes, 6 Nov 14:22 arrival), Nuremberg (544, 5 Nov 17:50), Hof (470, 6 Nov 14:22). From km 600 at 18:00, Dresden needs 27 wheel minutes. A 360-minute first-date allowance with a 09:30 next-date departure offers Wrocław, Zgorzelec/Görlitz and Sieradz.
- `red-mismatched-stop.txt`: a direct call could check Dresden but save Nuremberg; expected rejection, received success. The schema now requires exactly one matching upsert and no cancellations when `tonightStop` is supplied.
- `red-ignored-position.txt`: an out-of-route recorded position made the planner fall back to the origin and offer towns. Expected no choices, received origin-based choices. Candidate validation now reuses #67 `previewDrivingAllowance.canSave`, including its ignored-position veto.
- `red-replaced-town-link.txt`: replacing Dresden with Nuremberg through the generic held-stop save retained Dresden's booking URL. The shared stay writer now clears an omitted URL when the node changes, while preserving explicit supplied URLs and same-node edits. No new save path was introduced.

Focused receipts are `green-planner.txt`, `focused-initial.txt` and `focused.txt`; later red regression tests are covered by the final full unit gate. No expectation was guessed to make a test pass.

## Final gates

| Gate | Result | Log |
| --- | --- | --- |
| TypeScript (`corepack pnpm@9.15.5 exec tsc --noEmit`) | PASS, exit 0 | typecheck.txt |
| Lint + all unit tests + production build (`corepack pnpm@9.15.5 verify`) | PASS, exit 0; 1,285 tests in 106 files | verify.txt |
| Full isolated browser suite (`E2E_PORT=3166`, `corepack pnpm@9.15.5 test:e2e`) | PASS, exit 0; 94/94, 10.7 minutes, no retries | e2e.txt |
| Complexity | All new/touched functions and callbacks ≤ 10; five unrelated existing high functions unchanged | complexity.md, complexity-results.json |

The final typecheck/verify command set `E2E_DATABASE_PATH` to the isolated verify file. The final browser command uses the repository's seeding/global-server workflow on port 3166. Only servers started by that workflow are stopped by its teardown.

The lint/build gate retains two existing warnings (housing image element; neighbourhood-map hook dependencies). No new lint warning was introduced. No CI, Safari, Firefox, Chrome DevTools or real phone acceptance is claimed.

## Earlier attempts and fixes

- `e2e-focused-initial.txt`: the first new journey had a test-label typo (`heldStay` instead of the existing `stayHeld`). The premature assertion also raced an in-flight save during teardown; the corrected journey waits for the observed held status, and its isolated client uses the same 5-second lock timeout as the app. `e2e-focused-second.txt` passed the full desktop English journey.
- `verify-initial.txt` passed 1,281 tests; `verify-before-url-reset.txt` passed 1,283 tests. These are intermediate receipts; `verify.txt` is the final 1,285-test result.
- `e2e-first-full.txt`: 87 passed, one failed, six did not run. The failure was the existing folding-card assertion that full addresses stay out of its compact panels. The attempted pocket-card extension was removed. Full addresses and booking links remain in the detailed dossier; the card preserves its existing current booked name/phone contacts. All four new #69 viewport/language journeys passed in this first run. The full suite is rerun against the final unchanged source.
- `e2e-interrupted-for-position-guard.txt` was deliberately stopped after adding the ignored-position regression/guard, so the final receipt can cover frozen source. Only this run’s Playwright runner (PID 54888) and its child server/browser processes were stopped. Ownership was traced from the reserved port and recorded in `owned-process-chain.json`; no unrelated process was stopped. `verify-before-position-guard.txt` is the intermediate passing 1,284-test gate.
- `complexity-initial.txt` records the installed ESLint 9 flat-config default error. Corrected measurements use the installed legacy API with the repository's eslintrc config; `measure-complexity.cjs` is reproducible and read-only on source.

## Browser proof

Source: `e2e/tonight_stop.spec.ts`, Playwright Chromium only, isolated local app, fixed browser/server clock before the noon 3 November departure and 6 November 15:00 target. The matrix is 1440×900 and 390×844, EN and PL. The small viewport is browser proof, not a hardware-phone claim.

Each journey covers normal candidates, a seven-hour request, a three-minute request with no fitting town, preview without progress, exact Google Maps search destination in a new tab (intercepted; no live hotel claims), offline town refusal, tentative hotel details/link, reload, day card, Vault, detailed dossier, booked state, fixed-town explanation, offline hotel refusal, two signed partner sessions, stale partner refusal/reload, compact pocket contact, app-release explanation and unchanged check-ins.

New controls are measured at least 44×44 CSS pixels. Browser console/page errors are collected for both signed sessions and must be empty. Screenshot framing scrolls naturally below the measured sticky header; it does not hide or modify the app. Full details remain in the detailed dossier rather than being squeezed into the four-panel card.

Final screenshots and per-case observations live in `browser/`; `browser/observations.json` contains the final four-case matrix: 36 screenshots, minimum measured control size 44 px, zero browser console/page errors. Earlier-ticket browser evidence is restored after each full E2E run using exactly the three paths authorized in the brief.

## Acceptance and handoff

The feature and decisions are recorded in `HANDOFF.md`, including the complete #70 restore contract for settings, both dated rule lists and every stay/hotel field (especially bookingUrl and status). All written acceptance items are met locally; none is left unmet. Full hotel details/link are in the detailed dossier; the folding card preserves its existing compact current booked contacts, as recorded in the decisions. Independent review and delivery belong to the coordinator; this builder leaves all changes uncommitted.


## Completion receipt

Final full browser gate passed after the last source change. `SOURCE-MANIFEST.json` covers 23 application/test/current-doc files; all hashes still match (`final-safety-check.json`). HEAD and branch are unchanged. The final `git diff --check` passed. Earlier #66/#67/#68 screenshots and observations were restored with the exact authorized checkout paths; their git status is clean. Port 3166 has no listener after the test server's own teardown. No coordinator record was edited by the builder. The temporary blank T3 preview tab used for capability checking was closed. Browser acceptance itself follows the explicitly requested Playwright Chromium workflow.

Ready for the coordinator's independent review. No commit, push, merge, PR or issue change was made.

## R2 — released hotel link repair

Starting branch: `feat/69-tonight-stop-hotel-search`; starting HEAD: `fbfcfe29386447ad60f1b1a873fe789bb2f17bb8`. The review's blocking finding was reproduced before changing production code. `red-r2-released-hotel.txt` records two failed cases: save a hotel with all details, release through the Vault action or re-plan `cancelNights`, then re-hold the same night/town through the real `persistTransition`. Both readbacks contained the released reservation URL where null was required; the other hotel fields were already null.

The smallest repair adds `bookingUrl: null` to `CLEARED_STAY_DETAILS`. No server function or partial-update behaviour changed. The regression uses real temporary SQLite, signed partner actions and public `getTripStateAction` readback; only Next's cookie/cache boundaries and browser online status use the existing test seams. Every saved hotel detail must be cleared when the released town is held again. `green-r2-focused.txt`: all 31 tests passed across complete-save and re-plan-banner coverage.

Required commands run the local-only guard first in the same PowerShell invocation. Typecheck and verify set `E2E_DATABASE_PATH` to `.e2e/verify-69-r2.db`; E2E uses the repository's recreated `.e2e/properties.db` and `E2E_PORT=3166`. No package, production/remote database, household data, shared stash, other checkout, commit, push, merge or PR/issue operation was used. Coordinator LEDGER.md/RESUME.md changes and the review record were left alone.

| Gate | R2 result | Log |
| --- | --- | --- |
| `corepack pnpm@9.15.5 exec tsc --noEmit` | PASS, exit 0 | `r2-typecheck.txt` |
| `corepack pnpm@9.15.5 verify` | PASS, exit 0; 1,287 tests in 106 files, lint and production build | `r2-verify.txt` |
| `corepack pnpm@9.15.5 test:e2e` | PASS, exit 0; 94/94 in 10.7 minutes, no retries | `r2-e2e.txt` |
| Complexity | Production function unchanged at 4; new test callback 2; no function above 10 in changed files | `r2-complexity-results.json`, `r2-complexity.txt` |

The two existing lint/build warnings remain (housing image element and neighbourhood-map hook dependencies). Handoff decision 7 and protecting tests now describe both release paths. AGENTS.md and CONTEXT.md statements remain accurate, so neither needs an R2 edit. No new domain term or writer contract was introduced.

All four #69 browser journeys passed again and refreshed this ticket's browser receipts. After the full run, earlier #66/#67/#68 browser evidence was restored with exactly the brief's authorized checkout paths. `R2-SOURCE-MANIFEST.json` freezes the two changed source/test files before E2E; final safety checks are in `r2-final-safety.json`. The original round-1 manifest and complexity report remain historical receipts. The builder leaves R2 uncommitted for the coordinator's independent review.
