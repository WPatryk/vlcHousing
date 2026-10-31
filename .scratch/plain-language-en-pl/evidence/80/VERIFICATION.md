# #80 verification

Base: b47025c972c8bb5f73f04d56781f3839a994d4ee. Builder work is uncommitted; this document is local evidence, not a reviewed-head or deployment receipt.

## Environment and safety

Windows, Node v24.21.0, corepack pnpm 9.15.5. Frozen lockfile install, no package/lockfile changes. Optional better-sqlite3 build reported missing C++ tooling; required LibSQL checks run successfully. TURSO_* presence was checked by variable names only before commands and none were present. No environment file or household/remote database read/copied. Tests and preview use only this checkout's seeded `.e2e` SQLite files. No billable run, power change, git delivery or issue write.

`verify` invokes nested `pnpm`; the host's pnpm 11 refused the pinned package version on the first invocation. A local `.scratch/plain-language-en-pl/bin/pnpm.cmd` wrapper runs the cached pnpm 9.15.5 entry point. Gate commands prepend this directory to PATH. The wrapper is host-local evidence/tooling, not a source dependency or global configuration change.

## Red and green proof

| Boundary | Initial failure | Passing proof |
| --- | --- | --- |
| Language provider | `red-language.txt`: `html.lang` stayed empty/incorrect on switch/reopen | `green-settings-language.txt`, final unit suite |
| Settings errors | `red-settings.txt`: raw English field error and raw SQLite diagnostic reached Polish UI | `green-settings-language.txt`, final unit suite |
| Diagnostics | `red-diagnostics.txt`: failed fetch had no translated alert/retry state | `focused-1.txt`, final unit suite |
| Arrival year rejection | `red-arrival-range.txt`: generic fallback lost the supported year range | `green-arrival-range.txt`: 10 focused tests pass; selected-language year range preserved |
| Shared route distance | `red-distance-locale.txt`: setup/settings hook kept English grouping in Polish | `green-distance-locale.txt`: 3/3 hook rendering tests; distance and route selection unchanged |
| Currency display | Number strings observed with Intl before pinning: EN `12,345.67`, PL `12 345,67` | `DualCurrencyInput.test.tsx`, final unit suite; conversion preview and 4.30/4,30 rate |

The focused first pass passed 141 tests in seven files. The full final unit suite passes 1,308 tests in 111 files. Existing key parity/non-empty/replacement-field checks remain; obsolete wording walls were removed and actual rendering/reload/error checks added. No calculation or protection assertion was weakened.

## Required gates

| Gate | Current receipt |
| --- | --- |
| `corepack pnpm@9.15.5 exec tsc --noEmit` | `typecheck-distance-final.txt`: exit 0 |
| `pnpm verify` with pinned nested pnpm | `verify-distance-final.txt`: exit 0; lint, 1,308 tests/111 files, production build |
| `pnpm test:e2e` | `e2e-final.txt`: exit 0; 103/103 passed in 12.7 minutes, no retries |
| Changed-file lint/fix | `eslint-fix.txt`: exit 0 |
| Complexity | `complexity-raw.json`, `complexity-summary.txt`, `new-function-complexity-final.txt` |

The two unrelated existing lint warnings remain in PropertyIngestionModal (image element) and ValenciaNeighborhoodMap (hook dependencies). No warning was disabled.

## Browser evidence

T3 `preview_status`, `preview_open`, navigate and resize were attempted first. Both snapshots failed with exactly “Preview automation snapshot timed out after 15000ms.” The documented fallback is Playwright. T3 did not supply visual evidence; no physical phone, Safari, Firefox or production claim is made.

`browser-third.txt` passed all four focused EN/PL × 1440x900/390x844 journeys. The final full run includes these plus the login-error switch check and 44px control measurements. A final focused run also covers the test-only naming of its timeout/breakpoint constants and overflow flag; its assertions are unchanged. Evidence is in `browser/`: login, shell, empty search, all settings tabs, offline refusal, mobile menu, diagnostics and deliberate status failure. Only the deliberately intercepted 503 browser network diagnostic is allowed in that failure test; other console/page errors fail the test. JSON observations identify the deliberate error separately through its text. Backup downloads use the real isolated endpoint and retain its filename.

Manually inspected actual rendered PNGs so far: Polish mobile login, income settings, all-sections menu and diagnostics, plus English desktop general settings and Polish desktop empty search. The final run refreshes these captures. Final PNG inspection and measurements are recorded in the completion receipt below.

The first focused browser run exposed the settings recovery message being hidden on a different tab; it now appears above the form. The next run's status interception was bypassed by the real worker; the focused spec blocks the worker so the intended server failure is observed. Existing full mobile/offline tests retain the worker. These are distinct failures; neither was concealed with retries. The expanded login-error test also initially matched Next’s route announcer as well as the form alert. Scoping it to main preserves the same expected PIN text. A focused run and full gate follow this test-only repair.

## Repair history and limits

