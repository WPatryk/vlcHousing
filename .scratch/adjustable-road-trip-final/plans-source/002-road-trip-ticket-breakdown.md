# Proposed tickets: Adjustable road trip

Status: published as GitHub issues #61–#71 on 29 October 2026. #61–#63 are merged and closed as of 30 October; #64, #65 and #66 are unblocked. Acceptance criteria below remain the approved specification; delivery evidence is in the [ticket index](ROAD-TRIP-TICKETS.md).

The user accepted the plan for conversion to tickets on 29 October 2026. Titles use plain words. Each product ticket includes working behavior, saving where relevant, UI feedback and tests. Ticket 1 is a verifiable preparation task; ticket 11 is the combined acceptance check.

Numbers below remain the original draft references, mapped to real GitHub issues in the published index. They show suggested order; only the listed blockers prevent starting. Route changes and town selection can be developed separately after preparation. A blocking edge is not merely a preference about work order.

The source plan is [Plan 001](001-adjustable-road-trip.md). One GitHub issue per ticket was created with ready-for-agent, wayfinder:task and native blocking links. Existing unrelated issues were not modified. There was no source parent issue, so none was invented or changed.

## Shared acceptance rules

Each published ticket must repeat the relevant context from the interview and this draft so it can be understood independently: Google Maps handles navigation; changes are within the chosen route; all edits need internet except existing queued check-ins; existing pet features and household data stay intact; use English and Polish and the project touch-target standard. Verification must use isolated local data, never household/remote data. Ticket creation does not authorize implementation, merge, deployment or production access.

## T1: Bring the working copy up to date without losing local work

**Blocked by:** None (can start immediately).

**What to build:** Prepare a current working copy for the trip improvements while preserving every existing draft and local change. Correct the handoff notes so finished map and daylight work is not repeated.

**Acceptance criteria:**

- [ ] Record the current local and remote versions and inventory modified and untracked work before changing anything.
- [ ] Retain a verified copy of all existing work, including the plain-language preference and agreed trip plan.
- [ ] Prepare the implementation working copy from current remote master; reconcile overlapping drafts without overwriting newer delivered work.
- [ ] Record clearly that active-route map/document sync and daylight rescheduling are already delivered.
- [ ] No household trip data, production database, deployment or running application behavior is changed.

## T2: Keep recorded progress when departure and arrival are set

**Blocked by:** T1.

**What to build:** When both departure and desired arrival are set, the remaining plan and adjustment suggestions must start from the latest recorded position, even if the computed arrival is on an earlier date than the desired arrival.

**Acceptance criteria:**

- [ ] First reproduce the current case where recorded progress is ignored or planning fails because a calculated day count becomes an extra constraint.
- [ ] Use the user's chosen pair of trip constraints; do not silently turn a calculated value into another fixed requirement.
- [ ] The remaining day plan, arrival estimate and suggestions use the latest recorded position and time.
- [ ] Completed distance and past check-ins remain unchanged; starting from an older base plan is not silently presented as a successful update.
- [ ] Cover all supported pairs of trip constraints with meaningful regression tests; existing daylight, held-stop and booked-stay behavior remains valid.

## T3: Protect recorded progress when changing the Polish entry leg

**Blocked by:** T1.

**What to build:** Prevent a change between the two Polish entry legs from silently applying old progress to a different distance or road layout.

**Acceptance criteria:**

- [ ] Before any progress is recorded, both entry legs remain selectable and recalculate the trip normally.
- [ ] After recorded progress exists, changing the entry leg is rejected with a plain explanation; check this on the server as well as in the form.
- [ ] Treat existing progress without a recorded route conservatively, and account for any pending local check-in before permitting a change.
- [ ] An outdated form from either partner cannot restore an older entry leg or corridor selection.
- [ ] Existing confirmed corridor switching and restoration of each corridor's own progress still work.
- [ ] Cover direct writes, outdated forms and switching back; never delete, rewrite or silently reinterpret stored check-ins.

## T4: Use the researched shorter German motorway connection

**Blocked by:** T1.

**What to build:** Review the existing route research and, once validated, use the A72 connection for the appropriate S8-based routes. The trip distance, map, stops, timings and documents must agree.

