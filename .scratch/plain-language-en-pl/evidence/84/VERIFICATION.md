# Ticket 84 verification

All final checks ran on the same candidate (type check and verify once, the full browser suite three times) (`source-manifest.json`, 29 files; `manifest.py check` printed "manifest match" before and after the runs). Date 2026-11-02, Node v24.21.0 locally (CI uses 20.x), pnpm 9.15.5 through the pinned wrapper. No `TURSO_*` names before every command; no env files; tests used only the fresh `.e2e` database on port 3183.

| Check | Log | Result |
| --- | --- | --- |
| `tsc --noEmit` | tsc-final.txt | exit 0 |
| `pnpm verify` (lint, unit tests, build) | verify-final.txt | exit 0; 121 files, 1,357 unit tests passed; build compiled. Lint: 0 errors, 2 warnings in files outside #84 that existed before (`PropertyIngestionModal.tsx:432` `<img>`, `ValenciaNeighborhoodMap.tsx:426` hook dependencies) |
| Full `pnpm test:e2e` (isolated, port 3183) | e2e-final.txt (share `e2e-final-redacted.txt`) | **exit 1: 118 passed, 1 failed of 119** (15.2 min, started 15:33) |
| Diagnosis: `complete_trip_save.spec.ts` alone, same candidate | e2e-diagnose-complete-trip-save.txt | exit 0; 5 of 5 passed |
| Full `pnpm test:e2e` run 2 (isolated, port 3183, unchanged candidate) | e2e-final-2.txt (share `e2e-final-2-redacted.txt`) | **exit 1: 118 passed, 1 failed of 119** (15.2 min, 15:58–16:14). Different failure, see below |
| Diagnosis of the run 2 failure: scratch copy of `departure_exception.spec.ts` with observation added, 15 repeats, plus 4 service-worker probes | verification-diagnosis/DIAGNOSIS.md | all runs exit 0; failure not reproduced (0 of 15); source of the message proved, the exact request not |
| Full `pnpm test:e2e --reporter=line --trace retain-on-failure` run 3 (isolated, port 3183, unchanged candidate) | e2e-final-3.txt (share `e2e-final-3-redacted.txt`) | **exit 0: 119 passed of 119, 0 failed, 0 flaky** (20.8 min, 16:51-17:12); no retries (`retries` 0, `CI` unset); `last-run-3.json` status passed; flag proof `trace-flag-receipt-3.txt`; no trace kept because nothing failed |

**Full run 3 passed (119 of 119) on the unchanged candidate. Runs 1 and 2 did not pass (118 of 119 each); their logs stay as recorded.** Unexpected failures of the full E2E check: 2 (run 1, run 2, different tests); run 3 had none. Repair attempts: 0. No assertion, timeout or retry was changed.

## Run 3 (coordinator-approved, with failure traces)

One full run on the same 29 files with `--trace retain-on-failure` added on the command line (no config, test or source edit). Playwright got the flag: pnpm echo line `playwright test "--reporter=line" "--trace" "retain-on-failure"`, and live `.trace`/`.network` recordings were seen 17 s into the run (`trace-flag-receipt-3.txt`). Result: 119 passed, exit 0. Because nothing failed, no trace was kept, so the run 2 `net::ERR_FAILED` request is still **not identified**; it did not happen this time.

- Before: `historical-before-run3-receipt.txt` (snapshot not saved again; 1,429 of 1,429 history hashes match; manifest match).
- After: `historical-restore-receipt-3.txt` (283 files restored, 1,429 hashes match, archive and hash-list bytes unchanged, manifest match, `git status` 211 lines with the same hash as before, port 3183 free, keep-awake 49452 present).
- Screens refreshed from run 3: 72 files in `browser/` (68 screenshots, 4 measurement files); all four cases 17 screens, smallest control 44 x 44 px, 0 clipped, page overflow 0 px. Inspected `pl-390-dgt-deadline.png` and `en-1440-pets.png`: text fits, no clipping. Run 2 copies kept in `work/browser-run2/` (72 of 72 hashes equal).
- Redacted copy `e2e-final-3-redacted.txt` (2 PIN replacements, all other lines identical; `verification-diagnosis/receipts/redaction-receipt-3.txt`); secret scan 0 matches (`receipts/secret-scan-3.txt`).

## Run 2 failure

`e2e/departure_exception.spec.ts:152`, case "390 in en". Every journey step and the database checks before line 152 passed; the final `expect(errors).toEqual([])` got one browser console message: `Failed to load resource: net::ERR_FAILED`. Failure screenshots and `error-context.md` are in `e2e-final-2-failure/` (the screenshot shows the English departure form after the journey, with no error on screen). The server log has `⨯ [Error: aborted]` just before the failure (26 such lines in the whole run).

