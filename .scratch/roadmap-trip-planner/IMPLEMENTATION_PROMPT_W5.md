# Implementation prompt — W5 #41.8: correct map and documents (GPT first)

## Mission and authority

The user confirmed the reduced scope after grilling and then instructed: "prepare an implementation prompt, let it run on the gpt family first, new convo". This is the subsequent execution instruction referenced by GROUP-W5. Execute #41.8 through implementation, tests, independent review, branch push, PR and the exact-head merge gate below. It supersedes the earlier planning-only pause for this ticket. No production database statements are authorized.

Work in the isolated worktree bound to this NEW T3 conversation. Implement sequentially in one worktree. You may implement directly; do not create unnecessary implementation subagents. An independent review task is required. Keep the original main checkout untouched.

## Step 0 — orient and import the approved planning documents

Main checkout (READ ONLY): `D:/workspace/vlcHousing/vlcHousing`.
The launch starts from committed master `0b53209754cfa595c54b46e05492afc3ab4b923c` on `feat/41-8-map-and-dossiers`. Uncommitted planning changes are not automatically copied into worktrees.

1. Confirm your working directory, branch, git status and base, fetch origin, and inspect WPatryk-authenticated open PRs. Preserve existing work; never duplicate an active task/PR. If master advanced, integrate it before implementing.
2. Before using the old committed ticket, copy ONLY the following approved files from the main checkout into the corresponding paths in YOUR worktree:
   - `.scratch/roadmap-trip-planner/issues/41-8-map-pocket-card-and-dossier-sync.md`
   - `.scratch/roadmap-trip-planner/groups/GROUP-W5.md`
   - `.scratch/roadmap-trip-planner/IMPLEMENTATION_PROMPT_W5.md`
   - `.scratch/roadmap-trip-planner/README.md`
   - `AGENTS.md`
   - `ROADMAP.md`
   These contain the reduced scope. Do not copy the entire scratch tree, old coordinator ledgers or secrets. Review imported diffs and commit a planning checkpoint on your feature branch before source implementation. Mark this execution instruction as superseding the plan's earlier planning-only state.
3. Read the revised ticket and GROUP-W5 in full, current AGENTS, CONTEXT, relevant route research, and main checkout `groups/W3-worker-contract.md` as a reference. This prompt overrides old W3/W4 ownership and model restrictions: #41.8 owns map/workspace props, documents, relevant translations and root-doc synchronization. No schema changes.
4. Use a W5-specific ledger under `.scratch/roadmap-trip-planner/evidence/41-8/`. Do not replace the previous thread's ledger. Record checkpoints, review task IDs, SHAs, evidence and open questions.

## Approved scope — complete contract

- Map shows ONLY the active composed catalog route, including selected Polish entry leg; borders, last recorded active-route position and overnight stops with locked/held/suggested distinctions. No check-in means no invented position.
- Existing route cards retain all route switching. Preserve #41.11 route confirmation, route-scoped progress and stale-write guards. Switching updates the map without reload. No overlays, map route selection, continuous GPS or navigation.
- Interactive map controls >=44 x 44 px at 390 px; attribution visible and readable. Preserve PL/EN behavior.
- Existing folding pocket card stays compact: active-route countries/emergency information, equipment and toll/vignette notes, booked hotel contacts. Detailed day plan, addresses and booking references belong in the EXISTING emergency dossier. No new document type.
- Only locked stays appear as bookings. Held/suggested itinerary entries must retain their actual status. Missing/unverified details remain labelled. Unknown tolls stay incomplete, never zero; estimated budgets are not verified quotes.
- R3 includes applicable Swiss vignette notes and sourced CH emergency information; non-Swiss routes do not show Swiss-only requirements. Source from catalog/research and verify missing facts against primary sources; never invent emergency/legal facts or prices.
- Documents read the CURRENT SAVED trip when opened, including distinct departure, target arrival and scheduled arrival. Reopen after saved route/equipment/booking changes to get new data. Exported PDFs are snapshots that must be regenerated.
- Pet panels, household data and all pet features stay unchanged.
- Migrate remaining runtime consumers from old Route A shims, then delete unused helpers/obsolete tests: inspect `ROUTE_A_WAYPOINTS`, `ROUTE_A_CORRIDOR_COORDS`, `getDefaultCheckpoints`, `calculateRouteACosts`. Preserve Valencia neighbourhood/housing consumers; separate their data module only when needed to remove old route data.
- Preserve historical fixture signatures, seed/migration records, historical evidence and legitimate catalog place names. The old blanket place-name grep AC is withdrawn; test runtime behavior/data flow instead. No database or migration changes.

