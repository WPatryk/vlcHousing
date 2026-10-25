# Documentation impact — #41.4, 2026-10-25

Approval amendment: user explicitly allowed minimal persistence changes: one additive hotel-rate column with safe 100 EUR default; equipment stays on the trip-settings action, consumption/height stay on the profile action. No cargo fields or remote access. Existing action already persists schema-parsed settings, so no action edit was necessary.

- `ROADMAP.md` — **change requested**: coordinator-owned; replacement text below.
- `CONTEXT.md` — **change requested**: coordinator-owned; replacement text below.
- `AGENTS.md` — **change requested**: coordinator-owned; replacement text below.
- `README.md` — **change requested**: coordinator-owned; replacement text below.
- `QUICK_START.md` — **change requested**: coordinator-owned; replacement text below.
- `docs/agents/domain.md` — **no change needed**: points to coordinator-owned CONTEXT.md; no new term is introduced here.
- `docs/agents/issue-tracker.md` — **no change needed**: issue/PR workflow is unchanged.
- `docs/agents/triage-labels.md` — **no change needed**: triage labels are unchanged.
- `docs/architecture-review-ponytail.md` — **no change needed**: existing startup-migration supersession remains accurate.
- `docs/codebase-analysis-ux-dx-ax.md` — **no change needed**: historical general codebase review; no active route-budget contract to replace.
- `docs/deploy-ready-implementation-plan.md` — **no change needed**: existing additive-startup supersession remains accurate.
- `docs/deployment-runbook.md` — **changed**: document the approved additive hotel column and existing ownership of equipment/vehicle fields.
- `docs/research/pet-transit-compliance.md` — **no change needed**: household pet features and legal guidance are unchanged.
- `docs/research/route-alternatives-2026.md` — **changed**: describe incomplete totals and the expense-only French estimate without inventing route cost ordering.
- `docs/research/spanish-rental-regulations.md` — **no change needed**: housing rules are outside this ticket.
- `docs/research/warsaw-valencia-driving-route.md` — **no change needed**: already carries the 2026-10-25 superseded banner for route/distance/toll budgets; DGT stays unchanged.
- `docs/shared-access-and-deployment-architecture.md` — **no change needed**: authentication and hosting architecture are unchanged.
- `.scratch/roadmap-trip-planner/issues/41-4-route-costs-and-comparison-cards.md` — **changed**: record implemented scope, revised persistence approval and D3 moved checks.
- Module headers / JSDoc — **changed**: new pure cost/comparison modules explain incomplete quotes and selected pins; legacy shim is deprecated; expense variance describes the explicit budget. Existing startup migration JSDoc remains accurate.

## Exact requested root-document text

### ROADMAP.md

#41.4 implements route/plan costs, computed expense estimates and active-route km. Comparison cards and trip settings are implemented but remain unmounted until #41.6. Hotel default is saved in trip_plan (100 EUR); equipment uses trip settings and vehicle consumption/height use the profile.

### CONTEXT.md

Route Cost Estimate: per-segment fuel, country tolls, vignette and planned hotel nights. Unverified tolls prevent a full quote; known costs stay separate. Expense tracking uses the labelled legacy 92 EUR French subtotal estimate. The shared trip plan saves the default hotel night rate; locked stays override it. Cards and settings await #41.6 mounting.

### AGENTS.md

Replace transit_expense_log.ts bullet: Fuel/toll receipt variance takes an explicit computed active-route/plan budget; no fixed runway. Stint telemetry accepts active-route km. Add route_costs.ts / route_comparison.ts: pure costs and planning for the selected pins; NaN/unverified tolls remain incomplete, separate known subtotal; expense-only French estimate replaces the whole French subtotal with 92 EUR. Replace driving_transit_costs.ts bullet: deprecated calculateRouteACosts shim retained only for the legacy RoadTripWorkspace until #41.6; DGT logic unchanged. Add trip_plan hotel_night_rate_eur (100 EUR default), equipment saved through trip settings, consumption and measured height through profile. New comparison/settings components remain unmounted until #41.6.

### README.md

Trip costs and navigation distance follow the saved active route. Expense budgets are estimates while French tolls remain unverified. Route comparison and full trip settings await workspace integration in #41.6.

### QUICK_START.md

Trip expense tracking uses the saved route, loaded consumption and planned hotel nights; the displayed French toll estimate is 92 EUR. New route and trip settings controls will become available in #41.6.

## Research disagreement resolved

The original cost-ordering AC cannot establish R2 as cheapest: the authoritative README/report explicitly say it is not proven. Tests pin fuel/known costs and incomplete full totals; cheapest markers require complete quotes. Route-switch and seasonal E2E checks are moved to #41.6 by D3, with component coverage here.

## Master integration (2026-10-25)

- **Changed:** this evidence inventory, implementation history, real-run addendum and ticket validation counts for the merge of master `303a2aabe3f71768e99f07b907c0e4c59563f95c` into the reviewed #41.4 head `4f65152fb1ea962409d9036259583459877b9dd4`.
- **No further change needed:** every root document and every `docs/` file classified above. The automatic deployment-runbook merge retains both the hotel-rate migration and the check-in delivery section. Master updates to historical architecture reports and shared-access documentation are retained verbatim. No new deployment step or terminology was introduced by conflict resolution.
- **No change needed:** source module headers/JSDoc; no production function changed during integration. The only adapted test now uses the shared jsdom environment.
- Root-document replacement requests above remain coordinator-owned and should be combined with #41.5's requests; do not remove the new check-in documentation. #41.5's client-only delivery limitation remains documented and unchanged.
