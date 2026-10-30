# Adjustable trip: first-ticket ledger

## Scope and delivery

Only issues #61, #62 and #63, sequentially. [Kickoff](../../plans/KICKOFF-FIRST-TICKETS.md) controls the work and merge gates. Each ticket needs an exact-commit independent CLEAR, PR checks and a guarded merge. Main checkout stays unchanged.

## Technical references

- Main: `D:/workspace/vlcHousing/vlcHousing`, local `0b53209754cfa595c54b46e05492afc3ab4b923c`.
- Fetched remote baseline: `5c320d12529d121c5a4488c6495c88a70c220441` (17 commits ahead).
- Bound worktree: `C:/Users/wiecz/.t3/worktrees/vlcHousing/docs-61-preserve-trip-planning`.
- #61 branch: `docs/61-preserve-trip-planning`.
- Private backup: `D:/workspace/vlcHousing/backups/first-tickets-20261030-0746`; 30 verified files, manifest copied into [evidence](evidence/61/backup-manifest.json).
- Implementation family: OpenAI only, `codex / gpt-6.1-sol`, `reasoningEffort=medium`, `serviceTier=default`.
- Independent reviewer selection: `claudeAgent_claude_personal / claude-opus-5-5`, `effort=medium`, `fastMode=false`; confirmed available in the live catalog.
- Node `v24.21.0`; Corepack pnpm `9.15.5`.

## Ticket state

| Ticket | State | Review task / reviewed head | PR / CI / merge |
| --- | --- | --- | --- |
| #61 | Delivered and closed | Round 3 CLEAR, `2cb0139` | [PR #72](https://github.com/WPatryk/vlcHousing/pull/72), 3/3 checks, merge `7be7f75` |
| #62 | Delivered and closed | Round2 CLEAR `a26a494` | [PR #73](https://github.com/WPatryk/vlcHousing/pull/73),3/3checks,merge`8454aff` |
| #63 | Local tests and verification | Review pending | Not opened |

## Evidence and transitions

- 2026-10-30: inventoried every modified/untracked main file before changes; backed up and verified all 30 by SHA-256. No environment files, databases, dependencies or generated output copied. Main unchanged.
- Fetched origin; switched existing GitHub authentication to WPatryk. No open PRs and no other active project tasks. Read all three issue bodies/comments/native blockers: #61 unblocked, #62/#63 blocked by #61.
- Established T3-bound isolated worktree at current remote master without running setup. Imported only the five approved planning files from verified backup.
- Preserved newer AGENTS and historical receipts; restored only the communication preference and clarified delivered PR #58/#59 in current handoffs. Agreed November dates remain planning choices; no trip settings were written.
- #61 is documentation only: check links, imported hashes, diff and read-only review; no application build/test run needed. Source-ticket and combined gates remain outstanding.

## Independent review round 1

- Candidate: `3d3e96dd22ed8e3df315d0599c02075c24e4af51`, remote SHA verified.
- Task: `node:delegated-task:command%3Amcp%3A40cc79cf-8dd1-44d7-9487-2e91fc5732e6%3Adelegate-task%3Afirst-tickets-61-review-1-3d3e96d`.
- Claude personal Opus 5.5, medium, fastMode false: **NOT CLEAR**. Reviewer read-only behavior verified: unchanged HEAD, clean status, all main/backup hashes match.
- Finding: current ROADMAP intro still listed map and daylight work as next. Accepted; corrected only that sentence on the newer remote version. Historical ledger and imported trailing whitespace accepted by reviewer; retained.
- No application tests needed for this documentation-only repair. Diff inspected; no source/data/settings changes. Round 2 must review the full scope and this response on the new pushed head.

## Independent review round 2

- Candidate: `f1ac19314f7b6753b7bfee93175a42e092408c80`, local/remote identical; clean status after review.
- Task: `node:delegated-task:command%3Amcp%3A40cc79cf-8dd1-44d7-9487-2e91fc5732e6%3Adelegate-task%3Afirst-tickets-61-review-2-f1ac193`.
- Same independent Claude selection: **NOT CLEAR**. Intro repaired, but ROADMAP #41.7 status/description still said D12 remained deferred. Accepted and corrected that row, retaining original PR #47 merge link and validation receipt.
- Also clarified the adjacent #41.6 historical deferral as since delivered in PR #59. Searched current AGENTS, ROADMAP, old README/RESUME and daylight ticket for remaining conflicting status claims; current notes now agree. Old ledgers and dated evidence remain untouched.
- Documentation-only delta checked with git diff --check; no runtime changes or application test run.

