# #81 inventory — road trip and packing

Base: origin/master ac341dc (includes #80). Source read on 2026-10-31 before any change. "Problem found" lists what was wrong at that point; the fix and proof are in HANDOFF.md.

States: N normal, E empty, I invalid, L loading, S saved/success, R rejected/refused, O offline, T stale (plan changed on another screen).

## Road trip workspace (`RoadTripWorkspace.tsx`), owner #81

| Surface | Source | States | Problem found |
| --- | --- | --- | --- |
| Trip header | `TripHeader.tsx`, `roadTrip.*`, `routeCosts.r1..r3` | N | "Live Transit Hub" title; route names end in "corridor"; km numbers always English format; "Pocket Card (A4)" / "Emergency Dossier (A4)" Title Case. |
| Trip settings form | `TripSettingsPanel.tsx`, `routeCosts.*` | N, I, S, R, O, T | "Pin departure/arrival/days", "Pin exactly two anchors."; ISO-timestamp labels; "block"/"cap" jargon; "Check the highlighted settings" (fields only carry `aria-invalid`, nothing is visibly marked); refusals other than route/entry leg/connection fell to "Could not save"; status/error stored as translated text, so a language switch left the old language. |
| Route comparison cards | `RouteComparisonCards.tsx`, `routeCosts.*` | N, R (needs confirmation, partner changed route), O, T | "corridor" route names; km and hours shown with `toFixed` (English decimals in Polish). |
| Where are we / check-ins | `WhereAreWeCard.tsx`, `TownCheckin.tsx`, `useCheckinQueue.ts`, `checkin_queue.ts`, `whereAreWe.*` | N, E (no check-ins), I (odometer), L (locating), S, R (rejected replay), O (queued), storage error | Rejected check-in showed the raw server sentence (English in Polish, e.g. "Check-in is beyond the active route"); undo failure showed the sync-failure text; "0 check-ins waiting to sync" plural/zero; km numbers English format; "check-in" confusable with hotel check-in. |
| Driving hours and departure time | `DrivingAllowancePanel.tsx`, `drivingAllowance.*`, `departureException.*` | N, I, R (infeasible, refused date, conflicts), S, O, T | "allowance", "pinned", "block" jargon; trip dates shown as raw `2026-11-03`; saved-rule list raw; server refusals ("This driving allowance is not feasible…", "This departure time cannot be saved…") hidden under "Could not save"; conflict text points to a section name that no longer exists ("Overnight stays & check-in passes"). |
| Tonight's stop | `TonightStopPanel.tsx`, `tonightStop.*` | N, E (no town fits), S, R (town no longer fits), O, T | Preview showed raw ISO times (`2026-11-03T18:30:00+01:00`) for endpoint and arrival, `€0` without locale or sign, hard-coded "min"; refusal hidden under generic failure. |
| Previous plan | `PreviousPlanPanel.tsx`, `previousPlan.*` | N, E, L, R (no longer fits, arrival not confirmed, nothing to restore), S, O, T | Refusals hidden under generic failure; km English format. Wording otherwise current (#70). |
| Re-plan banner, apply, confirm, undo toast | `ReplanBanner.tsx`, `roadTrip.replan*` | N (behind/ahead), needs confirmation, needs unlock, not applicable, S + undo toast, R, T | "Unlock first … Cancel that booking in the hotel vault" suggests cancelling a real booking and names the old "vault". |
| Day-by-day plan | `TripDayPlan.tsx`, `roadTrip.*` | N, infeasible, from position, held stop dropped, release R/O/T | "Locked/Held" terms; "Release stop" unclear about app-only effect; km in English format. |
| Route map and legend | `ActiveRouteMap.tsx`, `activeRouteMap.*` | N, E (no position) | Last position time printed as raw ISO; "Held, not booked"/"Locked" legend terms; zoom labels already translated. |
| Overnight stays (hotel list) | `TransitHotelVaultCard.tsx`, `transitHotels.*` | N, E, L, load error, I (bad link), S, R (garage too low, booked stay, refused), O, T | "Locked", "Lock stay", "Cancel stay" (removes the app record only, never the real booking); money shown as `€123.00` in both languages; navigation links labelled `google`/`apple`/`waze`; refusals hidden. |
| Hotel check-in pass | `TransitHotelPassModal.tsx` | N, missing parking | Planned arrival printed as raw ISO. Guest names/plate are fixed app defaults (unchanged). |
| Emergency numbers | `EmergencyQuickDial.tsx`, `transit_execution.ts#getRouteAEmergencyContacts` | N | Entirely fixed English (heading, badge, service, coverage). |
| Breakdown help, location message, problem guides, 24 h vet | `RoadsideBreakdownProtocolsCard.tsx`, `road_emergency_protocols.ts` | N, location unavailable, copied | Entirely fixed English; Polish problem guides existed in the calculator but were never shown; country rules English only; location message status always English inside a Polish/Spanish/German message; "French" message option produced English; "corridor", "beacon", "mandate". |
| Car equipment checklist and pet rest stops | `TransitPackingCard.tsx`, `transit_checklist.ts`, `roadTransit.*` | N, all required packed, missing required | "Route A" title; "Mandatory" badge English only; checklist law/source tags partly English only ("Pet Welfare", "EU Standard"); items say "dog" while the profile can hold cats. |
| Fuel, tolls and driving log | `TransitExpenseLogCard.tsx`, `transit_expense_log.ts`, `transitExpense.*` | N, E, S (copied to expenses) | Almost entirely fixed English ("Waypoint Telemetry", "Stints", "Runway Target", "Corridor Toll Breakdown"); rest warning built in English by the calculator; money always English format. |
| DGT card and modal (Spanish car registration) | `DgtExemptionCard` in `RoadTripWorkspace.tsx`, `DgtMatriculation*` | — | Owner **#84** (settling into Valencia: a Valencia admin task like SIP/RIVIA). Print view **#85**. Not changed here. |
| Pocket card and emergency dossier (printable) | `TransitPocketCardModal.tsx`, `RoadTripEmergencyModal.tsx`, print views, `tripDocument.*`, `transitPocketCard.*` | — | Owner **#85** (document previews/print). #81 renames only the header buttons that open them. |
| `CheckpointLegCard.tsx` | not mounted anywhere | — | Dead code, no user can see it. Logged, not changed. |

## Shared trip save feedback, owner #81

| Surface | Source | Problem found |
| --- | --- | --- |
| `TripWriteFeedback` / `tripWriteError` | `TripWriteFeedback.tsx` | Callers stored the translated fallback sentence, so a language switch left the old language; every expected server refusal except stale plan/offline became a generic "could not save". |
| Server refusal sentences | `app/actions.ts`, `trip_validation.ts`, `checkin_route.ts`, `trip_settings.ts` | Plain English strings returned to the client. Needed exported constants so the client can recognise them without copying sentences (rule from #80). |

## Packing and parcels workspace (`CargoWorkspace.tsx`), owner #81

| Surface | Source | States | Problem found |
| --- | --- | --- | --- |
| Header and totals | `CargoWorkspace.tsx`, `cargo.*` | N, E | "Cargo Logistics, Trunk Payload & Courier Dispatch"; m³/kg with `toFixed`. |
| Status change and delete notifications | `CargoWorkspace.tsx` | S + undo | English only: "Box #3 marked as in transit", "Undo"; delete undo label English. |
| Add/edit errors | `CargoWorkspace.tsx`, `cargo_budget.ts#validateCargoPlacement` | R | Roof-box refusal shown as raw English server text in Polish (named in plan 003). |
| Car load gauge | `PayloadBudgetGauge.tsx` | N, near limit, overweight | Title Case labels; inline ternaries otherwise bilingual. |
| Roof box gauge | `RoofBoxGauge.tsx`, `cargo.roofBox*` | N, over capacity, heavy item, not fitted | Title Case; wording otherwise clear. |
| Courier section and tabs | `CourierDispatchSection.tsx`, `CargoChannelTabs.tsx` | N, E, overweight | "Route A" channel label, "Courier Freight", "Vault"; "overweight parcel(s)". |
| Box card | `CargoBoxCard.tsx` | N, statuses | Title Case statuses ("Sealed & Weighed", "Dispatched / In Transit"). |
| Box form | `CargoBoxFormModal.tsx` | N, I, saving, S | Title Case labels; English-only placeholders ("e.g. Box #10", room example). |
| Box inspection | `InspectBoxModal.tsx` | N | Title Case headings. |

## Handed to other tickets

- #84: DGT exemption card, DGT registration manager/modal.
- #85: pocket card and emergency dossier modals/print views (`tripDocument`, `transitPocketCard`), document preview "pre-flight" wording, DGT print view.
- #80 (done): offline banner and service-worker fallback text. #81 owns only trip-specific offline/queued messages, all covered above.
- Overview readiness card mentions "Cargo & Logistics" and "flight plan": #82.

## 2026-10-31 correction — round 1 repair coverage

The populated packing card and edit form are now covered in EN/PL at 1440×900 and 390×844. The test creates a heavy Other courier parcel through the screen, checks its card badge/link and edit cap hint, and measures every packing button/link/select/input/textarea without type exclusions. Existing road-trip control measurement scope stays as before. Tracking links now meet the 44 px minimum. See RESPONSE-GEMINI-1.md and repair-gemini-1/ for red/green proof and final results; this entry does not claim independent approval or real-phone acceptance.
