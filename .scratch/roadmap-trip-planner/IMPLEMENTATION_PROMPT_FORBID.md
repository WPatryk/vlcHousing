# Implementation prompt — D12: reschedule driving into daylight (GPT first)

## Execution instruction and starting agent

When this prompt is submitted as an execution instruction, implement the deferred darkness `forbid` follow-up through tests, independent review, push, PR and the exact-head merge gate below. Production/source changes necessary for this scoped feature are authorized. No production database statements are authorized.

**The first implementation agent must be from the OpenAI GPT family.** Preferred starting selection: provider `codex`, model `gpt-6.1-sol`, `reasoningEffort: medium`, `serviceTier: default`. Confirm the live T3 catalog and actual selected settings before source edits. Do not start implementation on Claude merely because the previous ticket finished there. If a different-family coordinator launches the work, it stays read-only and starts one GPT implementation agent through T3 with the selected model/options and an isolated worktree. A GPT conversation may implement directly; unnecessary implementation subagents are not needed.

This file was prepared as a handoff only. Preparing it does not launch an agent or authorize changes to the already-merged #41.8 branch. Do not start #41.9.

## 1. Orient in a fresh worktree

- Use a new T3 conversation bound to its own worktree, branch `feat/41-forbid-daylight`, from fetched `origin/master`. Select the workspace in the T3 launch call, not by asking a launched agent to change directories. Preserve other checkouts and existing work. Do not reuse the merged #41.8 branch.
- Known baseline: #41.8 merged through PR #58 at `971aa59783edae66e417a146ac547477a18ad9b4`; its reviewed feature head was `233b30278156d719973796be37604ad9661fd2e7`. Fetch and use current master, including newer changes if present. Check WPatryk-authenticated open PRs and existing work before creating a duplicate task or PR.
- This uncommitted handoff may not exist in the new worktree. Import **only this file** from `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-41-8-map-and-dossiers/.scratch/roadmap-trip-planner/IMPLEMENTATION_PROMPT_FORBID.md`, or use the complete prompt supplied in the conversation. Commit the planning checkpoint on the new branch before source implementation. Do not copy an entire scratch tree or an old environment file.
- Read current `AGENTS.md`, `CONTEXT.md`, `.scratch/roadmap-trip-planner/README.md`, D12/D18/D25 in `groups/GROUP-W4.md`, the daylight ticket `issues/41-7-daylight-model.md`, and `docs/research/daylight-model-2026.md`. Paths under `groups/` and `issues/` are relative to `.scratch/roadmap-trip-planner/`.
- Follow ponytail, TDD and cyclomatic-complexity guidance, plus relevant UI/documentation skills. Read the Matt host `CODEX.md` before shared Matt skills. Keep implementation sequential in one worktree.
- Create a separate ledger under `.scratch/roadmap-trip-planner/evidence/41-forbid/`. Record base/head SHAs, checkpoints, actual contributing models, review task IDs, findings/responses, commands/results and unresolved limits. Preserve historical evidence from earlier tickets.

## 2. Problem and scope

The current pure planner tries daylight-safe candidate nights when a provider is supplied, but its day/block scheduling does not sufficiently adjust driving times to daylight. On the real November default trip, `warn` reports predawn starts; `forbid` can return the unchanged schedule as infeasible even though a different daylight schedule may fit. D12 deferred this rescheduling work; the astronomical provider itself is already implemented.

Implement **daylight-aware scheduling for `darkness: "forbid"`** using the existing offline `DaylightProvider`, route geometry, candidate search, limits and anchor model. Try an admissible daylight schedule before falling back to an infeasible diagnostic plan. This is a scheduling change, not another warning-only change.

Read the current implementation before selecting an algorithm. Expected touchpoints:

- `src/lib/calculators/trip_planner.ts`, `trip_planner_input.ts`, `trip_planner_time.ts`, `trip_planner_warnings.ts`, `trip_planner_types.ts`;
- `trip_workspace.ts`, `trip_replan.ts`, `route_comparison.ts`, `route_costs.ts`, `trip_settings.ts` and their callers/tests;
- `src/lib/export/trip_documents.ts`, the existing day plan, comparison/settings/re-plan surfaces and relevant translations;
- focused unit/integration/E2E coverage and current documentation.

