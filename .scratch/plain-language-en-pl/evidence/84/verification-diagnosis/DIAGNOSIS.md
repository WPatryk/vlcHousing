# #84 run 2 console error: diagnosis

Date: 2026-11-02, 16:20–16:45. Diagnosis only. No app, test or candidate file was changed, no full browser run was started, nothing was committed. #84 is **not** complete. Contributor: Anthropic Claude Opus 5.5 only; no nested agents.

The failure: full run 2, `e2e/departure_exception.spec.ts:152`, "390 in en". All journey and database checks passed; the final `expect(errors).toEqual([])` got one message, `Failed to load resource: net::ERR_FAILED`.

## What is proved

1. **The message comes from the app's own service worker** (`public/sw.js`). When the worker handles a GET, its network fetch fails and it has no saved copy, Chromium logs exactly `Failed to load resource: net::ERR_FAILED`. Probes, each 3 of 3:
   - A: one new map tile requested while offline → exactly that message, location = the tile URL. The worker's own fetch failed with `net::ERR_INTERNET_DISCONNECTED`; the page saw `net::ERR_FAILED`.
   - D: one new static file (`/icons/icon-192.svg?diag=…`) requested while offline → the same message.
   - B (control): the same tile request with the service worker blocked → `Failed to load resource: net::ERR_INTERNET_DISCONNECTED` instead.
   - Code reason: the map tile branch (lines 97–115) answers with its saved copy from the `.catch`, which is `undefined` when the tile was never saved; the static file branch (lines 118–135) has no `.catch`. Both hand the browser a failed answer.
   - So the run 2 request was handled by the worker (a tile, font, script, icon or similar GET). It was not a save (server action POST: the worker skips POSTs) and not a request the worker skipped. #83 run 9's `net::ERR_INTERNET_DISCONNECTED` (twice) is the other kind: a request the worker did not handle.
2. **The Road Trip page loads real OpenStreetMap tiles from the internet during E2E.** 9 tiles on every page load and reload, for both partners: 36 per journey, all through the worker's tile branch. Tile time ranged from 0 ms (saved copy) to 3.1 s. In one repeat the first tiles took 3.1 s and finished 2 ms before the test went offline (`receipts/timing-summary.txt`). These times are when Playwright reported the events; in that repeat all tile events arrived in one burst right after a full-page screenshot, so the true finish may have been earlier.
3. **The server's `⨯ [Error: aborted]` line is not the cause.** It appears in all four departure cases of run 1 (all passed), in "390 in pl" of run 2 (passed) and in 13 of the 15 passing diagnosis repeats (counted per repeat from `runs/de-1.log` and `runs/de-2.log`). In the browser these are cancelled server-action POSTs and page-refresh GETs (`net::ERR_ABORTED`); none produced a console message.
4. **The real journey did not reproduce the failure: 0 of 15** ("390 in en" ×3, then all four cases ×3). Every repeat had zero console errors and zero warnings. The offline step lasted 86–114 ms, nothing started inside it, and no tile request was still open when it began.
5. **Probe C is inconclusive.** A tile requested just before going offline produced no failure 3 of 3, but the probe did not record whether the request was still open when offline took effect (a real tile arrives in about 0.2 s, close to the time `setOffline` itself takes). What happens to a request that is really in flight is untested, not ruled out.

## What is not proved

- **Which request failed in run 2, and on which page.** Run 2 kept no trace (`trace: "on-first-retry"`, and local runs have no retries), and the spec stores only the message text, not its URL. The `errors` list mixes Patryk's page (goes offline) and Marlena's page (never offline).
- **Whether it happened during the offline step.** The text fits an offline request through the worker. It equally fits an online request through the worker whose network fetch failed, for example the external tile server dropping a connection. I did not probe that; it would need an external failure or another local port.
- So "cancelled by the offline step" stays **unproven**. The "go offline at a settled moment" idea has no support yet: in 15 repeats nothing started inside the offline window or was still open when it began, and the in-flight case is untested (item 5).

## Expected behaviour or app bug?

- The worker turning a failed, unsaved GET into a network error is app behaviour outside #84. Without the worker the same request would fail too (with `ERR_INTERNET_DISCONNECTED`), so the user loses nothing extra; whether the worker should return a placeholder tile or a clearer answer is an app decision. Recorded here, **not fixed**.
- #84 did not touch it: `public/sw.js`, `src/components/pwa/`, the spec, the route map (`src/components/maps/ActiveRouteMap.tsx`), the departure form (`src/components/transit/DrivingAllowancePanel.tsx`) and `RoadTripWorkspace.tsx` are outside the 29-file candidate (`git diff --stat 91b11e0 --` on those paths is empty; `git status` lists none of them).

## Proposals for the coordinator (none applied)

- **Stabilization: none proven.** I do not recommend allowing this message, or moving the offline step, on this evidence.
- **Smallest repair that would make the next occurrence provable**, without hiding any error:
  1. Run the next full check with the command-line flag `--trace retain-on-failure` (no config edit). A failing case then keeps its request list and console locations.
  2. Or, as a test-code change: store `message.location().url` next to each console error in the spec listeners. The assertion stays the same; the failure message would name the request.
- **Narrow expectation: not justified yet.** Only if a future failure names a map tile URL inside the offline step would a rule such as "in the offline step, allow `ERR_FAILED` only for tile-server URLs" have evidence behind it.
- **Proven test-setup fact, cause not proven:** E2E relies on the live OpenStreetMap tile servers (36 requests per journey). Serving tiles locally in E2E would remove that outside dependency; whether it would have prevented run 2 is not shown.

