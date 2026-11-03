# Ticket 85 checkpoint 2: trip emergency information and pocket card (2026-11-02)

Done (uncommitted, Anthropic Claude Opus 5.5):
- `trip_documents.ts`: `buildTripDocuments(data, language = "en")`. Emergency labels, Swiss service list, German connection, French toll note, 3PMSF/chains answers and the "your own answers" note come from the dictionary (`tripDocument`, existing `routeCosts` route/entry-leg/tyre wording). The three known catalog labels (Swiss vignette, S8/A4 and A2 Konin tolls) translate by exact label; unknown labels print as stored. Vignette validity dates use the existing `formatRelocationDate`. Missing car and hotel details are empty strings; the views print "Not in the app – fill in by hand". New `summary` line (route name, road through Poland, km, countries) replaces raw `R1 · PL_S8_A4`.
- `useSavedTripDocuments.ts`: builds in the selected language, reloads on a switch (as before), keeps an error flag and translates it while drawing.
- `RoadTripEmergencyPrintView.tsx`: `<time dateTime=ISO>` with `formatWallClock`; day heading/drive lines reuse `roadTrip.dayHeading` / `driveBlock`; Swiss source labelled.
- `TransitPocketCardPrintView.tsx`: all labels translated; panel badges are numbers; rabies date via `formatRelocationDate`; pet panel keeps the same data and fields (label text only). Pet name/breed stay as stored (English demo defaults in `transit_pocket_card.ts`, see findings).
- `RoadTripEmergencyModal.tsx`: close button name is `tripDocument.close` (was "Close modal").
- Dictionary: `tripDocument` rewritten EN/PL with new labels; `transitPocketCard` reduced to the four keys in use (unused `cardSubtitle`, `panel1Title`, `panel2Title`, `panel4Title` removed).

Red → green: `red-trip-documents.txt` (5 failed, 1 passed) → `green-trip-documents.txt` (96 passed in 17 files: `src/components/transit`, `src/lib/export`, `src/components/layout`). Placeholder captures: `capture-trip-documents*.txt`. `tsc-chunk2.txt` exit 0.

E2E pins changed (text/locator only, no timeouts): `statutory_dossiers.spec.ts` (catalog titles, list rows, "Document preview" dialog, "Fit to width", completeness button and heading), `transit_execution.spec.ts` (binder row by heading, scoped "Zoom out", "Expected arrival in the saved plan:", "S8 + A4", target arrival via `time[datetime]`), `daylight_rescheduling.spec.ts` (arrival via `time[datetime]`), `route_a72.spec.ts` (EN/PL connection line). Not yet run in the browser.

Next: recipient print bodies (DGT, EX-18, RIVIA, LAU, tax, solvency, protocol, pet pass), then exports, new E2E journey, docs.
