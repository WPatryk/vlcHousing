# Execute the next adjustable-trip batch: #64, #65, #66

## Authorization and stopping point

Patryk has asked to take the next tasks from the approved implementation roadmap, prepare this prompt under the current implementation doctrine, and start them in a new conversation.

Execute ONLY WPatryk/vlcHousing issues #64, #65 and #66, sequentially in that order:
1. https://github.com/WPatryk/vlcHousing/issues/64 — Use the researched shorter German motorway connection.
2. https://github.com/WPatryk/vlcHousing/issues/65 — Record our location by selecting a town on the route.
3. https://github.com/WPatryk/vlcHousing/issues/66 — Save a complete trip change safely for both partners.

This execution instruction explicitly permits necessary application/source changes, tests, local additive schema changes if actually needed by these tickets, branch commits/pushes, independently reviewed PRs and gated merges. It overrides the standing test-only default within this scope. Master merges auto-deploy. No direct-master push, manual production deployment, remote/production database access, production statements, or unrelated issue changes are authorized. Close only the corresponding issue after its acceptance criteria are proven. No routine permission pause for this approved work.

Stop after these three tickets and the final combined checks/report. Do not start #67–#71, day-specific driving or start-time controls, hotel-search redesign, persistent undo, pet-feature gating, Italy, or separate R1B realignment. This prompt does not ask you to launch another conversation.

## Start and sources

The launcher binds you to a NEW isolated T3 worktree based on freshly fetched origin/master, initial branch feat/64-shorter-german-route. Use that bound working copy. Never implement, serve, test, update, reset or clean the original main checkout D:/workspace/vlcHousing/vlcHousing. Do not disturb other worktrees.

Read this prompt completely, current AGENTS.md, CONTEXT.md, docs/agents/issue-tracker.md, domain.md and triage-labels.md in manageable chunks. Read plans/001-adjustable-road-trip.md and plans/002-road-trip-ticket-breakdown.md plus each issue's COMPLETE live body, comments and native blockers. GitHub is the live status source; publication-time plan statements that no work has started are historical.

Use ticket-group-executor with ponytail, TDD and cyclomatic-complexity; read their SKILL.md files and C:/Users/wiecz/.local/share/mattpocock-skills/CODEX.md before shared Matt skills. Apply execute-plan/execute-ticket checks where useful. This batch overrides old direct-master examples, old model fallback defaults, and routine test-seam permission pauses. Use domain-modeling/writing-for-agents only where needed for glossary/instruction changes.

Operational reference: plans/KICKOFF-FIRST-TICKETS.md contains the established routine. Its review, environment, browser, preservation and resume rules carry forward, but its #61–#63 execution scope/stop is superseded ONLY for this newly authorized #64–#66 batch. Do not rerun or reopen completed tickets.

Check actual bound path/branch/status; fetch origin, verify WPatryk gh authentication and active tasks/PRs before doing work. Avoid duplicate active work. Read the latest source rather than assuming the baseline below is current.

Create a separate batch directory .scratch/adjustable-road-trip-next/ with CHECKLIST.md, LEDGER.md, RESUME.md and evidence/64,65,66,FINAL. Save this full prompt there as the active group prompt before implementation. On every resume, inspect status/diff and these records, then continue the first genuinely unfinished item. Mark boxes only after proof exists. Preserve WIP and commit resumable checkpoints; never reset away work. Record exact commands, environments, source SHAs, contributors, review task IDs/verdicts, PR heads/checks/merge commits and honest limits.

## Delivered baseline — preserve

#61–#63 are CLOSED, through merged PRs #72, #73, #74.
Last integrated source verified here: 15483cf5695236e48de2fbb376a31030f8337a02.
Final combined checks: explicit typecheck, pnpm verify with 1,154 unit tests in 94 files plus build, and 70 isolated Playwright tests. These are receipts, not substitutes for your new checks.

Prior completion notes/evidence live in the previous isolated worktree:
C:/Users/wiecz/.t3/worktrees/vlcHousing/docs-61-preserve-trip-planning/.scratch/adjustable-road-trip/
Its local docs-only checkpoint is 13cccad422a315ee6da99776c09b4f8d47904804 on docs/61-63-final-evidence. Do not cherry-pick that entire checkpoint or alter the completed batch. You may read it for context.

The main checkout remains at 0b53209754cfa595c54b46e05492afc3ab4b923c with 30 original modified/untracked drafts. All are privately backed up and SHA256 verified at D:/workspace/vlcHousing/backups/first-tickets-20261030-0746/manifest.json. Preserve both. Do not copy stale main AGENTS/ROADMAP, scratch trees, dependencies, DBs or environment files into the new checkout.

#62 now sends only the selected anchor pair to saved/active/replan calculations. Preserve all three pin pairs, latest position/time, held/booked nights and daylight. Patryk explicitly APPROVED early final-day starts and showing "on track" if recovery is possible: the tested default delay yields 06:04 final-day departure, slack 0; a suggestion can start 04:10. Do not ask this again or silently change the existing rule.

