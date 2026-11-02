# Ticket 83 verification

## Isolation and candidate

Branch: feat/83-plain-language-housing-finances. Base/HEAD at resume: b069a38f197ca2f21e81b79cfbca979a837ecd31. Bound isolated worktree only. Node v24.21.0; pinned local pnpm 9.15.5. Before every app/test command, the wrapper checks that no TURSO_* variable names are present; no values are printed. App runs are configured by the existing E2E server for .e2e/properties.db, deterministic test authentication and 2026-11-01 clock. No environment file, household database, remote database or main checkout was used.

## Development checks and repairs

- Incoming Claude red tests: 11 intended failures recorded in red-tests.txt. Its later focused-2 run passed 759 tests. Old checkpoint was behind the actual code; no WIP patch was reapplied.
- Resume typecheck passed. Development verify passed lint, 119 unit files / 1345 tests and build. verify-dev.txt has mixed PowerShell encoding from the old wrapper invocation; final receipts use PowerShell 7 and UTF-8.
- Added profile-save refusal test: failed because the refusal was not retained; passed after using the existing translated recovery code. focused-resume3: 5 files / 24 tests passed.
- New browser journeys first found a wrong test tab URL, then short import/contract/filter/map controls and a Polish finance select extending past the phone width. The latter was diagnosed as the Warsaw tax-rate select; repaired by placing it on its own row. Inquiry title/close layout was repaired after reading its phone capture.
- browser-dev-4: 3 passed, one failed from a chunk reload while source was being edited. All recorded touch/overflow measurements passed. This is development evidence, not an unchanged candidate pass.
- A test-file encoding repair was needed; browser-expanded-1 passed English and failed Polish test literals. browser-expanded-2 passed all four language/width cases after the encoding repair.
- Expanded landlord-document checks found unreachable header controls above the screen. Added a bounded scrolling dialog, preserving print overflow. Expanded edit checks prompted the same screen-only scroll limit. browser-expanded-3: 18 passed / 1 failed due to an ambiguous income/currency test selector; repaired with exact label matching.
- focused-browser-final exposed a new test's notification-dismiss loop using shifting positions. The loop now always dismisses the first remaining notification. No product assertion was removed or weakened.

## Browser method

T3 preview_status returned unavailable, then preview_open opened a collaborative tab. An initial about:blank open was rejected as an invalid URL; the corrected local URL opened. After the isolated server started, navigation reached /login. Two snapshot calls both returned exactly: `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` The documented Playwright fallback is therefore used for screenshots, interactions, browser/console errors, 44 px measurements and page overflow checks.

The HTTP 400 from the deliberately unsupported listing import is expected and removed once from the console-error list. No other page or console error is ignored. Both browser and E2E server clocks are fixed. Each full E2E command recreates/seeds only the isolated E2E database.

The first final-check command was superseded by the screenshot-driven contract option/score-label repair. Its results are not the final candidate evidence.

## Final required checks

Final candidate: the 52 files in source-manifest.json (rewritten on 2026-11-02 only for `e2e/mutation_boundaries.spec.ts`, see below). Node v24.21.0, pinned pnpm 9.15.5, TURSO_* absent before every command, port 3183, isolated seeded `.e2e` database only.

| Check | Log | Result |
| --- | --- | --- |
| Typecheck | tsc-final-candidate-7.txt | exit 0 |
| Verify (lint, unit tests, build) | verify-final-candidate-7.txt | exit 0; 119 files / 1,348 tests; build passed; same 4 warning lines as candidate-6 |
| Full E2E | e2e-final-candidate-10.txt | exit 0; 115 tests, 115 passed, 0 failed, 0 did not run; 14.9 min (09:09:20–09:24:17) |

Earlier complete runs (e2e-final-candidate.txt, -2, -3 and -4) were deliberately stopped for the repairs described further down; none was a complete pass. There is no -5 E2E log.

Full E2E runs after the 2026-11-01 stop, all disclosed:

| Run | Candidate | Result | Cause and action |
| --- | --- | --- | --- |
| 6 (2026-11-01) | previous manifest | stopped after case 64 of 115; ELIFECYCLE 4294967295, exit -1 | Not a test failure. Log written last at 16:20, consistent with the server stop before sleep recorded in RESUME/LEDGER. Not a pass. |
| 7 | previous manifest | 114 passed, 1 failed, exit 1 | Case 50 `mutation_boundaries.spec.ts:10` still expected the old task title `[Virtual Video Walkthrough]`. The candidate's viewing-task wording now saves `[Video viewing]` (`housing.videoViewingTask`); the failure page showed that row with the correct date. Stale expectation from this ticket (case 50 had also failed in run 6). Repair attempt 1: line 22 now expects `[Video viewing]`. e2e-focused-mutation-repair1: 2 passed. Manifest entry re-hashed; tsc/verify repeated (candidate-7). |
| 8 | final manifest | 113 passed, 1 failed, 1 did not run, exit 1 | Case 103 `trip_language.spec.ts` (ticket 81, unchanged) could not write its screenshot: `UNKNOWN: unknown error, open '…\evidence\81\repair-gemini-1\browser\pl-1440-parcel-form.png'`. Windows file-open refusal on a historical capture, not an app or wording assertion; serial mode skipped case 104. The file opened exclusively without error afterwards. |
| 9 | final manifest | 114 passed, 1 failed, exit 1 | Case 24 `complete_trip_save.spec.ts` 390 en (unchanged): two `Failed to load resource: net::ERR_INTERNET_DISCONNECTED` console messages during the test's deliberate offline step. It passed in runs 1, 3, 4, 6, 7, 8 and all #82 runs; master CI for #82 at b069a38 also needed one retry on this case. Inherited timing-sensitive case. |
| 10 | final manifest | 115 passed, exit 0 | Final clean receipt. No candidate change between runs 8, 9 and 10. |

