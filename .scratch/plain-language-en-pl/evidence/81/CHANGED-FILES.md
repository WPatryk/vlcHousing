# #81 exact candidate files

Ready for coordinator commit preparation, then fresh independent Gemini review. This is not ticket completion or review approval. Base: ac341dc5a2f0129b2a3d92e213537e59fdbc5921; branch: feat/81-plain-language-road-trip.

Contributors: Anthropic (implementation/copy/tests/touch repair) + OpenAI (verification documentation). No source/test changes in the OpenAI continuation.

## Source, tests and shared guidance (61 files)

Exact paths; current raw SHA-256 values are in source-manifest.json.

```text
AGENTS.md
CONTEXT.md
docs/language-guide.md
e2e/cargo_payload.spec.ts
e2e/daylight_rescheduling.spec.ts
e2e/departure_exception.spec.ts
e2e/driving_allowance.spec.ts
e2e/entry_leg_guard.spec.ts
e2e/mutation_boundaries.spec.ts
e2e/overnight_stays.spec.ts
e2e/route_a72.spec.ts
e2e/route_costs.spec.ts
e2e/tonight_stop.spec.ts
e2e/town_checkin.spec.ts
e2e/transit_checkin_offline.spec.ts
e2e/transit_execution.spec.ts
e2e/trip_language.spec.ts
e2e/trip_progress_pins.spec.ts
src/app/actions.ts
src/components/maps/ActiveRouteMap.tsx
src/components/transit/DrivingAllowancePanel.tsx
src/components/transit/EmergencyQuickDial.tsx
src/components/transit/PreviousPlanPanel.tsx
src/components/transit/ReplanBanner.test.tsx
src/components/transit/ReplanBanner.tsx
src/components/transit/RoadsideBreakdownProtocolsCard.tsx
src/components/transit/RouteComparisonCards.tsx
src/components/transit/TonightStopPanel.tsx
src/components/transit/TownCheckin.tsx
src/components/transit/TransitExpenseLogCard.tsx
src/components/transit/TransitHotelPassModal.tsx
src/components/transit/TransitHotelVaultCard.tsx
src/components/transit/TransitPackingCard.tsx
src/components/transit/TripDayPlan.test.tsx
src/components/transit/TripDayPlan.tsx
src/components/transit/TripHeader.tsx
src/components/transit/TripSettingsPanel.tsx
src/components/transit/TripWriteFeedback.tsx
src/components/transit/WhereAreWeCard.test.tsx
src/components/transit/WhereAreWeCard.tsx
src/components/transit/route_settings.test.ts
src/components/transit/trip_language.test.tsx
src/components/workspaces/CargoWorkspace.tsx
src/components/workspaces/cargo/CargoBoxCard.tsx
src/components/workspaces/cargo/CargoBoxFormModal.tsx
src/components/workspaces/cargo/CargoChannelTabs.tsx
src/components/workspaces/cargo/CourierDispatchSection.tsx
src/components/workspaces/cargo/InspectBoxModal.tsx
src/components/workspaces/cargo/PayloadBudgetGauge.tsx
src/components/workspaces/cargo/RoofBoxGauge.tsx
src/components/workspaces/cargo/cargo_language.test.tsx
src/lib/actions/checkin_route.ts
src/lib/actions/trip_validation.ts
src/lib/calculators/cargo_budget.ts
src/lib/calculators/road_emergency_protocols.test.ts
src/lib/calculators/road_emergency_protocols.ts
src/lib/calculators/transit_checklist.ts
src/lib/calculators/transit_expense_log.test.ts
src/lib/calculators/transit_expense_log.ts
src/lib/i18n/translations.ts
src/lib/i18n/trip_format.ts
```

## Current #81 evidence (90 files)

Include only these current-ticket evidence files; all old failure logs are retained. source-manifest.json intentionally excludes evidence to avoid hashes referring to themselves.

