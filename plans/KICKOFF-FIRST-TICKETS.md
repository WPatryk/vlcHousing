# Kickoff: Deliver the first three adjustable-trip tickets — GPT implementation

## What this prompt starts

Execute only these approved tickets, in order:
1. https://github.com/WPatryk/vlcHousing/issues/61 — Bring the working copy up to date without losing local work.
2. https://github.com/WPatryk/vlcHousing/issues/62 — Keep recorded progress when departure and arrival are set.
3. https://github.com/WPatryk/vlcHousing/issues/63 — Protect recorded progress when changing the Polish entry leg.

Read each issue's complete body, comments and native blockers before starting it. Stop the batch after these three tickets. Do not start the German route change, town picker, new day controls, hotel searches or persistent undo in this batch.

When Patryk submits this prompt to an implementation conversation, it is the execution instruction for these tickets. Within their approved scope it explicitly permits necessary application/source changes as well as tests, overriding the normal test-only restriction for these tickets. It permits branch commits/pushes, independently reviewed PRs, and merging only through the delivery gate below. It also permits completion updates on these three issues only after their actual acceptance criteria are proven. Publication of the tickets in the planning conversation did not start this batch.

Master automatically deploys when merged. A gated merge is therefore consequential; no direct push to master, manual production deployment, production database statements, remote database access, or unrelated issue changes are authorized.

The product choices and this first batch are approved. Do not repeat the interview or ask for routine implementation permission. A genuine new scope decision or an actual approval rejection still goes back to Patryk with its reason.

## Start in the right working copy

Use a new T3 conversation bound to an isolated worktree based on freshly fetched origin/master. Suggested initial branch: feat/road-trip-first-tickets. Main checkout is D:/workspace/vlcHousing/vlcHousing and must remain untouched by implementation, serving or testing.

If a launcher is used, select the worktree in T3's workspaceStrategy, with type worktree, baseRef master, startFromOrigin true and the suggested branch. Merely asking an agent to change directories does not bind its T3 workspace. This prompt does not ask the executor to launch another top-level conversation. If already bound to an isolated worktree, use it; if bound to root, establish a proper T3 worktree handoff or have the caller select an isolated worktree before any implementation. A handoff cannot move a thread already attached to a worktree.

Planning baseline was remote master 5c320d12529d121c5a4488c6495c88a70c220441. Main local master was 0b53209754cfa595c54b46e05492afc3ab4b923c and 17 commits behind. Recheck; neither is a guarantee about the current remote.

## Models and independent review

Implementation stays in the GPT family for now:
- Main coordinator/implementer: codex / gpt-6.1-sol.
- Options: reasoningEffort medium, serviceTier default.
- Use orchestrator_capabilities to confirm live IDs and descriptors. Set these options in target.options for any delegated GPT work, not only in prose. Confirm the returned provider/model/options.
- Implement sequentially in the bound worktree. Do not spawn extra implementation workers for these small, related fixes.
- If GPT encounters a genuine quota/provider failure, preserve all work and record what remains. Recheck available GPT options and resume without duplicating an active task. Do not silently switch implementation to Claude or Gemini; report if continuing would require a non-GPT implementer.

Independent review is mandatory:
- For OpenAI-only implementation, prefer claudeAgent_claude_personal / claude-opus-5-5 with effort medium, fastMode false if supported.
- If that reviewer is unavailable, use an available Google reviewer such as antigravity / gemini-3.8-flash-high, after checking the live catalog.
- A contributing implementation family cannot review its own work. Record all actual contributing families, including repairs. If independence cannot be met, preserve the completed work and report the review limitation.
- Every round uses a fresh T3 delegate_task, a distinct stable clientRequestId, and its own recorded taskId. Include the full ticket brief, original decisions, exact base/head, verification evidence, every prior finding/response and remaining objection.
- Reviewers are read-only: no edits, commits, pushes, issue changes, PR creation, watching or polling. Verify their verdict against the actual diff and check that they did not change the code.
- A reviewer that mutates the work does not establish CLEAR. Preserve and report the unexpected changes; do not silently adopt or discard them.
- Do not use t3_thread_send on a delegated child's backing thread to continue a review.

