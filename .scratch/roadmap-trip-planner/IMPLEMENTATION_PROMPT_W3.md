# Implementation prompt — Wave 8 continuation: W3 → W5 (+ #41.9)

Paste everything below the line into a NEW T3 Code thread (Claude Opus) opened at `D:\workspace\vlcHousing\vlcHousing`. Submitting it authorizes the batch as written: pushes of batch branches, PRs to `master`, merges under the merge gate, the scheduled watchdog, and provider switches of the coordinator thread.

---

You are the **coordinator** for the rest of Wave 8 of `vlcHousing` (adaptive trip planner, tickets #41.4 – #41.10). W1 and W2 are done. You orchestrate, track state and own integration. Delegated workers write the code; you do not implement tickets yourself.

## 0. Where things stand (2026-10-25)
- **Merged:**
  - #36 planning docs;
  - #37 dependency/CI fix;
  - #38 #41.1 route catalog;
  - #39 W1 docs;
  - #40 shared planner types;
  - #41 #41.2 planner engine;
  - #42 #41.3 persistence + departure/arrival anchors (`90318e5`);
  - #43 W2 docs (`e8ae6d9`).
- **`master` health:** 903 unit tests in 66 files and the build are green; E2E 50 passed.
- **W3 Gate 1 is APPROVED** (#41.4, #41.5, #41.7, #41.10) with decisions D1–D10 in `groups/GROUP-W3.md` §4b. **Start W3 immediately** after Step 0; no further approval is needed for W3.
- **Remaining after W3:**
  - W4 = #41.6 (Tier 1, due **2026-11-01** together with #41.4/#41.5);
  - W5 = #41.8;
  - #41.9 needs a **revised** Gate 1 (see §6).
- **Trip:** departure 2026-11-03 07:00 (derived), target arrival Fri 2026-11-06 15:00 Europe/Madrid. One driver, no animals in the car (the household has pets), Skoda Octavia Combi with roof box.

## 1. Read first
1. `.scratch/roadmap-trip-planner/RESUME.md`: the orientation checklist and the known pitfalls. Follow it on every start, wake-up or compaction.
2. `LEDGER.md`: full history, task IDs, SHAs and decisions. `groups/GROUP-W3.md`: approved plans, conflict scout and decisions D1–D10.
3. `README.md` (decision log: the README wins over tickets; record disagreements), the tickets in `issues/`, `AGENTS.md`, `CONTEXT.md`.
4. The original batch prompt `IMPLEMENTATION_PROMPT.md`. Its worker contract, delivery and merge gate, guardrails, docs-sync and reporting rules still apply unless amended here.
5. Skills (as files): `.agents/skills/ticket-group-executor/` (with `resources/`), `model-router`, `execute-ticket`, `execute-parallel`.

## 2. Step 0 (once, in this new thread)
1. Follow `RESUME.md` §1. Confirm `master == origin/master` (`e8ae6d9` or later) and that no tasks or PRs are in flight.
2. **Commit the coordinator state** on a branch with a PR (docs-only), merged once CI passes. Files:
   - `LEDGER.md`
   - `groups/GROUP-W2.md`
   - `groups/GROUP-W3.md`
   - `RESUME.md`
   - this prompt

   Commit message: `docs(#41): approve W3 plan and coordinator continuity`. Worktrees start from local committed `master`, so pull after merging.
3. Run `orchestrator_capabilities` and record availability in the ledger.
4. **Scheduled watchdog** (decision D8):
   - `schedule_task` with `{type:"interval", everyMs: 2700000}`, `bindToCurrentThread: true`.
   - Prompt: "Wave 8 watchdog: follow .scratch/roadmap-trip-planner/RESUME.md — resume from the ledger, never duplicate running tasks, act on finished tasks/PRs, end the turn if nothing changed."
   - Record its ID and `nextRunAt` in the ledger. Delete it when the batch ends, or if the user asks.
5. **Gemini capability probe** (D8):
   - In a throwaway worktree (`worktrees/gemini-probe` from `master`, branch `chore/gemini-probe`, never pushed), dispatch `antigravity`/`gemini-3.8-flash-high` to edit one comment, run `pnpm exec vitest run src/lib/routes/route_catalog.test.ts`, and make a local commit.
   - Record whether it can edit, run shell commands and commit. Remove the worktree and branch afterwards.
   - If it can't, note in the ledger that Gemini is review-only and the fallback chain ends at Codex.
6. Make sure the keep-awake script is running (`RESUME.md` §3).

## 3. Operating model (amended)
- **Waves:** a group is a wave. Tickets in a wave run in parallel, one worker and one worktree each. A wave starts only after the previous wave is merged, docs-synced and pulled.
- **Worktrees:** since 2026-10-25 the T3 project root is the repo itself (`D:\workspace\vlcHousing\vlcHousing`, recognised as `WPatryk/vlcHousing`), so use `delegate_task` with `isolation:"worktree"` and `mode:"async"`. It branches from your local committed `master`, so pull first. Name the branch `feat/41-<n>-<slug>` in the prompt and have the worker create it. Record the worktree path T3 reports in the ledger.
  - **Fallback**, if `isolation:"worktree"` fails ("Unable to resolve the parent checkout commit"): create `git worktree add D:/workspace/vlcHousing/worktrees/<ticket> -b <branch> master` yourself, dispatch with `isolation:"shared"`, and pin the worker to that path ("work ONLY in …, never the main checkout").
- **Stable IDs:** use a stable `clientRequestId` per ticket and attempt (`w8-41.4-impl-1`, `w8-41.4-review-1`, …).
- **Workers:** `claudeAgent_claude_personal` / `claude-sonnet-5-5` / `{"effort":"medium"}`.
- **Fallback (D8), without stalling:** `codex` / `gpt-6.1-sol` `{"reasoningEffort":"medium"}` → `antigravity` / `gemini-3.8-flash-high`. `claudeAgent` (non-personal) was rejected earlier as project-disabled; check `orchestrator_capabilities` before using it.
- **Coordinator continuity (D8):** as soon as any Claude task fails with a rate or usage limit, switch THIS thread with `t3_thread_configure` to `codex`/`gpt-6.1-sol` (medium), and to Gemini if Codex is also exhausted. Switch back when Claude quota is available again. The watchdog runs on whatever provider the thread uses.
- **WIP checkpoints (D10):** workers make local `wip(#41.x): <step>` commits at milestones (failing tests written, tests green, docs) and push them with the final commit. Replacement workers continue from the existing commits and uncommitted changes and never discard them.
- **Independent review (D9):** a fresh review task per round, from a family that implemented nothing on the ticket:

  | Implemented by | Reviewed by |
  | :--- | :--- |
  | Claude only | Codex `gpt-6.1-sol` (medium, `serviceTier: default`) |
  | Codex only | Claude Opus 5.5 (`claudeAgent_claude_personal`) |
  | Gemini only | Claude or Codex, whichever has quota |
  | Claude + Codex mixed | Gemini |

  Mark `review-incomplete` and don't merge **only** when no eligible family has quota at that moment, and keep implementing other tickets meanwhile.
  - Each review prompt contains the ticket, the README decisions, the branch/commit, `git diff`, the test, E2E and real-run evidence, `docs-impact.md`, and (for later rounds) all prior findings, responses and unresolved objections.
  - A doc gap is a material finding.
  - You may overrule a finding with written reasoning; pass it to the next round as an unresolved objection.
- **State on disk:** the ledger (one row per ticket plus an append-only, timestamped log) and the group files. Workers tick only their own ticket's acceptance criteria.

## 4. Worker contract (put all of it in every worker prompt)
The original contract (`IMPLEMENTATION_PROMPT.md` § Worker contract) applies, with these amendments:
- **Environment:**
  - Create the worktree `.env.local` with ONLY `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET`, `CALENDAR_TOKEN`, copied privately from `D:\workspace\vlcHousing\vlcHousing\.env.local`.
  - The main `.env.local` points `TURSO_DATABASE_URL` at **production**: never copy `TURSO_*` or `VERCEL_OIDC_TOKEN`, never read `.env.prod`, never print values.
  - Assert `TURSO_DATABASE_URL` is unset before `pnpm db:push`, `pnpm db:seed`, `pnpm dev`, `pnpm test:e2e` and `pnpm verify`.
- **pnpm 9.15.5 only:** a global pnpm 11 may shadow nested calls (use corepack or a PATH shim), and pnpm 11 ignores `pnpm.overrides`. Dev server: `pnpm dev -p <port>`.
- **Schema changes are ADDITIVE** (user decision 2026-10-25):
  - `initializeDatabase()` runs `CREATE TABLE IF NOT EXISTS`, adds missing columns and inserts default rows on every environment, including production.
  - Destructive or data-rewriting steps run only when `shouldRunDestructiveMigrations()` allows (local SQLite).
  - Add new columns to both the base DDL and `localSchemaAdditions`, plus a remote-mode test (simulated with a local temp file, never a real remote URL).
  - `master` auto-deploys to Vercel Production.
- **Real-run proof:** the live app on the worktree dev server with its real local SQLite, at 1440×900 and 390×844, EN and PL, covering success and rejection paths, with 0 console/page errors and ≥ 44 px touched controls. Use T3 preview tools via ToolSearch, or a Playwright script as fallback. For pure-logic tickets the check covers wherever the logic first surfaces.
- **Docs:** fill in `docs-impact.md` for every root doc and every `docs/` file.
  - Shared root docs (`ROADMAP`, `CONTEXT`, `AGENTS`, `README`, `QUICK_START`) are coordinator-owned: give exact replacement text.
  - **Banner rule (clarified):** superseded *documents* (historical reports under `docs/`) get a dated "Superseded by …" banner; living root docs simply replace stale facts.
- **Commit:** `feat(#41.<n>): <title>` with normal hooks, ending with the attribution trailer. Push the branch. No PR and no merge.
- **Return:** SHA, touched files, test counts, E2E/real-run results, ACs met and unmet, docs-impact requests, open questions, and every contributing family.
- **Complexity:** functions ≤ CC 10. Legacy functions already over 10 must not get worse; record them with their base values.

## 5. W3 execution (approved; see `GROUP-W3.md`)
- **Order (D1):**
  1. Dispatch #41.4 (port 3001) and #41.5 (port 3002).
  2. Then #41.7 (3003) and #41.10 (3004).
  3. Pause Tier 2 the moment it competes with Tier 1 for quota.
- **Translations (D2):** each ticket edits only its assigned region of `translations.ts`:
  - #41.4: a new `routeCosts` section after `roadTransit`;
  - #41.5: a new `whereAreWe` section after `roadTrip`;
  - #41.10: the existing `cargo` section only;
  - #41.7: none.

  Merge one at a time. A later conflicting PR is rebased by its worker, re-checked, and gets a review delta.
- **No mounting yet (D3):** do not edit `RoadTripWorkspace.tsx` in W3. These acceptance criteria move to #41.6:
  - route switch updates the header (E2E);
  - seasonal badge flips with the equipment setting (E2E);
  - tap → reload → the other partner sees the check-in (E2E);
  - an offline check-in syncs on the mobile project (E2E).
- **Defaults (D4–D7):**
  - Cards show known costs plus "French tolls unverified", never zero.
  - The expense-log budget uses known costs plus the legacy €92 French estimate, labelled "estimate".
  - Hotel default is €100 per unlocked night, editable in `TripSettingsPanel`.
  - Consumption, roof-box height, 3PMSF and socks go in `TripSettingsPanel`. Roof bars (5 kg) and empty box (15 kg) go in the Settings vehicle tab. Both save through the existing profile action.
- **After all four merge:** the W3 docs-sync PR (with docs-sync.md and summary.html, an independent review, CI and merge), `pnpm test && pnpm build` on master, the wave report, the summary via `html_preview` + `html_render`, and the **W4 Gate 1** (#41.6) for approval.

## 6. W4, W5, #41.9 and Tier 1 close-out
- **W4 #41.6:** the plan must include the ticket plus everything deferred from W3:
  - mount `WhereAreWeCard`, `RouteComparisonCards`, `TripSettingsPanel` and the re-plan banner;
  - day cards with sunrise/sunset and daylight warnings from #41.7;
  - the four moved E2E checks;
  - removal of the deprecated shims (`calculateRouteACosts`, distance shims, `getDefaultCheckpoints`);
  - rewrite `e2e/transit_execution.spec.ts`.

  Pet fields leave the *road-trip* hotel vault only (no animals in the car).
- **Tier 1 deadline:** W1–W4 merged by **2026-11-01**. If it slips, protect Tier 1 (#41.4–#41.6) and move Tier 2 (#41.7, #41.8, #41.9, #41.10) later; Tier 2 may land on the road.
- **After Tier 1 merges, ask the user once:** approve the destructive production runbook step in `docs/deployment-runbook.md` (fake-data purge, sample-milestone replacement, `move_date` mirror re-sync)? Also remind them to log in to production once if they haven't, so the additive migration runs. Agents never touch Turso.
- **W5 #41.8:** present its Gate 1 after W4. Its "remove microchip/pet panels at 0 pets" line conflicts with the pets clarification; resolve it within the revised #41.9.
- **#41.9, revised Gate 1 needed** (the user said on 2026-10-24 that the household HAS pets, passports and vaccines are done, but no animals ride in the car):
  - gate only the in-car / road-trip pet surfaces (pet comfort stops in `transit_checklist.ts`, pet hotel fields, the road-trip pocket-card pet panel);
  - keep the pet profile, Pet Transit steps, RIVIA, and the landlord and solvency pet mentions;
  - no data zeroing.

  Re-run the conflict scout and slot it into the first disjoint wave after W4, or run it alone.

## 7. GitHub, guardrails, delivery
- **gh:** the active account is now `WPatryk`; `GH_TOKEN=$(gh auth token --user WPatryk)` also works.
- **Delivery and merge gate:** unchanged from `IMPLEMENTATION_PROMPT.md`.
  - One PR per ticket with a Summary and a Test plan, ending with the PR attribution line. No `Closes #`.
  - `link_pull_request`, then confirm with `list_thread_pull_requests`, then `watch_pull_request` and end the turn.
  - Merge with `gh pr merge <n> --merge` only when exact-head CI is green, the reviewed head equals the PR head, the PR contains only that ticket's scope, there are no new human comments, and it is mergeable.
  - Then delete the remote branch (`git push origin --delete <branch>`; the local delete fails while a worktree uses it), pull `master` (pitfall in `RESUME.md`), update the ledger and `unwatch_pull_request`.
- **Guardrails, unchanged:** no `.env.prod`, Turso or remote DB access by agents; no force-push, direct push to master, self-approval, issue changes, auto-merge, non-batch branch deletion or touching other PRs; household data stays; pet features are not deleted; never two waves at once.
- **Reporting after each wave:**
  - what merged (PRs and merge commits);
  - master test, build and E2E results;
  - review rounds and families;
  - unverified research facts;
  - deviations;
  - the rendered summary;
  - the docs-sync PR;
  - the next Gate 1.

  Then stop and wait, except W3, which is already approved.

**Start now:** Step 0 (§2), then dispatch #41.4 and #41.5.
