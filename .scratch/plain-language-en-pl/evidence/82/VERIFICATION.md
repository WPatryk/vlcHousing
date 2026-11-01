# Ticket 82 verification

Candidate base: `9cf238fb668df0b67c777236aab2ac9c50277100`. Node v24.21.0; pnpm 9.15.5 through the existing checkout-local wrapper. No source commit or delivery action by this builder.

## Focused checks

- Handover invalid-reading/language-switch and accessible key-counter tests first failed on the original screen (raw English reading error; missing Polish quantity-button name), then passed after the changes. The initial failure was recorded in the tool output; later runs are saved here.
- `task-red.txt`: real missing Polish completion-control/message checks failed before the task changes. `task-green.txt`: both passed after the change. Later tests also cover translated form options/payload preservation.
- `task-required-red.txt`: whitespace-only title produced no guidance; the test failed. `focused-final.txt`: it now gets selected-language title/date guidance and no save.
- `readiness-red.txt`: missing Polish part names and unsupported legal-verification text. `readiness-green.txt`: rendering and the unchanged calculation tests passed after the display change.
- `calendar-red.txt`: clipboard refusal had no explanation. Later focused checks pass with selected-language manual-copy recovery and QR accessibility text.
- Final focused run: 6 files / 16 tests passed. The full suite below includes them. The old dictionary test asserting all four old stage labels was removed in favor of actual form/rendering coverage; key parity, nonempty values and replacement-field checks remain.

- `literal-title-red.txt` / `literal-title-green.txt`: task titles and custom key names containing `$&` first failed the real rendering checks, then passed after literal replacement callbacks were used. The same repair covers item feedback and confirmations.
- `overview-button-red.txt` / `focused-final.txt`: the housing summary was not an accessible button. The four overview section cards now use native buttons; the rendering/navigation test passes.
- `e2e-initial-stopped.txt` is an earlier partial full run, stopped when the literal-title issue was found. `verify-literal-run-stopped.txt` is also interrupted, not a final passing receipt. Final checks were restarted after the repair and button change.

- `clipboard-switch-red.txt` / `focused-final.txt`: the calendar refusal disappeared when a parent rerendered after changing language. It now stays visible in the new language. The document-copy refusal now offers printing instead of referring to a nonexistent link.
- `e2e-before-clipboard-fix-stopped.txt` is the earlier interrupted run. Final source also replaces the unexplained overview T-30 label with the selected stage and removes three unnecessary local number-format aliases; `verify-before-stage-label.txt` and `verify-before-format-cleanup.txt` are older passing receipts, superseded by the final checks.

## Required checks

| Check | Result |
| --- | --- |
| TypeScript (`typecheck-final.txt`) | Exit 0 after final source/test changes |
| Pinned `pnpm verify` (`verify-final.txt`) | Exit 0; lint, 117 files / 1,334 unit tests, production build |
| Earlier full isolated `pnpm test:e2e` (`e2e-final.txt`) | Exit 1; 109 passed / 2 failed; superseded by the continuation below |
| Final TypeScript (`typecheck-resume-final.txt`) | Exit 0 on the 32-file candidate |
| Final pinned `pnpm verify` (`verify-resume-final.txt`) | Exit 0; lint (two existing map/image warnings only), 117 files / 1,334 unit tests, production build |
| Final full isolated `pnpm test:e2e` (`e2e-resume-final.txt`) | Exit 0; 111 passed / 0 failed in 14.1 min, no retries (local retries are 0); fresh seeded `.e2e` database |

The three final checks ran on the same 32 candidate files; `source-manifest-verify-final.txt` confirms the hashes after the browser run.

Each app/test command checks the names of `TURSO_*` environment variables first and refuses to run if any are present. The run logs record absence without printing values. E2E uses the existing server's isolated `.e2e/properties.db` and fixed clock; no environment file, main-checkout database, household or remote database was read/copied. The test server supplies its existing test-only PIN/session settings.

## Browser proof and repair record

T3 `preview_status` returned no tab; `preview_open` created an available tab. It navigated to the isolated server. Two snapshot attempts returned exactly `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` Preview server session 18815 was stopped, and 3182 was checked free. Playwright is the documented fallback.

`browser-focused-1.txt`: four new EN/PL × 1440×900/390×844 journeys passed, plus three older handover cases. The fourth older case matched both the heading and the new help sentence. Its selector now uses the heading. This is one selector repair, not an unresolved product failure.

