# D12 execution ledger

- Base / fetched master: `971aa59783edae66e417a146ac547477a18ad9b4` (2026-10-26).
- Planning checkpoint: `7a434ea`; imported only IMPLEMENTATION_PROMPT_FORBID.md from the prior worktree.
- Implementer: codex / gpt-6.1-sol, reasoningEffort medium, serviceTier default; confirmed live T3 catalog and inherited selection before source edits.
- WPatryk authenticated; no open PRs at orientation; branch feat/41-forbid-daylight clean initially.
- Node v24.21.0 locally; CI Node 20. pnpm 9.15.5 confirmed. Frozen install exit 0; optional better-sqlite3 native build failed (no Visual Studio); app uses libsql.
- TURSO_* absent from process; worktree has only .env.local.example; port 3007 free. Main checkout untouched.
- Agreed seams: planTrip, active/re-plan/comparison/document builders, Road Trip UI (execution brief).
- Skills read: ponytail, TDD, cyclomatic-complexity; Matt host CODEX.md and TDD references.

## Checkpoints / validation

Planning checkpoint committed before source changes. Red logs cover real predawn, block endpoint alternatives/night position, fractional sunrise, elapsed waiting, midnight safety, infeasible apply gate and EN/PL UI explanations. The initial broad verify passed 1105 tests and built successfully; later additions require final validation.

Implementation uses the existing overnight DFS/BFS, adding sunrise waits and at most three partitions per candidate (equal, front-loaded, back-loaded) per existing preferred/stretched mode. Pinned dark departures remain diagnostic/infeasible; position can wait overnight. A shifted first drive uses its actual date, without changing historical anchors. Provider defects propagate. No schema, seed, route data, service worker, map or pet changes.

The real default R1 capture is feasible with four dates, three hotel nights, arrival 14:50:26.296 CET and 9 minutes of slack. Saved arrival remains 14:22 and target remains 15:00. All four catalog routes with both entries pass representative daylight coverage.

Timing medians across five runs: R1 baseline 8.49 ms / current 7.85 ms; 1000 booked nights 108.96 / 112.19 ms; impossible pinned departure with year-9999 deadline 8.07 / 10.64 ms. Full samples in performance.txt. To rerun performance.ts.txt, copy it to performance.ts and materialize the baseline planner beside the current module using git show at the base SHA; remove both temporary files afterwards. Timings are local samples, not a global speed guarantee.

T3 preview_status was unavailable initially; preview_open succeeded. Navigation succeeded once the E2E server was listening. Two preview_snapshot calls both returned exactly `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` Switched to the repository Playwright browser workflow after those failures. The initial chrome-error page was before server startup, not treated as proof of unavailable browser. Chrome DevTools-specific W4 verification remains open.

Privately copied only four permitted auth variables from main .env.local into worktree .env.local. Rechecked no TURSO_* in process or worktree files before install/seed/checks. Main checkout stayed read-only. Local SQLite seeded; E2E uses .e2e/properties.db. Untracked .scratch/pnpm9 shim pins nested pnpm to 9.15.5 and is excluded from commits.

Independent review, final validation and delivery remain pending.

## Review round 1

