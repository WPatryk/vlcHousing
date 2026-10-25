# W1 documentation sync — 2026-10-25

Delivered code: [PR #38](https://github.com/WPatryk/vlcHousing/pull/38), merge `f3025a842ff85fb3ce8433638b2a7a2bf0717f96`; reviewed head `e20f90adda377c008f2d67b48c479a3b60cd379d`. Prerequisites: planning PR #36 (`49c469e`) and dependency PR #37 (`1ab56ac`). All three exact-head PR check sets passed. Final catalog review: Google Gemini CLEAR after three rounds; implementation families Anthropic and OpenAI.

This sync applies the shared-document requests in `../41-1/docs-impact.md` against merged code. Historical blocker wording in that evidence remains a record of the earlier handoff; `../41-1/integration.md` contains the final resolved toast fix and browser results. This PR changes documentation and delivery evidence only.

## Sweep inventory

| File | Result | Reason / change |
| --- | --- | --- |
| `ROADMAP.md` | changed | #41.1 merged status, 696/49 verification, corrected target timeline, uncertainty limits, mobile test coverage and deferred pet scope. Completed historical rows are explicitly historical. |
| `CONTEXT.md` | changed | Five catalog terms; catalog distance and legacy-budget boundaries; existing hotel fixtures are not mandatory bookings. Household pets remain. |
| `AGENTS.md` | changed | Route inventory, derived-distance calculators, deferred itinerary/cost integration, target/default distinction and money-consumer contract. |
| `README.md` | changed | Current catalog feature, 2,767 km default, research limits, pet/travel distinction, calculator inventory and dated verification counts. |
| `QUICK_START.md` | changed | Road Trip description, actual versus planned dates, household pets, research link and verification snapshot. pnpm 9.15.5 guidance from PR #37 is preserved. |
| `docs/agents/domain.md` | no change | CONTEXT discovery and glossary conventions remain correct. |
| `docs/agents/issue-tracker.md` | no change | Tracker configuration is unaffected; no GitHub issue mutation. |
| `docs/agents/triage-labels.md` | no change | Label conventions are unaffected. |
| `docs/architecture-review-ponytail.md` | no change | Historical deployment/shared-access review; no changed catalog interface claims. |
| `docs/codebase-analysis-ux-dx-ax.md` | changed | Explicit historical-snapshot banner points to current counts and research; retains the old analysis rather than pretending to rerun it. |
| `docs/deploy-ready-implementation-plan.md` | no change | No deployment design or access-control change in W1. |
| `docs/deployment-runbook.md` | no change | No schema/production migration in W1. W2 #41.3 must document its future migration, which remains unexecuted pending user approval after Tier 1. |
| `docs/shared-access-and-deployment-architecture.md` | no change | No deployment or shared-access architecture change. |
| `docs/research/pet-transit-compliance.md` | no change | Pets remain in household; this wave changes no pet laws or services. |
| `docs/research/spanish-rental-regulations.md` | no change | Rental rules are unaffected. |
| `docs/research/warsaw-valencia-driving-route.md` | no additional change | #41.1 already added a dated supersession banner for route/distance/budget advice; DGT sections remain available. Old route numbers are retained only under that banner. |
| `docs/research/route-alternatives-2026.md` | changed | Clarifies no animals in the car rather than no household animals. Sourced facts/unknowns from reviewed #41.1 remain intact. |
| `.scratch/roadmap-trip-planner/README.md` | changed | Settled user pet scope, approved W1 split, researched A2 price, unverified French totals, winter-equipment distinction and target-versus-delivered status. |
| `.scratch/roadmap-trip-planner/IMPLEMENTATION_PROMPT.md` | changed | Future bootstraps explicitly strip remote DB/OIDC keys; W1 excludes deferred #41.9. Other authorization and review gates remain intact. |
| `.scratch/roadmap-trip-planner/issues/41-1-route-catalog-research-and-dataset.md` | no additional change | Delivered acceptance checks and earlier gate history are in the merged ticket; final resolved evidence is linked in the integration log. |
| `.scratch/roadmap-trip-planner/issues/41-9-profile-driven-pet-features.md` | changed | Dated superseded-scope banner withdraws zero-pet reset authority and requires revised Gate 1; keeps original proposal as history. |
| Other ticket specifications | no change | Future requirements remain pending Gate 1; no unapproved implementation scope added. W2 planning must resolve the single-anchor seed/golden-scenario wording against decision 2's exactly-two-pins rule. |
| `LEDGER.md`, `groups/GROUP-W1.md` | changed | Durable current status, task/review IDs, approvals, PR merges and next action. Transition log remains append-only. |
| `evidence/W1/summary.html` | new | Filled repository summary template: user story, before/after, three steps, proof, limits and PR/commit appendix. |
| In-code documentation | no additional change | Merged #41.1 already updates route-module and affected calculator documentation. This docs sync changes no source behavior. |

## Verification and limits

- Updated master `f3025a8`: frozen install, **696 unit tests / 60 files**, and production build passed. Logs: `master-install.txt`, `master-test.txt`, `master-build.txt`. Build was forced to the local `.e2e/properties.db` through `E2E_DATABASE_PATH`; remote DB/auth/OIDC environment overrides were empty. No production environment file was read and no remote database operation was performed.
- PR #38 final evidence and exact-head CI: **49 E2E tests**, desktop/mobile EN/PL browser matrix with **zero console errors, page errors or warnings**, typecheck and complexity checks passed. E2E was not needlessly repeated for these documentation-only changes. Two existing unrelated lint warnings remain.
- Summary checked with T3 `html_preview` at 728px/light and 390px/dark. No console errors. Theme toggle, expanded appendix and horizontal-overflow checks passed at 390px. Template styling was adapted for the inline frame and readable narrow-screen layout.
- Current versus planned state is explicit: route data and distance displays are shipped; arrival/departure persistence, route-aware money, check-ins, configurable hotel stays and route picker come in later tickets. Existing checkpoint fixtures can still disagree with the new total until their scheduled integration.
- Unknown complete French toll totals, June ASF revision, A79/A71 charges and some seasonal boundaries remain unverified. No cheapest-route or whole-route winter-zone exemption claim is made. Non-finite catalog tolls must produce an incomplete estimate in #41.4, never zero.
- Shared join-node interpretation was resolved at Hermsdorfer Kreuz; no deprecated distance shims remain. Scope deviations: dependency prerequisite, approved toast fix, and test-factory repairs. Household pet data was preserved. #41.9 remains deferred.
- W1 docs independent review and exact-head CI must pass before this PR merges. W2 starts only after that merge and the user's combined Gate 1 approval.
