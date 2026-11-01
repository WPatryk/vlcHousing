# Candidate files

Source, tests and guidance for ticket 82; verification receipts name the exact checks. Independent review and delivery are pending.

- `AGENTS.md`
- `CONTEXT.md`
- `docs/language-guide.md`
- `e2e/mobile_offline.spec.ts`
- `e2e/mutation_boundaries.spec.ts`
- `e2e/overview_language.spec.ts`
- `e2e/warsaw_handover.spec.ts`
- `src/components/mission/ReadinessLanguage.test.tsx`
- `src/components/mission/RelocationReadinessCard.tsx`
- `src/components/timeline/CalendarLanguage.test.tsx`
- `src/components/timeline/CalendarSubscriptionModal.tsx`
- `src/components/timeline/DocumentExpiryTracker.tsx`
- `src/components/timeline/MilestoneModals.tsx`
- `src/components/timeline/PriorityTasksTable.tsx`
- `src/components/timeline/TaskLanguage.test.tsx`
- `src/components/ui/ToastContainer.tsx`
- `src/components/workspaces/MissionControlWorkspace.tsx`
- `src/components/workspaces/TimelineWorkspace.tsx`
- `src/components/workspaces/WarsawHandoverWorkspace.tsx`
- `src/components/workspaces/handover/HandoverItemModal.tsx`
- `src/components/workspaces/handover/HandoverKeySection.tsx`
- `src/components/workspaces/handover/HandoverLanguage.test.tsx`
- `src/components/workspaces/handover/HandoverMeterSection.tsx`
- `src/components/workspaces/handover/HandoverProtocolModal.tsx`
- `src/components/workspaces/handover/HandoverRoomInventory.tsx`
- `src/components/workspaces/handover/HandoverSummaryHUD.tsx`
- `src/lib/calculators/readiness_index.ts`
- `src/lib/i18n/handover_labels.ts`
- `src/lib/i18n/translations.test.ts`
- `src/lib/i18n/translations.ts`
- `src/lib/ui/task_toast.ts`
- `src/lib/ui/toast_store.ts`

Final checks passed on exactly these 32 files. After the visible-fix pass the list is the same; hashes are in `source-manifest.json` (the earlier set is `source-manifest-before-visible-fixes.json`). Results: `VERIFICATION.md` "Visible-fix pass".

Excluded: coordinator CHECKLIST/LEDGER/RESUME; existing untracked PR-BODY; local bin; safety ZIP archives (not git-ignored, so leave them out explicitly); historical 66–81 artifacts (restored to incoming bytes). Current 82 evidence is separate. Also leave out the local edit/measure scripts in `evidence/82/`.
