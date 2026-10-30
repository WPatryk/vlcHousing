<!-- Provenance: copied verbatim from D:/workspace/vlcHousing/vlcHousing/plans/KICKOFF-NEXT-BATCH-66-70.md (uncommitted in main checkout) on 2026-10-30 -->
# Execute the adjustable-trip batch #66–#70 — unattended, overnight

Prepared 30 October 2026 at Patryk's request. Patryk decided:
- Run #66–#70 in order in one batch.
- Merges, issue closing and everything else the delivery needs are pre-approved for all five tickets.
- The run must work **without Patryk** from launch to finish, overnight. Nothing in this prompt waits for him.
- Keep the PC awake while the run works (keep-pc-awake skill) and put the PC to sleep when it is finished.
- GPT builds. If GPT runs out of usage, Claude continues building and Gemini becomes the independent checker.

## 1. Authorization (pre-approved, no pauses)

Execute ONLY these WPatryk/vlcHousing issues, strictly one after another (each is a native blocker of the next):

1. https://github.com/WPatryk/vlcHousing/issues/66 — Save a complete trip change safely for both partners.
2. https://github.com/WPatryk/vlcHousing/issues/67 — Change today's driving allowance and recalculate the remaining trip.
3. https://github.com/WPatryk/vlcHousing/issues/68 — Choose a different departure time for an individual day.
4. https://github.com/WPatryk/vlcHousing/issues/69 — Choose tonight's stopping town and search for a hotel.
5. https://github.com/WPatryk/vlcHousing/issues/70 — Restore the previous plan after reopening the app.

APPROVED FOR THIS RUN, for every one of these tickets, without asking:
- Application/source changes, tests, docs, and local additive schema changes the tickets need. This overrides the standing test-only default.
- Branch commits and pushes; opening PRs; merging them through the exact-head gate in section 9 (merging auto-deploys to production, including the additive startup migration on Turso; that deploy is approved).
- Closing #66–#70 once their acceptance is proven, with completion comments linking the PR and evidence.
- Starting and stopping the keep-awake process and putting the PC to sleep at the end (section 3).
- Committing the batch records and updating current docs (`AGENTS.md` trip section, `CONTEXT.md` terms, the batch folder).

NOT approved (no exceptions, also not "to unblock"): direct pushes to master, force pushes, manual production deployments, reading `.env.prod`, Turso credentials or any remote/production database access or statements, changes to unrelated issues/PRs, editing the household's real trip data, starting #71 or anything outside the five tickets (pet gating #41.9, Italy, R1B realignment, arbitrary-town routing, hotel APIs, plan history).

## 2. Unattended operating rules

Patryk is asleep or away. Never end a turn with a question, never wait for an answer, never request approval. When something would normally go to Patryk, apply these rules, record the choice in `LEDGER.md` under "Decisions for Patryk to review" and continue:

