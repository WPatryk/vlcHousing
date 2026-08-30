# 🇪🇸 Warsaw ➔ Valencia Relocation & Housing Command Center

A comprehensive, private digital command center for managing the end-to-end relocation from Warsaw to Valencia, Spain. Designed for **Patryk & Marlena** to orchestrate apartment hunting, moving logistics, pet transit, road-trip routes, Spanish bureaucracy, and financial runways.

---

## 🎯 Purpose & Core Capabilities

1. **🏠 Valencia Apartment Hunter (Dual-Mode: Rentals Primary & Purchase Evaluator)**
   - Track rental listings from Idealista, Fotocasa, Spotahome, and agencies.
   - Enforce Spanish Tenancy Law (**LAU Art. 36** & **Ley 12/2023**): statutory deposit caps (1 month *fianza* + max 2 months *garantía adicional*) and **0€ agency fees** to tenants.
   - Calculate *Seguro de Impago* tenant solvency scoring (the **30–35% DTI rule**) for foreign/remote contracts with sworn PIT translations.
   - Retain purchase evaluation & 10% ITP cost calculators for long-term property acquisition.

2. **📦 Multi-Channel Cargo & Packing Inventory**
   - Itemized catalog with channel allocations:
     - 🚗 **Car Trunk**: Fragile electronics, monitors, document safe box.
     - 🚚 **Courier / Freight Van**: Sealed boxes with courier package IDs (DPD/DHL/GLS) and direct tracking links.
     - 🏷️ **Sell / Donate in Warsaw**: Items listed on OLX / Allegro before leaving.
     - 🛒 **Buy in Valencia**: Large furniture budgeted for IKEA Valencia.
   - Box weight & volume gauges to avoid overloading vehicles or freight shipments.

3. **🏢 Warsaw Apartment Handover & Retained Inventory (*Protokół zdawczo-odbiorczy*)**
   - Room-by-room inventory helper (`Kitchen`, `Living Room`, `Bedroom`, `Bathroom`, `Hallway`, `Balcony`).
   - Condition health distribution (`Brand New`, `Good`, `Fair`, `Needs Repair`) with multi-select checkboxes and bulk deletion.
   - A4 Print-ready Tenant Handover Protocol generator with utility meter readings (Electricity kWh, Cold/Hot Water m³, Heating GJ), key handover counts, and signature blocks.

4. **📅 Phased Relocation Timeline & Calendar Sync**
   - Reverse-scheduled from your **Target Move Date** across 4 distinct phases:
     - **Phase 1: Warsaw Exit ($T-90$ Days)** — Lease termination, utility cancellations, document prep.
     - **Phase 2: Cargo & Rentals ($T-30$ Days — *Active Focus*)** — Apartment viewings, pet bookings, box sealing.
     - **Phase 3: Road & Pet Transit ($T-0$ Days)** — 2,650 km driving itinerary, flight departure, border crossings.
     - **Phase 4: Valencia Landing (Day 1–30 Post-Arrival)** — Empadronamiento, NIE/Certificado UE, Spanish bank, RIVIA pet register, DGT vehicle matriculation.
   - **Offline RFC 5545 `.ics` Calendar Feed**: 1-click download that imports all milestone events with alarms into Google Calendar, Apple Calendar, or Outlook.
   - **Todoist / Notion CSV Export**: 1-click template export for task managers.

5. **🐾 Pet Transit Dossier (Poland to Spain)**
   - EU Pet Passport, ISO 11784/11785 microchip, and 21-day rabies vaccination compliance tracking.
   - Pre-flight clinical vet check (24–48h pre-departure).
   - LOT Polish Airlines in-cabin PETC (8 kg) + Renfe AVE *Pet Friendly* train routing (WAW ➔ MAD ➔ VLC).
   - Valencia municipal pet registration in RIVIA database + compulsory civil liability insurance under *Ley 7/2023 de Bienestar Animal*.

6. **🚗 Road Trip Itinerary & Spanish Vehicle Legalization**
   - 2,650 km Route A waypoint schedule (Warsaw ➔ Nuremberg ➔ Valence ➔ Girona ➔ Valencia) with secure, monitored overnight hotel garages.
   - Toll transponder guidance (Bip&Go / Fulli Nomade+ for non-stop French & Spanish toll lanes).
   - DGT vehicle matriculation master guide: 100% exemption from the *Impuesto de Matriculación* (IEDMT - Modelo 06) if applied within 60 days of *Empadronamiento*.

7. **👥 Partner Collaboration (Patryk & Marlena)**
   - Granular ownership tags on every task, cargo box, document, and rental viewing: `👤 Patryk`, `👩 Marlena`, `👥 Both`.
   - Global header filter to view personalized task queues.

8. **💶 Relocation Runway & Monthly Living Budget**
   - One-time transition cashflow (fuel/tolls/hotels, freight shipping, move-in deposits, furnishing buffer, DGT fees).
   - Monthly cost comparison: Warsaw actual spend (PLN/EUR) vs Valencia projected living budget.

---

## 🏗️ Architecture & Tech Stack

