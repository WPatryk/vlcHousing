# Plan 001: Make the trip adjustable while travelling

## Status and purpose

- Status: first batch #61–#63 delivered and closed on 30 October 2026 through PRs #72–#74. Eight tickets remain. See ROAD-TRIP-TICKETS.md for current progress.
- Written: 29 October 2026.
- Source baseline inspected: remote master `5c320d12529d121c5a4488c6495c88a70c220441`.
- Local checkout at planning time: `0b53209754cfa595c54b46e05492afc3ab4b923c`, with existing modified and untracked planning files.
- Priority: before-departure work, delivered in the order below. No delivery-date guarantee was made.
- Size: multiple days overall. Small town-selection work is only one part; saved day-specific changes and reliable undo are larger additions.
- This document proposes application changes. The standing test-only restriction is not permission to implement them: the next execution instruction must explicitly cover these application changes.
- Do not treat old scratch execution prompts as authorization to start timers, delegate implementation, push, merge or deploy.

Patryk wants this app to be the shared master trip planner for him and Marlena. Google Maps handles navigation. The app should adjust the remaining journey using their inputs and recorded position, rather than insisting on its original daily schedule. Use simple everyday words in the interface and all reports.

## Confirmed user choices

1. Planned departure: **3 November 2026 around noon**, initially represented as 12:00 Europe/Warsaw. Departure remains editable before leaving.
2. Desired arrival: **6 November 2026 around 15:00 Europe/Madrid**, editable. Show the effect of late arrival and require explicit acceptance before moving the desired arrival.
3. Driving rules stay editable in the existing panel, including a user-selected daily allowance such as 12 hours of driving, excluding breaks.
4. A daily allowance can apply to **Today only** or **Every remaining day**. Default selection: Today only.
5. Normal rules apply on later days, but the planner recalculates their remaining distance after today's change.
6. Each day's departure time can be changed separately, such as leaving tomorrow at 09:30.
7. Start with timing and overnight adjustments within the selected route. New cross-route planning from a current location is excluded.
8. Changes to settings, overnight choices and plans require internet. Preserve existing offline reading/check-in support; add no offline editing system.
9. Show suggested towns along the route and open hotel searches externally. No hotel-price or room-availability service.
10. Offer the planned stopping area and an explicit request such as **Stop within another hour**.
11. Town selection is the main progress input: type a name, select a matching known town on the current route, then confirm **We're here**. Both partners can record it.
12. Use listed route towns first. Display spacing/distance so users understand the precision. Do not silently find arbitrary places or snap typed free text.
13. Preserve existing optional phone-location and odometer methods; continuous tracking is excluded.
14. After choosing a hotel externally, save its name, address and booking link in the planner. Merely saving a search result or tentative choice does not establish a reservation.
15. Actual booked stays remain fixed unless deliberately released. Releasing them in the app never cancels the real hotel reservation.
16. Keep one previous plan after closing/reopening the app, until the next successful plan edit. Undo keeps actual recorded progress and recalculates what remains.
17. Include reviewing and testing the researched German A72 connection, approximately 42 km and half an hour shorter on the relevant default-route composition. Retain the old route as a recovery option until validation succeeds.
18. Test iPhone/Safari and Android/Firefox, including one partner seeing changes made by the other.

**Planning is not progress:** choosing a farther stop never records that distance as already travelled. Only a confirmed check-in advances actual progress.

## Existing functionality and evidence

Already merged remotely: route catalog and comparisons, saved trip settings, route-scoped check-ins and offline queue, re-plan suggestions, locked bookings/held stops, active-route map and document sync (PR 58), and bounded daylight rescheduling (PR 59). Do not repeat those deliveries.

Current source excerpts, from remote master:

`src/lib/calculators/trip_workspace.ts:133` currently constructs progress anchors like:
```ts
const anchors: TripAnchors = { departureAt, days: base.derived.days,
  ...(settings.pinnedAnchors.includes("arrival") ? { arrivalAt: settings.arrivalAt } : {}) };
```
It catches a planner error and falls back to the base plan. With departure and arrival selected, the derived day count can contradict the calendar span. `trip_replan.ts` repeats the extra-constraint pattern. Reproduce before editing.

