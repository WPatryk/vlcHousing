# Ticket #39.2: Playwright E2E Test Suite for Mobile Viewport Navigation & Touch Drawer

**Module**: `e2e/mobile_touch_drawer.spec.ts` & `src/components/layout/MobileNav.tsx`  
**Branch**: `feat/ticket-39-2-e2e-mobile-viewport-touch-drawer`  
**Assigned Roles**: Principal QA Automation Architect, Mobile QA Engineer  
**Skills**: `execute-ticket`, `tdd`, `cyclomatic-complexity`  
**Priority**: **Tier 3 (Edge Cases, Resilience & Mobile Experience)**

---

## 🎯 Context & Objective
While desktop browser navigation uses top phase steppers and horizontal tab bars, mobile devices rely on a dedicated bottom sticky navigation bar and an expandable bottom sheet drawer (`MobileNav.tsx`) to access secondary workspaces and diagnostic tools.

All current E2E tests run on desktop Chrome (`1440x900`). This ticket implements Playwright test coverage specifically targeting mobile device viewports (`iPhone 14`, `390x844`) to validate mobile bottom navigation, bottom sheet drawer opening/closing, badge counters, and $\ge 44\text{px}$ touch target compliance.

---

## 🏗️ Architectural Specification

### 1. New Playwright Test Spec: `e2e/mobile_touch_drawer.spec.ts`
Implement test cases covering:
1. **Mobile Bottom Navigation Bar Rendering**:
   - Set viewport to mobile resolution (`390x844`).
   - Verify that the desktop horizontal workspace bar is hidden and the sticky mobile bottom bar is visible.
   - Assert primary navigation tabs render: `Mission Control`, `Housing`, `Cargo`, `Handover`, and `More`.
2. **Primary Mobile Tab Navigation & Badge Counters**:
   - Tap "Housing" tab and verify Housing workspace mounts with active bottom bar highlight.
   - Assert badge counters (e.g. rental listings count, pending task count) render properly on tab icons.
3. **Expandable Bottom Sheet Drawer**:
   - Tap the "More" button on the mobile bottom bar.
   - Assert the bottom sheet drawer slides in from the bottom with secondary workspaces: `Timeline`, `Pet Transit`, `Road Trip`, `Runway`, `Valencia Landing`.
   - Tap "Valencia Landing" inside the drawer; assert the drawer dismisses and the Landing workspace mounts.
4. **Mobile Quick Action Buttons in Drawer**:
   - Open mobile drawer sheet.
   - Tap "Dossiers" or "Calendar" in the bottom quick action grid.
   - Verify corresponding modal opens cleanly over mobile viewport.
5. **Accessible Touch Target Sizing ($\ge 44\text{px}$)**:
   - Programmatically evaluate bounding box dimensions of all mobile bottom bar buttons, drawer links, and modal close buttons.
   - Assert all interactive touch targets meet or exceed $44\text{px} \times 44\text{px}$ accessible area.

---

## ✅ Acceptance Criteria
- [ ] Spec `e2e/mobile_touch_drawer.spec.ts` created with 5 mobile viewport E2E tests.
- [ ] Mobile bottom bar, bottom sheet drawer, and quick actions verified under mobile device emulation.
- [ ] Touch target bounding box dimensions validated ($\ge 44\text{px}$).
- [ ] Tests pass cleanly in headless Playwright runner (`pnpm test:e2e`).
- [ ] Zero regressions across existing Vitest unit test suite (611 tests).
