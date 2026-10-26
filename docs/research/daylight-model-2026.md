# Offline daylight model (#41.7)

Researched and implemented 2026-10-25. The provider became the default of the workspace plan and comparison cards in #41.6b. D12 daylight rescheduling was implemented on 2026-10-26; delivery receipts are in `evidence/41-forbid/` below.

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

## Planner integration after #41.6a (2026-10-25)

The planner evaluates sunrise at each block's start and sunset at its end. Interior coordinates follow the segment polyline, scaled to catalog road kilometres with local equirectangular edge lengths; test routes without geometry interpolate between their endpoint nodes. Candidate search and emitted warnings use the same coordinate lookup.

`AFTER_DARK` now optionally carries `minutesAfterSunset` and `minutesBeforeSunrise`: positive whole minutes rounded up against the applicable event. `atKm` keeps the existing block-start anchor. Invalid event instants still reject rather than silently classifying darkness as daylight.

Both #41.2 golden schedules are unchanged. With the real provider, golden 1 still warns only for the three predawn starts at km 647.2, 1409.1 and 2151, now with 3, 21 and 29 minutes before sunrise. `ignore` skips the provider. The real-provider `forbid` fallback remains infeasible without shifting an explicit departure or waiting until sunrise.

Since #41.6b (2026-10-25) `getDaylight` is the default provider of `compareRoute` (header cost context, comparison cards) and the Road Trip workspace plan, and day cards show sunrise and sunset. `computeSavedTrip` stays daylight-free so `darkness: forbid` cannot block saving the trip.

**D12 (2026-10-25):** `forbid` rescheduling is deferred to a Tier 2 follow-up after Tier 1. #41.6a closes end-coordinate sampling and warning-duration gaps only. No daylight UI or default provider is mounted by this sub-ticket. See [6a evidence](../../.scratch/roadmap-trip-planner/evidence/41-6a/real-run.md).

## D12 daylight scheduling (2026-10-26)

With `forbid` and an explicit provider, the existing candidate-night search now schedules each future block no earlier than sunrise at its start coordinate and rejects finishes after sunset at the end coordinate. It tries equal blocks first, then front/back-loaded lengths within the preferred cap, then the existing stretched mode. Each candidate is checked on its actual local dates using the same catalog-polyline sampling. Cross-midnight blocks are rejected in this daylight search. Provider failures and invalid instants propagate. Millisecond event precision survives itinerary serialization.

An explicit departure is still the first drive start: a dark departure is infeasible. An unpinned departure may move later on its original date. A check-in remains unchanged; future driving can wait, including until the following morning. The search tries the original date and a next-date position context, respecting the earliest-start floor and never skipping a booked current night. Waiting after the earliest-start bound counts toward elapsed-day warnings, not wheel time; rest before that bound is excluded even when the app is reopened after midnight. The elapsed clock never starts after the first driving block, so a valid already-started day remains intact. Overnight rest and previous-day wheel time are kept out of the following day's cap. Locks retain their whole-trip night indices, including repeated nights and mid-trip starts. Only an unpinned day count can grow within the existing arrival horizon. D18 still vetoes unlocking and requires confirmation for a moved arrival; infeasible proposals cannot be applied with one tap.

`warn` golden schedules and warnings are unchanged, `ignore` makes no provider calls, and absent providers still skip daylight evaluation. `computeSavedTrip` stays daylight-free. For the default November R1 trip, the captured daylight itinerary arrives at **2026-11-06 14:50:26.296 CET**, with 9 whole minutes of slack; the saved scheduled arrival stays **14:22**, and the target is **15:00**. Comparison, workspace, hotel costs, hotel vault and dossier use the daylight itinerary without rewriting those saved columns. Unknown tolls remain incomplete.

The search is a bounded planning estimate, not a proof that every possible partition has been exhausted: it tries the existing candidate nodes and a small fixed set of block partitions, without arbitrary roadside nights or minute-by-minute optimization. An infeasible diagnostic plan may contain darkness warnings. Endpoints do not certify continuous light, terrain or weather. Civil dusk is not used. See [execution evidence](../../.scratch/roadmap-trip-planner/evidence/41-forbid/LEDGER.md) for tests, timing measurements, independent review and remaining visual gaps.
