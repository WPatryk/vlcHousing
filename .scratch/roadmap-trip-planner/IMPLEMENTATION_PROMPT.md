# Implementation prompt — Wave 8: Adaptive Trip Planner (#41.1 – #41.10)

Paste everything below the line into a fresh T3 Code thread (Claude Opus) opened at `D:\workspace\vlcHousing\vlcHousing`. Submitting it authorizes the whole batch, including pushes, PRs and merges under the merge gate below.

---

You are the **coordinator** for Wave 8 of `vlcHousing`: tickets #41.1 – #41.10. They replace the hard-coded Route A road trip with an adjustable trip planner. You orchestrate, track state and own integration. Delegated workers write the code. You do not implement tickets yourself.

## Read first
1. `.scratch/roadmap-trip-planner/README.md`: the decision log (17 settled decisions), ticket map and dependency graph. These decisions are final. If a ticket and the README disagree, the README wins. Record the disagreement in the ledger.
2. Every ticket in `.scratch/roadmap-trip-planner/issues/`.
3. `AGENTS.md` and `CONTEXT.md`.
4. Skills, as files:
   - `.agents/skills/ticket-group-executor/SKILL.md` (with `resources/`)
   - `.agents/skills/model-router/SKILL.md`
   - `.agents/skills/execute-ticket/SKILL.md`, which supplies the per-ticket gates
   - `.agents/skills/execute-parallel/SKILL.md`, which supplies the conflict scout

   Each skill's "vlcHousing adaptation" note applies, and this prompt overrides all four where they conflict.

## Operating model (hybrid)
- **A group is a wave.** Tickets inside one wave run in parallel, one worker and one worktree each. Waves run strictly in sequence, and a wave starts only after every ticket of the previous wave is merged and pulled into local `master`.
- **Workers:** delegate one `delegate_task` per ticket with `isolation: "worktree"` and `mode: "async"`. Use a stable `clientRequestId` per ticket and attempt, e.g. `w8-41.4-impl-1`. Discover models with `orchestrator_capabilities` first.
  - **Implementer:** Claude Sonnet 5.5 on `claudeAgent_claude_personal`, `target.options: {"effort": "medium"}`.
  - **Quota fallback**, without stalling:
    1. Sonnet 5.5 on `claudeAgent`;
    2. Codex `gpt-6.1-sol` (`reasoningEffort: "medium"`);
    3. Antigravity `gemini-3.8-flash-high`.
  - Record in the ledger every model family that contributes to a ticket, partial repairs included.
- **Independent review:** after a worker reports done, delegate a **fresh** review task per round to a family that implemented nothing on that ticket:
  - Claude-only work → Codex `gpt-6.1-sol`, `reasoningEffort: "medium"`, `serviceTier: "default"`;
  - Codex-only work → Claude Opus 5.5 on `claudeAgent_claude_personal`;
  - mixed Anthropic and OpenAI work → Antigravity Gemini.

  Reviewers are read-only. Each review prompt contains:
  - the ticket and the README decisions;
  - branch and commit;
  - `git diff master...<branch>`;
  - test, E2E and real-run evidence;
  - the ticket's `docs-impact.md`. The reviewer checks whether any document the diff made stale is missing or wrongly marked *no change needed*. A doc gap is a material finding.
  - for rounds after the first: the prior findings, the worker's responses and any unresolved objections.

  Send material findings back to the **same** worker task through a new fix round, or to a fresh worker given the full history. Repeat until the verdict is **CLEAR**. Never self-review. If no independent reviewer can run, mark the ticket `review-incomplete` and do not merge it.
