# Ticket #37.2: Playwright E2E Test Suite for Route A Transit Execution & Emergency Telemetry

**Module**: `e2e/transit_execution.spec.ts` & `src/components/workspaces/RoadTripWorkspace.tsx`  
**Branch**: `feat/ticket-37-2-e2e-transit-execution-telemetry`  
**Assigned Roles**: Principal QA Automation Architect, Full-Stack QA Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 1 (Critical User Paths & Statutory Blockers)**

---

## 🎯 Context & Objective
The Road Trip workspace coordinates the 2,650 km Warsaw ➔ Valencia road trip across Poland, Germany, France, and Spain. Key features include live waypoint check-ins, fuel/toll receipt logging with automatic Runway expense reconciliation, pet-friendly transit hotel vault check-ins, and European emergency breakdown protocol dispatch with 1-click WhatsApp GPS location beacons.

This ticket adds end-to-end browser test coverage ensuring that real-time trip progress, fuel variance ledgers, hotel passes, and breakdown protocols function seamlessly without runtime errors.

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/transit_execution.spec.ts`
Implement test cases covering:
1. **Waypoint & Checkpoint Status Toggling**:
   - Navigate to Road Trip workspace (`road-trip`).
   - Toggle check-in state on canonical checkpoints (Poznań, Schwabach, Mulhouse, Valence, Girona).
   - Assert progress percentage and completed distance update dynamically in the workspace header HUD.
2. **Fuel & Toll Variance Logging with Runway Sync**:
   - Log new transit receipt (fuel fill-up in France, e.g. 55 liters at €1.85/L = €101.75).
   - Verify that transit expense calculation updates the runway variance display.
   - Assert automatic synchronization to the `relocationExpenses` ledger under `fuel_tolls`.
3. **Overnight Pet-Friendly Transit Hotel Vault**:
   - Open Overnight Transit Hotel Vault card.
   - Inspect hotel details for Schwabach, Valence, and Girona (dog surcharges, enclosed parking, GPS links).
   - Open and inspect the QR check-in pass modal.
4. **Emergency Breakdown Protocols & WhatsApp SOS Beacon**:
   - Open Emergency Quick Dial / Breakdown Protocols modal.
   - Switch countries (PL, DE, FR, ES) to inspect country-specific rules (French Orange Call Boxes, safety vest requirements).
   - Verify generation of 1-click WhatsApp GPS emergency location beacon with triage information.
5. **4-Panel Foldable Transit Pocket Card**:
   - Open Transit Pocket Card modal (`TransitPocketCardModal`).
   - Validate 4-panel foldable A4 print preview rendering with emergency phone numbers, green card insurance, and offline QR codes.

---

## ✅ Acceptance Criteria
- [ ] Spec `e2e/transit_execution.spec.ts` created with 5 comprehensive E2E tests.
- [ ] Checkpoint status toggles, fuel variance logs, and expense sync verified in live DOM.
- [ ] Hotel pass modal, emergency breakdown protocols, and 4-panel pocket card verified.
- [ ] Tests pass cleanly in headless Playwright runner (`pnpm test:e2e`).
- [ ] Zero regressions across existing Vitest unit test suite (611 tests).
