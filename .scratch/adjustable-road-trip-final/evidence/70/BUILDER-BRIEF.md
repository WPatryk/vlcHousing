# Builder brief — #70 "Restore the previous plan after reopening the app"

You are the BUILDER for one ticket. Work ONLY in this checkout:
`C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (the folder name is historical), branch
`feat/70-restore-previous-plan`, base = origin/master `c9dc81a47368289087fa7f7dc530c1abde7b141a` (#66–#69 merged) plus one
coordinator records commit. Leave the coordinator's records alone except where this brief says to update them.

Hard rules: never commit, never push, never merge, never open/edit PRs or issues, never touch the main checkout
`D:/workspace/vlcHousing/vlcHousing` or any other worktree, never apply/drop the shared git stash, never read
`.env.prod`, never access Turso/remote/production databases, never edit the household's real trip data, never ask
questions (nobody will answer — decide per the rules below, record the decision, continue). Report results and stop.

## Read first (in this checkout)

1. `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` — batch rules. Sections **2**, **5**, **7 → #70**,
   **8** and **8a** apply to you directly.
2. `.scratch/adjustable-road-trip-final/evidence/70/issue-live.md` — live acceptance criteria.
3. **The #66–#69 contracts you must use:** `.scratch/adjustable-road-trip-final/evidence/69/HANDOFF.md` (tonight's stop, `booking_url`, tentative/booked = suggested/locked, `writeSuggestedStay` partial-update rule, `CLEARED_STAY_DETAILS`), `.scratch/adjustable-road-trip-final/evidence/68/HANDOFF.md` (`day_departure_times`, `previewDepartureException`, `withStoredDayRules`, `assertDayRulesWrite`, server "today" only via `src/lib/server_clock.ts#serverNow()` so E2E stays date-independent), `.scratch/adjustable-road-trip-final/evidence/67/HANDOFF.md` (dated `dayDrivingAllowances` on `trip_plan`, `previewDrivingAllowance`, `DrivingAllowancePanel`, already-driven basis, rules kept when absent; extend this dated-rule contract, do not bypass it) and the #66 contract: `.scratch/adjustable-road-trip-final/evidence/66/HANDOFF.md` and
   `WRITER-INVENTORY.md`. Every plan/stay write goes through `saveCompleteTripAction` (or an existing versioned writer)
   inside one transaction, carries `expectedPlanVersion` (`claimPlanVersion`), plus `expectedRouteId` /
   `expectedEntryLeg` / `expectedConnection`; UI reads the version from `TripVersionContext`, shows
   `TripWriteFeedback`, refuses offline edits with `assertTripOnline`, and remounts drafts when the version changes. Do
   NOT invent a parallel save path or a second version mechanism.
4. `AGENTS.md` (trip planner bullets and "Adaptive trip planning"), `CONTEXT.md`, `docs/agents/domain.md`.
5. Skills: TDD `C:/Users/wiecz/.agents/skills/tdd/SKILL.md`; ponytail
   `C:/Users/wiecz/.claude/plugins/marketplaces/ponytail/skills/ponytail/SKILL.md`; cyclomatic complexity
   `C:/Users/wiecz/.claude/plugins/marketplaces/cyclomatic-complexity-skill/skills/cyclomatic-complexity/SKILL.md`;
   domain-modeling only for `CONTEXT.md`.

## The ticket (#70) — from section 7

- Store exactly ONE previous successful plan (settings including `dayDrivingAllowances` and `dayDepartureTimes`, and the
  affected overnight/hotel details including `booking_url` and held/booked status) in the SAME transaction as each
  successful plan edit. A failed or rejected edit cannot replace it. No history/timeline (a single row or a single
  nullable JSON column is enough; additive, idempotent, fresh AND existing SQLite tested). Decide and record which
  writers capture it (every plan/stay writer in `evidence/66/WRITER-INVENTORY.md`, or a documented subset with reasons).
- Available after reopening and on the other partner's device until the next successful edit.
- Preview the restore from the current time (server: `serverNow()`) and latest recorded progress; never delete
  check-ins, never move recorded progress back. Keep booking protections (a booked stay is never silently released or
  overwritten), confirm before moving the arrival, explain an infeasible restore instead of applying it (client AND
  server).
- Restore hotel details and town identifiers, without claiming to cancel or restore any outside booking (EN/PL copy).
- Same complete-save and outdated-screen protection (#66 path, `expectedPlanVersion`). Tests: newer progress since the
  previous plan, competing partner edits, reload, save failure (rollback leaves both current and previous plan intact).
- Prefer one consistent "previous plan" concept over the current in-session undo in `ReplanBanner` coexisting as a
  second path; keep existing undo behaviour working unless the replacement is proven by tests. Record the choice.
- Isolated test data for the 3 November ~12:00 / 6 November ~15:00 scenario only. Never change household data.
- Keep all section-5 protections. Smallest feature that meets the criteria (section 2).
- Tests first with an OBSERVED red baseline saved to `evidence/70/red-*.txt`. Complexity ≤ 10 for new/touched
  functions; existing higher ones not worse (`evidence/70/complexity.md`). Rule of three; no new packages.

## Environment and gates

- Before ANY install/seed/dev/build/verify/E2E run, in the same PowerShell command run
  `. ./.scratch/adjustable-road-trip-final/assert-local.ps1`. pnpm 9.15.5 only.
- Gates with logs in `evidence/70/`: `corepack pnpm@9.15.5 exec tsc --noEmit` (typecheck.txt), `pnpm verify`
  (verify.txt), `pnpm test:e2e` with `E2E_PORT=3166` (e2e.txt). Stop only processes you started.
- Browser proof of the restore journey (previous plan visible after reload and on the partner's device, preview from newer progress, infeasible restore explained, arrival confirmation, restore save, outdated screen) at 1440×900 and 390×844, EN and PL, Playwright Chromium on the isolated app, into `evidence/70/browser/` with
  `observations.json` (control sizes ≥ 44 px, zero console/page errors). Write E2E screenshots to paths that do not
  overwrite earlier tickets' evidence. No DevTools/Safari/Firefox/phone claims.

## Documentation you must deliver (section 8a)

1. `AGENTS.md`: previous-plan bullets, persistence bullets (what is captured, by which writers),
   the new UI surface, and the "Adaptive trip planning" section. Current-state and short.
2. `CONTEXT.md`: "previous plan" / "restore" and related terms.
3. `evidence/70/HANDOFF.md` for future work (the batch ends here; describe the final state of the adjustable trip plan for the next maintainer): what exists (paths),
   contracts, decisions, limits, protecting tests.
4. `evidence/70/VERIFICATION.md`: red baseline, commands, results, browser observations.

## Report back

Changed files, decisions with reasons (they go to "Decisions for Patryk to review"), red baseline and gate results
with log paths, any unmet acceptance item with reason.


After the full E2E run, restore earlier tickets' evidence screenshots it overwrote: `git checkout -- .scratch/adjustable-road-trip-final/evidence/66/browser .scratch/adjustable-road-trip-final/evidence/67/browser .scratch/adjustable-road-trip-final/evidence/68/browser .scratch/adjustable-road-trip-final/evidence/69/browser` (those paths only).
