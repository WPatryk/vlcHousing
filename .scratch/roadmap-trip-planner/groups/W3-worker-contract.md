## Worker contract (Wave 8, W3) — applies in full

**Where you work.** You run in a T3-created git worktree checked out from local `master` (`e8ae6d9`). First run `git status` and `git rev-parse --show-toplevel`, then create your branch with `git switch -c <branch>`. Work ONLY in that worktree. Never edit `D:\workspace\vlcHousing\vlcHousing` (the main checkout), except to read its `.env.local` as described below. Never merge into `master`, never open a PR, never force-push.

**Environment.**
- Run `pnpm install --frozen-lockfile` if `node_modules` is missing.
- Create your worktree's `.env.local` with ONLY `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET` and `CALENDAR_TOKEN`, copied privately from `D:\workspace\vlcHousing\vlcHousing\.env.local`. The main `.env.local` points `TURSO_DATABASE_URL` at PRODUCTION: never copy `TURSO_*` or `VERCEL_OIDC_TOKEN`, never read `.env.prod`, never print any value.
- Before every `pnpm db:push`, `pnpm db:seed`, `pnpm dev`, `pnpm test:e2e` and `pnpm verify`, assert that `TURSO_DATABASE_URL` is unset in the shell and absent from the worktree `.env.local`. If it is present, stop.
- Use pnpm 9.15.5 only. A global pnpm 11 may shadow nested calls (`pnpm verify` runs `pnpm lint` etc.), and pnpm 11 ignores `pnpm.overrides`. Use `corepack pnpm@9.15.5 …`, or put a temporary PATH shim first (a `pnpm.cmd` that runs `corepack pnpm@9.15.5 %*`). Prove the version with `pnpm -v` through the same PATH as `pnpm verify`.
- Run `pnpm db:push` and `pnpm db:seed` against the worktree's own local `data/properties.db`.
- Dev server: `pnpm dev -p <your port>` (NOT `pnpm dev -- -p`).
- A stale `.next` can break `pnpm build` (`next/font` TypeError): delete `.next` and retry.

**Gates.** Gate 1 is already approved by the user through the coordinator; do not stop for approval. Write tests first (TDD: red → green). Logic stays pure in `src/lib/`. Every function you write or touch has cyclomatic complexity ≤ 10; legacy functions already over 10 must not get worse (record their base values). Keep PL/EN translation parity, ≥ 44 px touch targets and 0 console errors.

**Schema changes are ADDITIVE** (user decision 2026-10-25). `initializeDatabase()` runs `CREATE TABLE IF NOT EXISTS`, adds missing columns and inserts default rows on every environment, including production (`master` auto-deploys to Vercel Production on Turso). Destructive or data-rewriting steps run only when `shouldRunDestructiveMigrations()` allows. New columns go in both the base DDL and `localSchemaAdditions`, plus a remote-mode test simulated with a local temp file (never a real remote URL). Household data stays.

**WIP checkpoints (D10).** Make local commits `wip(#41.<n>): <step>` at milestones: failing tests written, tests green, docs done. Push them along with the final commit. Never squash, rebase or force-push. If your worktree already has commits or uncommitted changes from an earlier attempt, review them and continue from them; never discard them.

**Real-run proof (required).** Drive the live app on your worktree dev server with its real local SQLite, at 1440×900 and 390×844, in EN and PL. Cover success and rejection paths, with 0 console/page errors and ≥ 44 px for every control you touch. Use T3 preview tools via ToolSearch (`preview_open`, `preview_snapshot`, `preview_resize`, `preview_evaluate`), or a Playwright script as a fallback. For pure logic, the check covers wherever the logic first surfaces. Run `pnpm test:e2e` for anything touching UI, E2E or the schema. Save the commands, scenarios, observed results and screenshots to `.scratch/roadmap-trip-planner/evidence/41-<n>/real-run.md`.

**Quality gate.** Run `pnpm verify` (lint + test + build) and `pnpm test:e2e`, and report the real output. A failing gate is a blocker, never "mostly green". Note pre-existing failures separately, with proof that they fail on `master` too. Save the logs as committed `.txt` files under your evidence folder.

**Docs (mandatory).** Write `.scratch/roadmap-trip-planner/evidence/41-<n>/docs-impact.md`. Mark every document *changed*, *change requested* or *no change needed*, each with a one-line reason:
- `ROADMAP.md`, `CONTEXT.md`, `AGENTS.md`, `README.md`, `QUICK_START.md`;
- every file under `docs/`, including `docs/research/`, `docs/agents/` and `docs/deployment-runbook.md`;
- your ticket file;
- module header comments and JSDoc on functions whose behaviour changed.

Ownership:
- The shared root docs (`ROADMAP`, `CONTEXT`, `AGENTS`, `README`, `QUICK_START`) are coordinator-owned. Do NOT edit them; give the exact replacement text instead.
- Edit everything else your ticket makes stale yourself: files under `docs/`, code comments, and your own ticket's acceptance-criteria checkboxes (tick only your own).
- Superseded *documents* (historical reports under `docs/`) get a dated "Superseded by …" banner. In living docs, simply replace stale facts.
- Never leave old facts in place.

**Commit.** Final commit `feat(#41.<n>): <ticket title>`, with normal hooks (never `--no-verify`), ending with the line `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` (or your own model's attribution). Push the branch with `git push -u origin <branch>`. No PR and no merge.

**Return.**
- The pushed SHA, the touched files, and test counts (unit tests and files).
- E2E and real-run results.
- Acceptance criteria met and unmet, with reasons.
- The `docs-impact.md` path and a summary of the changes requested from the coordinator.
- Complexity notes, open questions, and every model family that contributed.

**Guardrails.** No `.env.prod`, Turso or remote DB access. Don't touch other branches or PRs, and don't change GitHub issues. Don't delete pet features. Don't edit `src/components/workspaces/RoadTripWorkspace.tsx` in W3: the rewire belongs to #41.6.

**README decision log.** `.scratch/roadmap-trip-planner/README.md` (committed) wins over the tickets. Read it, plus `AGENTS.md`, `CONTEXT.md` and `docs/research/route-alternatives-2026.md`. Unknown toll amounts are `NaN` and must stay incomplete, never zero. Record any disagreement in your return.