**Acceptance criteria:**

- [ ] Reuse existing saved research and independent routing responses; verify the evidence instead of repeating the entire research stage.
- [ ] Validate the approximately 42 km / half-hour saving rather than treating that estimate as a pinned expected result.
- [ ] Keep the existing route IDs and default corridor, and preserve A2 joining behavior.
- [ ] Check every corridor and both entry legs, including route composition, map, day plan, cost calculations and reopened documents.
- [ ] Demonstrate how saved town/GPS/odometer progress and held/booked stays behave; no silent data rewriting or automatic release of a real booking.
- [ ] Keep the previous route version available for recovery until checks pass. Stop for a decision if saved bookings become unreachable.
- [ ] Unknown tolls stay unknown. New Italian routes and a separate R1B realignment are excluded.

## T5: Record our location by selecting a town on the route

**Blocked by:** T1.

**What to build:** Either partner can type a town name, select a matching listed town on the active route, and confirm “We're here”. The remaining plan uses that confirmed position.

**Acceptance criteria:**

- [ ] Search only known towns on the active composed route; arbitrary unmatched text cannot become a location.
- [ ] Show enough nearby-town distance information to make the precision clear, and distinguish recording actual position from choosing a future stop.
- [ ] Selecting or searching a town changes nothing until the user confirms the check-in.
- [ ] A successful check-in updates remaining distance and planning and becomes visible to the other partner after refresh.
- [ ] Retain existing optional phone-location, odometer and offline check-in behavior; add no continuous tracking or new place-search service.
- [ ] English and Polish labels, keyboard interaction, mobile layout and touch targets work.

## T6: Save a complete trip change safely for both partners

**Blocked by:** T2, T3.

**What to build:** When an existing trip adjustment is saved, its settings and held overnight stops either all become the shared plan or none do. A stale screen cannot overwrite a newer saved plan.

**Acceptance criteria:**

- [ ] Use an existing apply/settings journey to demonstrate the complete behavior through calculation, saving, UI feedback and reload.
- [ ] Save related trip settings and held-stop changes as one complete change; do not rely on best-effort reversal to hide a partial save.
- [ ] A failure leaves the previous saved plan and hotel details intact and displays an honest error.
- [ ] A screen based on an older saved plan is rejected with a plain explanation and a way to reload; enforce this for both partners and direct writes.
- [ ] Preserve route/entry-leg guards, booking protection and explicit confirmation before moving desired arrival.
- [ ] With no connection, schedule/stay changes do not claim success and are not queued; existing offline check-ins remain unchanged.
- [ ] Test an interrupted or failed save and competing partner edits against isolated local data.

## T7: Change today's driving allowance and recalculate the remaining trip

**Blocked by:** T6.

**What to build:** Offer an explicit adjustment view before any delay warning appears. Set a driving allowance for “Today only” or “Every remaining day”, preview its consequences and save it. Keep departure and desired arrival editable.

**Acceptance criteria:**

- [ ] Use 3 November 2026 around noon as the proposed departure and 6 November around 15:00 as the desired arrival, without changing household data automatically.
- [ ] Default the scope to “Today only”; the saved exception survives reopening. “Every remaining day” changes the future default while leaving completed days intact.
- [ ] Allow a user-selected allowance such as 12 hours of driving, with breaks counted separately; explain conflicting block or daylight rules rather than silently overriding them.
- [ ] Recalculate later days using actual recorded position and the remaining route; choosing a farther planned stop never advances recorded progress.
- [ ] Preview today's endpoint, driving and break time, daylight effects, remaining nights, Valencia arrival and cost change; unknown amounts remain labelled.
- [ ] Ask for explicit acceptance before moving desired arrival. An infeasible proposal can be inspected but cannot become the active saved plan.
- [ ] Reopened documents, map, stays, header and budget agree with the saved active trip; another partner sees the same saved rules.
- [ ] Include focused calculation, persistence and browser regression coverage, including progress after midnight and today-only exceptions expiring by date.

## T8: Choose a different departure time for an individual day

**Blocked by:** T7.

**What to build:** Set tomorrow's departure to a chosen time, such as 09:30, without changing the normal start time for other days. Preview and save the resulting remaining trip.