## Existing routine to follow

Use the repository's ticket-group-executor lifecycle with ponytail, TDD and cyclomatic-complexity. Read their SKILL.md files and the Matt Pocock host guidance before using shared Matt skills. Consult execute-ticket/execute-plan for useful checks, but this batch prompt overrides their old defaults where they conflict:
- Isolated worktree, not the main checkout.
- GPT implementation, separate-family review.
- New/touched functions at most complexity 10; existing higher functions must not worsen. Preserve stricter repository limits where present.
- Real local app verification with the available browser tools, not invented Chrome DevTools results.
- PRs and exact reviewed commit checks; never the old direct-master merge/push examples.
- No automatic fallback to a non-GPT implementer.
- No recurring watchdog/timer or keep-awake process is started by this batch.
- No approval pause for the already agreed ticket scope.

Speak in simple everyday words. Keep paths, commands, model settings and IDs in a separate technical-reference part of reports.

## Step 0: Orient and preserve the planning work (#61)

1. Confirm working directory, bound worktree, branch and git status; fetch origin and inspect active WPatryk-authenticated PRs and relevant tasks. Do not duplicate ongoing work.
2. Inventory existing modified/untracked work in the main checkout without altering it. Save and verify a private backup outside the checkout before any action that could replace those files. Back up only the necessary changed/planning files; exclude environment files, credentials, databases, node_modules and generated output. Record file hashes and locations without exposing secrets.
3. Read current remote AGENTS, CONTEXT and the repository issue-tracker/domain/triage docs. Preserve newer remote instructions.
4. Import only the current approved planning files into the isolated worktree:
   - plans/001-adjustable-road-trip.md
   - plans/002-road-trip-ticket-breakdown.md
   - plans/ROAD-TRIP-TICKETS.md
   - plans/road-trip-ticket-register.json
   - plans/KICKOFF-FIRST-TICKETS.md
   Import a file only if present and inspect its diff. Preserve the plain-language preference by applying its small communication instruction to the newer AGENTS version; never copy the entire stale main AGENTS or ROADMAP over current master.
5. Reconcile only the current handoff statements needed to establish that PR58 map/documents and PR59 daylight scheduling are already delivered. Preserve dated historical receipts and do not copy the full old scratch tree.
6. Create a batch-specific checklist/ledger/resume note under .scratch/adjustable-road-trip/. Keep all old roadmap ledgers intact.
7. Use a docs branch for #61. The main checkout may remain unchanged and behind; preparing a current isolated working copy with preserved drafts satisfies the safe preparation goal. Do not restore stale drafts over delivered code.
8. Record proof for #61: versions, inventory, backup verification and imported/reconciled docs. No application build/test run is required just for prose-only changes; verify links and the documentation diff, then use independent docs review and the PR gate.

Known main-checkout overlaps with remote at planning time:
- Modified: .scratch/roadmap-trip-planner/README.md; groups/GROUP-W4.md; issues/41-8-map-pocket-card-and-dossier-sync.md; AGENTS.md; ROADMAP.md.
- Untracked: .scratch/roadmap-trip-planner/IMPLEMENTATION_PROMPT_W5.md; groups/GROUP-W5.md.
Other existing drafts and this batch's plans also need preservation. Re-inventory rather than relying on this list.

Do not modify any actual household trip settings to establish the intended November dates.

## Ticket #62: Make progress affect the remaining plan

Start only after #61 is completed and its blocking relationship is cleared. Branch from current remote master, preserving previous ticket checkpoints.

Code leads to investigate, not blind edits:
- src/lib/calculators/trip_workspace.ts, especially planFromPosition/buildActivePlan/findBanner.
- src/lib/calculators/trip_replan.ts, especially construction of progress planning anchors.
- src/lib/calculators/trip_planner_input.ts, especially anchor/calendar-span validation.
- Existing related calculator, workspace, banner and E2E tests.

