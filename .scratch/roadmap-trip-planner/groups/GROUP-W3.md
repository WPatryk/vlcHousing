# Group W3: Route costs, live position, daylight, roof box (Tickets: #41.4, #41.5, #41.7, #41.10)

Status: **Gate 1 APPROVED 2026-10-25** (after a grilling session; decisions D1–D10 below). W2 complete (docs PR #43 merged `e8ae6d9`). Execution continues in a NEW coordinator conversation using `../IMPLEMENTATION_PROMPT_W3.md`.

## 0. Resumption
Read `../LEDGER.md`, this checklist, `git status`, `gh pr list`, and `task_status` on every task ID before launching anything. Continue at the first unchecked item.

## 1. Guardrails (batch prompt + decisions so far)
- Local SQLite only for agents. Worktree `.env.local` holds only the 4 allowed keys. Assert `TURSO_DATABASE_URL` is unset before db/dev/E2E. Schema changes must be **additive** (user decision 2026-10-25): `initializeDatabase()` runs additive DDL everywhere, and destructive steps run locally only.
- Household pets preserved; no animals in the car. #41.9 is deferred and not in W3.
- `RoadTripWorkspace.tsx` is **not edited** in W3 (the batch prompt reserves the rewire for #41.6).
- Root docs are coordinator-owned; requests go in `docs-impact.md`.
- Worktrees are created by the coordinator under `D:/workspace/vlcHousing/worktrees/<ticket>` (T3 project root is not a git repo). Dev ports: #41.4 → 3001, #41.5 → 3002, #41.7 → 3003, #41.10 → 3004.
- pnpm 9.15.5; functions ≤ CC 10; PL/EN parity; ≥ 44 px; 0 console errors.

## 2. Conflict scout (2026-10-25, against master after W2)

| Ticket | Expected writes |
| :--- | :--- |
| #41.4 | new `src/lib/calculators/route_costs.ts` (+test); `driving_transit_costs.ts` (deprecated shim for `calculateRouteACosts`, still used by `RoadTripWorkspace`); `transit_expense_log.ts` + `TransitExpenseLogCard.tsx` (computed baseline replaces €662.33); new `RouteComparisonCards.tsx`, `TripSettingsPanel.tsx`; km label readers `CommandCenterApp.tsx`, `MobileNav.tsx`, `HeaderHUD.tsx` (active-route km); `translations.ts` **new `routeCosts` namespace inserted directly after `roadTransit` (EN and PL)**; new `e2e/route_costs.spec.ts` |
| #41.5 | new `src/lib/routes/position.ts` (+test); new offline check-in queue module (+test); new `WhereAreWeCard.tsx`; `translations.ts` **new `whereAreWe` namespace inserted directly after `roadTrip` (EN and PL)** |
| #41.7 | new `src/lib/calculators/daylight.ts` (+test) and a test with the merged engine. No UI, no translations (day-card display belongs to #41.6) |
| #41.10 | `cargo_budget.ts` (+test); `src/db/schema.ts` + `src/db/index.ts` (additive: `cargo_boxes.placement`, profile `roof_bars_kg`, `roof_box_empty_kg`); `relocation_profile.ts`; `actions.ts` cargo actions (lines ~149–230 only); cargo workspace components (`CargoWorkspace.tsx`, `workspaces/cargo/*`); `translations.ts` **existing `cargo` section only**; cargo E2E |

**Overlap:** `translations.ts` is touched by #41.4, #41.5 and #41.10. There is no other file overlap: #41.4 uses the existing `saveTripSettingsAction` / `updateRelocationProfileAction` without editing `actions.ts`, schema or profile.

**Resolution (proposed):** the edits are line-disjoint. Each ticket gets an assigned, non-adjacent region in `translations.ts` (above) and may not touch other regions. Merges are sequential; a later PR that conflicts is rebased by its worker, re-checked and gets a review delta (prompt step 6). Strict alternative if the user prefers: split into W3a {#41.4, #41.7} then W3b {#41.5, #41.10}.

## 3. Deviation to approve
Without editing `RoadTripWorkspace.tsx`, the new cards (#41.4 comparison cards + settings panel, #41.5 Where-are-we card) are not mounted until #41.6. Proposal:
- #41.4 and #41.5 deliver pure modules, components and component tests. The ACs that need the mounted UI move to #41.6's Gate 1: route-switch E2E, seasonal-badge E2E, tap/reload/partner check-in E2E, and mobile offline-sync E2E.
- Real-run proof covers what is already mounted:
  - #41.4: the computed expense baseline in `TransitExpenseLogCard` and the active-route km in the nav and header;
  - #41.5: module probes on real catalog coordinates, plus real-SQLite check-ins through the server actions.

## 4. Gate 1 plans (approved)
- **#41.4 Route costs & comparison cards** (Tier 1, port 3001): pure `route_costs.ts` (per-segment fuel from the loaded consumption, 8.5 L/100 km default; tolls; vignettes; hotel nights, with a locked-stay rate overriding the default). Tests first: R1/R2/R3 cost ordering vs the research report, linear fuel scaling, locked-rate override, vignette only on R3. Remove `ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR`; the expense log baseline comes from the computed total for the active route/plan. Keep `calculateRouteACosts` as a deprecated shim (RoadTripWorkspace still uses it until #41.6). New `RouteComparisonCards` (4 cards: km, hours, days needed/derived departure or "not feasible", EUR + PLN subtext, seasonal badge, risk chips, Active pill, "Use this route" via `saveTripSettingsAction`, Cheapest/Fewest days markers; snap-scroll on mobile, 4 columns on desktop) and `TripSettingsPanel` (exactly-two pin toggles, driving limits, vehicle & equipment with the 3PMSF help text, Polish entry-leg toggle, hotel default rate). Nav/header km follow the active route (`CommandCenterApp`, `MobileNav`, `HeaderHUD`). No edits to `actions.ts`, schema or profile.
- **#41.5 Live position** (Tier 1, port 3002): pure `src/lib/routes/position.ts` (`snapToRoute` local equirectangular projection along the catalog polylines scaled to `roadKm`, >25 km → `off_route` and not auto-applied; `kmFromOdometer` clamped to [0, total]; `currentPosition` latest by `at`, ties tap > odometer > gps). Offline check-in queue module replaying `recordCheckinAction`, pending count visible. `WhereAreWeCard` (next 3 checkpoint buttons + undo, "Use my location" with confirmation, odometer fallback, km done/remaining, last check-in time; geolocation denied/unavailable falls back with 0 console errors). Tests: Görlitz snap within ±5 km, central Paris off_route, continuity at node boundaries, odometer + tie-break; real-SQLite check-ins through the server actions.
- **#41.7 Daylight** (Tier 2, port 3003): pure NOAA `daylight.ts` → `{ sunrise, sunset, civilDusk }` (−0.833°). Tests within ±3 min for Warsaw, Nuremberg, Lyon, Valencia on 2026-11-03…06 and Valencia 2026-06-21; with the merged engine, golden scenario 1 yields `AFTER_DARK` only where expected and `forbid` changes days/departure. No UI and no translations (UI wiring is #41.6).
- **#41.10 Roof box cargo** (Tier 2, port 3004): `placement: trunk | cabin | roof_box` (default trunk); additive `cargo_boxes.placement`, profile `roof_bars_kg` (5) and `roof_box_empty_kg` (15); capacity = roofLoadLimitKg − bars − empty box; warnings: roof box over capacity, items > 10 kg in the roof box ("keep heavy items low"), overall payload still includes roof-box contents. Cargo workspace capacity bar + per-box placement. Without a roof box fitted: no roof UI and `roof_box` placement rejected server-side. The two new weights are edited in the Settings vehicle tab.

## 4b. Decisions from the 2026-10-25 grilling (authoritative)
- **D1 Dispatch order:** #41.4 and #41.5 first; #41.7 and #41.10 immediately after; pause Tier 2 as soon as it competes with Tier 1 for quota.
- **D2 Translations:** one wave with assigned non-adjacent regions in `translations.ts` (§2); sequential merges; a conflicting later PR is rebased by its worker, re-checked and gets a review delta.
- **D3 Mounting:** W3 cards stay unmounted until #41.6; mounted-UI ACs move into #41.6's Gate 1 (route switch updates header, seasonal badge flips with equipment, tap → reload → other partner sees check-in, mobile offline check-in syncs). W3 real-run covers mounted surfaces only (expense-log baseline, active-route km) plus module probes and real-SQLite actions.
- **D4 Unknown French tolls:** cards show known costs + "French tolls unverified" (never zero, never a fake total). The expense-log budget uses known costs + the legacy €92 French estimate, explicitly labelled "estimate", so variance tracking works.
- **D5 Hotel default:** €100 per unlocked night, editable in `TripSettingsPanel`; locked stays use their own rate.
- **D6 Vehicle fields:** consumption, roof-box height, 3PMSF and socks in `TripSettingsPanel`; roof bars and empty-box weights in the Settings vehicle tab; both through the existing profile action.
- **D7 Roof box weights:** 5 kg bars / 15 kg empty box, editable defaults.
- **D8 Continuity:** Claude → Codex → Gemini for workers AND the coordinator thread (`t3_thread_configure` as soon as a Claude worker reports a rate limit); a 45-minute scheduled watchdog bound to the coordinator thread; `../RESUME.md` for any model taking over; Gemini implementation capability probe before relying on it.
- **D9 Review availability:** reviewer must be an uninvolved family (Claude-only → Codex; Codex-only → Claude Opus; Gemini-only → Claude or Codex, whichever has quota; Claude+Codex mixed → Gemini). Mark `review-incomplete` (no merge) only when no eligible reviewer has quota at that moment; implementation of other tickets continues.
- **D10 WIP checkpoints:** workers make local `wip(#41.x): <step>` commits at milestones (red tests, green, docs) so a replacement can resume; pushed with the final commit; no squash/force-push.

## 5. Checklist
- [x] Gate 1 approved (incl. §2 resolution and §3 deviation) — 2026-10-25, decisions D1–D10.
- [x] Worktrees created from updated master; workers dispatched (`w8-41.4-impl-1`, `w8-41.5-impl-1`, `w8-41.7-impl-1`, `w8-41.10-impl-1`; continuations in the ledger).
- [x] #41.4 reviewed CLEAR, CI, merged, pulled — PR46 / fa976df.
- [x] #41.5 reviewed CLEAR, CI, merged, pulled — PR45 / 303a2aa.
- [x] #41.7 reviewed CLEAR, CI, merged, pulled — PR47 / ad3e27b.
- [x] #41.10 reviewed CLEAR, CI, merged, pulled — PR48 / 69d6451.
- [x] W3 docs sync + summary reviewed, CI, merged — PR49 / cdb65fe.
- [x] Updated-master tests/build; wave report; W4 Gate 1 presented — 2026-10-25.

## 4c. Approved persistence amendment (2026-10-25)

User APPROVED minimal persistence changes: #41.4 may add one saved hotel-default-rate field (default EUR100) with additive schema/base DDL/localSchemaAdditions, validation and save support. 3PMSF and socks stay in existing trip settings and save via the existing trip-settings action; vehicle fields remain on the existing profile action. This overrides the no-schema/action restriction in sections2/4 only for these required changes and revises D6 action routing. Require local reload persistence coverage and remote-mode additive-migration tests using local temporary SQLite only. No duplicate equipment profile fields or remote database access. Conflict scout amendment: #41.4 now touches trip regions of schema/index/actions; #41.10 stays held until #41.4 merges and its base is updated, then re-scout those shared files. #41.5 continues independently.