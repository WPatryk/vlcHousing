# Ticket 85 implementation handoff

Uncommitted candidate on `feat/85-plain-language-documents-exports` (base `96f5b40`), worktree `feat-80-plain-language-shared`. Implemented by Anthropic Claude Opus 5.5 (first round and the repair round after the coordinator's decisions). Frozen source: `source-manifest.json` (46 files, 2026-11-03); final tsc, verify (1,386 tests) and full E2E (123 passed) are green on it (`VERIFICATION.md`). The Spanish review list below was re-checked against the frozen diff: every added Spanish string is listed. **Ready for coordinator commit + independent review.** #85 is not claimed complete: the new Spanish text below goes to the coordinator's independent language review, and the recorded findings stay open.

## What people can do

- **Documents to print** (binder): every row has a plain EN/PL title and purpose, says which language the printout is in ("Document language: Spanish", "…: the language you use in the app"), and shows departure/arrival as readable dates. **Every row previews its own document**: Padrón, EX-18 and SIP no longer open the solvency summary.
- **Document preview**: plain EN/PL completeness list ("Missing details: 2", "What to check before you print"); each hint says what to do. **The check matches the document**: the SIP and RIVIA dialogs get their own checks instead of the general one, the binder SIP row checks the SIP data, the Warsaw handover check reads the real address, tenant, meters and keys. Zoom buttons are 44 px; on a 390 px phone the toolbar wraps so Print and Close stay on screen.
- **Emergency information and pocket card** print in the screen language: readable times, route names instead of codes, EN/PL notes, "Not in the app – fill in by hand" where the app has no saved value. Dates with a year use the app's day-month-year format ("20 May 2027", "20 maj 2027"). The pocket card is still one A4 page; pet panels print as stored.
- **Recipient documents** keep their recipient's language with English leftovers removed: Spanish EX-18, DGT, RIVIA, solvency summary, Padrón, SIP, SEPA; Polish handover record; English pet travel pass. **Spanish documents now write amounts, decimals and dates the Spanish way** (`12,00 €`, `28,9%`, `02/11/2026`); the DGT road-tax band is in Spanish. The RIVIA request asks the reader to check the rabies dates instead of declaring them correct. The solvency summary is not called an official insurer report.
- **Rental contract check and tax summary** follow the screen language; the contract check's Spanish replies are labelled "(in Spanish)", and it says it is the household's own check, not legal advice. "Printed on" uses the app's date format.
- **Calendar file** downloaded from the app uses the chosen language for app-written lines; saved task text stays as saved. **Download errors** (calendar, Todoist, backup) appear in the chosen language.

## How it was built

- One dictionary (`translations.ts`), existing formatters (`formatWallClock`, `formatClock`, `formatMoney`, `formatNumber`, `formatTripDate`, `fillTemplate`, `handoverLabel`), no new packages, no schema, data or formula changes.
- Pure builders take `language` with English as the default: `validateDocumentPreflight`, `buildTripDocuments`, `generateIcsCalendar`. Print views use `useLanguage()`. Fixed-language documents read a fixed table (`translations.pl` for the handover record, `STEP_TEXT_ES` by step number and `CVF_BRACKET_ES` by band for DGT).
- **Binder table** (`MasterDossierModal.tsx`): one `Map` from document id to printed body and completeness data, `findBinderDocument` with the old fallback for unknown ids (solvency body, empty data). Padrón uses `getDefaultPadronData()`, EX-18 `getDefaultEx18Data("Patryk")`, the same partner the binder already uses for SIP. Unreachable legacy keys (`sip_healthcare`, `rivia_pet_registry`) kept.
- **Completeness ids** (`document_preview_helpers.ts`): `VALIDATOR_BY_DOCUMENT_ID` `Map` (a `Map`, so an id such as `constructor` cannot hit an object property) holds every earlier id plus `sip_health` and `rivia_pet_registry`; unknown ids use the general check. Rules and thresholds unchanged.
- **Spanish formats**: `src/lib/export/spanish_format.ts` (`formatEuroEs`, `formatNumberEs`, `formatDateEs`, `es-ES`, dates read as UTC; non-date text prints as given). Used only by the seven fixed-Spanish print views. `Language` and the screen formatters are unchanged.
- **Dates with a year**: `formatTripDate(date, language, { isWithYear: true })` (en-GB/pl-PL, UTC, no weekday) for the four #85 callers; it replaces `formatRelocationDate` (en-US, local time) there. Older `formatRelocationDate` callers are untouched.
- Saved text inserted into a template uses a replacer function (`.replace("{title}", () => text)`), so `$&` and `{…}` stay literal (calendar test pins this).
- Export routes read the `vlc_lang` cookie inline, the same way `actions.ts` and `layout.tsx` do.
- **Layout edit outside pure wording:** `A4DocumentPreviewModal.tsx` action row `flex-wrap`, and `truncate` removed from the preview title and document-language line (finding 10, kept).
- Byte-level edit scripts keep CRLF files CRLF: `edit-year-dates.py`, `edit-spanish-formats.py`, `edit-inventory.py`.

## Official wording kept as written

Padrón/Empadronamiento form with the city's Valencian title and Ajuntament office names; SIP form with its Valencian title and Conselleria names; the SEPA mandate's standard English title "SEPA Direct Debit Mandate"; Modelo EX-18, Tasa 790-012, Modelo 06, IEDMT, IVTM, ITV, Ley 38/1992, LAU, Ley 12/2023, Ley 2/2023, RIVIA, CVCV, ICOVV, EU 576/2013, art. 675 k.c.; the handover declarations; the contract check's Spanish replies; "Patryk & Marlena (Unión Convivencial)"; clause titles that carry a Spanish legal term in brackets.

## New Spanish text for the independent language review

First round:
1. Solvency summary note: "Preparado por los solicitantes para el arrendador y la aseguradora de impago. Es una estimación, no una decisión de la aseguradora." (`SeguroDeImpagoDossierPrintView.tsx`, `solvency_dossier.ts`)
2. EX-18 unpaid receipt number: "Pendiente: se obtiene al pagar en el banco" (`Ex18NieVerdeDossierPrintView.tsx`)
3. DGT: "Pendiente (solicitud EX-18)" and the 8 step titles and offices in `STEP_TEXT_ES` (`DgtMatriculationDossierPrintView.tsx`)
4. RIVIA: "Pasaporte europeo emitido en Polonia" (`RiviaTransferRequestPrintView.tsx`)

Repair round:
5. RIVIA check lines (replace "Posterior a Microchip (Conforme)" and "Vacuna de refuerzo en vigor"): "Comprobar que es posterior a la implantación del microchip", "Comprobar la fecha de validez en el pasaporte europeo" (`RiviaTransferRequestPrintView.tsx`)
6. DGT road-tax bands (`CVF_BRACKET_ES`): "Menos de 8 CVF", "De 8 a 11,99 CVF", "De 12 a 15,99 CVF", "De 16 a 19,99 CVF", "20 CVF o más" (`DgtMatriculationDossierPrintView.tsx`)
7. Solvency default checklist: "Certificado Bancario de Titularidad y Fondos Líquidos (15.000 € o más)", "… rentas pasivas netas recurrentes (+452 €/mes)." (`solvency_dossier.ts`)
8. Reordered amounts in fixed text: "≥ 7.200 € Mínimo Legal", "(> 7.200 €)", "Importe: 12,00 €", "abonada (12,00 €)" (EX-18), "0,00 € (Exento)" (DGT), "Límite Seguro: 35,0%" (solvency). The `es-ES` output of the formatter (`12,00 €`, `15.000,00 €`, `1200,00 €` without a separator at four digits, `02/11/2026`) is also worth a look.

## Existing tests changed (copy pins, none weakened)

- `statutory_dossiers.spec.ts`: exact new catalog titles, rows as list items, dialog name "Document preview", completeness toggle and heading text.
- `transit_execution.spec.ts`: "Expected arrival in the saved plan:", row by heading, scoped "Zoom out", `S8 + A4`, `<time datetime>` instead of the raw ISO text, pocket card tyre line and `A2 via Poznań / Berlin` (values captured from the page).
- `daylight_rescheduling.spec.ts`, `route_a72.spec.ts`: `<time datetime>` and the EN/PL connection lines.
- `authenticated_contracts.spec.ts`: exact message per download instead of `/Unauthorized/` (health keeps `/Unauthorized/`).
- Unit: RIVIA hint pin, catalog fixtures with `outputLanguage`, trip-document missing values (`""`, shown as "fill in by hand").
- Repair round: `document_preview.test.ts` "validates Warsaw handover protocol" fixture changed from invented fields (`apartmentAddress`, `tenantFullName`, `meterReadingsCount`, `keySetsCount`) to the real binder shape (`details.propertyAddress`, `details.tenantName`, `details.meters`, `details.keys`); its assertions are unchanged. `RecipientPrintLanguage.test.tsx`: the #85 pin "Vacuna de refuerzo en vigor" moved into the new RIVIA check test as a must-not-appear line.

## New tests in the repair round (each names the bug it catches)

- `DocumentBinderLanguage.test.tsx` "previews the document named in the row" ×3: Padrón/EX-18/SIP rows showed the solvency summary and failed their completeness check.
- `document_preview.test.ts` "checks the data from the … dialog" ×2: the SIP and RIVIA dialog ids fell to the general check.
- `RecipientPrintLanguage.test.tsx`: RIVIA claims; Spanish amounts/decimals/dates across the seven Spanish documents; English "Printed on" in US order.
- `saved_trip_documents.test.tsx`: English pocket-card rabies date in US order. `trip_documents.test.ts`: Swiss vignette dates in US order.

## Reuse matrix for #86

| Helper or pattern | Used by #85 in | Note for #86 |
| --- | --- | --- |
| `formatWallClock` / `formatClock` | binder dates, emergency information, pocket card | consistent with #81/#82 trip times |
| `formatTripDate(…, { isWithYear: true })` | pocket card rabies date, Swiss vignette validity, "Printed on" in contract check and tax summary | the year-aware screen-language date; `formatRelocationDate` (en-US, local time) remains in header, settings and search |
| `spanish_format.ts` | the seven fixed-Spanish print views | only for documents whose language does not follow the screen |
| `formatMoney` / `formatNumber` | contract check, tax summary, trip summary km | screen language only |
| `handoverLabel(value, translations.pl)` | Polish handover print | same helper as the #82 form |
| `fillTemplate` vs replacer function | app text vs saved text in calendar and preview | use the replacer whenever saved text is inserted |
| inline `vlc_lang` cookie read | 3 export routes (+ `actions.ts`, `layout.tsx` ×2) | 6 copies now; a shared helper is a cross-area change |
| `outputLanguage` + `masterDossier.documentLanguage` | binder rows and preview header | the single source for a printout's language |
| binder id table / `VALIDATOR_BY_DOCUMENT_ID` | binder preview, completeness checks | add a new document id in both places |
| E2E measure helper (44 px, off-screen, cut-off, overflow) | `documents_language.spec.ts` (adds the off-screen check) | 5 spec copies; candidate for `e2e/helpers` |
| `preserve-history.py`, `manifest.py`, `run-e2e-final.ps1`, `run-check.ps1` | evidence/85 | copied from #84/#82 with the folder changed |

## Known limits (full list in `OTHER-TICKET-FINDINGS.md`)

1. DGT completeness check reads fields the DGT data does not have (owner, chosen ITV station; VIN and plate sit under `vehicle`). Needs an owner/ITV source first.
2. The copyable Spanish Markdown solvency report still uses `€1,200` and `35.0%`.
3. RIVIA section 4 prints three vet-side checks already ticked and "Vacuna Inactivada Autorizada UE"; not in the coordinator's named lines.
4. Data and features, unchanged by decision: DGT owner name default, pocket-card pet demo values, no car/insurance inputs.
5. Calendar subscriptions stay English (intentional exception). Known binder layout issues stay explicit exceptions: footer "Close" squeezed at 390 px, overlay after `page.pdf()`, multi-page A4 counts and the A4 page shifted left at 390 px. Not redesigned, no fix claimed.

## Process notes

- One first-round capture ran pnpm from Git Bash without the TURSO guard (no output; `env` showed 0 `TURSO*` names); retried through `run-check.ps1`.
- The Spanish-format red run used a first version of the euro-order check; the final check also ignores a `€` that ends the previous amount (neighbouring values such as `15.000,00 €12,5 meses` in page text). The English-order text (`€1,200`) fails both versions.
- Raw logs, traces, the preview start script and server log contain the test PIN or are private; share only the files listed in `ALLOWLIST.md`.