```text
.scratch/plain-language-en-pl/evidence/81/CHANGED-FILES.md
.scratch/plain-language-en-pl/evidence/81/CHECKPOINT.md
.scratch/plain-language-en-pl/evidence/81/HANDOFF.md
.scratch/plain-language-en-pl/evidence/81/INVENTORY.md
.scratch/plain-language-en-pl/evidence/81/VERIFICATION.md
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-breakdown.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-departure-time.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-driving-hours.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-emergency-numbers.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-equipment.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-expenses.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-header.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-hotels.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-observations.json
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-packing.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-position.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-settings-offline.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-settings.png
.scratch/plain-language-en-pl/evidence/81/browser/en-1440-tonight-preview.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-breakdown.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-departure-time.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-driving-hours.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-emergency-numbers.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-equipment.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-expenses.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-header.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-hotels.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-observations.json
.scratch/plain-language-en-pl/evidence/81/browser/en-390-packing.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-position.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-settings-offline.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-settings.png
.scratch/plain-language-en-pl/evidence/81/browser/en-390-tonight-preview.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-breakdown.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-departure-time.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-driving-hours.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-emergency-numbers.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-equipment.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-expenses.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-header.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-hotels.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-observations.json
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-packing.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-position.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-settings-offline.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-settings.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-1440-tonight-preview.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-breakdown.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-departure-time.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-driving-hours.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-emergency-numbers.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-equipment.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-expenses.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-header.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-hotels.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-observations.json
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-packing.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-position.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-settings-offline.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-settings.png
.scratch/plain-language-en-pl/evidence/81/browser/pl-390-tonight-preview.png
.scratch/plain-language-en-pl/evidence/81/complexity-raw.json
.scratch/plain-language-en-pl/evidence/81/complexity-summary.txt
.scratch/plain-language-en-pl/evidence/81/e2e-affected-1.txt
.scratch/plain-language-en-pl/evidence/81/e2e-affected-2.txt
.scratch/plain-language-en-pl/evidence/81/e2e-affected-3.txt
.scratch/plain-language-en-pl/evidence/81/e2e-affected-4.txt
.scratch/plain-language-en-pl/evidence/81/e2e-affected-5.txt
.scratch/plain-language-en-pl/evidence/81/e2e-attempt-1.txt
.scratch/plain-language-en-pl/evidence/81/e2e-attempt-2.txt
.scratch/plain-language-en-pl/evidence/81/e2e-attempt-3.txt
.scratch/plain-language-en-pl/evidence/81/e2e-attempt-4.txt
.scratch/plain-language-en-pl/evidence/81/e2e-final.txt
.scratch/plain-language-en-pl/evidence/81/e2e-shared-language-rerun.txt
.scratch/plain-language-en-pl/evidence/81/focused-browser-1.txt
.scratch/plain-language-en-pl/evidence/81/focused-browser-2.txt
.scratch/plain-language-en-pl/evidence/81/focused-browser-3.txt
.scratch/plain-language-en-pl/evidence/81/historical-restored-after-run4.json
.scratch/plain-language-en-pl/evidence/81/historical-restored.txt
.scratch/plain-language-en-pl/evidence/81/measure-complexity.cjs
.scratch/plain-language-en-pl/evidence/81/preserved-log-hashes.json
.scratch/plain-language-en-pl/evidence/81/red-tests.txt
.scratch/plain-language-en-pl/evidence/81/source-manifest.json
.scratch/plain-language-en-pl/evidence/81/t3-preview-and-touch-size.md
.scratch/plain-language-en-pl/evidence/81/typecheck-after-touch-fix.txt
.scratch/plain-language-en-pl/evidence/81/typecheck-final.txt
.scratch/plain-language-en-pl/evidence/81/verification-continuation-receipt.json
.scratch/plain-language-en-pl/evidence/81/verify-after-touch-fix.txt
.scratch/plain-language-en-pl/evidence/81/verify-final.txt
.scratch/plain-language-en-pl/evidence/81/versions.txt
```

## Coordinator-owned carryover

Preserved unchanged by this continuation; coordinator decides when to include these records.

```text
.scratch/plain-language-en-pl/CHECKLIST.md
.scratch/plain-language-en-pl/LEDGER.md
.scratch/plain-language-en-pl/RESUME.md
.scratch/plain-language-en-pl/evidence/80/REVIEW-GEMINI-2.md
```

## Exclusions

Do not commit any historical-before.zip, .scratch/plain-language-en-pl/bin/, generated test databases/build outputs, or the external historical backup. No #66-70/#80 browser artifacts belong in this candidate: their original tracked bytes have been restored. Older #80 review text is the explicit coordinator-owned exception above. Avoid adding entire parent evidence folders.

## 2026-10-31 correction — Google round 1 repair file ownership

OpenAI source/test repair files (relative to reviewed head 67551af4ffb3981a6b441b038906efdfff3d4b34):

- src/components/workspaces/cargo/CargoBoxCard.tsx
- src/components/workspaces/cargo/CargoBoxFormModal.tsx
- src/components/workspaces/cargo/cargo_language.test.tsx
- e2e/trip_language.spec.ts

Updated #81 records: HANDOFF.md, VERIFICATION.md, CHECKPOINT.md, INVENTORY.md, CHANGED-FILES.md and source-manifest.json. New response: RESPONSE-GEMINI-1.md. New repair-only receipts, scripts, observations, hashes and screenshots: repair-gemini-1/. Earlier source manifest bytes are retained there. Earlier logs and screenshots are preserved. The source manifest still covers the same 61 files over the issue base, with current hashes.

Pre-existing coordinator changes in LEDGER.md and RESUME.md, local bin/, untracked #80 historical-before.zip and REVIEW-GEMINI-1.md were not authored by this builder. Historical JSON status flags with empty diffs existed at start. Preserve these distinctions when staging; no index changes are made here. Mixed Anthropic/OpenAI authorship remains; a fresh Google review is needed.

Repair artifact indexes: repair-gemini-1/repair-file-list.json lists every owned source/test/document change with its raw hash; repair-gemini-1/artifact-manifest.json lists every new receipt, script, screenshot and observation in that repair folder (excluding its own hash). The old manifest is preserved separately. Do not stage coordinator LEDGER/RESUME changes, local bin/, the pre-existing #80 archive or review report as builder-authored changes.
