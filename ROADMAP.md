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
    section Phase 2: Core Command Center (DELIVERED)
    Core Calculators & TDD Suite                   :done, p2_calc, 2026-10-20, 2026-10-25
    Interactive Route A & Valencia Maps (#10, #11) :done, p2_maps, 2026-10-26, 2026-10-28
    PLN ➔ EUR Dual-Currency Simulator              :done, p2_fx, 2026-10-26, 2026-10-28
    Multi-Partner Auth & Session Gate (#8)         :done, p2_auth, 2026-10-28, 2026-10-29
    Universal PL / EN Localization (#9)            :done, p2_i18n, 2026-10-29, 2026-10-30
    Full-App In-Place CRUD Actions (#12)           :done, p2_crud, 2026-10-30, 2026-10-31
    Prototype Retirement & Theme Polish (#13)      :done, p2_theme, 2026-10-30, 2026-10-31
    Cargo Payload & DPD Dispatch Hub (#14)         :done, p2_cargo, 2026-10-31, 2026-10-31
    Landlord Inquiry & Viewing Scheduler (#15)     :done, p2_inq, 2026-10-31, 2026-10-31
    Warsaw Handover Protocol Print Engine (#16)    :done, p2_print, 2026-10-31, 2026-10-31
    Tenant Solvency Dossier Exporter (#17)         :done, p2_solv, 2026-10-31, 2026-10-31
    section Phase 3: Road & Transit
    Route A 2,650 km 4-Day Road Trip               :p3_road, 2026-11-15, 2026-11-18
    section Phase 4: Valencia Landing
    Empadronamiento, RIVIA & DGT Modelo 06         :p4_land, 2026-11-19, 2026-12-19
```

---

## 🎯 Completed Deliverables Tracker (Tickets #8 — #17)

| Ticket | Module / Feature Area | Key Deliverables & Achievements | Status | Branch / Commit |
| :--- | :--- | :--- | :---: | :--- |
| **#8** | **Multi-Partner Ownership & Session Security** | • HMAC SHA-256 Web Crypto session signing (`vlc_partner_session` cookie valid for 90 days).<br>• Dedicated login keypad page with PIN gates (`0070` for Patryk, `5678` for Marlena).<br>• Ownership filtering across all 4 workspaces (`👤 Patryk`, `👩 Marlena`, `👥 Both`). | **DONE** | [`master`](https://github.com/WPatryk/vlcHousing/commit/master) |
| **#9** | **Universal PL ⇄ EN Localization** | • Bilingual dictionary module (`src/lib/i18n/translations.ts`) for Polish & English.<br>• Instant language toggle in top navigation header with persistent user state. | **DONE** | [`981e60d`](https://github.com/WPatryk/vlcHousing/commit/981e60d) |
| **#10** | **Interactive Route A Road Trip Map** | • 2,650 km Warsaw ➔ Valencia road trip itinerary on Leaflet OSM canvas.<br>• Waypoint cost calculators (fuel, French/Spanish tolls, pet-friendly transit hotels).<br>• Refactored with subcomponent decomposition for cyclomatic complexity control. | **DONE** | [`9a87c2d`](https://github.com/WPatryk/vlcHousing/commit/9a87c2d) |
| **#11** | **Streamline Valencia Neighborhood Map** | • Clean OpenStreetMap tile canvas without watermarks or vendor branding.<br>• Georeferenced polygon overlays for Ruzafa, Benimaclet, El Botànic, El Carmen, El Cabanyal, and Turia park.<br>• Real-time candidate property map pin coordinates with pricing tooltips. | **DONE** | [`d292071`](https://github.com/WPatryk/vlcHousing/commit/d292071) |
| **#12** | **Full-App CRUD & In-Place Editing** | • In-place inline editing and deletion for Cargo boxes, Runway expenses, Warsaw inventory, and Pet transit steps.<br>• Server Actions in `src/app/actions.ts` with `pruneUndefined` Drizzle sanitizers. | **DONE** | [`227f356`](https://github.com/WPatryk/vlcHousing/commit/227f356) |
| **#13** | **Prototype Retirement & Theme Polish** | • Removed dead prototypes (`VariantA/B/C`, `PrototypeSwitcher`) eliminating ~2,203 lines.<br>• Unified Mediterranean Valencia Atelier theme (`#FAF8F5`, `stone-900`, `terracotta-600`).<br>• Standardized mobile touch targets to $\ge 44\text{px}$ across all interactive controls. | **DONE** | [`aec90b8`](https://github.com/WPatryk/vlcHousing/commit/aec90b8) |
| **#14** | **Cargo Weight Budgeting & DPD Dispatch Hub** | • Vehicle trunk payload capacity calculator with Green/Amber/Red overweight alerts.<br>• Auto-generated 1-click official DPD parcel tracking links (`https://tracktrace.dpd.com.pl/...`).<br>• Box sealing and fragile equipment checklist modal. | **DONE** | [`dfbdeca`](https://github.com/WPatryk/vlcHousing/commit/dfbdeca) |
| **#15** | **Landlord Inquiry Generator & Viewing Scheduler** | • 1-click Spanish contact generator across 3 tones (*Formal*, *Warm*, *WhatsApp*).<br>• Property viewing scheduler syncing directly with Timeline & RFC 5545 `.ics` export. | **DONE** | [`9cc7e79`](https://github.com/WPatryk/vlcHousing/commit/9cc7e79) |
| **#16** | **Warsaw Handover Protocol Print & PDF Engine** | • High-fidelity A4 printable *Protokół zdawczo-odbiorczy* with `@media print` rules.<br>• Structured utility meter readings (Electricity, Cold/Hot Water, Heating), key inventories, Civil Code legal clauses (art. 675/681 k.c.), and dual signature blocks. | **DONE** | [`ddf0141`](https://github.com/WPatryk/vlcHousing/commit/ddf0141) |
| **#17** | **Tenant Solvency Dossier Exporter (*Seguro de Impago*)** | • Exportable 1-page Spanish solvency sheet for ARAG/Caser insurers and agencies.<br>• Evaluates household B2B income (€3,700/mo) + Warsaw net yield (+€452.33/mo), DTI ratio ($28.9\% < 35\%$), liquid reserves coverage (12.5 months), and document verification checklist. | **DONE** | [`5db7222`](https://github.com/WPatryk/vlcHousing/commit/5db7222) |
| **#18.1** | **Turso Cloud DB Readiness & Cloud Migration** | • Dual-mode LibSQL client connecting to Turso Cloud (AWS EU-West).<br>• Automated cloud schema generation (`CREATE TABLE IF NOT EXISTS`) and database seed scripts (`pnpm db:seed`).<br>• Zero-error Vercel production deployment (`we-go-valencia.vercel.app`). | **DONE** | [`289bc94`](https://github.com/WPatryk/vlcHousing/commit/289bc94) |
| **#18.2** | **Cloud Sync Health & Diagnostics HUD** | • Live storage engine indicator in HeaderHUD (`🟢 Cloud (Turso)` vs `🟡 Local (SQLite)`).<br>• Real-time connection latency, session TTL countdown, and 1-click database backup export. | **DONE** | [`f2116b4`](https://github.com/WPatryk/vlcHousing/commit/f2116b4) |
| **#19.1** | **Webcal Calendar Subscription Hub** | • In-app modal with 1-click Apple Calendar launch (`webcal://`), copyable feed URLs, and partner filtering.<br>• Dynamic scannable QR code generator for instant mobile iPhone/Android calendar subscription. | **DONE** | [`2afc714`](https://github.com/WPatryk/vlcHousing/commit/2afc714) |
| **#19.2** | **Mobile PWA Standalone & Touch Ergonomics** | • Standalone PWA manifest matching the Valencia Atelier palette (`#FAF8F5`, `#EA580C`).<br>• Bottom navigation sheet, high-res app icons, and verified touch targets $\ge 44\text{px}$. | **DONE** | [`ae0dc99`](https://github.com/WPatryk/vlcHousing/commit/ae0dc99) |
| **#20.1** | **Live Route A Transit Leg Manager & Emergency Card** | • Live interactive 4-leg waypoint tracker (Poznań, Mulhouse, Valence, Girona, Valencia) with dynamic fuel variance calculation.<br>• Verified European 24h road assistance hotlines (PL, DE, FR, ES) and toll transponder badges.<br>• High-fidelity A4 printable Emergency Road Dossier (`RoadTripEmergencyPrintView`). | **DONE** | [`fbfa73e`](https://github.com/WPatryk/vlcHousing/commit/fbfa73e) |
| **#20.2** | **EU Pet Transit Compliance Pass & Veterinary Dossier** | • EU Regulation 576/2013 compliance engine: 15-digit ISO 11784/11785 microchip validator & 21-day primary rabies quarantine calculator.<br>• Airline PETC (LOT cabin 8 kg) & Renfe AVE carrier limits.<br>• High-fidelity A4 printable official Pet Transit Travel Pass (`PetTransitPassPrintView`) & 24h Valencia emergency vet clinics. | **DONE** | [`c86c805`](https://github.com/WPatryk/vlcHousing/commit/c86c805) |
| **#21.1** | **Valencia Landing Bureaucracy Track** | • 7 statutory bureaucracy streams: Empadronamiento, Spanish Bank, NIE Verde EX-18, RIVIA Pet Register, FNMT Digital Cert, SIP Healthcare Card, Spanish Telecom.<br>• Statutory deadlines (RIVIA 30 days, Modelo 06 60 days, NIE Verde 90 days), prerequisite tracking, and official booking portals. | **DONE** | [`bc5d696`](https://github.com/WPatryk/vlcHousing/commit/bc5d696) |
| **#21.2** | **DGT Vehicle Legalization & Modelo 06 Exporter** | • Ley 38/1992 Art. 66.1.d 100% matriculation tax exemption calculator (€2,730 potential tax saved on canonical Volvo V60).<br>• Valencia municipal road tax (IVTM Modelo A601) quarterly prorating by CVF bracket.<br>• Official 8-step procedural checklist and high-fidelity A4 printable DGT Dossier (`DgtMatriculationDossierPrintView`). | **DONE** | [`0538b41`](https://github.com/WPatryk/vlcHousing/commit/0538b41) |
| **#22.1** | **Relocation Capital Runway & Settlement Split** | • Multi-partner financial allocation engine: computes individual vs shared expenses and net settlement balance (who owes whom in EUR & PLN).<br>• Itemized category runway breakdown with dual-currency PLN ⇄ EUR live conversions. | **DONE** | [`b32394d`](https://github.com/WPatryk/vlcHousing/commit/b32394d) |
| **#22.2** | **Master Phase Stepper & Navigation Polish** | • First-class 9th workspace tab for Valencia Landing with shortcut `9` and icon `Landmark`.<br>• Universal PL ⇄ EN localization parity across all new routes and calculators.<br>• Master phase progression across all 4 relocation flight plan milestones. | **DONE** | [`ff70684`](https://github.com/WPatryk/vlcHousing/commit/ff70684) |
| **#23.1** | **Route A Transit Packing Protocol & Pet Comfort Stops** | • Cross-border transit gear checklist (warning triangles x2, vests, first-aid DIN 13164, Crit'Air badge, DGT Art. 18.1 dog restraint).<br>• Pet comfort stop interval calculator (every 3.5h / ≤350 km) with hydration schedules and heat-stress guidelines. | **DONE** | [`9b0ec18`](https://github.com/WPatryk/vlcHousing/commit/9b0ec18) |
| **#23.2** | **Valencia Rental Contract Reviewer & LAU Auditor** | • Evaluates lease drafts against Ley 12/2023 & LAU Art. 20/36/9/11/21 (0€ tenant fee, 1m fianza + max 2m garantía cap, 5-yr extensions).<br>• Instant Legal Safety Score (0-100%), Spanish renegotiation texts, and high-fidelity printable A4 Legal Audit Sheet (`LauContractAuditPrintView`). | **DONE** | [`8af0612`](https://github.com/WPatryk/vlcHousing/commit/8af0612) |
| **#24.1** | **Spanish Tax Residency & Autónomo Simulator** | • Side-by-side tax comparison: Spanish Autónomo (Tarifa Plana €80 + Valencian IRPF), Polish B2B Ryczałt (8.5%/12%), and Beckham Law (24% flat).<br>• 183-day residency rule and Double Tax Treaty (DTT) alerts with printable A4 Tax Strategy Brief (`SpanishTaxDossierPrintView`). | **DONE** | [`8eb4951`](https://github.com/WPatryk/vlcHousing/commit/8eb4951) |
| **#24.2** | **Relocation Master Document Binder & Dossier Hub** | • Central master export hub compiling all 6 statutory A4 printable relocation dossiers.<br>• Single-click print triggers, readiness tracking, and direct integration into HeaderHUD and MobileNav. | **DONE** | [`c11c892`](https://github.com/WPatryk/vlcHousing/commit/c11c892) |
| **#25.1** | **Live Route A Waypoint Telemetry & Expense Variance** | • Real-time logger for fuel fill-ups (liters, €/L, stations) and motorway tolls (PL A2, FR A36/A9, ES AP-7).<br>• Dynamic variance calculation against the estimated €662.33 transit runway with stint pace telemetry. | **DONE** | [`af4b14d`](https://github.com/WPatryk/vlcHousing/commit/af4b14d) |
| **#25.2** | **Overnight Pet-Friendly Transit Hotel Vault & Pass** | • Secure overnight hotel tracker across 3 mandatory stops (Schwabach/Mulhouse, Valence, Girona).<br>• Dog surcharge limits, enclosed CCTV parking verification, and 1-click navigation deep-links with QR check-in pass. | **DONE** | [`1ad1da7`](https://github.com/WPatryk/vlcHousing/commit/1ad1da7) |
| **#26.1** | **European Corridor Breakdown Protocols & GPS Beacon** | • Multilingual breakdown workflows (PL, DE, FR, ES) with French Orange Call Box rules and ADAC/DGT coordination.<br>• 1-click WhatsApp GPS emergency location beacon with critical symptom triage and 24h corridor vet locator. | **DONE** | [`5bfd486`](https://github.com/WPatryk/vlcHousing/commit/5bfd486) |
| **#26.2** | **Mobile Offline Transit Pocket Card & Road Dossier** | • Printable pocket-size emergency card (foldable 4-panel A4 layout) for offline border zones.<br>• Synchronized vehicle credentials, Green Card insurance, microchip ISO IDs, and hotel vouchers with Master Dossier binder. | **DONE** | [`5e6ee9e`](https://github.com/WPatryk/vlcHousing/commit/5e6ee9e) |
| **#27.0** | **Multi-Channel Property Ingestion Engine (Live Browser + Screenshot OCR + URL Scraper)** | • Universal 3-way property import hub in Housing Workspace (`URL fetch`, `Screenshot / Clipboard Image OCR`, `Paste raw snippet`).<br>• Live agent browser session integration with Human-in-the-Loop (HITL) CAPTCHA solving for anti-bot protected portals (Idealista/Fotocasa).<br>• Multimodal screenshot/clipboard image parser extracting rent price, surface m², rooms, exterior/floor status, amenities, and coordinates without network dependencies.<br>• Automated Drizzle schema mapping and Leaflet map pin auto-placement with 100% test coverage (18 unit tests). | **DONE** | [`feat/ticket-27-0-multi-channel-property-ingestion`](https://github.com/WPatryk/vlcHousing) |
| **#27.1** | **Service Worker & Pyrenees Offline PWA Cache** | • Native zero-dependency Service Worker (`public/sw.js`) with Cache-First app shell and static asset caching.<br>• Stale-While-Revalidate caching for all 6 statutory A4 printable dossiers (Pocket Card, Road Emergency, Pet Pass, Solvency, Warsaw Handover, LAU Audit, DGT) and Route A map tiles.<br>• Real-time offline status indicator (`OfflineStatusBar`) with bilingual EN/PL alerts for Pyrenees & border crossing network dead zones.<br>• 100% unit test coverage for PWA cache configuration (`service_worker_config.test.ts`). | **DONE** | [`feat/ticket-27-1-service-worker-offline-pwa-cache`](https://github.com/WPatryk/vlcHousing) |
| **#27.2** | **Live Check-in Telemetry & Receipt Capture Engine** | • Real-time road trip waypoint check-in logger with 1-click arrival timestamping, odometer tracking, and driver stint pace calculation (km/h).<br>• Fuel fill-up and toll receipt expense logger syncing directly to `relocationExpenses` under `fuel_tolls`.<br>• Dual-currency live budget variance tracking (under/over runway in EUR and PLN at 4.30 PLN/EUR) and rest stop safety compliance monitoring.<br>• Schema tables `transitLogs` and `transitReceipts` in SQLite/LibSQL with Server Actions and 100% test coverage (9 unit tests). | **DONE** | [`feat/ticket-27-2-live-checkin-telemetry-receipt-capture`](https://github.com/WPatryk/vlcHousing) |

---

## 🚀 Upcoming Iterations & Frontier Roadmap (Tickets #28.1 — #30.2)

| Ticket | Module / Feature Area | Key Deliverables & Architecture | Status | Blocked by |
| :--- | :--- | :--- | :---: | :--- |
| **#28.1** | **Cita Previa Assistant & Padrón / EX-18 Dossier Generator** | • Step-by-step appointment scheduling guide for Empadronamiento (*Ajuntament de València*) and NIE Verde / EX-18 (*Policía Nacional*).<br>• Prerequisite verification gating (rental contract, landlord IBI, Polish passport, proof of funds).<br>• High-fidelity A4 printable submission dossiers for Padrón and EX-18. | **PLANNED** | None (Immediate Frontier) |
| **#28.2** | **RIVIA Pet Register & Municipal Dog License Engine** | • Valencian regional pet registration workflow (*Consell Valencià de Col·legis Veterinaris*) and municipal dog census declaration (*Ley 2/2023*).<br>• 30-day statutory arrival window countdown timer and central Valencia veterinary clinic directory.<br>• High-fidelity printable A4 Spanish Veterinary Transfer Request. | **PLANNED** | #28.1 |
| **#29.1** | **DGT Vehicle Matriculation Submission Package & ITV Scheduler** | • 8-step vehicle matriculation manager executing Ley 38/1992 Art. 66.1.d 100% tax exemption (€2,730 potential tax saved on Volvo V60).<br>• ITV inspection scheduler, IVTM road tax filing (Valencia Ayuntamiento Modelo A601), and AEAT Modelo 06 submission package.<br>• Enhanced A4 printable DGT Matriculation Master Package. | **PLANNED** | #28.1 |
| **#29.2** | **Spanish Banking & SEPA Direct Debit Migration Utility** | • Utility transfer manager coordinating recurring bill migration to Spanish IBAN (Iberdrola/Endesa electric, Aguas de Valencia, telecom).<br>• Spanish IBAN checksum validation and bank identifier directory.<br>• High-fidelity A4 printable Spanish SEPA Direct Debit Mandate (*Orden de Domiciliación de Adeudo Directo SEPA*). | **PLANNED** | #28.1 |
| **#30.1** | **GitHub Actions CI/CD Verification Workflow** | • Continuous integration pipeline (`.github/workflows/ci.yml`) triggering on PRs and pushes to `master`.<br>• Automated `pnpm lint`, `pnpm test`, and `pnpm build` across Node.js 20.x environment with store caching. | **PLANNED** | None |
| **#30.2** | **Automated Turso Cloud Backup & Disaster Recovery Scheduler** | • Automated scheduled workflow (`.github/workflows/backup-cron.yml`) generating timestamped JSON database backups.<br>• Disaster recovery restore runbook and export schema validation. | **PLANNED** | #30.1 |

---

## 🧪 Quality & Verification Gate Metrics

- **Unit Test Coverage**: **219/219 passing tests** across 35 test suites (`pnpm test`).
- **Production Build**: **Zero compilation/type errors** (`pnpm build`).
- **Browser Accessibility**: **0 console errors** and $\ge 44\text{px}$ touch targets verified with Chrome DevTools MCP.
- **Architectural Isolation**: 100% of financial, telemetry, and emergency calculations isolated in `src/lib/calculators/`, `src/lib/export/`, and `src/lib/pwa/`.



