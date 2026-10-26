# Ticket #41.6: Re-plan Options, Overnight Locking & Road Trip Workspace Rewire

**Module**: `src/lib/calculators/trip_replan.ts` (pure), `src/components/workspaces/RoadTripWorkspace.tsx`, `src/components/transit/TripDayPlan.tsx`, `TransitHotelVaultCard.tsx`, `TransitHotelPassModal.tsx`, `transit_hotels.ts`, `e2e/transit_execution.spec.ts`  
**Branch**: `feat/41-6-replan-and-workspace`  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`, `ui-styling`  
**Priority**: **Tier 1 (Must-have before 2026-11-01)**  
**Depends on**: #41.2, #41.3, #41.4, #41.5

---

## 🎯 Context & Objective
This ties everything together. The Road Trip workspace shows the **active plan day by day** and the current position. When reality drifts, it offers **ranked re-plan options** and **never** silently moves a locked hotel or the pinned arrival. The hotel vault becomes the list of planned and locked overnight stays, for any number of nights, checked against vehicle height.

---

## 🏗️ Architectural Specification

### 1. `trip_replan.ts` (pure)
`suggestReplans({ route, settings, position, now, lockedStays, daylight? })` re-runs `planTrip` from the current position. If `slackMinutes < 0`, or a day breaks a limit, it generates candidates and ranks them:

| Option kind | Effect | Typical cost shown |
| :--- | :--- | :--- |
| `extend_today` | Use remaining block/cap headroom today (up to `maxBlockMinutes` / `maxDailyDrivingMinutes`) | "+55 min at the wheel today, arrives after dark" |
| `start_earlier_tomorrow` | Earlier start, within reason (not before 05:30) | "Start 06:15 tomorrow" |
| `add_night` | One more day; arrival anchor moves only if the user accepts | "+1 night (~€100), arrive Sat 13:00" |
| `shift_arrival` | Keep days, move the pinned arrival later | "Arrive 16:40 instead of 15:00" |
| `change_unlocked_stay` | Move a *suggested* (not locked) overnight to another candidate | "Sleep in Montélimar instead of Valence" |

- Ranking: hard-limit-free options first, then fewest warnings, then smallest change to the pinned arrival, then cost.
- Options that would touch a **locked stay** are marked `requiresUnlock` and are never auto-applied.
- When ahead of schedule (`slackMinutes > 90`), offer "finish earlier" or "longer break" variants.

### 2. Workspace rewire (`RoadTripWorkspace.tsx`)
Top to bottom:
1. **Header:** active route name, derived departure → arrival, slack badge (on track / X behind / X ahead), and km done / total from the catalog.
2. **`WhereAreWeCard`** (#41.5).
3. **Re-plan banner:** appears only when options exist. Shows the top 3 options with an "Apply" button (persists via `saveTripSettingsAction` / stay actions).
4. **`TripDayPlan`:** one card per day with its blocks, stops, start/end times, overnight node, warnings, and a lock state.
5. **`RouteComparisonCards`** (#41.4), collapsed by default once the trip has started.
6. Existing cards stay: packing, expense log (now with the computed baseline), roadside protocols, emergency, pocket card, DGT.

Remove all remaining reads of `getDefaultCheckpoints`, `ROUTE_A_WAYPOINTS` (checkpoint use) and the deprecated distance shims from #41.1.

### 3. Hotel vault → overnight stays
- `TransitHotel.nightNumber: 1 | 2 | 3` becomes `nightIndex: number`, sourced from `trip_overnight_stays`.
- "Lock" flow: from a suggested night, enter hotel name, address, booking ref, rate, parking fee and garage height. The form warns if `garageHeightLimitM < vehicleHeightWithBoxM + 0.05`.
- **Remove pet fields** from the vault and check-in pass (`PetPolicy`, `dogName`, dog surcharge totals). If the profile has pets again, #41.9 decides how they come back.
- The navigation deep-link and QR check-in pass keep working for locked stays.

### 4. E2E
Rewrite `e2e/transit_execution.spec.ts` around the new journey:
- open Road Trip and see the derived 4-day plan for arrival on Fri 2026-11-06;
- check in at a node, simulate a delay by checking in late, and see the re-plan banner;
- apply `extend_today` and see the plan update;
- lock a hotel, and confirm a later option that would move it shows `requiresUnlock`.

---

## ✅ Acceptance Criteria
- [x] Unit tests: each option kind is generated where applicable. Locked stays are never moved. Ranking order is deterministic. Being ahead of schedule produces the right variants.
- [x] No in-memory-only trip state remains in the workspace (reload keeps everything). (#41.6b)
- [x] Hotel vault supports 0–6 nights and the height check. No pet fields remain. (#41.6d; vault/pass only, D17.)
- [x] Rewritten E2E spec green on desktop and the mobile project. (#41.6b: journey and D3 checks on chromium, offline check-in on mobile-chromium; 58 E2E passed.)
- [ ] PL/EN parity, 0 console errors, ≥ 44 px touch targets verified via Chrome DevTools MCP.
- [x] `ROADMAP.md`, `CONTEXT.md` and `AGENTS.md` module list updated: remove the "3 stops (Schwabach, Valence, Girona)" and "€662.33" claims. (Docs sync PR `docs/41-w4-sync`, 2026-10-26; the remaining mentions are explicitly labelled as history.)
- [x] `pnpm verify` and `pnpm test:e2e` green for the completed parent ticket. Final run on master `5829012` (2026-10-26, isolated checkout, local SQLite, Node 24.21.0; CI on Node 20.x): `tsc --noEmit` exit 0, `pnpm verify` exit 0 (1,092 unit tests in 86 files), `pnpm build` exit 0, 61 E2E passed; logs `evidence/W4/final-master-*.txt`. Earlier scoped delivery: #41.6a passed 1,025 unit / 75 files and 52 E2E; #41.6c passed 1,010 unit / 74 files and 54 E2E. #41.6d scoped gates are recorded in evidence/41-6d. These branch gates do not complete the remaining sub-tickets.

## 🚫 Out of scope
Sunset computation (#41.7), map changes (#41.8), push notifications.

## #41.6a delivery boundary (2026-10-25)

The pure re-plan engine delivers all five behind-schedule kinds, finish-earlier and longer-break variants, deterministic ranking, explicit arrival-move and unlock flags, and hotel-only cost differences. Suggested nights never become bookings. Daylight samples block ends along segment geometry and reports minutes before sunrise/after sunset. `forbid` rescheduling remains deferred by D12.

The workspace, persistence/apply/undo, hotel vault, translations, rewritten E2E journey and mounted daylight UI belong to other W4 sub-tickets. Their checkboxes remain open. See evidence/41-6a/real-run.md and docs-impact.md for the verified boundary and coordinator changes.

## #41.6d delivery scope (2026-10-25)

The vault now derives suggestions from the saved plan and reads persisted overnight details. Hotel name, address, booking reference, nightly rate, parking fee and garage height are saved through the existing stay actions. Measured clearance uses a 0.05 m margin; unknown vehicle or garage height never shows a passed check. Lock and cancel survive reload and are shared by both partners. Navigation uses the booked address, not approximate town coordinates. The QR pass has no pet fields. Household pet data and the pocket-card pet panel are unchanged.

Only the vault acceptance criterion is checked here. Workspace rewiring, re-plan options and the remaining shared criteria belong to the other W4 sub-tickets. See `../evidence/41-6d/` for verification and coordinator-owned documentation requests.

## #41.6c delivery — 2026-10-25

Scoped automated gates: 1,010 unit tests in 74 files and 54 E2E passed on the #41.6c branch. This does not complete the parent ticket.

- [x] Trunk capacity initializes from the saved trunk budget (default 180 kg).
- [x] Zero-capacity fitted roof box shows a full red bar with cargo and an empty bar without cargo.
- [x] Settings → vehicle fitted switch persists through the existing profile action; existing cargo remains counted; new roof placement is rejected when unfitted.
- [x] Browser regression covers switch off → hidden roof bar/rejected placement → switch on → restored bar, including reloads.
- [x] Unused EN/PL transit expense subtitle removed after confirming no readers.
- [x] Three OFL font families use local Latin/Latin Extended WOFF2; CSS variables, weights and italics retained; blocked-Google-host build passes.
- [x] Both viewport sizes and EN/PL live journeys passed with zero errors and measured 44 px controls; typography comparison passed.

Evidence: [real run](../evidence/41-6c/real-run.md), [docs impact](../evidence/41-6c/docs-impact.md). The parent replan/workspace/vault ACs and coordinator-owned root docs remain outside 6c; no other whole AC is checked here.

## #41.6b delivery - 2026-10-25

Road Trip workspace rewired: header with route, derived departure/target arrival, slack badge and km done/total; `WhereAreWeCard` with the check-in outbox; re-plan banner (top 3 options, D18 apply semantics, undo toast); `TripDayPlan` with daylight; `RouteComparisonCards` (collapsed once the trip has started) and `TripSettingsPanel`. `getDaylight` is the default provider in `compareRoute` (header cost context, comparison cards) and the workspace plan; persisted `computeSavedTrip` columns stay daylight-free so `darkness: forbid` cannot block saving (D12). Applied suggested overnights are saved as suggested stay rows (held stops), never locked bookings.

Scoped gates: 1,072 unit tests in 80 files, tsc exit 0, `pnpm verify` exit 0, 58 E2E passed. Still open on the parent: the PL/EN + 0 console errors + 44 px AC (measured with Playwright on the touched surface, not Chrome DevTools MCP, and pre-existing sub-44 px controls remain in the map and packing card), the root-docs AC (coordinator-owned) and the whole-parent gate AC. Evidence: [real run](../evidence/41-6b/real-run.md), [docs impact](../evidence/41-6b/docs-impact.md).