Screenshots showed long condition text cut off in narrow select fields. Options were shortened and their explanation placed below the selector. Redundant invalid-item toast removed because it covered the form. A second focused run was stopped after its first case passed to ensure final verification starts with freshly recreated test data. It is retained as an interrupted run, not a passing full receipt.

The final full run includes the four language/width cases, actual task add/completion/undo, filtered lists, clipboard refusal, invalid readings/quantities, empty inventory search and handover preparation. Its measurements include buttons, inputs, labels serving checkbox click areas, lists, text areas and links. It checks 44 px targets, page overflow, clipped text and console/page errors. Native horizontally scrollable data tables remain supported.

Physical devices and external calendar apps are not covered. Official handover print content remains ticket 85.

## Complexity and preservation

`complexity-raw.json` / `complexity-final.txt` measure tracked changes plus both new source helpers against the base. New functions stay at or below 10; earlier larger functions do not get more branches. A compact summary is appended after final checks.

The test functions were also measured separately in `test-complexity.json`. The new browser helper/journey has a maximum of 7; the changed older handover cases and new unit-test functions are at 1. A repeated per-label language choice was replaced by a small test helper before restarting the clean full browser run. `e2e-before-test-complexity-stopped.txt` is retained as an interrupted run, not a pass. This changes test structure only; assertions and product source are unchanged from the final passing unit/build run.

Before browser work, 572 historical PNG/JSON files under the earlier 66–81 evidence trees were saved with hashes. `historical-before.zip` is a local safety archive and must not be committed. Incoming historical JSON status noise is preserved. Restoration and final source-manifest comparison are pending until the full run finishes.

## Final receipts (2026-11-01 continuation, Anthropic Claude Opus 5.5)

Implementation was paused by the GPT usage limit. Claude Opus 5.5 continued with checks and records only. No product source, test or guidance file changed in this continuation.

- On resume, no test or server process was running. `verify-resume-final.txt` had finished with exit 0. The 32-file manifest matched before and after the final browser run.
- `e2e-resume-final.txt`: `pnpm test:e2e` through `run-check.ps1` (`TURSO_*` names absent, pinned pnpm 9.15.5, Node v24.21.0). Result: 111 passed, exit 0. The test server stopped with the run; port 3000 was free afterwards.
- Browser views (`browser/`, all 40 files from this run): EN/PL at 1440×900 and 390×844. Each observation file shows 0 console/page errors, no sideways page overflow and every measured control at least 44×44 px (213–224 controls per view). Screenshots were opened and read. Long Polish text wraps on the overview, task form, completion message, calendar refusal, meter readings, item form and handover preparation.
- `history-restore-final.txt`: `preserve-history.py restore` put back 227 files that the run had changed; all 572 historical hashes match the incoming bytes. `historical-before.zip` is not git-ignored and must not be committed.
- The T3 preview fallback is unchanged from above (two snapshot timeouts, Playwright used). No physical phone was used.

### Found during final screenshot review, not fixed

These were found after the final checks passed. They are left for the independent review and the coordinator to decide, so that the checked candidate stays unchanged.

