# 🇪🇸 Warsaw ➔ Valencia Relocation & Housing Command Center

> **Casita transition (2026-11-21):** the move is done and this app is becoming *Casita*, a daily-life household app. Current plan: [`docs/casita/ROADMAP.md`](docs/casita/ROADMAP.md) and [`docs/casita/DECISIONS.md`](docs/casita/DECISIONS.md). Housing, Warsaw Handover, Cargo and Road Trip were removed in step 0; descriptions of them below are historical until step 1 rewrites this file.

A comprehensive, private digital command center for managing the end-to-end relocation from Warsaw to Valencia, Spain. Designed for **Patryk & Marlena** to orchestrate apartment hunting, moving logistics, pet transit, road-trip routes, Spanish bureaucracy, financial runways, and official tenant solvency dossiers.

The offline Route Catalog compares four Warsaw–Valencia corridors with S8/A4 or A2 Polish entry legs. The default R1/S8–A4 corridor is 2,767 km. Distances, geometry, fuel defaults and toll/seasonal provenance are documented in [Route alternatives 2026](docs/research/route-alternatives-2026.md); complete French toll totals and some road-zone boundaries remain unverified. Checkpoint, hotel and active-route planner integration is mounted in the Road Trip workspace (#41.6). Verification evidence: [#41.1 real run](.scratch/roadmap-trip-planner/evidence/41-1/real-run.md).

Household pets remain in the profile and pet services; no animals ride in the car for this trip. The household trip is saved in the database: departure 2026-11-03 07:00 (derived) and target arrival 2026-11-06 15:00 CET, computed by the pure trip planner engine from two pinned anchors (#41.2, #41.3). Route costs and navigation distance follow the saved active route; expense budgets are estimates while French tolls remain unverified. The Road Trip workspace (W4, #41.6) shows the trip header with slack, the PL/EN check-in card with its durable offline outbox, a re-plan banner with ranked options and undo, the day-by-day plan with sunrise/sunset from the offline NOAA daylight provider, route comparison cards, the full trip settings panel and the saved-plan overnight stay vault. The old fixed Nov 15 trip and its sample receipts and hotel bookings are retired.

---

## 🎯 Purpose & Core Capabilities

1. **🏠 Valencia Apartment Hunter (Dual-Mode: Rentals Primary & Purchase Evaluator)**
   - **Multi-Channel Property Ingestion Engine**: 3-way property import hub supporting direct portal URL fetching (Fotocasa, Habitaclia, Pisos.com), multimodal screenshot/clipboard image OCR (`Ctrl+V`), and Human-in-the-Loop browser bridge for anti-bot protected portals (Idealista).
   - Enforce Spanish Tenancy Law (**LAU Art. 36** & **Ley 12/2023**): statutory deposit caps (1 month *fianza* + max 2 months *garantía adicional*) and **0€ agency fees** to tenants.
   - **Landlord Inquiry Generator**: 1-click Spanish contact messages for Idealista across 3 tones (*Inmobiliaria Formal*, *Profesional Cercano*, *WhatsApp Rápido*) with direct click-to-chat links.
   - **Viewing Scheduler**: Book in-person vs. video walkthrough appointments with automatic sync to Sprints, Timeline, and calendar feeds.
   - **Leaflet & OpenStreetMap Valencia Canvas**: District boundary overlays (Ruzafa, Benimaclet, El Botànic, El Carmen, El Cabanyal, Turia park) with safety ratings and candidate property pins.

2. **📄 Tenant Solvency Dossier Package Exporter (*Seguro de Impago*)**
   - Exportable single-page A4 financial summary sheet in formal Spanish for default insurance underwriters (**ARAG, Caser Seguros, Mutua de Propietarios, DAS**) and real estate agencies.
   - Household income modeling: Patryk (€2,500/mo net B2B) + Marlena (€1,200/mo net remote) + Warsaw rental yield (+€452.33/mo net after 8.5% Ryczałt tax) = **€4,152.33/mo verifiable net income**.
   - **Debt-to-Income (DTI) solvency rating**: Evaluates target rents against the 35% legal underwriting ceiling (**28.9% DTI on €1,200 rent = Low Risk / Approved**).
   - **Liquid Reserves Coverage**: Tracks cash reserves in EU bank accounts (e.g. €15,000 = 12.5 months of rent).
   - **Document Verification Index & Dual Signature Blocks**: Acknowledges passports, CEIDG registration, PIT declarations, invoices, and bank statements.

3. **📦 Multi-Channel Cargo Logistics & Multi-Carrier Dispatch Engine**
   - Multi-channel inventory routing:
     - 🚗 **Car Trunk**: Fragile electronics, monitors, document safe box.
     - 🚚 **Courier Freight**: Native **InPost** support (Paczkomat 25.0 kg & Kurier 30.0 kg), DPD (31.5 kg), DHL (31.5 kg), and GLS (31.5 kg) with 24-digit barcode auto-detection and 1-click tracking.
     - 🏷️ **Sell / Donate in Warsaw**: Pre-relocation liquidation on OLX / Allegro.
     - 🛒 **Buy in Valencia**: Large furniture budgeted for IKEA Valencia.
   - **Live Trunk Payload Warning HUD**: Real-time vehicle weight gauge with Green ($<75\%$), Amber ($75\%-100\%$), and Red/Overweight ($>100\%$) warnings.
   - **Roof Box Capacity Bar**: per-box placement (trunk / cabin / roof box) with a roof-load budget (75 kg limit minus bars and empty box = 55 kg for contents), over-capacity and heavy-item (>10 kg) warnings; hidden when no roof box is fitted. Bars and empty-box weights are editable in Settings → vehicle.
   - **Click-to-Edit Ergonomics & Dispatch Parity**: Seamless card surface click-to-edit, event isolation, full action parity between Courier Dispatch and Kanban columns, and 6-second optimistic Undo deletion toast.
   - **Box Sealing Checklist**: Essential gear flags ("first night box"), fragile stickers, and tape verification.

4. **🏢 Official Warsaw Handover Protocol Print & PDF Engine (*Protokół zdawczo-odbiorczy*)**
   - High-fidelity A4 printable handover protocol formatted via native `@media print` rules.
   - Room-by-room inventory helper (`Kitchen`, `Living Room`, `Bedroom`, `Bathroom`, `Hallway`, `Balcony`) with condition health tagging.
   - **Utility Meter Readings Table**: Electricity (kWh), Cold Water ($\text{m}^3$), Hot Water ($\text{m}^3$), Heating (GJ) with serial numbers and initial/final readings.
   - **Handed-over Keys & Remotes**: Gerda entrance keys, RFID intercom chips, mailbox keys, garage gate remotes.
   - **Polish Civil Code Declarations**: Statutory clauses (*art. 675 & art. 681 k.c.*) for Handover (*Wydanie lokalu*) vs. Return (*Zwrot lokalu*) and dual formal signature blocks.

5. **📅 Phased Relocation Timeline & Calendar Sync**
   - Reverse-scheduled from your saved trip anchors (departure and **target arrival date**; departure is derived by the trip planner) across 4 distinct phases:
     - **Phase 1: Warsaw Exit ($T-90$ Days)** — Lease termination, utility cancellations, document prep.
     - **Phase 2: Cargo & Rentals ($T-30$ Days — *Active Focus*)** — Apartment viewings, pet bookings, box sealing.
     - **Phase 3: Road & Pet Transit ($T-0$ Days)** — catalog-derived road distance (default 2,767 km; itinerary rewire pending), flight departure, border crossings.
     - **Phase 4: Valencia Landing (Day 1–30 Post-Arrival)** — Empadronamiento, NIE/Certificado UE, Spanish bank, RIVIA pet register, DGT vehicle matriculation.
   - **Offline RFC 5545 `.ics` Calendar Feed**: Dynamic feed importing milestone events with alarms into Google Calendar, Apple Calendar, or Outlook.
   - **Todoist / Notion CSV Export**: 1-click template export for external task managers.

6. **🐾 Pet Transit Dossier (Poland to Spain — 2 Cats)**
   - EU Pet Passports, ISO 11784/11785 microchips, and 21-day rabies vaccination compliance tracking.
   - Pre-travel clinical vet check (24–48h pre-departure).
   - LOT Polish Airlines in-cabin PETC ($\le 8\text{ kg}$ per carrier) + Renfe AVE *Pet Friendly* train routing (WAW ➔ MAD ➔ VLC).
   - Valencia companion animal registration in RIVIA database under Valencian *Ley 2/2023*.

7. **🚗 Active Route Road Trip & Field Execution Hub**
   - Catalog-derived distance (default 2,767 km) and an expense budget computed from the saved active route, loaded consumption and planned hotel nights (the fixed €662.33 baseline is gone; French tolls are unverified, so the budget uses a labelled €92 estimate). Comparison cards, the settings panel, the check-in card and the re-plan banner are mounted in the workspace (#41.6); the map draws only the composed active catalog route with borders, recorded position and locked/held/suggested nights (#41.8) (sample receipts, stints and hotel bookings were removed in #41.3).
   - **Overnight Stay Vault**: 0–6 suggested or locked nights from the saved trip, shared persistent bookings, measured garage-height warnings, booked-address navigation links (Google/Apple/Waze) and pet-free QR check-in passes.
   - **Re-plan options**: when behind or ahead of schedule the workspace ranks options (extend today, start earlier, add a night, shift arrival, change a suggested stop); moving the target arrival needs confirmation, options that would move a locked stay say "unlock first", and every applied option can be undone.
   - Settings → vehicle can turn the roof box on or off while keeping existing cargo; the app bundles its three fonts, so builds work without Google Fonts access.
   - **European Corridor Breakdown Protocol Engine**: Multilingual breakdown rules (PL, DE, FR, ES), French Orange Call Box procedures, 1-click WhatsApp GPS emergency location beacons, and 24h corridor veterinary clinic locator.
   - **Transit Pocket Card**: Existing four-panel folding A4 format with active-route emergency numbers, equipment/toll notes, unchanged pet panel and booked hotel contacts. The existing emergency dossier holds the detailed day plan, addresses and booking references. Both read current saved state when opened; regenerate PDFs after changes. Missing credentials and unverified tolls stay labelled. R3 includes Swiss emergency and vignette notes; other routes omit them. Google Maps handles navigation/offline maps; no custom offline work is included.
   - **DGT Vehicle Matriculation Hub**: 100% exemption from the *Impuesto de Matriculación* (IEDMT - Ley 38/1992 Art. 66.1.d / Modelo 06) if applied within 60 days of *Empadronamiento*, plus Valencia ITV station directory.

8. **👥 Dual-Partner Collaboration & Session Security**
   - Granular ownership tags on every task, cargo box, document, and viewing: `👤 Patryk`, `👩 Marlena`, `👥 Both`.
   - **HMAC SHA-256 Signed Session Authentication**: Secure PIN entry (`0070` for Patryk, `7496` for Marlena) with 90-day persistence.
   - **Universal Polish ⇄ English Localization**: Full bilingual toggle across all UI workspaces.

9. **💶 Multi-Regime Polish B2B Income Engine & Household Living Budget**
   - **Universal Dual-Currency (`EUR` ⇄ `PLN`) Controls**: Instant segmented currency pill toggle on all budget fields, expense dialogs, Warsaw rental yields, and reserve pots with live counterpart conversion.
   - **Multi-Regime Polish B2B Simulation**: First-class support for Polish tax regimes:
     - **Ryczałt ewidencjonowany**: Revenue $\times$ rate (8.5%, 12%, 14%, 15%, 17%) with 3-tiered health contributions (Tier 1 $\le 60\text{k zł}$, Tier 2 $60\text{k}–300\text{k zł}$, Tier 3 $>300\text{k zł}$).
     - **Podatek liniowy 19%**: Flat 19% on profit after deductible business costs (*Koszty uzyskania przychodów*) and ZUS social, with 4.9% health contribution floor.
     - **Skala podatkowa (12% / 32%)**: Progressive taxation with 3,600 zł/yr tax-reducing amount and 30,000 zł tax-free allowance.
     - **Flexible ZUS Social Tiers**: *Pełny standard* (~1,600 zł), *Mały ZUS Plus* (~430 zł), *Ulga na start* (0 zł social), and custom amounts.
   - **Multi-Partner Separate & Combined Modeling**: Dedicated configurations for **Patryk** and **Marlena** with individual cash reserve pots and combined household surplus.
   - **Warsaw Net Rental Yield Simulator**: Polish *najem prywatny* 8.5%/12.5% Ryczałt tax calculation with live **Effective Spanish Rent** offset.
   - **Solvency & Runway Coverage HUD**: Live debt-to-income (DTI) ratio for Spanish *Seguro de Impago* (<35% legal ceiling) and total months of liquid runway coverage.

10. **🧭 Categorized Workspace Navigation & Global Operations Hierarchy**
    - Dual-group workspace navigation architecture partitioning into **Global Command & Operations** (*Mission Control (1)*, *Timeline & Tasks (2)*, *Finances & Budget (3)*) and **Relocation Execution Corridors** (*Housing Hunt (4)*, *Warsaw Handover (5)*, *Cargo Logistics (6)*, *Pet Transit (7)*, *Road Trip (8)*, *Valencia Landing (9)*).
    - Unified direct numeric key jumping `1`–`9`, `Alt+Left/Right` cycling, and URL query param synchronization (`?tab=...`).
    - Responsive mobile navigation bottom sheet with categorized drawers and $\ge 44\text{px}$ touch targets.

11. **🔍 Global Command Palette (`Cmd+K` / `Ctrl+K`) & Universal Relocation Search**
    - Instant keyboard-driven global search and action launcher across all properties, cargo boxes, tasks, Warsaw handover items, pet transit steps, and statutory dossiers.
    - Zero-dependency multi-domain indexing engine with diacritic normalization and bilingual English/Polish keyword search.
    - Direct quick actions for language switching, partner filtering, relocation settings, diagnostics, and master dossier print preview.


11. **⚡ Relocation Readiness Index & Macro Progress HUD**
    - **Composite 4-Pillar Readiness Score (0–100%)**: Warsaw Exit (25%), Cargo & Logistics (25%), Housing & Solvency (25%), and Valencia Landing (25%).
    - **Visual Circular Radial Gauge**: Real-time progress ring embedded into Mission Control with dynamic readiness tier badges (*Attention Needed*, *On Track*, *Departure Ready*).
    - **Expandable Detailed Pillar Breakdown**: Sub-metric inspection for apartment handover, cat documents, car trunk payload safety, solvency dossier, and Cita Previa bookings.
    - **Immediate Readiness Boosters**: Ranked pending action items with direct 1-click navigation links to target workspaces.

---
## 🏗️ Architecture & Tech Stack

- **Frontend & Server**: Next.js 15 (App Router + React 19) with Server Components, Server Actions, and Standalone PWA manifest.
- **Styling**: Tailwind CSS + Lucide Icons (`lucide-react`) styled in the **Mediterranean Valencia Atelier** theme (`#FAF8F5`, `stone-900`, `terracotta-600`, `amber-100`, `sage-600`) with mobile touch targets $\ge 44\text{px}$.
- **Maps & Cartography**: Leaflet 1.9 + OpenStreetMap clean canvas with georeferenced district boundaries.
- **Database**: Dual-mode LibSQL database architecture connecting transparently to local SQLite (`data/properties.db`) or remote Turso Cloud (AWS EU-West) with `@libsql/client` + Drizzle ORM.
- **Database modules (outside `src/lib/`)**: `src/db/trip_persistence.ts` (trip plan bootstrap, read, Phase 3 milestone generation) and `src/db/trip_migration.ts` (local-only legacy fixture purge).
- **Domain Calculations & Diagnostics**: Keep financial, tax, legal, telemetry, and offline cache formulas strictly isolated inside `src/lib/`:
  - `calculators/dgt_matriculation.ts`: DGT Spanish vehicle matriculation engine, Ley 38/1992 Art. 66.1.d 100% tax exemption calculator, 60-day Empadronamiento countdown simulator, IVTM Valencia quarterly pro-rata calculator, and Valencia ITV station directory.
  - `diagnostics/backup_scheduler.ts`: Automated Turso Cloud backup snapshot validator, table record counters, JSON export integrity verifiers, and disaster recovery runners.
  - `pwa/service_worker_config.ts`: Service Worker & Pyrenees offline PWA cache bucket partitioning (`vlc-static-v1`, `vlc-dossiers-v1`, `vlc-tiles-v1`), Cache-First static asset policies, and Stale-While-Revalidate dossier/map tile caches.
  - `parsers/property_ingestion.ts`: Multi-channel listing extraction engine (Schema.org JSON-LD, OpenGraph microdata, multimodal text regex heuristics, Leaflet centroid resolution, anti-bot challenge detection, LAU deposit normalization).
  - `calculators/transit_expense_log.ts`: Fuel/toll receipt variance against an explicit computed active-route budget (no fixed runway) and stint telemetry using active-route km.
  - `calculators/route_costs.ts` / `calculators/route_comparison.ts` and `TripCostContext.tsx`: pure route and plan costs (fuel, tolls, vignettes, hotel nights) for the selected pins; NaN/unverified tolls stay incomplete, never zero. Comparison cards (collapsed once the trip has started) and the settings panel are mounted in the Road Trip workspace (#41.6b).
  - `calculators/daylight.ts`: pure offline NOAA/Meeus sunrise, sunset and civil dusk (UTC); the default `DaylightProvider` of the workspace plan and comparison cards (day cards, after-dark minutes). `forbid` waits for sunrise and searches daylight-safe block endpoints and overnight candidates (D12); saved settings stay daylight-free.
  - `routes/position.ts` and `pwa/checkin_queue.ts`: road-scaled GPS snap, odometer conversion and source-priority check-ins; durable check-in outbox behind the `WhereAreWeCard` mounted in the Road Trip workspace (#41.6b).
  - `calculators/transit_hotels.ts`: projects saved-plan overnight nodes and `trip_overnight_stays` into the mounted 0–6-night Overnight Stay Vault (#41.6d); room and parking costs, measured garage clearance with a 0.05 m margin (unknown heights never pass), booked-address navigation links and pet-free check-in passes. No seeded hotels; overnight stays are user data.
  - `calculators/trip_replan.ts` and `calculators/trip_workspace.ts`: pure ranked re-plan options (`suggestReplans`, #41.6a) and the workspace glue (slack classes, apply gate, apply/undo transitions, held stops, active plan from the latest check-in, #41.6b).
  - `calculators/trip_planner.ts` (+ `trip_planner_input.ts`, `trip_planner_warnings.ts`, `trip_planner_time.ts`, `trip_planner_types.ts`): pure day/block scheduler; pin any two of departure, arrival and days, the third is derived (no clock or I/O).
  - `calculators/trip_settings.ts`: Zod trip settings, `computeSavedTrip` and the `getTripDeparture` / `getTripArrival` / `getNextTripAnchor` helpers; `actions/trip_validation.ts`; `TripAnchorContext.tsx`.
  - `calculators/road_emergency_protocols.ts`: European corridor breakdown protocols (PL, DE, FR, ES), French Orange Call Box rules, 1-click WhatsApp GPS emergency beacons, and 24h vet clinic locator.
  - `export/trip_documents.ts`: Current-saved route/plan projection for the folding pocket card and existing emergency dossier; only locked stays are bookings. `transit_pocket_card.ts` retains the unchanged pet panel template.
  - `calculators/solvency_dossier.ts`: Spanish Seguro de Impago solvency underwriting engine, DTI ratio (<35%), liquid reserves coverage, and A4 dossier package builder.
  - `calculators/lau_contract_compliance.ts`: Spanish rental contract clause compliance auditor under LAU & Ley 12/2023 (0€ tenant fee, deposit caps, statutory duration, IRAV rent indexation, Spanish counter-texts).
  - `calculators/spanish_tax_simulator.ts`: Spanish tax residency & income simulator (Autónomo Tarifa Plana €80 vs Valencian IRPF brackets vs Polish B2B Ryczałt vs Beckham Law 24% flat + 183-day DTT rules).
  - `calculators/transit_checklist.ts`: European cross-border vehicle emergency equipment checklist & pet travel rest intervals (every 3.5h / ≤350 km).
  - `calculators/landlord_inquiry.ts`: Spanish landlord contact message generator across 3 tones with WhatsApp link builder.
  - `calculators/cargo_budget.ts`: Vehicle payload (trunk / cabin / roof-box placement, roof capacity = roof limit − bars − empty box, roof over-capacity and heavy-item warnings), multi-carrier courier budgeting (InPost 25/30kg, DPD/DHL/GLS 31.5kg), 24-digit barcode auto-detection, dynamic weight caps, and 1-click tracking normalization.
  - `calculators/warsaw_inventory.ts`: Retained Warsaw apartment inventory, utility meter readings, key counts, and official Polish handover protocol generator.
  - `calculators/warsaw_rental_yield.ts`: Polish Ryczałt tax (8.5%/12.5%), net rental yield in EUR, and Effective Spanish Rent offset.
  - `calculators/valencia_rental_costs.ts`: LAU Art. 36 1m fianza + max 2m garantía adicional cap, Ley 12/2023 0€ tenant fees, 35% DTI formula, move-in runway.
  - `calculators/valencia_purchase_costs.ts`: Purchase taxes (10% ITP, IVA+AJD), notary, registry, gestoría, and mortgage amortization formulas.
  - `calculators/driving_transit_costs.ts`: DGT exemption checks and the labelled French expense-budget estimate. Obsolete Route A cost and waypoint helpers were removed in #41.8; active-route costs live in `route_costs.ts`.
  - `diagnostics/health.ts`: Storage engine detection, roundtrip query latency calculation, partner session TTL status, and 1-click JSON backup snapshot builder.
  - `export/master_dossier.ts`: Central relocation document binder coordinator across all statutory A4 printable dossiers.
  - `export/calendar_feed.ts` & `export/qr.ts`: RFC 5545 feed URL generation (`webcal://`), token verifier, and zero-dependency ISO/IEC 18004 QR code matrix/SVG generator.
- **A4 Print Engine**: Dedicated `@page { size: A4 portrait; margin: 12mm 15mm; }` stylesheet and `@media print` rules for browser PDF export (`window.print()`).
- **Offline & Live Feeds**: Service Worker offline caching (`/sw.js`), dynamic RFC 5545 `.ics` & `webcal://` calendar feed (with alarms), full-database backup snapshots at `/api/export/backup`, and Todoist CSV export endpoints.

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 20.19+ / 22.13+ / 24+
- `pnpm` 9.15.5 (pinned via `packageManager`; enable with `corepack enable`). pnpm 11+ ignores `package.json` `pnpm.overrides`, which carry security fixes — do not use it for this repo.

### 2. Run the Next.js TypeScript Command Center
```bash
# Install dependencies
pnpm install

# Seed the database with canonical relocation records
pnpm db:seed

# Start the dev server (serves on http://localhost:3000)
pnpm dev

# Run the Vitest suite
pnpm test

# Run the Playwright browser suite. It uses desktop Chromium and recreates a
# seeded `.e2e/properties.db` on every run; desktop plus focused mobile/offline coverage never use developer data or Turso.
# The same Chromium suite is required on pull requests.
pnpm test:e2e

# Fast validation: lint, Vitest, and production build. This command does not
# include Playwright.
pnpm verify

# Build production bundle
pnpm build
```

### 3. Login & Credentials
- Open: **`http://localhost:3000`** (redirects to `/login`)
- Configure `SESSION_SECRET`, `APP_PIN_PATRYK`, and `APP_PIN_MARLENA` in `.env.local` before starting the app.
- The sample PINs (`0070` and `7496`) are available only to the isolated automated test environment.

---

## 📁 Repository Structure

```
vlcHousing/
├── src/
│   ├── app/                        # Next.js App Router (pages, layout, actions, export API routes)
│   │   ├── actions.ts              # Server Actions for full-app CRUD mutations
│   │   ├── api/export/             # Dynamic RFC 5545 .ics & Todoist CSV endpoints
│   │   ├── login/                  # Mediterranean PIN authentication gate (Patryk / Marlena)
│   │   ├── globals.css             # Atelier styling & A4 @media print pagination rules
│   │   └── page.tsx                # Master Server Component
│   ├── components/                 # Master Suite UI components
│   │   ├── CommandCenterApp.tsx    # Root client orchestrator & navigation
│   │   ├── layout/                 # Top Header HUD, Partner Filter & Countdown
│   │   ├── timeline/               # Phased Stepper & Priority T-30 Tasks Table
│   │   ├── housing/                # Solvency Dossier Modal, Print View, Inquiry & Viewing Modals
│   │   ├── handover/               # Official Polish Handover Protocol A4 Print View
│   │   ├── maps/                   # Leaflet active-route & Valencia neighbourhood maps
│   │   └── workspaces/             # Modular workspaces (Housing, WarsawHandover, Cargo, Pet, RoadTrip, Runway)
│   ├── db/                         # Drizzle ORM schema, LibSQL client & seed script
│   └── lib/
│       ├── calculators/            # Pure TDD domain calculation engines
│       ├── i18n/                   # Universal Polish ⇄ English localization dictionary
│       ├── maps/                   # Active-route map projection & preserved district polygons
│       └── export/                 # RFC 5545 .ics & Todoist generators
├── data/
│   └── properties.db               # SQLite database file
├── docs/
│   ├── research/                   # Primary legal & logistics research reports
│   ├── agents/                     # Developer & agent guidelines
│   └── architecture-review-ponytail.md # Zero-bloat architectural review
├── CONTEXT.md                      # Canonical domain glossary
├── ROADMAP.md                      # Feature roadmap & completion tracker
├── QUICK_START.md                  # 5-minute onboarding guide
├── AGENTS.md                       # Architectural invariants & commands
└── vitest.config.ts                # Vitest configuration
```

---

## 📋 Research & Documentation Artifacts

- 📑 [Domain Glossary (CONTEXT.md)](CONTEXT.md)
- 🗺️ [Project Roadmap (ROADMAP.md)](ROADMAP.md)
- ⚡ [Quick Start Guide (QUICK_START.md)](QUICK_START.md)
- 📑 [Spanish Rental Regulations & Solvency Report](docs/research/spanish-rental-regulations.md)
- 📑 [EU Pet Transit Compliance Guide](docs/research/pet-transit-compliance.md)
- 📑 [Warsaw to Valencia Driving Route & DGT Guide](docs/research/warsaw-valencia-driving-route.md)
- 📑 [Architecture Review & Simplifications](docs/architecture-review-ponytail.md)


W4 close-out validation (2026-10-26): committed master `5829012` (#41.11 merged) ran `tsc --noEmit` exit 0, 1092 unit tests in 86 files, `pnpm build`/`pnpm verify` exit 0 and 61 desktop/mobile E2E tests passing on local Node 24.21.0 (CI runs Node 20.x and passed 3 of 3 checks on the PR #56 head); the Chrome DevTools pass is still open. Earlier W4 snapshot: 1072 unit tests in 80 files on `14e196c` and 58 E2E in the #41.6b PR (E2E not re-run for that docs sync). Earlier snapshots: W3 1006 unit tests in 74 files / 52 E2E; W2 903 unit tests in 66 files / 50 E2E; W1 696 unit tests / 49 E2E. Counts describe this delivery, not a permanent release threshold.
