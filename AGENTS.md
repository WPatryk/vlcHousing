# Agent Instructions

Warsaw ➔ Valencia Relocation & Dual-Mode Housing Assistant.

## Commands

- **TypeScript App (Next.js)**:
  - **Dev Server**: `pnpm dev` (serves on `http://localhost:3000`)
  - **Build App**: `pnpm build`
  - **Run Tests (`vitest`)**: `pnpm test`
  - **Run E2E Tests (`playwright`)**: `pnpm test:e2e` (desktop Chromium plus one iPhone-class mobile/offline journey; each run recreates and seeds `.e2e/properties.db`). It never uses `data/properties.db` or Turso and is required on pull requests.
  - **Fast Validation**: `pnpm verify` (lint + test + build; does not include Playwright yet)
  - **Seed SQLite DB**: `pnpm db:seed`
- **Legacy Python Services (Optional)**:
  - **Run app**: `.\venv\Scripts\python.exe app.py` (serves on `http://localhost:5000`)
  - **Seed SQLite DB**: `pnpm db:seed`
- **Legacy Python Services (Optional)**:
  - **Run app**: `.\venv\Scripts\python.exe app.py` (serves on `http://localhost:5000`)
  - **Verify DB & schema**: `.\venv\Scripts\python.exe test_db.py`

## Architecture & Invariants

