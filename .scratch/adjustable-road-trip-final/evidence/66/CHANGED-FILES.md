# Changed files

All changes remain uncommitted. LEDGER.md and RESUME.md already contained coordinator edits at builder start; those were preserved. No dependency/lockfile change or earlier-batch evidence diff.

## Application and schema

- `src/app/actions.ts`
- `src/app/page.tsx`
- `src/components/CommandCenterApp.tsx`
- `src/components/transit/ReplanBanner.tsx`
- `src/components/transit/RouteComparisonCards.tsx`
- `src/components/transit/TransitHotelVaultCard.tsx`
- `src/components/transit/TripDayPlan.tsx`
- `src/components/transit/TripSettingsPanel.tsx`
- `src/components/transit/TripWriteFeedback.tsx`
- `src/components/transit/replan_persistence.ts`
- `src/components/useSyncedProfileDates.ts`
- `src/components/wizard/SettingsModal.tsx`
- `src/components/wizard/SetupWizardModal.tsx`
- `src/db/index.ts`
- `src/db/schema.ts`
- `src/db/trip_version.ts`
- `src/lib/actions/trip_validation.ts`
- `src/lib/i18n/translations.ts`

## Tests and fixtures

- `e2e/complete_trip_save.spec.ts`
- `e2e/entry_leg_guard.spec.ts`
- `e2e/town_checkin.spec.ts`
- `e2e/transit_execution.spec.ts`
- `src/components/CommandCenterApp.test.tsx`
- `src/components/layout/HeaderHUD.test.tsx`
- `src/components/transit/ReplanBanner.test.tsx`
- `src/components/transit/TransitHotelVaultCard.test.tsx`
- `src/components/transit/route_settings.test.ts`
- `src/components/transit/saved_trip_documents.test.tsx`
- `src/components/useSyncedProfileDates.test.ts`
- `src/db/complete_trip_save.test.ts`
- `src/db/route_connection.test.ts`
- `src/db/route_write_guard.test.ts`
- `src/db/trip_persistence.test.ts`
- `src/lib/calculators/daylight_consumers.test.ts`
- `src/lib/export/trip_documents.test.ts`
- `src/lib/routes/route_a72_consumers.test.ts`

## Documentation and batch records

- `.scratch/adjustable-road-trip-final/CHECKLIST.md`
- `.scratch/adjustable-road-trip-final/LEDGER.md`
- `.scratch/adjustable-road-trip-final/RESUME.md`
- `AGENTS.md`
- `CONTEXT.md`

## Evidence and tools

- `.scratch/adjustable-road-trip-final/evidence/66/BASELINE-REGRESSIONS.test.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/CHANGED-FILES.md`
- `.scratch/adjustable-road-trip-final/evidence/66/ENVIRONMENT.json`
- `.scratch/adjustable-road-trip-final/evidence/66/HANDOFF.md`
- `.scratch/adjustable-road-trip-final/evidence/66/SOURCE-MANIFEST.json`
- `.scratch/adjustable-road-trip-final/evidence/66/VERIFICATION.md`
- `.scratch/adjustable-road-trip-final/evidence/66/WRITER-INVENTORY.md`
- `.scratch/adjustable-road-trip-final/evidence/66/browser-tools.md`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/applied-1440-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/applied-1440-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/applied-390-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/applied-390-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/failed-1440-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/failed-1440-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/failed-390-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/failed-390-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/observations-1440-en.json`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/observations-1440-pl.json`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/observations-390-en.json`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/observations-390-pl.json`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/observations.json`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/outdated-1440-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/outdated-1440-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/outdated-390-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/outdated-390-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/reloaded-1440-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/reloaded-1440-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/reloaded-390-en.png`
- `.scratch/adjustable-road-trip-final/evidence/66/browser/reloaded-390-pl.png`
- `.scratch/adjustable-road-trip-final/evidence/66/complete-save-coverage.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/complexity-command.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/complexity-tests.json`
- `.scratch/adjustable-road-trip-final/evidence/66/complexity.json`
- `.scratch/adjustable-road-trip-final/evidence/66/complexity.md`
- `.scratch/adjustable-road-trip-final/evidence/66/e2e-attempt2.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/e2e-before-automatic-feedback.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/e2e-focused-rerun.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/e2e-focused.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/e2e-repair-focused.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/e2e.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/focused-bootstrap.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/focused-feedback.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/focused-initial.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/focused-read-and-offline.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/green-automatic-adoption.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/green-complete-save.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/red-arrival-mirror.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/red-automatic-adoption.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/red-committed-baseline.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/red-complete-save.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/red-history-artifacts.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/source-stability.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/typecheck-initial.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/typecheck.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/verify-before-automatic-feedback.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/verify-before-read-repair.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/verify-initial.txt`
- `.scratch/adjustable-road-trip-final/evidence/66/verify.txt`
- `.scratch/adjustable-road-trip-final/measure-complexity.mjs`

The supplementary committed-source snapshot is retained only under the ignored evidence/66/node_modules/baseline folder; it is not part of the diff.