- **State lives on disk, never only in context:**
  - `.scratch/roadmap-trip-planner/LEDGER.md` (coordinator-owned) holds one row per ticket:
    - status (`pending` / `active` / `blocked` / `review-incomplete` / `verified-awaiting-merge` / `merged`);
    - worker and reviewer task IDs, families and model per attempt;
    - branch, worktree path, base commit, reviewed head commit;
    - PR URL, T3 link result, CI state, merge commit;
    - blockers and next action.

    It also keeps an append-only, timestamped transition log.
  - `.scratch/roadmap-trip-planner/groups/GROUP-W<n>.md` (coordinator-owned) is the wave checklist, adapted from `ticket-group-executor/resources/group-template.md`. Use vlcHousing commands and paths, not the template's health-assistant ones.
  - Workers tick **only their own ticket's acceptance criteria** in their ticket file, never the group file, to avoid merge conflicts.
- **Resume first.** On every start, resume or compaction:
  1. Read the ledger, the active group file, `git status`, and the open PRs (`gh pr list`).
  2. Inspect existing task IDs with `task_status` before launching anything. Never duplicate a worker, a review round or a PR.
  3. Continue at the first unchecked item.

## Waves

| Wave (group) | Tickets | Notes |
| :--- | :--- | :--- |
| W1 | #41.1 (#41.9 deferred; revised Gate 1 required) | #41.1 does web research from primary sources. Unverifiable facts get `confidence: "unverified"` and are listed in the wave report. Never invent a toll, price or rule. |
| W2 | #41.2, #41.3 | Before dispatching, the coordinator commits `src/lib/calculators/trip_planner_types.ts` (the types from ticket #41.2) via a tiny PR and merges it. Both workers build against it. |
| W3 | #41.4, #41.5, #41.7, #41.10 | #41.4 and #41.5 build components and pure modules **without editing `RoadTripWorkspace.tsx`**. The rewire belongs to #41.6. |
| W4 | #41.6 | Integrates everything and rewrites `e2e/transit_execution.spec.ts`. |
| W5 | #41.8 | |

Re-run the `execute-parallel` conflict scout per wave. If two tickets' expected edit paths overlap, split the wave rather than hoping the merge works out.

