# 🏛️ Warsaw ➔ Valencia Relocation Assistant: Complete Codebase Breakdown & UX / DX / AX Elevation Blueprint
> **Superseded 2026-10-25 (hotel vault only):** The legacy hotel-vault observations are replaced by [#41.6d saved overnight stays and live verification](../.scratch/roadmap-trip-planner/evidence/41-6d/real-run.md). Other workspace rewires remain with their assigned sub-tickets.
> **Historical snapshot:** Inventory and test counts below describe the original analysis. For the 2026-10-25 W1 delivery, see [the current wave summary](../.scratch/roadmap-trip-planner/evidence/W1/summary.html); it records 696 unit tests and 49 E2E tests. For the W2 delivery (planner engine and trip persistence, 2026-10-25), see [the W2 summary](../.scratch/roadmap-trip-planner/evidence/W2/summary.html): 903 unit tests in 66 files and 50 E2E tests. For the W3 delivery (route costs, live position and check-ins, daylight provider, roof box cargo; 2026-10-25), see [the W3 summary](../.scratch/roadmap-trip-planner/evidence/W3/summary.html): master runs 1006 unit tests in 74 files, with the new comparison, settings and check-in components unmounted until #41.6. Route research is in [Route alternatives 2026](research/route-alternatives-2026.md).


Comprehensive architectural evaluation and non-breaking enhancement blueprint for the **Warsaw ➔ Valencia Relocation & Housing Assistant** (`vlcHousing`).

---

## 1. Executive Summary & Codebase Health

The **vlcHousing Command Center** is an end-to-end relocation management platform built for **Patryk & Marlena** to manage their move from Warsaw to Valencia (target arrival: 2026-11-06 15:00 CET; departure derived by the trip planner). It combines property evaluation, moving logistics, cross-border road transit, post-arrival bureaucracy, multi-partner task delegation, Polish B2B tax residency modeling, and Spanish *Seguro de Impago* solvency underwriting.

### Core Metrics & Quality Gates
- **Framework**: Next.js 15.1.7 (App Router), React 19, TypeScript 5.7, Tailwind CSS 3.4.
- **Persistence**: Dual-mode LibSQL (`@libsql/client`) connecting to local SQLite (`data/properties.db`) or Turso Cloud (AWS EU-West) with Drizzle ORM.
- **Unit Test Suite**: **401/401 tests passing** across 40 test suites in ~3.8 seconds (`pnpm test` via Vitest).
- **Security**: Timing-attack resistant constant-time PIN auth gate (`crypto.subtle` SHA-256), in-memory sliding-window IP rate limiting (max 5 attempts / 60s), and strict Content Security Policy (CSP) with HSTS preload.
- **Offline & Feeds**: Service Worker PWA with Pyrenees mountain cache partitioning (now `vlc-static-v2` and `vlc-dossiers-v2`; the map-tile cache is gone), dynamic RFC 5545 `.ics` / `webcal://` calendar generator with QR subscription, and JSON database backup exporter.
- **A4 Print Engine**: 6 statutory A4 printable dossiers formatted with `@media print` rules for browser PDF generation.

---

## 2. Architectural Topology & Component Inventory

```mermaid
graph TD
    subgraph ClientApp ["Presentation Layer (src/components)"]
        CC["CommandCenterApp.tsx"]
        NAV["casita/AppNav.tsx (replaced HeaderHUD and MobileNav in Casita step 3)"]
        OFFLINE["OfflineStatusBar.tsx"]
        
        CC --> NAV
        CC --> OFFLINE
        
        subgraph Workspaces ["9 Core Workspaces"]
            W1["MissionControlWorkspace.tsx"]
            W2["HousingWorkspace.tsx (66.7 KB)"]
            W3["CargoWorkspace.tsx (47.2 KB)"]
            W4["WarsawHandoverWorkspace.tsx (52.6 KB)"]
            W5["TimelineWorkspace.tsx (15.0 KB)"]
            W6["PetTransitWorkspace.tsx (29.4 KB)"]
            W7["RoadTripWorkspace.tsx (14.5 KB)"]
            W8["RunwayWorkspace.tsx (39.8 KB)"]
            W9["ValenciaLandingWorkspace.tsx (7.1 KB)"]
        end
        
        CC --> Workspaces
    end

    subgraph DomainCalculators ["Isolated Pure Domain Calculators (src/lib/calculators)"]
        C1["solvency_dossier.ts (Seguro de Impago)"]
        C2["rivia_registry.ts (Ley 2/2023 30-day Pet Mandate)"]
        C3["dgt_matriculation.ts (Ley 38/1992 Art. 66.1.d Exemption)"]
        C4["lau_contract_compliance.ts (Ley 12/2023 Lease Audit)"]
        C5["driving_transit_costs.ts & transit_expense_log.ts"]
        C6["spanish_tax_simulator.ts (Autónomo vs Beckham vs Polish B2B)"]
        C7["cita_previa_dossier.ts (Padrón & NIE Verde EX-18)"]
        C8["warsaw_inventory.ts & warsaw_rental_yield.ts"]
        C9["cargo_budget.ts (Payload Weight & DPD Tracker)"]
    end

    subgraph DataPerimeter ["Persistence, Auth & Infrastructure Layer"]
        DB["Drizzle ORM + LibSQL Client (src/db)"]
        AUTH["Web Crypto Constant-Time Auth Gate (src/lib/auth.ts)"]
        RATE["Sliding-Window IP Throttling (src/lib/rate_limit.ts)"]
        SEC["Enterprise CSP & Edge Headers (src/middleware.ts)"]
        SW["Service Worker Pyrenees Cache (public/sw.js)"]
    end

    Workspaces --> DomainCalculators
    CC --> DataPerimeter
```

### Module Breakdown & File Sizes

| Workspace / Module | File Size | Primary Responsibilities | Current Friction Point |
| :--- | :---: | :--- | :--- |
| **Housing Workspace** | `66.7 KB` | Rental/purchase listing evaluation, Kanban/Grid/Table views, map pins, landlord inquiries, viewing scheduler, LAU lease auditor, Solvency Dossier generator. | High file size (~1,500 lines) slows Hot Module Replacement (HMR) and consumes large agent context windows. |
| **Warsaw Handover Workspace** | `52.6 KB` | Room-by-room item catalog, condition states, utility meter readings (kWh, m³, GJ), Polish Civil Code clauses, A4 handover protocol print view. | Monolithic component containing inline table rows, meter form state, and inventory dialogs. |
| **Cargo Workspace** | `47.2 KB` | 4 packing channels (Car Trunk, Courier Freight, Sell Warsaw, Buy Valencia), trunk payload weight gauge, DPD tracking URL generation, box sealing checklists. | Heavy inline state logic for box cards, items modal, and channel filters. |
| **Runway Workspace** | `39.8 KB` | Expense log across 9 categories, partner payment split calculator (who owes whom in EUR/PLN), dual-currency conversion (4.30 PLN/EUR). | Combined category ledger, financial summary cards, and expense modals. |
| **Road Trip Workspace & Transit Logs** | `51.7 KB` (historical combined measurement) | Default distance now comes from the offline [Route Catalog](research/route-alternatives-2026.md): four corridors and two Polish entry legs. As of 2026-10-26 the Road Trip workspace is rewired (#41.6b): header with slack, check-in card, re-plan banner, day-by-day plan with daylight and route comparison; the map and waypoint telemetry await #41.8. #41.6d mounts the saved-plan overnight vault with persistent locks/cancellations, measured garage warnings and pet-free check-in passes. | Subcomponents already partially extracted; file-size observations are from the original analysis. |
| **Valencia Landing Workspace** | `7.1 KB` | 7 statutory bureaucracy streams: Empadronamiento, Spanish Bank, NIE Verde EX-18, RIVIA Pet Register, FNMT Digital Cert, SIP Healthcare Card, Spanish SIM. | Cleanly orchestrated; delegates to specialized modals and print views. |
| **Pet Transit Workspace** | `29.4 KB` | 2-cat travel protocol, 15-digit ISO microchip validator, 21-day rabies quarantine calculator, LOT cabin carrier rules, printable pass. | Well structured, clean domain isolation. |
| **Timeline Workspace** | `15.0 KB` | Chronological milestone tracker ($T-90$, $T-60$, $T-30$, Moving Week, Day 1-30), priority filtering, calendar export triggers. | Highly cohesive. |
| **Mission Control Workspace** | `22.0 KB` | Command center HUD, partner morning sync, flight plan phase stepper, quick stats, active phase priority items. | Well structured overview coordinator. |

---

## 3. User Experience (UX) Elevation Proposals

Enhancing the day-to-day experience for **Patryk and Marlena** across desktop planning and mobile PWA usage under field conditions.

```mermaid
flowchart TD
    subgraph UX_Pillars ["UX Elevation Pillars"]
        U1["1. Global Command Palette <br/> (Cmd+K / Ctrl+K)"] --> U1_Out["Instant search across properties, boxes, tasks, dossiers"]
        U2["2. Optimistic UI & Toast System"] --> U2_Out["Zero-wait tap feedback with Undo support"]
        U3["3. Offline Mutation Buffer"] --> U3_Out["Queue edits in Pyrenees tunnels & auto-sync when online"]
        U4["4. In-App Document Previewer"] --> U4_Out["Inspect filled A4 forms before triggering OS print"]
        U5["5. Relocation Readiness Gauge"] --> U5_Out["Single 0-100% readiness score in Mission Control"]
    end
```

### 1. Global Command Palette (`Cmd+K` / `Ctrl+K`)
* **Need**: Navigating between 9 workspaces to find a specific cargo box, property candidate, or legal clause requires multiple clicks.
* **Proposal**:
  * Implement an accessible modal triggered by `Cmd+K` / `Ctrl+K` or a search button in the header (the palette was removed in Casita step 0 and `HeaderHUD.tsx` in step 3).
  * Indexes:
    * **Properties**: Address, neighborhood, price, status.
    * **Cargo**: Box numbers (`Box #04`), item names, tracking numbers.
    * **Tasks**: Milestones, priority items, deadlines.
    * **Dossiers**: 1-click jump to print Solvency, Handover, RIVIA, or DGT packets.
  * **Result**: Instant keyboard-driven navigation across the entire relocation dataset.

### 2. Optimistic UI Updates & Non-Intrusive Toast Feedback
* **Need**: Toggling milestone completion or updating box status currently waits for server action roundtrip and full path revalidation.
* **Proposal**:
  * Use React 19 `useOptimistic` or local state reconciliation for instantaneous checkbox and status changes.
  * Add a sleek toast notification (e.g., *"Box #04 marked as Packed • Undo"*) confirming successful database writes.

### 3. Offline Mutation Queue (IndexedDB / Background Sync)
* **Check-in implementation (#41.5, 2026-10-25)**: a localStorage outbox retains tap, confirmed GPS and odometer check-ins until server acknowledgment. `WhereAreWeCard` (mounted in the Road Trip workspace by #41.6b) shows the pending count, listens for the same browser connectivity events as `OfflineStatusBar`, and replays through existing server actions. Service-worker POST caching and Background Sync are not used.
* **Remaining proposal**: buffering fuel receipts and other mutations is separate work. This check-in outbox does not queue arbitrary actions or change the shared offline banner.

### 4. Interactive A4 Document Previewer Modal
* **Need**: Print buttons currently trigger native `window.print()` directly without letting users preview filled data on-screen.
* **Proposal**:
  * Embed a zoomable A4 sheet container (50%, 75%, 100% scale) inside export modals before triggering system printing.
  * Allows verification of Polish/Spanish text, passport numbers, and microchip IDs on mobile devices without wasting paper.

### 5. Consolidated Relocation Readiness Index
* **Need**: Mission Control displays separate cards for housing, cargo, and tasks, but lacks a single macro readiness indicator.
* **Proposal**:
  * Add a composite **Relocation Readiness Index (0–100%)** aggregating:
    * Warsaw Exit task completion rate ($25\%$)
    * Cargo boxing & payload budget adherence ($25\%$)
    * Housing hunt pipeline progress ($25\%$)
    * Landing bureaucracy document readiness ($25\%$)

---

## 4. Developer Experience (DX) Elevation Proposals

Streamlining development velocity, codebase clarity, and build tooling for engineers maintaining the system.

```mermaid
graph LR
    subgraph DX_Improvements ["DX Architecture Enhancements"]
        D1["Subcomponent Decomposition <br/> (Max 250 lines/file)"] --> D1_Res["Faster HMR & Zero Git Conflicts"]
        D2["Safe Zod Server Actions"] --> D2_Res["Compile & Runtime Input Validation"]
        D3["Shared Test Factories"] --> D3_Res["Boilerplate-free Unit Tests"]
        D4["Composite CLI: pnpm verify"] --> D4_Res["One-command Pre-push Quality Check"]
    end
```

### 1. Workspace Subcomponent Decomposition (De-monolithing)
* **Problem**: Massive component files (`HousingWorkspace.tsx` at 66.7 KB, `WarsawHandoverWorkspace.tsx` at 52.6 KB) increase compilation overhead and cognitive load.
* **Proposal**:
  * Break down large workspaces into focused subdirectories without modifying external API contracts:
    * `src/components/workspaces/housing/`:
      * `HousingFilters.tsx` (channel, price, bedroom filters)
      * `HousingCard.tsx` (individual listing card with partner attribution)
      * `HousingKanbanView.tsx` / `HousingTableView.tsx`
      * `HousingStatsHUD.tsx`
    * `src/components/workspaces/cargo/`:
      * `CargoBoxCard.tsx`
      * `PayloadBudgetGauge.tsx`
      * `DpdDispatchSection.tsx`
      * `CargoItemModal.tsx`
    * `src/components/workspaces/handover/`:
      * `HandoverMeterSection.tsx`
      * `HandoverRoomInventory.tsx`
      * `HandoverSummaryBar.tsx`

### 2. Type-Safe Zod Server Action Handler
* **Problem**: Server actions in `src/app/actions.ts` manually prune undefined fields and take loosely-typed arguments.
* **Proposal**:
  * Introduce a lightweight safe action wrapper:
    ```typescript
    // src/lib/actions/safe_action.ts
    import { z } from "zod";

    export type ActionResult<T> =
      | { success: true; data: T }
      | { success: false; error: string; fieldErrors?: Record<string, string[]> };

    export function createSafeAction<TInput, TOutput>(
      schema: z.ZodSchema<TInput>,
      handler: (input: TInput) => Promise<TOutput>
    ) {
      return async (input: unknown): Promise<ActionResult<TOutput>> => {
        const parsed = schema.safeParse(input);
        if (!parsed.success) {
          return {
            success: false,
            error: "Validation failed",
            fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
          };
        }
        try {
          const data = await handler(parsed.data);
          return { success: true, data };
        } catch (err: any) {
          return { success: false, error: err.message || "Internal server error" };
        }
      };
    }
    ```

### 3. Centralized Test Fixture Builders
* **Problem**: Test files repeatedly reconstruct complex mock objects inline.
* **Proposal**:
  * Create `tests/fixtures/factories.ts` with typed builder utilities:
    ```typescript
    export function buildMockProperty(overrides: Partial<Property> = {}): Property {
      return {
        id: 1,
        title: "Ruzafa Modern Apartment",
        price: 1200,
        depositMonths: 1,
        additionalGuaranteeMonths: 0,
        agencyFee: 0,
        bedrooms: 2,
        bathrooms: 1,
        totalSqm: 85,
        status: "interested",
        assignedTo: "Both",
        ...overrides,
      } as Property;
    }
    ```

### 4. Consolidated Quality Verification CLI (`pnpm verify`)
* **Problem**: Running individual verification commands (`pnpm lint`, `pnpm test`, `pnpm build`) requires multiple terminal executions.
* **Proposal**:
  * Add streamlined scripts to `package.json`:
    ```json
    "scripts": {
      "verify": "pnpm lint && pnpm test && pnpm build",
      "db:push": "drizzle-kit push",
      "db:studio": "drizzle-kit studio",
      "db:reset": "tsx src/db/seed.ts"
    }
    ```

---

## 5. Agent Experience (AX) Elevation Proposals

Optimizing the codebase for autonomous AI coding agents (Antigravity, Claude Code, subagents) to maximize token efficiency, prevent hallucinations, and guarantee test-driven correctness.

```mermaid
graph TD
    subgraph AX_Pillars ["Agent Experience (AX) Superchargers"]
        A1["Granular File Sizes (< 250 lines)"] --> A1_Res["80% Less Context Window Consumption & High Edit Accuracy"]
        A2["Zod Schema Contract Layer"] --> A2_Res["Unambiguous, Machine-Readable Domain Types"]
        A3["Single-Step Verification CLI"] --> A3_Res["Deterministic 1-call Gating for Subagents"]
        A4["Standardized Ticket Template"] --> A4_Res["Automated Roadmap, TDD & Context Sync"]
    end
```

### 1. Granular Component Boundaries & Token Efficiency
* **Problem**: Reading a 66.7 KB component to make a 10-line edit consumes over 18,000 tokens and risks tool output truncation.
* **Proposal**: By decomposing workspaces into atomic ~150-line files, agents can target exact subcomponents (e.g. `CargoBoxCard.tsx`), reducing token usage by >80% and eliminating edit collisions.

### 2. Machine-Readable Zod Domain Contracts in `src/lib/schemas/`
* **Problem**: Agents must cross-reference Drizzle schema definitions and calculator interfaces to deduce validation rules.
* **Proposal**:
  * Export official Zod schemas for all domain entities:
    * `src/lib/schemas/property.schema.ts`
    * `src/lib/schemas/cargo.schema.ts`
    * `src/lib/schemas/transit.schema.ts`
    * `src/lib/schemas/landing.schema.ts`
  * Eliminates guessing and ensures generated code conforms strictly to validation rules.

### 3. Deterministic Single-Call Agent Verification
* **Problem**: Subagents running implementation loops must issue multiple consecutive command executions to verify build, lint, and tests.
* **Proposal**: The single `pnpm verify` command allows agents to validate all four gates (ESLint, Vitest, TypeScript compiler, Next.js build) in a single tool call.

### 4. Standardized Ticket Lifecycle & Architecture Protocol
* **Proposal**: Add `docs/agents/ticket-lifecycle.md` documenting the 5-step implementation protocol:
  1. **Domain Context Check**: Verify terms in `CONTEXT.md` (e.g., *Seguro de Impago*, *Fianza*, *RIVIA*).
  2. **Pure Calculator Isolation**: Write financial/legal formulas in `src/lib/calculators/` with 100% test coverage.
  3. **TDD Suite**: Ensure red-green test cycle.
  4. **Verification Gate**: Execute `pnpm verify`.
  5. **Roadmap Sync**: Update `ROADMAP.md` deliverables table.

---

## 6. Tri-Pillar Synergy Matrix

How improvements across UX, DX, and AX reinforce one another:

| Enhancement Area | User Experience (UX) | Developer Experience (DX) | Agent Experience (AX) |
| :--- | :--- | :--- | :--- |
| **Workspace Subcomponent Decomposition** | Faster browser re-renders and smooth UI transitions. | Instant HMR in development; cleaner git diffs without merge conflicts. | Low token overhead per file view/edit; zero tool truncation errors. |
| **Type-Safe Zod Server Actions** | Meaningful in-line validation errors when inputs fail. | Auto-complete and type inference across server action calls. | Agents cannot generate malformed payload calls or invalid database writes. |
| **Global Command Palette (`Cmd+K`)** | Lightning-fast keyboard navigation across all items and dossiers. | Intuitive component discoverability during feature testing. | Search indices provide structured discovery of domain entities. |
| **Consolidated CLI (`pnpm verify`)** | Production builds are guaranteed regression-free and stable. | Single command check before opening PRs or committing code. | Single-step deterministic verification for autonomous ticket execution. |
| **Relocation Profile Wizard (#30.3)** | Tailored moving date, budget, cats, and income parameters. | Replaces static defaults with clean configuration state. | Explicit schema for user preferences and dynamic calculations. |

---

## 7. Phased Implementation Roadmap

A phased, non-breaking roadmap to execute these enhancements:

```mermaid
gantt
    title Execution Plan
    dateFormat  YYYY-MM-DD
    section Phase A: DX & Modularity
    Workspace Subcomponent Decomposition :pA1, 2026-09-06, 2026-09-08
    pnpm verify & Test Fixture Builders  :pA2, 2026-09-08, 2026-09-09
    section Phase B: UX & Navigation
    Cmd+K Global Command Palette         :pB1, 2026-09-09, 2026-09-11
    In-App A4 Document Previewer         :pB2, 2026-09-11, 2026-09-13
    Optimistic UI & Toast Feedback       :pB3, 2026-09-13, 2026-09-15
    section Phase C: Roadmap Deliverables
    #30.3 Relocation Profile Wizard       :pC1, 2026-09-15, 2026-09-18
    #31.2 SIP Healthcare Onboarding      :pC2, 2026-09-18, 2026-09-21
    #32.1 SEPA Direct Debit Migration     :pC3, 2026-09-21, 2026-09-24
```

### Phase A: Architecture, Modularity & DX Tooling (Immediate)
1. Decompose `HousingWorkspace.tsx` into `src/components/workspaces/housing/` subcomponents (`HousingFilters`, `HousingCard`, `HousingKanban`, `HousingStatsBar`).
2. Decompose `CargoWorkspace.tsx` and `WarsawHandoverWorkspace.tsx` into modular subcomponents.
3. Add `pnpm verify`, `pnpm db:push`, and `pnpm db:studio` commands to `package.json`.
4. Add centralized test fixtures in `tests/fixtures/factories.ts`.

### Phase B: UX & Navigation Upgrades
1. Build `CommandPaletteModal.tsx` (`Cmd+K` / `Ctrl+K`) indexing properties, cargo boxes, milestones, and dossier exports.
2. Implement in-app zoomable A4 document previewers in all statutory dossier export modals.
3. Add optimistic UI updates and toast feedback for Server Actions.

### Phase C: Strategic Relocation Roadmap Milestones
1. **Ticket #30.3**: Relocation Profile Setup Wizard & Dynamic Configuration Engine (moving date, 2 cats, car payload, B2B income parameters).
2. **Ticket #31.2**: SIP Card Healthcare Registration & Primary Care Doctor Onboarding Dossier.
3. **Ticket #32.1**: Spanish Banking & SEPA Direct Debit Migration Utility.

---

*Document generated on 2026-09-06 and stored at `docs/codebase-analysis-ux-dx-ax.md` for team review and execution.*
