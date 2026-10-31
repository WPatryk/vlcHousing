Choose tonight's stopping town and search for a hotel
OPEN
## What to build

Show the planned stopping area and let the traveller request “Stop within another hour”. Offer reachable listed towns, open hotel searches, and save a chosen hotel's details in the trip.

## Acceptance criteria

- [ ] Show a small set of reachable listed towns along the active route using current recorded position, day-specific departure/driving rules, breaks, daylight and fixed bookings.
- [ ] Support the normal planned stop and a user-entered remaining driving-time request; explain when no listed town fits instead of inventing a place.
- [ ] Preview the chosen stop's effect on remaining days, arrival and costs before saving; choosing it does not create a check-in.
- [ ] Each suggestion opens a correctly encoded Google Maps hotel search for that town; do not claim live prices, available rooms, parking security or height clearance.
- [ ] After selecting externally, save hotel name, address and booking link, with explicit tentative versus booked state.
- [ ] Keep actual booked stays fixed until explicitly released; explain that release in the app does not cancel a real reservation.
- [ ] Saved hotel details survive reopening and appear consistently in day cards, the Overnight Stay Vault and current travel documents.
- [ ] Test search links, unavailable candidates, booking conflicts, safe saves and both languages. No arbitrary-town routing or hotel service integration.

## Agreed context

This is part of the adjustable Warsaw–Valencia trip plan agreed on 29 October 2026. Planned departure is 3 November around noon; desired arrival is 6 November around 15:00. Both remain editable. Google Maps handles navigation. Start with adjustments within the chosen route, using actual recorded progress.

Preserve household data and pet services. Plan/stay edits require internet; existing offline reading and queued check-ins stay available. Use plain language, English and Polish, accessible controls at least 44 px, and isolated local data for verification. Do not test against household or remote databases.

This issue specifies work; publication alone does not start implementation or authorize deployment, production database access, or changes to unrelated issues.


