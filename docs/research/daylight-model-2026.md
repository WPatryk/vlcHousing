# Offline daylight model (#41.7)

Researched and implemented 2026-10-25. Scope: pure calculator and planner integration tests. UI/default-provider wiring belongs to #41.6.

## Sources and conventions

The implementation follows the [NOAA calculator equations](https://gml.noaa.gov/grad/solcalc/main.js), using Julian centuries, solar declination, equation of time, and one refinement at the estimated event time. [NOAA's explanation](https://gml.noaa.gov/grad/solcalc/calcdetails.html) identifies the Meeus basis and the atmospheric limits. The shorter [NOAA harmonic approximation](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) missed the Warsaw November 5 fixture's tolerance, so the implementation uses the fuller equations. Sunrise/sunset use zenith 90.833 degrees; civil dusk uses 96 degrees, consistent with [USNO event definitions](https://aa.usno.navy.mil/faq/RST_defs).

`getDaylight(dateIso, lat, lng)` accepts a real `YYYY-MM-DD` calendar date and decimal degrees (north/east positive). It returns UTC ISO strings for sunrise, sunset and civil dusk. November fixtures are CET (UTC+1); June Valencia is CEST (UTC+2). No system time zone, clock, network, randomness, or dependency is used. UTC rollover is preserved rather than wrapping times into the input UTC day. The coordinate's solar day is used; no political time-zone lookup is attempted.

Input dates are checked against calendar normalization. Non-finite/out-of-range coordinates and dates are rejected with `RangeError`. If any requested event does not exist (polar day/night, or no civil dusk), the function throws rather than inventing a time. The existing provider contract cannot represent an absent event. This is an offline sea-level planning estimate; terrain, weather and observed light are outside its scope. Accuracy fixtures cover 2026 corridor cities, not a global or historical accuracy guarantee.

## Independent published fixtures

The publisher's own calculated tables were read on 2026-10-25. The USNO API was tried but reset the connection; no USNO numeric output is claimed. The following times are pinned independently of our calculator, each event checked within three minutes. City-centre coordinates are listed in the tests; small differences from the publisher's city reference point fit within the tolerance.

| City | Date (2026) | Sunrise | Sunset | Civil dusk | Offset |
| --- | --- | --- | --- | --- | --- |
| Warsaw | Nov 3 | 06:34 | 16:03 | 16:39 | +01:00 |
| Warsaw | Nov 4 | 06:36 | 16:01 | 16:37 | +01:00 |
| Warsaw | Nov 5 | 06:38 | 15:59 | 16:36 | +01:00 |
| Warsaw | Nov 6 | 06:40 | 15:58 | 16:34 | +01:00 |
| Nuremberg | Nov 3 | 07:07 | 16:50 | 17:24 | +01:00 |
| Nuremberg | Nov 4 | 07:08 | 16:49 | 17:22 | +01:00 |
| Nuremberg | Nov 5 | 07:10 | 16:47 | 17:21 | +01:00 |
| Nuremberg | Nov 6 | 07:11 | 16:46 | 17:20 | +01:00 |
| Lyon | Nov 3 | 07:23 | 17:24 | 17:55 | +01:00 |
| Lyon | Nov 4 | 07:24 | 17:23 | 17:54 | +01:00 |
| Lyon | Nov 5 | 07:26 | 17:21 | 17:53 | +01:00 |
| Lyon | Nov 6 | 07:27 | 17:20 | 17:51 | +01:00 |
| Valencia | Nov 3 | 07:31 | 17:57 | 18:25 | +01:00 |
| Valencia | Nov 4 | 07:32 | 17:56 | 18:24 | +01:00 |
| Valencia | Nov 5 | 07:34 | 17:55 | 18:23 | +01:00 |
| Valencia | Nov 6 | 07:35 | 17:54 | 18:22 | +01:00 |
| Valencia | Jun 21 | 06:34 | 21:32 | 22:04 | +02:00 |

Publisher tables: [Warsaw November 2026](https://www.timeanddate.com/sun/poland/warsaw?month=11&year=2026), [Nuremberg November 2026](https://www.timeanddate.com/sun/germany/nuremberg?month=11&year=2026), [Lyon November 2026](https://www.timeanddate.com/sun/france/lyon?month=11&year=2026), [Valencia November 2026](https://www.timeanddate.com/sun/spain/valencia?month=11&year=2026), [Valencia June 2026](https://www.timeanddate.com/sun/spain/valencia?month=6&year=2026). Browser retrieval used the month-only URLs, whose headings explicitly said 2026; explicit year URLs were inaccessible through the research tool.

## Existing planner integration and gaps

`DaylightProvider` is a function `(date, lat, lng) => { sunrise: string; sunset: string }`. `getDaylight` is directly assignable: its additional `civilDusk` field needs no wrapper or shared type change.

At base `303a2aa`, `darknessWarnings` calls `locate(block.fromKm)`. `WarningBlock` has no `toKm`, although the engine's internal `Block` does. `nodeAt` selects the preceding route node for an interior kilometre. Thus end-coordinate evaluation cannot be repaired in the provider: the callback receives no route, block endpoint, or distance. Required follow-up: carry the block endpoint through the warning seam, define its coordinate lookup, and use it consistently in search and emitted warnings. No shared engine file was changed here.

The warning contract has only `code`, `atKm`, `ruleId`, and `nightIndex`; it cannot report minutes after sunset. That needs an explicitly approved shared-contract/UI change.

Golden 1 was first run with placeholder expectations (saved in `red-planner-capture.txt`), then pinned. Real-provider `warn` is feasible with four days; days 2–4 warn at km 647.2, 1409.1 and 2151 respectively. These are predawn starts, not late sunsets. `ignore` does not call the provider and emits no darkness warnings. `forbid` keeps the same four-day fallback but marks it infeasible. It does not shift an explicit departure or wait until sunrise on subsequent days; the engine's daily starts remain 07:00. Consequently the original acceptance criterion that forbid changes days/departure is **unmet**, not silently reinterpreted as delivered. Scheduling changes remain with the coordinator; this ticket changes no engine behavior.


**Ruling (2026-10-25):** the three engine gaps above — (a) block-start sampling instead of block-end, (b) no minutes-after-sunset field, (c) `forbid` not rescheduling — are plainly deferred to #41.6 Gate 1. #41.7 delivers only the offline provider and does not change the engine.
