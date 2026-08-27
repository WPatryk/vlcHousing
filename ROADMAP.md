# 🗺️ Warsaw ➔ Valencia Relocation & Housing Assistant Roadmap

Central product roadmap and delivery tracking for **Patryk & Marlena's** relocation command center.

---

## 📍 Overall Timeline & Phases

```mermaid
gantt
    title Relocation Lifecycle (Target Move Date: November 15, 2026)
    dateFormat  YYYY-MM-DD
    section Phase 1: Warsaw Exit
    Administrative wrap-up & pet passport          :done, p1, 2026-09-01, 2026-10-25
    section Phase 2: Cargo & Rentals (ACTIVE)
    Core Calculators & TDD Suite                   :done, p2_calc, 2026-10-20, 2026-10-25
    Interactive Route A & Valencia Maps            :done, p2_maps, 2026-10-26, 2026-10-28
    PLN ➔ EUR Dual-Currency Simulator              :done, p2_fx, 2026-10-26, 2026-10-28
    Fast Listing Ingestion & Bookmarklet           :done, p2_url, 2026-10-27, 2026-10-28
    Statutory Expiry Countdown Tracker             :done, p2_dossier, 2026-10-27, 2026-10-28
    Ticket 1: Warsaw Handover & Retained Inventory :done, t1_inv, 2026-10-29, 2026-11-03
    Ticket 2: Warsaw Rental Yield & Spain Offset   :active, t2_yield, 2026-11-03, 2026-11-07
    DPD Freight Courier Dispatch                   :t2_dpd, 2026-11-05, 2026-11-08
    Valencia Apartment Viewing Week                :t2_view, 2026-11-08, 2026-11-14
    section Phase 3: Road & Transit
    Route A 2,650 km 4-Day Road Trip               :p3_road, 2026-11-15, 2026-11-18
    section Phase 4: Valencia Landing
    Empadronamiento, RIVIA & DGT Modelo 06         :p4_land, 2026-11-19, 2026-12-19
```

---

## 🎯 Completed Milestones

### ✅ Phase 1: Warsaw Exit Track (100% Complete)
- [x] Sworn Spanish translation of last 3 Polish *nóminas* for *Seguro de Impago* underwriters.
- [x] 1-month formal lease termination notice for current Warsaw residence.
- [x] Polish B2B cross-border tax standing review with accountant.
- [x] EU Pet Passport, ISO 11784/11785 microchip, and primary rabies vaccination for pet transit.

### ✅ Phase 2: Core Platform & Enhancements (Delivered)
- [x] **Rental Cost & Solvency Calculator** (`valencia_rental_costs.ts`): LAU Art. 36 1m fianza + max 2m guarantee cap, 0€ tenant fees, 35% DTI rule.
- [x] **Purchase Cost Calculator** (`valencia_purchase_costs.ts`): 10% ITP, notary, registry, and mortgage amortization formulas.
- [x] **Transit Cost Engine** (`driving_transit_costs.ts`): Route A fuel, tolls, transit hotels, and DGT Modelo 06 100% tax exemption rules.
- [x] **Interactive Vector Maps** (`RouteAMap.tsx`, `ValenciaNeighborhoodMap.tsx`): 2,650 km corridor + Ruzafa, Benimaclet, El Botànic, El Carmen price/m² overlays.
- [x] **PLN ⇄ EUR Dual-Currency Simulator** (`currency_converter.ts`): Polish B2B Ryczałt tax/ZUS deductions and live Spanish living cashflow.
- [x] **Real Estate Fast URL Ingestion & Bookmarklet** (`listing_url_parser.ts`): 1-click scraper for Idealista, Fotocasa, and Habitaclia.
- [x] **Document Dossier & Statutory Expiry Tracker** (`dossier_deadlines.ts`): 60-day DGT, 30-day RIVIA, and 21-day rabies quarantine countdowns.
- [x] **Warsaw Apartment Handover & Retained Inventory Helper (Ticket 1)** (`warsaw_inventory.ts`, `WarsawHandoverWorkspace.tsx`):
  - SQLite `warsaw_apartment_items` table and Drizzle ORM models with seed data.
  - Grouping by room (`Kitchen`, `Living Room`, `Bedroom`, `Bathroom`, `Hallway`, `Balcony`).
  - Condition health tagging (`Brand New`, `Good`, `Fair`, `Needs Repair`) with bulk-delete checkboxes.
  - Printable Tenant Handover Protocol modal (*Protokół zdawczo-odbiorczy*) with utility meter readings (Electricity, Cold/Hot Water, Heating), key counts, and signature blocks.
- [x] **Offline Exports**: RFC 5545 `.ics` calendar sync and Todoist CSV export.

---

## 🚀 Active Feature Milestones (Immediate Next Steps)

---

### 💶 Ticket 2: Warsaw Rental Yield & Spanish Housing Offset Calculator
- **Goal**: Fold the passive revenue from renting the Warsaw apartment into the Spanish housing budget and solvency scoring.
- **Key Deliverables**:
  - Domain calculator `warsaw_rental_yield.ts` with comprehensive Vitest tests.
  - Formula: $\text{Gross Rent (e.g. 3,000 PLN)} - \text{Czynsz (e.g. 800 PLN)} - \text{Ryczałt Tax 8.5\% (255 PLN)} = \text{Net Monthly Surplus (PLN)} \to \text{Converted EUR}$.
  - Compute **Effective Out-of-Pocket Rent** for Valencia listings (e.g., €1,200 Spanish rent - €452 Warsaw yield = **€748/mo net cost**).
  - Feed net rental income into the *Seguro de Impago* 35% DTI solvency engine to expand allowable rental budget.
  - Dual-currency passive cashflow display in `RunwayWorkspace.tsx`.

---

## 🔮 Upcoming Milestones

### 🚗 Phase 3: Road & Transit Execution (Target: Nov 15–18, 2026)
- [ ] Pre-flight Polish vet clinical check & Section X Pet Passport stamp (Nov 10).
- [ ] Car trunk packing & fragile gear loading.
- [ ] Route A execution (Warsaw $\to$ Nuremberg $\to$ Valence $\to$ Girona $\to$ Valencia).

### 🏛️ Phase 4: Valencia Landing Track (Target: Nov 19–Dec 19, 2026)
- [ ] *Empadronamiento* at Ayuntamiento de Valencia.
- [ ] RIVIA Animal Identification Database registration (30-day window).
- [ ] DGT Modelo 06 100% Matriculation Tax Exemption submission (60-day window).
- [ ] Spanish NIE / Certificado de Registro de Ciudadano de la Unión.
- [ ] SIP / Health card and Spanish SIM contract.
