# #66 handoff for #67–#70

Trip adjustments now save through one complete-save action. Every plan/stay writer checks the screen's version in the same transaction as its writes. A failed transaction leaves settings, hotel details, mirror and version unchanged.

## Contract

- `src/app/actions.ts#saveCompleteTripAction`: settings fields plus required `expectedPlanVersion`, `expectedRouteId`, `expectedEntryLeg`, `expectedConnection`; optional existing `confirmRouteChange`. `cancelNights` and `upserts` default to empty arrays for settings-only callers. Upserts use `overnightStaySchema`; cancellation here is restricted to suggested (held) rows, never bookings. Upserts cannot overwrite locked rows. Route/entry/connection guards are rechecked against stored progress/stays. Result is the saved plan, including `planVersion`.
- `saveTripSettingsAction` delegates to that path. Apply and undo in `src/components/transit/replan_persistence.ts` call it once, using `planTransition`. Undo must carry the version returned by apply, never the old version and never a freshly fetched version that could hide another partner's edit. No compensating writes on failure.
- `src/db/trip_version.ts#claimPlanVersion` performs a conditional increment before any plan/stay mutation. Use it inside the existing transaction when extending another writer. All failures roll it back. No optional version bypass.
- `upsertOvernightStayAction`, `saveOvernightBookingAction`, `lockOvernightStayAction`, `cancelOvernightStayAction`, `upgradeTripConnectionAction` all require `expectedPlanVersion`. Booking save includes hotel detail/lock/recomputation atomically. Standalone upsert returns its new version as well.
- `updateRelocationProfileAction` requires the token whenever `moveDate` is supplied (even unchanged); its three wrappers inherit that requirement. Profile-only vehicle/financial/pet writes without moveDate do not change the plan version. This preserves existing profile contracts without pretending a vehicle edit is a schedule edit.
- `src/db/index.ts` adds `plan_version INTEGER NOT NULL DEFAULT 0` idempotently; bootstrap inserts once, never rewrites existing plans. No remote database was accessed for verification.
- `src/app/page.tsx` and `getTripStateAction` read plan/stays/progress in one consistent deferred read batch (the installed Drizzle LibSQL transaction wrapper always opens a write reservation, even when its config says deferred). Keep versions and their data together. `CommandCenterApp` supplies `TripVersionContext`; a rejected automatic connection adoption also shows the translated stale-plan reload toast. A settings draft keeps its captured version; a hotel vault reload remounts cards with its new snapshot. General settings/onboarding reset their draft alongside their captured version. `useSyncedProfileDates` updates the deprecated arrival mirror too, preventing an old date from acquiring a new token.
- `TripWriteFeedback` translates stale/offline messages and offers a full page reload that discards the stale draft. `assertTripOnline` refuses known offline edits. Network failures show errors; no schedule/stay queue exists. Do not claim failure means nothing reached the server when the response itself was lost.

## Decisions for Patryk to review

- One integer version for settings and stays, rather than timestamps: conditional increment reliably detects competing same-route writes and serializes the whole change.
- Check-ins/undo progress neither require nor advance it: existing offline payloads remain usable after schedule edits. Existing route/connection checks remain unchanged.
- Arrival mirror writers participate whenever a date is sent, including an unchanged one: a full old profile form must never silently carry a stale date forward.
- Keep existing route, entry-leg, connection, booking and arrival-confirmation rules. No automatic booking cancellation, history rewriting or new offline queue.
- Booking detail save and lock share a transaction too: the old two-request form could leave hotel details half-saved after a lock failure.

## Protecting tests

- `src/db/complete_trip_save.test.ts`: actual isolated SQLite, failure in second stay write and rollback of earlier hotel/settings changes; signed partner stale writes; simultaneous same-version saves; consistent reads while another transaction holds a write reservation; direct stale writer inventory; additive old-file migration plus repeated startup.
- Existing `src/db/trip_persistence.test.ts`, `route_connection.test.ts`, `route_write_guard.test.ts`: migrated to current required tokens; route/progress/booking/arrival and connection protections still exercised.
- `src/components/transit/ReplanBanner.test.tsx`: one complete-save call for apply/undo with returned version, arrival confirmation and booking veto.
- `src/components/CommandCenterApp.test.tsx`: automatic-adoption stale feedback and reload action in EN/PL (observed red, then green).
- `src/components/useSyncedProfileDates.test.ts`: arrival mirror follows refreshed plan without discarding unrelated profile edits.
- `e2e/complete_trip_save.spec.ts`: two real partner sessions, same-route stale rejection/reload, offline refusal, apply/undo/reload/partner visibility at 1440×900 and 390×844 in EN/PL. Browser proof is Playwright Chromium only.

## Limits

Undo remains the existing in-memory settings/held-node transition, not hotel-detail history. No persistent undo/history (#70), new planner exceptions, arbitrary-town routing, remote/household database verification or phone acceptance. General profile vehicle writes keep their existing separate contract. Delivery/review/commit is the coordinator's job. Final local results and logs are in VERIFICATION.md.

Environment follow-up: the existing town-check-in E2E used to overwrite #65 browser receipts. Its captures now use Playwright testInfo.outputPath; generated historical changes were restored to HEAD. Queued-check-in route guards run before the generic offline message, preserving #63’s more specific explanation.

Repair-focused browser checks pass 13/13 in e2e-repair-focused.txt, including every #66 viewport/language and the entry, A72 and town journeys. Full final gates are recorded in VERIFICATION.md.

Final receipts: typecheck exit 0; verify exit 0 (1219 tests/101 files, lint/build); full E2E 81/81 in 6.5m without retries. See typecheck.txt, verify.txt, e2e.txt and browser/observations.json. All 36 changed application/test hashes match SOURCE-MANIFEST.json after the run. No owned server remains. Everything is uncommitted for coordinator review.
