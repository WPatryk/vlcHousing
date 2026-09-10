# Ticket #38.3: Playwright E2E Test Suite for Universal I18n Localization & Date Parity

**Module**: `e2e/i18n_localization.spec.ts` & `src/lib/i18n/LanguageContext.tsx`  
**Branch**: `feat/ticket-38-3-e2e-i18n-localization-and-date-parity`  
**Assigned Roles**: Principal QA Automation Architect, Internationalization Test Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 2 (Interactive UI & Power-User Tools)**

---

## 🎯 Context & Objective
The application provides full bilingual parity across Polish and English (🇵🇱 PL ⇄ 🇬🇧 EN) using natural human phrasing (`/no-ai-slop`). Language switching should instantly update all 9 workspace views, modal headers, navigation tabs, countdown banners, and date/currency formatting without page reloads or layout shifts.

This ticket implements an end-to-end browser test suite verifying that language switching correctly mutates all text nodes across every workspace, formats dates according to locale conventions, and persists the user preference across navigation and browser reloads.

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/i18n_localization.spec.ts`
Implement test cases covering:
1. **Header HUD Language Switching (PL ⇄ EN)**:
   - Click the 🇬🇧 EN button in Header HUD.
   - Assert that primary workspace navigation tabs update (e.g. `Mission Control`, `Housing Hunter`, `Cargo Logistics`, `Warsaw Handover`).
   - Click the 🇵🇱 PL button in Header HUD.
   - Assert that tabs update to Polish (e.g. `Pulpit Główny`, `Mieszkania Walencja`, `Logistyka i Bagaż`, `Zdanie Mieszkania WAW`).
2. **Modal Header & Button Localization Parity**:
   - In Polish mode, open Master Dossier modal and assert Polish titles (`Katalog Dokumentów i Raportów Formalnych`, `Dossier Wypłacalności`).
   - Switch to English, open Master Dossier modal, and assert English titles (`Master Relocation Document Binder`, `Tenant Solvency Dossier`).
3. **Locale-Aware Date & Countdown Formatting**:
   - Verify countdown text in Header HUD updates between Polish (`dni do wyjazdu`) and English (`days until move`).
   - Verify date formatting on timeline tasks and target move badges matches the active locale.
4. **Natural Translation Verification (`/no-ai-slop`)**:
   - Assert absence of banned AI jargon strings ("Matryca Sprintu", "Zaalokowany Runway", "Hub Dossier", "Wariancja") across all 9 workspaces in both language modes.
5. **Language Preference Persistence**:
   - Set language to English (`en`).
   - Reload the page via `page.reload()`.
   - Assert that the application re-hydrates in English without reverting to the default Polish.

---

## ✅ Acceptance Criteria
- [ ] Spec `e2e/i18n_localization.spec.ts` created with 5 comprehensive E2E tests.
- [ ] Instant DOM translation, date formatting, and persistence verified across all workspaces.
- [ ] Tests pass cleanly in headless Playwright runner (`pnpm test:e2e`).
- [ ] Zero regressions across existing Vitest unit test suite (611 tests).
