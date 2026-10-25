# Ticket #41.1: Route Catalog — Researched Offline Dataset for 4 Warsaw ➔ Valencia Routes

**Module**: `src/lib/routes/route_catalog.ts`, `src/lib/routes/route_types.ts`, `docs/research/route-alternatives-2026.md`  
**Branch**: `feat/41-1-route-catalog`  
**Skills**: `execute-ticket`, `research`, `tdd`, `domain-modeling`  
**Priority**: **Tier 1 (Must-have before 2026-11-01)**  
**Depends on**: —

---

## 🎯 Context & Objective
Route knowledge is currently hard-coded in four disagreeing places:
- `getDefaultCheckpoints()` in `transit_execution.ts`
- `ROUTE_A_WAYPOINTS` / `ROUTE_A_CORRIDOR_COORDS` in `route_map_data.ts`
- `getDefaultTransitHotels()`
- four separate total-distance constants: `ROUTE_A_TOTAL_KM`, `ROUTE_A_DISTANCE_KM`, `ROUTE_A_DEFAULT_TOTAL_KM`, plus "2,650 km" literals in the UI

The per-day distances are also wrong. Real values are about 950 / 900 / 460 / 450 km against the 780 / 730 / 620 / 450 used today, and the true total is about 2,800 km.

This ticket creates **one researched, offline route catalog** holding 4 routes plus a switchable Polish entry leg. Every other module reads from it.

---

## 🏗️ Architectural Specification

### 1. Types: `src/lib/routes/route_types.ts`
```ts
type CountryCode = "PL" | "DE" | "CH" | "FR" | "ES";

interface RouteNode {
  id: string;                 // "dresden", "fr-es-le-perthus"
  name: string;
  country: CountryCode;
  lat: number; lng: number;
  kind: "origin" | "city" | "border" | "fuel" | "overnight_candidate" | "destination";
  overnight?: { notes: string; typicalGarageHeightM?: number };
}

interface TollItem { label: string; operator: string; amountEur: number; amountOriginal?: number; currencyOriginal?: "PLN" | "CHF" | "EUR"; sourceUrl: string; verifiedAt: string; }
interface VignetteItem { country: CountryCode; label: string; priceEur: number; priceOriginal?: number; currencyOriginal?: string; validity: string; sourceUrl: string; }

interface SeasonalRule {
  id: string;
  kind: "dated_zone" | "weather_triggered";
  country: CountryCode;
  activeFrom?: string; activeTo?: string;   // "11-01" / "03-31" for dated_zone
  satisfiedBy: Array<"3PMSF_TYRES" | "CHAINS_OR_SOCKS_CARRIED">;
  summary: string;                           // EN; PL lives in translations
  confidence: "verified" | "likely" | "unverified";
  sourceUrl: string;
}

interface RouteSegment {
  fromNodeId: string; toNodeId: string;
  roadKm: number; typicalMinutes: number;
  roads: string[];                           // ["A4", "A72"]
  speedLimitKmh: number;
  fuelPriceEurPerL: number;                  // country/motorway default
  tolls: TollItem[];
  seasonalRules: SeasonalRule[];
  polyline: [number, number][];              // lat/lng for map + GPS snapping
}

interface RouteDefinition {
  id: "R1" | "R1B" | "R2" | "R3";
  name: string; tagline: string;             // "Easiest motorway route"
  entryLeg: "PL_S8_A4" | "PL_A2";            // which Polish entry it composes with
  nodes: RouteNode[]; segments: RouteSegment[];
  vignettes: VignetteItem[];
  risks: string[];                           // "Plateau >1,000 m on A75", "Non-EU customs"
}
```
Build helpers `composeRoute(routeId, entryLeg)` and `kmFromStart(route, nodeId)`. Cumulative km is **derived** from `roadKm`, never stored twice.

### 2. Data: `src/lib/routes/route_catalog.ts`
- **Polish entry legs** (both end at a shared German join node):
  - `PL_S8_A4`: Warsaw → S8 → Wrocław → A4 → Zgorzelec / Görlitz → Dresden.
  - `PL_A2`: Warsaw → A2 → Poznań → Świecko → A12 → Berlin ring → A9 → Leipzig.
- **Main bodies** from the join node to Valencia, following the corridor list in the [Wave 8 README](../README.md).
- **Overnight candidates** every ~150–250 km along each route. These are towns with business hotels and secure parking, not specific hotels.

### 3. Research report: `docs/research/route-alternatives-2026.md`
Cite primary sources for:
- per-segment road km (cross-check two routing tools);
- class 1 tolls (APRR, VINCI/ASF, Eiffage Millau, autostrada-a2.pl, GDDKiA);
- the Swiss vignette (CHF 40 for 2026, valid 2025-12-01 → 2027-01-31);
- **Loi Montagne communes on each French motorway section**, from prefecture orders: Doubs, Jura, Ain, Haute-Savoie, Vosges, Cantal, Lozère, Aveyron, Hérault, Pyrénées-Orientales;
- Germany § 2(3a) StVO (weather-triggered, 3PMSF required since Oct 2024);
- Czech/Swiss rules where relevant.

It must also settle the open facts listed in the README:
- A4 Zgorzelec–Wrocław car toll status;
- the 2026 A2 price;
- whether Le Perthus is a listed commune.

### 4. Remove the duplicated constants
Replace `ROUTE_A_TOTAL_KM`, `ROUTE_A_DISTANCE_KM`, `ROUTE_A_DEFAULT_TOTAL_KM` and the "2,650" UI literals with catalog-derived values. Keep thin deprecated re-exports only where removal would break untouched modules, and track them for #41.6.

### 5. Glossary
Add to `CONTEXT.md`:
- **Route Catalog**
- **Entry Leg**
- **Route Segment**
- **Seasonal Rule** (dated zone vs weather-triggered)
- **Overnight Candidate**

---

## ✅ Acceptance Criteria
- [x] 4 routes × 2 entry legs compose without gaps (`composeRoute` unit tests: contiguous node ids, monotonic km, polyline endpoints match nodes).
- [x] Every toll, vignette and seasonal rule has `sourceUrl`, plus `verifiedAt` or `confidence`. Unit test fails on missing provenance.
- [x] Total km per composed route sits within ±3% of the research report figure (asserted against fixture numbers from the report).
- [x] R1 French tolls, R2 Millau viaduct, R3 vignette, and PL A2 vs S8/A4 Polish tolls are all present and match the report.
- [x] No remaining reads of the three legacy distance constants outside deprecated shims (grep check in test).
- [x] `pnpm verify` green.

### Implementation evidence — 2026-10-25

Default R1/S8–A4: **2,766.8 road km, displayed 2,767 km**. Catalog: 30 tests; full unit suite: 695 tests in 60 files. Full E2E rerun: 49 passed, after one transient housing timeout in the first run. See [real-run evidence](../evidence/41-1/real-run.md) and [documentation handoff](../evidence/41-1/docs-impact.md).

**Not fully clear for integration:** the additional zero-console-error real-run gate is blocked by a toast-store warning reproduced on e27ead6. French price assertions match scoped report quotes and explicit unknowns, not verified complete route toll totals. Unknown amounts remain NaN with unverified confidence; the A9 zone boundary and other report uncertainties remain unresolved. Independent review is still owned by the coordinator. Shared glossary/inventory changes are requested in docs-impact.md rather than editing concurrently owned root documents.

## 🚫 Out of scope
Live routing APIs, traffic, ferries, routes via Italy/Austria.
