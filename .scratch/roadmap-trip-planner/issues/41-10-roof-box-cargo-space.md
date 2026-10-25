# Ticket #41.10: Roof Box as a Cargo Space with Roof-Load Cap

**Module**: `src/lib/calculators/cargo_budget.ts`, cargo workspace components, `cargo_boxes` schema (`placement` column)  
**Branch**: `feat/41-10-roof-box-cargo`  
**Skills**: `execute-ticket`, `tdd`  
**Priority**: **Tier 2 (Nice-to-have)**  
**Depends on**: #41.3 (roof box vehicle fields)

---

## 🎯 Context & Objective
A roof box is planned. It adds volume but has its own **weight limit**: the Octavia Combi's roof load is about 75 kg **including bars and the box itself**. It also adds height (garage checks, #41.6), speed limits (130 km/h, #41.2) and fuel consumption (#41.4). The cargo payload budget currently knows only the trunk and the overall payload.

---

## 🏗️ Architectural Specification
- Cargo items/boxes get `placement: "trunk" | "cabin" | "roof_box"` (default `trunk`).
- `calculateTrunkPayload` / `calculateCargoBudget` report:
  - roof box usage: `roofLoadLimitKg − barsKg − boxEmptyKg` as capacity, with new profile fields `roofBarsKg` (~5) and `roofBoxEmptyKg` (~15);
  - trunk usage;
  - overall vehicle payload, which still includes the roof box contents and passengers.
- Warnings:
  - roof box over capacity;
  - heavy items (> 10 kg per item) in the roof box: "keep heavy items low";
  - the overall payload threshold, which is unchanged.
- Cargo workspace: a roof box capacity bar, and placement chosen per box.

---

## ✅ Acceptance Criteria
- [x] Unit tests: roof capacity math, overflow warnings, heavy-item warning, and overall payload still additive.
- [x] Without a roof box fitted, no roof UI appears and the `roof_box` placement is rejected.
- [x] PL/EN parity. `pnpm verify` green.

---

## Implementation notes (2026-10-25)
- Placement applies to car-borne boxes (`Car Trunk` channel); other channels ignore it. Unknown or missing placement counts as trunk.
- Roof capacity = `roofLoadLimitKg - roofBarsKg - roofBoxEmptyKg` (defaults 75 - 5 - 15 = 55 kg), edited in Settings > vehicle tab. Overall vehicle payload adds passengers, trunk, cabin and roof contents; the empty box and bars are not added to it.
- Heavy item = a single roof-placed box above 10 kg (`ROOF_HEAVY_ITEM_KG`).
- Un-fitting the roof box never deletes data: roof items keep their placement, stay counted in the overall payload, and the workspace shows a "no roof box fitted" warning in place of the capacity bar. A box already on the roof can still be edited; moving any box onto the roof is rejected server-side (`addCargoBoxAction` / `updateCargoBoxAction`).
- There is no UI toggle for `roofBoxFitted` yet; it is changed through `updateRelocationProfileAction`.