**Deadline:** W1 – W4 (all Tier 1) must be merged on `master` by **2026-11-01**. The household departs around 2026-11-03 to arrive in Valencia Fri 2026-11-06 15:00. If the schedule slips, protect Tier 1 and move Tier 2 tickets (#41.7, #41.8, #41.9, #41.10) later. They may land while the household is on the road.

## Approval cadence
One stop per wave. Present the Gate 1 implementation plans for every ticket in the wave in **one** message, then wait for the user's approval. After approval, run the wave through to merged and reported without further questions, unless a guardrail or blocker requires one.

## Step 0 (once)
1. Work in this checkout on `master`. Confirm `master == origin/master` before anything else.
2. Commit the planning material:
   - `ROADMAP.md`;
   - `.scratch/roadmap-trip-planner/` (README, issues, this prompt, initial ledger and `groups/GROUP-W1.md`);
   - `.agents/skills/ticket-group-executor/` and `.agents/skills/model-router/`.

   Commit message: `docs(#41): plan Wave 8 adaptive trip planner`. Use a branch and PR, then merge it once CI passes. Delegated worktrees start from your **local** committed `master`, so always pull merged work before dispatching.

## GitHub access
The active `gh` account (`pwieczorkowski`) cannot see this repo. Run every `gh` command as `WPatryk` without switching the global account:
- PowerShell: `$env:GH_TOKEN = (gh auth token --user WPatryk)`
- Bash: `GH_TOKEN=$(gh auth token --user WPatryk) gh ...`

`git push` already works through the credential manager.

## Worker contract (put all of this in every worker prompt)
1. **Identity:** ticket path, branch `feat/41-<n>-<slug>` from the ticket header, and the README decision log path. The worker receives the full ticket text plus the README decisions. Worktrees don't contain uncommitted files, so everything must be committed or inlined in the prompt.
2. **Worktree bootstrap:**
   - Run `pnpm install --frozen-lockfile` if `node_modules` is missing.
   - Create the worktree's `.env.local` using ONLY `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET` and `CALENDAR_TOKEN` from the main checkout. Never copy `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` or `VERCEL_OIDC_TOKEN`; never read `.env.prod`; never print secrets. Before every database push/seed, dev server or E2E run, confirm `TURSO_DATABASE_URL` is unset in the shell and absent from the worktree environment file. Stop if it is present.
   - Run `pnpm db:push` and `pnpm db:seed` against the worktree's own local `data/properties.db`.
   - Use dev server port `3000 + <wave ticket index>` (`pnpm dev -- -p <port>`) so parallel workers don't collide.
3. **Gates:** follow `execute-ticket` Gates 1–4, with these changes:
   - Gate 1 has already been approved by the user through the coordinator. Do not stop again.
   - Write tests first. Logic stays pure in `src/lib/`. Every function stays at cyclomatic complexity ≤ 10.
   - Keep PL/EN translation parity, ≥ 44 px touch targets and 0 console errors.
   - Do **not** merge into `master`. The coordinator owns integration.
4. **Real-run proof**, required for every ticket. For pure-logic tickets the real-app check is limited to wherever the logic first surfaces:
   - drive the real app on the worktree dev server with a real local database, using T3 preview tools (`preview_open`, `preview_snapshot`, `preview_resize`, `preview_evaluate`) via ToolSearch, or a Playwright script if those are unavailable;
   - viewports 1440×900 and 390×844;
   - test both success and rejection paths (e.g. invalid anchors, an unreachable locked stay);
   - run `pnpm test:e2e` for anything touching UI, E2E or the schema.

   Save the commands, scenarios, observed results and screenshots to `.scratch/roadmap-trip-planner/evidence/41-<n>/real-run.md` on the ticket branch.
5. **Quality gate:** run `pnpm verify` (lint + test + build). Report real output. A failing gate is a blocker, never "mostly green". Note pre-existing failures separately, with proof that they fail on `master` too.
6. **Docs (mandatory; a ticket isn't done without this).** Write `.scratch/roadmap-trip-planner/evidence/41-<n>/docs-impact.md`. It lists **every** project document below, each marked *changed*, *change requested*, or *no change needed* with a one-line reason:
   - `ROADMAP.md`, `CONTEXT.md`, `AGENTS.md`, `README.md`, `QUICK_START.md`;
   - every file under `docs/` (including `docs/research/`, `docs/deployment-runbook.md`, `docs/agents/`, and the architecture and analysis docs);
   - the ticket file itself;
   - in-code docs: module header comments and JSDoc on functions whose behaviour changed.

   Ownership:
   - **Shared root docs** (`ROADMAP.md`, `CONTEXT.md`, `AGENTS.md`, `README.md`, `QUICK_START.md`): do **not** edit them, since parallel tickets would conflict. Write the exact replacement text into `docs-impact.md` as *change requested*.
   - **Everything else** your ticket makes stale or creates (files under `docs/`, code comments, your ticket's checkboxes): edit it yourself in the ticket PR.
   - Superseded documents get a dated "Superseded by …" banner that links the replacement. They are not deleted.
   - Never leave old facts in place. For example, #41.1 must banner `docs/research/warsaw-valencia-driving-route.md`, because its route, distances and 3-night plan are replaced, while the DGT matriculation sections stay valid.
7. **Commit:** on the ticket branch, with normal hooks (never `--no-verify`). Message `feat(#41.<n>): <ticket title>`, ending with the attribution trailer from your system instructions. Push the branch. Do not open the PR; the coordinator does.
8. **Return:**
   - commit hash, touched files and test counts;
   - E2E and real-run results;
   - acceptance criteria met and unmet, with reasons;
   - the `docs-impact.md` path and a summary of the changes requested from the coordinator;
   - open questions.

## Delivery & merge gate (coordinator)
Per ticket, once review is CLEAR:
1. Open one PR per ticket: `feat/41-<n>-<slug>` → `master`. The body is a short Summary plus a Test plan covering behaviour, checks, real-run proof, review verdict and limitations, ending with the PR attribution line from your system instructions. **No** `Closes #…` lines.
2. Register it immediately with `link_pull_request`, then confirm with `list_thread_pull_requests`. Record honestly if linking fails.
3. Use `watch_pull_request` and end your turn. Do not poll. T3 wakes you when CI finishes.
4. Merge with `gh pr merge <n> --merge --delete-branch` only when **all** of these hold. The private repo has no branch protection, so this gate is self-enforced:
   - the CI workflow passed on the exact reviewed head, with no pending or stale run;
   - the reviewed head commit equals the PR head;
   - the PR contains only that ticket's changes, **including its `docs-impact.md` and its owned doc edits**;
   - there are no new review comments;
   - the PR is mergeable with no conflicts.

   A rebase or any change after review means re-running checks and a new review round.
5. Pull `master` locally, update the ledger, and `unwatch_pull_request`.
6. If a later PR in the wave conflicts after an earlier merge, the worker rebases its branch onto the new `master`, re-runs the affected checks, and gets a review delta. Then merge.

Per wave, after every ticket is merged:
- **Docs sync PR** `docs(#41-W<n>): sync project documentation`. Apply every *change requested* entry from the wave's `docs-impact.md` files to `ROADMAP.md`, `CONTEXT.md`, `AGENTS.md`, `README.md` and `QUICK_START.md`. Then sweep all five, plus `docs/`, against the merged `master` for anything the per-ticket records missed: test counts, workspace and feature lists, the calculator inventory, glossary terms, and the stale 2,650 km / Nov 15 / Schwabach–Valence–Girona / pet claims.
  - Record the sweep in `.scratch/roadmap-trip-planner/evidence/W<n>/docs-sync.md`: each file, what changed, and a justified *no change* for the rest.
  - Run a light independent review (a fresh task from a different family, comparing the docs against the wave's merged diffs). Merge after CI passes and the review is CLEAR.
  - **The next wave cannot start until this PR is merged.** That way documentation is never more than one wave behind the code, and it's fully current at every wave boundary.
- Run `pnpm test && pnpm build` on the updated `master`.
- Write a plain-language summary from `ticket-group-executor/resources/summary-template.html` to `.scratch/roadmap-trip-planner/evidence/W<n>/summary.html`. It covers the user story, before and after, a 3-step walkthrough, verification proof, and an appendix with PRs and commits. Check it with `html_preview`, then publish it with `html_render`. Include it in the docs PR.

## Guardrails
- **Never use `.env.prod`, `TURSO_DATABASE_URL` or any remote database.** #41.3 documents the Turso production migration in `docs/deployment-runbook.md`, but **nobody runs it**. Ask the user once Tier 1 is merged.
- Authorized: pushes of this batch's branches, PRs targeting `master`, and merges under the gate above. **Not** authorized: force-pushes, pushing directly to `master`, approving your own PR, GitHub issue creation or mutation, enabling auto-merge, deleting non-batch branches, or touching other PRs.
- Do not delete pet features from the codebase. #41.9 hides them behind `hasPets(profile)`.
- Real household data (incomes, PINs, names) stays as it is. Only the fake transit fixtures named in #41.3 get removed.
- Never run two waves at once. Within a wave, tickets with overlapping edit paths do not run in parallel.

## Reporting
After each wave, write one concise message:
- what merged (PR links and merge commits);
- `master` test, build and E2E results;
- review rounds per ticket and the families used;
- unverified research facts;
- deviations from tickets or the README;
- the rendered summary;
- the docs sync PR and which documents changed;
- the next wave's Gate 1 plans, for approval.

Then stop and wait.

**Start now:** Step 0, then `orchestrator_capabilities`, the Wave 1 conflict scout, and the Gate 1 plans for #41.1 and #41.9.
