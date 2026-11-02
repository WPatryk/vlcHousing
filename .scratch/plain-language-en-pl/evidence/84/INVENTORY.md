# Ticket 84 inventory — pets and settling into Valencia

Owner key: **84** = changed here; **85** = printable document body/print interior (handed over, see bottom); **saved** = household data shown as saved; **80/81/82/83** = earlier ticket.

"Done" means the EN and PL text, states and labels below were changed, and the screen was checked in the browser journey `e2e/valencia_pets_language.spec.ts` (captures in `browser/`, EN/PL at 1440x900 and 390x844). Unit proof is named per row.

## Pet travel workspace (`PetTransitWorkspace.tsx`)

| Surface | States | Owner | Status |
| --- | --- | --- | --- |
| Header: title, subtitle, owner badge, travel profile line, steps-done counter, A4 button, Add step | normal, no steps (0 of 0), no profile | 84 | done (`pet_transit_language.test.tsx`; `pets`) |
| Microchip/rabies rule alert (body was fixed English; dictionary key unused) | always | 84 | done; now uses `petTransit.microchipAlertDesc` |
| Step list: toggle (done / not done), status badge, target date, person, edit/delete icons, delete confirmation | to do, in progress, done, pending save (disabled), empty list | 84; titles/descriptions/notes/rules **saved** | done (toggle `aria-pressed` + label, trip date format, "Both" → `common.both`, delete confirm reuses `tasksUI.deleteConfirm`, new empty message); row wraps on phones |
| Flights card and train card (fixed English facts, literal `$\le$`) | always | 84 | done; facts unchanged, `$\le$` replaced by words |
| Add step and Edit step dialogs: labels, placeholders, status/person options, Cancel/Save, close button | open, required title (native), saving | 84 | done (dialog role/label, labels linked to fields, 44 px fields/buttons; `pets-add-step`, `pets-edit-step`: 10 controls, all 44 px or more) |
| 24h vet clinics card: heading, badge, clinic specialities | always | 84; clinic names/addresses/phones are data | done; badge says "Saved clinic list", specialities translated at display time, phone link 44 px |
| Pet travel A4 button → `PetTransitDossierModal` chrome (title, subtitle, print, close) | open | 84 chrome; `PetTransitPassPrintView` body **85** | done (`pets-travel-papers`); subtitle says the printed pass is in English |
| Seeded pet steps (`src/db/seed.ts`, English) | saved rows | **saved** exception (edits keep `stepCode`, origin cannot be told apart) | recorded, unchanged |

## Life in Valencia workspace (`ValenciaLandingWorkspace.tsx`)

| Surface | States | Owner | Status |
| --- | --- | --- | --- |
| Header: title, phase badge, progress counter, five buttons | normal, partner filter | 84 | done (`valencia_language.test.tsx`; `landing`) |
| Padrón-first notice | always | 84 | done |
| Paperwork step cards (`BureaucracyStreamCard`): title, person, padrón-pending badge, status badge + select, office, time window, fee, form name, requirements toggle, prerequisites, documents, tip, document button, portal link | to do, booked, submitted, done; expanded/collapsed; padrón done/not done; language switch keeps status | 84 (handed from 83) | done (`valencia_landing.test.ts`, `valencia_language.test.tsx`). The two #83 notes are fixed: "Co przygotować (dokumenty: n)" in sentence case; stream titles and time windows translated ("Dni 1–3 po przyjeździe") |
| Spanish tax card | — | 83 (done) | no change |
| Appointments dialog (`CitaPreviaModal`): tabs, padrón portal bar, EX-18 blocker, partner switch, Tasa 790-012 fee sentence, four payment steps, bank list | three tabs, padrón done/not done | 84 chrome; Padrón/EX-18 print views **85** | done (`cita_previa_dossier.test.ts`; `cita-tasa`); header wraps on phones |
| Healthcare dialog (`SipHealthcareModal`): tabs, partner switch, missing-prerequisite list + explanation, two coverage options, step list, next-step button, centre/doctor screen, schedule/emergency labels, A4 tab controls, footer | padrón done/not done, each option, centre change, doctor selected | 84 chrome; SIP print view **85** | done (`sip_healthcare.test.ts`; `sip-steps`, `sip-centre`); emergency phone link 44 px; header wraps |
| Banking dialog (`SepaMigrationModal`): IBAN field and valid/invalid explanation, bank details, account-holder fields, bills summary, bill list + status buttons + amount, mandate controls | valid, each invalid reason, statuses | 84 chrome; SEPA mandate print view **85** | done (`sepa-iban` short-IBAN message, `sepa-bills`) |
| Pet register dialog (`RiviaRegistryModal`): tabs, notice, countdown, deadline, action line, fees, checklist + warning, vet list + filter, A4 controls, footer | healthy/urgent/critical/expired/completed, warning on/off, clinic selected | 84 chrome; RIVIA print view **85** | done (`rivia-deadline`, `rivia-steps`); clinic hours translated at display time |
| Car registration dialog (`DgtMatriculationModal` + `DgtMatriculationManager`): title, metric tiles, tabs, 8 steps, 60-day explanation + slider, ITV stations, print controls | step done/not, inside/outside 60 days | 84 chrome; DGT print view **85** | done (`valencia_language.test.tsx` PL DGT test; `dgt-steps`, `dgt-deadline` 75 days → tax due, `dgt-itv`, `dgt-print-tab`); step toggle `aria-pressed`, slider labelled, links 44 px |
| DGT card in Road trip (`DgtExemptionCard`, handed from 81) | always | 84 | done (`road-trip-dgt-card`); button now says "Open car registration steps" |

