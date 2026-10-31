# Builder brief — #68 "Choose a different departure time for an individual day"

You are the BUILDER for one ticket. Work ONLY in this checkout:
`C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (the folder name is historical), branch
`feat/68-day-departure-exception`, base = origin/master `b084da3fc5243a7b67768be8013b72ba4fcf8cb0` (#66 and #67 merged) plus one
coordinator records commit. Leave the coordinator's records alone except where this brief says to update them.

Hard rules: never commit, never push, never merge, never open/edit PRs or issues, never touch the main checkout
`D:/workspace/vlcHousing/vlcHousing` or any other worktree, never apply/drop the shared git stash, never read
`.env.prod`, never access Turso/remote/production databases, never edit the household's real trip data, never ask
questions (nobody will answer — decide per the rules below, record the decision, continue). Report results and stop.

## Read first (in this checkout)

1. `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` — batch rules. Sections **2**, **5**, **7 → #68**,
   **8** and **8a** apply to you directly.
2. `.scratch/adjustable-road-trip-final/evidence/68/issue-live.md` — live acceptance criteria.
3. **The #66 and #67 contracts you must use:** `.scratch/adjustable-road-trip-final/evidence/67/HANDOFF.md` (dated `dayDrivingAllowances` on `trip_plan`, `previewDrivingAllowance`, `DrivingAllowancePanel`, already-driven basis, rules kept when absent; extend this dated-rule contract, do not bypass it) and the #66 contract: `.scratch/adjustable-road-trip-final/evidence/66/HANDOFF.md` and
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

## The ticket (#68) — from section 7

- Set/clear a departure time (e.g. 09:30) for a chosen FUTURE trip date; the normal start (`dailyStartTime`) stays the
  default elsewhere. Show it on the correct day in local time (Warsaw vs Madrid days: use the existing time helpers in
  `trip_planner_time.ts`, not hand-made offsets).
- Recalculate driving, breaks, overnight choices, daylight and arrival without rewriting past driving (completed days
  and recorded progress untouched).
- Show booking conflicts (held/booked stays whose date/place the change would break), require confirmation before
  moving the arrival, reject infeasible saves (client AND server, like #67).
- Saves through the #66 path, with the #67 day rules preserved. Prefer extending the existing dated-rule storage
  (e.g. an optional departure time on a dated rule, or a sibling nullable JSON column) over a new table; additive,
  idempotent, fresh AND existing SQLite tested. Planner stays pure; `computeSavedTrip` stays daylight-free.
- Tests: ordinary and boundary dates (first/last trip day, a date in Spain vs Poland, past date rejected), interaction
  with #67 today's allowance and daylight waits, updated documents/stays/cost consumers; EN/PL.
- Where a departure exception and the #67 panel meet, prefer ONE adjustment surface (extend `DrivingAllowancePanel`
  or place the control beside it) over a parallel screen. Use plain words; a time picker (`type="time"`) for the
  departure time is preferred over free text.
- Isolated test data for the 3 November ~12:00 / 6 November ~15:00 scenario only. Never change household data.
- Keep all section-5 protections. Smallest feature that meets the criteria (section 2).
- Tests first with an OBSERVED red baseline saved to `evidence/68/red-*.txt`. Complexity ≤ 10 for new/touched
  functions; existing higher ones not worse (`evidence/68/complexity.md`). Rule of three; no new packages.

## Environment and gates

- Before ANY install/seed/dev/build/verify/E2E run, in the same PowerShell command run
  `. ./.scratch/adjustable-road-trip-final/assert-local.ps1`. pnpm 9.15.5 only.
- Gates with logs in `evidence/68/`: `corepack pnpm@9.15.5 exec tsc --noEmit` (typecheck.txt), `pnpm verify`
  (verify.txt), `pnpm test:e2e` with `E2E_PORT=3166` (e2e.txt). Stop only processes you started.
- Browser proof of the departure-exception journey (set, preview, booking conflict, arrival confirmation, save, reload,
  partner view, clear) at 1440×900 and 390×844, EN and PL, Playwright Chromium on the isolated app, into `evidence/68/browser/` with
  `observations.json` (control sizes ≥ 44 px, zero console/page errors). Write E2E screenshots to paths that do not
  overwrite earlier tickets' evidence. No DevTools/Safari/Firefox/phone claims.

## Documentation you must deliver (section 8a)

1. `AGENTS.md`: planner bullet (departure-exception input), trip-settings/persistence bullets,
   the new UI surface, and the "Adaptive trip planning" section. Current-state and short.
2. `CONTEXT.md`: "departure exception" and related terms.
3. `evidence/68/HANDOFF.md` for #69–#70 (#70 must restore these exceptions): what exists (paths),
   contracts, decisions, limits, protecting tests.
4. `evidence/68/VERIFICATION.md`: red baseline, commands, results, browser observations.

## Report back

Changed files, decisions with reasons (they go to "Decisions for Patryk to review"), red baseline and gate results
with log paths, any unmet acceptance item with reason.


After the full E2E run, restore earlier tickets' evidence screenshots it overwrote: `git checkout -- .scratch/adjustable-road-trip-final/evidence/66/browser .scratch/adjustable-road-trip-final/evidence/67/browser` (those paths only).
