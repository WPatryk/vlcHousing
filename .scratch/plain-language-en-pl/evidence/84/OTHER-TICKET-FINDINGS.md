# Findings outside ticket 84 wording

Recorded, not fixed. Each was present at base `91b11e0` unless stated.

## Behaviour problems

- **Future padrón date gives more than 60 days.** `calculateDgtModelo06Countdown` (`src/lib/calculators/dossier_deadlines.ts:83-84`) computes `daysRemaining = 60 - daysElapsed`. When the padrón date is still in the future, `daysElapsed` is negative, so the timeline shows values such as "79 out of 60" (`src/components/timeline/DocumentExpiryTracker.tsx:132`). Its title is also fixed English ("DGT Modelo 06 Tax Exemption (100% IEDMT Saving)").
- **Clearing the RIVIA arrival date breaks the dialog.** The countdown calls `toISOString` on an invalid date and throws.
- **RIVIA arrival default differs from the trip.** The dialog starts at arrival `2026-11-19`; the trip plan arrival is `2026-11-06`.
- **Pet step saves have no failure message.** Toggle, delete, add and edit in `PetTransitWorkspace.tsx` (lines 53, 62, 332, 478) await the server action and ignore its result. A refused or failed save shows nothing to the user.
- **Unreachable IBAN check.** `validateSpanishIban` (`src/lib/calculators/sepa_migration.ts:338`) strips every non-letter, non-digit character first, so the later "invalid characters" message can never show. A typo such as `ES12-34!...` is silently cleaned instead.

## Data and wording outside the #84 screens

- **RIVIA title says cats, the form is for a dog.** Base title "RIVIA Companion Animal Registration (2 Cats)" (now "(2 cats)" / "(2 koty)"); the RIVIA data is one dog, Milo (`Canina`), and step 7 is the city dog register. Kept as written; the household should confirm which pets exist.
- **Computed but never shown.** `CitaPreviaModal` computes `validatePadronPrerequisites` / `validateEx18Prerequisites`; `RiviaRegistryModal` computes `missingFields` and `blockerMessage`. None is rendered.
- **Unused Spanish document list.** `sip_healthcare.ts` `requiredDocuments` is Spanish and not shown on screen; the SIP print view (#85) is its only possible reader.
- **Unused Polish keys in Title Case.** `citaPrevia.tasaPaid` / `tasaPending` ("Opłata Tasa 790-012 Opłacona w Banku") are not used by any component. Left as is.
- **Seeded English pet steps.** `src/db/seed.ts` rows are saved household data; edits keep `stepCode`, so seeded and user-written rows cannot be told apart. Shown as saved, not translated.
- **English close labels outside #84.** `aria-label="Close modal"` at `src/components/layout/MasterDossierModal.tsx:272` and `src/components/transit/RoadTripEmergencyModal.tsx:66`.

## Test reliability

- **Service worker turns a failed, unsaved GET into `net::ERR_FAILED`.** `public/sw.js` (map tile and static file branches) gives the browser a network error when its fetch fails and nothing is saved; Chromium then logs `Failed to load resource: net::ERR_FAILED`, which fails specs that require zero console errors (run 2, `departure_exception.spec.ts:152`; earlier #82). Proof and limits: `verification-diagnosis/DIAGNOSIS.md`. The exact request in run 2 is **not proved**; run 3 passed, so no trace was kept. No app or test fix in #84.