These are investigation pointers, not a requirement to edit every file. Reuse existing modules and interfaces; no speculative framework, dependency or public API expansion.

## 3. Scheduling contract

Use the following conservative behavior as the implementation contract:

1. **Daylight boundaries:** future driving blocks start at or after sunrise at their start coordinate and finish at or before sunset at their end coordinate. Use the same catalog-polyline coordinate sampling and local-date/instant conventions as the existing warning calculation. Civil dusk is not the cutoff. This remains a modeled endpoint estimate, not a claim about terrain, weather or continuous observed light.
2. **Actually reschedule:** where pins permit, wait until sunrise, choose admissible block lengths and day endpoints, and use the existing overnight-candidate search to find a daylight schedule. Choose preferred blocks first, stretching only within existing limits when needed. Do not merely remove warnings, toggle the mode, or mark the same dark schedule feasible.
3. **Pins remain hard constraints:** preserve exactly the selected pinned pair from departure, target arrival and day count. A pinned arrival remains a deadline; earlier actual arrival is allowed subject to the existing pinned-day calendar semantics. Only derived/unpinned values may change automatically. More days are allowed only when day count is unpinned and the remaining pins permit them.
4. **Pinned departure:** keep its existing meaning as the first drive start. If a pinned departure itself requires driving before sunrise/after sunset and no admissible interpretation under the current contract exists, return infeasible rather than silently moving it or redefining it as waiting time. Do not add an automatic pin-unlocking flow.
5. **Position:** preserve the recorded check-in instant and kilometre position. It is the lower bound for future driving, not permission to drive in darkness. A re-plan may wait after that instant until a valid daylight window without rewriting the check-in or the trip's historical departure. Never schedule driving before the supplied position time.
6. **Overnights:** locked stays remain fixed by node and whole-trip night index, including repeated nights and plans starting partway through the trip. Respect existing vehicle-clearance handling. Held stops keep their current non-booking semantics and existing unreachable-held-stop fallback; they never become locked bookings automatically.
7. **Limits and breaks:** preserve block count, block duration, daily wheel-time caps, required stops/breaks, earliest-start rules and soft elapsed-day warnings. Waiting is elapsed time, not wheel time. Do not borrow unbounded driving from the next day or hide a hard-limit violation to make daylight fit.
8. **Dates and coordinates:** re-evaluate daylight for the actual scheduled local date and the relevant coordinates as starts, endpoints and nights change. Preserve timezone/DST and cross-midnight validation. Do not reuse yesterday's event or assume one sunset time for the whole route.
9. **Feasibility:** a feasible result with `forbid` and a supplied provider has no forbidden-dark driving under the existing sampling contract. If no valid schedule fits, return an explicitly infeasible diagnostic result with coherent anchors and applicable warnings. Do not move pins, bookings or recorded progress to force success. Avoid presenting a bounded-search failure as a mathematical proof that no possible route schedule exists.
10. **Other modes:** preserve `warn` and `ignore` schedules and behavior. `ignore` must not call the provider. Preserve the existing no-provider contract: absence of a provider is not evidence of daylight compliance. Do not introduce a global implicit provider into unrelated pure callers.
11. **Determinism and cost:** keep the engine pure, deterministic and bounded. Use explicit inputs; no clock, network, randomness or minute-by-minute unbounded search. Measure any search-cost regression on the existing larger-route/locked-stay cases and keep evidence. Prefer the smallest correct extension of the current search.

Do not hardcode the default November trip's newly captured schedule as the implementation. Tests must also cover small independent routes/daylight windows where the available time has a known explanation.

## 4. Integration and saved-state invariants