Explicitly OUT: offline tile downloading/prefetch, new offline snapshots/readiness features, tile-provider migration, installed-app requirements, removing/expanding existing service-worker behavior, navigation/rerouting, alternative-route overlays, map route switching, darkness forbid rescheduling and #41.9. Google Maps handles navigation and offline maps. The old two-delivery offline proposal is withdrawn; deliver this reduced ticket only.

## Environment and quality

- Never read `.env.prod`, acquire Turso credentials, connect to remote DBs or run production statements. Main `.env.local` contains production connection settings: copy privately ONLY APP_PIN_PATRYK, APP_PIN_MARLENA, SESSION_SECRET, CALENDAR_TOKEN into your worktree `.env.local`; never print values. Assert TURSO_* is unset in shell and absent from worktree env before install/seed/dev/build/verify/E2E. Main checkout must never be used as a server or database test target.
- pnpm9.15.5 only; use a PATH shim for nested commands and prove its version. Install frozen lockfile if needed. Seed only your worktree local SQLite. Use port3007 and E2E_PORT=3007. No billable model evals.
- Follow ponytail, TDD, cyclomatic-complexity and relevant UI/documentation skills. Read the Matt host CODEX.md before shared Matt skills. Tests first for changed logic; meaningful regression tests, no tautological expectations or guessed facts. Reuse existing route-switch flow/tests. No speculative abstractions/dependencies.
- Record complexity bases. New/touched functions <=10; existing over-limit functions must not worsen.
- Normal hooks; WIP checkpoints then final `feat(#41.8): sync active route map and documents`, actual model attribution. Never force-push/rebase/squash away checkpoints. Preserve WIP on quota failure.
- Verify: typecheck with `corepack pnpm@9.15.5 exec tsc --noEmit`, pnpm verify, pnpm test:e2e. Save full logs under evidence/41-8, redact secrets from logs. Local Node24 vs CI20 differences must be stated honestly.
- Real local app: 1440x900 and390x844, EN/PL, route/entry changes, position, booking states, missing data, document reopen and print readability, existing rejection paths, zero console errors and measured44px touched controls. Prefer T3 preview status/open/snapshot/interactions. Follow browser fallback rules; old T3 snapshots timed out twice and separate DevTools tools were absent, but re-check current capabilities. Record actual tools and failures; never silently close W4's open Chrome DevTools-specific AC.
- Write docs-impact for root docs, affected docs/modules/ticket. Update current docs, not historical evidence. Tick only proven ACs; record all unresolved limitations.

## GPT first, independent review and fallback

Coordinator/implementer starts on codex / gpt-6.1-sol, reasoningEffort medium, serviceTier default. This is the user's preferred starting family. Confirm live catalog before any provider change.

Use a fresh T3 delegate_task for independent review: OpenAI-only implementation -> claudeAgent_claude_personal / claude-opus-5-5, effort medium; Gemini if Claude unavailable. Reviewers edit nothing, create no PR and never watch/poll. If implementation later includes Anthropic contributions, use independent Google review. Fresh task/clientRequestId per round, stable on retry, with full original brief plus every prior finding/response/unresolved objection and exact base/head/evidence.

If GPT hits a real quota/provider failure, preserve WIP. Continue in the same worktree with Claude personal Sonnet5.5 medium, then Gemini if needed, recording contributing families and adjusting reviewer independence. No duplicate live workers. Do not switch just to save time.

## Delivery gate

Use gh as WPatryk (obtain GH_TOKEN privately via gh auth token --user WPatryk). No issue edits, other PR changes or non-batch branch deletion. Never direct-push master, force-push, self-approve or enable auto-merge.

After required checks, commit/push the feature branch; verify origin SHA equals reviewed local head and scope is clean. Obtain independent CLEAR before opening the PR. PR body: short Summary + Test plan + model attribution; no Closes directive. Register immediately with link_pull_request, confirm list_thread_pull_requests, inspect existing comments, watch_pull_request and END THE TURN. T3 wakes you; no polling watcher. If host watch fails, check directly with WPatryk-authenticated gh; re-watch only if still waiting.

Merge ONLY if exact reviewed SHA equals PR head, all required CI green on that head, mergeable, and no unanswered human comment. Command: gh pr merge <n> --merge --match-head-commit <sha>. Delete only the remote batch branch separately (local worktree keeps it). Unwatch and verify master state. If master changed/conflicts arise, merge it into the branch, rerun affected checks and get a fresh independent delta review; never force-push.

Do not change the original main checkout to pull master; report the merge SHA and leave its coordinator files intact. Keep this thread bound to its worktree. Update W5 evidence/checklist accurately; preview/render any requested HTML report before publication. Report results, PR/merge SHA, review families/rounds and remaining facts. Stop after #41.8; do not start forbid or #41.9.

No new scheduled watchdog is requested. Use delegated completion notifications and PR watches. The old W4 watchdog remains disabled.

Start Step0 now, then implement the reduced approved scope without repeating the interview.
