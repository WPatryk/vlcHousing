Save a complete trip change safely for both partners
## What to build

When an existing trip adjustment is saved, its settings and held overnight stops either all become the shared plan or none do. A stale screen cannot overwrite a newer saved plan.

## Acceptance criteria

- [ ] Use an existing apply/settings journey to demonstrate the complete behavior through calculation, saving, UI feedback and reload.
- [ ] Save related trip settings and held-stop changes as one complete change; do not rely on best-effort reversal to hide a partial save.
- [ ] A failure leaves the previous saved plan and hotel details intact and displays an honest error.
- [ ] A screen based on an older saved plan is rejected with a plain explanation and a way to reload; enforce this for both partners and direct writes.
- [ ] Preserve route/entry-leg guards, booking protection and explicit confirmation before moving desired arrival.
- [ ] With no connection, schedule/stay changes do not claim success and are not queued; existing offline check-ins remain unchanged.
- [ ] Test an interrupted or failed save and competing partner edits against isolated local data.

## Agreed context

This is part of the adjustable Warsaw–Valencia trip plan agreed on 29 October 2026. Planned departure is 3 November around noon; desired arrival is 6 November around 15:00. Both remain editable. Google Maps handles navigation. Start with adjustments within the chosen route, using actual recorded progress.

Preserve household data and pet services. Plan/stay edits require internet; existing offline reading and queued check-ins stay available. Use plain language, English and Polish, accessible controls at least 44 px, and isolated local data for verification. Do not test against household or remote databases.

This issue specifies work; publication alone does not start implementation or authorize deployment, production database access, or changes to unrelated issues.


