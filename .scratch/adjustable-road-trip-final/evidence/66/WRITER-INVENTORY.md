# Writer inventory and final coverage

Baseline inventory was recorded before production changes: all insert/update/delete calls for tripPlan/tripOvernightStays and SQL table names under src. The final table also includes the two new action paths.

| Writer | Existing writes | Required protection |
| --- | --- | --- |
| saveCompleteTripAction (new shared path) | settings, held-stop changes and arrival mirror | required expectedPlanVersion, one transaction |
| saveOvernightBookingAction (new) | hotel details, booking lock and recomputed plan | required expectedPlanVersion, one transaction |
| saveTripSettingsAction | plan and arrival mirror | required expectedPlanVersion, transaction check/bump |
| upsertOvernightStayAction | suggested stay | required expectedPlanVersion, transaction check/bump |
| lockOvernightStayAction | stay and recomputed plan | required expectedPlanVersion, transaction check/bump |
| cancelOvernightStayAction | stay and recomputed plan | required expectedPlanVersion, transaction check/bump |
| upgradeTripConnectionAction (#64) | plan and mirror for empty unreviewed trip | required expectedPlanVersion, transaction check/bump |
| updateRelocationProfileAction | arrival-date change can recompute plan; mirror always follows plan | required expectedPlanVersion whenever moveDate is supplied; strip token before profile write |
| saveRelocationProfileAction / completeOnboardingAction / saveSetupCoreAction | delegate to profile writer | same precondition when supplying moveDate |
| bootstrapTripPersistence | insert singleton only if absent; initial local mirror | initialization, version zero, never overwrites existing plan |
| startup additive migrations | create tables, add columns | version column default zero, no data rewrite |

No other production plan/stay writers found. Seed calls bootstrap; migration and seed do not edit an existing plan/stay. getRelocationProfileAction creates a missing profile mirror from saved arrival, without changing the plan. Tests/E2E setup write only isolated fixtures.

Check-ins (record/undo and offline outbox) are progress, not plan edits. They neither require nor bump the plan version: queued progress must survive unrelated schedule changes. Existing route/connection checks remain. No queue changes.

The complete-save action combines settings and held-stop changes in one transaction and uses the same required version. Server-side route/entry/connection guards and locked-booking checks stay in force.