Reported failure: departure + arrival selected can still cause a derived day count to be supplied as a third fixed constraint. When an earlier computed arrival has a different calendar span, planning rejects the inputs and the workspace silently falls back to the base plan. Suggestions can fail similarly.

Write a focused regression first, observe its real baseline failure, then make the smallest shared correction:
- Preserve the selected pair of constraints.
- Use latest recorded position/time for the remaining plan.
- Keep actual history and completed distance intact.
- Cover all three supported pin pairs, early arrival/date boundaries, held/booked stays and daylight modes.
- Do not conceal the problem with a new catch/fallback, weaken validation, guess expected outputs or expand to the later adjustment features.

Run focused tests during development, then the full per-ticket gates and real browser journey. Record before/after behavior and evidence, obtain independent review, and deliver through the PR gate.

## Ticket #63: Protect the Polish entry leg after progress

Start only after #61 is completed. In this batch, do it after #62 is integrated so the final validation includes both safety fixes. This sequencing is the batch order, not a new GitHub blocker between #62 and #63.

Code leads:
- src/lib/actions/trip_validation.ts, assertRouteWrite and settings validation.
- src/app/actions.ts, saveTripSettingsAction.
- src/lib/routes/position.ts and route-scoped progress.
- src/components/transit/TripSettingsPanel.tsx and pending check-in state.
- Existing route-write/action/check-in tests and E2E helpers.

Reported gap: route writes and stored check-ins distinguish corridor ID but not entry leg. Changing S8/A4 to A2 can silently reuse a different distance basis.

Smallest approved behavior:
- With no progress, keep both entry legs selectable.
- With recorded progress, reject an entry-leg change with a clear explanation in the form and on the server; keep actual history unchanged.
- Locally queued check-ins also prevent a silent change in the client. The server independently protects the stored progress it can see.
- An outdated partner form cannot restore an older entry leg or corridor. Do not solve only with disabled form controls.
- Preserve existing confirmed corridor switching and its route-scoped progress restoration.
- No cross-route/entry-leg progress conversion and no automatic data rewrite.
- A schema change or wider saving-system redesign is not presumed necessary for these first tickets; if genuinely required, explain the concrete mismatch and smallest alternative before expanding scope.

Use tests that demonstrate the actual unsafe case first, including direct writes and outdated forms. Then verify locally through the real app, review and deliver.

## Environment and checks

- pnpm 9.15.5 only. Confirm the version used by nested commands; pin it with corepack/a local shim if needed. Frozen-lockfile install only when needed.
- Local SQLite only, inside the isolated checkout. E2E must use its own seeded .e2e database.
- Never read .env.prod, obtain Turso credentials, connect to remote databases or run production statements. Do not copy the main .env.local wholesale.
- Prefer deterministic local test-only authentication from the existing E2E setup. If environment values must be transferred, the only allowed named keys are APP_PIN_PATRYK, APP_PIN_MARLENA, SESSION_SECRET and CALENDAR_TOKEN, transferred privately with no output.
- Before install/seed/dev/build/verify/E2E, assert TURSO_* is unset in the test process and absent from worktree environment configuration; inspect only presence/names, never print values.
- Do not run an app/test server against the main checkout. Use an available worktree-specific port, reserving it before starting; do not collide with the route-research worktree or other tasks.
- Run typecheck explicitly: corepack pnpm@9.15.5 exec tsc --noEmit.
- During development use targeted tests for changed behavior, then pnpm verify and pnpm test:e2e for each source ticket's final gate.
- Respect normal commit hooks. No force-push, destructive reset, blanket clean, direct-master push or bypassing failed checks.
- Keep assertions grounded in known inputs/sourced facts and meaningful product failures. Capture actual outputs before pinning values where the project requires it.
- Save full logs and complexity before/after evidence under .scratch/adjustable-road-trip/evidence/<issue-number>/. Explain any pre-existing warning or unavailable tool honestly.

## Real browser proof

