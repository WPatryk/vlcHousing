# Builder brief — #66 "Save a complete trip change safely for both partners"

You are the BUILDER for one ticket. Work ONLY in this checkout:
`C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves`, branch `feat/66-atomic-trip-saves`,
base = origin/master `85797f776f83c6107a07bde1456751e2a959a97a` (HEAD is still that commit; the coordinator has
added uncommitted records under `.scratch/adjustable-road-trip-final/` — leave them, add your evidence there).

Hard rules: never commit, never push, never merge, never open/edit PRs or issues, never touch the main checkout
`D:/workspace/vlcHousing/vlcHousing` or any other worktree, never apply/drop the shared git stash, never read
`.env.prod`, never access Turso/remote/production databases, never edit the household's real trip data, never ask
questions (nobody will answer — decide per the rules below, record the decision, continue). Report results and stop.

## Read first (in this checkout)

1. `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` — the batch rules. Sections **2** (unattended
   rules: conservative choices, record decisions), **5** (baseline protections you must preserve), **7 → #66**
   (the ticket brief), **8** (tests/environment) and **8a** (documentation you must deliver) apply to you directly.
2. `.scratch/adjustable-road-trip-final/evidence/66/issue-live.md` — live GitHub body (acceptance criteria).
3. `AGENTS.md`, `CONTEXT.md`, `docs/agents/domain.md`.
4. Skills to follow: TDD `C:/Users/wiecz/.agents/skills/tdd/SKILL.md`; ponytail
   `C:/Users/wiecz/.claude/plugins/marketplaces/ponytail/skills/ponytail/SKILL.md`; cyclomatic complexity
   `C:/Users/wiecz/.claude/plugins/marketplaces/cyclomatic-complexity-skill/skills/cyclomatic-complexity/SKILL.md`;
   domain-modeling only for `CONTEXT.md`. (`ticket-group-executor` is not installed on this PC; the batch prompt's
   lifecycle replaces it.)
5. Earlier batch handoffs: none yet (#66 is first). Earlier-batch records for #64/#65 live in
   `.scratch/adjustable-road-trip-next/` (read-only reference; LEDGER notes the #64 upgrade writer).

## The ticket (#66)

Current gap: `src/components/transit/replan_persistence.ts#persistTransition` saves settings
(`saveTripSettingsAction`), then calls `cancelOvernightStayAction` / `upsertOvernightStayAction` one by one from the
client, so a failure partway leaves a half-saved plan. Route/entry/connection checks do not detect a competing
same-route edit by the other partner.

Code leads: `src/app/actions.ts` (`saveTripSettingsAction`, `upsertOvernightStayAction`, `lockOvernightStayAction`,
`cancelOvernightStayAction`, `upgradeTripConnectionAction`, `saveSetupCoreAction`, `updateRelocationProfileAction`
arrival mirror), `src/lib/actions/trip_validation.ts` (`assertRouteWrite`), `src/db/trip_persistence.ts`,
`src/db/schema.ts` (`trip_plan`, `trip_overnight_stays`), `src/lib/calculators/trip_workspace.ts` (`planTransition`,
apply/undo), `ReplanBanner`, `TripSettingsPanel`, `TransitHotelVaultCard`, existing action/persistence/E2E tests.

Required:
- One server action saves settings and every related held-stop change in ONE database transaction: all or nothing.
  No client-side sequence; no "best-effort undo" called atomic.
- Outdated-screen protection: the smallest reliable plan-version precondition (e.g. an integer version on
  `trip_plan` that every plan/stay writer checks and bumps inside its transaction). FIRST inventory ALL writers of
  `trip_plan` and `trip_overnight_stays` (and the `relocation_profile.moveDate` arrival mirror writers that touch the
  plan) and record the inventory in `.scratch/adjustable-road-trip-final/evidence/66/WRITER-INVENTORY.md`. Every one
  requires the precondition; no optional bypass, no hidden last-write-wins. `upgradeTripConnectionAction` (#64) is in
  the inventory. Check-in writes are progress, not plan edits: decide and record whether they bump/require it (the
  conservative choice is that offline check-ins keep working unchanged — they must not be rejected because of a plan
  version captured before going offline).
- A rejected stale write shows a plain explanation and a reload path (EN + PL), for both partners and direct calls.
  A failure leaves previous settings and hotel details intact with an honest error.
- Offline: schedule/stay changes do not claim success and are not queued; offline check-ins and their queue are
  unchanged.
- Keep route/entry/connection guards (#63/#64), booking protection and confirmation before moving the arrival.
- Schema: additive only, inside the startup's idempotent additive migrations; tested on a fresh AND an existing local
  SQLite file.
- Tests first with an OBSERVED red baseline (save the failing output to `evidence/66/red-*.txt`): a failure in the
  middle of the stay writes on real isolated SQLite, competing partner edits, direct stale writes, and the existing
  apply/undo journey through UI, reload and partner visibility (Playwright, isolated `.e2e` DB).
- Functions you add or touch: cyclomatic complexity ≤ 10; existing higher ones not worse. Record evidence in
  `evidence/66/complexity.md`.
- Rule of three for abstractions; smallest change; do not fix unrelated warnings. No new packages.

## Environment

- Before ANY install/seed/dev/build/verify/E2E run, in PowerShell run
  `. ./.scratch/adjustable-road-trip-final/assert-local.ps1` in the same command (it checks TURSO_* is absent and
  prepends the pinned pnpm 9.15.5 shim). pnpm 9.15.5 only (`corepack pnpm@9.15.5 ...`); no npm/yarn. Dependencies are
  already installed.
- E2E: `pnpm test:e2e` uses the isolated `.e2e/properties.db` and deterministic auth. Pick a free port and set
  `E2E_PORT` (previous batch used 3164). Stop only processes you started.
- Gates to pass and save logs for in `evidence/66/`: `corepack pnpm@9.15.5 exec tsc --noEmit` (typecheck.txt),
  `pnpm verify` (verify.txt), `pnpm test:e2e` (e2e.txt). Record the Node version.
- Browser proof: capture the changed journeys (apply + stale-rejection message + reload) with Playwright Chromium on
  the isolated app at 1440×900 and 390×844, EN and PL, into `evidence/66/browser/`, with touched-control sizes
  (≥ 44 px) and zero console/page errors recorded in `evidence/66/browser/observations.json`. Do not claim Chrome
  DevTools, Safari, Firefox or phone acceptance.

## Documentation you must deliver (section 8a)

1. `AGENTS.md`: module bullets + "Adaptive trip planning" section for the new action, the plan-version precondition
   and which writers carry it, new column(s), UI messages. Current-state and short.
2. `CONTEXT.md`: terms such as plan version / outdated screen / complete save.
3. `.scratch/adjustable-road-trip-final/evidence/66/HANDOFF.md` for the next builders (#67–#70 all save through your
   path): what exists (paths), the contract ("every plan/stay write goes through X and carries Y"), decisions taken,
   known limits, exact protecting tests.
4. `evidence/66/VERIFICATION.md`: red baseline, commands, results, browser observations.

## Report back

Summary of changes (files), the writer inventory outcome, decisions you took (each with reason; these go to
"Decisions for Patryk to review"), the red baseline and final gate results with log paths, and any unmet item.