**Acceptance criteria:**

- [ ] Choose a future trip date and set or clear its departure-time exception; the normal start time remains the default elsewhere.
- [ ] Save and restore exceptions after reopening and show them on the correct day in local time.
- [ ] Recalculate feasible driving, breaks, overnight choices, daylight and Valencia arrival without rewriting past driving.
- [ ] Show booking conflicts and require confirmation before moving desired arrival; reject infeasible saves.
- [ ] Use the shared safe-save behavior so competing partner edits cannot silently overwrite the chosen time.
- [ ] Tests cover ordinary and boundary dates, interaction with today's allowance and daylight waits, and updated documents/stay/cost consumers.

## T9: Choose tonight's stopping town and search for a hotel

**Blocked by:** T8.

**What to build:** Show the planned stopping area and let the traveller request “Stop within another hour”. Offer reachable listed towns, open hotel searches, and save a chosen hotel's details in the trip.

**Acceptance criteria:**

- [ ] Show a small set of reachable listed towns along the active route using current recorded position, day-specific departure/driving rules, breaks, daylight and fixed bookings.
- [ ] Support the normal planned stop and a user-entered remaining driving-time request; explain when no listed town fits instead of inventing a place.
- [ ] Preview the chosen stop's effect on remaining days, arrival and costs before saving; choosing it does not create a check-in.
- [ ] Each suggestion opens a correctly encoded Google Maps hotel search for that town; do not claim live prices, available rooms, parking security or height clearance.
- [ ] After selecting externally, save hotel name, address and booking link, with explicit tentative versus booked state.
- [ ] Keep actual booked stays fixed until explicitly released; explain that release in the app does not cancel a real reservation.
- [ ] Saved hotel details survive reopening and appear consistently in day cards, the Overnight Stay Vault and current travel documents.
- [ ] Test search links, unavailable candidates, booking conflicts, safe saves and both languages. No arbitrary-town routing or hotel service integration.

## T10: Restore the previous plan after reopening the app

**Blocked by:** T9.

**What to build:** Keep one previous successful plan available to both partners after closing and reopening. Preview restoring it from the latest actual position, then save it safely.

**Acceptance criteria:**

- [ ] Capture the immediately previous successful plan, including relevant day-specific rules and affected overnight/hotel details; a failed edit cannot replace it.
- [ ] The previous plan remains available after reopening and on the other partner's device until the next successful plan edit.
- [ ] Preview restoration from current time and latest recorded progress; never delete check-ins or pretend the car has returned to an older position.
- [ ] Use current booking protections and ask before moving desired arrival. Explain an infeasible restore instead of applying it.
- [ ] Restore affected hotel details as well as town identifiers, without claiming to cancel or restore any external booking.
- [ ] Restoration uses the same complete-save and outdated-screen protections as normal edits; tests include newer progress, competing partner edits, reload and save failure.
- [ ] Store only the single previous plan; a general history/timeline system is excluded.

## T11: Check the complete trip flow on both travel phones

**Blocked by:** T4, T5, T10.

**What to build:** Prove the combined planner works for Patryk and Marlena on iPhone/Safari and Android/Firefox, and record any remaining limits before calling the work complete.

**Acceptance criteria:**

- [ ] Run the project typecheck, lint/unit/build checks and isolated browser suite successfully; retain the relevant evidence.
- [ ] On the actual travel phones, set an editable noon departure, record a town, change today's driving, choose a stopping town and hotel, change tomorrow's departure, reopen and restore a previous plan after newer progress.
- [ ] Make changes on one partner's phone and see them on the other; an older screen cannot silently overwrite a newer saved plan.
- [ ] Check English and Polish, readable mobile layouts, controls at least 44 px, and visible errors; inspect reopened map and documents for agreement.
- [ ] Check offline reading and existing queued location updates, and that a failed offline settings save never claims success.
- [ ] Confirm booked stays remain protected and that in-app release is clearly distinct from cancelling a reservation.
- [ ] Record actual devices/browsers and results. Leave physical-device acceptance open if either device is unavailable; Chromium alone does not establish Safari/Firefox support.
- [ ] Update the project overview and delivery notes to match demonstrated results. Production database verification/deployment needs its own authorized step.


