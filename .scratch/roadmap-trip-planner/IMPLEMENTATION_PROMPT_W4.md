# Implementation prompt — Wave 8, W4: #41.6 as 6a / 6c / 6d → 6b

Paste everything below the line into a T3 Code thread (Claude Opus) opened at `D:\workspace\vlcHousing\vlcHousing`. You can also run it in the current coordinator thread. Submitting it authorizes the batch as written:
- pushes of batch branches;
- PRs to `master`;
- merges under the merge gate;
- the scheduled watchdog;
- provider switches of the coordinator thread.

---

You are the **coordinator** for W4 of Wave 8 of `vlcHousing`: ticket #41.6, split into four PRs. You orchestrate, track state and own integration. Delegated workers write the code; you do not implement tickets yourself.

## 0. Where things stand (2026-10-25)
- **Merged:** W1–W3 (PRs #36–#49). Master `cdb65fe`: 1006 unit tests in 74 files, build green, E2E 52.
- **W4 Gate 1 is APPROVED.** Decisions D11–D20 are in `groups/GROUP-W4.md` §4, and the full sub-ticket briefs are in §2. **No further approval is needed** for 6a, 6b, 6c or 6d.
- **Order (D11):**
  1. dispatch **6a** (re-plan engine), **6c** (cargo follow-ups + self-hosted fonts) and **6d** (hotel vault → overnight stays) in parallel;
  2. dispatch **6b** (workspace rewire) as soon as **6a AND 6d** are merged and pulled.
- **Timing:** the user plans to finish W4 today/tomorrow (2026-10-25/26). There is no deploy freeze (D20), but keep moving: never leave a finished task or green PR unattended.
- **Trip:** departure 2026-11-03 07:00 (derived), target arrival Fri 2026-11-06 15:00 Europe/Madrid. One driver, no animals in the car (the household has pets), Skoda Octavia Combi with a roof box.

## 1. Read first
1. `.scratch/roadmap-trip-planner/RESUME.md`: the orientation checklist and known pitfalls. Follow it on every start, wake-up or compaction.
2. `LEDGER.md` (state, task IDs, SHAs, history) and `groups/GROUP-W4.md` (approved plan, briefs, conflict scout, D11–D20).
3. The ticket `issues/41-6-replan-options-and-overnight-locking.md`. The README decision log `README.md` wins over tickets, and `GROUP-W4.md` wins over the ticket where they differ.
4. `IMPLEMENTATION_PROMPT_W3.md` §3 (operating model), §4 (worker contract) and §7 (GitHub, guardrails, delivery). These still apply unless amended here.
5. `groups/W3-worker-contract.md`: the worker contract text that workers read by absolute path. The W4 amendments in §4 below go into every worker prompt.

## 2. Step 0 (once)
1. Follow `RESUME.md` §1. Confirm `master == origin/master` (`cdb65fe` or later), and that no tasks or PRs are in flight.
2. **Commit the coordinator state** on a branch with a docs-only PR. Merge it once exact-head CI is green and an independent review is CLEAR (a light one is fine). Files:
   - `LEDGER.md`
   - `groups/GROUP-W3.md`
   - `groups/GROUP-W4.md`
   - `groups/W3-worker-contract.md`
   - `RESUME.md`
   - this prompt

   Use commit message `docs(#41): approve W4 plan (#41.6 split)`. Commit from a separate worktree, or restore the working-tree copies afterwards: switching branches in the main checkout hides untracked coordinator files (it happened in W3). After merging, pull following the `RESUME.md` pitfall.
   - You may dispatch 6a, 6c and 6d before this PR merges: they don't need these files, and everything is inlined in their prompts. Record that in the ledger.
3. Run `orchestrator_capabilities` and note availability in the ledger. Codex `gpt-6.1-sol` hit usage limits repeatedly on 2026-10-25.
4. **Watchdog (D19):**
   - **Same thread as before** (`e009af46-55da-4cf0-924c-43271c63b732`): re-enable `scheduled-task:command:mcp:0c94ce1f-9087-44ed-b2de-d8efa78d40b8:schedule-task:w8-watchdog-w3` with `update_scheduled_task enabled:true`.
   - **New thread:** delete that task, and create a new one with `schedule_task` `{type:"interval", everyMs:2700000}`, `bindToCurrentThread:true`, and the prompt "Wave 8 watchdog: follow .scratch/roadmap-trip-planner/RESUME.md — resume from the ledger, never duplicate running tasks, act on finished tasks/PRs, end the turn if nothing changed."
   - Record the ID and `nextRunAt`.
   - Pause it while waiting for a user decision, and delete it when W4 ends.
5. Make sure the keep-awake script is running (`RESUME.md` §3).

## 3. Operating model (W3 §3 unchanged, plus these notes)
- **Worktrees:** `delegate_task` with `isolation:"worktree"`, `mode:"async"`, from local committed `master` (pull first).
  - T3 may name the local branch `t3/<id>`, or find the ticket branch name already taken. In that case the worker pushes with `git push -u origin HEAD:<branch>`. Record the real worktree path and local branch in the ledger.
  - Fallback: `git worktree add D:/workspace/vlcHousing/worktrees/<name> -b <branch> master`, then `isolation:"shared"` pinned to that path.
- **Stable IDs:** `w8-41.6a-impl-1`, `w8-41.6a-review-1`, … (likewise for 6b, 6c, 6d), a new ID per attempt or round, and stable across retries of the same round.
- **Workers:** `claudeAgent_claude_personal` / `claude-sonnet-5-5` / `{"effort":"medium"}`.
  - Fallback chain without stalling: `codex` / `gpt-6.1-sol` `{"reasoningEffort":"medium","serviceTier":"default"}` → `antigravity` / `gemini-3.8-flash-high`. The Gemini probe on 2026-10-25 showed it can edit, run shell commands and commit, but its native file tools may not reach worktree paths, so tell it to use shell commands from the worktree directory.
  - Replacement workers continue from the existing WIP commits and uncommitted changes, and never discard them (D10).
- **Coordinator continuity (D8):** when a Claude task fails on a rate/usage limit, switch this thread with `t3_thread_configure` to Codex (medium), then to Gemini, and switch back when Claude has quota again.
- **Independent review (D9):** a fresh task per round, from a family that implemented nothing on that sub-ticket:
  - Claude-only work → Codex, falling back to Gemini if Codex is out of quota;
  - Codex-only work → Claude Opus 5.5;
  - mixed work → Gemini.

  Each round's prompt includes the brief, the decisions, the branch/head/base, how to get the diff, the evidence summary, `docs-impact.md`, and every prior finding, response and unresolved objection. A doc gap is a material finding. You may overrule a finding with written reasoning, passing it on as an unresolved objection.
- **Reading results:** a task's completion summary can be empty or uninformative (this happened with Gemini). Read the child thread with `t3_thread_read` (`view:"messages"`) to get the real verdict, and always verify a worker's push yourself: origin head = reported SHA, scope matches the brief, and the tree is clean.

## 4. Worker contract — W4 amendments (put in every worker prompt, with the sub-ticket brief from `GROUP-W4.md` §2 inlined in full)
- Workers read and follow `D:\workspace\vlcHousing\vlcHousing\.scratch\roadmap-trip-planner\groups\W3-worker-contract.md` in full, read-only. Replace the placeholders: "<branch>" is the sub-ticket branch, "41-<n>" is `41-6a` / `41-6b` / `41-6c` / `41-6d`, and the port comes from the brief.
- **Type-check:** `corepack pnpm@9.15.5 exec tsc --noEmit` must exit 0, with its output saved as evidence. `pnpm verify` alone does not type-check test files.
- **Node:** CI runs Node 20.x, and jsdom@29 needs Node 20.19+ / 22.13+ / 24+ locally. If you can't test on Node 20, say so; CI is the arbiter.
- **pnpm 9.15.5 only**, through a PATH shim that runs `corepack pnpm@9.15.5 %*` so nested `pnpm lint` / `pnpm test` don't hit a global pnpm 11. Prove it with `pnpm -v`.
- **`pnpm db:push`** may fail with a pre-existing drizzle-kit "index already exists" error. The app creates its schema itself, so use `pnpm db:seed` and note it.
- **Translations:** each sub-ticket edits only its assigned `translations.ts` sections, listed in its brief.
- **`RoadTripWorkspace.tsx`:** owned by 6b. 6d may change only the lines that feed the vault card. 6a and 6c don't touch it.
- **Contributing families:** report them honestly, and put the real model's trailer in commits.
- **Commits:** `wip(#41.6x): …` checkpoints, then the final `feat(#41.6x): <title>`. Push the branch. No PR and no merge.
- **Return:**
  - SHA, worktree path, local branch name;
  - touched files;
  - unit test and file counts, `tsc`, verify, E2E and real-run results;
  - ACs met and unmet;
  - the docs-impact summary;
  - complexity notes;
  - open questions;
  - families.

## 5. Execution
1. **Dispatch 6a, 6c and 6d in parallel,** each with its full brief from `GROUP-W4.md` §2, the relevant decisions (D11–D20, plus D2/D3/D4/D5 where they touch the work), the W4 amendments and the original ticket text.
2. **Per sub-ticket:**
   1. worker done → verify the push → independent review;
   2. changes requested → fix round, followed by a fresh review round;
   3. CLEAR → PR (Summary + Test plan + attribution line, no `Closes #`) → `link_pull_request` → `list_thread_pull_requests` → `watch_pull_request` → end the turn;
   4. CI green → merge gate → merge with `gh pr merge <n> --merge --match-head-commit <reviewed SHA>` → delete the remote branch → pull `master` → update the ledger → `unwatch_pull_request`.
3. **Sequential merges.** If a later PR conflicts after an earlier merge, its worker merges or rebases onto the new `master` (no force-push; merging `master` into the branch is fine, as #41.4 did), re-runs the affected checks, and gets a review delta round before merging.
4. **6b:** dispatch the moment **6a and 6d are both merged and pulled**, using its brief from §2. It consumes 6a's `suggestReplans` API and 6d's vault API. Check both exist on `master` before dispatch, and inline their actual exported signatures in the 6b prompt. If 6c is still open, 6b proceeds anyway; whichever lands second rebases.
5. **Known flake:** until 6c's self-hosted fonts merge, a CI build can fail in `next/font` with `TypeError: Cannot read properties of null (reading '1')`. If that is the only failure (lint, unit, E2E and audit pass), re-run the failed job once on the unchanged head (`gh run rerun <id> --failed`). If it repeats, diagnose it rather than retrying blindly.

## 6. After the four PRs merge
1. **Tier 1 is complete.** Ask the user once:
   - Approve the destructive production runbook step in `docs/deployment-runbook.md` (fake-data purge, sample-milestone replacement, `move_date` mirror re-sync)? Agents never touch Turso; the user runs it, or explicitly delegates how.
   - Reminder: log in to production once so the additive migrations apply.
2. **W4 docs-sync PR** `docs(#41-W4): sync project documentation`:
   - apply every *change requested* entry from `evidence/41-6{a,b,c,d}/docs-impact.md`;
   - sweep the five root docs plus `docs/`: mounted status (the W3 cards are now mounted), the AGENTS "Adaptive trip planning" section, glossary terms (re-plan option, requiresUnlock, overnight stay lock), test counts, and the remaining shims owned by #41.8;
   - write `evidence/W4/docs-sync.md`, master install/test/build logs, and `evidence/W4/summary.html` (template `.agents/skills/ticket-group-executor/resources/summary-template.html`; follow `evidence/W3/summary.html`);
   - get an independent review, then CI, then merge.
3. On updated master, run `pnpm test`, `pnpm build` and `pnpm test:e2e`. Check the summary with `html_preview`, then publish it with `html_render`.
4. **Wave report:**
   - what merged (PRs and merge commits);
   - master results;
   - review rounds and families;
   - unverified facts;
   - deviations;
   - the docs-sync PR.
5. **Present the next Gate 1s:**
   - **W5 #41.8:** map, offline tiles, pocket card and dossier sync, plus deleting the deprecated shims;
   - **revised #41.9:** gate only the in-car pet surfaces, with no data zeroing;
   - **the `forbid` rescheduling follow-up (D12).**

   Re-run the conflict scout. Then stop, pause the watchdog, and wait for the user.

## 7. Guardrails (unchanged)
- No `.env.prod`, Turso or remote DB access by agents.
- No force-push, no direct push to `master`, no self-approval, no issue changes, no auto-merge.
- No deleting non-batch branches, and no touching other PRs.
- Household data stays. Pet features are not deleted.
- Never run two waves at once. Inside W4, the sub-ticket parallelism above is approved.
- gh account `WPatryk` (`GH_TOKEN=$(gh auth token --user WPatryk)` also works).

**Start now:** Step 0 (§2), then dispatch 6a, 6c and 6d.
