# #41.4 updated-master integration — 2026-10-25

Worktree: `C:/Users/wiecz/.t3/worktrees/vlcHousing/t3-03b2182c`.
Branch: `feat/41-4-route-costs-and-cards`.
Original reviewed head: `4f65152fb1ea962409d9036259583459877b9dd4`.
Merged base: `303a2aabe3f71768e99f07b907c0e4c59563f95c` (#41.5 / PR45).

Initial status was clean. The original five #41.4 commits, including all WIP checkpoints, are retained. Used fetch followed by `git merge --no-commit --no-ff origin/master`; no rebase, squash, reset, force-push, PR creation or master change. The final commit is a two-parent merge commit.

## Conflicts and resolution

Only `package.json` and `pnpm-lock.yaml` conflicted: #41.4 added happy-dom while #41.5 added jsdom 29.1.1. Reused master's package/lock and switched `route_settings.test.ts` to jsdom. Dependency files match master exactly; no jsdom 30, no duplicate DOM environment. Frozen install succeeded with pnpm 9.15.5. Retained the expanded Vitest test.{ts,tsx} discovery and Testing Library.

Translations and deployment runbook merged automatically. A runnable probe confirms both 75-key routeCosts namespaces equal original #41.4 and both 27-key whereAreWe namespaces equal merged #41.5, with EN/PL key parity. Both new card sets, the queue and position modules survive. All remain unmounted until #41.6. No production function or behavior was changed by conflict resolution, so no additional browser resmoke was required. Existing client-only check-in idempotency limits remain documented.

The approved single hotel-rate column/default and additive migration, selected-pin behavior, trip equipment action, profile vehicle action, unknown French costs and labelled expense estimate are retained. No pet feature or legacy workspace edit. No additional complexity introduced; previous #41.4 measurements still apply.

## Runtime and isolation

All validation child processes used actual Node 20.20.2, with pnpm 9.15.5 first on PATH. `integration-runtime.txt` records the executable, pnpm version and jsdom version; translation probe also records its actual Node executable. The environment setup checks the exact worktree, rejects shell TURSO_DATABASE_URL and any TURSO setting in its .env.local. No .env.prod or remote database was used; only worktree local SQLite and isolated `.e2e/properties.db`.

## Validation

- Frozen install passed: `integration-frozen-install.txt`.
- Affected tests passed: 58 tests / 8 files, including both cards, persistence, positions and queue: `integration-targeted.txt`.
- Full verify passed: lint, 940 tests / 71 files, production build: `integration-verify.txt`. Existing img/useEffect warnings remain warnings.
- Explicit TypeScript check passed: `integration-typecheck.txt` (empty output, exit 0).
- Both namespaces preserved and bilingual parity passed: `integration-translations.txt`; runnable probe: `integration-translations.ts`.
- E2E result recorded after completion in the addendum below.

Reproduce from this worktree by dot-sourcing `integration-env.ps1`, then running `pnpm install --frozen-lockfile`, the test command printed in `integration-targeted.txt`, `pnpm verify`, `pnpm exec tsc --noEmit`, `pnpm exec tsx .scratch/roadmap-trip-planner/evidence/41-4/integration-translations.ts`, and `pnpm test:e2e`.

Earlier Google review cleared only the old head; it is not claimed as review of this merge. The coordinator will review the new delta after push. Model family for this integration: OpenAI Codex only. No open implementation questions; original deferred acceptance criteria remain deferred to #41.6.

E2E completion: **51 passed (2.2m)** on Node 20.20.2, including the computed €100 receipt/reload regression and mobile offline journey. `integration-e2e.txt` contains the complete output. All required checks passed; there are no unresolved integration findings. No additional db:push/seed was needed because no schema changed in this merge; persistence tests and E2E bootstrap exercised local databases.
