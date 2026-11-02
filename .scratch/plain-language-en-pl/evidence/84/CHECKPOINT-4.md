# #84 checkpoint 4: RIVIA pet register helper

Date: 2026-11-02. Nothing committed.

## Done

- Plain English and Polish title, tabs, legal notice, deadline box, progress row, fees, clinic cards, request note and footer.
- The deadline sentence is built on screen from the status and the days left (`statusHealthy`…`statusCompleted`, previously unused keys). The calculator's English `actionRequired` is no longer shown; it is unchanged and still tested.
- "Days left: N" / "Pozostało dni: N" avoids wrong Polish plural forms.
- Fees use `formatMoney`, dates use `formatTripDate`. The total note uses the pet name from the record instead of a fixed "Milo".
- The calculator gives vet steps and the missing-padrón warning in the chosen language: `getRiviaTransferChecklist(dossier, language)`, `validateRiviaPrerequisites(dossier, language)`. Official names stay in brackets (Certificado de Empadronamiento, DIRA, Censo canino, Solicitud de Alta / Transferencia).
- Clinic opening hours are translated to Polish at display time (`localizeClinicSchedule`); unknown text is shown as written.
- Arrival date field and step website links are 44 px.
- Unchanged: fee amounts, 30-day rule, clinic data, pet and owner data, the Spanish request preview and print/preview buttons (#85).

## Tests

- Red: `red-rivia.txt`. Green: `green-rivia.txt` (4 files, 142 tests). `tsc --noEmit` exit 0 before the last wording fix.
- New component test pins the date (2026-12-14) so the "5 days left" sentence is stable.
- Updated pins: `e2e_roadmap_delivery` T1.F7.4 step 1 title and Scenario 4.5 tab names and day template; `e2e/bureaucracy_gating.spec.ts` RIVIA day label, deadline line (now matches "Deadline: " so the tab name cannot satisfy it) and steps tab.

## Recorded, not fixed

- Title says "(2 cats)" but step 7 and the fee are for the city dog register and the pet record is Milo. Kept as written.
- Arrival date default `2026-11-19` differs from the trip plan arrival (2026-11-06).
- Clearing the arrival date makes the countdown calculator throw (`toISOString` on an invalid date). Existing behaviour.
- `missingFields` and `blockerMessage` are computed but never shown.

## Next

SEPA bank and direct debits helper.