Diagnosis after checkpoint 11 (`verification-diagnosis/DIAGNOSIS.md`; no file changed, no full run). Proved: this exact message is what the app's own service worker (`public/sw.js`) produces when a GET it handles fails on the network and has no saved copy (map tile and static file probes, 3 of 3 each; with the worker blocked, the same request logs `net::ERR_INTERNET_DISCONNECTED` instead). Not proved: which request it was, on which partner's page, and whether it happened during the offline step (`context.setOffline(true)`, line 93). Run 2 kept no trace and the spec stores only the message text. The real journey did not fail in 15 instrumented repeats (all four cases); nothing started during the 0.1 s offline step or was still open when it began; what happens to a request that is in flight at that moment is untested. The server's `Error: aborted` line also appears in passing cases, so it is not the cause. The same message failed a different offline-step spec (`previous_plan.spec.ts`, 1440 en) in #82 (`evidence/82/e2e-visible-fixes-final.txt`); #83 run 9's trip-save failure (390 en) had a different message, `net::ERR_INTERNET_DISCONNECTED`, from a request the worker did not handle. #84 did not change this spec, the service worker, the route map, the Road Trip departure form or its text. The trip-save spec that failed in run 1 passed in all four cases in run 2.

Run 1's failure screenshots no longer exist: the 5-case diagnostic run cleared `test-results/` before they were copied. Only the text log `e2e-final.txt` remains for run 1.

## Run 1 failure

`e2e/complete_trip_save.spec.ts:125`, case "390 in pl": after "Zapisz ustawienia" was clicked, the status "Ustawienia zapisane." did not appear within 5 s ("element(s) not found"). The screenshot shows the trip settings panel with the button clicked and no message. The server log for this run has 32 `Error: aborted` / `ECONNRESET` lines; #83's passing run 10 (`evidence/83/e2e-final-candidate-10.txt`) has the same 32, 14 with the same digest `3830109604`, so they are normal background aborts, not new. The nearest abort (line 509) is about 60 lines before the failure, so the log does not show that the save request itself was aborted.

Why I count it as inherited, not caused by #84:
- The spec, the trip settings panel and its `routeCosts` text were not changed by #84 (see CHANGED-FILES.md).
- The same spec on the same bytes passed 5 of 5 alone right after.
- The same spec at the same width was unstable before: #83 run 9 (390 en, offline console message) and one retry on #82 master CI. This time the case and symptom differ (390 pl, missing save message).

Likely cause (not proven): the save message is only on screen for a moment. A successful save calls `router.refresh()`, and the panel is mounted with `key={planVersion:settings}` (`RoadTripWorkspace.tsx:122`), so the refreshed data rebuilds the panel and removes the message. If that happens between two Playwright checks, the message is never seen.

I did not change the spec or raise timeouts. After the coordinator's request, one more full run was done on the same bytes (run 2 above); it is also red, on a different test. The coordinator decides what happens next.

## Targeted checks before the final run

- Red then green unit tests per area: `red-*.txt` / `green-*.txt` (Cita, SIP, RIVIA, SEPA, landing, DGT, pets, print controls).
- After the complexity changes: `green-complexity.txt` (62 files, 809 tests), `tsc-complexity.txt` exit 0, `lint-restructured.txt` (no warnings or errors).
- Browser journey development runs: `browser-dev-1.txt` to `browser-dev-6.txt` (failures in 1 and 2 fixed as described in CHECKPOINT-8; run 6 added the Edit-step dialog, 4 of 4 passed).

## Screen review

`e2e/valencia_pets_language.spec.ts`, inside the full run: EN and PL at 1440x900 and 390x844, 17 screens each, 72 files in `browser/`, now from run 2 (written 16:12–16:13; the #84 journey passed in all four cases in both runs; run 1 copies kept on disk in `work/browser-run1/`). Run 2 measurements: smallest control 44 x 44 px, 0 clipped, page overflow 0 px in all four files. Each screen: every control at least 44 px, no clipped text, page overflow 0 px, no page or console errors (no filter was needed; the expected HTTP 400 never appeared on these screens). Print controls are checked for language; printed bodies are not rewritten (#85). T3 preview record: `browser-preview.md`.

## After the run

- No new untracked files outside `.scratch` (only the three new #84 test files).
- `preserve-history.py restore`: 274 historical files restored; 1,429 hashes match the incoming bytes; no new files outside the snapshot (`historical-restore-receipt.txt`).
- My server on port 3183 stopped with Playwright. Keep-awake process 49452 untouched.
- Diagnosis runs after checkpoint 11: 1,429 history hashes matched before and after without a restore (the scratch copy writes its screenshots to `verification-diagnosis/runs/`); archive bytes, `manifest.py check`, `git status` and both raw logs unchanged; `test-results/` untouched; port 3183 free before and after every run (`verification-diagnosis/receipts/`).
- After run 2: `preserve-history.py save` was not run, so the incoming archive was not replaced. Before the run, all 1,429 history files matched the snapshot (`historical-before-run2-receipt.txt`). After: `restore` put back 274 files, 1,429 hashes match, no new files; archive and hash-list bytes unchanged; `manifest.py check` match; `git status` identical (211 lines, same hash); port 3183 free (`historical-restore-receipt-2.txt`).

