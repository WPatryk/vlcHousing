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

## Review round 2

- Task `node:delegated-task:command%3Amcp%3Add6d775d-7f97-4e6a-836e-fa1f205bb432%3Adelegate-task%3Ad12-review-2-c869783`; Claude personal Opus 5.5 medium/fastMode false, read-only. Exact reviewed head `c8697830686354861b1a400abd29e565a3691d5c`. NOT CLEAR.
- Reviewer ran 264 focused tests, a real-provider sweep of 714 position/time combinations (no feasible dark/pre-check-in/midnight-crossing blocks), on-plan and 30-km-ahead sweeps, and all-three-locked-night cases.
- Remaining blocker: an on-time night-1 hotel check-in at Nov3 21:00 stayed warning-free at 21:00/23:59, but reopening at Nov4 00:01/01:00 counted the rest until sunrise toward a 15-hour driving day and showed three false banner options. Direct after-midnight check-ins at all three hotels also reproduced it. The old consumer test incorrectly expected re-plan proposals here.
- Reproduced in red-review2.txt. Fixed elapsed/display start in buildDay to the later of the position-day start and that date's earliest-start bound, capped at the actual first drive so a valid early continuation stays intact. Schedules, recorded inputs and pins remain unchanged. Added no-false-banner tests at 21:00/23:59/00:01/01:00/05:30, all three hotels with/without bookings, and a positive elapsed-warning test for waiting after earliest start. Browser nighttime journey now asserts no banner. Green focused logs: green-review2.txt and review2-matrix.txt.
- Non-blocking no-op actualDayIndex helper removed: the search context already owns the actual date; blocks cannot cross midnight in the daylight search. Bounded block-shape search and prior precision/provider limits remain documented.
- Separate existing master defect reported by reviewer (also in warn): departure+arrival pins with actual arrival on an earlier date can cause workspace/re-plan progress to be ignored/rejected because the derived day count contradicts the pinned calendar span. No change made for that pre-existing defect; no GitHub issue created. It remains a known integration limit outside this follow-up.
- First added booked-stay matrix used incomplete row fixtures, caught by tsc-review2.txt; fixtures now use complete typed rows. Corrected typecheck/verify logs are separate; no type assertion or production contract weakening used.
- Round 3 must freshly review the new head; neither prior NOT CLEAR is an approval. All implementation remains OpenAI GPT-6.1-sol medium/default; Anthropic only reviewed.
- Corrected validation: tsc-review2-fixed.txt exit 0; verify-review2-fixed.txt exit 0 with **1135 tests in 94 files**, lint and production build. buildDay and advance remain complexity 10 (complexity-review2.json), with no new helper or suppression. Post-fix performance medians base/current: R1 7.55/9.44 ms; 1000 locked nights 124.36/132.40 ms; impossible far horizon 7.56/9.65 ms; nighttime position plus lock 2.65/4.51 ms (performance-review2.txt). Samples ran locally while the browser suite was active and include normal host noise.
- Full post-round-2 browser validation: **66 passed, 0 failed/skipped**, 4.4 minutes, exit 0 (e2e-review2.txt), including the explicit no-false-banner midnight assertion. Production logic and test sources remained unchanged during this run. Master re-fetched unchanged at the base SHA; no duplicate feature PR exists. The next final feature commit is ready for fresh exact-head review.
