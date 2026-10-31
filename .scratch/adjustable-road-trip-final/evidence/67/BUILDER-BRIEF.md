# Builder brief — #67 "Change today's driving allowance and recalculate the remaining trip"

You are the BUILDER for one ticket. Work ONLY in this checkout:
`C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (the folder name is historical), branch
`feat/67-day-driving-allowance`, base = origin/master `3430f8fc20601ec269a422849b9868e26c1d69d2` (#66 merged) plus one
coordinator records commit. Leave the coordinator's records alone except where this brief says to update them.

Hard rules: never commit, never push, never merge, never open/edit PRs or issues, never touch the main checkout
`D:/workspace/vlcHousing/vlcHousing` or any other worktree, never apply/drop the shared git stash, never read
`.env.prod`, never access Turso/remote/production databases, never edit the household's real trip data, never ask
questions (nobody will answer — decide per the rules below, record the decision, continue). Report results and stop.

## Read first (in this checkout)

1. `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` — batch rules. Sections **2**, **5**, **7 → #67**,
   **8** and **8a** apply to you directly.
2. `.scratch/adjustable-road-trip-final/evidence/67/issue-live.md` — live acceptance criteria.
3. **The #66 contract you must use:** `.scratch/adjustable-road-trip-final/evidence/66/HANDOFF.md` and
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

## The ticket (#67) — from section 7

- An explicit adjustment view, available before any delay warning. Scope: "Today only" (default; tied to that local
  trip date, expires by date) or "Every remaining day" (future default; completed days untouched).
- A chosen allowance such as 12 h driving, breaks counted separately. Explain conflicts with block/daylight rules
  instead of overriding them. Extend the pure planner (`src/lib/calculators/trip_planner*.ts`) with day-specific
  limits; it stays free of clock, I/O and randomness; the 10 h default and block rules apply unless an exception is
  set.
- Recalculate later days from the latest recorded position and the remaining route; a farther stop never advances
  recorded progress.
- The preview shows today's endpoint, driving and break time, daylight effects, remaining nights, Valencia arrival and
  cost change. Unknown tolls stay labelled unknown, never zero.
- Moving the arrival needs explicit acceptance in the UI. An infeasible proposal can be inspected but never saved.
- Saves through the #66 path. The other partner sees the same rules; reopened documents, map, stays, header and budget
  agree.
- Tests: calculation, persistence, browser; progress after midnight; today-only exception expiring by date; EN/PL.
- Scenario data: isolated test data for a 3 November 2026 ~12:00 departure / 6 November ~15:00 arrival. Never change
  the household's real settings or the seed defaults automatically.
- Persist the rule additively (e.g. a nullable column / small JSON on `trip_plan`, or a tiny table) inside the
  startup's idempotent additive migrations; tested on fresh AND existing local SQLite. Keep `computeSavedTrip`
  daylight-free; the saved plan must reflect the saved rule so header/documents/budget agree with the workspace.
- Keep all section-5 protections (#62 early final-day start rule unchanged, #63/#64 guards, held vs locked, D18,
  D22/D24, D23). Prefer the smallest feature that meets the acceptance criteria (section 2).
- Tests first with an OBSERVED red baseline saved to `evidence/67/red-*.txt`. Complexity ≤ 10 for new/touched
  functions; existing higher ones not worse (`evidence/67/complexity.md`). Rule of three; no new packages.

## Environment and gates

- Before ANY install/seed/dev/build/verify/E2E run, in the same PowerShell command run
  `. ./.scratch/adjustable-road-trip-final/assert-local.ps1`. pnpm 9.15.5 only.
- Gates with logs in `evidence/67/`: `corepack pnpm@9.15.5 exec tsc --noEmit` (typecheck.txt), `pnpm verify`
  (verify.txt), `pnpm test:e2e` with `E2E_PORT=3166` (e2e.txt). Stop only processes you started.
- Browser proof of the new adjustment view (preview, infeasible inspect, arrival confirmation, save, reload, partner
  view) at 1440×900 and 390×844, EN and PL, Playwright Chromium on the isolated app, into `evidence/67/browser/` with
  `observations.json` (control sizes ≥ 44 px, zero console/page errors). Write E2E screenshots to paths that do not
  overwrite earlier tickets' evidence. No DevTools/Safari/Firefox/phone claims.

## Documentation you must deliver (section 8a)

1. `AGENTS.md`: planner bullet (day-specific allowance input), trip-settings/persistence bullets (new column/rule),
   the new UI surface, and the "Adaptive trip planning" section. Current-state and short.
2. `CONTEXT.md`: "day-specific driving allowance" (today only vs every remaining day) and related terms.
3. `evidence/67/HANDOFF.md` for #68–#70 (#68 builds on these day rules; #70 must restore them): what exists (paths),
   contracts, decisions, limits, protecting tests.
4. `evidence/67/VERIFICATION.md`: red baseline, commands, results, browser observations.

## Report back

Changed files, decisions with reasons (they go to "Decisions for Patryk to review"), red baseline and gate results
with log paths, any unmet acceptance item with reason.
