# #81 builder handoff — road trip and packing

## Candidate state

Uncommitted candidate on `feat/81-plain-language-road-trip`, based on ac341dc5a2f0129b2a3d92e213537e59fdbc5921. This is not a claim that #81 is reviewed, merged or done. The coordinator owns commits, review, PR, merge and issue status.

Contributors: Anthropic (Claude Opus 5.5 implementation, copy, tests and touch-size repair) and OpenAI (GPT-6.1-sol verification continuation and documentation). The earlier Claude sessions stopped at provider limits; all partial work was preserved. No nested agents. The independent reviewer must be Google (Gemini) under the kickoff rules, after the coordinator commits the candidate.

## What changed for people

- **Saving trip changes.** Every expected trip refusal now has its own short English and Polish explanation that ends with what happened ("Nothing was saved"). Covered: signed out, plan changed on another screen, offline, route or road through Poland/Germany changed by the partner, road through Poland or Germany locked by saved positions, trip does not fit, tonight's town no longer fits, departure time or driving hours refused, previous plan missing/no longer fits/arrival not accepted, booked stay must be removed first, stop not on route, garage too low. Anything else shows the screen's own "may not have been saved — reload and check" text. Errors are kept as codes and translated while drawing, so switching language changes them too. Safe-save codes, the reload button for a stale plan and the offline refusal behave as before.
- **Position updates (check-ins).** Shown as "position update / aktualizacja pozycji" so they are not confused with hotel check-in. A refused update says why (past the end of the route, distance does not match the town, route changed, signed out, or a general refusal) instead of the raw English server sentence. Undo failure has its own message. Waiting count reads "Position updates waiting to send: N" (no plural problem). Distances use the selected language's number format.
- **Trip settings and route cards.** "Pin" became "Keep departure/arrival/days fixed" with a one-line explanation that the app calculates the third value; the computed departure is "Calculated departure". Typed date fields explain the expected format next to them. Driving "blocks" became "driving stretches", "cap" became "limit". Corridors are named routes (Rhône valley, Lorraine, Massif Central, Switzerland). Winter equipment wording says what the rule is. Local notices (fixed values, invalid, saved, partly saved) are also stored as keys, so they switch language.
- **Driving hours and departure time.** "Driving allowance" became "driving hours". Trip dates show as "Tue 3 Nov" / "wt., 3 lis" instead of 2026-11-03; durations show hours and minutes; cost changes show a sign and the selected currency format. The conflict text no longer points to a section name that does not exist.
- **Tonight's stop.** Preview times use the trip clock (no raw timestamps), durations and cost are formatted, and the help says what hotel searches do not check.
- **Day plan, map, re-plan banner, previous plan.** Held → "Tentative, not booked"; locked → "Booked"; "Release stop" → "Remove tentative stop". The banner no longer tells you to "cancel that booking in the hotel vault"; it says a booked stay is in the way and that removing it from the app does not cancel the real reservation. Map position time and km are localized. Previous-plan wording from #70 is kept where it was already clear; refusals now explain themselves.
- **Overnight stays (hotels).** Title "Overnight stays / Noclegi". "Lock stay" → "Save as booked"; "Cancel stay" → "Remove booking from the app" with "This only changes the app. To cancel the real reservation, contact the hotel." Money uses the selected language (`0,00 €` in Polish). Navigation links read "Open in Google Maps / Apple Maps / Waze". The QR pass is the "Hotel check-in card" and its planned arrival uses the trip clock. A load failure is shown as a flag, so it also switches language.
- **Emergency help.** Emergency numbers card and breakdown card are fully in English and Polish. Country rules have a Polish version in the calculator (`stepByStepRulesPl`, `countryNamePl`); official names, numbers and local terms are unchanged (BAU, Notrufsäule, borne d'appel, DGT V-16, Guardia Civil de Tráfico). Problem guides show the existing Polish text. "Dog" became "pet" (the household travels with cats). The WhatsApp location message is in the recipient language picked by the user; French now really produces French, the "problem" line is in the message language, and "Route A"/"beacon" are gone. Location failure now says so instead of silently keeping the sample coordinates.
- **Equipment checklist.** Sentence-case labels in both languages, "Required / Wymagane" badge, pet wording, rest-stop count without a plural problem, localized litres/km.
- **Fuel, tolls and driving log.** Fully bilingual: "Fuel, tolls and driving log", Summary/Fuel/Tolls/Driving tabs, planned cost, spent so far, difference, average fuel price, tolls by country, "Copy to moving expenses". Money, litres, km, speed and durations use the selected language. The rest warning is now a reason code from the calculator (`reason: "duration" | "distance"`) translated on screen; the old English sentence is gone from the calculator.
- **Packing and parcels.** Title "Packing, car load and parcels". Status change and delete notices are translated with a translated Undo; the box number is shown as saved (the old code printed "Box #Box #07"). A refused roof-box placement shows a clear Polish/English explanation instead of the raw server sentence; other failures show a translated "may not have been saved" message. The "box added" notice now appears only after the server confirms the save (it used to appear before the answer). Labels are sentence case, the car-load message is translated from the warning level, weights use `formatKg` (`19,2 kg`), percentages use the selected decimal mark, parcel counts use "Parcels: N".

## Terms chosen

See the #81 rows added to `docs/language-guide.md`. Main ones: position update / aktualizacja pozycji; keep … fixed / stały …; calculated … / obliczony …; tentative, not booked / wstępny, bez rezerwacji; booked stay / zarezerwowany nocleg; remove booking from the app / usuń rezerwację z aplikacji; driving hours / godziny jazdy; driving stretch / odcinek jazdy; road through Poland/Germany / droga przez Polskę/Niemcy; hotel check-in card / karta zameldowania w hotelu; boot / bagażnik; car load / ładunek auta.

## Contracts kept

- Server messages and action result shapes are unchanged. The round-1 builder only moved the existing sentences into exported constants (`trip_validation.ts`, `checkin_route.ts`, `cargo_budget.ts`) so the screen can recognise them.
- No calculation, threshold, route, daylight, height, price, booking or save rule changed. The 5 cm garage margin in the copy matches the existing `VEHICLE_HEIGHT_MARGIN_M`.
- Two calculator display outputs changed shape: `checkRestCompliance` returns `reason` instead of an English `warning`, and the emergency message builder accepts `fr` and picks a default problem line per message language. Their tests were updated to check the same thing (which limit was broken; that the English message is built).
- `cargo_budget.calculateCargoBudget().warningMessage` (English) is still produced but no longer shown; the screen uses `warningLevel`.

## Handed to other tickets

- #84: DGT card and DGT registration manager/modal (Spanish registration).
- #85: pocket card and emergency information printable views and their print text. #81 only renamed the two header buttons that open them ("Pocket card (A4)", "Emergency information (A4)").
- `CheckpointLegCard.tsx` is not mounted anywhere; left unchanged.
- Overview readiness card wording about cargo/flight plan: #82.

## Saved data left as it is

Box numbers, titles, rooms ("Master Bedroom"), notes, hotel names/addresses, fuel stations, motorway sections and driver names are shown exactly as saved. The fixed hotel-card guest names and car plate are app defaults and unchanged.

## Decisions for Patryk to review

1. Saved positions are called "position updates" on screen to keep "check-in" for hotels. Internal names (`checkin`, `tripCheckins`) are unchanged.
2. British "boot" is used in English (the app uses en-GB dates).
3. Typed date-and-time fields stay text fields (changing them to date pickers would be a new feature); they now show the format to type.
4. Removed the success toast that the box form showed before the server answered; the workspace shows it after a confirmed save.
5. The breakdown card's latitude/longitude fields and message-language list were raised to 44 px because they were touched and measured 26 px.

## Known gaps

- Real iPhone/Safari and Android/Firefox checks are still open (#71). Browser proof is automated Chromium at 1440×900 and 390×844.
- T3 preview was opened successfully. Two snapshot attempts failed with "Preview snapshot failed: Preview automation snapshot timed out after 15000ms." Clicking also timed out; resize did not produce the phone viewport. Desktop packing measurements used T3 page scripts; screenshots and phone checks used the documented Playwright fallback. See t3-preview-and-touch-size.md.
- The fuel/tolls "Copy to moving expenses" action does not report a failure (it never did); out of scope.
- Packing icon buttons were measured and repaired: inspect/edit/delete/copy are 44 by 44 px; status lists and boot presets are at least 44 px tall. These are recorded desktop measurements in both languages. Phone screenshots passed in run 4; the browser test does not separately record packing-control sizes at phone width. Unchanged carrier links remain small.

## Proof

See `VERIFICATION.md` in this folder.

## For the next builder (#82)

Reuse `TripWriteFeedback`'s pattern (store the code, translate on render, `fallback` for unknown errors), the `trip_format.ts` helpers (`formatTripDate`, `formatWallClock`, `formatDuration`, `formatMoney`, `formatKg`) and `formatNumber(value, decimals, language)`. Check `.scratch/.../evidence/81/browser/` for the pattern of the focused browser check.


## Verification continuation receipt (OpenAI, 2026-10-31)

Typecheck after the touch-size repair: exit 0. Full verification after that repair: exit 0, 113 files and 1,321 unit tests, lint and build. Clean full E2E run 4: 107 passed in 13.0 minutes, exit 0 at 22:29:29 +01:00. This continuation inspected the existing receipts and did not repeat tests or start an app. Source/test files have no modification time later than run 4's start; the final 61-file source/test/guide manifest was created retrospectively here, not before that run.

Restored 178 regenerated historical files from raw tracked HEAD bytes, after backing up all regenerated bytes outside the repository and checking the earlier status record for historical WIP. Every restored file was compared byte for byte; historical trees are clean. The older 190-file restoration list describes a previous run and was preserved. Current #81 browser evidence and all old logs were retained.

Known copy gap: the fixed fallback carrier name "Other Carrier" still appears in Polish (already recorded in t3-preview-and-touch-size.md). This needs the independent reviewer's assessment before approval; this receipt does not claim full language acceptance. Physical-phone checks remain open. No code or tests were changed by this continuation.

Ready for the coordinator to prepare the candidate commit and request independent Gemini review. No review approval, ticket completion, commit, push, PR, issue change or power action is claimed. Ports 3181 and 3182 were checked free; no server needed stopping. Exact files and exclusions: CHANGED-FILES.md.

## 2026-10-31 correction — Google round 1 repair (OpenAI)

The earlier generic-carrier and mobile packing-measurement gaps above are now repaired locally. The card name, overweight badge, tracking link and form cap hint translate registry identifier `other` through the existing dictionary; brands, saved user text and business rules are preserved. Tracking links have 44 px minimum targets. The automated EN/PL desktop/mobile journey now measures the populated packing workspace and edit form, including all input types and textareas, and checks actual carrier labels, the overweight badge, cap hint and tracking destination. Four focused cases pass. New evidence is kept separately in `repair-gemini-1/`; earlier dated statements and artifacts remain unchanged.

OpenAI now also contributes source and test repairs, alongside earlier Anthropic implementation. Independent Google review is still required for the next committed head. One completed review was NOT CLEAR; this repair is not approval or completion. Full final checks and historical-artifact restoration are recorded in RESPONSE-GEMINI-1.md and VERIFICATION.md after they finish. Physical-phone checks remain outstanding. Coordinator ledger/resume, old evidence, delivery and power actions remain outside this builder's changes.

Final repair receipt (2026-10-31): source/test repair is uncommitted over 67551af4ffb3981a6b441b038906efdfff3d4b34. Targeted 5/5, tsc 0, pinned verify 0 (1,324 tests), full isolated E2E 107/107 (13.0m, no retries reported), ended 22:58:15 +01:00. Restored 177 regenerated historical artifacts to incoming saved bytes; all 349 backed-up files match. All 61 source manifest hashes and 22 older root command-log hashes match. Ports 3181/3182 free; index and HEAD unchanged. See RESPONSE-GEMINI-1.md and repair-gemini-1/ receipts. Ready for coordinator commit and fresh independent Google review. Physical phones remain untested; no approval, commit, push, PR, issue or power action is claimed.
