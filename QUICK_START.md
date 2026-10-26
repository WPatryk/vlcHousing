# ⚡ Quick Start Guide

Get up and running with the **Warsaw ➔ Valencia Relocation & Housing Command Center** in 2 minutes.

---

## 🛠️ 1. Setup & Installation

### Prerequisites
- **Node.js**: v20.19+ / v22.13+ / v24+
- **pnpm**: `corepack enable && corepack prepare pnpm@9.15.5 --activate` (pnpm 11+ ignores `package.json` `pnpm.overrides`, which carry security fixes — do not use it for this repo)

```bash
# Clone and install dependencies
pnpm install

# Seed the SQLite database with canonical records
pnpm db:seed

# Start the local development server
pnpm dev
```

The command center will be live at: **[http://localhost:3000](http://localhost:3000)**

---

## 🔑 2. Login & Partner Profiles

When you open `http://localhost:3000`, the app will direct you to the **Mediterranean Login Gate**:

Set `SESSION_SECRET`, `APP_PIN_PATRYK`, and `APP_PIN_MARLENA` in `.env.local` before starting the app. The sample PINs (`0070` and `7496`) are reserved for the isolated automated test environment.

> Sessions are cryptographically signed with HMAC SHA-256 and persist for 90 days. You can switch profiles at any time via the top navigation bar.

---

## 🧭 3. Key Workspaces & How to Use Them

### 🔍 Global Command Palette & Universal Search (`Cmd+K` / `Ctrl+K` / `/`)
- **Instant Search**: Press `Cmd+K` (macOS), `Ctrl+K` (Windows/Linux), `/`, or click the search button in the top HUD to open the universal search palette.
- **Find Anything**: Search properties (Ruzafa, Botanic), cargo boxes (Box #04, DPD/InPost tracking), milestones, Warsaw handover items, pet documents, or statutory dossiers (NIE Verde, Padrón, SIP).
- **Keyboard Navigation**: Use `↑` and `↓` arrow keys to highlight results, and `Enter` to jump directly to any tab or execute quick actions.

### ⚡ Optimistic UI Updates & Instant Undo
- **Tactile Notifications**: High-frequency actions (marking cargo boxes as packed/in-transit, toggling milestone tasks, updating property candidate status) provide instantaneous visual feedback via toast notifications.
- **1-Click Undo**: Every high-frequency status mutation includes a prominent, accessible **"Undo"** action button to revert the change without reloading or blocking the UI.

### 🏠 Valencia Apartment Hunter (`Housing`)
- **Add Listings**: Click **"⚡ Multi-Channel Ingest"** or use the **Fast URL Ingestion bar** to import listings via 3 channels: direct URL scraping (Fotocasa, Habitaclia, Pisos.com), multimodal screenshot/clipboard OCR (`Ctrl+V`), or live anti-bot browser bridge (Idealista).
- **Generate Landlord Inquiries**: Click the **`💬` (Inquiry)** button on any listing to generate customized Spanish outreach messages (Formal, Warm, WhatsApp) with 1-click WhatsApp links.
- **Schedule Property Viewings**: Click the **`📅` (Schedule)** button to book viewing slots with live sync to the Sprints & Timeline and calendar exports.
- **Export Seguro de Impago Dossier**: Click **"Dossier Solvencia"** in the top bar or on any property card to view the formal Spanish financial solvency package and print A4 PDF (`Ctrl+P`).

### 📦 Cargo Logistics & Trunk Hub (`Cargo`)
- **Live Vehicle Trunk Weight**: Watch the top HUD gauge as you assign boxes to the `Car Trunk` channel (alerts at $>75\%$ and $>100\%$ capacity).
- **Multi-Carrier Logistics**: Support for InPost (Paczkomat 25 kg / Kurier 30 kg), DPD (31.5 kg), DHL, and GLS with 1-click tracking portal links.
- **Box Sealing Checklist**: Open the sealing modal to mark fragile stickers, tape sealing, and essential gear.

### 🏢 Warsaw Handover & Inventory (`Warsaw Handover`)
- **Room Inventory**: Manage room-by-room items with condition ratings and replacement costs.
- **Print Protocol A4**: Click **"Generate Protocol / Print A4"** to configure live meter readings (Electricity, Cold/Hot Water, Heating) and key counts, then export the official Polish *Protokół zdawczo-odbiorczy*.

### 🧭 Categorized Navigation (`1`–`9` Keys)
- **Dual-Group Workspace Layout**: Partitioned into **Global Command & Operations** (`1` Mission Control, `2` Timeline & Tasks, `3` Finances & Budget) and **Relocation Execution Corridors** (`4` Housing Hunt, `5` Warsaw Handover, `6` Cargo Logistics, `7` Pet Transit, `8` Road Trip, `9` Valencia Landing).
- **Instant Shortcuts**: Press number keys `1`–`9` to jump to any workspace, or `Alt+Left/Right` to cycle.

### 💶 Runway & Living Budget (`Runway & CapEx`)
- **Universal Dual-Currency Controls**: Instant segmented `[ € EUR | zł PLN ]` currency toggle on all budget controls, expense dialogs, Warsaw rental yields, and reserve pots with live counterpart conversion.
- **Multi-Regime Polish B2B Income Engine**: First-class individual income & tax simulators supporting Polish **Ryczałt ewidencjonowany** (8.5%–17% with 3-tier health contributions), **Podatek liniowy 19%** (flat on profit after deductible costs), **Skala podatkowa** (12%/32% progressive with 30,000 zł tax-free amount), and **Flat Net salary** for Patryk and Marlena.
- **Deductible Costs & ZUS Social Tiers**: Configure deductible business expenses (*Koszty uzyskania przychodów*) and ZUS social brackets (*Pełny standard*, *Mały ZUS Plus*, *Ulga na start*).
- **Warsaw Rental Yield & Solvency Indicator**: Toggle passive Warsaw rental surplus inclusion into *Seguro de Impago* solvency scoring with live 35% DTI checks.
- **Dossier Solvencia**: Launch the tenant solvency dossier directly from the runway header.

### 🐾 Pet Transit Compliance (`Pet Transit`)
- Track EU Pet Passport, ISO microchip, 21-day rabies quarantine, and Renfe AVE train travel steps.

### 🚗 Road Trip & Field Transit Hub (`Road Trip`)

The saved household trip departs 2026-11-03 07:00 and targets arrival on 2026-11-06 15:00 CET (two anchors pinned, the third derived by the trip planner; the header countdown targets departure, then arrival). The old Nov 15 default and its sample receipts and hotel bookings are retired (#41.3). Pets remain in the household profile and services but do not ride in the car. See [route research and limits](docs/research/route-alternatives-2026.md).
- Road Trip displays use the catalog distance (default 2,767 km). Trip expense tracking uses the saved route, loaded consumption and planned hotel nights (default €100/night); French tolls are unverified, so the budget shows a labelled €92 French toll estimate, not a quote. The workspace shows the trip header with a slack badge, the "Where are we?" check-in card (check-ins queue offline and sync later), a re-plan banner with ranked options (confirm before moving the target arrival; every applied option can be undone), the day-by-day plan with sunrise and sunset, route comparison and the full trip settings panel. The overnight vault supports 0–6 nights from the saved plan: enter hotel details to lock a night; locking and cancelling survive a reload and are shared with the other partner. Check the measured vehicle height and the garage limit; unknown clearance is never marked as passed. The map and waypoint telemetry follow in #41.8. Roof box cargo placement, its capacity bar and the "roof box fitted" switch (Settings → vehicle) are live in the Cargo workspace. Emergency location beacons, vet contacts and pocket cards remain available.

---

## 🧪 4. Testing & Building

```bash
# Run the Vitest suite
pnpm test

# Run the Playwright browser suite. It recreates seeded `.e2e/properties.db`;
# developer data and Turso are never used.
pnpm test:e2e

# Fast validation: lint, Vitest, and production build (does not include E2E).
# Pull-request CI also runs the isolated Chromium E2E suite.
pnpm verify

# Build production bundle
pnpm build
```

---

## 📲 5. Offline & Live Feeds

- **Dynamic Calendar Sync (RFC 5545 `.ics` & `webcal://`)**:
  `http://localhost:3000/api/export/calendar?partner=Patryk`
- **One-Click Database Backup Snapshot (JSON)**:
  `http://localhost:3000/api/export/backup`
- **Todoist Tasks Export (CSV)**:
  `http://localhost:3000/api/export/todoist?partner=Marlena`


W4 close-out validation (2026-10-26): committed master `5829012` (#41.11 merged): `tsc --noEmit` exit 0, 1092 unit tests in 86 files, `pnpm build`/`pnpm verify` exit 0, 61 desktop/mobile E2E tests passing on local Node 24.21.0 (CI runs Node 20.x and passed 3 of 3 checks on the PR #56 head); the Chrome DevTools pass is still open. Earlier W4 snapshot: 1072 unit tests in 80 files on `14e196c`, 58 E2E in the #41.6b PR. Earlier snapshots: W3 1006 unit tests in 74 files / 52 E2E; W2 903 unit tests / 50 E2E; W1 696 unit tests / 49 E2E. Counts describe this delivery, not a permanent release threshold.