- **Product ambiguity:** choose the most conservative option that keeps existing data, check-ins and bookings unchanged and stays inside the ticket's written acceptance criteria. Prefer the smaller feature over the bigger one.
- **A real booking or held stop would become unreachable or be reinterpreted:** never release, rewrite or reinterpret it. Keep the old behaviour for affected trips (as #64 did) and record it.
- **An acceptance criterion is genuinely impossible without breaking a protection in section 5:** keep the protection, deliver the rest, mark that criterion "not met" on the issue with the reason, leave the issue OPEN, and stop the batch at this ticket (later tickets depend on it).
- **A tool is unavailable** (preview, browser, reviewer, model): use the documented fallback, quote the raw error in the evidence, continue.
- **Failure budget:** the same gate (tests, CI, review) failing 3 times in a row for the same reason = a systemic problem. Stop the batch at the last merged ticket and go to section 3's finish sequence. Do not churn.
- **Review deadlock:** at most 4 review rounds per ticket. If the reviewer still does not give CLEAR, one additional round by the other non-contributing family decides. Without a CLEAR, do not merge; stop the batch and finish.
- **Flaky checks:** rerun a failed CI job once. A second failure is a real failure to diagnose.
- **Travel cut-off:** departure is 3 November 2026 around noon. Do **not merge anything after 3 November 2026 06:00 Europe/Warsaw**: a deploy must not change the app while the family is driving. At the cut-off, stop at the last merged ticket and finish.
- Each merged ticket is live and usable on its own. Always stop at a merged ticket boundary, never with master half-delivered.
- Keep everything resumable on disk (section 4) so a later resume does not need this conversation's memory.

## 3. Keep the PC awake, then sleep (do this FIRST and LAST)

**Start (before anything else, in the very first tool step):**
Read `C:/Users/wiecz/.claude/skills/keep-pc-awake/SKILL.md`, then launch its engine detached so it survives the turn ending:

```powershell
$p = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile','-File','C:/Users/wiecz/.claude/skills/keep-pc-awake/keep-awake.ps1','-DurationMinutes','2880','-IntervalSeconds','60','-Label','vlc-66-70'
$p.Id
```

The 48-hour cap (2880 min) is a safety net so the PC cannot be held awake forever if this run dies. Record the PID and start time in `RESUME.md` (create the batch folder first if needed, or record it right after section 4's setup). At every ticket boundary and on every resume, check `Get-Process -Id <PID>`. If it is gone while work remains, relaunch it the same way and record the new PID.

**Finish sequence (run once, whether the batch completed, stopped at the cut-off or stopped on a failure):**
1. Make sure the final report (section 10) is written, committed/merged where applicable and published with `html_render`; unwatch every batch PR; stop your servers and dev processes.
2. `Stop-Process -Id <keep-awake PID>` and confirm it is gone.
3. Launch the detached sleep helper below. It waits 10 minutes and puts the PC to sleep only if nobody has touched the keyboard or mouse in that time, so it never sleeps the PC under a person who is using it:

```powershell
$cmd = @'
Start-Sleep -Seconds 600
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class Idle { [StructLayout(LayoutKind.Sequential)] public struct L { public uint s; public uint t; }
[DllImport("user32.dll")] static extern bool GetLastInputInfo(ref L l);
public static uint Ms() { var l = new L(); l.s = (uint)Marshal.SizeOf(l); GetLastInputInfo(ref l); return (uint)Environment.TickCount - l.t; } }
"@
if ([Idle]::Ms() -ge 540000) { Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Application]::SetSuspendState('Suspend', $false, $false) | Out-Null }
'@
$enc = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd))
Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile','-EncodedCommand',$enc
```

(Use `-EncodedCommand` exactly as shown; passing the multi-line script with `-Command` breaks its quoting. The idle check was dry-run on this PC on 30 October without the suspend call.)

4. Write one last line in `RESUME.md` ("finished; keep-awake stopped; sleep helper launched at <time>") and end the turn. Do not start anything after that.

While a turn is ended waiting for a PR watch or a delegated task, the keep-awake process keeps running; that is intended.

## 4. Start, workspace and records

Launch: a new T3 conversation bound to a NEW isolated worktree from freshly fetched origin/master, initial branch `feat/66-atomic-trip-saves`, runtime mode full-access. Use that bound copy for everything. Never implement, serve, test, update, reset or clean the main checkout `D:/workspace/vlcHousing/vlcHousing` (intentionally behind, with preserved uncommitted drafts). Do not touch other worktrees (including `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-64-shorter-german-route` and `D:/workspace/vlcHousing/worktrees/route-catalog-reeval`). The shared stash list holds unrelated old work; never apply or drop it.

Orientation (after starting keep-awake):
- Check the bound path/branch/status; fetch origin; verify WPatryk `gh` auth; check open PRs and active T3 tasks. If someone else is already working on #66, do not duplicate it: record that, and go to the finish sequence.
- Read this prompt fully; current `AGENTS.md`, `CONTEXT.md`, `docs/agents/issue-tracker.md`, `docs/agents/domain.md`, `docs/agents/triage-labels.md`; and each ticket's COMPLETE live body, comments and native blockers when you reach it. GitHub is the live status source.
- Read read-only from the main checkout (they are uncommitted there): `D:/workspace/vlcHousing/vlcHousing/plans/001-adjustable-road-trip.md`, `002-road-trip-ticket-breakdown.md`, this file. Copy into the batch folder with provenance if you need them committed. Never edit the main checkout.
- Skills: ticket-group-executor with ponytail, TDD and cyclomatic-complexity (read their SKILL.md files and `C:/Users/wiecz/.local/share/mattpocock-skills/CODEX.md` before shared Matt skills); domain-modeling/writing-for-agents only for glossary/instruction edits. New terms (day-specific driving allowance, departure exception, tentative vs booked stay, previous plan) belong in `CONTEXT.md`.
- Operational references, read-only: `D:/workspace/vlcHousing/vlcHousing/plans/KICKOFF-FIRST-TICKETS.md` and `.scratch/adjustable-road-trip-next/ACTIVE-GROUP-PROMPT.md` on master. Their review/environment/browser/resume rules carry forward. Their scope, stopping points, "ask Patryk" steps and "no keep-awake process" rule are superseded by this prompt.

Records: create `.scratch/adjustable-road-trip-final/` with `ACTIVE-GROUP-PROMPT.md` (this full prompt), `CHECKLIST.md`, `LEDGER.md` (including the "Decisions for Patryk to review" section), `RESUME.md` (including keep-awake PID) and `evidence/66`…`70`, `FINAL`. Reuse the previous batch's `assert-local.ps1` guard and pinned pnpm shim if they still fit (copy with provenance). On every resume: check the keep-awake PID, read these records, inspect status/diff, recheck tasks/PRs, then continue the first genuinely unfinished item. Tick boxes only once proof exists. Commit resumable checkpoints; never reset work away.

Post a short plain-language progress line at every phase boundary (ticket start, red baseline, gates passed, review verdict, PR opened, merged).

## 5. Delivered baseline — preserve

#61–#65 are closed through merged PRs #72–#76. Last verified master `85797f776f83c6107a07bde1456751e2a959a97a`; master CI run 41119438549: 1,208 unit tests in 99 files, lint, audit, build and 77/77 Playwright, no retries. Receipts only; run your own checks.

Every new writer and screen keeps:
- **#62:** plans/suggestions use only the selected anchor pair plus the latest recorded position/time. Early final-day starts with "on track" are APPROVED (default delay gives a 06:04 final-day start, slack 0; a suggestion may start 04:10). Do not change this rule.
- **#63:** writes carry `expectedRouteId` and `expectedEntryLeg`; stale writes rejected; entry-leg changes rejected when ANY check-in is stored (also legacy/other-corridor rows) and blocked on the client while check-ins are queued. Confirmed corridor switches and per-corridor progress restoration still work. No check-in deletion, projection rewrite or automatic booking release.
- **#64:** S8 trips use A72 between Dresden and Nuremberg; `upgradeTripConnectionAction` adopts A72 only for unreviewed empty trips; trips with progress, queued check-ins, held/booked stays or an explicit Hermsdorf choice keep Hermsdorf. Writers carry `expectedConnection`. The upgrade writer must be in the #66 writer inventory.
- **#65:** town check-ins use the existing offline check-in queue; picking a town alone never advances progress.
- Held stops are suggested rows, never bookings; locked stays are never released automatically; unreachable held stops drop automatically (D23); moving the pinned arrival needs confirmation in the UI; `requiresUnlock` is never applied (D18); measured vehicle height filters low-clearance proposals (D22/D24).
- `computeSavedTrip` stays daylight-free (so `darkness: forbid` cannot block saving); workspace plans use the daylight provider.
- Household pet data and pet services stay. Animals do not ride in the car.
- Google Maps handles navigation; no custom offline maps or alternative-route overlays.
- Do not change the household's real trip settings; use isolated test data for 3 November ~12:00 departure / 6 November ~15:00 arrival scenarios.

**Known limit to record, not fix:** #65 was finished by Claude after GPT ran out of usage; the merged ledger ends before any independent-review receipt. Record whether PR #76 shows an independent review. Do not redo #65.

## 6. Models — coordinator, builder, reviewer

The **coordinator** is this conversation: `claudeAgent_claude_personal` / `claude-opus-5-5` (effort medium). It orients, plans, runs gates, inspects diffs, commits candidate checkpoints, opens PRs, merges and keeps records. It does **not** write application or test code itself. That keeps it independent and means a builder's usage limit cannot stop the whole run.

The **builder** is a delegated T3 task working in the coordinator's bound worktree (`delegate_task` WITHOUT `isolation`, so it edits this checkout). Only one builder task at a time, one ticket (or one repair round) per task:
- Default: `codex` / `gpt-6.1-sol`, `target.options {reasoningEffort:"medium", serviceTier:"default"}`. Confirm with `orchestrator_capabilities` and check the returned provider/model/options.
- If a GPT task fails for usage/quota/provider reasons: checkpoint-commit what exists, record it, and re-delegate the same remaining work to `claudeAgent_claude_personal` / `claude-opus-5-5` `{effort:"medium", fastMode:false}`, with the full brief and current state. No waiting. GPT may be used again later if it becomes available.
- Builder prompts include the full ticket brief, sections 2, 5 and 8a of this prompt, the test/environment rules (section 8), the exact current base, all previous batch `HANDOFF.md` files (section 8a), what is already done, and "never commit to master, never push, never merge, never touch the main checkout, never ask questions; report results and stop". The coordinator commits and pushes after checking the diff.
- Wait for builder completion through T3 task notifications or occasional `task_status`. No tight polling loops. Retain every `taskId` and use a distinct stable `clientRequestId` per task.

The **reviewer** must come from a family that contributed no code to that ticket (including repairs):
- Only GPT built: `claudeAgent_claude_personal` / `claude-opus-5-5` `{effort:"medium", fastMode:false}`. (The coordinator does not write code, so a separate Claude reviewer task stays independent.) Fallback: `antigravity` / `gemini-4-argon-high`.
- Claude built anything in the ticket: `antigravity` / `gemini-4-argon-high`. If unavailable, no merge for that ticket; stop and finish.
- Every round is a FRESH `delegate_task` with a unique stable `clientRequestId` and recorded `taskId`; never send a later round to a `childThreadId`. Include the full ticket brief, sections 2 and 5, the exact base and candidate SHA, complete verification, every prior finding/response and unresolved objection. Reviewers are strictly read-only (no edits, commits, pushes, PR/issue changes, servers, watching or polling). Require an exact-SHA CLEAR; check the actual diff and an unchanged HEAD/status before and after. A reviewer that changes anything does not count.

Record every contributing family per ticket in the ledger, commit messages and PR bodies.

## 7. The tickets

### #66 — complete saves and protection against outdated screens
Branch `feat/66-atomic-trip-saves` from current origin/master.

Current gap: `src/components/transit/replan_persistence.ts#persistTransition` saves settings (`saveTripSettingsAction`), then calls `cancelOvernightStayAction` / `upsertOvernightStayAction` one by one from the client, so a failure partway leaves a half-saved plan. Route/entry/connection checks do not detect a competing same-route edit by the other partner.

Code leads (investigate first): `src/app/actions.ts` (`saveTripSettingsAction`, `upsertOvernightStayAction`, `lockOvernightStayAction`, `cancelOvernightStayAction`, `upgradeTripConnectionAction`, `saveSetupCoreAction`, `updateRelocationProfileAction` arrival mirror), `src/lib/actions/trip_validation.ts` (`assertRouteWrite`), `src/db/trip_persistence.ts`, `src/db/schema.ts` (`trip_plan`, `trip_overnight_stays`), `src/lib/calculators/trip_workspace.ts` (`planTransition`, apply/undo), `ReplanBanner`, `TripSettingsPanel`, `TransitHotelVaultCard`, existing action/persistence/E2E tests.

- One server action saves settings and every related held-stop change in ONE database transaction: all or nothing. No client-side sequence; no "best-effort undo" called atomic.
- Outdated-screen protection: the smallest reliable plan-version precondition (e.g. a version/`updated_at` token on `trip_plan` that every plan/stay writer checks and bumps inside the transaction). Inventory ALL writers first (record it); every one requires it; no optional bypass, no hidden last-write-wins.
- A rejected stale write shows a plain explanation and a reload path, for both partners and direct calls. A failure leaves the previous settings and hotel details intact with an honest error.
- Offline: schedule/stay changes do not claim success and are not queued; offline check-ins and their queue are unchanged.
- Keep route/entry/connection guards, booking protection and confirmation before moving the arrival.
- Tests first with an observed red baseline: a failure in the middle of the stay writes on real isolated SQLite, competing partner edits, direct stale writes, and the existing apply/undo journey through UI, reload and partner visibility.

### #67 — today's driving allowance
- An explicit adjustment view, available before any delay warning. Scope: "Today only" (default; tied to that local trip date, expires by date) or "Every remaining day" (future default; completed days untouched).
- A chosen allowance such as 12 h driving, breaks counted separately. Explain conflicts with block/daylight rules instead of overriding them. Extend the pure planner (`trip_planner*.ts`) with day-specific limits; it stays free of clock, I/O and randomness; the 10 h default and block rules apply unless an exception is set.
- Recalculate later days from the latest recorded position and the remaining route; a farther stop never advances recorded progress.
- The preview shows today's endpoint, driving and break time, daylight effects, remaining nights, Valencia arrival and cost change. Unknown tolls stay labelled unknown, never zero.
- Moving the arrival needs explicit acceptance in the UI. An infeasible proposal can be inspected but never saved.
- Saves through the #66 path. The other partner sees the same rules; reopened documents, map, stays, header and budget agree.
- Tests: calculation, persistence, browser; progress after midnight; today-only exception expiring by date; EN/PL.

### #68 — departure-time exception for one day
- Set/clear a departure time (e.g. 09:30) for a chosen future trip date; the normal start stays elsewhere. Show it on the correct day in local time (Warsaw vs Madrid days: use the existing time helpers, not hand-made offsets).
- Recalculate driving, breaks, overnight choices, daylight and arrival without rewriting past driving. Show booking conflicts, require confirmation before moving the arrival, reject infeasible saves.
- Saves through the #66 path. Tests: ordinary and boundary dates, interaction with #67 and daylight waits, updated documents/stays/costs.

### #69 — tonight's stopping town and hotel search
- A small set of reachable listed towns (overnight candidates on the active composed route) from the current recorded position, using the day's rules, breaks, daylight and fixed bookings. Normal planned stop and "Stop within another N hours". If nothing fits, say so; never invent a place.
- Preview the effect on remaining days, arrival and costs before saving; choosing a town never creates a check-in.
- Each suggestion opens a correctly encoded Google Maps hotel search for that town. No claims about live prices, availability, parking security or height clearance.
- After choosing a hotel outside the app, save name, address and booking link with an explicit **tentative** or **booked** state, mapped onto the existing held (suggested) / locked stay distinction, reusing `trip_overnight_stays` columns where possible.
- Booked stays stay fixed until explicitly released; explain that release in the app does not cancel the real reservation.
- Saved details survive reopening and appear consistently in day cards, the Overnight Stay Vault and current travel documents. Saves through the #66 path.
- Tests: link encoding (Polish/Spanish diacritics), unavailable candidates, booking conflicts, safe saves, EN/PL. No arbitrary-town routing or hotel API.

### #70 — restore the previous plan
- Store exactly ONE previous successful plan (settings, #67/#68 day rules, affected overnight/hotel details) in the same transaction as each successful plan edit. A failed edit cannot replace it. No history/timeline.
- Available after reopening and on the other partner's device until the next successful edit.
- Preview the restore from the current time and latest recorded progress; never delete check-ins or pretend the car went back. Keep booking protections, confirm before moving the arrival, explain an infeasible restore instead of applying it.
- Restore hotel details and town identifiers, without claiming to cancel or restore any outside booking.
- Same complete-save and outdated-screen protection. Tests: newer progress since the previous plan, competing edits, reload, save failure.
- Prefer one consistent "previous plan" concept over the current in-session undo in `ReplanBanner` coexisting as a second path; keep existing undo behaviour working unless the replacement is proven by tests.

## 8. Tests and environment — each ticket

- Tests first with a real red baseline; smallest fix; focused tests; then full gates. Assertions need plausible real failure modes and grounded expectations; never weaken an expectation to pass. Rule of three for abstractions. New/touched functions complexity ≤ 10, existing higher ones not worse; record complexity evidence.
- pnpm 9.15.5 only, including nested commands (pinned shim); record the actual Node version. Frozen-lockfile install only when needed. No npm/yarn.
- Before install/seed/dev/build/verify/E2E, assert `TURSO_*` is unset in the process and absent from the worktree's env config (names only, never values). Never read `.env.prod`, never copy the main `.env.local`. Use deterministic E2E auth and the isolated `.e2e` SQLite.
- Reserve a free worktree-specific port before serving; stop only your own processes.
- Final gates per ticket: `corepack pnpm@9.15.5 exec tsc --noEmit`, `pnpm verify`, `pnpm test:e2e`. Full logs in `evidence/<issue>/`. Respect hooks; no force push, destructive reset/clean or check bypass. Don't fix unrelated pre-existing warnings.
- Schema: additive only, added to the startup's idempotent additive migrations, tested on a fresh AND an existing local SQLite file. Note in the PR that the deploy runs the additive migration on Turso.
- Browser proof of the changed journeys on the isolated local app at 1440×900 and 390×844, EN and PL, touched controls ≥ 44 px, zero touched console/page errors. Use T3 `preview_status` → `preview_open`, snapshots, focused interactions; retry actionable errors; fall back to standalone Playwright Chromium under the documented conditions, quoting the raw error. Never claim Chrome DevTools, Safari, Firefox or phone acceptance (#71).

## 8a. Documentation travels with every ticket

Later tickets build directly on earlier ones (#67–#70 all use #66's save path; #68 uses #67's day rules; #70 restores #67–#69 data). So each ticket's PR must leave master fully documented for the next builder. No documentation is deferred to the end of the batch.

Every ticket PR includes, reviewed together with the code:
1. **`AGENTS.md`:** update the relevant module bullets and the "Adaptive trip planning" section for what this ticket added or changed (new actions, the plan-version precondition and which writers carry it, new planner inputs, new columns, new UI surfaces). Keep it current-state and short; do not restate history.
2. **`CONTEXT.md`:** add or sharpen the domain terms this ticket introduced (for example plan version / outdated screen, day-specific driving allowance, departure exception, tentative vs booked stay, previous plan), using domain-modeling.
3. **Batch handoff note** `.scratch/adjustable-road-trip-final/evidence/<issue>/HANDOFF.md`, written for the next builder: what now exists (actions, functions, columns, components, with paths), the contracts later tickets must use (for example "every plan/stay write goes through X and carries Y"), decisions taken under section 2, known limits, and the exact tests that protect the behaviour.
4. **Batch records** (`CHECKLIST.md`, `LEDGER.md`, `RESUME.md`, the ticket's evidence) committed on the ticket branch, so they reach master with the merge.

The reviewer checks that these four are accurate against the diff; missing or wrong documentation is a review finding like any code defect.

Before starting each next ticket, the coordinator reads the merged `AGENTS.md`, `CONTEXT.md` and ALL previous `HANDOFF.md` files of this batch, and includes them (or their exact paths plus a summary of the contracts) in the builder's brief and in every reviewer brief. A builder must use the established contracts rather than invent parallel ones.

Records written after a merge (merge SHA, CI result, issue closed) go into the NEXT ticket's branch as its first commit; for the last ticket they go into the final docs PR.

## 9. Exact-head delivery gate — one ticket at a time

1. Required checks pass; the coordinator commits the candidate (one-sentence message, accurate model attribution), pushes the ticket branch and verifies remote SHA = local SHA.
2. Fresh read-only independent CLEAR for THAT exact SHA before the PR. Findings → builder repair task → rerun affected checks → new full-context round on the new SHA (limits in section 2).
3. Short Summary + Test plan PR with model attribution and only `Closes #<this ticket>`. Immediately `link_pull_request` with the full URL.
4. Read comments, `watch_pull_request`, END THE TURN. T3 wakes you. No polling loops, watchers or timers of your own; reviewers never watch.
5. On wake: merge only if PR head = CLEAR head, all required checks passed on that head, mergeable, no unanswered human comment, and before the travel cut-off: `gh pr merge <n> --merge --match-head-commit <reviewed SHA>`. No self-approval, no auto-merge. A human comment arriving overnight: answer it in the PR if it is a question; if it asks for a change, treat it as a review finding.
6. If the candidate changes, rerun affected gates, push, fresh independent CLEAR. After merge: fetch and verify, `unwatch_pull_request`, confirm the issue is closed with links to PR and evidence, check the keep-awake PID, update ledger and resume.
7. Next ticket from the updated origin/master in the same isolated copy. Before finishing, `list_thread_pull_requests` and link any missing batch PR.

## 10. Completion checklist and final report

- [ ] Keep-awake started; PID recorded.
- [ ] Orientation done; models confirmed live; isolation and no duplicate work confirmed; #65 review status recorded.
- [ ] #66 writer inventory, red baseline, complete save + stale-screen protection, gates, browser proof, review, PR, merge, issue closed.
- [ ] #67 same lifecycle.
- [ ] #68 same lifecycle.
- [ ] #69 same lifecycle.
- [ ] #70 same lifecycle.
- [ ] Final combined typecheck, verify and isolated E2E on the final integrated master; record the commit and environment.
- [ ] Each ticket's PR carried its own AGENTS.md, CONTEXT.md, HANDOFF.md and batch-record updates (section 8a).
- [ ] Final small docs PR under the same gate (independent review): last ticket's merge records, a consistency pass over AGENTS.md/CONTEXT.md across all five tickets (including the validation snapshot line), preserving historical receipts.
- [ ] Plain-language `summary.html` in `evidence/FINAL` (what changed for the traveller; what is live; what stopped and why; "Decisions for Patryk to review"; a short "what to try on the phones" list for #71), checked with `html_preview` and published with `html_render`; plus `SUMMARY.md`.
- [ ] Finish sequence from section 3: unwatch PRs, stop servers, stop keep-awake, launch sleep helper, last RESUME line.

Write all reports in plain everyday words, with commands, paths, models and IDs in a separate technical-reference part. Be honest about unavailable tools and unmet criteria; never claim production or phone acceptance. No recurring timer or continuation beyond this batch.
