# #66 review round 1 — NOT CLEAR 7205b2371400561447b9b118c7dfa10fe357bb6e

Reviewer: claudeAgent_claude_personal/claude-opus-5-5 effort medium fastMode false, task node:delegated-task:command%3Amcp%3A95298397-2a5d-4dda-88dc-031d5200feba%3Adelegate-task%3Avlc-final-66-review-r1-7205b237. Read-only: HEAD unchanged, status empty start/end.

1. BLOCKING — false "changed on another screen" after own save. TripSettingsPanel.tsx:21-22 captures version once in useState; remount key is JSON.stringify(settings) (RoadTripWorkspace.tsx:93/:110); TransitHotelVaultCard.tsx:42-60 vaultKey covers route+stays only. Writes that bump version without changing settings (held-stop release in TripDayPlan, held-only replan apply such as extend_today, vault booking, any SettingsModal save since it always sends moveDate) leave the captured version stale. Scenario A: release held stop, then save settings panel → false rejection. Scenario B: save settings, then book hotel in vault → false rejection. Fix: include plan version in remount keys or resync captured version when untouched; add regression test.
2. Non-blocking — claimPlanVersion before assertRouteWrite (actions.ts:1038) replaces #63's specific "Your partner changed the route or Polish entry leg" message with the generic one; E2E assertions rewritten; ROUTE_CHANGED_ERROR UI branches unreachable. Record as decision or keep specific message.
3. Non-blocking — RESUME.md and HANDOFF.md still say uncommitted.
4. Non-blocking — SetupWizardModal.tsx:95-110 offline shows generic "Failed to save setup." instead of the offline explanation.
Confirmed fine: transaction atomicity, 10 writers versioned, migration fresh/existing, apply/undo single call, protections, complexity.
