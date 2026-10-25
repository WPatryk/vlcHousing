# Documentation impact — #41.6c

| Document | Status | Reason |
| --- | --- | --- |
| `ROADMAP.md` | change requested | Coordinator owns root docs; add the delivered sub-ticket without marking the parent complete. |
| `CONTEXT.md` | no change needed | Existing roof-box/profile/trunk domain terms and APIs are unchanged. |
| `AGENTS.md` | change requested | Remove the three completed cargo follow-ups and record bundled fonts. |
| `README.md` | change requested | Record the fitted switch and bundled font assets. |
| `QUICK_START.md` | no change needed | Default commands, required env keys and application ports remain unchanged. |
| `docs/agents/domain.md` | no change needed | Issue-tracker, triage and domain conventions are unchanged. |
| `docs/agents/issue-tracker.md` | no change needed | Issue-tracker, triage and domain conventions are unchanged. |
| `docs/agents/triage-labels.md` | no change needed | Issue-tracker, triage and domain conventions are unchanged. |
| `docs/architecture-review-ponytail.md` | no change needed | Existing architecture/history remains accurate; no new database or deployment service is introduced. |
| `docs/codebase-analysis-ux-dx-ax.md` | no change needed | Existing architecture/history remains accurate; no new database or deployment service is introduced. |
| `docs/deploy-ready-implementation-plan.md` | no change needed | Existing architecture/history remains accurate; no new database or deployment service is introduced. |
| `docs/deployment-runbook.md` | changed | Documents local fonts, existing roof flag persistence, corrected gauges and optional isolated E2E port. |
| `docs/research/daylight-model-2026.md` | no change needed | Research facts and legal/travel sources are unchanged by cargo controls and font packaging. |
| `docs/research/pet-transit-compliance.md` | no change needed | Research facts and legal/travel sources are unchanged by cargo controls and font packaging. |
| `docs/research/route-alternatives-2026.md` | no change needed | Research facts and legal/travel sources are unchanged by cargo controls and font packaging. |
| `docs/research/spanish-rental-regulations.md` | no change needed | Research facts and legal/travel sources are unchanged by cargo controls and font packaging. |
| `docs/research/warsaw-valencia-driving-route.md` | no change needed | Research facts and legal/travel sources are unchanged by cargo controls and font packaging. |
| `docs/shared-access-and-deployment-architecture.md` | no change needed | Existing architecture/history remains accurate; no new database or deployment service is introduced. |
| `.scratch/roadmap-trip-planner/issues/41-6-replan-options-and-overnight-locking.md` | changed | Add a scoped 6c checklist; only mark the shared verification AC when both gates pass. |
| `cargo_budget.ts` module header and `calculateTrunkPayload` JSDoc | changed | Document zero-capacity roof utilization. |
| `summarizeRoofBox`, `CargoWorkspace`, `SettingsModal`, `RootLayout` | no change needed | No existing function JSDoc becomes stale; signatures remain unchanged. |

## Exact coordinator-owned replacement text

In the AGENTS cargo calculator entry replace the sentence beginning “Open #41.6 follow-ups” with:

> #41.6c adds the roofBoxFitted switch in Settings → vehicle, initializes trunk capacity from trunkCapacityKg (180 kg by default), and shows a full red roof bar when capacity is zero and contents exist.

In the adaptive-planning deferred paragraph remove only “the roofBoxFitted toggle, the roof gauge at zero capacity and the trunk-gauge initialisation bug” and add:

> #41.6c delivered the cargo follow-ups and bundled Plus Jakarta Sans, Newsreader and JetBrains Mono with next/font/local; font builds need no Google Fonts access.

Add this ROADMAP deliverable, without completing #41.6 as a whole:

> #41.6c — Cargo follow-ups and self-hosted fonts: saved roof-box fitted switch, correct trunk capacity, full red zero-capacity roof warning, removal of the unused €662.33 subtitle, and bundled Latin/Latin Extended OFL fonts. Verification: 1,010 unit tests in 74 files; typecheck and build pass. Browser evidence is under evidence/41-6c.

Add this README feature sentence:

> Settings → vehicle can turn the roof box on or off while retaining existing cargo; the app bundles its three fonts for builds without Google Fonts access.

The shared root docs, group files, README decision log and coordinator ledger were not edited.