- **Database**: Dual-mode LibSQL database architecture connecting to local SQLite (`data/properties.db`) or remote Turso Cloud (AWS EU-West) via LibSQL + Drizzle ORM (`src/db/schema.ts`, `src/db/index.ts`). Startup runs only idempotent additive migrations (`CREATE TABLE IF NOT EXISTS`, add missing columns, default `trip_plan` row) on every environment including Turso; data-rewriting steps (legacy fixture purge, sample-milestone replacement, `move_date` mirror sync) run on local SQLite only (`shouldRunDestructiveMigrations()`) and reach production only through the approved step in `docs/deployment-runbook.md`.
- **Database modules (outside `src/lib/`)**: `src/db/trip_persistence.ts` (bootstrap, read, Phase 3 milestone generation from the plan) and `src/db/trip_migration.ts` (exact-signature legacy fixture purge, local SQLite only).
- **Domain Calculations & Diagnostics**: Keep financial, tax, legal, and telemetry formulas strictly isolated inside `src/lib/`:
  - `routes/route_catalog.ts`, `route_types.ts`, `route_geometry.ts`, `route_facts.ts`: Sourced offline Route Catalog for R1/R1B/R2/R3 and S8/A4 or A2 entry legs; Hermsdorfer Kreuz composition, typed invalid-selection errors, derived cumulative kilometres, approximate overnight town candidates, national petrol defaults, toll provenance and seasonal rules. Unknown toll amounts use NaN and must be rejected by money consumers; French route totals are not verified quotes. See `docs/research/route-alternatives-2026.md`.
  - `calculators/trip_planner.ts` (+ `trip_planner_input.ts`, `trip_planner_warnings.ts`, `trip_planner_time.ts`, types in `trip_planner_types.ts`): pure day/block scheduler. Exactly two of {departureAt, arrivalAt, days} are pinned (a third must agree, else `TripPlanError`); anchors and positions must be real calendar instants with an offset; the route must be a connected chain with finite positive distances and speeds (NaN toll prices are allowed). Preferred 4h blocks first, stretched to 5h only when needed (`BLOCK_STRETCHED`), 10h wheel cap (`DAILY_CAP_EXCEEDED`); nights come from a bounded nearest-first search over overnight candidates that backtracks when a choice leaves no feasible continuation (vehicle height margin 0.05 m, unknown garage heights kept); with arrival + days the final day may start before 07:00 to make the pin; locked stays are fixed waypoints (`LOCKED_STAY_UNREACHABLE`), repeated nights at one hotel are zero-driving days; re-plan from `position`; dated seasonal rules apply by the local dates on which the segment is actually driven, weather rules are informational, unverified facts are never certified compliant; optional daylight provider. No clock, I/O or randomness. Night numbering: `lockedStays[].nightIndex` counts nights of the whole trip.
  - `calculators/trip_settings.ts`: Zod trip settings, `computeSavedTrip` (calls the engine with only the selected pinned pair), and anchor helpers `getTripDeparture` / `getTripArrival` / `getNextTripAnchor`. With departure + arrival pinned, arrival is a target/deadline: the engine uses the minimum number of days and the stored scheduled arrival and `slack_minutes` are kept separately from the target.
  - `actions/trip_validation.ts` (server-side validation of trip settings, stays and check-ins) and `src/lib/TripAnchorContext.tsx` (client departure/arrival anchors for the header countdown and date consumers). `relocation_profile.moveDate` is a deprecated arrival mirror kept in sync by `updateRelocationProfileAction`, `saveSetupCoreAction` and `saveTripSettingsAction`; new code reads the anchor helpers.
  - `calculators/currency_converter.ts`: Multi-Regime Polish B2B income engine (Ryczałt 8.5%–17% with 3-tiered health contributions, Podatek liniowy 19%, Skala podatkowa 12%/32% with 30,000 PLN tax-free amount, deductible business costs, ZUS social tiers), PLN ⇄ EUR dual-currency converter, and aggregated household runway/solvency simulator.
  - `calculators/relocation_runway.ts`: Relocation capital runway & multi-partner expense settlement calculator, custom split ratio allocation (0%–100%), income-proportional rebalancing, and category summary ledgers.
  - `calculators/relocation_profile.ts`: Centralized relocation profile configuration engine, dynamic countdown timer, household B2B income aggregation, Warsaw rental surplus offset, vehicle payload headroom calculation, and input validation.
  - `calculators/sip_healthcare.ts`: Valencian public healthcare (*Conselleria de Sanitat Universal i Salut Pública*) onboarding assistant, neighborhood Centro de Salud & PAC directory (Ruzafa, Botànic, Benimaclet, Pla del Real, Camins al Grau, Patraix), primary care doctor (*Médico de Cabecera*) finder, prerequisite gating validator (<90d Empadronamiento), S1 Form vs Alta Autónomo entitlement checklists, and A4 printable SIP Card Dossier.
  - `calculators/sepa_migration.ts`: Spanish Banking & SEPA Direct Debit Migration engine, ISO 7064 Modulo-97 & CCC control digit validator, Spanish financial entity directory (BBVA, Santander, Sabadell, CaixaBank, Openbank, ING, Caixa Popular), utility migration cost aggregator, and official Spanish SEPA Direct Debit Mandate (*Orden de Domiciliación de Adeudo Directo SEPA*) generator.
  - `calculators/rivia_registry.ts`: RIVIA companion animal registration engine under Valencian *Ley 2/2023*, 30-day statutory countdown timer, 15-digit ISO microchip validator, fee calculator (€25 vet + €14.43 municipal census), 7-step administrative checklist, and central Valencia veterinary clinic directory.
  - `rate_limit.ts`: Sliding-window in-memory IP attempt throttling on `/login` and server actions (max 5 failed PIN attempts per 60s window with exponential backoff lockout).
  - `calculators/cita_previa_dossier.ts`: Cita Previa assistant, Empadronamiento (Ajuntament de València) & NIE Verde EX-18 (Policía Nacional) prerequisite gating validator, Tasa 790 Código 012 (€12/applicant) fee & bank payment checklist, and statutory timeline countdown timers.
  - `pwa/service_worker_config.ts`: Service Worker & Pyrenees offline PWA cache bucket partitioning (`vlc-static-v1`, `vlc-dossiers-v1`, `vlc-tiles-v1`), Cache-First static asset policies, and Stale-While-Revalidate dossier/map tile caches.
  - `parsers/property_ingestion.ts`: Multi-channel listing extraction engine (Schema.org JSON-LD, OpenGraph microdata, multimodal text regex heuristics, Leaflet centroid resolution, anti-bot challenge detection, LAU deposit normalization).
  - `calculators/transit_expense_log.ts`: Fuel/toll receipt variance and driving-stint telemetry; default remaining-distance/ETA calculations read the Route Catalog total. Sample receipts and stints were removed in #41.3 (fixtures live only under `src/tests/fixtures`); the fixed €662.33 legacy runway stays until #41.4 and checkpoint rewiring is owned by #41.5/#41.6.
  - `calculators/transit_hotels.ts`: Hotel types (including the stored parking height limit), vault budget (`calculateHotelVaultBudget`), navigation deep links, check-in passes and booking-reference updates; it does no vehicle-height filtering (clearance filtering is the planner's, `trip_planner.ts`, 0.05 m margin). No seeded hotels or booking references (overnight stays are user data in `trip_overnight_stays`, #41.3); the configurable stay workspace with measured vehicle-height checks is PLANNED (#41.6). Household pet services stay available; animals are not riding in the car.
  - `calculators/road_emergency_protocols.ts`: European corridor breakdown protocol engine (PL, DE, FR, ES), French Orange Call Box rules, 1-click WhatsApp GPS emergency beacon builder, critical symptom triage, and 24h corridor vet locator.
  - `export/transit_pocket_card.ts`: 4-panel foldable pocket-size A4 emergency pass with green card insurance, microchip IDs, toll badges, and offline PWA cache.
  - `calculators/solvency_dossier.ts`: Spanish Tenant Solvency & *Seguro de Impago* underwriting formulas, 35% DTI ceiling, Warsaw rental yield offset, liquid reserves coverage ratio, and formal Spanish dossier package generator.
  - `calculators/lau_contract_compliance.ts`: Spanish rental contract clause compliance auditor under LAU & Ley 12/2023 (0€ tenant fee, deposit caps, statutory duration, IRAV rent indexation, Spanish counter-texts).
  - `calculators/spanish_tax_simulator.ts`: Spanish tax residency & income simulator (Autónomo Tarifa Plana €80 vs Valencian IRPF brackets vs Polish B2B Ryczałt vs Beckham Law 24% flat + 183-day DTT rules).
  - `calculators/transit_checklist.ts`: European cross-border vehicle emergency equipment checklist & pet travel rest intervals (every 3.5h / ≤350 km).
  - `calculators/landlord_inquiry.ts`: Spanish landlord contact message generator across 3 tones (*Formal*, *Warm*, *WhatsApp*), phone sanitizer, and click-to-chat URL builder.
  - `calculators/cargo_budget.ts`: Vehicle trunk payload capacity budgeting, multi-carrier courier budgeting (InPost 25/30kg, DPD/DHL/GLS 31.5kg), 24-digit barcode auto-detection, dynamic weight caps, and 1-click tracking normalization.
  - `calculators/valencia_rental_costs.ts`: Spanish LAU & Ley 12/2023 rules (1m fianza + max 2m garantía adicional cap, 0€ tenant agency fees, 30-35% DTI seguro de impago solvency formulas, move-in capital runway).
  - `calculators/warsaw_rental_yield.ts`: Polish *najem prywatny* 8.5%/12.5% Ryczałt tax, Warsaw Net Rental Yield (PLN ➔ EUR), Effective Spanish Rent offset, multi-partner income aggregation, and live *Seguro de Impago* solvency scoring.
  - `calculators/valencia_purchase_costs.ts`: Purchase taxes (10% ITP, IVA+AJD), notary, registry, gestoría, mortgage amortization formulas.
  - `calculators/driving_transit_costs.ts`: Uses the default Route Catalog distance for the legacy fuel budget and retains the existing fixed toll/hotel/badge assumptions and DGT Modelo 06 exemption checks. Active-route costs and itinerary generation belong to later Wave 8 tickets.
  - `calculators/warsaw_inventory.ts`: Retained Warsaw apartment fixtures/furniture grouping, condition categorization, utility meter reading structures, key counts, and official Polish tenant handover protocol (*Protokół zdawczo-odbiorczy*) generator.
  - `diagnostics/health.ts`: Storage engine detection, roundtrip latency calculation, partner session TTL status, and one-click JSON backup snapshot builder.
  - `export/document_preview_helpers.ts`: Authentic A4 document viewport scaling (50%, 75%, 100%, 125%, Fit-to-Width), zoom step state machine, and statutory pre-flight data completeness validation across all relocation dossiers.
  - `export/master_dossier.ts`: Central relocation document binder coordinator across all statutory A4 printable dossiers.
  - `export/calendar_feed.ts` & `export/qr.ts`: RFC 5545 feed URL generation (`webcal://`), token verifier, and zero-dependency ISO/IEC 18004 QR code matrix/SVG generator.
  - `ui/toast_store.ts`: Zero-dependency reactive subscription store for optimistic notifications, auto-dismiss timers, queue caps, and custom action callbacks.
  - `actions/safe_action.ts`: Standardized type-safe Zod Server Action pipeline wrapper returning `{ success: true, data } | { success: false, error, fieldErrors }`.
  - `tests/fixtures/factories.ts`: Centralized typed mock entity factories for properties, boxes, expenses, tasks, profiles, and handover items.
- **Authentication & Partner Ownership**: Constant-time PIN verification (`crypto.subtle` SHA-256 length normalization) and sliding-window IP rate limiting with an HMAC SHA-256 signed `vlc_partner_session` cookie. Non-test environments require `SESSION_SECRET`, `APP_PIN_PATRYK`, and `APP_PIN_MARLENA`; the E2E server supplies deterministic test-only values. Ownership tags are `Patryk`, `Marlena`, and `Both`.
- **Security Headers & CSP Perimeter**: Enterprise security response headers in `next.config.ts` and `src/middleware.ts` (`Strict-Transport-Security` with HSTS preload, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`), with a strict Content Security Policy allowing Next.js runtime scripts/styles, OpenStreetMap / CartoDB map tiles, and PWA service worker `/sw.js` whitelist.
- **CI/CD Workflow Conventions**: Automated GitHub Actions pipeline (`.github/workflows/ci.yml`) triggering on pull requests and pushes to `master` under Node.js 20.x and pnpm 9 with store caching. It runs ESLint, Vitest, the isolated Chromium Playwright suite, dependency audit, and production compilation; failure artifacts retain Playwright diagnostics.
- **Universal Localization**: Bilingual Polish ⇄ English dictionary in `src/lib/i18n/translations.ts`.
- **A4 Print Engine**: Dedicated `@page { size: A4 portrait; margin: 12mm 15mm; }` stylesheet and `@media print` rules for browser PDF export (`window.print()`).
- **Offline & Live Feeds**: Service Worker offline caching (`/sw.js`), dynamic RFC 5545 `.ics` & `webcal://` calendar generator (with alarms) at `/api/export/calendar`, database backup snapshots at `/api/export/backup`, and Todoist CSV export at `/api/export/todoist`.
- **UI Architecture & Standalone PWA**: Hybrid Master Command Center (Top Overview HUD + Active Phase T-30 Tasks + Categorized Dual-Group Workspace Navigation + Modular Workspace Cards) styled in the Mediterranean Valencia Atelier palette (`#FAF8F5`, `#EA580C`) with $\ge 44\text{px}$ touch targets, standalone PWA manifest, and responsive mobile navigation drawer.

## Agent Skills for Implementation

- **`/execute-ticket`**: End-to-end execution of a single roadmap ticket with gated reviews, TDD, live Chrome DevTools MCP browser UI verification, and master branch merging.
- **`/execute-plan`**: Autonomous sequential execution of multi-ticket plans (branching, CC review, verification, master merging).
- **`/execute-parallel`**: Concurrent execution of up to 5 independent roadmap tickets in isolated worktrees with atomic dispatch, TDD gating, DevTools MCP verification, and sequential master merging.
- **`/tdd`**: Test-driven development for rental solvency calculations, move-in runway formulas, and `.ics` event generation.
- **`/codebase-design`**: Maintain deep modular interfaces between Next.js Server Components, domain calculators, and SQLite persistence.
- **`/domain-modeling`**: Consult and update `CONTEXT.md` whenever terms evolve.

## Issue Tracker

GitHub Issues on `WPatryk/vlcHousing`. See `docs/agents/issue-tracker.md`.
- **Triage labels**: See `docs/agents/triage-labels.md`.
- **Domain docs**: See `docs/agents/domain.md` and `CONTEXT.md`.



## Adaptive trip planning (W1–W2, 2026-10-25)

Catalog distance (W1) and the pure planner engine plus persisted departure/arrival anchors (W2: #41.2, #41.3) are current. Application date defaults now come from `trip_plan` (seed: arrival 2026-11-06 15:00 Europe/Madrid, 4 days, derived departure 2026-11-03 07:00); header countdown targets departure until it passes, then arrival; Warsaw items, handover, pet departure and travel-document validity follow departure; Spain items follow arrival. Planner settings UI, route-aware costs, live check-ins, re-plan options and map rewires remain PLANNED (#41.4–#41.8, #41.10). Keep household pet data; #41.9 is deferred pending a revised Gate 1 (pets exist, no animals ride in the car). Validation: W1 696 unit / 49 E2E; W2 master 903 unit tests in 66 files and 50 E2E (PR #42 evidence). For route data or prices, read `docs/research/route-alternatives-2026.md`; unknown toll amounts must stay incomplete, never zero.
