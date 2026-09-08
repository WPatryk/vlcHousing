# 34.2: Optimistic UI Updates & Lightweight Toast Notification Engine

**What to build:**
A lightweight, zero-dependency toast notification system and optimistic UI wrapper providing instantaneous tactile feedback on partner actions (e.g. marking cargo boxes packed, toggling milestones, deleting entries) with undo capability.

1. **Lightweight Toast State Store (`src/lib/ui/toast_store.ts`)**:
   - Zero-dependency in-memory subscription store supporting `showToast()`, `dismissToast()`, auto-dismiss timeout (4000ms), and custom action buttons (e.g., *"Undo"*).
2. **Accessible Toast Viewport (`src/components/ui/ToastContainer.tsx`)**:
   - Fixed bottom-right / bottom-center notification container styled in Mediterranean Valencia Atelier palette (`#FAF8F5`, `#1C1917`, `terracotta-600`).
   - Smooth entrance/exit animations with ARIA live region (`aria-live="polite"`, `role="status"`).
   - $\ge 44\text{px}$ touch targets and dismiss button.
3. **Optimistic Action Integration**:
   - Wire optimistic updates for high-frequency actions:
     - Cargo box status toggle (*"Box #04 marked as In Transit • Undo"*)
     - Milestone task completion (*"Task marked as completed • Undo"*)
     - Property status changes (*"Added to Interested • View"*)
4. **100% Unit Test Coverage**:
   - Unit tests in `src/lib/ui/toast.test.ts` verifying toast queueing, auto-dismiss timers, manual dismiss, and callback execution.

**Blocked by:**
None

**Status:**
ready-for-agent

- [ ] Toast store engine in `src/lib/ui/toast_store.ts`.
- [ ] React toast container component `src/components/ui/ToastContainer.tsx` in `CommandCenterApp.tsx`.
- [ ] Integration with Server Actions in `src/app/actions.ts` and workspace event handlers.
- [ ] 100% unit test coverage for toast queue and timer management.