## Print controls (language checked, bodies untouched)

"Preview A4" and the print buttons in the SIP, SEPA, RIVIA and DGT dialogs were English inside Polish dialogs. They now reuse `masterDossier.previewAction` and the new `dgtMatriculation.print`. The five existing print-button labels moved to sentence case in EN and PL. Proof: `green-print-controls.txt`, the PL DGT unit test, `dgt-print-tab` captures.

## Not mounted / not displayed (recorded, unchanged)

- `CitaPreviaModal` computes `validatePadronPrerequisites` / `validateEx18Prerequisites` but never renders them. Their Spanish strings are not on screen.
- `validateRiviaPrerequisites().missingFields` and `blockerMessage` are not rendered (only `canProceed` and the first warning). The texts now follow the selected language, ready for whoever renders them.

## Handed to #85 (document bodies; intended language)

The surrounding dialog buttons and titles are #84. The printed pages below were not rewritten.

| Print view | File | Current body language | Note for #85 |
| --- | --- | --- | --- |
| Padrón request | `src/components/landing/PadronDossierPrintView.tsx` | Valencian (Catalan) heading "Sol·licitud d'Inscripció en el Padró Municipal d'Habitants" | confirm the intended language (city form is bilingual Valencian/Spanish) |
| EX-18 NIE Verde | `src/components/landing/Ex18NieVerdeDossierPrintView.tsx` | Spanish | official Policía Nacional form wording |
| SIP healthcare | `src/components/landing/SipHealthcareDossierPrintView.tsx` | Valencian heading | `sip_healthcare.ts` `requiredDocuments` is Spanish and unused on screen |
| RIVIA transfer request | `src/components/landing/RiviaTransferRequestPrintView.tsx` | Spanish | the form data describes one dog (Milo, `Canina`); the base dialog title says "(2 Cats)", kept as "(2 cats)" / "(2 koty)" (see OTHER-TICKET-FINDINGS) |
| SEPA mandate | `src/components/landing/SepaDirectDebitPrintView.tsx` | Spanish | official "Orden de Domiciliación" wording |
| DGT import dossier | `src/components/transit/DgtMatriculationDossierPrintView.tsx` | Spanish headings, English step titles from `dgt_matriculation.ts` defaults | mixed language inside one page; the screen now uses `localizeMatriculationStep`, the print view still reads the English defaults |
| Pet transit pass | `src/components/pet/PetTransitPassPrintView.tsx` | English | the dialog subtitle now tells the reader the pass prints in English |

Also for #85 or a later wording pass: `aria-label="Close modal"` stays English at `src/components/layout/MasterDossierModal.tsx:272` and `src/components/transit/RoadTripEmergencyModal.tsx:66` (outside #84 screens). `e2e/statutory_dossiers.spec.ts` covers these print views and was not changed.