- Development typecheck found nullable search statuses and an obsolete optional helper signature. Both were repaired; final typecheck passes.
- First verify invocation stopped at nested pnpm version selection. The next reached units and found one stale `Housing Hunter` assertion. It now checks the actual new `Find a home` label. Subsequent verify and final verify pass.
- The first full browser run was stopped after finding an old fixed-English notification-region locator in the Polish #66 journey. The locator now follows the selected language without changing its undo assertions; the full gate is rerun. No failing condition has reached three unsuccessful repairs. Independent review rounds belong to the coordinator; none is claimed here.
- Actual-device #71 remains open. Later workspace/document interiors and their notification producers retain the ownership in the guide. Pre-existing search diagnostics/document action callbacks are absent; direct menu tools work and the unrelated behavior was preserved. The settings countdown also inherits the metrics helper’s fixed default reference date (2026-10-15); its calculation is unchanged and is not claimed to show a live-today count.

## Final receipt

Final candidate: 41 source/test/current-doc files; hashes in source-manifest.json all match. HEAD remains b47025c972c8bb5f73f04d56781f3839a994d4ee. Nothing is staged or committed.

Latest required receipts: typecheck-distance-final.txt exit 0; verify-distance-final.txt exit 0 (lint, 1,308 tests in 111 files, production build); e2e-final.txt exit 0 (103/103, 12.7 minutes, no retries). The prior complete 103-pass run is preserved in e2e-before-distance-pass.txt. Failed/stopped attempts and focused repair logs remain, including the 100-pass/3-failure attempt; no retry or assertion weakening conceals them.

Final visual evidence: 46 PNGs (42 shared-screen captures and four current setup/offline captures copied before restoring #66's dated outputs). Both languages were inspected at 1440x900 and 390x844. Final manual inspection includes Polish setup/offline and desktop settings with corrected digit grouping, English mobile search, plus the login/settings/menu/diagnostics captures described above. All measured buttons are at least 44 px: 82 measurements per desktop language, 78 per mobile language, 320 total across login/header/search/settings/diagnostics. Each diagnostics view records hasOverflow=false. The only four recorded console errors are the intentionally intercepted 503 status responses; no unintended console or page error is accepted.

149 older generated artifacts were restored from their original HEAD blob bytes. A stat-only Git refresh resolved Windows line-ending cache noise; index contents stayed unchanged. Both older evidence trees have clean status. Historical-artifacts-restored.json lists every restored path. Four current setup captures are preserved under this ticket. No owned server listens on 3180 or 3181. The coordinator's keep-awake process was left running and untouched.

Fresh read-only issue snapshots confirm #80 OPEN with no comments and #70 CLOSED. Independent fresh GPT review, commit/push/PR/merge/issue work and power remain with the coordinator. This is ready for review, not a completion or deployment receipt.

## 2026-10-31 correction — repair round 1 receipts

Supersedes the GPT-only review statements above: GPT built the original candidate and part of repair 1; Claude personal Opus 5.5 finished repair 1 after a GPT quota failure. Contributors are OpenAI + Anthropic, so the independent reviewer is Google Gemini. Earlier dated receipts stay as written and describe HEAD a1c1e31 only.

Final tree = HEAD a1c1e31 + uncommitted repair 1 (16 source/test/doc files, listed in CHANGED-FILES.md). Node v24.21.0, pnpm 9.15.5 (batch wrapper). TURSO_* names absent before every app/test command; only this checkout's seeded `.e2e` databases used.

- `repair-claude-1/typecheck-final.txt`: tsc exit 0.
- `repair-claude-1/verify-final.txt`: exit 0; lint (same 4 existing warnings as the reviewed candidate), 1,314 unit tests in 111 files, production build.
- `repair-claude-1/e2e-final.txt`: exit 0; 103 passed, 0 failed, 0 flaky, no retries, 12.6 minutes. An earlier full run on the tree before the last search-action wording change also passed 103/103 (`e2e-before-search-wording.txt`).
- Red→green proof: refusals (`red-refusal.txt` on HEAD by GPT; `red-refusal-claude.txt` by removing the new mapping, 3 failures → `green-refusal-claude.txt` 7/7); language switch (`red-language-switch-head.txt` on HEAD code → green in the same file run); rent cents (`red-rent-claude.txt` on HEAD shows €1,051 → `green-rent-claude.txt` 21/21); backup link (`red-backup-2.txt` → `green-backup.txt`, by GPT).
- Browser: `repair-claude-1/browser/` holds 42 shared-screen captures plus 4 search-result captures, 46 PNGs in total, EN/PL at 1440x900 and 390x844. Settings captures now show the selected tab (animations disabled, tab content awaited). Search headings checked in `browser-search-headings.txt`: all group names match the menu in both languages, smallest button 44 px, no overflow, no console errors. The throwaway search spec was deleted after use.
- Complexity (`repair-claude-1/complexity-final-summary.txt`): new `saveRefusal` 5; save handlers dropped from 8 to 6; no existing function above 10 got worse.
- After each full E2E run the older generated evidence under `.scratch/adjustable-road-trip-final/` was restored with `git checkout`; its status is clean. No listener remains on ports 3180/3181. Nothing staged or committed.

Remaining gaps: physical-phone backup download (#71); the inherited fixed-date settings countdown and search tool callbacks noted above.
