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
    Ticket 2: Warsaw Rental Yield & Spain Offset   :done, t2_yield, 2026-11-03, 2026-11-07
    DPD Freight Courier Dispatch                   :active, t2_dpd, 2026-11-05, 2026-11-08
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

### ✅ Phase 2: Core Platform, Domain Engines & UI Archetypes (Delivered)
- [x] **Rental Cost & Solvency Calculator** (`valencia_rental_costs.ts`): LAU Art. 36 1m fianza + max 2m guarantee cap, 0€ tenant fees, 35% DTI rule.
- [x] **Purchase Cost Calculator** (`valencia_purchase_costs.ts`): 10% ITP, notary, registry, and mortgage amortization formulas.
- [x] **Transit Cost Engine** (`driving_transit_costs.ts`): Route A fuel, tolls, transit hotels, and DGT Modelo 06 100% tax exemption rules.
- [x] **Interactive Leaflet & OpenStreetMap Valencia Neighborhood Map** (`ValenciaNeighborhoodMap.tsx`, `route_map_data.ts`):
  - Leaflet 1.9 georeferenced polygons for Ruzafa, Benimaclet, El Botànic, El Carmen, El Cabanyal, and the 9 km Turia riverbed green park.
  - Multi-provider tile selector (Esri Dark Gray Canvas, Carto Voyager, OSM Standard) with zero watermark overlays.
  - Accurate pin geocoding and real-time active listing counter badges (`Ruzafa (1)`, `Benimaclet (1)`, `El Botànic (1)`, etc.).
- [x] **PLN ⇄ EUR Dual-Currency Simulator & Multi-Partner Earner Aggregator** (`currency_converter.ts`, `warsaw_rental_yield.ts`):
  - Independent net income inputs for Patryk and Marlena with selectable EUR (€) or PLN (zł) currencies and live counter-currency preview.
  - Multi-currency existing debt deductions and aggregate household net base calculation.
- [x] **Warsaw Rental Yield & Spanish Housing Offset Calculator (Ticket 2)** (`warsaw_rental_yield.ts`, `HousingWorkspace.tsx`, `RunwayWorkspace.tsx`):
  - Polish *najem prywatny* 8.5%/12.5% Ryczałt tax + admin *czynsz* deductions = net EUR monthly inflow.
  - Live **Effective Spanish Rent** computation across all candidate properties (e.g. €1,200 Spanish rent - €452.33 Warsaw yield = **€747.67/mo net**).
  - Live *Seguro de Impago* (35% DTI) solvency engine expansion with toggleable Warsaw yield inclusion.
- [x] **Real Estate Fast URL Ingestion & Bookmarklet** (`listing_url_parser.ts`): 1-click scraper for Idealista, Fotocasa, and Habitaclia.
- [x] **Candidate Properties CRUD & Row Actions**: Multi-select checkboxes, bulk deletion, per-row edit modal with status/guarantee adjustments.
- [x] **Document Dossier & Statutory Expiry Tracker** (`dossier_deadlines.ts`): 60-day DGT, 30-day RIVIA, and 21-day rabies quarantine countdowns.
- [x] **Warsaw Apartment Handover & Retained Inventory Helper (Ticket 1)** (`warsaw_inventory.ts`, `WarsawHandoverWorkspace.tsx`):
  - SQLite `warsaw_apartment_items` table and Drizzle ORM models with seed data.
  - Grouping by room (`Kitchen`, `Living Room`, `Bedroom`, `Bathroom`, `Hallway`, `Balcony`).
  - Condition health tagging (`Brand New`, `Good`, `Fair`, `Needs Repair`) with bulk-delete checkboxes.
  - Printable Tenant Handover Protocol modal (*Protokół zdawczo-odbiorczy*) with utility meter readings (Electricity, Cold/Hot Water, Heating), key counts, and signature blocks.
- [x] **Interactive UI Archetypes & Design System Foundation**:
  - `PrototypeSwitcher.tsx` floating selector with keyboard hotkeys (`Alt + ←/→`) and URL param syncing (`?variant=A|B|C`).
  - 3 distinct UI archetypes (`VariantA_LinearPrecision`, `VariantB_EditorialAtelier`, `VariantC_JourneyCanvas` + modern bento variants).
  - Design system tokens in `tailwind.config.ts` (`oceanic`, `valencia`, `mediterranean` palettes, typography scales, glassmorphism & glow tokens).
- [x] **Offline Exports**: RFC 5545 `.ics` calendar sync and Todoist CSV export.

---

## 🚀 Active Feature Milestones

---

### 🌐 Phase 2.1: Cloud Database & Mobile Access Deployment (ACTIVE)
- **Goal**: Enable Patryk and Marlena to access the Command Center from laptops and mobile devices with live synchronization.
- **Reference**: [Deploy-Ready Implementation Plan](docs/deploy-ready-implementation-plan.md) & [Shared Access Architecture](docs/shared-access-and-deployment-architecture.md).
- **Tickets**:
  - [ ] **Ticket 1 (Database)**: Turso cloud LibSQL dual-mode client, cloud init guards, and `.env.local.example`.
  - [ ] **Ticket 2 (Auth)**: Web Crypto HMAC cookie sign/verify, partner PIN login card (`Patryk` / `Marlena`), Edge Middleware gatekeeper.
  - [ ] **Ticket 3 (Sync & PWA)**: Dual-mode Webcal token authentication for Apple/Google Calendar, PWA standalone manifest, and Apple mobile meta tags.

---

### 🎨 Phase 2.2: Final UI/UX Shape & Design Consolidation (NEXT TASK)
- **Goal**: Review real-device mobile & desktop ergonomics of the UI Archetypes (`A: Linear Precision`, `B: Editorial Atelier`, `C: Journey Canvas`), select the definitive layout or blended archetype, and polish the production command center interface.
- **Deliverables**:
  - [ ] Consolidate the winner layout into the core `CommandCenterApp.tsx` and workspace views.
  - [ ] Fine-tune mobile touch targets, responsive sidebars, bottom sheets, and workspace navigation.
  - [ ] Finalize typography hierarchy, micro-interactions, dark/light contrast ratios, and branded iconography.
  - [ ] Deprecate temporary prototype switcher and clean up redundant exploration variants.

---

### 📦 Phase 2.3: DPD Freight Courier Dispatch & Box Sealing
- **Goal**: Finalize packing channel allocations and generate DPD freight courier labels for van pickup.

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

---

## 📚 Technical Architecture & Guides
- [Shared Access, Mobile & Cloud Deployment Architecture](docs/shared-access-and-deployment-architecture.md)
- [Deploy-Ready Implementation Plan](docs/deploy-ready-implementation-plan.md)
- [Architecture Review & Ponytail Simplifications](docs/architecture-review-ponytail.md)


