# 33.3: Relocation Readiness Index & Macro Progress HUD

**What to build:**
A composite macro progress engine calculating a weighted 0–100% Relocation Readiness Index across all 4 relocation flight plan milestones, embedded directly into Mission Control.

1. **Readiness Scoring Engine (`src/lib/calculators/readiness_index.ts`)**:
   - Weighted score calculation across 4 relocation pillars:
     - **Warsaw Exit (25%)**: Critical pre-departure tasks, cat passport & microchip verification, Warsaw apartment handover protocol status.
     - **Cargo & Logistics (25%)**: Box packing completion percentage, car trunk payload weight adherence (<100% payload capacity), DPD courier dispatches.
     - **Housing & Solvency (25%)**: Property hunting status (at least 1 property in viewing/contract stage), Solvency Dossier completeness, LAU lease audit score.
     - **Valencia Landing (25%)**: Cita Previa appointments booked (Padrón + EX-18), RIVIA cat registration readiness, SIP healthcare center identified, SEPA utility transfer list.
2. **Interactive Macro Readiness Card (`src/components/mission/RelocationReadinessCard.tsx`)**:
   - Circular SVG progress ring / radial gauge showing the overall percentage score and readiness status (e.g., *"On Track"*, *"Attention Needed"*, *"Departure Ready"*).
   - Expandable breakdown drawer with pillar progress bars and 1-click jump links to overdue actions.
3. **Integration with Mission Control Workspace**:
   - Positioned prominently in `MissionControlWorkspace.tsx` alongside Morning Partner Sync and Phase Stepper.
4. **100% Unit Test Coverage**:
   - Comprehensive test suite in `src/lib/calculators/readiness_index.test.ts` verifying all pillar weightings, edge conditions (0% empty, 100% completed), and threshold warnings.

**Blocked by:**
None

**Status:**
ready-for-agent

- [ ] Weighted calculation engine in `src/lib/calculators/readiness_index.ts`.
- [ ] Visual radial gauge component `src/components/mission/RelocationReadinessCard.tsx`.
- [ ] Integration into `MissionControlWorkspace.tsx`.
- [ ] Full bilingual support in `src/lib/i18n/translations.ts`.
- [ ] 100% unit test coverage in Vitest.
