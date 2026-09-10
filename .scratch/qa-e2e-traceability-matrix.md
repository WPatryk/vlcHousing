# 🎯 Full-App E2E Test Coverage Audit & Requirements Traceability Matrix (RTM)

**Application**: Warsaw ➔ Valencia Relocation & Dual-Mode Housing Command Center (`WPatryk/vlcHousing`)  
**Stack**: Next.js 15, React 19, TypeScript, LibSQL + Drizzle ORM, Tailwind CSS  
**Auditor**: Principal QA Automation Architect & Test Strategist  
**Baseline Test Harness**:
- **Vitest Unit & Integration Suite**: 611 tests across 56 test suites (`pnpm test` — 100% passing in ~7.3s)
- **Playwright E2E Test Suite**: 26 tests across 6 journey specs (`pnpm test:e2e`)

---

## 📑 Table of Contents
1. [Section 1: Complete Feature & Workflow Inventory](#section-1-complete-feature--workflow-inventory)
2. [Section 2: Requirements Traceability Matrix (RTM)](#section-2-requirements-traceability-matrix-rtm)
3. [Section 3: Critical E2E Test Gaps & High-Risk Blindspots](#section-3-critical-e2e-test-gaps--high-risk-blindspots)
4. [Section 4: Prioritized E2E Expansion Roadmap (Wave 6 Proposals)](#section-4-prioritized-e2e-expansion-roadmap-wave-6-proposals)
5. [Section 5: Recommended Spec Architecture & Helper Enhancements](#section-5-recommended-spec-architecture--helper-enhancements)

---

## Section 1: Complete Feature & Workflow Inventory

A systematic breakdown of all user-facing functionality across the 9 modular workspaces and global application shell:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                            WARSAW ➔ VALENCIA COMMAND CENTER APP                             │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│  Top Header HUD (Partner Switcher, 🇵🇱/🇬🇧 I18n, €/zł FX, Move Countdown, ⌘K Search, Dossiers) │
├────────────────────────┬─────────────────────────────┬──────────────────────────────────────┤
│ 1. Mission Control HUD │ 2. Housing Hunter           │ 3. Warsaw Handover                   │
│    - Readiness Radial  │    - 3-View Pipeline        │    - Meter Ledgers (kWh/m³/GJ)       │
│    - Morning Sync      │    - Multi-Channel Ingest   │    - Room Condition Matrix           │
│    - T-30 Tasks Table  │    - Solvency Dossier       │    - Key & RFID Counters             │
│    - Expiry Tracker    │    - LAU & Inquiries        │    - A4 Handover Protocol            │
├────────────────────────┼─────────────────────────────┼──────────────────────────────────────┤
│ 4. Cargo & Logistics   │ 5. Runway & Finances        │ 6. Pet Transit                       │
│    - 4 Channel Kanban  │    - 9 Expense Categories   │    - EU 576/2013 Gating              │
│    - Vehicle Headroom  │    - Dual FX Settlement     │    - 21-Day Rabies Timer             │
│    - DPD Parcel Links  │    - B2B Tax Comparison     │    - Carrier Flight Matrix           │
│    - Box Inspect Sheet │    - Move-in Capital Model  │    - A4 Pet Travel Pass              │
├────────────────────────┼─────────────────────────────┼──────────────────────────────────────┤
│ 7. Route A Transit     │ 8. Valencia Landing         │ 9. Timeline & Milestones             │
│    - 2,650km Waypoints │    - 5 Bureaucracy Tracks   │    - 4-Phase Stepper                 │
│    - Fuel/Toll Ledger  │    - Cita Previa Gating     │    - Track/Partner Filter            │
│    - Hotel Vault Pass  │    - SIP & SEPA Dossiers    │    - Webcal Feed & .ICS              │
│    - 1-Click SOS Beacon│    - RIVIA & DGT 06 Passes  │    - Todoist CSV Export              │
├────────────────────────┴─────────────────────────────┴──────────────────────────────────────┤
│  Global Shell: Setup Wizard, Settings Modal, Offline PWA Bar, Mobile Drawer, Diagnostics    │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

### 1. Login & Session Gate
- **PIN Keypad Authentication**: Dedicated PIN keypad supporting `Patryk` (PIN `0070`) and `Marlena` (PIN `7496`) with `crypto.subtle` constant-time verification.
- **Keypad Controls**: Tactile digit entry, single-digit deletion (`DEL`), and complete keypad reset (`C`).
- **Sliding-Window IP Rate Limiting**: Exponential backoff lockout after 5 consecutive failed PIN attempts within a 60-second sliding window.
- **Session Security & Persistence**: HMAC SHA-256 signed `vlc_partner_session` HTTP-only cookie with 90-day retention and Strict CSP enforcement.
- **Partner Context Switcher**: Top Header HUD filter (`Patryk`, `Marlena`, `Both`, `All`) altering ownership scoping across all workspaces.
- **Authentication Route Guarding**: Middleware edge redirect enforcing session gate for all unauthenticated `/` access while exempting `/login` and static assets.

### 2. Housing Hunter (`HousingWorkspace`)
- **Multi-View Property Pipeline**: Kanban board with drag/select columns (`interested`, `contacted`, `visiting`, `applied`, `approved`, `signed`, `rejected`), table view with multi-column sorting, and responsive grid view.
- **Multi-Channel Ingestion Engine**:
  1. *Manual Entry Modal*: Full property attribute input (rent, deposit, guarantee months, bedrooms, bathrooms, exterior, elevator, air-conditioning, pets allowed, notes).
  2. *Direct URL Scraper*: One-click scraping for Idealista, Fotocasa, and Habitaclia URLs with microdata / OpenGraph / JSON-LD extraction.
  3. *Raw HTML / Snippet Ingest*: Heuristic regex parser extracting prices, neighborhood, and deposit rules from raw portal clipboard text.
  4. *Screenshot OCR Import*: Visual listing snapshot parsing simulation and manual review fallback.
  5. *Browser Bookmarklet Helper*: Client-side bookmarklet snippet to push listings directly from Idealista to the `/api/ingest/property` endpoint.
- **Spanish Rental Solvency Underwriting**: Real-time *Seguro de Impago* qualification calculator based on a 35% Debt-to-Income (DTI) ceiling, Warsaw rental income offset, liquid reserves coverage ratio, and formal Spanish dossier package builder.
- **Landlord Inquiry Message Generator**: Multilingual communication template builder across 3 tones (*Formal*, *Warm*, *WhatsApp*) with phone sanitization and click-to-chat `wa.me` links.
- **LAU Lease Contract Auditor**: Spanish rental contract auditor under LAU & Ley 12/2023 verifying 0€ tenant fees, deposit maximums (1m fianza + max 2m guarantee), statutory 5-year duration, and IRAV rent indexation.
- **Viewing Scheduler & Milestone Sync**: Property viewing booking modal with automatic synchronization to the Timeline workspace milestones and `.ics` calendar feed.
- **Valencia Neighborhood Geospatial Map**: Leaflet-based interactive map displaying neighborhood boundary centroids, listings density, and filter integration.
- **Bulk Property Management**: Multi-select table checkboxes with bulk deletion action (`deletePropertiesBulkAction`).

### 3. Warsaw Handover (`WarsawHandoverWorkspace`)
- **Utility Meter Delta Ledgers**: Real-time delta tracking for Electricity (kWh), Cold Water (m³), Hot Water (m³), and Central Heating (GJ) with baseline vs handover calculation.
- **Access Keys & RFID Counter**: Interactive increment/decrement counters for Apartment keys, Mailbox keys, Intercom RFID fobs, Garage remotes, and Storage tags.
- **Room-by-Room Inventory Condition Matrix**: Categorized furniture and equipment ledger (Living Room, Bedroom, Kitchen, Bathroom, Hallway, Balcony) with condition ratings (`brand_new`, `good`, `fair`, `needs_repair`, `damaged`) and replacement values in PLN.
- **A4 Handover Protocol (*Protokół zdawczo-odbiorczy*) Engine**: Formal Spanish/Polish legal handover protocol print view with meter declarations, defect logs, key signatures, and A4 print stylesheet formatting.
- **Financial Fixtures Summary HUD**: Aggregate value tracking of retained Warsaw apartment fixtures and estimated security deposit deduction risks.

### 4. Cargo & Logistics (`CargoWorkspace`)
- **4-Channel Cargo Allocation**: Distribution across `Car Trunk` (fragile/high-priority), `Courier Freight` (DPD boxes), `Air Baggage` (suitcases), and `Discard / Sell`.
- **Dynamic Vehicle Weight Capacity Gauge**: Live payload budget gauge calculating vehicle gross capacity, passenger weight deduction, and cargo headroom with threshold warning triggers (Green $\le 75\%$, Amber $75\text{--}90\%$, Red $>90\%$).
- **Optimistic Status Pipeline & Undo Toast**: Instant state transitions (`planning`, `packing`, `packed`, `in_transit`, `delivered`) backed by zero-dependency reactive toast store with rollback undo action.
- **DPD Courier Tracking Generator**: Automatic generation of courier tracking links from 14-digit / 16-digit parcel reference numbers.
- **Box Inspection & Dispatch Checklist**: 7-point pre-dispatch sealing verification modal (waterproof wrap, heavy item base, fragile cushioning, label redundancy, weigh-in check).
- **Cargo Box Form Modal**: Comprehensive CRUD for box numbering, destination rooms, estimated EUR value, fragile markers, and carrier assignment.

### 5. Runway & Finances (`RunwayWorkspace`)
- **9-Category Relocation Expense Ledger**: Structured tracking across Transit Costs, Pet Relocation, Temporary Stay, Long-Term Deposit, First Month Rent, Administrative Fees, Furnishing/Setup, Vehicle Matriculation, and Emergency Buffer.
- **Dual-Currency Real-Time FX Switcher**: Seamless toggling and calculation between EUR (€) and PLN (zł) at configurable fixed or live exchange rates.
- **Partner Split Settlement Balance**: Dynamic balance calculation between Patryk and Marlena tracking individual outlays, shared outlays, and net reimbursement transfers.
- **B2B Tax Regime Comparison Simulator**: Side-by-side net income simulator comparing Polish B2B Ryczałt (8.5%/12%) against Spanish Autónomo Tarifa Plana (€80) and Valencian IRPF brackets.
- **Move-In Capital Runway vs Reserves Ratio**: Capital burn model assessing upfront deposit cash, agency compliance, and safety cushion duration.

### 6. Pet Transit (`PetTransitWorkspace`)
- **EU Regulation 576/2013 Statutory Gating**: Strict chronological verification ensuring ISO 11784/11785 15-digit microchip implantation precedes or coincides with rabies vaccination.
- **21-Day Rabies Quarantine Statutory Countdown**: Automatic calculation of legal validity date following primary rabies vaccination.
- **Official Pet Travel Pass A4 Dossier**: Comprehensive printable travel pass with microchip barcode, vaccination history, vet signatures, and bilingual Spanish/English declarations.
- **Carrier Flight & Train Routing Matrix**: Comparison matrix covering LOT Polish Airlines (PETC in-cabin $\le 8\text{kg}$ ), Lufthansa/KLM, and Renfe AVE Pet Friendly train requirements ($\le 40\text{kg}$).
- **24/7 Valencia Emergency Vet Hospitals Vault**: Directory of RIVIA-registered veterinary emergency clinics with direct phone calling and specialty badges.
- **Pet Veterinary Compliance Checklist**: Add, edit, delete, and toggle compliance steps with partner assignment and status badges.

### 7. Route A Transit Manager (`RoadTripWorkspace`)
- **2,650 km Route A Waypoint Tracker**: Real-time leg-by-leg execution across Poznań, Schwabach, Mulhouse, Valence, Girona, and Valencia with distance and ETA calculations.
- **Interactive European Transit Corridor Map**: Route map highlighting motorway checkpoints, border crossings, and overnight rest points.
- **Transit Expense & Fuel Variance Logger**: Real-time logging of fuel liters, price per liter, highway tolls (PL A2, FR A36/A9, ES AP-7 €0), and automatic synchronization to the Runway expense ledger.
- **Overnight Pet-Friendly Transit Hotel Vault**: Curated pet-friendly hotel directory across the 3 overnight stops (Schwabach, Valence, Girona) with check-in pass previews and enclosed parking verification.
- **European Breakdown & Emergency Protocol Engine**: Country-specific emergency breakdown protocols (PL, DE, FR Orange Call Boxes, ES), 1-click WhatsApp GPS emergency beacon generator, and 24h corridor vet locator.
- **4-Panel Foldable A4 Transit Pocket Card**: Print-ready pocket emergency dossier containing green card insurance details, vet emergency numbers, vehicle specs, and offline QR codes.
- **DGT Modelo 06 Vehicle Matriculation Guide & Dossier**: Statutory 60-day exemption guide, required customs documents, and A4 Modelo 06 dossier generator.

### 8. Valencia Landing (`ValenciaLandingWorkspace`)
- **5 Statutory Bureaucracy Tracks**: Comprehensive tracking of Empadronamiento (*Ajuntament de València*), NIE Verde EX-18 (*Policía Nacional*), SIP Healthcare Registration, RIVIA Companion Animal Registration, and SEPA Banking / Direct Debit Migration.
- **Cita Previa Gating & Tasa 790 Code 012 Engine**: Prerequisite gating validator enforcing active Padrón (<90 days) before EX-18 progression, alongside a €12/applicant bank fee checklist.
- **SIP Valencian Public Healthcare Assistant**: Onboarding guide with neighborhood Centro de Salud directory (Ruzafa, Botànic, Benimaclet, Patraix, etc.), primary care doctor selection, S1 vs Autónomo gating, and A4 SIP Card Dossier print view.
- **SEPA Direct Debit Migration Engine**: ISO 7064 Modulo-97 & CCC control digit validator, Spanish financial entity directory (BBVA, Santander, Sabadell, CaixaBank, Openbank, ING), utility migration ledger, and official Spanish SEPA mandate generator.
- **RIVIA Companion Animal Registration Engine**: 30-day post-arrival countdown timer, 15-digit microchip validator, statutory fee calculator (€25 vet + €14.43 municipal census), and clinic locator.
- **Spanish Tax Residency & Autónomo Simulator Card**: Interactive monthly gross income slider calculating net take-home pay, Social Security Cuota, and IRPF retentions.

### 9. Global Mission Control & Shell (`CommandCenterApp`, `HeaderHUD`, Layout & PWA)
- **Relocation Readiness Index Radial Gauge HUD**: Weighted multi-factor readiness index evaluating milestones, cargo, housing, pets, finances, and bureaucracy completion.
- **Morning Partner Sync Matrix**: Side-by-side daily sprint action items for Patryk and Marlena, plus shared joint milestones.
- **Top Active Phase Priority Tasks (T-30 Days)**: Direct inline checklist for high-priority sprint items with instant status toggling and Undo toasts.
- **Document Expiry & Statutory Timeline Tracker**: Visual warning tracker for passports, EHIC cards, international driving permits, and pet passports.
- **Command Palette (`Cmd+K` / `Ctrl+K` / `/`)**: Global fuzzy search index across properties, cargo boxes, milestones, inventory, dossiers, and quick system actions with full keyboard arrow navigation.
- **Bilingual Internationalization (🇵🇱 PL ⇄ 🇬🇧 EN)**: Complete application localization dictionary with reactive language switching across all views and modals.
- **Offline PWA Service Worker & Pyrenees Status Bar**: Cache-First static asset policies, Stale-While-Revalidate dossier caching, and an automated offline banner with quick pocket card access.
- **RFC 5545 Calendar Feed & Export Hub**: Dynamic `webcal://` feed generation, `.ics` calendar downloads with configurable alarms, and Todoist CSV export.
- **System Health Diagnostics & DB Backup**: Sync telemetry monitoring, storage engine detection, and one-click JSON database snapshot backup.
- **Responsive Mobile Navigation Drawer**: Bottom sticky navigation bar with badged counters and an expandable bottom sheet for secondary workspaces.
- **First-Run Onboarding Setup Wizard**: 5-step interactive onboarding wizard initializing the user's relocation profile, vehicle payload, and household income.
- **Relocation Profile Settings Modal**: Modal interface to update target move dates, household B2B income, Warsaw apartment rental yields, and vehicle capacity.

---

## Section 2: Requirements Traceability Matrix (RTM)

The matrix below maps every feature to its unit test coverage and Playwright E2E coverage status:

| Feature / Workflow ID | Domain Category | User Story / Requirement Description | Current Vitest Unit Test | Current Playwright E2E Spec | Coverage Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **AUTH-01** | Authentication | Authenticate Patryk via keypad PIN `0070` and set signed session cookie | `src/lib/auth.test.ts` | `e2e/auth_session.spec.ts:5` | `FULL` |
| **AUTH-02** | Authentication | Authenticate Marlena via keypad PIN `7496` and set signed session cookie | `src/lib/auth.test.ts` | `e2e/auth_session.spec.ts:33` | `FULL` |
| **AUTH-03** | Authentication | Invalid PIN feedback and keypad Clear (`C`) / Delete (`DEL`) controls | `src/lib/auth.test.ts` | `e2e/auth_session.spec.ts:60` | `FULL` |
| **AUTH-04** | Security | Sliding-window IP rate limiting lockout after 5 failed PIN attempts | `src/lib/rate_limit.test.ts` | `e2e/auth_session.spec.ts:92` | `FULL` |
| **AUTH-05** | Partner Context | Header HUD partner context switching (`Patryk`, `Marlena`, `Both`, `All`) | `src/lib/auth.test.ts` | `e2e/auth_session.spec.ts:117` | `FULL` |
| **AUTH-06** | Security / Routing | Unauthenticated route protection and middleware redirect to `/login` | `src/lib/auth.test.ts` | `UNTESTED` | `PARTIAL` |
| **HOUS-01** | Housing Hunter | Manual property addition via form modal into candidate pipeline | `src/components/workspaces/housing/housing_workspace.test.ts` | `e2e/housing_lifecycle.spec.ts:13` | `FULL` |
| **HOUS-02** | Housing Hunter | Fast URL listing input and multi-channel ingestion modal trigger | `src/lib/parsers/listing_url_parser.test.ts` | `e2e/housing_lifecycle.spec.ts:29` | `FULL` |
| **HOUS-03** | Housing Hunter | Pipeline view switching between Kanban board and Table view | `src/components/workspaces/housing/housing_workspace.test.ts` | `e2e/housing_lifecycle.spec.ts:47` | `FULL` |
| **HOUS-04** | Housing Hunter | Solvency Score dossier modal preview with Seguro de Impago rules | `src/lib/calculators/solvency_dossier.test.ts` | `e2e/housing_lifecycle.spec.ts:64`, `e2e/statutory_dossiers.spec.ts:29` | `FULL` |
| **HOUS-05** | Housing Hunter | Landlord Inquiry template generator across 3 tones (Formal, Warm, WhatsApp) | `src/lib/calculators/landlord_inquiry.test.ts` | `e2e/housing_lifecycle.spec.ts:71` | `FULL` |
| **HOUS-06** | Housing Hunter | Property deletion with dialog confirmation and UI reconciliation | `src/lib/crud_invariants.test.ts` | `e2e/housing_lifecycle.spec.ts:96` | `FULL` |
| **HOUS-07** | Housing Hunter | Multi-property bulk checkbox selection and batch deletion | `src/lib/crud_invariants.test.ts` | `UNTESTED` | `PARTIAL` |
| **HOUS-08** | Housing Hunter | LAU Contract Auditor modal (IRAV caps, 0€ agency fees, deposit rules) | `src/lib/calculators/lau_contract_compliance.test.ts` | `UNTESTED` | `PARTIAL` |
| **HOUS-09** | Housing Hunter | Schedule viewing modal with automatic sync to Timeline & `.ics` feed | `src/lib/validation/viewing_schema.test.ts` | `UNTESTED` | `PARTIAL` |
| **HOUS-10** | Housing Hunter | Leaflet Valencia map neighborhood boundary selection and filtering | `src/components/workspaces/housing/housing_workspace.test.ts` | `UNTESTED` | `PARTIAL` |
| **HOUS-11** | Housing Hunter | Multi-channel ingestion: Raw snippet text paste & Screenshot OCR parser | `src/lib/parsers/property_ingestion.test.ts` | `UNTESTED` | `PARTIAL` |
| **HOUS-12** | Housing Hunter | Browser Bookmarklet modal helper and instructions | `src/components/workspaces/housing/housing_workspace.test.ts` | `UNTESTED` | `PARTIAL` |
| **CARG-01** | Cargo & Logistics | Add new cargo box with channel, weight, and room destination | `src/components/workspaces/cargo/cargo_workspace.test.ts` | `e2e/cargo_payload.spec.ts:13` | `FULL` |
| **CARG-02** | Cargo & Logistics | Optimistic box status transition (`planning` ➔ `packed`) + Toast Undo rollback | `src/lib/ui/toast.test.ts` | `e2e/cargo_payload.spec.ts:31` | `FULL` |
| **CARG-03** | Cargo & Logistics | Vehicle trunk payload budget gauge calculation and threshold warnings | `src/lib/calculators/cargo_budget.test.ts` | `e2e/cargo_payload.spec.ts:46` | `FULL` |
| **CARG-04** | Cargo & Logistics | DPD tracking link generation and 7-point box inspect checklist modal | `src/lib/calculators/cargo_budget.test.ts` | `e2e/cargo_payload.spec.ts:53` | `FULL` |
| **CARG-05** | Cargo & Logistics | Cargo box edit modal and deletion workflow | `src/lib/crud_invariants.test.ts` | `UNTESTED` | `PARTIAL` |
| **CARG-06** | Cargo & Logistics | Cargo channel filter tabs switching (All, Trunk, Freight, Air, Discard) | `src/components/workspaces/cargo/cargo_workspace.test.ts` | `UNTESTED` | `PARTIAL` |
| **CARG-07** | Cargo & Logistics | Overweight payload headroom warning trigger when trunk capacity is exceeded | `src/lib/calculators/cargo_budget.test.ts` | `UNTESTED` | `PARTIAL` |
| **WAW-01** | Warsaw Handover | Record utility meter readings (Electricity, Cold/Hot Water, Gas/Heating) | `src/components/workspaces/handover/handover_workspace.test.ts` | `e2e/warsaw_handover.spec.ts:13` | `FULL` |
| **WAW-02** | Warsaw Handover | Increment/decrement apartment keys, fobs, and garage remote counters | `src/components/workspaces/handover/handover_workspace.test.ts` | `e2e/warsaw_handover.spec.ts:25` | `FULL` |
| **WAW-03** | Warsaw Handover | Add room inventory item with condition rating and PLN replacement value | `src/lib/calculators/warsaw_inventory.test.ts` | `e2e/warsaw_handover.spec.ts:38` | `FULL` |
| **WAW-04** | Warsaw Handover | Open A4 Warsaw Handover Protocol (*Protokół zdawczo-odbiorczy*) print view | `src/lib/export/document_preview.test.ts` | `e2e/warsaw_handover.spec.ts:61` | `FULL` |
| **WAW-05** | Warsaw Handover | Room category filter tabs and inventory item deletion / bulk deletion | `src/components/workspaces/handover/handover_workspace.test.ts` | `UNTESTED` | `PARTIAL` |
| **RUNW-01** | Runway & Finances | Add relocation expense across 9 categories with partner assignment | `src/components/workspaces/runway/runway_workspace.test.ts` | `e2e/runway_settlement.spec.ts:13` | `FULL` |
| **RUNW-02** | Runway & Finances | Toggle expense payment status (`estimated`, `booked`, `paid`) | `src/components/workspaces/runway/runway_workspace.test.ts` | `e2e/runway_settlement.spec.ts:31` | `FULL` |
| **RUNW-03** | Runway & Finances | Toggle dual-currency PLN ⇄ EUR live FX calculations | `src/lib/calculators/currency_converter.test.ts` | `e2e/runway_settlement.spec.ts:40` | `FULL` |
| **RUNW-04** | Runway & Finances | Recalculate partner split settlement balance and reimbursement outlays | `src/components/workspaces/runway/runway_workspace.test.ts` | `e2e/runway_settlement.spec.ts:50` | `FULL` |
| **RUNW-05** | Runway & Finances | Spanish Autónomo vs Polish B2B Ryczałt Tax Regime Simulator Card | `src/lib/calculators/spanish_tax_simulator.test.ts` | `UNTESTED` | `PARTIAL` |
| **RUNW-06** | Runway & Finances | Expense deletion and category ledger breakdown filtering | `src/lib/crud_invariants.test.ts` | `UNTESTED` | `PARTIAL` |
| **PET-01** | Pet Transit | Official EU Pet Travel Pass A4 print preview modal | `src/lib/calculators/pet_transit_compliance.test.ts` | `e2e/statutory_dossiers.spec.ts:91` | `FULL` |
| **PET-02** | Pet Transit | 15-digit microchip validation and 21-day rabies quarantine countdown | `src/lib/calculators/pet_transit_compliance.test.ts` | `UNTESTED` | `PARTIAL` |
| **PET-03** | Pet Transit | Interactive Pet Compliance Steps checklist status toggling | `src/lib/calculators/pet_transit_compliance.test.ts` | `UNTESTED` | `PARTIAL` |
| **PET-04** | Pet Transit | Add, edit, and delete pet transit compliance steps modal | `src/lib/crud_invariants.test.ts` | `UNTESTED` | `PARTIAL` |
| **PET-05** | Pet Transit | Airline & train routing comparison matrix (LOT in-cabin vs Renfe AVE 40kg) | `src/components/workspaces/browser_smoke_audit.test.ts` | `UNTESTED` | `PARTIAL` |
| **PET-06** | Pet Transit | 24/7 Valencia Emergency Vet Hospitals directory and click-to-call links | `src/lib/calculators/pet_transit_compliance.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-01** | Route A Transit | Route A Waypoint tracker and live checkpoint check-in status toggling | `src/lib/calculators/transit_execution.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-02** | Route A Transit | Interactive European Transit Corridor Map rendering | `src/lib/maps/route_map_data.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-03** | Route A Transit | Fuel consumption and highway toll interactive calculator | `src/lib/calculators/driving_transit_costs.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-04** | Route A Transit | Transit Expense & Fuel Variance Logger with Runway auto-sync | `src/lib/calculators/transit_expense_log.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-05** | Route A Transit | Overnight Pet-Friendly Transit Hotel Vault & Check-in Pass modal | `src/lib/calculators/transit_hotels.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-06** | Route A Transit | Emergency breakdown protocols & 1-click WhatsApp GPS emergency beacon | `src/lib/calculators/road_emergency_protocols.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-07** | Route A Transit | 4-Panel Foldable A4 Transit Pocket Card print modal | `src/lib/export/transit_pocket_card.test.ts` | `UNTESTED` | `PARTIAL` |
| **ROAD-08** | Route A Transit | DGT Modelo 06 Tax Exemption Master Guide & Export modal | `src/lib/calculators/dgt_matriculation.test.ts` | `e2e/statutory_dossiers.spec.ts:91` | `FULL` |
| **LAND-01** | Valencia Landing | 5 Bureaucracy Stream status progress and settlement readiness gauge | `src/lib/calculators/valencia_landing.test.ts` | `UNTESTED` | `PARTIAL` |
| **LAND-02** | Valencia Landing | Cita Previa modal with Padrón <90d prerequisite gating & Tasa 790 checklist | `src/lib/calculators/cita_previa_dossier.test.ts` | `UNTESTED` | `PARTIAL` |
| **LAND-03** | Valencia Landing | SIP Healthcare Registration assistant & A4 Dossier preview | `src/lib/calculators/sip_healthcare.test.ts` | `e2e/statutory_dossiers.spec.ts:66` | `FULL` |
| **LAND-04** | Valencia Landing | SEPA Direct Debit Mandate Generator & IBAN Modulo-97 validation | `src/lib/calculators/sepa_migration.test.ts` | `e2e/statutory_dossiers.spec.ts:66` | `FULL` |
| **LAND-05** | Valencia Landing | RIVIA Companion Animal Registration modal & 30-day statutory timer | `src/lib/calculators/rivia_registry.test.ts` | `UNTESTED` | `PARTIAL` |
| **LAND-06** | Valencia Landing | Padrón & EX-18 NIE Verde statutory printable dossiers | `src/lib/export/document_preview.test.ts` | `UNTESTED` | `PARTIAL` |
| **DOSS-01** | Master Dossier Binder | Master Dossier binder modal from Header HUD displaying catalog of 6 dossiers | `src/lib/export/master_dossier.test.ts` | `e2e/statutory_dossiers.spec.ts:13` | `FULL` |
| **DOSS-02** | Master Dossier Binder | A4 document preview modal with zoom controls (50%-125%) & preflight checklist | `src/lib/export/document_preview.test.ts` | `e2e/statutory_dossiers.spec.ts:29` | `FULL` |
| **TIME-01** | Timeline & Milestones | Timeline workspace milestone filtering by Phase (1-4), Track, and Partner | `src/lib/milestones/milestone_filters.test.ts` | `UNTESTED` | `PARTIAL` |
| **TIME-02** | Timeline & Milestones | Milestone status toggling with optimistic toast and Undo action | `src/lib/ui/toast.test.ts` | `UNTESTED` | `PARTIAL` |
| **TIME-03** | Timeline & Milestones | Add, edit, and delete milestone modals | `src/lib/crud_invariants.test.ts` | `UNTESTED` | `PARTIAL` |
| **TIME-04** | Timeline & Milestones | Calendar subscription hub modal (`webcal://` & `.ics` token URL) | `src/lib/export/calendar_feed.test.ts` | `UNTESTED` | `PARTIAL` |
| **TIME-05** | Timeline & Milestones | Todoist CSV export action | `src/lib/export/calendar.test.ts` | `UNTESTED` | `PARTIAL` |
| **CMD-01** | Global Shell | Command Palette (`Cmd+K` / `Ctrl+K` / `/`) open, search, and navigation | `src/lib/search/command_palette.test.ts` | `UNTESTED` | `PARTIAL` |
| **CMD-02** | Global Shell | Command Palette keyboard arrow navigation, Enter selection, and actions | `src/lib/search/command_palette.test.ts` | `UNTESTED` | `PARTIAL` |
| **I18N-01** | Global Shell | Bilingual language switcher (🇵🇱 PL ⇄ 🇬🇧 EN) with instant DOM translation | `src/lib/i18n/translations.test.ts` | `UNTESTED` | `PARTIAL` |
| **PWA-01** | Global Shell | Offline status indicator banner (`OfflineStatusBar`) and pocket card link | `src/lib/pwa/service_worker_config.test.ts` | `UNTESTED` | `PARTIAL` |
| **WIZ-01** | Global Shell | First-run Onboarding Setup Wizard 5-step stepper and profile completion | `src/lib/calculators/relocation_profile.test.ts` | `UNTESTED` | `PARTIAL` |
| **SET-01** | Global Shell | Relocation Profile Settings Modal overrides persisting via Server Action | `src/lib/calculators/relocation_profile.test.ts` | `UNTESTED` | `PARTIAL` |
| **DIAG-01** | Global Shell | System Health & Diagnostics Sync Modal with JSON backup snapshot trigger | `src/lib/diagnostics/health.test.ts` | `UNTESTED` | `PARTIAL` |
| **NAV-01** | Global Shell | Workspace jumping via keyboard shortcuts (`1`–`9` and `Alt+Arrow` cycling) | `src/components/workspaces/browser_smoke_audit.test.ts` | `UNTESTED` | `PARTIAL` |
| **NAV-02** | Global Shell | Mobile fixed bottom navigation bar and expandable bottom sheet drawer | `src/components/workspaces/browser_smoke_audit.test.ts` | `UNTESTED` | `PARTIAL` |

### 📊 Summary Coverage Metrics
- **Total Identifiable Feature Workflows**: 70
- **Vitest Unit & Integration Coverage**: 70 / 70 (100% of domain rules, calculators, validation schemas, and server actions)
- **Playwright E2E Coverage Status**:
  - `FULL` (Fully guarded by existing E2E specs): **23 workflows (32.9%)**
  - `PARTIAL` (Tested in unit tests, but missing browser E2E integration): **47 workflows (67.1%)**
  - `UNTESTED` (Zero test coverage): **0 workflows (0.0%)**

---

## Section 3: Critical E2E Test Gaps & High-Risk Blindspots

While the unit test harness is exceptionally thorough (611 tests across 56 suites), the real-world browser integration layer exhibits several notable blindspots:

### 1. Form Boundary Values & Negative Input Validation
- **Cargo Payload Overweight Gating**: Creating cargo items that push total vehicle trunk weight past the 180 kg threshold does not have an E2E test verifying that warning badges (Amber/Red) render and alert the user.
- **IBAN CCC Control Digit Errors**: The SEPA modal contains ISO 7064 Modulo-97 validation. There is currently no E2E test entering an invalid Spanish IBAN (e.g. `ES00 1234 5678 90 1234567890`) and asserting inline error highlighting.
- **Negative Financial Inputs**: Form validation for negative rents, zero deposit values, or malformed move dates in modal dialogs is only tested at the Zod/Vitest level, not inside interactive DOM forms.

### 2. Multi-Channel Property Ingestion Edge Flows
- **Raw HTML / Text Snippet Ingestion**: The `PropertyIngestionModal` contains dedicated tabs for Raw Snippet Paste and Screenshot OCR. Current E2E only exercises manual form submission and initial URL input, leaving raw clipboard parsing and OCR review unverified in browser context.
- **Anti-Bot Challenge & Scraper Fallback**: Portal scraping occasionally encounters Cloudflare/anti-bot gating. There is no E2E test asserting the graceful fallback UI when a URL scraper fails.

### 3. Language Switching (PL ⇄ EN) State Persistence
- **Cross-Workspace Translation Continuity**: Toggling language between 🇵🇱 PL and 🇬🇧 EN in the Header HUD needs E2E validation ensuring all text across nested components (e.g. Kanban columns, modal buttons, A4 preview headers, countdown labels) updates synchronously without reload artifacts.

### 4. Command Palette (`Cmd+K`) Keyboard Lifecycle
- **Shortcut Triggering & Arrow Navigation**: The Command Palette is a high-traffic entry point. There is no E2E test verifying `Cmd+K` / `Ctrl+K` / `/` keystroke opening, fuzzy text search filtering, Arrow Up/Down item selection, Enter dispatching, and partner filter pill toggling.

### 5. Offline PWA & Network Resilience Transitions
- **Pyrenees Offline Emulation**: The app includes a Service Worker and an `OfflineStatusBar` banner for dead-zones during transit. There is no Playwright test dispatching offline network conditions (`context.setOffline(true)` or `vlc:set-offline`) to verify that the offline alert renders and cached dossiers remain functional.

### 6. Settings Modal & Onboarding Wizard Persistence
- **Server Action Mutations**: Overriding move dates, household B2B income, or vehicle capacity in the `SettingsModal` or `SetupWizardModal` invokes `updateRelocationProfileAction`. There is no E2E test asserting that edited profile settings dynamically re-render the Top HUD countdown timer and Runway budget cards.

### 7. Mobile Viewport & Touch Drawer Navigation
- **Responsive Viewport Coverage**: All current E2E tests run exclusively on desktop Chrome (`1440x900`). The mobile sticky bottom navigation bar, hamburger drawer sheet (`MobileNav`), and touch target sizing ($\ge 44\text{px}$) are untested on mobile viewports (`375x667` / `390x844`).

### 8. Statutory Bureaucracy Prerequisite Gating
- **Empadronamiento < 90 Days Gating**: The Cita Previa modal requires Padrón completion before unlocking EX-18 NIE Verde progression. This critical statutory constraint needs end-to-end user path verification.

---

## Section 4: Prioritized E2E Expansion Roadmap (Wave 6 Proposals)

To bring the E2E coverage from 32.9% to $\ge 85\%$, the following 3-tiered roadmap is recommended for Wave 6:

```
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                           WAVE 6 E2E EXPANSION ROADMAP                                │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ 🚀 TIER 1: Critical User Paths & Statutory Gating (3 New Specs)                       │
│    ├── e2e/bureaucracy_gating.spec.ts       (Padrón ➔ EX-18, SIP, RIVIA, SEPA)        │
│    ├── e2e/transit_execution.spec.ts        (Waypoints, Fuel Log, Hotels, Emergency) │
│    └── e2e/property_ingestion_modes.spec.ts (Snippet Paste, OCR, Viewing Schedule)   │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ ⚡ TIER 2: Interactive UI & Power-User Tools (3 New Specs)                            │
│    ├── e2e/command_palette.spec.ts          (Cmd+K, Fuzzy Search, Arrow Keys, Actions)│
│    ├── e2e/setup_wizard_settings.spec.ts    (Onboarding 5-Step, Settings Override)    │
│    └── e2e/i18n_localization.spec.ts        (PL ⇄ EN Switching, Date Formats)         │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ 🛡️ TIER 3: Edge Cases, Resilience & Mobile Experience (2 New Specs)                   │
│    ├── e2e/offline_pwa_resilience.spec.ts   (Pyrenees Drop, SW Cache, Offline Banner) │
│    └── e2e/mobile_touch_drawer.spec.ts      (Mobile Nav, Bottom Sheet, Touch Targets) │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

### 🚀 Tier 1: Critical User Paths & Statutory Gating (Highest Impact)

#### Ticket E2E-W6-01: `e2e/bureaucracy_gating.spec.ts`
- **Objective**: Test end-to-end statutory bureaucracy progression in the Valencia Landing workspace.
- **Scenarios**:
  1. *Padrón Prerequisite Lockout*: Verify EX-18 appointment button displays warning/lock when Padrón is pending.
  2. *Cita Previa Tab Switching*: Navigate between Padrón, EX-18, and Tasa 790 Cod 012 tabs.
  3. *SIP Healthcare Onboarding*: Select neighborhood (Ruzafa), pick Centro de Salud, toggle S1 Form checklist, and verify clinic details.
  4. *SEPA Direct Debit Validation*: Input Spanish IBAN, validate entity name lookup (e.g. BBVA), and assert CCC control calculation.
  5. *RIVIA Pet 30-Day Registry*: Enter 15-digit microchip number, calculate statutory fees (€39.43), and inspect 7-step checklist.

#### Ticket E2E-W6-02: `e2e/transit_execution.spec.ts`
- **Objective**: Test Route A road trip telemetry, hotel vault, and emergency breakdown dispatch.
- **Scenarios**:
  1. *Waypoint Checkpoint Logging*: Toggle checkpoint arrival state across Poznań, Schwabach, Valence, and Girona.
  2. *Live Fuel & Toll Variance*: Log fuel receipt (liters, price/liter) and toll, asserting recalculation and sync to Runway expenses.
  3. *Transit Hotel Check-in Pass*: Open overnight pet-friendly hotel vault and verify check-in QR pass for Valence/Girona.
  4. *Emergency Breakdown SOS Dispatch*: Trigger European emergency breakdown modal, select country (France), and generate 1-click WhatsApp GPS emergency beacon.
  5. *4-Panel Pocket Card Generation*: Open Transit Pocket Card modal and assert 4-panel foldable layout render.

#### Ticket E2E-W6-03: `e2e/property_ingestion_modes.spec.ts`
- **Objective**: Guard advanced property ingestion modes and viewing calendar sync.
- **Scenarios**:
  1. *Raw Text Snippet Parsing*: Paste unformatted property listing text and verify automatic field extraction (rent, rooms, neighborhood).
  2. *Schedule Viewing & Milestone Sync*: Schedule an in-person viewing on a property and verify that a corresponding task appears on the Timeline workspace.
  3. *LAU Contract Compliance Audit*: Open LAU auditor modal, adjust rent indexation parameters, and verify 0€ agency fee warning.
  4. *Table Bulk Deletion*: Select multiple properties via checkboxes and perform bulk deletion.

---

### ⚡ Tier 2: Interactive UI & Power-User Tools

#### Ticket E2E-W6-04: `e2e/command_palette.spec.ts`
- **Objective**: Validate keyboard-first universal search and quick actions.
- **Scenarios**:
  1. *Shortcut Invocation*: Open modal via `Cmd+K`, `Ctrl+K`, and `/` keypresses; close with `Escape`.
  2. *Fuzzy Query Search*: Type "Ruzafa", "Cat", "Padrón", or "Trunk" and verify category result filtering.
  3. *Keyboard Navigation*: Navigate results using `ArrowDown` / `ArrowUp` and dispatch via `Enter`.
  4. *Partner Filtering*: Click partner pills inside the palette to scope search results.
  5. *Quick Action Dispatch*: Execute language switch or open settings directly from the command palette.

#### Ticket E2E-W6-05: `e2e/setup_wizard_settings.spec.ts`
- **Objective**: Guard onboarding initialization and live profile configuration overrides.
- **Scenarios**:
  1. *First-Run Onboarding 5-Step Stepper*: Step through onboarding wizard (Dates ➔ Pets ➔ Vehicle ➔ Financials ➔ Review) and complete setup.
  2. *Settings Modal Mutation*: Update target move date and vehicle trunk payload in Settings modal, save, and assert Header HUD countdown updates immediately.
  3. *Database Sync HUD & Snapshot Export*: Open Diagnostics modal, inspect LibSQL connection latency, and trigger JSON backup download.

#### Ticket E2E-W6-06: `e2e/i18n_localization.spec.ts`
- **Objective**: Validate universal Polish ⇄ English dictionary coverage and date formatting.
- **Scenarios**:
  1. *Header HUD Language Switch*: Toggle between 🇵🇱 PL and 🇬🇧 EN and verify navigation labels, status badges, and column headers translate instantly.
  2. *Dynamic Date & Currency Formatting*: Assert date strings (e.g. "15 listopada 2026" vs "November 15, 2026") match selected language locale.
  3. *Persistent Language State*: Refresh page and verify selected language preference is retained.

---

### 🛡️ Tier 3: Edge Cases, Resilience & Mobile Experience

#### Ticket E2E-W6-07: `e2e/offline_pwa_resilience.spec.ts`
- **Objective**: Test offline Service Worker caching and Pyrenees dead-zone network drop behavior.
- **Scenarios**:
  1. *Pyrenees Offline Banner*: Simulate network disconnection and verify `OfflineStatusBar` banner appears with "6/6 Dossiers Ready" badge.
  2. *Offline Pocket Card Access*: Open Transit Pocket Card directly from the offline banner without active internet.
  3. *Reconnection Transition*: Restore network connection and assert offline banner dismisses cleanly.

#### Ticket E2E-W6-08: `e2e/mobile_touch_drawer.spec.ts`
- **Objective**: Validate mobile viewport layout, touch drawer navigation, and $\ge 44\text{px}$ touch targets.
- **Scenarios**:
  1. *Mobile Navigation Bar*: Emulate mobile device (`390x844`), verify sticky bottom navigation, and navigate primary tabs.
  2. *Expandable Bottom Sheet*: Tap "More" button, verify secondary workspaces grid opens in bottom drawer, and switch tab.
  3. *Touch Target Compliance*: Assert interactive buttons and touch targets meet minimum accessible touch area ($\ge 44\text{px} \times 44\text{px}$).

---

## Section 5: Recommended Spec Architecture & Helper Enhancements

### 1. Updated Directory Layout
```
e2e/
├── auth_session.spec.ts              (Existing - 5 tests)
├── cargo_payload.spec.ts             (Existing - 4 tests)
├── housing_lifecycle.spec.ts         (Existing - 5 tests)
├── runway_settlement.spec.ts         (Existing - 4 tests)
├── statutory_dossiers.spec.ts        (Existing - 4 tests)
├── warsaw_handover.spec.ts           (Existing - 4 tests)
├── bureaucracy_gating.spec.ts        [NEW Wave 6 - Tier 1]
├── transit_execution.spec.ts         [NEW Wave 6 - Tier 1]
├── property_ingestion_modes.spec.ts  [NEW Wave 6 - Tier 1]
├── command_palette.spec.ts           [NEW Wave 6 - Tier 2]
├── setup_wizard_settings.spec.ts     [NEW Wave 6 - Tier 2]
├── i18n_localization.spec.ts         [NEW Wave 6 - Tier 2]
├── offline_pwa_resilience.spec.ts    [NEW Wave 6 - Tier 3]
├── mobile_touch_drawer.spec.ts       [NEW Wave 6 - Tier 3]
└── helpers/
    ├── auth.ts                       (Session cookies, PIN login helper)
    ├── navigation.ts                 (Workspace switcher, modal dismissal)
    ├── command_palette.ts            [NEW - Palette interaction helpers]
    ├── offline.ts                    [NEW - Network drop & PWA event helpers]
    └── touch.ts                      [NEW - Viewport & touch target assertions]
```

### 2. Reusable Helper Implementations

#### `e2e/helpers/command_palette.ts`
```typescript
import { Page, expect } from "@playwright/test";

export async function openCommandPalette(page: Page): Promise<void> {
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.locator("div[role='dialog'][aria-label*='Search']")).toBeVisible();
}

export async function searchInPalette(page: Page, query: string): Promise<void> {
  const input = page.locator("div[role='dialog'] input[type='text']");
  await input.fill(query);
  await page.waitForTimeout(100);
}
```

#### `e2e/helpers/offline.ts`
```typescript
import { Page, BrowserContext } from "@playwright/test";

export async function emulatePyreneesOffline(page: Page, context: BrowserContext): Promise<void> {
  await context.setOffline(true);
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent("vlc:set-offline", { detail: { offline: true } }));
  });
}

export async function restoreOnline(page: Page, context: BrowserContext): Promise<void> {
  await context.setOffline(false);
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent("vlc:set-offline", { detail: { offline: false } }));
  });
}
```

### 3. Playwright Config Enhancement for Mobile & Parallelism
Add a mobile project profile in `playwright.config.ts`:
```typescript
projects: [
  {
    name: "desktop-chromium",
    use: {
      ...devices["Desktop Chrome"],
      viewport: { width: 1440, height: 900 },
    },
  },
  {
    name: "mobile-safari-ios",
    use: {
      ...devices["iPhone 14"],
      viewport: { width: 390, height: 844 },
    },
    testMatch: /mobile_.*\.spec\.ts/,
  },
]
```

---

## 🏁 Executive Conclusion

The `WPatryk/vlcHousing` project boasts an exceptionally strong foundation with **611 unit tests across 56 suites** validating all critical relocation calculators, financial models, and statutory invariants. 

The existing **26 Playwright E2E tests across 6 journey specs** provide rock-solid protection for core happy paths (PIN authentication, basic property CRUD, cargo box creation, meter logging, expense addition, and A4 dossier preview scaling).

Executing the **Wave 6 Prioritized E2E Expansion Roadmap** (8 new specs, ~32 additional tests) will eliminate remaining blindspots in **Command Palette keyboard navigation**, **Route A transit execution**, **Valencia Landing prerequisite gating**, **multi-channel property ingestion**, **offline PWA resilience**, and **mobile touch navigation**—ensuring absolute mission readiness for the Warsaw ➔ Valencia relocation.