## Files

- `harness/departure_exception.diag.spec.ts`: temporary copy of the spec with observation added (`[DEBUG-84de]`). `receipts/harness-vs-original.diff` shows only 6 changed lines: 5 import paths and the screenshot folder (screenshots go to `runs/<run>/captures/`, never to the historical `evidence/68/browser/`). Every step and assertion is kept.
- `harness/sw_tile_offline.diag.spec.ts`: probes A, B, C, D. `harness/playwright.diag.config.ts`: same browser settings as the `chromium` project, list reporter, output to `runs/<run>/`, trace and video off.
- `runs/de-1/`, `runs/de-2/`: per-repeat `diag-*.json` (marks, console with location, every request, failed request and service-worker request; no headers, cookies or bodies). `runs/*-analysis.txt`, `runs/de-2-tiles.txt`, `receipts/timing-summary.txt`: summaries.
- `runs/*.log`: full console output of each run.
- Redacted logs: `../e2e-final-redacted.txt`, `../e2e-final-2-redacted.txt` (receipt `receipts/redaction-receipt.txt`).
- Delete `verification-diagnosis/` as a whole when no longer needed; leave it out of the candidate. No `[DEBUG-84de]` text exists in `src/`, `e2e/`, `public/` or `playwright.config.ts`.

## Safety receipts

- Before: `receipts/state-0-before.txt`. After all runs: `receipts/state-1-after-runs.txt`. Final: `receipts/state-2-final.txt`, and `receipts/state-3-final-2.txt` after the last wording fixes.
- The test PINs and session secret were visible in this session's own tool output when `e2e/server.ts` and `e2e/helpers/auth.ts` were read; they are not in any file written here (secret scan below) and were not repeated in any report.
- History captures: 1,429 of 1,429 hashes match before and after (read-only check `tools/history-check.py`). No restore was needed because the harness never writes there; `historical-before.zip` and `historical-hashes.json` bytes unchanged.
- Candidate: `manifest.py check` "manifest match" before and after. `git status`: 211 lines, same hash before and after, 29 lines outside `.scratch`.
- `test-results/` untouched (run 2 failure folder still present, all entries dated ≤ 16:14); `playwright-report/` untouched.
- Every run: Node v24.21.0, pnpm 9.15.5 through the pinned wrapper, `TURSO_*` names 0, no env files, fresh `.e2e/properties.db` from `e2e/database_bootstrap.ts`, port 3183 free before and after. Keep-awake 49452 not touched.
- Secret scan (`tools/secret-scan.py`, counts only): 48 diagnosis files and both redacted logs, 0 matches (`receipts/secret-scan-2.txt`). The first scan's 2 matches were the cookie regex matching its own source in my two scripts; the tightened pattern cleared them (`receipts/secret-scan-1.txt`).

## Technical reference

All commands ran in PowerShell with explicit paths; `$W` = `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-80-plain-language-shared`, `$D` = `$W/.scratch/plain-language-en-pl/evidence/84/verification-diagnosis`. `tools/run-diag.ps1` prepends the pinned pnpm wrapper, refuses to run if any `TURSO_*` name exists or port 3183 is busy, sets `E2E_PORT=3183` and `DIAG_OUTPUT_DIR`, runs `pnpm exec tsx e2e/database_bootstrap.ts`, then `pnpm exec playwright test -c $D/harness/playwright.diag.config.ts --grep <pattern> --repeat-each <n>` (n capped at 12).

| Step | Command | Exit | Result |
| --- | --- | --- | --- |
| Baseline | `pwsh -File $D/tools/state-receipt.ps1 -Label "before diagnosis (no run yet)"` | 0 | `receipts/state-0-before.txt` |
| de-1 | `run-diag.ps1 -RunName de-1 -Grep "390 in en" -RepeatEach 3` | 0 | 3 passed (55 s); `runs/de-1.log` |
| probe-1 | `run-diag.ps1 -RunName probe-1 -Grep "uncached tile\|network dropped" -RepeatEach 3` | 0 | 9 passed: A and B as predicted 3/3, C no failure 3/3 (inconclusive, see item 5); `runs/probe-1.log` |
| de-2 | `run-diag.ps1 -RunName de-2 -Grep "departure time for one day" -RepeatEach 3` | 0 | 12 passed (3.1 min); `runs/de-2.log` |
| probe-2 | `run-diag.ps1 -RunName probe-2 -Grep "uncached static file" -RepeatEach 3` | 0 | 3 passed: D as predicted 3/3; `runs/probe-2.log` |
| Analysis | `python -I $D/tools/analyze.py $D/runs/<run>`, `tools/tiles.py`, timing one-off | 0 | `runs/*-analysis.txt`, `runs/de-2-tiles.txt`, `receipts/timing-summary.txt` |
| After runs | `state-receipt.ps1 -Label "after diagnosis runs …"` | 0 | `receipts/state-1-after-runs.txt` |
| Redaction | `python -I $D/tools/redact-logs.py $W` | 0 | `receipts/redaction-receipt.txt` |
| Secret scan | `python -I $D/tools/secret-scan.py $W $D <both redacted logs>` | 1, then 0 after tightening the cookie pattern | `receipts/secret-scan-1.txt`, `receipts/secret-scan-2.txt` |
| Harness diff | `git -C $W diff --no-index e2e/departure_exception.spec.ts <harness copy>` | 1 (differences expected) | `receipts/harness-vs-original.diff` |