#63 requires expectedRouteId AND expectedEntryLeg, rejects stale writes, rejects entry-leg changes with ANY stored check-in (also legacy/other-corridor rows), and blocks client entry changes while local check-ins are queued. Confirmed corridor switches and restoration of corridor progress stay supported. Preserve these guards in every new writer. No check-in deletion, projection rewrite or automatic booking release.

PR #58 map/document sync and PR #59 daylight rescheduling are already delivered. Keep historical receipts intact and update only current affected guidance.

## Models

Implement in GPT only: codex / gpt-6.1-sol, reasoningEffort medium, serviceTier default. Confirm live IDs/options through orchestrator_capabilities. Use one sequential coordinator/implementer; no additional implementation workers. No silent non-GPT fallback on quota failure: save state, check available GPT options and report any real inability to continue.

Independent review is mandatory for each ticket, across a family that did not contribute implementation or repairs. Prefer claudeAgent_claude_personal / claude-opus-5-5, target.options {effort:"medium",fastMode:false}, if supported by the live catalog. Google reviewer is allowed if Claude is unavailable; check actual IDs. Track contributing families.

Use a FRESH T3 delegate_task for EVERY review round, with unique stable clientRequestId and recorded taskId; never send another round to the backing childThreadId. Include full ticket brief, original decisions, exact base/candidate SHA, complete verification, all prior findings/responses and unresolved objections. Reviewer is strictly read-only: no edits, commits, pushes, PR/issue mutations, servers, watching or polling. Require exact-SHA CLEAR; check actual diff and unchanged HEAD/status before/after. A mutating reviewer does not establish independence.

## #64 — researched A72 connection

Start with the complete live acceptance criteria. The saved research worktree is:
D:/workspace/vlcHousing/worktrees/route-catalog-reeval
branch feat/route-catalog-reeval, inspected clean head a3c872b.
Read docs/research/route-reeval-2026-10.md and .scratch/roadmap-trip-planner/evidence/route-reeval/ there, including raw routing responses/tools. It was checked clean by the launcher; verify again, read only, do not reset or use it as your implementation checkout. Reuse/copy only needed reviewed evidence into your new worktree, with provenance; do not merge the stale research branch wholesale.

Validate A72 Chemnitz–Hof for appropriate S8 compositions; the saved report estimates Dresden–Nürnberg 303.2 km versus 345.3 km via Hermsdorf, about 42.1 km / half an hour less. These are research findings to verify, not arbitrary expected values. Both engines use OSM; disclose their shared data basis. Reuse raw responses first; refresh only evidence genuinely needed. If live technical research is necessary, use primary authoritative sources and cite them.

Preserve route IDs, R1 + PL_S8_A4 default and A2 joining behavior. Cover all four corridors × both entry legs, geometry/connected composition, distances, time, map, cost, active day plan and reopened documents. Unknown tolls remain unknown. Do not independently realign R1B beyond the common approved S8 A72 substitution, add Italy, or scale distances to imitate Google. The reported Dijon rounding artefact is relevant only if it affects actual measurement; avoid unrelated changes.

First add meaningful tests grounded in saved sourced facts and demonstrate baseline failures. Keep old geometry/branch available as a recovery reference until validation passes. Explicitly test existing town/GPS/odometer check-ins, including positions in/beyond the changed section, queued records, held stops and locked hotels. Do not silently reinterpret old cumulative kilometres or mutate history to make tests pass. Demonstrate the smallest compatible behavior; if existing bookings become unreachable or a genuine product decision is required, stop that dependent change, present concrete evidence and seek a decision before merge. Do not release a real booking automatically or inspect household DBs to establish compatibility.

## #65 — known-town check-ins

After #64 is integrated, branch from updated origin/master. Use known towns on the ACTIVE COMPOSED route; no arbitrary typed text, geocoding API or continuous tracking. Show enough distance/spacing context to explain precision. Searching/selecting changes nothing until explicit "We're here" confirmation. Clearly distinguish actual location from a future stopping town.

Reuse existing server action, route/entry capture and durable offline check-in queue, keeping GPS/odometer and queue reconciliation/replay. Test both partners, refresh, remaining distance/planning, active-route filtering, invalid/unselected input, stale selection after route change, keyboard navigation, EN/PL, mobile and >=44px controls. A confirmed check-in must survive reload and reach the other partner; a selection must not advance progress. Keep the #63 protections and route restoration intact.

## #66 — atomic complete saves and stale-plan protection

After #65 is integrated, branch from updated origin/master. Preserve the complete issue scope: existing apply/settings journey, calculations, saved settings AND related held stops as one complete change, honest errors, reload and partner visibility. Demonstrate failure/interruption and competing partner edits against real isolated SQLite. A failed save leaves the prior settings and hotel details intact; no best-effort rollback masquerading as atomic saving.

