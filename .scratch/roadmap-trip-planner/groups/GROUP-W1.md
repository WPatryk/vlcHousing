# Group W1: Route catalog (Ticket #41.1; #41.9 deferred)

## 0. Resumption & Handover Protocol
> **For any agent resuming this group:**
> 1. Read `../LEDGER.md`, then this checklist; locate the **first unchecked (`- [ ]`) item**.
> 2. Run `git status`, `gh pr list` (as `WPatryk`) and `task_status` for every task ID in the ledger before launching anything.
> 3. Do not redo completed (`- [x]`) items.

---

## 1. Execution Guardrails & Scope
- **Authorized scope**: #41.1 and #41.9 only. Wave composition is subject to the conflict scout below and the user's Gate 1 decision.
- **Excluded**: #41.2 – #41.8, #41.10; any edit to `RoadTripWorkspace.tsx` beyond replacing the 2,650 literals (the rewire is #41.6).
- **Model policy**: `IMPLEMENTATION_PROMPT.md` § Operating model (implementer Sonnet 5.5 medium on `claudeAgent_claude_personal`, cross-family fresh reviewer per round, quota fallback order). The ledger records every contributing family.
- **Git**: base = local `master` after the Step 0 PR merges. One branch + one worktree per ticket (`delegate_task`, `isolation: "worktree"`). Workers never merge.
- **Database**: local SQLite only. The worktree `.env.local` is written **without** `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `VERCEL_OIDC_TOKEN` (the main checkout's `.env.local` points at remote Turso). Workers confirm `TURSO_DATABASE_URL` is unset before `pnpm db:push`, `pnpm db:seed` and `pnpm dev`.
- **Commands**: `pnpm test`, `pnpm verify`, `pnpm test:e2e`, `pnpm dev -- -p <port>`.

## 2. Conflict scout (execute-parallel Step 1) — 2026-10-24

Expected edit paths:
- **#41.1**: new `src/lib/routes/{route_types,route_catalog}.ts` + tests; `docs/research/route-alternatives-2026.md` (new) and banner on `docs/research/warsaw-valencia-driving-route.md`; legacy constants in `transit_execution.ts`, `driving_transit_costs.ts`, `transit_expense_log.ts` (+ tests); "2,650" literals in `CommandCenterApp.tsx`, `MobileNav.tsx`, `RouteAMap.tsx`, `RoadsideBreakdownProtocolsCard.tsx`, `RoadTripEmergencyPrintView.tsx`, `TransitExpenseLogCard.tsx`, `TransitPackingCard.tsx`, `TransitPocketCardPrintView.tsx`, `SettingsModal.tsx`, `SetupWizardModal.tsx`, `MissionControlWorkspace.tsx`, `RoadTripWorkspace.tsx`, `route_map_data.ts`, `road_emergency_protocols.ts`, `master_dossier.ts`, `service_worker_config.ts`, `command_palette_index.ts`, `translations.ts`, `transit_checklist.test.ts`, `e2e/mobile_offline.spec.ts`, `e2e/transit_execution.spec.ts`.
- **#41.9**: `schema.ts`, `seed.ts`, `relocation_profile.ts`, `CommandCenterApp.tsx`, `MobileNav.tsx`, `page.tsx`, `PetTransitWorkspace.tsx`, `readiness_index.ts`, `command_palette_index.ts`, `transit_checklist.ts`, `MasterDossierModal.tsx`, `ValenciaLandingWorkspace.tsx`, `TransitPocketCardPrintView.tsx`/`TransitPocketCardModal.tsx`/`transit_pocket_card.ts`, `SettingsModal.tsx`, `SetupWizardModal.tsx`, `MissionControlWorkspace.tsx`, `master_dossier.ts`, `landlord_inquiry.ts`, `solvency_dossier.ts`, `translations.ts`, `e2e/helpers/navigation.ts`, `e2e/bureaucracy_gating.spec.ts`, `docs/deployment-runbook.md`.

**Overlap (11 files):** `CommandCenterApp.tsx` (adjacent lines 98–99 of the same nav array), `MobileNav.tsx`, `SettingsModal.tsx`, `SetupWizardModal.tsx`, `MissionControlWorkspace.tsx`, `TransitPocketCardPrintView.tsx`, `master_dossier.ts`, `command_palette_index.ts` (lines 256–257: the "2650 km z Kotami" title is both a km literal and a pet mention), `translations.ts`, `transit_checklist(.test).ts`, e2e specs.

**Verdict:** not disjoint. Per the batch prompt, split the wave. Decision recorded at Gate 1 (see ledger).

---

## 3. Checklist (state machine)

### Phase A — Setup
- [x] A.1 Step 0 checks: `master == origin/master` (`003cca5`), no open PRs, last CI green.
- [x] A.2 `orchestrator_capabilities` recorded in ledger.
- [x] A.3 Conflict scout recorded (above).
- [x] A.4 Step 0 planning PR merged after CI; local `master` pulled.
- [x] A.5 Gate 1 plans approved by the user (wave composition decided).

### Phase B — #41.1 Route catalog
- [x] B.1 Worker dispatched (`w8-41.1-impl-1`), task ID in ledger.
- [x] B.2 Worker report received: commit, tests, real-run, `docs-impact.md`.
- [x] B.3 Independent review round(s) until CLEAR (fresh task per round).
- [x] B.4 PR opened, linked, watched; merge gate satisfied; merged; `master` pulled.

### Phase C — #41.9 deferred

Excluded from approved W1. Checkboxes below are dormant, not unfinished W1 work. A revised Gate 1 must preserve household pets and services.
- [ ] C.1 Worker dispatched (`w8-41.9-impl-1`).
- [ ] C.2 Worker report received.
- [ ] C.3 Independent review until CLEAR.
- [ ] C.4 PR opened, linked, watched; merged; `master` pulled.

### Phase D — Wave close
- [ ] D.1 Docs sync PR `docs(#41-W1): sync project documentation` + `evidence/W1/docs-sync.md`; light independent review; merged.
- [x] D.2 `pnpm test && pnpm build` on updated `master` (696 tests; build passed; W1 logs).
- [x] D.3 `evidence/W1/summary.html` from `ticket-group-executor/resources/summary-template.html`; `html_preview` + `html_render`; included in docs PR.
- [ ] D.4 Wave report to the user + W2 Gate 1 plans. Stop.
