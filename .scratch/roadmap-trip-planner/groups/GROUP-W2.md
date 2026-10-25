# W2 Gate 1 — planner engine and persistence

Status: **Gate 1 approved to start, 2026-10-25**. W1 docs PR #39 merged at `da5a0441df741ec8be2f642a084c713c246f7c8e`; local master equals origin/master. Shared types PR #40 merged at b02ab0c; #41.2 engine merged at 4f9f626; #41.3 persistence merged at 90318e5; W2 docs sync is next.

## Conflict scout (2026-10-25)

- Shared prerequisite: `src/lib/calculators/trip_planner_types.ts`, derived from #41.2. Coordinator owns a tiny reviewed/CI-passed PR before either ticket starts; workers then treat the contract as read-only.
- #41.2 expected writes: `trip_planner.ts`, `trip_planner.test.ts`, narrowly scoped pure scheduler helpers/tests if needed, its own ticket/evidence. Reads catalog, geometry and the shared types. No schema, server actions, UI, translation or E2E harness edits.
- #41.3 expected writes: `src/db/{schema,index,seed}.ts`, `src/app/actions.ts` and required page data wiring, `relocation_profile.ts`, trip date/validation/persistence helpers/tests, `HeaderHUD.tsx`, date-consumer components/exports, `dossier_deadlines.ts`, `transit_execution.ts`, `transit_hotels.ts`, `transit_expense_log.ts` and fallback consumers for fake-data removal, PL/EN translations, E2E bootstrap/specs, deployment runbook and its own ticket/evidence. Shared root-doc requests go to docs-impact.
- No intended write overlap once the shared types land. However, #41.3 must generate seed milestones from the real scheduler in #41.2. Types alone do not satisfy that runtime dependency. **Approved adjustment: sequence the two tickets within W2: types PR → #41.2 reviewed/merged → #41.3 reviewed/merged.** Avoid a duplicate or mock scheduler in persistence. One combined Gate 1 approval covers this sequence, followed by the W2 docs sync.
- #41.9 remains deferred; it overlaps persistence/profile/navigation and its revised Gate 1 is not included in W2 approval.

## Approved contract clarifications

Decision 2 (exactly two pinned anchors) overrides #41.2's one-anchor golden wording and #41.3's one-anchor seed wording. Seed arrival `2026-11-06T15:00:00+01:00` plus **four days**, deriving departure. Test the days-unset scenario with explicit departure `2026-11-03T07:00:00+01:00` plus arrival. The three/two-day scenarios pin arrival+days instead; they do not retain a contradictory departure pin. Reject fewer than two pins and inconsistent extra supplied values. No single-pin hidden defaulting inside the pure engine.

The reviewed catalog contains unverified prices and seasonal applicability. W2 does not invent missing facts or certify compliance for an unverified zone. Money remains out of #41.2; later #41.4 must show incomplete estimates for non-finite tolls.

## #41.2 plan — pure planner

1. Write failure-first tests for anchor combinations, preferred and maximum driving blocks, breaks, daily hard cap, overnight town snapping/ties, fixed stays, supplied current position, already-arrived and invalid-input cases.
2. Implement a deterministic planner using route road kilometres and moving-time limits, with time passed in through anchors/position. No clock reads, network, storage or UI. Typed warnings explain stretching, late arrival, daylight/provider restrictions, height and seasonal uncertainty. Keep functions at complexity ≤10 and avoid inventing garage clearance.
3. Cover the ticket's six intended scenarios with explicit valid pins. Capture actual outputs before pinning additional expected values; no tests assert a result derived from the implementation as its own expectation.
4. Verify on actual catalog routes with success/rejection probes and the required live-app smoke at both sizes, full verify, docs-impact, independent review, exact-head CI and merge. No route picker or workspace rewire in this ticket.

## #41.3 plan — saved trip and date anchors

1. Add explicit-column trip plan, overnight stay and check-in tables plus vehicle/roof-box fields. Add local migration/bootstrap compatibility and session-stamped, validated server actions using the merged Zod 4 safe-action wrapper.
2. Persist the approved default anchors/limits and generate milestones with the merged planner. Keep moveDate only as an arrival-date compatibility mirror. Use departure for Warsaw/travel deadlines, arrival for Spanish deadlines, and the next upcoming anchor for the header. Show both anchors in the specified exports.
3. Remove only named fake transit receipts, stints, checked-in samples and booking references, including UI fallbacks that would resurrect them. Preserve real household finances, identities, PINs and pet data. Retain other services and unrelated transit-log structures.
4. Test against real isolated SQLite: repeatable seeding, migration/data preservation, reload and partner-session persistence, server rejection, countdown boundaries and fake-data absence. Audit date consumers and date-literal tests. PL/EN parity, required desktop/mobile browser proof, verify and full E2E; independent review and exact-head CI before merge.
5. Document the eventual Turso migration in the runbook; execute it only after the later Tier 1 user approval. W2 uses local databases only. No GPS, comparison UI or hotel/replan workspace integration from later tickets.

## Checklist

- [x] Combined Gate 1 approved, including sequencing and anchor clarification.
- [x] Shared types prerequisite reviewed, CI passed, merged and pulled.
- [x] #41.2 implemented, tested, independently clear, CI passed, merged and pulled.
- [x] #41.3 implemented, tested, independently clear, CI passed, merged and pulled (PR #42, `90318e5`).
- [x] W2 docs sync and summary reviewed, CI passed, merged and pulled (PR #43, `e8ae6d9`).
- [x] Updated-master tests/build (903 unit / 66 files, build green; evidence/W2) and wave report; W3 Gate 1 presented.

All batch guards remain: one active worker per owned checkout, stripped local environment, no production database, no force push/direct master push, exact reviewed-head merge gate, fresh independent review after any change. Recheck model capabilities and quota/provider availability before dispatch.
