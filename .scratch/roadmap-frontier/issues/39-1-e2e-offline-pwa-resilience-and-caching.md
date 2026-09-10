# Ticket #39.1: Playwright E2E Test Suite for Offline PWA Resilience & Service Worker Caching

**Module**: `e2e/offline_pwa_resilience.spec.ts` & `src/components/pwa/OfflineStatusBar.tsx`  
**Branch**: `feat/ticket-39-1-e2e-offline-pwa-resilience-and-caching`  
**Assigned Roles**: Principal QA Automation Architect, Performance & Resilience Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 3 (Edge Cases, Resilience & Mobile Experience)**

---

## 🎯 Context & Objective
During the 2,650 km driving transit across the Pyrenees mountain pass and border crossings, internet connectivity is expected to drop. The command center integrates a native Service Worker (`/sw.js`) that caches app shell assets, map tiles, and all 6 statutory printable A4 dossiers (Pocket Card, Emergency Road Dossier, Pet Pass, Solvency, Warsaw Handover Protocol, DGT Modelo 06). When offline, the `OfflineStatusBar` banner activates.

This ticket implements an end-to-end browser test suite simulating network drops (`context.setOffline(true)` and `vlc:set-offline`) to verify that the offline alert renders correctly, cached dossiers remain accessible, and reconnection gracefully restores online status.

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/offline_pwa_resilience.spec.ts`
Implement test cases covering:
1. **Pyrenees Offline Network Drop & Banner Activation**:
   - Simulate offline state via `context.setOffline(true)` or custom event `vlc:set-offline`.
   - Assert `OfflineStatusBar` renders at the top of the viewport with role `alert` and live region attributes.
   - Assert "6/6 Dossiers Ready" / "6/6 Gotowych" shield badge is visible.
2. **Direct Offline Pocket Card Access**:
   - While offline, click "Open Pocket Card" / "Otwórz Kartę" button in the offline banner.
   - Verify `TransitPocketCardModal` opens with 4-panel foldable A4 print preview.
3. **Master Dossier Access in Offline Mode**:
   - Click "Dossiers" in the offline banner.
   - Assert Master Dossier binder opens and displays all statutory dossiers available from cache.
4. **Reconnection & Banner Auto-Dismissal**:
   - Simulate online recovery via `context.setOffline(false)` or `online` event.
   - Assert `OfflineStatusBar` dismisses smoothly without disrupting the user's active workspace.
5. **Banner Manual Dismissal**:
   - In offline mode, click the banner close (`X`) button.
   - Verify banner unmounts and remains dismissed during the current session.

---

## ✅ Acceptance Criteria
- [ ] Spec `e2e/offline_pwa_resilience.spec.ts` created with 5 resilience E2E tests.
- [ ] Network disconnection and recovery simulated cleanly using Playwright context APIs.
- [ ] Offline banner visibility, pocket card opening, and dossier accessibility verified.
- [ ] Tests pass cleanly in headless Playwright runner (`pnpm test:e2e`).
- [ ] Zero regressions across existing Vitest unit test suite (611 tests).
