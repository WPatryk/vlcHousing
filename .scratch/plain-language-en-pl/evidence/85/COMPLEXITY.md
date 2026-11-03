# Complexity check

ESLint `complexity` compared every changed or new source file (tests, E2E and `.scratch` excluded) with base `96f5b40`, using `measure-complexity.cjs` (copied from #84). Rule from #83: new functions stay at or below 10; existing functions above 10 do not grow. Raw details: `complexity-raw.json`; script output: `complexity.txt`. Re-measured after the repair round.

| Source | Largest before | Largest after |
| --- | ---: | ---: |
| src/app/api/export/backup/route.ts | 8 | 8 |
| src/app/api/export/calendar/route.ts | 4 | 6 |
| src/app/api/export/todoist/route.ts | 5 | 7 |
| src/components/export/A4DocumentPreviewModal.tsx | 7 | 7 |
| src/components/handover/ProtokolZdawczoOdbiorczyPrintView.tsx | 26 | 26 |
| src/components/housing/LauContractAuditPrintView.tsx | 8 | 7 |
| src/components/housing/SeguroDeImpagoDossierPrintView.tsx | 4 | 4 |
| src/components/landing/Ex18NieVerdeDossierPrintView.tsx | 6 | 6 |
| src/components/landing/PadronDossierPrintView.tsx | 1 | 1 |
| src/components/landing/RiviaTransferRequestPrintView.tsx | 2 | 2 |
| src/components/landing/SepaDirectDebitPrintView.tsx | 7 | 7 |
| src/components/landing/SipHealthcareDossierPrintView.tsx | 10 | 10 |
| src/components/landing/SpanishTaxDossierPrintView.tsx | 1 | 2 |
| src/components/layout/MasterDossierModal.tsx | 11 | 10 |
| src/components/pet/PetTransitPassPrintView.tsx | 3 | 3 |
| src/components/transit/DgtMatriculationDossierPrintView.tsx | 3 | 4 |
| src/components/transit/RoadTripEmergencyModal.tsx | 6 | 6 |
| src/components/transit/RoadTripEmergencyPrintView.tsx | 5 | 5 |
| src/components/transit/TransitPocketCardPrintView.tsx | 4 | 8 |
| src/components/transit/useSavedTripDocuments.ts | 5 | 5 |
| src/lib/calculators/cita_previa_dossier.ts | 13 | 13 |
| src/lib/calculators/solvency_dossier.ts | 36 | 36 |
| src/lib/export/calendar.ts | 12 | 11 |
| src/lib/export/document_preview_helpers.ts | 17 | 17 |
| src/lib/export/master_dossier.ts | 3 | 3 |
| src/lib/export/spanish_format.ts | new | 3 |
| src/lib/export/trip_documents.ts | 5 | 8 |
| src/lib/i18n/translations.ts | 0 | 0 |
| src/lib/i18n/trip_format.ts | 5 | 5 |

Result: no function above 10 grew, and every function that grew stays at or below 10.

Repair-round changes:
- `MasterDossierModal.tsx`: the document switch (`renderDossierContent`, 11) and the data switch (`getDossierData`, 9) were replaced by one table and `findBinderDocument` (3); the component itself is 9 → 10. The file's largest function drops from 11 to 10.
- `document_preview_helpers.ts`: the id switch became a `Map` lookup (`findPreflightSpec`, 2). `validateWarsawHandover` stays 8. The largest functions (`validateSepa` 17, `validateDocumentPreflight` 17 before #85, 9 after) are unchanged by this round.
- `trip_format.ts`: `formatTripDate` 1 → 4 (the year option). `spanish_format.ts`: new, largest `formatDateEs` 3.
- Spanish print views: unchanged or +1 (`DgtMatriculationDossierPrintView` 3 → 4 with the band lookup).

## Behaviour check

`tsc-chunk6.txt` exit 0; unit logs per change (`green-binder-preflight.txt`, `green-rivia-check.txt`, `green-year-dates.txt`, `green-spanish-formats.txt`).
