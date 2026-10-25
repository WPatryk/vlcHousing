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
- [ ] Unit tests: each option kind is generated where applicable. Locked stays are never moved. Ranking order is deterministic. Being ahead of schedule produces the right variants.
- [ ] No in-memory-only trip state remains in the workspace (reload keeps everything).
- [x] Hotel vault supports 0–6 nights and the height check. No pet fields remain. (#41.6d; vault/pass only, D17.)
- [ ] Rewritten E2E spec green on desktop and the mobile project.
- [ ] PL/EN parity, 0 console errors, ≥ 44 px touch targets verified via Chrome DevTools MCP.
- [ ] `ROADMAP.md`, `CONTEXT.md` and `AGENTS.md` module list updated: remove the "3 stops (Schwabach, Valence, Girona)" and "€662.33" claims.
- [ ] `pnpm verify` and `pnpm test:e2e` green.

## 🚫 Out of scope
Sunset computation (#41.7), map changes (#41.8), push notifications.


## #41.6d delivery scope (2026-10-25)

The vault now derives suggestions from the saved plan and reads persisted overnight details. Hotel name, address, booking reference, nightly rate, parking fee and garage height are saved through the existing stay actions. Measured clearance uses a 0.05 m margin; unknown vehicle or garage height never shows a passed check. Lock and cancel survive reload and are shared by both partners. Navigation uses the booked address, not approximate town coordinates. The QR pass has no pet fields. Household pet data and the pocket-card pet panel are unchanged.

Only the vault acceptance criterion is checked here. Workspace rewiring, re-plan options and the remaining shared criteria belong to the other W4 sub-tickets. See `../evidence/41-6d/` for verification and coordinator-owned documentation requests.