`src/lib/actions/trip_validation.ts:26` guards corridor changes only:
```ts
if (write.storedRouteId !== write.expectedRouteId) throw new Error(ROUTE_CHANGED_ERROR);
if (write.requestedRouteId !== write.storedRouteId && write.hasProgress && !write.isConfirmed)
  throw new Error(ROUTE_CONFIRMATION_ERROR);
```
`src/lib/routes/position.ts:66` scopes check-ins by route ID, not Polish entry leg. Changing entry leg can reuse progress measured against a different composed route.

`src/lib/calculators/route_comparison.ts:11` compares whole journeys without current position. It must not be relabelled as a comparison from here.

`src/components/transit/replan_persistence.ts` applies settings and stays through separate writes with best-effort reversal. `ReplanBanner.tsx` currently holds undo in a 12-second toast callback. Neither provides the persistent previous-plan behavior requested here.

Relevant files to inspect before execution:
- `src/components/transit/WhereAreWeCard.tsx`, `useCheckinQueue.ts`: existing progress entry and replay.
- `src/components/transit/TripSettingsPanel.tsx`, `TripDayPlan.tsx`, `ReplanBanner.tsx`, `TransitHotelVaultCard.tsx`, `useActiveTrip.ts`: user controls and plan presentation.
- `src/lib/calculators/trip_settings.ts`, `trip_workspace.ts`, `trip_replan.ts`, `trip_planner.ts`, `trip_planner_input.ts`, `trip_planner_types.ts`: pure planning.
- `src/app/actions.ts`, `src/lib/actions/trip_validation.ts`, `src/db/schema.ts`, `src/db/trip_persistence.ts`, `src/db/index.ts`: validation and shared saving.
- `src/lib/routes/route_catalog.ts`, `route_geometry.ts`, `position.ts`: route composition and position.
- `src/lib/export/trip_documents.ts`, `src/components/transit/useSavedTripDocuments.ts`, `src/lib/TripCostContext.tsx`: downstream documents and costs.
- `src/lib/i18n/translations.ts`: English and Polish.

Read actual remote source before applying these excerpts. The root checkout is older.

## Work order

### 1. Bring the working copy up to date safely

Inventory all modified/untracked paths. Preserve and verify a copy outside the checkout before any operation that might replace them. Work from current remote master in an isolated checkout, retaining the main checkout's drafts; reconcile local notes separately.

Known overlapping modified paths:
- `.scratch/roadmap-trip-planner/README.md`
- `.scratch/roadmap-trip-planner/groups/GROUP-W4.md`
- `.scratch/roadmap-trip-planner/issues/41-8-map-pocket-card-and-dossier-sync.md`
- `AGENTS.md`
- `ROADMAP.md`

Known overlapping untracked paths:
- `.scratch/roadmap-trip-planner/IMPLEMENTATION_PROMPT_W5.md`
- `.scratch/roadmap-trip-planner/groups/GROUP-W5.md`

Preserve all other existing edits too, including this conversation's communication preference and plans. Reconcile stale claims that W5/daylight scheduling are not delivered.

**Check:** record starting commit and file inventory; verify retained copies byte-for-byte; confirm the implementation checkout starts from current remote master. Do not discard local files or copy stale handoffs over newer delivered evidence.

### 2. Make recorded progress dependable

First add meaningful regression cases that fail on current code:
- Departure + desired arrival selected, scheduled arrival on an earlier date, real progress supplied: remaining plan and suggestions must use that progress.
- Changing a Polish entry leg with existing progress must not reinterpret saved kilometres silently.
- An outdated partner form must not overwrite a newer journey selection.

Preserve the selected pair of trip constraints; do not introduce an unselected derived day count as a third hard constraint. Keep actual recorded history separate from planned future changes.

For the entry-leg gap, the smallest initial behavior is to reject an entry-leg change once progress exists and explain why; do not build cross-route progress conversion. Existing guarded corridor switching stays available.

**Check:** red/green focused calculator/action/component tests, then typecheck. Verify switching back to an existing corridor still restores its own progress.

### 3. Finish the existing route review and test the shorter German connection

Reuse the clean research worktree `D:/workspace/vlcHousing/worktrees/route-catalog-reeval`, branch `feat/route-catalog-reeval`, inspected head `a3c872b`, and its `docs/research/route-reeval-2026-10.md` plus saved routing responses. Verify its current state before use; do not reset or repeat its research.