- Task `node:delegated-task:command%3Amcp%3Add6d775d-7f97-4e6a-836e-fa1f205bb432%3Adelegate-task%3Ad12-review-1-4b1a706`.
- Claude personal / claude-opus-5-5, effort medium, fastMode false, verified returned selection. Read-only; no implementation by Anthropic.
- Reviewed checkpoint `4b1a7068f85bfad680ee3840b4d20dfa6968a73f` versus base. NOT CLEAR: (1) 23:00 position plus next-night lock missed a valid next-day plan; (2) a 16:59 check-in could not wait for tomorrow although a 17:00 check-in could; (3) overnight waiting generated a false DAY_TOO_LONG/banner and previous-day wheel time was charged to tomorrow's cap.
- All three reproduced in red-review1.txt and fixed in green-review1.txt (255 focused tests). Search now tries the original date, then a next-date position context inside each dark-free mode; it cannot skip a booked current night. Original input/check-in remains intact. Elapsed warnings start from the new driving date's earliest-start bound; same-day waiting still counts. Re-plan caps add recorded wheel time only on the check-in date. This supersedes the earlier red/green elapsed expectation, which the reviewer correctly challenged.
- Additional implementer regressions: overnight earliest-start floor and progress before a sunrise-derived departure (red/green-earliest and early-progress logs).
- Non-blocking findings: fractional provider precision can appear in option targets and minute-only UI clocks; retained precise engine instants, existing minute UI formatting. Vault lacked an explicit provider: reproduced five daylight nights versus three saved-plan nights (vault-capture.txt), fixed through the existing component seam (red/green-vault). Sunrise-after-sunset/wrong-date output is conservatively infeasible rather than a special provider error. The three-partition search remains intentionally bounded, documented as non-exhaustive.
- Review gaps: reviewer did not inspect PDFs, performance or run full checks. Implementer rendered the new EN dossier PDF (one A4 page) using pypdfium2/Pillow and visually inspected it: four day panels, readable saved/target/itinerary arrival labels, no clipping. The old master-binder PDF gap is still separate and pending inspection.

First broad browser attempt: 53 passed, 2 failed, 10 skipped. The new dossier-opening test needed an interactive-settings readiness check; failure leaked forbid into the following serial suite. Guaranteed local E2E cleanup now restores settings even on failure. A focused re-run passed that journey plus all 11 transit journeys, but the added nighttime test selected Dresden before it was among the three offered checkpoints; it now records Wrocław first. These are test corrections, not hidden retries or a green final claim.

## Final validation and limits

- `corepack pnpm@9.15.5 exec tsc --noEmit`: exit 0, tsc-final.txt.
- `pnpm verify`: **1126 tests in 94 files**, lint and production build passed, exit 0 (verify-final.txt); only the two pre-existing lint warnings remain (property image and neighbourhood-map effect).
- `E2E_PORT=3007 pnpm test:e2e` via PowerShell environment and pinned PATH shim: **66 passed, 0 failed, 0 skipped**, 4.6 minutes, exit 0 (e2e-review1.txt). The run used final production logic, including all review fixes, plus both new browser tests. No source edits occurred during this green run; a later unit-only hotel-cost assertion was added before the final verify.
- EN/PL, 1440×900 and 390×844: successful daylight plan, waiting explanations, direct dossier/current-state content, >=44×44 CSS px settings controls and zero console/page errors in touched journeys. Nighttime progress/reload, locked/held/suggested bookings, comparison switches, apply/undo/confirmation/stale-write and mobile offline journeys pass through the new and existing browser suites. Normal results stay in test-results; the focused visual run explicitly used D12_BROWSER_EVIDENCE=1.
- T3 preview fallback and exact timeout errors are above. Actual browser tool: repository Playwright Chromium. W4's specifically requested Chrome DevTools pass remains open.
- Direct EN and PL emergency PDFs were rendered and visually inspected (one A4 page, readable, no clipping). The current master-binder preview PDF was separately generated by the existing browser journey, copied into this ticket's evidence and rendered: **left-edge text is clipped and a blank second page is emitted**. See master-dossier.pdf and both rendered pages. The existing CSS transform assertion passes but does not establish print readability. This separate pre-existing print defect remains unresolved; no master-preview/CSS changes are part of D12.
- Updated five-run performance medians (performance-review1.txt): real R1 9.27 / 9.65 ms (base/current); 1000 locked nights 135.36 / 124.44 ms; impossible far-horizon departure 7.37 / 10.74 ms; nighttime position with a locked next night 1.93 / 3.90 ms, improving from infeasible to feasible. These are bounded local measurements, not mathematical completeness or benchmark guarantees.
- Precision stays exact in engine/proposal instants; clock labels retain the existing minute display. Malformed instant/provider exceptions reject; semantically contradictory event ordering is conservatively infeasible, without a new provider protocol. No exhaustive partition search, global provider, production data access, schema, migration, route data, service-worker, map lifecycle or pet changes.
- Final exact-head review, push/PR/watch/merge receipts will be local orchestration receipts after the final implementation commit, so recording delivery does not silently alter the reviewed SHA. Round 1 was NOT CLEAR; no prior CLEAR covers a changed head.
