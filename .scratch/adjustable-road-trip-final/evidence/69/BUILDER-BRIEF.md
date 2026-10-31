# Builder brief — #69 "Choose tonight's stopping town and search for a hotel"

You are the BUILDER for one ticket. Work ONLY in this checkout:
`C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-66-atomic-trip-saves` (the folder name is historical), branch
`feat/69-tonight-stop-hotel-search`, base = origin/master `0fea49ba89fc6484ac6eb224823c7f4626384df2` (#66, #67 and #68 merged) plus one
coordinator records commit. Leave the coordinator's records alone except where this brief says to update them.

Hard rules: never commit, never push, never merge, never open/edit PRs or issues, never touch the main checkout
`D:/workspace/vlcHousing/vlcHousing` or any other worktree, never apply/drop the shared git stash, never read
`.env.prod`, never access Turso/remote/production databases, never edit the household's real trip data, never ask
questions (nobody will answer — decide per the rules below, record the decision, continue). Report results and stop.

## Read first (in this checkout)

1. `.scratch/adjustable-road-trip-final/ACTIVE-GROUP-PROMPT.md` — batch rules. Sections **2**, **5**, **7 → #69**,
   **8** and **8a** apply to you directly.
2. `.scratch/adjustable-road-trip-final/evidence/69/issue-live.md` — live acceptance criteria.
3. **The #66, #67 and #68 contracts you must use:** `.scratch/adjustable-road-trip-final/evidence/68/HANDOFF.md` (`day_departure_times`, `previewDepartureException`, `withStoredDayRules`, `assertDayRulesWrite`, server "today" only via `src/lib/server_clock.ts#serverNow()` so E2E stays date-independent), `.scratch/adjustable-road-trip-final/evidence/67/HANDOFF.md` (dated `dayDrivingAllowances` on `trip_plan`, `previewDrivingAllowance`, `DrivingAllowancePanel`, already-driven basis, rules kept when absent; extend this dated-rule contract, do not bypass it) and the #66 contract: `.scratch/adjustable-road-trip-final/evidence/66/HANDOFF.md` and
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

## The ticket (#69) — from section 7

- Show tonight's planned stopping area and a small set of reachable LISTED towns (overnight candidates on the active
  composed route) from the current recorded position, using the day's #67/#68 rules, breaks, daylight and fixed
  (booked) stays. Support the normal planned stop and "Stop within another N hours" (user-entered remaining driving
  time). If nothing fits, say so plainly; never invent a place. No arbitrary-town routing.
- Preview the chosen stop's effect on remaining days, Valencia arrival and costs before saving; choosing a town never
  creates a check-in and never advances recorded progress.
- Each suggestion opens a correctly encoded Google Maps hotel search for that town (reuse/extend the existing link code
  in `src/lib/calculators/transit_hotels.ts`; test Polish/Spanish diacritics). No claims about live prices, room
  availability, parking security or height clearance. No hotel API or new package.
- After choosing a hotel outside the app, save hotel name, address and booking link with an explicit **tentative** or
  **booked** state, mapped onto the existing held (`suggested`) / booked (`locked`) stay distinction, reusing
  `trip_overnight_stays` columns where possible (any new column additive, nullable, idempotent; fresh AND existing
  SQLite tested). Saves through the #66 path (`saveCompleteTripAction` / an existing versioned stay writer) with the
  #67/#68 day rules preserved.
- Booked stays stay fixed until explicitly released; explain in EN/PL that release in the app does not cancel the real
  reservation.
- Saved details survive reopening and appear consistently in day cards, the Overnight Stay Vault
  (`TransitHotelVaultCard`) and current travel documents. Prefer extending the existing Road Trip surfaces over a
  parallel screen; plain words.
- Tests: link encoding, unavailable candidates, booking conflicts, safe saves (stale screen, offline refusal), EN/PL.
- Isolated test data for the 3 November ~12:00 / 6 November ~15:00 scenario only. Never change household data.
- Keep all section-5 protections. Smallest feature that meets the criteria (section 2).
- Tests first with an OBSERVED red baseline saved to `evidence/69/red-*.txt`. Complexity ≤ 10 for new/touched
  functions; existing higher ones not worse (`evidence/69/complexity.md`). Rule of three; no new packages.

## Environment and gates

- Before ANY install/seed/dev/build/verify/E2E run, in the same PowerShell command run
  `. ./.scratch/adjustable-road-trip-final/assert-local.ps1`. pnpm 9.15.5 only.
- Gates with logs in `evidence/69/`: `corepack pnpm@9.15.5 exec tsc --noEmit` (typecheck.txt), `pnpm verify`
  (verify.txt), `pnpm test:e2e` with `E2E_PORT=3166` (e2e.txt). Stop only processes you started.
- Browser proof of the tonight's-stop journey (candidates, "within another N hours", nothing fits, preview, hotel search link, save tentative then booked, reload, Vault/day card/documents, partner view, release explanation) at 1440×900 and 390×844, EN and PL, Playwright Chromium on the isolated app, into `evidence/69/browser/` with
  `observations.json` (control sizes ≥ 44 px, zero console/page errors). Write E2E screenshots to paths that do not
  overwrite earlier tickets' evidence. No DevTools/Safari/Firefox/phone claims.

## Documentation you must deliver (section 8a)

1. `AGENTS.md`: tonight's-stop and hotel-details bullets, stay persistence bullets,
   the new UI surface, and the "Adaptive trip planning" section. Current-state and short.
2. `CONTEXT.md`: "tonight's stop", "tentative"/"booked" hotel and related terms.
3. `evidence/69/HANDOFF.md` for #70 (#70 must restore the previous plan including stays and hotel details): what exists (paths),
   contracts, decisions, limits, protecting tests.
4. `evidence/69/VERIFICATION.md`: red baseline, commands, results, browser observations.

## Report back

Changed files, decisions with reasons (they go to "Decisions for Patryk to review"), red baseline and gate results
with log paths, any unmet acceptance item with reason.


After the full E2E run, restore earlier tickets' evidence screenshots it overwrote: `git checkout -- .scratch/adjustable-road-trip-final/evidence/66/browser .scratch/adjustable-road-trip-final/evidence/67/browser .scratch/adjustable-road-trip-final/evidence/68/browser` (those paths only).