After all commands and document edits, the 52 candidate hashes were checked again (see the end of this file).

## Final screen reading (run 10 captures in browser/)

All four observation files (EN/PL, 1440 and 390): 0 page/console errors, 0 page-width overflows, 13 states, 313–346 controls each, smallest control 44 × 44 px. Read all 13 `pl-390-*` screenshots and `en-1440-homes`, `en-1440-contract`, `pl-1440-finance`, `pl-1440-contract` and `pl-1440-tax-results`. Polish decimals use commas (4626,05 €; 73,1 / 26,9; 27,1%; 8,5–17%), the Spanish message is labelled, the validation messages are Polish, and no touched text is clipped. The menu expense total rises 7338 → 7588 → 7838 → 8088 → 8338 € (+250 € per journey's saved expense), as expected.

Notes for the independent reviewer, not repaired here (minimal-repair rule):
- `src/components/ui/DualCurrencyInput.tsx:56` (shared ticket 80 component, not in the candidate) shows the converted euro amount as `≈ €5813,95` in Polish; other Polish amounts put the symbol after the number. Pre-existing.
- The English contract clause lines, for example "0€ charged to tenant. Fully compliant with Spanish Housing Law 12/2023." and "Legal fianza (1m) + garantía adicional (1m) are within statutory 2-month supplementary cap.", are stiffer than the Polish lines. The Polish versions are plain. Meaning is unchanged.
- The Valencia paperwork card above the tax card (ticket 84) still shows English titles and "Zobacz Wymagane Dokumenty" in Polish.
- In `pl-390-viewing.png` the shared ticket 80 "Zapisano …" notification briefly covers the bottom of the open viewing dialog; the test still clicked "Zapisz oglądanie" next, so it does not block the action.
- The selected listing's rent is not loaded into the contract form (1200 shown for a 1350 listing); already recorded in OTHER-TICKET-FINDINGS.md.

## Historical preservation

Saved 660 pre-existing PNG/JSON files from historical #66–#82 evidence to historical-resume3-before.zip, with their raw incoming hashes in historical-resume3-hashes.json. The ZIP is a local safety copy and must not be committed. Current #83 captures are kept separately.

Restored after run 10 (historical-restore-receipt.txt): ZIP entry names equal the 660 saved keys and every entry's bytes matched its saved hash before use; 260 files differed after the E2E runs and were rewritten from the ZIP bytes; afterwards 0 missing and 0 differing of 660. No ZIP entry is under evidence/83, so current #83 captures were not touched. No git restore was used. 21 of the restored observation JSON files still show as modified to git: content is identical and only line endings differ (LF in the incoming bytes); they are left as received and are not part of the candidate.

## Earlier unchanged candidate receipts (superseded by the final checks above)

- tsc-final-candidate.txt: exit 0.
- verify-final-candidate.txt: exit 0; 119 files / 1,346 unit tests, lint and production build passed. Existing image-element and map-hook warnings remain; no new warning was introduced.
- Source/test/guidance manifest: 51 hashes checked unchanged after verification.
- Full browser suite e2e-final-candidate.txt was stopped after 57 passing cases (see below); not a pass.

## Final screenshot repair before acceptance run 2

The first complete run was deliberately stopped after 57 passing cases (including all four new bilingual housing/finance journeys), because screenshot inspection found raw decimal points in the suggested income split. The stopped run is not a final pass. Captures remain separately in browser-superseded-final-1/. Stopped only the verified owned check process tree, not the coordinator keep-awake.

Focused red tests captured the actual raw split (66.7 / 33.3) and tax percentage (27.1%). The UI now uses 66,7 / 33,3 and 27,1% in Polish. Both tests pass; locale-green: 11/11 across housing/finance language files. The selected split badges, house floor areas and import coordinate preview now also use selected-language decimals. No calculation or saved numeric value changed. Final required checks are repeated for the corrected candidate.

Acceptance run 2 was stopped after 21 passing cases for a final copy clarification: housing affordability divides rent by income after loan payments (and adds positive Warsaw rent when selected). The tooltip, example and guide now say this accurately; the calculator is unchanged. browser-acceptance-final passed all four EN/PL 1440/390 journeys after that change. The final browser test additionally checks the captured tax percentage and takes a screenshot of the tax results rather than only the top of the card.

Acceptance run 3 was stopped after all four bilingual housing/finance journeys passed, because the final phone screenshot showed a clipped max-rent example in its narrow input. The field is now 96 px wide instead of 64 px; its value, step, filter rules and text are unchanged. The stopped run is retained, not counted as complete. The complete suite will run again after this final layout correction.

The fourth complete run was superseded after the action-code review found that newly synchronized viewing tasks still used English titles/descriptions. The targeted Polish browser test failed on that old English title (viewing-task-red.txt). The action now reads the existing language cookie and translates only newly generated task text. No old task is rewritten and no action payload or write rule changed. The action's measured complexity fell from20 to19; date-part extraction was simplified without changing its result and the defined phase2 constant no longer needs a fallback.

The new viewing-task regression also includes a listing title containing literal `$&` and `{rent}` text. It first caught a replacement-order mistake in the new description. Native one-pass replacement now preserves inserted listing/notes text exactly; the browser test checks the stored timeline description as well as the title. The action's final complexity is checked against its original count, with no increase. No saved older task is rewritten.

## Final hash and cleanup recheck

Final recheck 2026-11-02T09:28:35.7359933+01:00: manifest 52 files, divergent 0, non-.scratch changes 52, outside manifest 0; historical 660 differing 0; port 3183 listeners 0; worktree processes 0; keep-awake 49452 running True (untouched); HEAD b069a38f197ca2f21e81b79cfbca979a837ecd31.
