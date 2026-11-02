# Complexity check

ESLint `complexity` compared the changed source files with base `91b11e0`, using `work/measure-complexity.cjs`. Rule from #83: new functions stay at or below 10; existing functions above 10 do not grow. Raw details: `complexity-raw.json`; script output: `complexity.txt`.

| Source | Largest before | Largest after |
| --- | ---: | ---: |
| src/components/landing/BureaucracyStreamCard.tsx | 24 | 19 |
| src/components/landing/CitaPreviaModal.tsx | 15 | 15 |
| src/components/landing/RiviaRegistryModal.tsx | 17 | 17 |
| src/components/landing/SepaMigrationModal.tsx | 20 | 20 |
| src/components/landing/SipHealthcareModal.tsx | 53 | 19 |
| src/components/pet/PetTransitDossierModal.tsx | 2 | 2 |
| src/components/transit/DgtMatriculationManager.tsx | 15 | 14 |
| src/components/transit/DgtMatriculationModal.tsx | 3 | 3 |
| src/components/workspaces/PetTransitWorkspace.tsx | 16 | 16 |
| src/components/workspaces/ValenciaLandingWorkspace.tsx | 7 | 7 |
| src/lib/calculators/cita_previa_dossier.ts | 13 | 13 |
| src/lib/calculators/dgt_matriculation.ts | 9 | 9 |
| src/lib/calculators/pet_transit_compliance.ts | 11 | 11 |
| src/lib/calculators/rivia_registry.ts | 12 | 8 |
| src/lib/calculators/sepa_migration.ts | 8 | 8 |
| src/lib/calculators/sip_healthcare.ts | 20 | 20 |
| src/lib/calculators/valencia_landing.ts | 5 | 5 |
| src/lib/i18n/translations.ts | 0 | 0 |

## Functions that would have grown, and the offset

The new optional `language = "en"` parameters and the translated labels added one point each to four functions. Each was brought back to or under its base value without changing results:

| Function | Base | Before offset | Final | Offset |
| --- | ---: | ---: | ---: | --- |
| `DgtMatriculationManager` | 15 | 16 | 14 | Countdown colour chosen from a status table instead of a nested ternary |
| `PetTransitWorkspace` | 12 | 13 | 12 | Progress percent divides by `Math.max(count, 1)` instead of a zero-check ternary |
| `validateRiviaPrerequisites` | 12 | 13 | 8 | Four "blank text" checks read from one required-field list |
| `validateSipPrerequisites` | 13 | 14 | 11 | Pathway checks read from two tables keyed by `SipCoveragePathway` (both pathways listed, so the compiler flags a new one) |

ESLint counts optional chaining (`?.`) as a branch, so swapping `!x || x.trim() === ""` for `!x?.trim()` alone changes nothing; it was kept only inside the RIVIA loop.

## Script false positives

The script matches before and after by function name. Many arrow functions share the name "Arrow function", so it reports `PetTransitWorkspace.tsx` "Arrow function: 1 -> 16" and `sip_healthcare.ts` "Arrow function: 1 -> 20". The raw data shows the same arrows at 16 (base line 152, now 155) and 20 (base line 329, now 425): no growth.

## Behaviour check

After the offsets: `green-complexity.txt` (62 files, 809 unit tests passed across calculators, landing, workspaces and transit) and `tsc-complexity.txt` (exit 0).
