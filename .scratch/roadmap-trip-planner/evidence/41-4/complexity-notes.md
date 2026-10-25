# Complexity verification

Measured with the repository ESLint parser and the `complexity` rule; reproduction: `node .scratch/roadmap-trip-planner/evidence/41-4/measure-complexity.mjs`. Both baseline `e8ae6d9` and final files are measured. Evidence scripts use the same parser through a virtual source filename because ESLint ignores dot directories by default.

- New functions: maximum 9; every new function is ≤10.
- `calculateRouteCosts`: 9; `estimateRouteBudget`: 2; `compareRoute`: 1; settings submit: 8.
- Existing `CommandCenterApp`: 23 → 23; its keyboard callback: 21 → 21.
- Existing `HeaderHUD`: 26 → 26.
- Existing `TransitExpenseLogCard`: 20 → 18 (removed redundant empty-array mapping branches).
- Existing `calculateStintTelemetry`: 12 → 12 (unchanged body; explicit active-route km supplied at its mounted caller).
- `initializeDatabase` and `createAllTables` retain existing complexity; schema migration is purely additive.

Full per-function observations: `complexity.json`; above-limit baseline comparison: `complexity-summary.txt`. No existing function over 10 grew.