1. Polish Title Case. A CSS `capitalize` class that was already on the base turns sentence-case Polish into Title Case: readiness part status ("Większość Przygotowań Za Nami", "Przygotowania Trwają") at `src/components/mission/RelocationReadinessCard.tsx:165` and timeline topic chips ("Wszystkie Tematy", "Pieniądze I Podatki") at `src/components/workspaces/TimelineWorkspace.tsx:262`. The dictionary text is correct; the same status shows correctly in the top badge.
2. "Pozostałe dni: 79 z 60" / "79 of 60 days" on the DGT card when the padrón date is in the future. The base already showed "79 of 60 days"; the candidate translated it without changing the meaning. The calculation is unchanged.
3. The overview summary money keeps a local formatter that puts "€" first in Polish ("€7338", "€15 000"), while the readiness card shows "15 000,00 €". The language guide asks for the shared `formatMoney`.
4. The Warsaw value card shows the currency twice: "≈ €12 476,74 EUR" (`HandoverSummaryHUD.tsx:122`; base had the same pattern).
5. Road-trip day tasks are saved by `src/db/trip_persistence.ts:39` with English titles/descriptions and a raw ISO arrival time ("Trip day 1: Dresden", "Planned arrival 2026-11-03T14:40:00+01:00…"). They show in English on the Polish task list and overview. They are saved records that the calendar export also uses (#85), so they were not rewritten here.
6. At 390 px the closed native stage select cuts "Pakowanie i mieszkanie" short in the task form. The open list shows the full text.

## Visible-fix pass (2026-11-01, Anthropic Claude Opus 5.5)

Fixed four screenshot findings (1, 3, 4, 6) on the same base. Details: HANDOFF.md "Visible fixes after the screenshot review". Findings 2 and 5 are not changed; reasons and owners in `OTHER-TICKET-FINDINGS.md`, which also records the menu badge "€7338" seen in the new screenshots.

Source line endings: Git Bash `sed` and Python text mode first wrote LF into five CRLF working files. Every original was rebuilt and matched `source-manifest-before-visible-fixes.json` (the 32-file manifest before this pass), then CRLF was restored before any check ran.

Focused checks, in order:

| Log | Result |
| --- | --- |
| `visible-select-red.txt` | Exit 1. New savings check matched two elements (drawer and card); the selector was narrowed to the card. Not a product failure. |
| `visible-select-red-2.txt` | Exit 1 on the old Stage/Topic layout. First select check (text measured against a fixed 24 px arrow allowance) flagged the cut stage/topic names. |
| `visible-fixes-focused.txt` | Exit 1, 4 failed. That check also flagged auto-sized inventory selects that are not cut, so the fixed allowance was wrong. Replaced with the browser's own `max-content` width. |
| `visible-select-red-3.txt` | Exit 1 on the old Stage/Topic layout: "Etap przeprowadzki", "Temat". Expected red. |
| `visible-fixes-focused-2.txt` | 3 passed, 1 failed: the new check found the Warsaw item form "Kategoria" select cut at 390 px. Fixed the same way. |
| `visible-fixes-focused-3.txt` | 4 passed. |
| `visible-fixes-typecheck.txt`, `visible-fixes-unit.txt` | Exit 0; 9 files / 32 focused unit tests passed. |
| `previous-plan-recheck.txt` | 4 passed (see the full runs below). |

Overwritten captures: `visible-select-red*`, `visible-fixes-focused*` wrote into `browser/` because the spec still pointed there. All 40 files in `browser/` from `e2e-resume-final.txt` were replaced by `visible-fixes-focused-3` captures; the folder is untracked, so the earlier set is lost. Its measurements are still summarised above under "Final receipts". The spec now writes to `browser-visible-fixes/`, which holds the captures from the final run.

Required checks on the final 32-file candidate (`source-manifest.json` recaptured after verify; matched again before and after both full runs):

| Check | Result |
| --- | --- |
| `typecheck-visible-fixes-final.txt` | Exit 0 |
| `verify-visible-fixes-final.txt` | Exit 0; lint (the same two older map/image warnings), 117 files / 1,334 unit tests, production build |
| `e2e-visible-fixes-final.txt` | Exit 1; 110 passed, 1 failed: `previous_plan.spec.ts` "restores the shared previous plan safely at 1440 in en" saw one console line `Failed to load resource: net::ERR_FAILED`. That road-trip test and its screen were not touched by 82. Re-run alone (`previous-plan-recheck.txt`): 4 passed. No test or source change followed; no retry setting was added. |
| `e2e-visible-fixes-final-2.txt` | Exit 0; 111 passed, 0 failed, 14.0 min, fresh seeded `.e2e` database, no retries |

The 14-minute run with the single unexplained console error is kept as a failed receipt. The reviewer should know it happened once and did not repeat in the next full run or in the targeted rerun.

Browser views (`browser-visible-fixes/`, 40 files from `e2e-visible-fixes-final-2`): EN/PL at 1440×900 and 390×844; 0 console/page errors, no sideways overflow, all 213–224 measured controls at least 44 px, no select narrower than its longest option in the checked screens and dialogs. Screenshots read: Polish statuses and topics in sentence case, "7338,00 €" and "Dostępne oszczędności: 15 000,00 €", Stage/Topic and Room/Category each on their own row at 390 px.

`history-restore-visible-fixes.txt`: restored 227 historical files changed by the full runs; all 572 hashes match the incoming bytes. `historical-before.zip` stays uncommitted. Ports 3000 and 3182 had no listener afterwards. Keep-awake PID 55768 untouched. The T3 preview was not retried; the earlier documented snapshot timeouts still apply. No physical phone was used.

Complexity (`complexity-visible-fixes.txt`, `complexity-raw-visible-fixes.json`; the earlier `complexity-raw.json` kept): every touched function is the same or lower than the earlier candidate; the new overview money arrow has complexity 1.
