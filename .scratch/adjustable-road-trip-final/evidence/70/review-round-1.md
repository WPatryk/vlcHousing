# #70 review round 1 — claudeAgent_claude_personal/claude-opus-5-5 medium (read-only)

Task: node:delegated-task:command%3Amcp%3A4dccce7e-c0ed-44fd-9ee7-c3aa0ff52a05%3Adelegate-task%3Avlc-final-70-review-r1-8716e111 (clientRequestId vlc-final-70-review-r1-8716e111).

VERDICT: NOT CLEAR 8716e111d089cd2fe37340b2788974d8c010640b

1. BLOCKING — non-plan household settings saves destroy the previous plan. `src/db/trip_version.ts:14-16` (`claimPlanVersion`
   always overwrites `previous_plan`) with `src/app/actions.ts:938-940` (`updateRelocationProfileAction` claims the
   version whenever `moveDate !== undefined`, even if unchanged) and `src/components/wizard/SettingsModal.tsx:107` (always
   sends the whole form; `moveDate` is required in `RelocationProfileData`). Scenario: Patryk saves a trip change (previous
   P0, current P1) → Marlena saves a pet/financial field in Settings with the arrival date unchanged → `previous_plan`
   becomes P1 (= current), P0 lost; "Preview previous plan" and ReplanBanner Undo become no-ops. HANDOFF decision 1 and
   the "profile edit without moveDate" note are misleading for this UI. No test. Fix: when `moveDate` equals the current
   arrival date, check without claiming/capturing (or an explicit capture flag on `claimPlanVersion`); failing-first
   action test that a same-`moveDate` profile save keeps the earlier `previousPlan`.
2. Non-blocking — dead `replanUndone` / `replanUndoFailed` keys (`translations.ts:411,413,1504,1506`) and stale "for apply
   and undo" comment at `replan_persistence.ts:10`.
3. Non-blocking — preview lists raw node ids and empty " · " separators (`PreviousPlanPanel.tsx:363`); resolve names via
   `route.nodes` and drop empty fields.
4. Non-blocking — Undo opens the panel above the banner without scrolling/focus (`RoadTripWorkspace.tsx:556`); at 390 px it
   can look like nothing happened. Scroll to or focus the panel heading.

Checked fine: pre-edit snapshot for every version-claiming writer, rollback, restore sets a sensible previous plan,
server-side restore recheck with serverNow + route check-ins + arrival acceptance, booked rows must match exactly, garage
height, day-rule gate via previewDepartureException, no stale #69 booking link revival, additive idempotent migration,
changed test files (fixtures only add previousPlan: null; ReplanBanner tests replaced with behavioural assertions).

Receipts: HEAD 8716e11 at start and end; status only coordinator LEDGER.md.