Scope of the user-approved route work:
- Review and validate the A72 connection for the S8 compositions where appropriate, including the approximately 42 km / half-hour reduction.
- Preserve A2 joining behavior and existing route IDs.
- Retain the old geometry/branch as a recovery reference until the new version passes validation.
- Test stored GPS/odometer/town check-ins, held stops and locked hotel nodes against the new composition. Do not delete or silently rewrite user records.
- Check the report's rounded Dijon coordinate issue only as needed for route measurement; do not scale distances to imitate Google's number.
- Keep R1 as the default. Do not add Italy or independently change the R1B German leg; those were not selected in this interview.
- Unknown tolls stay unknown; do not change prices without evidence.

**Check:** sourced geometry/distance tests for all four corridors and both entry legs, actual-progress and stay compatibility tests, agreement across map/header/day plan/documents. If a saved stay becomes unreachable, explain it and obtain a resolution before deployment; never release a booking automatically.

### 4. Add the everyday adjustment flow

#### A. Town-based progress

Reuse the current route nodes/check-in action. Provide searchable known towns, an explicit selected match and a confirmation button. Show route distance and spacing of nearby listed towns; clearly distinguish behind/current/ahead. Record a check-in only after confirmation. Do not accept an unmatched town as a valid location.

Keep optional GPS and odometer controls. No new geocoding service, continuous location tracking or Google Maps progress sync.

#### B. Day-specific changes

Reuse the existing driving panel; add per-date exceptions only for actual supported inputs:
- daily driving allowance,
- departure time,
- chosen overnight town or an instruction to stop within a user-entered remaining driving time.

Normal settings remain the defaults for other dates. Applying a one-day change recalculates all remaining days without changing completed driving. A user can choose an allowance such as 12 hours, with breaks added separately. If other chosen rules make it impossible (for example, two blocks limited to five hours each), explain the conflict and let the user adjust them; do not silently ignore a rule or pretend 12 hours fits.

Use the existing daylight modes and vehicle limits. Show both driving time and total time including breaks. Keep saved departure/desired arrival, the computed arrival and actual progress distinct.

#### C. Preview and save

Let users request changes before a warning appears. Preview at least:
- today's endpoint and arrival there,
- driving time, breaks and daylight implications,
- remaining nights and arrival in Valencia,
- cost change with unknowns explicitly labelled.

A later desired arrival requires explicit acceptance. An impossible proposal remains a preview with an explanation. It cannot become the saved active plan. Booked stays remain fixed until deliberately released.

Save all related changes together, or report failure with the previous saved plan intact. Reject an outdated write from the other partner with a plain explanation and a refreshed view. Use minimal shared persistence; do not invent a general event/history system.

#### D. Hotel search and saving a chosen hotel

Show a small set of reachable listed towns: the planned stop plus earlier/later choices that fit the requested driving and fixed bookings. Each opens a Google Maps hotel search for that town. Search links do not guarantee parking, roof clearance, prices, rooms or a particular route taken by Google.

Support the existing saved hotel details and add a booking-link field only if absent. Name, address and booking link are entered after external selection. Distinguish tentative choice from an actual booked stay. Google Maps directs navigation; this app stores the plan.

Reference for search links: https://developers.google.com/maps/documentation/urls/get-started . Use standard URL encoding and the documented categorical search action.

#### E. One previous plan

Persist the immediately previous successful plan/settings and relevant overnight details so it remains available after reopening and on the other partner's device. A failed edit must not replace the previous snapshot. The next successful edit replaces it.

Undo is an explicit preview/save from the latest recorded position and current time, preserving existing booking protections and asking before moving desired arrival. It never deletes check-ins or restores an old physical position. If the old plan no longer fits, explain the conflict rather than silently applying it. Restore the hotel details affected by the reverted change, rather than only town IDs.

**Check:** focused red/green tests for each changed behavior, including reload, partial-save failure, two-partner stale edits and undo after another check-in. Run the full normal verification once the combined behavior is ready.

### 5. Check the full journey on both travel phones

Use iPhone/Safari and Android/Firefox. Desktop/mobile Chromium alone is not evidence of those browsers. Automated equivalents can support checks, but a physical-device check remains explicitly outstanding until actually performed.

Required journey:
1. Set departure to 3 Nov around noon and edit desired arrival.
2. Record a listed town on one device; see the progress on the other.
3. Set today's allowance higher, then verify later days use normal limits and updated remaining distance.
4. Request a stop within another hour; open hotel search and save a chosen hotel.
5. Set tomorrow's departure later and inspect the Valencia arrival change.
6. Book a stay, attempt a conflicting change, see the explanation, and deliberately release it without implying a real cancellation.
7. Save a change, close/reopen, record newer progress, and undo with that newer progress kept.
8. Lose connection: read the saved plan and exercise existing queued check-ins. A settings change must not falsely report success.
9. Make competing edits on both devices; the older one must not silently overwrite the newer saved plan.
10. Reopen current trip documents and verify route, days and hotels agree with the plan. Keep old PDFs identified as snapshots.

