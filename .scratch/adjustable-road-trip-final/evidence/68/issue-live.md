## What to build

Set tomorrow's departure to a chosen time, such as 09:30, without changing the normal start time for other days. Preview and save the resulting remaining trip.

## Acceptance criteria

- [ ] Choose a future trip date and set or clear its departure-time exception; the normal start time remains the default elsewhere.
- [ ] Save and restore exceptions after reopening and show them on the correct day in local time.
- [ ] Recalculate feasible driving, breaks, overnight choices, daylight and Valencia arrival without rewriting past driving.
- [ ] Show booking conflicts and require confirmation before moving desired arrival; reject infeasible saves.
- [ ] Use the shared safe-save behavior so competing partner edits cannot silently overwrite the chosen time.
- [ ] Tests cover ordinary and boundary dates, interaction with today's allowance and daylight waits, and updated documents/stay/cost consumers.

## Agreed context

This is part of the adjustable Warsaw–Valencia trip plan agreed on 29 October 2026. Planned departure is 3 November around noon; desired arrival is 6 November around 15:00. Both remain editable. Google Maps handles navigation. Start with adjustments within the chosen route, using actual recorded progress.

Preserve household data and pet services. Plan/stay edits require internet; existing offline reading and queued check-ins stay available. Use plain language, English and Polish, accessible controls at least 44 px, and isolated local data for verification. Do not test against household or remote databases.

This issue specifies work; publication alone does not start implementation or authorize deployment, production database access, or changes to unrelated issues.


