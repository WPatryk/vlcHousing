# ⚡ Quick Start Guide

Get up and running with the **Warsaw ➔ Valencia Relocation & Housing Command Center** in 2 minutes.

---

## 🛠️ 1. Setup & Installation

### Prerequisites
- **Node.js**: v20+ / v22+ / v24+
- **pnpm**: `corepack enable && corepack prepare pnpm@latest --activate`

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

| Partner | Role Focus | Default 4-Digit PIN |
| :--- | :--- | :---: |
| **Patryk** | Financials, B2B & Cargo Logistics | **`0070`** |
| **Marlena** | Pet Transit, Warsaw Handover & Relocation | **`7496`** |

> Sessions are cryptographically signed with HMAC SHA-256 and persist for 90 days. You can switch profiles at any time via the top navigation bar.

---

## 🧭 3. Key Workspaces & How to Use Them

### 🔍 Global Command Palette & Universal Search (`Cmd+K` / `Ctrl+K` / `/`)
- **Instant Search**: Press `Cmd+K` (macOS), `Ctrl+K` (Windows/Linux), `/`, or click the search button in the top HUD to open the universal search palette.
- **Find Anything**: Search properties (Ruzafa, Botanic), cargo boxes (Box #04, DPD tracking), milestones, Warsaw handover items, pet documents, or statutory dossiers (NIE Verde, Padrón, SIP).
- **Keyboard Navigation**: Use `↑` and `↓` arrow keys to highlight results, and `Enter` to jump directly to any tab or execute quick actions.

### 🔍 Global Command Palette & Universal Search (`Cmd+K` / `Ctrl+K` / `/`)
- **Instant Search**: Press `Cmd+K` (macOS), `Ctrl+K` (Windows/Linux), `/`, or click the search button in the top HUD to open the universal search palette.
- **Find Anything**: Search properties (Ruzafa, Botanic), cargo boxes (Box #04, DPD tracking), milestones, Warsaw handover items, pet documents, or statutory dossiers (NIE Verde, Padrón, SIP).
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
- **DPD Freight Tracking**: Tracking numbers automatically convert to 1-click official DPD tracking portal URLs.
- **Box Sealing Checklist**: Open the sealing modal to mark fragile stickers, tape sealing, and essential gear.

### 🏢 Warsaw Handover & Inventory (`Warsaw Handover`)
- **Room Inventory**: Manage room-by-room items with condition ratings and replacement costs.
- **Print Protocol A4**: Click **"Generate Protocol / Print A4"** to configure live meter readings (Electricity, Cold/Hot Water, Heating) and key counts, then export the official Polish *Protokół zdawczo-odbiorczy*.

### 💶 Runway & Living Budget (`Runway & CapEx`)
- **B2B & Yield Simulator**: Adjust Polish gross B2B invoices and Ryczałt tax rates (8.5% / 12% / Linear) to see net earnings and the **Effective Spanish Rent** offset in real-time.
- **Dossier Solvencia**: Launch the tenant solvency dossier directly from the runway header.

### 🐾 Pet Transit Compliance (`Pet Transit`)
- Track EU Pet Passport, ISO microchip, 21-day rabies quarantine, and Renfe AVE train travel steps.

### 🚗 Road Trip & Field Transit Hub (`Road Trip`)
- Interactive Leaflet OSM map of the 2,650 km Route A road trip with real-time waypoint telemetry, fuel/toll variance logger vs €662.33 runway, overnight transit hotel vault with QR check-in passes, 1-click WhatsApp GPS emergency location beacons, 24h vet finder, and foldable 4-panel A4 Transit Pocket Card.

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

