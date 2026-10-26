# Ticket #41.4: Route Cost Engine & Side-by-Side Route Comparison Cards

**Module**: `src/lib/calculators/route_costs.ts` (replaces `calculateRouteACosts` in `driving_transit_costs.ts`), `src/components/transit/RouteComparisonCards.tsx`, `src/components/transit/TripSettingsPanel.tsx`  
**Branch**: `feat/41-4-route-costs-and-cards`  
**Skills**: `execute-ticket`, `tdd`, `design-system`, `ui-styling`  
**Priority**: **Tier 1 (Must-have before 2026-11-01)**  
**Depends on**: #41.1, #41.2, #41.3

---

## 🎯 Context & Objective
The cost model assumes 2,650 km, a single blended €1.72/L fuel price, a fixed €92 French toll figure, 3 hotel nights, and a constant €662.33 "runway". The household wants to **compare routes** on cost, days and risk, then pick one. This ticket makes costs route- and plan-driven and adds the comparison UI and the settings panel.

---

## 🏗️ Architectural Specification

### 1. `route_costs.ts` (pure)
```ts
calculateRouteCosts({ route, plan, vehicle: { consumptionLPer100Km }, hotelNightRateEur, fxPlnEur }): {
  fuel: { byCountry: Record<CountryCode, { km: number; liters: number; eur: number }>; totalEur: number };
  tolls: { items: TollItem[]; byCountry: Record<CountryCode, number>; totalEur: number };
  vignettes: { items: VignetteItem[]; totalEur: number };
  hotels: { nights: number; totalEur: number };   // locked stays use their own rate; suggested use hotelNightRateEur
  totalEur: number; totalPln: number;
}
```
- Fuel is computed **per segment** using the segment's `fuelPriceEurPerL` and the vehicle consumption. Default consumption comes from `loadedConsumptionLPer100Km` (8.5 with the roof box).
- `ROUTE_A_DEFAULT_RUNWAY_BUDGET_EUR` (€662.33) is removed. The transit expense variance logger (`transit_expense_log.ts`) takes its baseline from `calculateRouteCosts(activeRoute, activePlan).totalEur`.
- `checkModelo06ExemptionEligibility` and other DGT logic stay in `driving_transit_costs.ts` (or move to `dgt_matriculation.ts`), unchanged.

### 2. `RouteComparisonCards`
For each route (R1, R1B, R2, R3) under the current anchors, limits and Polish entry-leg toggle, run `planTrip` + `calculateRouteCosts` and show one card with:
- total km, driving hours, **days needed** and derived departure (or "not feasible with these limits");
- tolls, vignettes, fuel, hotels, **total cost** (EUR with a PLN subtext, using the existing `DualCurrencyInput` conventions);
- seasonal compliance badge: `compliant` / `compliant with socks` / `not compliant in this period`, using the equipment settings;
- risk chips from `route.risks`;
- an "Active" pill and a "Use this route" action (persists via `saveTripSettingsAction`).

On mobile (≥ 44 px touch targets) the cards are a horizontal snap-scroll. On desktop they're a 4-column grid. The cheapest and fastest cards get subtle "Cheapest" / "Fewest days" markers.

### 3. `TripSettingsPanel`
- **Anchors:** departure / arrival / days, with "pin" toggles that enforce exactly two pinned.
- **Driving limits:** block lengths, breaks, caps, earliest start, darkness mode.
- **Vehicle & equipment:** consumption, roof box height, 3PMSF yes/no/unknown, snow socks.
- **Polish entry leg** toggle.
- Inline help for 3PMSF: "Look for the three-peak mountain + snowflake on the tyre sidewall; M+S alone is not enough."

### 4. Localization
All copy goes in `src/lib/i18n/translations.ts`, with PL/EN parity.

---

## ✅ Acceptance Criteria
- [x] Unit tests: linear fuel scaling, locked-night override (including zero), R3-only vignette, per-country fuel and observed known-subtotal ordering. Full route cost ordering is unprovable from the authoritative report because French totals are unverified; complete totals remain NaN.
- [ ] **Moved to #41.6 (D3):** mounted route-switch/re-plan/progress E2E. Cards persist selection in component tests; mounted header/nav read the saved active route now.
- [x] Transit expense variance uses the computed baseline (E2E: logging a €100 receipt changes remaining budget relative to the computed total).
- [ ] **Moved to #41.6 (D3):** mounted equipment/seasonal badge E2E. Component test covers unmet → unverified with socks; unknown zone applicability is never certified.
- [x] PL/EN parity and component coverage; mounted live checks at desktop/mobile in EN/PL with 0 console/page errors and all touched controls ≥44×44 px. T3 snapshot timed out twice; permitted Playwright fallback used (see real-run.md).
- [x] `pnpm verify` (940 tests / 71 files + lint + build on Node 20.20.2 after master integration) and `pnpm test:e2e` (51 passed) green.

## 🚫 Out of scope
Check-ins (#41.5), re-plan options and hotel locking UI (#41.6), map rendering of alternatives (#41.8).


## Approved implementation amendments (2026-10-25)

- D3 (resolved by #41.6b, 2026-10-25: both are now mounted): `RouteComparisonCards` and `TripSettingsPanel` stayed unmounted until #41.6. `RoadTripWorkspace.tsx` is unchanged. Component tests cover interactions and infeasibility; real-run checks cover mounted expense/nav/header surfaces.
- Latest user approval supersedes the original persistence restrictions and D6: add only `trip_plan.hotel_night_rate_eur REAL NOT NULL DEFAULT 100`, both base DDL and missing-column migration. Existing trip settings action persists hotel rate and existing 3PMSF/socks fields. The existing profile action persists consumption and measured roof-box height. No equipment duplication, cargo changes, data rewriting, temporary storage or remote database access.
- No action implementation change was needed: `saveTripSettingsAction` already writes every parsed setting; the extended Zod/default/schema contract supplies the hotel field.
- D4: unknown or unverified tolls keep full totals incomplete. Cards display known subtotals and a French-toll warning; no cheapest marker for incomplete quotes. Expense tracking alone replaces the whole French toll subtotal with the labelled legacy €92 estimate.
- `calculateRouteACosts` is retained as a deprecated shim, no longer read by the workspace; #41.8 deletes it; DGT calculations are unchanged.
- Verification evidence: `../evidence/41-4/`. Root-document replacements are requested in `docs-impact.md` and remain coordinator-owned.
