# #64 repaired delivery candidate (review round 2)

Base remains `15483cf5695236e48de2fbb376a31030f8337a02`. Previous pushed head `d5db9797d56be19ec096e14ff938c60b032d660c` was **NOT CLEAR**; full independent verdict is review-round-1.md. This file supersedes the R1 delivery choices in VERIFICATION.md, which remains a historical receipt. Exact repaired candidate and task IDs are recorded in ignored delivery/review .log files after commit/push; copy them to the ledger after integration. Only OpenAI contributed implementation or repairs; Anthropic R1 was strictly read-only and HEAD/status remained unchanged.

## All review findings and responses

1. **Blocking: empty existing trip stayed old until manually selected.** Fixed without a startup data rewrite: the additive plan column is nullable. Null remains an unreviewed marker in settings/API; the route boundary maps it to original geometry. An authenticated app visit checks the durable local queue and loaded records, then the new normal action reads current settings/check-ins/non-cancelled stays in one transaction, validates required expected route/entry/connection and adopts A72 only for an empty unreviewed S8 plan. It recalculates saved times through computeSavedTrip using only selected pins and updates the deprecated arrival mirror. No settings snapshot from the client can overwrite newer same-route values. Explicit saved Hermsdorf choices stay respected. Recorded/queued progress and held/booked stays preserve their path; other-device legacy queues after an empty-trip change stay rejected/retained. SQLite and actual UI/partner tests cover the automatic path and preservation branches.
2. **Minor: remaining static distance labels.** SettingsModal, SetupWizardModal and MissionControlWorkspace use one active-path distance hook (three concrete callers), covered by pinned old/new totals. Search/offline document titles omit a static distance. RoadTripWorkspace already passes active km to TransitPackingCard, as verified in source. Pure legacy/default helpers with no active-plan caller are not relabelled as route-aware data or expanded into pet-feature work.
3. **Minor: irrelevant A2 connection select.** Hidden for A2; A2 geometry remains unchanged.
4. **Review caution about time changes.** Short visible toast says “A72 applied. Check the trip times.” (Polish equivalent); pinned times remain fixed. We do not assume a 28-minute clock shift: saved planner recomputation is authoritative, and default arrival+4-day departure remains at its earliest start. Existing early-final-day policy is unchanged.

## Repair regression diagnosed and fixed

The first repaired full suite had72 pass/1 deterministic SPA overnight loading regression. The new client was making adoption RPCs even for an explicit old-path choice, because normalization erased the pending distinction. A focused two-case loop repeated three times reproduced the failure3/3 with fast server responses. Preserving null until the route boundary lets the client skip that unnecessary action for reviewed choices/loaded records. The EXACT same loop then passed6/6, previously failing cases now ~2.3 seconds, without raising timeouts or weakening assertions. See r2-overnight-diagnosis.md and both red/green logs. No debug instrumentation remains.

## Final checks on repaired source

Windows / Node24.21.0 / pnpm9.15.5 including nested commands, isolated bound checkout, local-only guard before normal commands. No main checkout, backup, research, household or remote DB change; no manual deployment.

- `corepack pnpm@9.15.5 exec tsc --noEmit`: exit0, r2-final-typecheck.txt; repeated sequentially after E2E in r2-post-e2e-typecheck.txt.
- `corepack pnpm@9.15.5 verify`: exit0, r2-final-verify.txt: **1200 tests / 99 files**, lint and production build. Only the two unchanged unrelated housing/map warnings.
- `corepack pnpm@9.15.5 test:e2e`, E2E_PORT3164 / A72_BROWSER_EVIDENCE1: exit0, r2-final-e2e.txt: **73 passed / 5.1 minutes**, isolated seeded .e2e SQLite. The regression case and all automatic, queue, partner, daylight, documents, booking, corridor and entry guards passed.
- Extra focused loop: `corepack pnpm@9.15.5 test:e2e e2e/transit_execution.spec.ts --project=chromium --grep 'a tapped check-in|keeps the expense log' --repeat-each=3`: 6 passed, r2-overnight-repro-fixed.txt (red predecessor kept).
- Current T3 status/navigate succeeded but snapshots again timed out twice; raw errors in browser-tools.md. Standalone Playwright Chromium fallback captures current automatic notice, preserved old queue, old global-settings distance, partner state and reopened A72 documents at1440x900/390x844 EN/PL. Current artifacts: browser-r2-final/ (prior rounds retained separately). The connection control is434x44 desktop/324x44 mobile, console/page errors empty; current auto-notice and mobile settings screenshots visually inspected and notice is no longer clipped. No physical phone, Safari/Firefox, DevTools or production acceptance claimed.
- Full per-function ESLint before/after evidence in complexity.json / r2-final-complexity.txt. composeRoute10, new upgrade transaction6, client upgrade effect <=10, settings submit/callback9; existing higher command-center/other functions unchanged. No dependency/lock change.

## Next gate

Commit/push this repaired candidate, confirm remote/local SHA, then dispatch a FRESH read-only cross-family review with the original brief, complete R1 verdict and all responses above. Require exact-SHA CLEAR before PR creation. No PR, merge or issue closure yet. #65/#66 remain unstarted; include the new upgrade action when inventorying writers for #66 later.
