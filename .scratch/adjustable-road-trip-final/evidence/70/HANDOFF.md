# #70 builder handoff

## Current state

Both partners can preview and restore the single previous plan after reopening. The previous plan includes both dated rule lists and complete hotel rows. Restore never writes progress. It refuses an infeasible plan or a change to an existing booked hotel, and requires acceptance before changing the target arrival. The app explains in English and Polish that restoring its hotel state does not make, restore or cancel a real reservation.

## Technical reference and contracts

- `src/db/schema.ts`: nullable JSON `trip_plan.previous_plan`, typed as `PreviousPlan`. `src/db/index.ts` adds it idempotently. Fresh SQLite and existing-file/repeated startup are covered by the action tests.
- `src/db/trip_version.ts#claimPlanVersion`: after the conditional version increment and before the caller's mutations, reads all overnight rows and stores `{ settings: readTripSettings(plan), stays }`. The snapshot has no nested previous plan. A transaction failure rolls back the snapshot, increment and all changes together.
- Capture covers every actual version-claiming edit in the #66 inventory: complete/settings saves, tentative hotel upsert, atomic booking save, lock, release, actual A72 adoption, and profile arrival writers plus their setup/onboarding wrappers. A profile edit without `moveDate`, a no-op automatic adoption, bootstrap/migration and check-in writes do not claim a version and do not replace the previous plan.
- `src/lib/calculators/previous_plan.ts#previewPreviousPlan`: pure preview, using the existing #67/#68 `previewDepartureException` gate. It retains both saved rule lists, checks whole-trip and remaining projections with daylight, refuses dropped held stops and protects every current locked row including hotel fields. It conservatively refuses a different route/entry/connection. Once departure passes without check-ins, it previews from km zero at current time rather than replaying the old departure. A recorded position is passed unchanged into the existing current-time planner.
- `src/app/actions.ts#saveCompleteTripAction`: `shouldRestorePrevious: true` selects the server-stored snapshot, never a client-supplied historical hotel row. Required version/route/entry/connection guards stay in force. In the same transaction, `restorePreviousTrip` loads current stored route check-ins, measured height and `serverNow()`, repeats the preview, checks `isArrivalConfirmed`, restores all overnight fields/status, recomputes the saved daylight-free plan and arrival mirror. The just-replaced current plan becomes the single previous plan. No check-in is changed/deleted.
- `src/components/transit/PreviousPlanPanel.tsx`: mounted after Tonight's Stop. It loads the authenticated consistent state, accepts a snapshot only when its loaded version matches `TripVersionContext`, and remounts the draft for every new version. Preview hotel rows are read-only. Known offline saves stop through `assertTripOnline`; stale/offline explanations use `TripWriteFeedback`. Other save failures explain that the latest trip needs reviewing, without claiming a lost response proves no write occurred.
- `ReplanBanner` Undo now opens this same preview. The old in-memory reversal no longer saves; arrival confirmation and current-progress checks apply to Undo too. The existing apply transition remains unchanged. Unit and browser checks cover this replacement.
- `AGENTS.md` and `CONTEXT.md` describe current persistence, the mounted surface and the previous-plan/restore terms. Historical #66–#69 handoffs remain unchanged.

## Decisions for Patryk to review

1. One nullable JSON column, captured at the existing shared version claim, covers all writers without another table, save path or version mechanism. Successful edits that submit an unchanged arrival still replace the snapshot because they already advance the version; profile-only edits do not.
2. Capture all overnight rows, including cancelled ones, rather than infer which fields were affected. This preserves every saved hotel field, booking URL and status exactly and avoids reviving partial old details through generic upserts.
3. Restore remains inside the selected route/entry/connection. A historical route change is refused even without progress. This is the conservative scope for an adjustment feature; normal route selection stays in the existing controls.
4. A current locked row must match the prior row's full hotel details and status. Restore cannot silently release, replace or edit it. A previously booked row can be restored after an explicit release; copy says this changes app records only and cannot recreate an outside reservation.
5. Preserve #68's past/today departure-time refusal, #67's already-driven basis and both whole/live feasibility checks. A previous plan may therefore become unavailable to restore as dates/progress change. It remains inspectable with an explanation.
6. Replace the in-session Undo write with the shared persisted review. Undo now means preview then restore, rather than a silent reversal that loses hotel details or skips a moved-arrival confirmation. There is still only one previous plan, so another successful edit replaces what Undo can offer.
7. Keep preview separate from the live editable day cards. It has no release buttons or hotel editors. Small view functions and two transaction helpers separate responsibilities to meet complexity <= 10; this is the required complexity constraint taking precedence over the usual rule-of-three extraction preference.
8. Test boundaries were chosen from the explicit unattended brief: pure preview, public actions with real temporary SQLite, and mounted partner journeys. No question was asked. No package was added. Source changes were explicitly authorized by the builder brief despite the standing test-only default.
9. The coordinator's pre-existing LEDGER.md change is left alone. No main/other checkout, shared stash, `.env.prod`, household data or remote database is used. No commit, push, merge or PR/issue write is performed.

## Protecting tests

- `src/db/complete_trip_save.test.ts`: persistent partner readback, full hotel/rule restore, stale restore, normal-save and restore failure rollback preserving both plans, current booking protection, previous booked state after explicit release, arrival acceptance, newer progress/infeasible server rejection, existing-file migration and repeated startup. The existing stale writer inventory and rollback tests also now include previous-plan state in their complete readback comparison.
- `src/lib/calculators/previous_plan.test.ts`: newer position/time, no old-departure replay without progress, expired trip refusal.
- `src/components/transit/ReplanBanner.test.tsx`: Undo opens the shared review without another save; apply confirmation, offline and stale behavior remain.
- `e2e/previous_plan.spec.ts`: EN/PL at 1440x900 and 390x844; actual successful edit creates the previous plan, reload and other-partner visibility, newer check-in preview, acceptance, offline refusal, restore, preserved progress, stale partner rejection and infeasible preview. Captures use only evidence/70/browser.
- `e2e/complete_trip_save.spec.ts`: the existing apply/Undo journey now explicitly saves the shared preview. Its earlier screenshots are restored after the full run as instructed.

## Limits and delivery

The feature uses recorded progress, not live GPS tracking or a complete driving-time log. Local queued check-ins can make a client preview differ from the server; the server recheck remains the final gate. General profile changes without an arrival date do not capture a plan. There is no history/timeline, new package, hotel API, arbitrary-town routing or outside booking operation. Exported PDFs remain snapshots and must be regenerated. Browser proof is Playwright Chromium only; no phone/Safari/Firefox or production claim is made.

Final gate receipts and any unmet acceptance item are recorded in `VERIFICATION.md`. All implementation remains uncommitted for coordinator review and delivery.