Use the smallest reliable transaction and outdated-screen detection design supported by actual callers. Existing expected route/entry checks alone do not detect competing same-route plan edits. Reject stale partner/direct writes with a plain explanation and reload path. Make every affected existing writer carry the required precondition; no optional bypass or hidden last-write-wins path.

Preserve bookings, held-stop distinctions, route/entry guards, selected anchors, current position and explicit acceptance before moving desired arrival. Internet is required for schedule/stay changes: no offline queue or success claim; existing offline check-ins remain unchanged. Do not build future day-rule controls or persistent undo now. Any schema additions must be additive and local-tested; production DB commands remain unauthorized.

## Tests and environment — each source ticket

Use tests first: observe real red baseline, make smallest fix, run focused tests, then final gates. Assertions need plausible real failure modes and pinned/sourced external expectations. Do not invent numbers, merely assert your setup, or weaken expectations after a ranking change without testing the actual intent. Capture observed outputs when needed, inspect why, then pin them. Rule of three for abstractions; new/touched function complexity <=10 without worsening existing higher complexity. Record complexity evidence.

pnpm 9.15.5 only (including nested commands); Node was 24.21.0, verify actual. Frozen-lockfile install if needed. No npm/yarn. Before install/seed/dev/build/verify/E2E assert TURSO_* process variables are unset and absent from worktree environment config, checking presence/names without printing values. Never read .env.prod, obtain credentials or access remote DBs. Do not copy root .env.local wholesale. Prefer existing deterministic E2E-only auth and isolated .e2e SQLite; permitted private auth-key transfer only if truly needed as in the prior kickoff.

Reserve an available worktree-specific port before serving; do not collide with route research or other tasks. Never run app/tests against the dirty main DB. Keep ownership records and stop only your processes.

Required final checks per source ticket:
- corepack pnpm@9.15.5 exec tsc --noEmit (explicit, sequential with build/dev-generated types)
- pnpm verify (lint, full unit suite, production build)
- pnpm test:e2e (existing isolated seeded DB)
Save complete logs, before/after proof and docs-impact notes. Respect hooks and failed checks; no force push, destructive reset/clean or bypass. Do not fix unrelated pre-existing warnings.

Actual browser proof for changed journeys at 1440x900 and 390x844, EN and PL, >=44px touched controls, zero touched console/page errors. Use T3 preview_status then preview_open, snapshots and focused interactions; respect human-owned tabs. Past T3 timeouts are not current unavailability. Retry actionable errors. Only switch after current documented fallback conditions, quoting raw errors. The previous batch legitimately used standalone Chromium after two identical snapshot timeouts; do not claim Chrome DevTools or actual Safari/Firefox acceptance without doing it. Physical phone acceptance remains #71.

## Exact-head delivery gate — one ticket at a time

1. Complete required checks; commit reviewable candidate with one-sentence message and accurate model attribution. Push ticket branch; verify remote SHA equals local candidate.
2. Obtain fresh read-only independent CLEAR for THAT exact pushed SHA before opening PR. Fix findings, rerun affected checks and request a new full-context round for every changed candidate.
3. Open short Summary + Test plan PR with model attribution. No auto-close keywords for other issues. Immediately link_pull_request(full URL).
4. Inspect comments, call watch_pull_request and END TURN. T3 wakes on changes. No polling loops, homegrown watchers or timers. Reviewers never watch.
5. On wake inspect every item. Merge only if PR head equals CLEAR head, all required checks passed on that head, mergeable, and no unanswered human review comments. Use gh pr merge <number> --merge --match-head-commit <reviewed SHA>. No self-approval or auto-merge.
6. If candidate changes (including integration repairs), rerun affected gates, push and obtain fresh independent CLEAR. Fetch/verify merged result, unwatch completed PR, update ONLY corresponding proven issue, ledger and resume.
7. Start next ticket from updated origin/master in your isolated checkout. Never update dirty main as a side effect. Before finishing, list_thread_pull_requests and link any missing batch PRs.

## Completion checklist

- [ ] Read actual state/instructions/issue briefs; confirm models, new isolation and no duplicate work.
- [ ] Reuse research; reproduce, implement, verify, independently review and deliver #64.
- [ ] Test first, implement, verify, independently review and deliver #65.
- [ ] Test first, implement, verify, independently review and deliver #66.
- [ ] Run final combined explicit typecheck, verify and isolated E2E on final integrated source.
- [ ] Update current docs only; preserve original main/backup/research and historical receipts.
- [ ] Produce small self-contained summary.html under this batch evidence/FINAL, test via html_preview and publish html_render, plus SUMMARY.md and COMPLETE resume.
- [ ] Unwatch completed PRs, stop owned servers, report actual limits and stop after #66.

Explain progress in plain everyday words. Keep commands, paths, models and IDs in a separate technical-reference part. Give frequent short useful updates. Record unavailable tools and unresolved limits honestly; never claim broader production/phone acceptance. Ask only for genuinely new decisions, including booking incompatibility, with concrete evidence. No recurring timer or automatic continuation beyond this batch.

