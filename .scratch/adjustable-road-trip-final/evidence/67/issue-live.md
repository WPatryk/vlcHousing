## What to build

Offer an explicit adjustment view before any delay warning appears. Set a driving allowance for “Today only” or “Every remaining day”, preview its consequences and save it. Keep departure and desired arrival editable.

## Acceptance criteria

- [ ] Use 3 November 2026 around noon as the proposed departure and 6 November around 15:00 as the desired arrival, without changing household data automatically.
- [ ] Default the scope to “Today only”; the saved exception survives reopening. “Every remaining day” changes the future default while leaving completed days intact.
- [ ] Allow a user-selected allowance such as 12 hours of driving, with breaks counted separately; explain conflicting block or daylight rules rather than silently overriding them.
- [ ] Recalculate later days using actual recorded position and the remaining route; choosing a farther planned stop never advances recorded progress.
- [ ] Preview today's endpoint, driving and break time, daylight effects, remaining nights, Valencia arrival and cost change; unknown amounts remain labelled.
- [ ] Ask for explicit acceptance before moving desired arrival. An infeasible proposal can be inspected but cannot become the active saved plan.
- [ ] Reopened documents, map, stays, header and budget agree with the saved active trip; another partner sees the same saved rules.
- [ ] Include focused calculation, persistence and browser regression coverage, including progress after midnight and today-only exceptions expiring by date.

## Agreed context

This is part of the adjustable Warsaw–Valencia trip plan agreed on 29 October 2026. Planned departure is 3 November around noon; desired arrival is 6 November around 15:00. Both remain editable. Google Maps handles navigation. Start with adjustments within the chosen route, using actual recorded progress.

Preserve household data and pet services. Plan/stay edits require internet; existing offline reading and queued check-ins stay available. Use plain language, English and Polish, accessible controls at least 44 px, and isolated local data for verification. Do not test against household or remote databases.

This issue specifies work; publication alone does not start implementation or authorize deployment, production database access, or changes to unrelated issues.


