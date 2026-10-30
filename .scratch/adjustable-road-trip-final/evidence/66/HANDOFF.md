# #66 handoff for #67–#70

Trip adjustments now save through one complete-save action. Every plan/stay writer checks the screen's version in the same transaction as its writes. A failed transaction leaves settings, hotel details, mirror and version unchanged.

## Contract

- `src/app/actions.ts#saveCompleteTripAction`: settings fields plus required `expectedPlanVersion`, `expectedRouteId`, `expectedEntryLeg`, `expectedConnection`; optional existing `confirmRouteChange`. `cancelNights` and `upserts` default to empty arrays for settings-only callers. Upserts use `overnightStaySchema`; cancellation here is restricted to suggested (held) rows, never bookings. Upserts cannot overwrite locked rows. Route/entry/connection guards are rechecked against stored progress/stays. Result is the saved plan, including `planVersion`.
- `saveTripSettingsAction` delegates to that path. Apply and undo in `src/components/transit/replan_persistence.ts` call it once, using `planTransition`. Undo must carry the version returned by apply, never the old version and never a freshly fetched version that could hide another partner's edit. No compensating writes on failure.
- `src/db/trip_version.ts#claimPlanVersion` performs a conditional increment before any plan/stay mutation. Use it inside the existing transaction when extending another writer. All failures roll it back. No optional version bypass.
- `upsertOvernightStayAction`, `saveOvernightBookingAction`, `lockOvernightStayAction`, `cancelOvernightStayAction`, `upgradeTripConnectionAction` all require `expectedPlanVersion`. Booking save includes hotel detail/lock/recomputation atomically. Standalone upsert returns its new version as well.
- `updateRelocationProfileAction` requires the token whenever `moveDate` is supplied (even unchanged); its three wrappers inherit that requirement. Profile-only vehicle/financial/pet writes without moveDate do not change the plan version. This preserves existing profile contracts without pretending a vehicle edit is a schedule edit.
- `src/db/index.ts` adds `plan_version INTEGER NOT NULL DEFAULT 0` idempotently; bootstrap inserts once, never rewrites existing plans. No remote database was accessed for verification.
- `src/app/page.tsx` and `getTripStateAction` read plan/stays/progress in one consistent deferred read batch (the installed Drizzle LibSQL transaction wrapper always opens a write reservation, even when its config says deferred). Keep versions and their data together. `CommandCenterApp` supplies `TripVersionContext`; a rejected automatic connection adoption also shows the translated stale-plan reload toast. `RoadTripWorkspace` includes the saved plan version in both the settings-panel and vault remount keys. Any refreshed version resets those drafts with the refreshed snapshot, even when settings/stays otherwise look unchanged. Never copy a new version onto an old editable draft. General settings/onboarding already reset their draft alongside their captured version. `useSyncedProfileDates` updates the deprecated arrival mirror too, preventing an old date from acquiring a new token.
- The complete-save transaction checks route/entry/connection guards before claiming the version, and claims the version before any mutation. A stale selection therefore keeps the specific route explanation; a same-route stale version keeps the outdated-screen explanation. Both reject without changing data or advancing the version.
- `TripWriteFeedback` translates stale/offline messages and offers a full page reload that discards the stale draft. `assertTripOnline` refuses known offline edits. Network failures show errors; no schedule/stay queue exists. Do not claim failure means nothing reached the server when the response itself was lost.

## Decisions for Patryk to review

- One integer version for settings and stays, rather than timestamps: conditional increment reliably detects competing same-route writes and serializes the whole change.
- Check-ins/undo progress neither require nor advance it: existing offline payloads remain usable after schedule edits. Existing route/connection checks remain unchanged.
- Arrival mirror writers participate whenever a date is sent, including an unchanged one: a full old profile form must never silently carry a stale date forward.
- Keep existing route, entry-leg, connection, booking and arrival-confirmation rules. No automatic booking cancellation, history rewriting or new offline queue.
- Booking detail save and lock share a transaction too: the old two-request form could leave hotel details half-saved after a lock failure.
- R2: reset settings and hotel drafts on every refreshed version, including a partner edit received by an app refresh. This may discard unsaved fields; it conservatively prevents old fields from silently receiving a new token. Without a refresh, competing partner edits still reject, as the two-session browser journey proves.
- R2: preserve #63's specific route explanation ahead of the generic version explanation, within the same transaction. No stale writer bypass is introduced.
- R2: setup catches use `tripWriteError` and the existing inline `TripWriteFeedback`, so offline refusal uses the same EN/PL explanation and makes no request.

## Protecting tests

