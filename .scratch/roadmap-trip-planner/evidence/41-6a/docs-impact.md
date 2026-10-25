# 6a docs impact

Date: 2026-10-25. Only the pure engine and daylight warning contract ship here. Shared coordinator state files were not edited.

## Coordinator-owned documents

- ROADMAP.md — change requested: record 41.6a as the engine portion complete, leaving 41.6 workspace/vault/apply acceptance open. Exact addition: "#41.6a: pure ranked re-plan options (five behind-schedule kinds plus finish earlier/longer break), locked-stay and arrival confirmation flags, hotel cost deltas, daylight end-coordinate sampling and warning minutes. Workspace integration remains #41.6b; forbid rescheduling is a Tier 2 follow-up (D12)."
- CONTEXT.md — change requested. Exact addition: "Re-plan option: a pure proposal from the current route kilometre at an explicit now. It carries a candidate plan, proposed settings, suggested overnight constraints, hotel-only cost delta, movesPinnedArrival and requiresUnlock. Arrival moves require confirmation; requiresUnlock candidates cannot be applied. Suggested nights are not bookings."
- AGENTS.md — change requested. Exact replacement for daylight gap status: "#41.6a evaluates sunrise at block-start coordinates and sunset at block-end coordinates interpolated along catalog polylines, adding minutesBeforeSunrise/minutesAfterSunset to AFTER_DARK. Forbid rescheduling remains deferred to Tier 2 (D12). trip_replan.ts exposes suggestReplans with five behind-schedule kinds and two ahead variants, deterministic ranking, hotel-only deltas and explicit arrival/unlock flags; no UI is mounted by 6a."
- README.md — no change needed: mounted product features remain unchanged.
- QUICK_START.md — no change needed: setup and user commands remain unchanged.

## Every docs/ document

- docs/agents/domain.md — no change needed: domain-doc discovery remains valid.
- docs/agents/issue-tracker.md — no change needed: tracker workflow unchanged; no issue was edited.
- docs/agents/triage-labels.md — no change needed: labels unchanged.
- docs/architecture-review-ponytail.md — no change needed: historical review already labelled; its recommendations are unchanged.
- docs/codebase-analysis-ux-dx-ax.md — no change needed: explicit W1–W3 historical snapshot and still-unmounted UI remain accurate.
- docs/deploy-ready-implementation-plan.md — no change needed: this pure module adds no infrastructure or deployment step.
- docs/deployment-runbook.md — no change needed: no schema, migration, data rewrite or new mounted control.
- docs/research/daylight-model-2026.md — changed: replace stale engine-gap section with delivered endpoint sampling/warning fields and D12 deferral.
- docs/research/pet-transit-compliance.md — no change needed: household pets and pet features unchanged.
- docs/research/route-alternatives-2026.md — no change needed: geometry, prices and source confidence unchanged; unknown tolls remain NaN.
- docs/research/spanish-rental-regulations.md — no change needed: rental domain unaffected.
- docs/research/warsaw-valencia-driving-route.md — no change needed: historical route research is already superseded by current catalog research.
- docs/shared-access-and-deployment-architecture.md — no change needed: ownership, outbox and still-unmounted check-in card unaffected.

## Ticket and code comments

- .scratch/roadmap-trip-planner/issues/41-6-replan-options-and-overnight-locking.md — changed: tick only the whole pure-unit-test AC and record the 6a boundary. Other W4 acceptance remains open.
- trip_replan.ts module header / suggestReplans JSDoc — changed: purity, explicit now, proposed-only settings, suggested constraints, arrival confirmation and unlock rules.
- trip_planner.ts pointAt JSDoc — changed: road-km interpolation along polyline with node fallback.
- trip_planner_types.ts PlanWarning field JSDoc — changed: positive whole event offsets, additive optional fields.
- trip_planner_warnings.ts darknessWarnings JSDoc — changed: sunrise/start and sunset/end coordinates, invalid-provider rejection.

## Integration reference for 6b

Export: `suggestReplans(input: SuggestReplansInput): ReplanOption[]`.
Input fields: `route: RouteDefinition`, `settings: TripSettings`, `position: TripPosition`, `now: string` (ISO offset), `lockedStays: LockedStay[]`, `daylight?: DaylightProvider`.
Exports: `SuggestReplansInput`, `ReplanOption`, `ReplanKind`.
Kinds: `extend_today`, `start_earlier_tomorrow`, `add_night`, `shift_arrival`, `change_unlocked_stay`, `finish_earlier`, `longer_break`.

Each option carries `id`, `kind`, `plan`, `summary` (whole-trip days, actual scheduled arrival, slack and warnings), `settings` (proposed target/settings), `suggestedStays` (planning constraints, not bookings), `costDeltaEur`, `movesPinnedArrival`, `requiresUnlock`.
`settings.arrivalAt` is the proposed target; `summary.arrivalAt` is the actual scheduled endpoint. Do not replace one with the other silently. The full candidate `plan` accounts for the supplied position and now. Saving settings alone does not preserve a forced suggested overnight; 6b must retain/replay suggested constraints rather than turn them into locked bookings. This module intentionally performs no persistence or application.

Ranking: hard-limit violations last, then warning count, absolute target-arrival change, hotel-only cost difference, stable ID. A late or otherwise infeasible proposal remains advisory and carries its warnings. Even a non-arrival-moving option must pass the consumer's feasibility gate; `requiresUnlock` is an unconditional application veto.

The engine estimates already-driven wheel minutes from the original plan day's starting km to the supplied position at configured segment speeds. It has no real driving-history input; it is a planning estimate, not a certification of actual driver hours. It holds the last known km until `now`. Earlier-start proposals change the saved earliest start for remaining days (the current position time stays fixed), with a 05:30 floor. Extended-today proposals constrain a farther suggested overnight without raising any hard driving limits.

Hotel deltas reuse calculateRouteCosts.hotels; route fuel/tolls cancel. The interface supplies no booked-night prices, so same-night booking prices are not guessed; an extra unlocked night uses the configured default rate. No false complete French quote is produced.

Existing UI observation for the coordinator/6b: MobileNav drawer width is 43.453125 px at 390 px viewport (height 55 px), unchanged from cdb65fe. No 6a UI edit was made; final smoke used the 44 px workspace tabs. Full counts: 1,025 unit tests / 75 files; 52 E2E; tsc and verify exit 0.
