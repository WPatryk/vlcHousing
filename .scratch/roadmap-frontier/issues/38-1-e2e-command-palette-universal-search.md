# Ticket #38.1: Playwright E2E Test Suite for Command Palette & Universal Search

**Module**: `e2e/command_palette.spec.ts` & `src/components/layout/CommandPaletteModal.tsx`  
**Branch**: `feat/ticket-38-1-e2e-command-palette-universal-search`  
**Assigned Roles**: Principal QA Automation Architect, UI/UX Test Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 2 (Interactive UI & Power-User Tools)**

---

## 🎯 Context & Objective
The Command Palette (`Cmd+K` / `Ctrl+K` / `/`) is the primary keyboard-first power tool in the application, indexing properties, cargo boxes, tasks, Warsaw handover inventory, pet transit steps, dossiers, and quick system actions.

This ticket implements end-to-end browser test coverage validating shortcut triggers, fuzzy text filtering, arrow key navigation, partner filter pill scoping, and action dispatching.

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/command_palette.spec.ts`
Implement test cases covering:
1. **Shortcut Triggers & Dismissal**:
   - Press `Meta+k` (or `Control+k`) and verify Command Palette modal opens and focuses the search input.
   - Press `Escape` and verify modal closes.
   - Press `/` from an unfocused main window and verify Command Palette opens.
   - Click Header HUD search button and verify modal opens.
2. **Multi-Domain Fuzzy Search Filtering**:
   - Type `"Ruzafa"` and verify property results appear under "Properties / Mieszkania".
   - Type `"Trunk"` or `"Karton"` and verify cargo box results appear under "Cargo / Paczki".
   - Type `"Rabies"` or `"Wścieklizna"` and verify pet compliance results appear under "Pet Transit / Koty".
   - Type `"Padrón"` or `"Dossier"` and verify statutory dossier options appear.
3. **Keyboard Arrow Navigation & Selection**:
   - Type a query returning multiple items.
   - Press `ArrowDown` and `ArrowUp` to cycle through highlighted items.
   - Press `Enter` on a highlighted property item and assert immediate navigation to the Housing workspace.
4. **Partner Filter Pills in Palette**:
   - Click the "Patryk" filter pill inside the palette and assert search items are scoped to Patryk/Both.
   - Click the "Marlena" filter pill and assert search items are scoped to Marlena/Both.
   - Reset to "All" and verify full search index is available.
5. **Quick Action Dispatch**:
   - Search for "Language" or "Język".
   - Select "Switch to Polish (Polski)" or "Switch to English".
   - Press `Enter` and assert instant application language update.

---

## ✅ Acceptance Criteria
- [ ] Spec `e2e/command_palette.spec.ts` created with 5 comprehensive E2E tests.
- [ ] Keyboard shortcuts (`Cmd+K`, `/`, `Escape`, `ArrowDown`, `ArrowUp`, `Enter`) verified in live browser.
- [ ] Fuzzy search, partner filtering, and tab navigation verified.
- [ ] Tests pass cleanly in headless Playwright runner (`pnpm test:e2e`).
- [ ] Zero regressions across existing Vitest unit test suite (611 tests).
