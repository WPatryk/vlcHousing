# Ticket 85 inventory: documents, printing and exports

Owner key: **85** = this ticket; **saved** = household data or saved records shown as stored; **official** = official name, form identifier or required recipient wording kept as written; **80–84** = earlier ticket (chrome already done there).

Status: `done` (EN/PL changed and proved by the named log or capture), `kept` (deliberately unchanged, with reason), `recorded` (problem written down in OTHER-TICKET-FINDINGS.md, not fixed).

## 1. Document launchers, binder and preview

| Surface | File | States | Change | Status |
| --- | --- | --- | --- | --- |
| Document binder dialog: title, subtitle ("all 6" with 11 items), trip dates (raw ISO), counts, "Bundle Ref", rows (title, subtitle, "p."/"str.", "Ready"/"Draft", "Ref:"/"Jur:"), preview/open buttons, footer close ("Cancel" label), close icon `aria-label="Close modal"` | `layout/MasterDossierModal.tsx`, `export/master_dossier.ts` | open, EN/PL, each row | plain EN/PL titles and purposes, "Document language: …" per row, dates via `formatWallClock`, translated labels, page count label, close labels, rows as list items | done (`green-binder-preview.txt`; `browser/*-binder-*.png`) |
| Catalog text reused by search results | `master_dossier.ts` → `CommandPaletteModal.tsx:411` | search query/result | same catalog strings | done (no extra code) |
| A4 preview: title, "A4 210×297mm", subtitle, completeness badge/drawer ("Pre-flight"), check labels/hints (English, 8 broken characters), "Required"/"Prerequisite", authority, pages, zoom buttons (40 px), "Fit", mobile "Print", close | `export/A4DocumentPreviewModal.tsx`, `export/document_preview_helpers.ts` | ready, missing required, missing recommended, zoom fit/100 %, desktop/mobile | language-aware check text, fixed characters, hints written as instructions (true whether a check passes or fails), 44 px zoom buttons, translated short labels | done (`green-preview-checks.txt`, `green-generic-hint.txt`; `browser/*-preview-contract-check.png`) |
| Preview toolbar at 390 px: Print and Close pushed past the right edge; title and language line cut off | same | mobile | `flex-wrap` on the action row; title and language line wrap (layout edit, finding 10) | done (`red-preview-toolbar-390/` → `e2e-targeted-3.txt`) |
| Binder footer at 390 px: "Close" squeezed by the repeated subtitle | `MasterDossierModal.tsx` | mobile | — | recorded (finding 11; existed before #85) |
| Preview opened from the dialogs (solvency, SIP, SEPA, RIVIA, DGT) | 83/84 dialogs | open | same shared preview; their own language labels stay (83/84) | done (shared component) |
| Binder preview body: Padrón, EX-18 and SIP rows showed the solvency summary under their own title | `MasterDossierModal.tsx` | open each row | one id table for body + completeness data; unknown ids keep the solvency fallback | done (finding 1; `red-binder-documents.txt` → `green-binder-preflight.txt`) |
| Completeness check ids and fields: SIP and RIVIA dialogs (`sip_health`, `rivia_pet_registry`) got the general check; Warsaw read fields the binder data lacks; binder SIP had no data | `document_preview_helpers.ts`, `MasterDossierModal.tsx` | binder and dialogs | id `Map` with all earlier ids plus the dialog ids; Warsaw reads `details.*`; rules unchanged | done (finding 2; `red-preflight-ids.txt` → `green-binder-preflight.txt`) |
| DGT completeness check reads fields the DGT package lacks (owner, chosen ITV, VIN/plate outside `vehicle`) | `document_preview_helpers.ts` | binder, DGT dialog | — | recorded (finding 2, needs an owner/ITV source) |

## 2. Trip documents (screen language)

| Surface | File | Change | Status |
| --- | --- | --- | --- |
| Emergency information dialog: close icon label, load error kept as text at load time | `transit/RoadTripEmergencyModal.tsx`, `useSavedTripDocuments.ts` | translated close label; error translated while drawing | done (`green-trip-documents.txt`) |
| Emergency information page: route id/entry leg ids, raw ISO times, EN·PL slash notes and contact notes, "FR: tolls…" | `transit/RoadTripEmergencyPrintView.tsx`, `export/trip_documents.ts` | selected-language notes/contacts, `<time dateTime>` with formatted text, readable route names | done (`green-trip-documents.txt`; `browser/*-emergency*.png/pdf`) |
| Pocket card dialog and page: fixed English title, "PANEL n", labels, fold text, "Travelers:", "Ref:", pre-filled "Unknown / Brak danych" | `transit/TransitPocketCardModal.tsx`, `TransitPocketCardPrintView.tsx`, `trip_documents.ts` | translated labels; pet panel data and structure unchanged (41.9); missing values print the translated "fill in by hand"; one A4 page kept; rabies and Swiss vignette dates via `formatTripDate(…, { isWithYear: true })` ("20 May 2027") | done (`green-trip-documents.txt`, `green-year-dates.txt`; `browser/*-pocket-card*.png/pdf`, 1 page each) |

## 3. Recipient and record documents (print bodies)

| Document | File | Intended language | Official wording kept | App-authored fixes | Status |
| --- | --- | --- | --- | --- | --- |
| Solvency summary for landlord/insurer | `housing/SeguroDeImpagoDossierPrintView.tsx`, `solvency_dossier.ts` | Spanish | LAU/Ley 12/2023 references, amounts, 35 % | "official underwriting report" claim replaced by "prepared by the applicants … an estimate" (Spanish); amounts, decimals and dates in Spanish format (`spanish_format.ts`); checklist texts `(15.000 € o más)`, `(+452 €/mes)` | done (`green-recipient-print.txt`, `green-spanish-formats.txt`); copyable Markdown report still `€1,200` (recorded, finding 7) |
| Rental contract check sheet | `housing/LauContractAuditPrintView.tsx` | screen language | Spanish suggested replies (labelled, `lang="es"`) | sheet follows the screen language; "Dictamen Jurídico" → "our own check … not legal advice"; "Printed on" date with year via `formatTripDate` | done (`green-lau-tax-print.txt`, `green-year-dates.txt`; `browser/*-contract-check*`) |
| Tax summary | `landing/SpanishTaxDossierPrintView.tsx` | screen language | regime names (RETA, IRPF, Ryczałt, Beckham, LIRPF) | Spanish headings + English titles + English footer → screen language; "Printed on" date with year via `formatTripDate` | done (`green-lau-tax-print.txt`, `green-year-dates.txt`) |
| Padrón request | `landing/PadronDossierPrintView.tsx` | Spanish, city's Valencian form title | Valencian title, Ajuntament office names | dates as dd/mm/yyyy; binder row now opens this document | done (`green-spanish-formats.txt`, `green-binder-preflight.txt`) |
| EX-18 / NIE Verde | `landing/Ex18NieVerdeDossierPrintView.tsx`, `cita_previa_dossier.ts` | Spanish | Modelo EX-18, Tasa 790-012 | "NRC-PENDING-BANK" → Spanish pending text; amounts, decimals and dates in Spanish format (`spanish_format.ts`) (`€12,00`, `(€12.00)`, `€7.200` → `12,00 €`, `7.200 €`); binder row now opens this document | done (`green-recipient-print.txt`, `green-spanish-formats.txt`, `green-binder-preflight.txt`) |
| SIP healthcare | `landing/SipHealthcareDossierPrintView.tsx` | Spanish, Valencian title | Conselleria names | dates as dd/mm/yyyy; binder row now opens this document with its own check | done (`green-spanish-formats.txt`, `green-binder-preflight.txt`) |
| RIVIA | `landing/RiviaTransferRequestPrintView.tsx` | Spanish | Ley 2/2023, RIVIA, CVCV, ICOVV | "EU Pet Passport (PL)", "Booster" → Spanish; "Conforme" and "refuerzo en vigor" claims → "Comprobar …" instructions (finding 4); dates as dd/mm/yyyy | done (`green-recipient-print.txt`, `green-rivia-check.txt`, `green-spanish-formats.txt`); pre-ticked vet checks recorded |
| SEPA mandate | `landing/SepaDirectDebitPrintView.tsx` | Spanish (with the standard English mandate title) | "SEPA Direct Debit Mandate" subtitle | header date as dd/mm/yyyy | done (`green-spanish-formats.txt`) |
| DGT car registration | `transit/DgtMatriculationDossierPrintView.tsx` | Spanish | Modelo 06, IEDMT, IVTM, ITV, Ley 38/1992 | 8 step titles/offices printed in Spanish; "NIE-PENDING (EX-18)" → Spanish; amounts, decimals and dates in Spanish format (`spanish_format.ts`); road-tax band `12 to 15.99 CVF` → `De 12 a 15,99 CVF` | done (`green-recipient-print.txt`, `green-spanish-formats.txt`); owner name recorded (finding 3) |
| Handover protocol | `handover/ProtokolZdawczoOdbiorczyPrintView.tsx` | Polish | declarations, art. 675 k.c. | whole Polish condition labels; Polish rooms/categories via `handoverLabel(…, translations.pl)` | done (`green-recipient-print.txt`; `browser/*-handover*`) |
| Pet travel pass | `pet/PetTransitPassPrintView.tsx` | English | EU 576/2013, Ley 7/2023, RIVIA | "T-48h to T-24h" and related shorthand → plain English | done (`green-recipient-print.txt`) |

## 4. Exports and server responses

| Surface | File | Change | Status |
| --- | --- | --- | --- |
| Calendar file (.ics): calendar name, `[Both]` owner prefix, "Track/Phase/Status" codes, alarm texts "Reminder:"/"Due Today:" | `export/calendar.ts`, `api/export/calendar/route.ts` | language from the `vlc_lang` cookie; saved titles/descriptions/locations as saved (`$&`, `{tokens}` literal); PRODID/UID/CATEGORIES/STATUS/DTSTART/TRIGGER unchanged | done (`green-exports.txt`; `browser/*-calendar.ics`) |
| Calendar subscriptions (`?token=`, no cookie) | same | — | kept English (finding 9) |
| Todoist CSV | `export/todoist.ts`, `api/export/todoist/route.ts` | file unchanged (Todoist import tokens and saved text); JSON error responses in the cookie language | done (`green-exports.txt`; header checked in `documents_language.spec.ts`) |
| Backup JSON | `api/export/backup/route.ts` | file content unchanged; JSON error responses in the cookie language | done (`green-exports.txt`) |
| `/api/diagnostics/health` errors | — | — | kept (#80 scope) |

## 5. Not owned / recorded only

- Saved trip-day tasks in English (`generateTripMilestones`, 82 finding): saved records, exported as saved. No rewrite.
- Binder/dialog id mismatches (findings 1–2): fixed in the repair round, except the DGT check fields (recorded).
- Known binder layout issue (multi-page A4 in the preview): recorded, not redesigned. No fix is claimed.