Check English and Polish, readable layouts, visible errors, and controls at least 44 px.

## Scope boundaries

In scope for the eventual implementation: the above route/planner/progress/stay/persistence/UI seams, their direct consumers, translations, focused tests and supporting docs. Additive schema changes are allowed only as part of the requested day-specific settings/previous-plan/hotel-link persistence; preserve existing data.

Out of scope:
- A new route through Italy or changing the default corridor.
- Cross-route remaining-trip comparisons and arbitrary-town/detour routing.
- Live hotel prices, room inventory, automatic booking/cancellation.
- Offline editing of plans/stays, custom offline maps, turn-by-turn navigation.
- Continuous tracking or Google Maps location synchronization.
- Removing household pet information/services.
- Unrelated finance/housing changes and bulk issue closure.
- Production database statements, automatic deployment or merge authority inferred from old prompts.

Use existing module patterns: pure calculations in `src/lib/`, data writes in server actions/database modules, matching Result-style action responses. Match `TripSettingsPanel.tsx` for form handling and existing action tests for validation. Use boolean names with is/has/can/should, object parameters for booleans, named constants with units, and avoid one-caller abstractions.

## Verification commands

Use pnpm 9.15.5 and isolated local SQLite. No Turso credentials or production data. Check the worktree environment before app/test commands without printing secrets.

- `pnpm exec tsc --noEmit` → exit 0.
- `pnpm test -- src/lib/calculators/trip_workspace.test.ts src/lib/calculators/trip_replan.test.ts` → targeted progress tests pass after the observed red failure.
- Run the corresponding route, position, action and component test files for each subsequent change using `pnpm test -- <changed-test-files>` → all pass. Name new files before implementation and follow neighboring shapes.
- `pnpm verify` → lint, unit tests and build exit 0.
- `pnpm test:e2e` → isolated browser suite passes, including new persistence and shared-state cases.
- Browser and physical-phone evidence → record actual browser/device, steps and findings. Do not claim an unavailable device was tested.

Never invent expected distances, hotel names, availability, arrival times or costs. Source them independently, or run a capture with a placeholder and pin the reviewed result where appropriate. An assertion must detect a plausible real regression.

## Completion checklist

- [x] Final complete plan confirmed by Patryk; first-batch execution scope separately established.
- [x] Existing local drafts preserved and implementation based on current master (#61 / PR #72).
- [x] Progress-pin and entry-leg cases reproduced and fixed (#62–#63 / PRs #73–#74).
- [ ] A72 route change reviewed, tested and compatible with saved data.
- [ ] Town selection records actual progress.
- [ ] Today-only and remaining-days settings behave differently as described.
- [ ] Per-day departure/stop changes persist and update the remaining plan.
- [ ] Preview explains arrival, time, nights, costs and conflicts.
- [ ] Hotel searches and saved chosen-hotel details work.
- [ ] One previous plan survives reopening and undo keeps actual progress.
- [ ] Shared saves cannot partially apply or silently overwrite newer changes.
- [ ] Verification commands pass with evidence.
- [ ] iPhone/Safari and Android/Firefox real-device checks recorded honestly.
- [ ] Current maps/documents agree with saved trip.
- [ ] Dashboard/roadmap updated to reflect actual delivered state.

## Stop and clarify conditions

Pause the affected step and report:
- Live source differs materially from the inspected baseline or another task owns overlapping work.
- The German route change would orphan bookings or reinterpret stored progress without an agreed resolution.
- A requirement needs arbitrary-place routing, room-availability access, production data rewriting or other excluded work.
- Recovering a previous plan would require deleting actual history or undoing a real hotel booking.
- The implementation cannot make a related save reliable without a wider persistence change: explain the smallest concrete alternative before expanding scope.
- Physical devices are unavailable: leave their acceptance items open rather than substitute a Chromium screenshot claim.

## Maintenance notes

Town names and progress depend on route geometry; future catalog changes must retest stored positions and stays. Day-specific changes and previous-plan restoration must flow through the same calculation and save rules as the normal editor. Changing an entry leg after progress needs a future explicit progress-handling design before lifting the initial block.

