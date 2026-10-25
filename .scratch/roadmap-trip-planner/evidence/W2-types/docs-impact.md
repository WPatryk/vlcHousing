# W2 shared types — documentation impact

Coordinator owns shared documents. This change adds only `src/lib/calculators/trip_planner_types.ts` (erased types, no command, setup key, dependency, schema or workflow) and this evidence. No document was edited. #41.2 is not delivered, so nothing is documented as delivered; the AGENTS module inventory and glossary terms belong to #41.2 / the W2 docs sync.

| Document | Status | Reason |
| --- | --- | --- |
| `AGENTS.md` | no change needed | Module inventory entry for the planner should arrive with the engine, not with a types file. |
| `CONTEXT.md` | no change needed | Glossary terms (Driving Block, Pinned Anchor, Slack, Locked Stay, Re-plan) are #41.2 deliverables. |
| `README.md` | no change needed | No user-visible feature. |
| `ROADMAP.md` | no change needed | Coordinator ledger; #41.2 still pending. |
| `QUICK_START.md` | no change needed | No setup or command change. |
| `.scratch/roadmap-trip-planner/README.md` | no change needed | Decision log unaffected; anchor clarification already in GROUP-W2. |
| `.scratch/roadmap-trip-planner/groups/GROUP-W2.md`, `LEDGER.md`, `IMPLEMENTATION_PROMPT.md` | no change needed | Coordinator-owned checklist/ledger. |
| `.scratch/roadmap-trip-planner/issues/41-1` … `41-10` | no change needed | Acceptance boxes stay with their implementing tickets; #41.2 and #41.3 consume the types unchanged. |
| `docs/agents/domain.md`, `issue-tracker.md`, `triage-labels.md` | no change needed | Workflow conventions unchanged. |
| `docs/architecture-review-ponytail.md`, `docs/deploy-ready-implementation-plan.md`, `docs/deployment-runbook.md`, `docs/shared-access-and-deployment-architecture.md` | no change needed | No deployment, persistence or access change. |
| `docs/codebase-analysis-ux-dx-ax.md` | no change needed | Historical analysis. |
| `docs/research/route-alternatives-2026.md`, `warsaw-valencia-driving-route.md` | no change needed | No route facts changed; the types reuse `RouteDefinition`. |
| `docs/research/pet-transit-compliance.md`, `spanish-rental-regulations.md` | no change needed | Out of scope; no pet or household data touched. |
| `.agents/skills/domain-modeling/CONTEXT-FORMAT.md` | no change needed | Tooling guidance. |
| In-code docs | included | File header and per-field comments state units, ISO-with-offset timestamps, and warning-code meanings. |