- **Frontend & Server**: Next.js 15 (App Router + React 19) with Server Components and Server Actions.
- **Maps & Cartography**: Leaflet 1.9 + OpenStreetMap & Esri Dark Canvas with georeferenced district boundaries.
- **Styling**: Tailwind CSS + Lucide Icons (`lucide-react`) with dark slate cockpit theme.
- **Database**: SQLite3 (`data/properties.db`) with `@libsql/client` + Drizzle ORM schema & relations.
- **Domain Calculators & TDD**: Pure TypeScript domain modules verified with **Vitest**:
  - `valencia_rental_costs.ts`: LAU Art. 36 1m fianza + max 2m garantía adicional cap, Ley 12/2023 0€ tenant fees, 30-35% DTI seguro de impago solvency formula, move-in runway.
  - `warsaw_rental_yield.ts`: Polish *najem prywatny* 8.5%/12.5% Ryczałt tax, Warsaw Net Rental Yield (PLN ➔ EUR), Effective Spanish Rent offset, multi-partner income aggregation, and live *Seguro de Impago* solvency scoring.
  - `valencia_purchase_costs.ts`: Purchase taxes (10% ITP, IVA+AJD), notary, registry, gestoría, mortgage amortization formulas.
  - `driving_transit_costs.ts`: Route A 2,650 km fuel consumption model, tolls, transit hotels, and DGT Modelo 06 100% tax exemption rules.
  - `warsaw_inventory.ts`: Retained Warsaw fixtures/furniture grouping, condition categorization, and official Polish tenant handover protocol generator.
- **UI Archetype Switcher & Tokens**: Interactive prototype switcher (`?variant=A|B|C` or `Alt + ←/→`) exploring Executive Hub, Warm Editorial Atelier, and Journey Canvas layouts.
- **Offline Feeds**: Dynamic RFC 5545 `.ics` calendar generator (with alarms) and Todoist CSV export endpoints.
- **Shared Access & Cloud Architecture**: [Shared Access, Mobile & Cloud Deployment Architecture](docs/shared-access-and-deployment-architecture.md).

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 20+ / 24+
- `pnpm` (v11+)

### 2. Run the Next.js TypeScript Command Center
```bash
# Install dependencies
pnpm install

# Seed the database with canonical relocation records
pnpm db:seed

# Start the dev server (serves on http://localhost:3000)
pnpm dev

# Run Vitest unit test suite (55/55 passing across 10 suites)
pnpm test

# Build production bundle
pnpm build
```

### 3. Open in Browser
- **Live Command Center**: `http://localhost:3000`
- **Interactive UI Archetypes**: `http://localhost:3000?variant=A` (or press `Alt + ← / →`)
- **Dynamic Calendar Feed**: `http://localhost:3000/api/export/calendar?partner=Patryk`
- **Todoist CSV Export**: `http://localhost:3000/api/export/todoist?partner=Marlena`

---

## 📁 Repository Structure

```
vlcHousing/
├── src/
│   ├── app/                        # Next.js App Router (pages, layout, actions, export API routes)
│   │   ├── actions.ts              # Server Actions for mutations
│   │   ├── api/export/             # Dynamic RFC 5545 .ics & Todoist CSV endpoints
│   │   ├── globals.css             # Tailwind dark-slate & glassmorphism design system
│   │   └── page.tsx                # Master Server Component
│   ├── components/                 # Hybrid Master Suite UI components
│   │   ├── CommandCenterApp.tsx    # Root client orchestrator & navigation
│   │   ├── layout/                 # Top Header HUD, Partner Filter & Countdown
│   │   ├── timeline/               # Phased Stepper & Priority T-30 Tasks Table
│   │   ├── prototype/              # Floating UI archetype selector (Alt+Arrow navigation)
│   │   ├── variants/               # Archetype variants (Linear Precision, Editorial, Journey Canvas)
│   │   └── workspaces/             # Modular workspaces (Housing, WarsawHandover, Cargo, Pet, RoadTrip, Runway)
│   ├── db/                         # Drizzle ORM schema, LibSQL client & seed script
│   └── lib/
│       ├── calculators/            # TDD domain calculation engines
│       └── export/                 # RFC 5545 .ics & Todoist generators
├── data/
│   └── properties.db               # SQLite database file
├── docs/
│   ├── research/                   # Primary legal & logistics research reports
│   ├── agents/                     # Developer & agent guidelines
│   ├── shared-access-and-deployment-architecture.md # Cloud Turso + Vercel deployment spec
│   ├── deploy-ready-implementation-plan.md          # 8-ticket execution roadmap
│   └── architecture-review-ponytail.md              # Zero-bloat architectural review
├── CONTEXT.md                      # Canonical domain glossary
├── AGENTS.md                       # Architectural invariants & commands
└── vitest.config.ts                # Vitest configuration
```

---

## 📋 Research & Documentation Artifacts

- 📑 [Shared Access, Mobile & Cloud Deployment Architecture](docs/shared-access-and-deployment-architecture.md)
- 📑 [Deploy-Ready 8-Ticket Implementation Plan](docs/deploy-ready-implementation-plan.md)
- 📑 [Architecture Review & Simplifications](docs/architecture-review-ponytail.md)
- 📑 [Spanish Rental Regulations & Solvency Report](docs/research/spanish-rental-regulations.md)
- 📑 [EU Pet Transit Compliance Guide](docs/research/pet-transit-compliance.md)
- 📑 [Warsaw to Valencia Driving Route & DGT Guide](docs/research/warsaw-valencia-driving-route.md)
- 📑 [Domain Glossary (CONTEXT.md)](CONTEXT.md)
- 🗺️ [Project Roadmap (ROADMAP.md)](ROADMAP.md)