- The workspace, comparison cards, re-plan proposals and existing emergency dossier must consume the corrected plan with their existing explicit daylight provider. Keep the map's whole-trip night numbering and its preservation of pan/zoom/popups when the drawing data has not changed.
- Preserve D18: an option requiring a locked stay to be unlocked is never applied; moving the pinned target arrival needs explicit confirmation through the existing flow. A proposal that cannot meet the present pins is not a one-tap feasible plan.
- Preserve route-scoped progress, route-change confirmation and stale-write guards from #41.11. Do not delete/reproject check-ins when a route changes.
- **Keep `computeSavedTrip` daylight-free for persistence.** Do not make saving settings depend on daylight feasibility, change the database schema, or silently rewrite stored anchors. Existing saved scheduled arrival/slack and daylight-aware itinerary arrival may differ; preserve their separate, clear labels. Derived daylight schedules feed the existing planning/cost/document consumers without pretending saved columns were recomputed with daylight.
- Reflect a changed number of planned nights in the existing active-plan cost consumers. Unknown French tolls remain incomplete; an expense estimate remains labelled and does not become a verified quote.
- Documents still read the current saved trip when opened; exported PDFs remain snapshots to regenerate. Preserve the compact four-panel pocket card and the existing detailed emergency dossier. Do not add a document type or custom offline snapshot.
- Reuse existing EN/PL warnings and infeasible-state presentation where possible. Add only the labels/explanations needed for users to understand waiting or an impossible pinned plan. Keep internal search modes/counters out of the UI.

Outside scope: new route data or toll/legal research, navigation/rerouting, alternative-route overlays, tile downloads/provider changes, service-worker changes, schema/migration/seed rewrites, pet-panel or household-pet changes, #41.9, and a global planner rewrite.

## 5. Tests first and acceptance evidence

Use the agreed public seams: `planTrip`, active-plan/re-plan/comparison/document builders and the existing Road Trip UI. Add a failing test for each changed behavior before its implementation; run/capture actual results before pinning new numeric expectations. Expectations must be independently meaningful, not values generated by the test's own mock or recalculated by copying the implementation.

Required regression matrix:

- feasible predawn case shifts an unpinned start or waits after a check-in, with no future forbidden-dark block;
- feasible sunset-limited case shortens/rearranges driving and chooses valid nights when necessary;
- a case needing a different candidate night/backtracking rather than only delaying every start;
- all three pinned pairs, a pinned departure in darkness, an impossible arrival/day horizon, and exact sunrise/sunset boundary instants;
- a position recorded at night, a mid-trip re-plan, repeated locked nights, whole-trip night numbering and an unreachable locked stay;
- changing daylight by date/location, timezone/DST behavior, provider errors/invalid instants and no-provider behavior;
- unchanged `warn` golden schedules and warnings; `ignore` never calls daylight;
- all catalog routes and both entry legs through representative integration coverage, without exhaustive brittle snapshots;
- agreement of relevant workspace/comparison/re-plan/dossier plans, and the separate saved-vs-itinerary arrival meanings;
- existing route confirmation, stale-write rejection and apply/undo protections remain covered;
- bounded search/performance on representative long and constrained cases.

The previous real-provider default-R1 predawn warnings were captured at km 647.2, 1409.1 and 2151, with 3, 21 and 29 minutes before sunrise. These explain the existing bug; they are not expected output for the new `forbid` schedule. Keep the existing `warn` expectations where unchanged, and capture/pin the new forbid outcome only after running it.

Record complexity before editing. New/touched functions must stay <=10; existing over-limit functions must not worsen. Split responsibilities only when needed; follow the rule of three and avoid extracting speculative APIs. Preserve normal git hooks and checkpoint commits; no force-push, rebasing or squashing away evidence.

Validation: `corepack pnpm@9.15.5 exec tsc --noEmit`, `pnpm verify`, and `pnpm test:e2e`, with complete logs in the new evidence folder. Read the actual final totals; do not copy the #41.8 baseline counts (1094 unit tests / 64 browser tests) as new results.

Run the real local app at 1440x900 and 390x844 in EN/PL. Verify a successful daylight-only plan, impossible pinned plan, mid-trip waiting, overnight/booking states, comparisons, re-plan gates and document reopening/print readability. Assert zero console/page errors on touched journeys and measure touched controls >=44 x44 CSS px. Keep normal E2E output in `test-results`; explicitly opt in when refreshing committed evidence.

Prefer T3 `preview_status` / `preview_open` / snapshot/interactions. Re-check current capabilities. Follow the prescribed fallback after actual actionable failures; record exact errors and actual tools used. Historical preview snapshot timeouts do not prove today's browser is unavailable. W4's Chrome DevTools-specific item remains open unless that exact verification is performed. The outstanding master-dossier PDF visual inspection is a separate evidence gap: inspect it if possible and report the outcome, never claim the old CSS assertion was a visual check.

