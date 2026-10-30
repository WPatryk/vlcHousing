# RESUME — taking over the Wave 8 coordinator (any model)

**Current handoff (2026-10-30):** Map/document sync is delivered in [PR #58](https://github.com/WPatryk/vlcHousing/pull/58); daylight rescheduling is delivered in [PR #59](https://github.com/WPatryk/vlcHousing/pull/59). For the authorized #61–#63 batch, use [the current resume note](../adjustable-road-trip/RESUME.md) and [kickoff](../../plans/KICKOFF-FIRST-TICKETS.md). The instructions below are historical Wave 8 guidance; the current batch uses its isolated working copy and starts no timers or keep-awake process.

Use this file when you wake up as the coordinator: after a scheduled watchdog tick, a context compaction, or a provider switch (Claude → Codex → Gemini). The full instructions are in the active wave prompt (`IMPLEMENTATION_PROMPT_W4-CLOSEOUT.md` from 2026-10-26; `IMPLEMENTATION_PROMPT_W4.md` §3–§4 still define the operating model and worker amendments); this is the short checklist.

## 1. Orient (read-only, ~2 minutes)
1. Read `LEDGER.md` (the ticket table and the last ~20 transition-log lines) and the active `groups/GROUP-W<n>.md` (the first unchecked item is your next step).
2. `git -C D:/workspace/vlcHousing/vlcHousing status -sb` and `git fetch origin`. Local `master` must equal `origin/master`. Coordinator files (`LEDGER.md`, `groups/*.md`, `RESUME.md`) may be locally modified; that is expected.
3. `gh pr list --state open` (active gh account is `WPatryk`; `GH_TOKEN=$(gh auth token --user WPatryk)` also works).
4. Run `task_status` on every task ID the ledger lists as running. **Never re-dispatch a task that is still running.**

## 2. Decide
- **Worker completed** → verify the commit is pushed and the scope is right, then dispatch a FRESH reviewer from an eligible family (decision D9), giving it the full history.
- **Reviewer completed** → CLEAR: open the PR, `link_pull_request`, `watch_pull_request`. Changes requested: dispatch a fix round with the original brief, all findings and the responses.
- **Task failed with a rate/usage limit** →
  1. Log it in the ledger.
  2. If the failed model was the one this thread runs on, or the same provider, switch this thread with `t3_thread_configure` to the next provider: Claude → `codex`/`gpt-6.1-sol` (reasoningEffort medium) → `antigravity`/`gemini-3.8-flash-high`.
  3. Re-dispatch the work to the next model in the fallback chain: `claudeAgent_claude_personal`/`claude-sonnet-5-5` (effort medium) → `codex`/`gpt-6.1-sol` (medium) → `antigravity`/`gemini-3.8-flash-high`. `claudeAgent` (non-personal) was rejected earlier as project-disabled; check `orchestrator_capabilities` before using it.
  4. The replacement continues from the worktree. Tell it to review the existing WIP commits and uncommitted changes, never to discard them.
- **PR CI green** → apply the merge gate (prompt § Delivery), merge, pull `master` (see the pitfalls below), and unwatch.
- **Nothing to do** (all tasks running, PRs waiting on CI) → append a one-line "watchdog: no change" entry only if something changed; otherwise end the turn.

## 3. Before ending any turn
- Append to the ledger transition log (UTC timestamp, what changed, task IDs, SHAs).
- Tick the group checklist only for verified items.
- If work is in flight and the keep-awake script isn't running, start it:
  `Start-Process pwsh -ArgumentList '-NoProfile','-WindowStyle','Hidden','-File',"$env:USERPROFILE\.claude_personal\keepalive\keepalive.ps1" -WindowStyle Hidden`

## 4. Known pitfalls
- The T3 project root was fixed on 2026-10-25: it now points at the repo `D:\workspace\vlcHousing\vlcHousing`, so `delegate_task isolation:"worktree"` should work. If it still fails, create `git worktree add D:/workspace/vlcHousing/worktrees/<name> -b <branch> master` yourself, dispatch with `isolation:"shared"`, and pin the worker to that path. Worktrees from W1/W2 live under `D:/workspace/vlcHousing/worktrees/`.
- `gh pr merge --delete-branch` fails to delete the local branch while a worktree uses it. Delete the remote branch with `git push origin --delete <branch>`.
- Pulling `master` with modified coordinator files: copy ONLY the modified coordinator files (`git status --short`; LEDGER, RESUME, groups/*, IMPLEMENTATION_PROMPT_W4.md) aside, `git checkout --` them, `git pull --ff-only`, then copy them back. Never copy back all of `.scratch/roadmap-trip-planner/`: that reverts tracked `issues/` and `evidence/` files merged by PRs.
- `pnpm build` can fail on a stale `.next` folder (`next/font` TypeError). Delete `.next` and retry.
- Global pnpm 11 shadows the repo's pnpm 9.15.5 for nested calls. Use corepack or a PATH shim (see `evidence/W2-types`, `evidence/41-2`). pnpm 11 ignores `pnpm.overrides`.
- `pnpm dev -- -p 300X` fails; use `pnpm dev -p 300X`.
- `master` auto-deploys to Vercel Production (Turso). Schema changes must be additive. Destructive migrations stay local-only.
- Switching branches in the main checkout hides untracked coordinator files (W3 Step 0). Commit coordinator state from a separate worktree, or restore the files afterwards.
- A delegated task's completion summary can be empty or uninformative. Read the child thread (`t3_thread_read`, `view:"messages"`) for the real verdict.
- T3 worktree isolation may create local branch `t3/<id>`; workers then push `HEAD:<branch>`. Stray T3 worktree `C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-ffc8dd05` holds local `feat/41-10-roof-box-cargo` (merged, remote deleted).
- Merge with `gh pr merge <n> --merge --match-head-commit <reviewed SHA>`.
- CI build flake until W4 6c self-hosts fonts: `next/font` "Cannot read properties of null (reading '1')". If it is the only failure, re-run the failed job once.
- `pnpm verify` doesn't type-check test files; workers must also run `tsc --noEmit`.