## #61 delivered; #62 started

- Round 3 task `node:delegated-task:command%3Amcp%3A40cc79cf-8dd1-44d7-9487-2e91fc5732e6%3Adelegate-task%3Afirst-tickets-61-review-3-2cb0139`: **CLEAR**, read-only, exact reviewed local/remote/PR head `2cb01398e828a3edafcac87b41b8985d924b9b81`.
- PR [#72](https://github.com/WPatryk/vlcHousing/pull/72), linked and watched by parent. All 3 checks passed; CI run `41023746215`. Mergeable/CLEAN, no human review or inline comments. Guarded merge completed as `7be7f759190fc28d449294f0551d4702502c9dc2` on 2026-10-30; fetched and verified candidate ancestor of origin/master. Unwatched; #61 closed with evidence links.
- #62/#63 native open blocker counts confirmed zero. #62 branch `fix/62-progress-pinned-anchors` from current remote master `7be7f759190fc28d449294f0551d4702502c9dc2`, same bound isolated worktree. Root remains untouched.
- #62 test boundaries: public buildActivePlan, suggestReplans/findBanner and actual check-in/workspace browser flow, as approved in kickoff. Focused regression first, then all pin pairs/date boundaries/stays/daylight. No routine approval pause.
- No worktree environment configs apart from .env.local.example; process TURSO_* absent. Frozen install started with Corepack pnpm 9.15.5; local nested-command shim also prints 9.15.5.
- #62 red: workspace returned isFromPosition=false despite valid 1,000 km progress; suggestions threw INVALID_ANCHORS (derived 4 days versus 6 calendar days). Logs red-workspace.txt/red-replan.txt.
- Minimal correction: share selectedTripAnchors across saved-trip calculation, workspace and suggestions (three existing callers); progress plans use selected pins, with no new catch or relaxed engine validation. Free-arrival diagnostic still uses departure + days explicitly.
- Arrival + days now preserves its existing early-final-start permission instead of imposing a derived departure as a third pin. This legitimately reorders the default delay proposals; captured actual output in capture-default.txt, and the existing E2E selects the reachable Mulhouse stay by its text rather than assuming the extend_today kind ranks first.
- Focused public-interface tests: progress after midnight for all 3 pairs, later-date target, all daylight modes with booked/held nights, and latest-time suggestion matrix pass. Unit verify 1,145/94 passed before final three suggestion cases were added; build passed. Initial explicit tsc passed; later concurrent tsc/dev startup hit missing regenerated .next types (TS6053), so rerun sequentially after dev server stops.
- Frozen install exit0: optional transitive better-sqlite3 prebuild unavailable on Node24/Windows and missing Visual Studio; LibSQL app/test dependency works, actual tests and build pass. Existing Next lint deprecation and unrelated image/hook warnings retained in full logs.
- Focused E2E session24642 on reserved port3026, private seeded .e2e DB; no other running app on3000–3050 at reservation. Inspect completion before starting another server. T3 preview status/open successful (blank URL call required omitting URL; about:blank was rejected as an invalid URL), tab tab_1_cef03187-2776-44ef-84d4-b7510d523a54 ready for later manual proof.

## #62 verification notes

- Both real baseline failures are saved before fixes. Shared anchor selection has three concrete callers; no schema, route, data or validation change.
- Additional suggestion matrix covers all pin pairs after midnight; 23 suggestion tests pass. Latest sequential typecheck passed (tsc-final.txt).
- First focused browser run: 11 existing journeys passed, new case timed out because Dresden is outside the initial next-three checkpoints. Fixed test flow to tap Wrocław before Dresden, matching existing journeys; no product workaround or timeout change.
- Full isolated E2E started in session75272 on freshly reserved port3026 (no other app collision). E2E uses its own fresh seeded .e2e database. Wait for this run before any manual server or build in the same working copy.
- Complexity tool results: planFromPosition 7 → 6; contextFor 5 → 5; runPlan 7 → 7; computeSavedTrip 6 → 3; shared selectedTripAnchors 4 (replaces replan selector 4 and workspace selector). All changed functions ≤10; no repository ESLint complexity threshold is configured. Detailed JSON saved, including ESLint legacy-config warnings.
- Full isolated browser gate: **67 passed**, no failed/skipped, 4.8 minutes (e2e-full.txt), including the corrected new progress regression and mobile/offline journeys.
- T3 preview navigation opened the local app, but inspection failed twice on the same step: "Preview automation snapshot timed out after 15000ms." Applied documented fallback, quoted raw error to user, used installed Playwright Chromium against the same isolated local server (no second concurrent server).
- Actual browser proof: recorded Wrocław then Dresden with departure+arrival selected and a later arrival date; latest km647 and remaining plan/suggestions survived reload. English/Polish at1440x900 and390x844; every measured touched control ≥44px; zero console/page errors. Reproducible browser-proof.mts, output,4screenshots and measurements saved. No DevTools-specific or physical-phone acceptance claimed.
- Manual server stopped only after checking the listener's process parent belongs to this worktree. Final pnpm verify now runs sequentially after the server stops; explicit typecheck follows build to avoid generated-type races.
- Final #62 gates passed on the candidate tree: verify-final.txt exit0, 1,148 unit tests/94files/build; sequential tsc-final.txt exit0; full E2E67passed; real browser4views and ≥44px controls/zero console errors. Preparing final commit and independent review.

## #62 independent review round 1

- Exact head `09e5cc9827d2288b6c5e0caa153c561a8e65dcfb`; task `node:delegated-task:command%3Amcp%3A40cc79cf-8dd1-44d7-9487-2e91fc5732e6%3Adelegate-task%3Afirst-tickets-62-review-1-09e5cc9`.
- Claude personal Opus5.5 medium/fastMode false: **NOT CLEAR**, read-only (HEAD/local/remote unchanged and clean status).
- Reviewer confirmed root-cause fix, selector behavior, all three selected pairs, untouched validation/fallbacks, booked/held constraints, new tests failing on base and complete consumer wiring.
- Finding1 accepted: old held-stop test only excluded extend_today, which was absent from both unheld/held top3 after legitimate ranking change. Replaced it with a positive unheld Mulhouse suggestion assertion and negative held Mulhouse assertion at pinned night2/nodefr-mulhouse. Renamed default banner test to stretched-driving behavior and asserted BLOCK_STRETCHED. All36 workspace tests pass (review1-test-fix.txt).
- Finding2 accepted as a visible product decision: delayed default Wrocław position Nov4 10:00/373.7km now meets target with final day06:04→15:00, slack0/on_track; topNürnberg suggestion finalstart04:10. Existing early-final-day permission under arrival+days, with daylight warnings/forbid constraints retained. Captured actual outputs in review1-default-delay.json and disclosed in evidence README.
- Asked user asynchronously whether to allow early final-day starts with on-track status or keep usual start/behind. Required answer pending; do not open PR or assume consent. Independent reviewer requested explicit choice before next review. All remaining authorized test/doc repairs completed while waiting.
- Minor finding3: midnight matrices protect position/time but need not fail on original extra-anchor bug; separate Nov8 regressions already do, and reviewer judged coverage acceptable. No duplicate tests added.
- Application source is unchanged since reviewed candidate; only tests/docs/evidence repaired. Prior full gates remain source evidence; focused repaired test passes. Run affected lint/type checks and commit checkpoint, then wait for choice before dependent source changes/fresh review.
- User decision received 2026-10-30: "Allow early starts and show on track." Preserve arrival+days early-final-start behavior, zero-slack/on-track status and existing daylight warnings/forbid constraints. No source delta needed. Added captured06:04/slack0 assertions to the renamed stretched-block banner test; this also protects the approved visible behavior. Round1 findings1/2 now addressed; minor3 needs no redundant test.

## #62 delivered; #63 in progress

- #62 round2 task `node:delegated-task:command%3Amcp%3Af3a6d3ef-d618-429e-9566-0dd12cffd09c%3Adelegate-task%3Afirst-tickets-62-review-2-a26a494`: **CLEAR** exacthead `a26a4940baadb2457a00b7671bd9ab7371f1b1b0`, read-only/65tests rerun. User's early-start/on-track decision recorded.
- PR [#73](https://github.com/WPatryk/vlcHousing/pull/73) linked/watched. All3checks passed on exact reviewed head (CI run41041500105), CLEAN/MERGEABLE, botcommentonly/no human or inline reviews. Guarded merge `8454affe343b026c906b5b150ea8c2f5c386714e`, fetched/verified reviewedancestor, unwatched and closed62 with evidence links.
- #63 fullbody/comments read, nativeblockers0. Branch `fix/63-protect-entry-leg` from fresh origin/master8454aff in boundworktree; no extra implementationworker. All contributions OpenAI only.
- #63 regression boundaries: real saveTripSettingsAction with isolated localSQLite, settings/corridor/replan UI writers and actualbrowserjourneys. Red first: an origincheck-in (0km is recordedprogress) followed by entryswitch with confirmation was accepted; red-entry-write.txt proves success:true vs expectedfalse. Initial setup was corrected to sign its own partner session and use the sourced0km origin instead of a rounded town distance; no guessed expected value retained.
- Small correction: guard compares both stored corridor+entry to writer's expected selection, blocks entrychange if any stored check-in exists (including legacy or othercorridor), retains current-route/legacy progress confirmation for corridorchanges. Existing transaction used; no schema/datarewrite. All3writers carry expectedEntryLeg.
- Client reads durable outbox at submit and applies same guard before networkwrite; queued-entry regression failed first (actioncalled) in red-queued-entry.txt, passesafter. Server rechecks storedprogress independently. Specific EN/PL formcopy forblockedentry; stale selection explanation coversentry too. No disabled-control-only fix.
- Focused28tests across4files passed; coverage includes directwrites, staleentryformsbeforeprogress, both preprogress entrydirections, legacy/othercorridorprogress, confirmedcorridorrestoration, queuedlocalclient and bilingualservererrors. Existingrouteswitch/replan tests retained and adapted requiredcontract metadata.
- Complexitybefore/after captured: assertRouteWrite5→8; settingssubmit8→8; other touchedcallbacks remainwithin10. No current stricter ESLintrule. Next: realbrowserregressions/finalgates/review.
- #63 final source gates: pnpm9.15.5 verify exit0, 1,154 unit tests/94files/build; tsc-final.txt exit0 afterbuild, changed-filelintpassed. Existing Nextlint/image/hookwarnings only.
- Focusedbrowserrun session6172 completed14passed/0failed1.7min, all3newentrycasesplus11existingroadtripjourneys. Fullsuite session27441 nowrunning againstfreshisolated.e2e DB on reserved3026. Do notstart manualserver/build until itstops.
- Updated current AGENTS guardmetadata/progressrules and two existing glossarydefinitions through domain-modeling; no newterms/ADR/schema introduced, historicalreceipts unchanged. Source changes are within preapproved63scope; no newproductdecision needed.
- #63 full isolated E2E gate passed70tests/0failed/0skipped4.6min; loge2e-full.txt. Source unchanged since verify1154/build/tsc.
- FreshT3browserattempt: prioragent-ownedtableftuntouched; openedown tab2, inspection twicefailedsame raw"Preview automation snapshot timed out after15000ms". QuotederrorandusedpermittedPlaywrightfallback; evidencecaptured.
- Actualbrowser4views EN/PL1440x900/390x844 repeated preprogressentrychanges, stalepartnerformrejection, queued+storedcheckinblock, sync, confirmedcorridorswitch/back/restored225km. Alltouchedmeasuredcontrols≥44px andzeroconsole/pageerrors acrossbothpartners. Four clearblockedform screenshotsinspected; longphoneformcaptureframing correctedwithcapture-blocked.mts. NoDevTools-specific/physicalphoneacceptanceclaim.
- Manualserverstoppedafterverifiedownership; explicitsequentialtsc-final.txt exit0. Finalsourcecandidatepreparingcommit/push then independentreadonlyreview.