## 6. Local environment and production boundary

- Main checkout `D:/workspace/vlcHousing/vlcHousing` is read-only. Never use its server or database for tests. Do not read `.env.prod`, acquire Turso credentials, connect to remote databases or execute production statements.
- If local auth settings are needed, privately copy only `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET`, `CALENDAR_TOKEN` from the main environment into the new worktree. Never print their values or copy the full environment. Assert `TURSO_*` is unset in the shell and absent from worktree env files before install/seed/dev/build/verify/E2E. Seed only worktree-local SQLite; E2E uses its isolated database lifecycle.
- Use pnpm 9.15.5, including a PATH shim for nested commands; prove the version and install with the frozen lockfile if required. Use port 3007 and `E2E_PORT=3007`, after checking it is not owned by another task. Report local Node versus CI Node versions honestly. No billable live-model evaluations or new scheduled watchdogs.

## 7. Independent review, quota fallback and delivery

Start with GPT as specified above and keep that family while it works. On a real quota/provider failure, preserve WIP/checkpoints and evidence before any fallback. Confirm the live catalog before selecting an available Claude personal fallback, then Gemini if needed; record the actual models/options and contributing families. Continue in the same task worktree without duplicate live workers. Do not switch merely to save time.

Independent review is required. Use a fresh T3 `delegate_task` for each round, a distinct `clientRequestId` stable on retry, the full original brief, every prior finding/response/unresolved objection, exact base/head and evidence. Reviewers edit nothing, create no PR and do not watch/poll. OpenAI-only implementation is reviewed by Claude personal (preferred `claude-opus-5-5`, effort medium; Gemini if unavailable). If Anthropic also contributes implementation, use an independent Google reviewer. Select provider/model/options from the live catalog and verify the returned selection. A prior round's CLEAR does not cover a changed head.

Use `gh` authenticated as WPatryk, obtaining `GH_TOKEN` privately through `gh auth token --user WPatryk`. Do not create/edit issues, touch unrelated PRs, direct-push master, force-push, self-approve or enable auto-merge.

1. Update current docs and the scoped evidence/checklist; do not rewrite historical evidence. Record D12's delivered semantics and remaining limits in the daylight research doc, relevant ticket/roadmap, AGENTS/CONTEXT/README as appropriate. Do not create an invented GitHub issue number for this follow-up.
2. Commit/push the validated feature branch; retain WIP checkpoints. Final feature commit: `feat(trip): reschedule forbidden-dark driving into daylight`, with actual model attribution. Obtain independent CLEAR on the exact final head and verify local/origin SHAs match and tracked scope is clean.
3. Open a PR against master only after CLEAR. Body: short Summary + Test plan + actual model/review attribution; no Closes directive. Register immediately with `link_pull_request`, confirm `list_thread_pull_requests`, inspect existing comments, call `watch_pull_request` and END THE TURN. Use delegated completion notifications and the PR watch, not polling workers. If watch fails, inspect through WPatryk-authenticated `gh` and re-watch only while still waiting.
4. Merge only when the reviewed SHA still equals the PR head, all required checks pass on that head, the PR is mergeable and no human comment remains unanswered. If no checks are marked required, require every configured CI/deployment check to pass. Use `gh pr merge <number> --merge --match-head-commit <exact-reviewed-sha>`.
5. If master changes or conflicts require integrating it, merge master into the feature branch, rerun affected validation and obtain a fresh independent delta review. Never force-push. Delete only this remote feature branch separately after merge; retain the local worktree/branch. Unwatch the PR, verify fetched master contains the reviewed head and record the merge SHA.
6. Keep the original main checkout and its coordinator files untouched. Record final review/PR/merge receipts without quietly changing the reviewed head; distinguish committed implementation evidence from local orchestration receipts. Report behavior, test/CI results, actual models/review rounds and remaining evidence gaps. Stop after D12; do not start #41.9.

Start with orientation and a small failing daylight-rescheduling regression, then carry this scoped feature through the delivery gate.
