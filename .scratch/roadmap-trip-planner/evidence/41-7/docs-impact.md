# #41.7 documentation impact

Only this branch's calculator, tests, owned research, ticket and evidence were edited. No historical document was superseded by a pure-provider delivery; no unrelated banners were added.

## Coordinator-owned root documents

- `ROADMAP.md` — **change requested**. Replace its exact #41.7 row with:

  `| **#41.7** | **Daylight Model** | • Offline NOAA sunrise/sunset/civil dusk provider and published-time tests; planner start-coordinate and forbid rescheduling gaps remain; UI wiring belongs to #41.6. | **Tier 2** | **IMPLEMENTED — ENGINE GAPS OPEN** | [Issue #41.7](.scratch/roadmap-trip-planner/issues/41-7-daylight-model.md) |`

- `CONTEXT.md` — **change requested**. Append this exact paragraph to the adaptive trip planner terminology:

  `**Offline Daylight Provider**: Pure NOAA/Meeus calculation for a calendar date and decimal latitude/longitude, returning UTC sunrise, sunset and civil dusk. Invalid inputs or absent polar events throw RangeError. Directly compatible with DaylightProvider; no default UI wiring yet. The current planner samples block-start coordinates and may return an infeasible unchanged schedule in forbid mode. See docs/research/daylight-model-2026.md.`

- `AGENTS.md` — **change requested**. Insert immediately after the `calculators/trip_planner.ts` inventory entry:

  `  - calculators/daylight.ts: Pure offline NOAA/Meeus sunrise, sunset and civil dusk in UTC ISO; real calendar date plus decimal degrees, north/east positive. Rejects invalid inputs and absent polar events. Direct DaylightProvider compatibility; no UI/default-provider wiring (#41.6). Current engine still evaluates block-start coordinates and does not postpone daily starts until sunrise. See docs/research/daylight-model-2026.md.`

- `README.md` — **no change needed**: no mounted feature, setup, dependency, or command changed; do not advertise a user-facing daylight feature yet.
- `QUICK_START.md` — **no change needed**: startup and user workflows are unchanged.

## Owned documents and code documentation

- `.scratch/roadmap-trip-planner/issues/41-7-daylight-model.md` — **changed**: approved scope, sourced sunset correction, checked only delivered acceptance criteria, explicit engine gaps.
- `docs/research/daylight-model-2026.md` — **changed (new)**: primary algorithm sources, publisher fixtures, units, validation, polar/date-line behavior and planner limitations.
- `src/lib/calculators/daylight.ts` module header and `getDaylight` JSDoc — **changed (new)**: formula provenance, UTC/calendar/coordinate contract and failure behavior. Existing planner JSDoc is untouched because engine behavior is unchanged.
- `.scratch/roadmap-trip-planner/README.md`, `LEDGER.md`, `RESUME.md`, group checklist — **no change needed by worker**: coordinator owns wave progress; report branch/SHA/gaps for its updates.

## Every existing file under docs/

- `docs/agents/domain.md` — **no change needed**: glossary location and naming guidance are unchanged.
- `docs/agents/issue-tracker.md` — **no change needed**: tracker conventions are unchanged.
- `docs/agents/triage-labels.md` — **no change needed**: no label or issue changes.
- `docs/architecture-review-ponytail.md` — **no change needed**: historical architecture review is not superseded by this isolated provider.
- `docs/codebase-analysis-ux-dx-ax.md` — **no change needed**: historical analysis, no mounted UI change.
- `docs/deploy-ready-implementation-plan.md` — **no change needed**: no deployment or infrastructure changes.
- `docs/deployment-runbook.md` — **no change needed**: no database migration, deployment step, secret or remote access change.
- `docs/shared-access-and-deployment-architecture.md` — **no change needed**: authentication and hosting architecture unchanged.
- `docs/research/pet-transit-compliance.md` — **no change needed**: household/pet features unchanged.
- `docs/research/route-alternatives-2026.md` — **no change needed**: catalog geometry, distances, money and seasonal facts unchanged; daylight has its own sourced report.
- `docs/research/spanish-rental-regulations.md` — **no change needed**: unrelated legal research.
- `docs/research/warsaw-valencia-driving-route.md` — **no change needed**: historical route report already distinguished from the current catalog; new provider does not supersede it.

## Evidence

Fresh gates and live proof: `verify.txt` (972 tests, 71 files; `tsc-noEmit.txt` exit 0), `e2e.txt` (50 passed), `real-run.md`, `complexity.txt` (max cyclomatic complexity 8, `getDaylight`).
