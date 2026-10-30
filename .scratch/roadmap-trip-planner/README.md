# Wave 8: Adaptive Trip Planner & Route Alternatives (Tickets #41.1 — #41.10)

**Current handoff (2026-10-30):** Active-route map/document sync ([PR #58](https://github.com/WPatryk/vlcHousing/pull/58)) and daylight rescheduling ([PR #59](https://github.com/WPatryk/vlcHousing/pull/59)) are delivered. The separate adjustable-trip batch covers only #61–#63; continue through [its resume note](../adjustable-road-trip/RESUME.md). The dated receipts below remain historical evidence.

Replaces the hard-coded 4-day "Route A" road trip (Nuremberg / Valence / Girona, 2,650 km, Nov 15–18) with an adjustable planner. It answers three questions at any moment: **where are we**, **when do we leave**, **when must we arrive**. It also compares several routes so the household can choose.

Decisions agreed on 2026-10-24, updated after user clarifications and W1 research on 2026-10-25. The decision log describes the target; delivery status follows. Target trip: **arrive in Valencia Fri 2026-11-06 around 15:00**, one driver, no animals in the car (household pets remain), Skoda Octavia Combi with roof box.

**Delivery status (2026-10-26, W1–W4 merged):** W1 #41.1 (route catalog); W2 shared types, #41.2 (planner engine) and #41.3 (persisted anchors); W3 #41.4 (route costs and comparison cards), #41.5 (live position and check-ins), #41.7 (daylight provider) and #41.10 (roof box cargo); W4 #41.6a (re-plan engine), #41.6c (cargo follow-ups, self-hosted fonts), #41.6d (overnight stay vault) and #41.6b (workspace rewire, which mounts the #41.4 cards and settings panel and the #41.5 check-in card; D3 is resolved). #41.11 (pre-trip hardening, PR #56) is merged. #41.8 merged in PR #58; D12 `forbid` rescheduling is implemented with delivery tracked in `evidence/41-forbid/`. Next: #41.9 after the trip (D25). The decision log's target behavior is unchanged.

---

## Decision log (shared understanding)

### Trip anchor
1. The app stores both **departure** and **target arrival**. The header countdown targets whichever comes next. Warsaw-side deadlines (handover, packing, courier) hang off departure. Spain-side deadlines (padrón, NIE, DGT) hang off arrival. Default arrival: **2026-11-06 15:00 Europe/Madrid**.
2. The user pins any **two of {departure, arrival, number of days}** and the planner derives the third. Arrival is the usual pin. On the road, re-planning is always "from here, now → pinned arrival".

### Driving limits (single driver, all adjustable)
3. Preferred block **4h**, maximum block **5h**, at most **2 blocks/day**, hard cap of **10h at the wheel**. A soft warning appears if the day from leaving to checking in exceeds **11h**. Initial plans use preferred blocks. Re-planning may stretch up to the maximum.
4. A **15-minute stop mid-block** plus a **60-minute break** between blocks.
5. Driving after dark: **warn** by default. Can be switched to `forbid` or `ignore`.
   D12 now schedules `forbid` driving into daylight through sunrise waits, bounded block partitions and overnight backtracking. Explicit dark departure pins remain infeasible; persistence stays daylight-free. See [D12 evidence](evidence/41-forbid/LEDGER.md) for validation and delivery.

### Position & re-planning
6. Position comes from **tapping the last checkpoint** (main way), an optional "use my location" GPS snapped to the route, or an odometer fallback. Every check-in is saved in the database.
7. When behind or ahead, the planner offers **ranked options**, each with its cost (extra hours, darkness warning, hotel change). It **never** changes a locked hotel or the pinned arrival on its own.

### Routes
8. **Four routes**, each stored as researched offline data (no live routing service; custom offline-map work was withdrawn in the W5 scope below):
   - **R1**: Wrocław / Dresden / Nuremberg / Mulhouse / A36-A39 / Lyon / A7 / A9 / AP-7. Motorway corridor; complete current French tolls remain unverified.
   - **R1b**: …Nuremberg / Saarbrücken / Metz / Nancy / A31 / Dijon / A6 / Lyon… Some lowland sections avoid designated zones; no complete zone-free guarantee.
   - **R2**: …Mulhouse / Beaune / Clermont-Ferrand / A75 / Millau / Béziers… Complete current tolls remain unverified; passes the Massif Central plateau above 1,000 m.
   - **R3**: …Basel / Bern / Geneva / A40 / Lyon… Swiss vignette CHF 40, non-EU customs. Kept for comparison.
   - Polish entry leg is switchable: **S8 + A4 (free for this under-3.5-tonne car)** or **A2 via Poznań/Berlin (141 PLN standard / 137 PLN eligible videotolling, September 2026 tariff)**. Both entries continue to Hermsdorfer Kreuz. See the #41.1 research report; earlier 111/138 PLN estimates are superseded.
9. **Side-by-side route cards** show km, driving hours, days needed for the current pins, tolls and vignettes, fuel, total cost and warnings. The user picks the active route, and switching re-plans.
10. **Seasonal rules are stored per segment**, either `dated_zone` (France, Loi Montagne, Nov 1 – Mar 31) or `weather_triggered` (Germany, § 2(3a) StVO). The user records their equipment (3PMSF tyres: yes/no/unknown, snow socks or chains carried). Cards show *compliant* / *compliant with socks* / *not compliant in this period*.

### Hotels & vehicle
11. Overnight stops are **suggested by the planner and locked once booked**, with any number of nights. Locked stops are fixed waypoints. Hotels are checked against the **measured vehicle height**, roof box included.
12. The vehicle profile gains **roof box fitted, height with box, roof load limit (~75 kg incl. bars), box speed cap (130 km/h) and loaded consumption (~8.5 L/100 km default)**. The roof box becomes its own cargo space with a weight cap.

### Costs & data
13. Costs come from the **active route and plan**: per-segment road km, per-country fuel price, tolls, vignettes, and hotel nights from the plan. The fixed €662.33 "runway" figure becomes **calculated**.
14. Household pets remain in the profile and pet features. No animals ride in the car on this trip. Ticket #41.9 controls profile-driven visibility; #41.1 does not delete or change pet features. Ticket #41.9 is deferred and needs a revised Gate 1 before implementation.
15. Fake transit data is **removed**: checkpoints, Nov 15–18 receipts, and booking references like `IHG-99281-WAW`. A real plan is generated from the defaults instead.

### Delivery
16. Tickets live here and in `ROADMAP.md`. GitHub issues are created only after approval.
17. **Must-have before 2026-11-01** (Tier 1): #41.1 – #41.6. **Nice-to-have** (Tier 2, may land on the road): #41.7 – #41.10.

---

## Ticket map

| Ticket | Title | Tier | Depends on |
| :--- | :--- | :--- | :--- |
| [#41.1](issues/41-1-route-catalog-research-and-dataset.md) | Route catalog: researched data for 4 routes | Tier 1 | — |
| [#41.2](issues/41-2-trip-planner-engine.md) | Trip planner engine (pure calculator) | Tier 1 | #41.1 (types only: can start in parallel on fixture data) |
| [#41.3](issues/41-3-trip-plan-persistence-and-anchors.md) | Trip plan persistence, departure/arrival anchors & fake-data purge | Tier 1 | #41.2 types |
| [#41.4](issues/41-4-route-costs-and-comparison-cards.md) | Route cost engine & side-by-side route cards | Tier 1 | #41.1, #41.2, #41.3 |
| [#41.5](issues/41-5-live-position-and-checkins.md) | Live position: tap / GPS / odometer check-ins | Tier 1 | #41.1, #41.3 |
| [#41.6](issues/41-6-replan-options-and-overnight-locking.md) | Re-plan options, overnight locking & workspace rewire | Tier 1 | #41.2 – #41.5 |
| [#41.7](issues/41-7-daylight-model.md) | Sunrise/sunset model for darkness warnings | Tier 2 | #41.2 |
| [#41.8](issues/41-8-map-pocket-card-and-dossier-sync.md) | Active route map, pocket card & dossier sync (no custom offline work) | Tier 2 | #41.6, #41.11 |
| [#41.9](issues/41-9-profile-driven-pet-features.md) | Trip-specific pet visibility (revised Gate 1 pending) | Tier 2 | — |
| [#41.10](issues/41-10-roof-box-cargo-space.md) | Roof box as cargo space with roof-load cap | Tier 2 | #41.3 |

```mermaid
flowchart LR
  T1[41.1 Route catalog] --> T2[41.2 Planner engine]
  T2 --> T3[41.3 Persistence & anchors]
  T1 --> T4[41.4 Costs & route cards]
  T2 --> T4
  T3 --> T4
  T1 --> T5[41.5 Live position]
  T3 --> T5
  T4 --> T6[41.6 Re-plan & workspace rewire]
  T5 --> T6
  T2 --> T7[41.7 Daylight]
  T6 --> T8[41.8 Map, pocket card, dossiers]
  T9[41.9 Pet gating]
  T3 --> T10[41.10 Roof box cargo]
```

Execution: hybrid orchestration (`ticket-group-executor` rigour with parallel tickets inside each wave). See [IMPLEMENTATION_PROMPT.md](IMPLEMENTATION_PROMPT.md). Approved waves: W1 {#41.1}; #41.9 deferred pending a revised Gate 1. W2 {#41.2, #41.3 on agreed types} → W3 {#41.4, #41.5, #41.7, #41.10} → W4 {#41.6} → W5 {#41.8}.

## Research result after #41.1 (2026-10-25)

[Current report](../../docs/research/route-alternatives-2026.md): A4/S8 is free for this under-3.5-tonne car; A2 standard tariff is 141 PLN, or 137 PLN for eligible videotolling. Le Perthus is absent from the listed communes, but A9 road-zone applicability remains unverified. Complete current French tolls, the June ASF revision, R2 A79/A71 charges and some seasonal boundaries remain unresolved. R2 is not proven cheapest and R1B is not certified zone-free.

## Pre-trip checklist for the household (not code)
- Read the tyre sidewalls: is the **3PMSF** symbol (mountain + snowflake) on all four? Note the DOT age code and check tread is ≥ 4 mm.
- Measure the car height **with the roof box fitted**.
- If the tyres lack 3PMSF, suitable carried chains/socks can satisfy the French dated-zone alternative, but they do not satisfy Germany's weather-triggered tyre obligation. Avoid German wintry conditions without qualifying tyres; check route conditions and all posted restrictions.

## W5 scope supersession — confirmed 2026-10-26

The user confirmed [GROUP-W5.md](groups/GROUP-W5.md) after grilling. It supersedes earlier #41.8 offline-tile, alternative-route overlay and blanket literal-grep requirements. Google Maps supplies navigation/offline maps. W5 covers the active-route map and current-trip pocket card/dossier, preserves pet panels and historical migration records, and adds no custom offline feature. Existing offline code stays unchanged. The ticket and root ROADMAP reflect this scope; implementation merged through PR #58; evidence is isolated under `evidence/41-8/`. The earlier two-delivery offline proposal is withdrawn. D12 forbid rescheduling is implemented with receipts under `evidence/41-forbid/`; #41.9 remains after the trip.