- `src/db/complete_trip_save.test.ts`: actual isolated SQLite, failure in second stay write and rollback of earlier hotel/settings changes; signed partner stale writes; simultaneous same-version saves; consistent reads while another transaction holds a write reservation; direct stale writer inventory; additive old-file migration plus repeated startup.
- Existing `src/db/trip_persistence.test.ts`, `route_connection.test.ts`, `route_write_guard.test.ts`: migrated to current required tokens; route/progress/booking/arrival and connection protections still exercised.
- `src/components/transit/ReplanBanner.test.tsx`: one complete-save call for apply/undo with returned version, arrival confirmation and booking veto.
- `src/components/CommandCenterApp.test.tsx`: automatic-adoption stale feedback and reload action in EN/PL (observed red, then green).
- `src/components/useSyncedProfileDates.test.ts`: arrival mirror follows refreshed plan without discarding unrelated profile edits.
- `e2e/complete_trip_save.spec.ts`: two real partner sessions, same-route stale rejection/reload, offline refusal, apply/undo/reload/partner visibility at 1440×900 and 390×844 in EN/PL. Browser proof is Playwright Chromium only.
- R2 extends that journey with held-stop release → settings save, reset of an edited settings draft on refresh, and settings save → hotel booking. A separate journey captures offline setup in the same viewport/language matrix.
- `src/components/wizard/SetupWizardModal.test.tsx`: EN/PL offline explanation, no setup request and no successful close.
- `src/db/complete_trip_save.test.ts`: a stale entry-leg plus stale version keeps the route error and leaves the complete saved snapshot unchanged. `e2e/entry_leg_guard.spec.ts` and `e2e/transit_execution.spec.ts` again assert #63's specific route explanation. `e2e/town_checkin.spec.ts` had no rewritten stale-route assertion to restore and is unchanged in R2.

## Limits

Undo remains the existing in-memory settings/held-node transition, not hotel-detail history. No persistent undo/history (#70), new planner exceptions, arbitrary-town routing, remote/household database verification or phone acceptance. General profile vehicle writes keep their existing separate contract. Delivery/review/commit is the coordinator's job. Final local results and logs are in VERIFICATION.md.

Environment follow-up: the existing town-check-in E2E used to overwrite #65 browser receipts. Its captures now use Playwright testInfo.outputPath; generated historical changes were restored to HEAD. Queued-check-in route guards run before the generic offline message, preserving #63’s more specific explanation.

Repair-focused browser checks pass 13/13 in e2e-repair-focused.txt, including every #66 viewport/language and the entry, A72 and town journeys. Full final gates are recorded in VERIFICATION.md.

R1 receipts: typecheck exit 0; verify exit 0 (1219 tests/101 files, lint/build); full E2E 81/81 in 6.5m without retries. See typecheck.txt, verify.txt, e2e.txt and browser/observations.json. SOURCE-MANIFEST.json is the historical R1 manifest.

Delivery state: R1 implementation was committed by the coordinator in 7205b23; review records brought HEAD to dbb50ae472501303fa8305123addb81154661362. Only this R2 repair is uncommitted. The builder has made no commit, push or PR/issue operation. See the R2 section in VERIFICATION.md for current logs/results. No domain or writer contract changed, so AGENTS.md and CONTEXT.md remain unchanged.

## R2 completion

All four review findings are repaired. Final local gates: typecheck exit 0; verify exit 0 (1222 tests/102 files, lint/build); full E2E exit 0, 82/82 in 6.7 minutes without retries. Logs: r2-typecheck.txt, r2-verify.txt, r2-e2e.txt. First full attempt and its restored stale-route assertion are explained in VERIFICATION.md. Observed red logs: red-r2-held-release.txt, red-r2-route-message.txt, red-r2-offline-setup.txt; focused unit green: green-r2-focused.txt.

Changed application/test files:
- src/components/workspaces/RoadTripWorkspace.tsx
- src/app/actions.ts
- src/components/wizard/SetupWizardModal.tsx
- src/db/trip_version.ts (comment only)
- src/db/complete_trip_save.test.ts
- src/components/wizard/SetupWizardModal.test.tsx (new)
- e2e/complete_trip_save.spec.ts
- e2e/entry_leg_guard.spec.ts
- e2e/transit_execution.spec.ts

Records: this handoff, VERIFICATION.md, complexity.md, batch RESUME.md, R2 logs/complexity reports/source manifest, and refreshed changed-journey browser captures/observations. All nine source/test hashes match R2-SOURCE-MANIFEST.json after the final gates. No listener remains on port 3166. HEAD is unchanged; only R2 is uncommitted. No acceptance item remains open locally. Independent review and delivery remain with the coordinator; the builder stops here.

## Delivery state (coordinator, after merge)

Statements above that R2 is "uncommitted" or that "HEAD is unchanged" describe the builder's working state only. R1 = 7205b23, R2 = f74ffa6 (independent CLEAR, round 2). Delivered by PR #77, merge 3430f8fc20601ec269a422849b9868e26c1d69d2 on 2026-10-30, CI run 41139151553 success; #66 closed.