For changed journeys, test the actual isolated local app at 1440x900 and 390x844 in English and Polish:
- #62: check-in followed by remaining-plan/suggestion behavior for the reported pin pair.
- #63: pre-progress entry changes, blocked entry change after progress, stale form rejection and existing confirmed corridor switching.
- Zero touched console errors; measure touched controls at least 44 px.

Use T3 preview_status first, then preview_open if no automation-capable tab is attached. Use snapshots and focused interactions; respect human-controlled tabs. Follow current T3 fallback rules, quoting raw errors when a fallback is justified. A historically failed tool call is not proof of current unavailability.

Do not claim the W4 Chrome DevTools-specific item was completed unless that exact tool/check was performed. Actual iPhone/Safari and Android/Firefox full-trip acceptance belongs to the later phone ticket; do not close it with Chromium evidence.

## Review, PR and merge gate — for each ticket

1. Commit reviewable checkpoints, preserving work on quota interruption. Produce a final feature/docs commit after required checks. Use a one-sentence title and actual model attribution.
2. Push the ticket branch; verify its remote SHA matches the local candidate. Get a fresh independent CLEAR for that exact commit and scope before opening the PR.
3. Open a short PR with Summary and Test plan plus model attribution. Immediately call link_pull_request with its full URL. Do not use auto-close keywords that could close other issues.
4. Inspect existing comments. Call watch_pull_request and end the turn. T3 will wake the conversation; do not build a polling loop or watcher. Only the parent coordinator watches, never a delegated reviewer.
5. Merge only when the reviewed SHA still equals the PR head, required checks succeeded for that head, the PR is mergeable and no human review comment remains unanswered. Use gh pr merge <number> --merge --match-head-commit <reviewed SHA>. Do not enable auto-merge or self-approve.
6. If checks require a code change or master integration changes the candidate, rerun affected checks, push and obtain a fresh independent review of the new head with all prior context.
7. After merge, fetch and verify the merged result. Start the next ticket from the updated remote master in the isolated checkout. Never fast-forward the dirty main checkout as a side effect.
8. Unwatch the completed PR. Close only the corresponding batch issue after all its criteria are proven, adding links to the PR and evidence. Do not modify unrelated issues or mark unverified acceptance complete.
9. Keep the ledger current with task IDs, contributor families, branch/worktree, base, reviewed head, PR, CI result and merge commit. Before finishing PR work call list_thread_pull_requests and link any missing PR from this batch.

If automatic approval review rejects an action, try a genuinely safer authorized route. If it still cannot be completed, report the rejected action and its stated reason separately; do not claim success or request unspecified approval.

## Resume and completion

Record state on disk, not only in conversation memory. On every resume:
- Read the batch checklist/ledger and inspect the actual checkout/diff.
- Recheck active task and PR states before dispatching more work.
- Resume the first genuinely unfinished step. Preserve WIP and never duplicate active work.
- Mark a checkbox complete only after its evidence exists.

After #61–#63 are integrated:
- Run the combined typecheck, verify and isolated E2E checks on the final integrated source, recording commit and environment.
- Update only current docs affected by these fixes, with a short docs-impact note; preserve historical receipts.
- Produce a small self-contained plain-language summary.html under .scratch/adjustable-road-trip/evidence/FIRST-TICKETS/, preview it with html_preview and publish it with html_render.
- Report what changed for the traveller, test results, PR/merge links and any real remaining limits. Keep technical references separate.
- Stop. The next product task is the shorter German route ticket; later adjustments/hotels/undo remain future work. Do not infer authorization for the rest of the issue list.

## Batch checklist

- [ ] Confirm isolated T3 working copy, live model choices and no duplicate work.
- [ ] Preserve drafts and reconcile current state for #61.
- [ ] Independently review and deliver #61.
- [ ] Reproduce, fix, verify, independently review and deliver #62.
- [ ] Reproduce, fix, verify, independently review and deliver #63.
- [ ] Verify final combined source and update the evidence ledger.
- [ ] Publish the plain-language summary and hand back without starting later tickets.

