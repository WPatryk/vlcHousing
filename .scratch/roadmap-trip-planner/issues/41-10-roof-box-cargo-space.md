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
- [ ] Unit tests: roof capacity math, overflow warnings, heavy-item warning, and overall payload still additive.
- [ ] Without a roof box fitted, no roof UI appears and the `roof_box` placement is rejected.
- [ ] PL/EN parity. `pnpm verify` green.
