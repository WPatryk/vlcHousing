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

3. **📅 Phased Relocation Timeline & Calendar Sync**
   - Reverse-scheduled from your **Target Move Date** across 4 distinct phases:
     - **Phase 1: Warsaw Exit ($T-90$ Days)** — Lease termination, utility cancellations, document prep.
     - **Phase 2: Cargo & Rentals ($T-30$ Days — *Active Focus*)** — Apartment viewings, pet bookings, box sealing.
     - **Phase 3: Road & Pet Transit ($T-0$ Days)** — 2,650 km driving itinerary, flight departure, border crossings.
     - **Phase 4: Valencia Landing (Day 1–30 Post-Arrival)** — Empadronamiento, NIE/Certificado UE, Spanish bank, RIVIA pet register, DGT vehicle matriculation.
   - **Offline RFC 5545 `.ics` Calendar Feed**: 1-click download that imports all milestone events with alarms into Google Calendar, Apple Calendar, or Outlook.
   - **Todoist / Notion CSV Export**: 1-click template export for task managers.

4. **🐾 Pet Transit Dossier (Poland to Spain)**
   - EU Pet Passport, ISO 11784/11785 microchip, and 21-day rabies vaccination compliance tracking.
   - Pre-flight clinical vet check (24–48h pre-departure).
   - LOT Polish Airlines in-cabin PETC (8 kg) + Renfe AVE *Pet Friendly* train routing (WAW ➔ MAD ➔ VLC).
   - Valencia municipal pet registration in RIVIA database + compulsory civil liability insurance under *Ley 7/2023 de Bienestar Animal*.

5. **🚗 Road Trip Itinerary & Spanish Vehicle Legalization**
   - 2,650 km Route A waypoint schedule (Warsaw ➔ Nuremberg ➔ Valence ➔ Girona ➔ Valencia) with secure, monitored overnight hotel garages.
   - Toll transponder guidance (Bip&Go / Fulli Nomade+ for non-stop French & Spanish toll lanes).
   - DGT vehicle matriculation master guide: 100% exemption from the *Impuesto de Matriculación* (IEDMT - Modelo 06) if applied within 60 days of *Empadronamiento*.

6. **👥 Partner Collaboration (Patryk & Marlena)**
   - Granular ownership tags on every task, cargo box, document, and rental viewing: `👤 Patryk`, `👩 Marlena`, `👥 Both`.
   - Global header filter to view personalized task queues.

7. **💶 Relocation Runway & Monthly Living Budget**
   - One-time transition cashflow (fuel/tolls/hotels, freight shipping, move-in deposits, furnishing buffer, DGT fees).
   - Monthly cost comparison: Warsaw actual spend (PLN/EUR) vs Valencia projected living budget.

---

## 🏗️ Architecture & Tech Stack

- **Backend**: Python 3 / Flask (clean modular architecture, 100% offline, zero cloud API dependencies).
- **Database**: SQLite3 (`data/properties.db`) with parameterized queries and relational schema.
- **Domain Calculators**: Pure Python modules in `backend/calculators/`:
  - `valencia_rental_costs.py`: Move-in runway, statutory deposit caps, 35% DTI solvency.
  - `valencia_costs.py`: Purchase taxes (10% ITP, IVA+AJD), notary, registry, gestoría.
- **Frontend**: Responsive dark-mode cockpit with Top HUD, Journey Stepper, and Modular Sidebar Workspaces.

---

## 🚀 Quick Start

### 1. Prerequisites
- Python 3.8+
- Virtual environment (`venv`)

### 2. Run the Application
In PowerShell:
```powershell
# Option A: Run directly with venv Python
.\venv\Scripts\python.exe app.py

# Option B: Activate venv first
.\venv\Scripts\Activate.ps1
python app.py
```

### 3. Open in Browser
- **Live Command Center Prototype**: `http://localhost:5000/prototype`
- **Dashboard**: `http://localhost:5000`

---

## 📁 Repository Structure

```
vlcHousing/
├── app.py                          # Flask application & routing
├── CONTEXT.md                      # Canonical domain glossary
├── AGENTS.md                       # Developer & agent architectural guidelines
├── backend/
│   ├── calculators/
│   │   ├── valencia_rental_costs.py# Rental deposit & solvency calculator
│   │   └── valencia_costs.py       # Purchase cost & mortgage calculator
│   └── database/
│       ├── db_init.py              # SQLite database initialization
│       └── schema.sql              # Relational database schema
├── docs/
│   ├── research/
│   │   ├── spanish-rental-regulations.md # LAU & Ley 12/2023 statutory report
│   │   ├── pet-transit-compliance.md     # EU pet passport & airline specs
│   │   └── warsaw-valencia-driving-route.md # Driving route, tolls & DGT guide
│   └── agents/                     # Agent tools & triage definitions
├── templates/                      # Jinja2 HTML templates
│   ├── base.html                   # Global layout
│   └── prototype_command_center.html # Hybrid Master Suite prototype
└── data/
    └── properties.db               # SQLite database file
```

---

## 📋 Research & Documentation Artifacts

- 📑 [Spanish Rental Regulations & Solvency Report](docs/research/spanish-rental-regulations.md)
- 📑 [EU Pet Transit Compliance Guide](docs/research/pet-transit-compliance.md)
- 📑 [Warsaw to Valencia Driving Route & DGT Guide](docs/research/warsaw-valencia-driving-route.md)
- 📑 [Domain Glossary (CONTEXT.md)](CONTEXT.md)
