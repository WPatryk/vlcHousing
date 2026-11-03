# Warsaw ➔ Valencia Relocation & Housing Assistant

Centralized command center and digital assistant for managing the end-to-end relocation from Warsaw to Valencia, including Valencia rental/purchase property hunting, moving logistics, timeline bureaucracy, pet travel, partner task allocation, financial planning, and Spanish tenant solvency underwriting.

## Language & Domain Terms

### Visible English and Polish

Visible labels use the everyday terms in [the language guide](docs/language-guide.md), rather than the internal module names below. Technical definitions and their “Avoid” notes describe domain distinctions; they do not require technical wording on buttons or screens. For example, a **Check-in** is shown as a "position update", a **Pinned Anchor** as a value kept fixed, a **Held Stop** as tentative, a **Locked Stay** as a booked stay, a driving allowance as driving hours, a driving block as a driving stretch, and the R1–R3 corridors as named routes.

**Overview / Przegląd**: the starting section showing the household's move.

**Preparation progress / Postęp przygotowań**: the existing weighted readiness score, shown with the parts of the move and unfinished tasks. A high score is not legal approval, a confirmed booking, or proof that every requirement is met. The four weights and thresholds remain unchanged.

**Stage / Etap**: the selected part of the move used to filter tasks. Task titles, descriptions and partner names stay as saved; stage, topic, status and shared-owner labels use the selected screen language.

**Handover document / Protokół zdawczo-odbiorczy**: the Polish apartment handover document. Its preparation form uses the selected screen language. Meter readings and key counts stay on the open page and enter its document; they are not saved inventory edits. The inventory itself uses confirmed server saves.

**Finding a home / Szukanie mieszkania**: importing or entering a listing, comparing homes and recording contact/viewing status. Listing titles, addresses, notes and messages stay as entered. “Accepted” is the saved listing status; it is not an insurer decision.

**Rent as a share of income / Czynsz jako część dochodu**: the existing affordability ratio, after subtracting loan payments and adding positive Warsaw rent when selected. The 35% comparison is an estimate, not insurer approval. *Seguro de Impago* is insurance against unpaid rent.

**Money and budget / Finanse i budżet**: income after tax and ZUS, Warsaw rental surplus, savings, moving expenses and the partners' share of costs. Income/rent/savings changed in this section are temporary trial numbers; expenses are saved. Housing calculator changes use the existing profile save. An “estimated” expense is distinguished from a booked or paid expense.

**Landlord documents / Dokumenty dla wynajmującego**: documents and generated messages for a Spanish recipient. The interface explains their Spanish language and asks the person to check the details. Preparation does not mean that an insurer has accepted an application. The printed solvency summary says the applicants prepared it and that it is an estimate.

**Document language / Język dokumentu**: the language a printout is written in, chosen for whoever receives it: Spanish for Spanish offices, landlords and insurers; Polish for the Warsaw handover record; English for the EU pet travel pass; the screen language for the household's own records (emergency information, pocket card, rental contract check, tax summary). It is separate from the screen language: a Spanish form stays Spanish when the screen is Polish.

**Calendar file / Plik kalendarza**: a one-time copy of dates and tasks. Its app-written labels use the screen language chosen when it is downloaded; saved task text stays as saved. A calendar subscription is refreshed by the calendar app and stays in English.

**Car registration / Rejestracja auta (DGT)**: registering the household car in Spain: COC, ITV inspection, Valencia road tax (IVTM), Modelo 06, the DGT application, plates, insurance and deregistering in Poland. The **Modelo 06 exemption** removes the registration tax (IEDMT) only when it is filed within 60 days of the padrón, after at least 6 months of owning the car and 12 months of living outside Spain. The 60-day slider is a what-if, not a tax decision.

**Pet steps / Kroki dla zwierząt**: the household's own vet, document and travel steps for its pets. Their names, notes and rules stay as saved. The vet clinic list is a saved list, not a verified directory.

**Sections / Sekcje**: the nine areas of the app, grouped as **Plan and budget / Plan i budżet** and **Moving and settling in / Przeprowadzka i nowe miejsce**. A section is still called a workspace internally.

**Search / Wyszukiwanie**: search across sections, actions and saved items. Saved names and notes retain their original language.

**Target arrival / Docelowy przyjazd**: when the household wants to arrive, distinct from the arrival the trip plan calculates. Shared setup and settings edit this target; departure remains a separate trip value.

**App status and backups / Stan aplikacji i kopie zapasowe**: connection and sign-in information plus a downloadable copy of saved data. An unavailable status check is not evidence of a local or healthy database.

**Offline / Brak połączenia z internetem**: previously opened pages may be available. It does not mean every document or map is cached, and plan/hotel changes still require a connection.

### Relocation Readiness Index & Macro Progress HUD

**Relocation Readiness Index (`readiness_index.ts`)**:
The weighted 0–100% composite macro progress calculation engine assessing relocation readiness across the 4 core flight plan milestones: Warsaw Exit (25%), Cargo & Logistics (25%), Housing & Solvency (25%), and Valencia Landing (25%).
_Avoid_: Task counter, percent complete, simple average

**Readiness Tier**:
The three-tier macro status classification derived from the composite score: *Attention Needed* (<50%), *On Track* (50–79%), and *Departure Ready* (≥80%), providing immediate clarity on flight plan execution health.
_Avoid_: Status badge, stage name

**Macro Progress HUD (`RelocationReadinessCard.tsx`)**:
The high-visibility overview card embedded in Mission Control featuring a circular SVG radial progress gauge, 4-pillar progress bars, an expandable detailed breakdown drawer, and 1-click ranked immediate action boosters.
_Avoid_: Progress widget, stats box

### Users, Authentication & Ownership

**Relocation Partner**:
An assigned owner of tasks, cargo boxes, document submissions, or property candidate viewings: `Patryk`, `Marlena`, or `Both`.
_Avoid_: User, assignee, collaborator

**Partner Session Gate**:
Secure HMAC SHA-256 signed session cookie (`vlc_partner_session`) authenticating partners with configured PINs for 90 days with automatic context switching. Non-test environments require `SESSION_SECRET`, `APP_PIN_PATRYK`, and `APP_PIN_MARLENA`.
_Avoid_: Simple password, token login

### Multi-Regime Polish B2B Income Engine & Financial Modeling

**Multi-Regime Polish B2B Income Engine (`currency_converter.ts`)**:
The comprehensive statutory Polish tax calculation engine supporting Ryczałt ewidencjonowany (8.5%–17% with 3-tiered health contributions), Podatek liniowy (19% flat on profit with 4.9% health floor), Skala podatkowa (12%/32% progressive with 3,600 PLN/yr tax-reducing amount and 30,000 PLN tax-free amount), deductible business costs (*Koszty uzyskania przychodów*), and flexible ZUS social tiers (*Pełny standard ~1,600 zł*, *Mały ZUS Plus*, *Ulga na start 0 zł*).
_Avoid_: Simple tax calc, flat percent

**Partner Income Card (`PartnerIncomeCard.tsx`)**:
The interactive financial configuration card featuring a 2-pill toggle (B2B vs Flat Net salary), expandable tax drawer with dynamic rate/deductibles inputs, ZUS tier selector, and real-time statutory deductions breakdown (BASE, TAX, ZUS, HEALTH).
_Avoid_: Income widget, salary box

**Interactive Partner Expense Split Slider (`RunwaySettlementCard.tsx`, `relocation_runway.ts`)**:
The dynamic multi-partner expense allocation and rebalancing control featuring configurable split ratios (0%–100%), quick presets (`50/50`, `60/40`, `70/30`), 1-click income-proportional matching derived from multi-regime B2B take-home earnings, and live EUR/PLN settlement balances.
_Avoid_: Hardcoded 50/50, manual balance calculator

**Single Financial Source of Truth (`solvency_dossier.ts`, `SolvencyDossierModal.tsx`, `HousingSolvencyCard.tsx`)**:
The centralized architectural pipeline binding tenant solvency underwriting, Spanish default insurance calculations (*Seguro de Impago*), and housing affordability directly to verified B2B net earnings and profile defaults with visual sync status indicators and direct navigation deep-links.
_Avoid_: Disconnected income inputs, duplicate financial forms

### Categorized Workspace Navigation & Layout

**Categorized Workspace Navigation (`CommandCenterApp.tsx`, `MobileNav.tsx`)**:
The nine sections are grouped into **Plan and budget** (Overview, Dates and tasks, Money and budget) and **Moving and settling in** (Find a home, Warsaw handover, Packing and parcels, Pet travel, Road trip, Life in Valencia). Numeric shortcuts `1`–`9`, `Alt+Left/Right`, the mobile menu and `?tab=...` navigation remain unchanged.
_Avoid_: Tab list, generic menu

### Universal Search & Command Palette

**Command Palette (`CommandPaletteModal.tsx`)**:
The keyboard-driven modal HUD triggered anywhere via `Cmd+K`, `Ctrl+K`, `/`, or the header search button, enabling immediate search, filtering, and tab switching across the relocation command center.
_Avoid_: Search popup, search dialog, quick bar

**Multi-Domain Search Indexer (`command_palette_index.ts`)**:
The zero-dependency indexing and fuzzy/substring scoring engine indexing properties, cargo boxes, tasks, Warsaw handover items, pet travel care, 10 statutory dossiers, and 9 workspace tabs with bilingual keyword resolution, diacritic normalization, and partner attribution filtering.
_Avoid_: Flat search, query loop, string contains

### Housing & Rentals

**Rental Property**:
A residential property listing in Valencia evaluated for long-term (*vivienda habitual*) or seasonal (*temporal*) lease.
_Avoid_: Flat, let, accommodation

**Purchase Property**:
A residential property listing in Valencia evaluated for long-term home ownership.
_Avoid_: Buy property, real estate asset

**Fianza**:
Mandatory legal deposit under Spanish Tenancy Act (LAU Art. 36.1) deposited with the regional housing registry (EVha in Valencia) — 1 month for habitual residence, 2 months for seasonal.
_Avoid_: Bond, security fee

**Garantía Adicional**:
Supplementary security deposit or bank guarantee requested by the landlord, legally capped at a maximum of 2 months' rent under Spanish Law 12/2023 for primary residences (LAU Art. 36.5).
_Avoid_: Extra deposit, secondary guarantee

**Seguro de Impago**:
Rental default insurance policy contracted by landlords requiring strict tenant solvency proof (rent must not exceed 30–35% of verifiable net monthly earnings). Underwritten in Spain primarily by ARAG, Caser Seguros, Mutua de Propietarios, and DAS.
_Avoid_: Rent insurance, tenant protection

**Tenant Solvency Dossier (*Dossier de Solvencia*)**:
The formal Spanish financial report summarizing combined household net earnings, Polish B2B standing (CEIDG / PIT-36L), Warsaw rental yield offset, DTI effort ratio (<35%), liquid reserves coverage, and verified document checklist for insurance underwriters and real estate agencies.
_Avoid_: Proof of funds, financial pdf

**Landlord Inquiry Template**:
Customized Spanish contact messages generated across three tones: *Inmobiliaria Formal* (corporate agency), *Profesional Cercano* (warm landlord note), and *WhatsApp Rápido* (direct click-to-chat).
_Avoid_: Generic message, contact email

**Viewing Appointment Scheduler**:
A synchronized property viewing slot linked to candidate properties, Timeline milestones, and RFC 5545 `.ics` calendar feeds.
_Avoid_: Calendar meeting, viewing date

**Multi-Channel Property Ingestion Engine**:
The 3-way property import pipeline supporting direct portal URL parsing, live agent browser session extraction with Human-in-the-Loop (HITL) CAPTCHA solving for anti-bot protected sites (Idealista, Fotocasa, Habitaclia), and multimodal screenshot/clipboard image OCR parsing.
_Avoid_: Web scraper, flat parser

**Multimodal Listing Vision Extractor**:
The zero-network pixel-based parser converting screenshots or pasted clipboard images of rental listings into structured Drizzle property models (price, surface m², rooms, exterior, elevator, amenities, and Leaflet map pin placement).
_Avoid_: Image reader, screenshot tool


### Profile & Dynamic Configuration Engine

**Relocation Profile Configuration Engine**:
The centralized dynamic parameter registry stored in SQLite/LibSQL (`relocation_profile` table) and managed via `src/lib/calculators/relocation_profile.ts`. It provides a target arrival date (the deprecated `moveDate` mirror of `trip_plan`; see Departure / Arrival Anchors) and roof-box vehicle fields, origin/destination corridors, household companion-animal profile (pets remain, but do not ride in the car), vehicle payload limits, multi-partner B2B income models, Warsaw rental surplus offsets, and liquid reserve runways across all workspaces.
_Avoid_: Static config, hardcoded constants

**First-Run Onboarding Setup Wizard**:
A required cities-and-target-arrival form (`SetupWizardModal.tsx`) shown for incomplete setup. Pet, vehicle and financial details can be edited later in Settings. Legacy step branches are not reachable from the current form.
_Avoid_: Generic welcome modal, basic form

**Relocation Profile Settings Modal**:
A persistent 4-tab management modal (`SettingsModal.tsx`) triggered from the HeaderHUD settings gear button, enabling real-time editing and recalculation of the target arrival date (which updates the trip plan), pets, vehicle constraints, and household income models with instant database persistence and reset-to-defaults functionality.
_Avoid_: Preferences page, admin screen

### Relocation & Logistics

**Packing Channel**:
The assigned routing destination for a household item during relocation: `Car Trunk`, `Freight/Courier Van`, `Sell/Donate in Warsaw`, or `Buy in Valencia`.
_Avoid_: Shipping method, box type

**Trunk Payload Budget**:
The live car cargo calculation (default trunk 180 kg, vehicle max 450 kg) with Green (<75%), Amber (75–100%) and Red (>100%) alerts. Car-borne boxes have a placement: trunk, cabin or roof box. The **Roof Box Budget** is roof load limit (75 kg, including bars and the box) − roof bars (5 kg) − empty roof box (15 kg) = 55 kg for contents; it warns when over capacity and for any single roof item over 10 kg ("keep heavy items low"). Overall vehicle payload = passengers + trunk + cabin + roof contents. Roof items are never deleted when the roof box is un-fitted: they stay counted and a warning shows. Roof-box placement is rejected server-side when no roof box is fitted. A "roof box fitted" switch in Settings → vehicle turns the roof box on or off; the trunk budget starts from the saved trunk capacity, and the roof gauge is full red when capacity is zero and the roof holds items.
_Avoid_: Car limit, trunk size

**Multi-Carrier Courier Dispatch Hub (`CourierDispatchSection.tsx`, `cargo_budget.ts`)**:
The automated multi-carrier freight tracking engine normalizing tracking numbers into direct 1-click official tracking URLs across InPost (Paczkomat 25.0 kg & Kurier 30.0 kg), DPD (31.5 kg), DHL (31.5 kg), and GLS (31.5 kg), with 24-digit barcode auto-detection, dynamic overweight alerts, click-to-edit card ergonomics, event isolation, full action parity, and 6-second optimistic Undo deletion toast.
_Avoid_: DPD-only manager, shipping list, flat parcel viewer

**Moving Cargo Inventory**:
The structured catalog of personal possessions with volume, weight, priority, box numbering, and channel assignment.
_Avoid_: Packing list, item list

**Pet Transit Dossier**:
The complete mandatory compliance and travel package for pets moving to Spain (EU Pet Passport, ISO microchip, rabies vaccination, vet fitness certificate, and airline/road carrier booking).
_Avoid_: Pet papers, animal transport form

**Relocation Pipeline**:
The chronological phase-based roadmap reverse-scheduled from the target Moving Date ($T-90$, $T-60$, $T-30$, Moving Week, Day 1–30 Post-Arrival).
_Avoid_: Todo list, Gantt chart, task tracker

**Warsaw Exit Track**:
The checklist of administrative and physical tasks required to wind down life and residency in Poland (lease termination, utility cancellation, Polish tax status review).
_Avoid_: Poland tasks, leaving list

**Valencia Landing Track**:
The sequence of administrative registrations in Spain upon arrival (NIE acquisition, Spanish bank account, Empadronamiento, Cl@ve / Digital Certificate, SIP healthcare card, Spanish SIM).
_Avoid_: Spain tasks, onboarding list

**Relocation Runway**:
The total one-off capital required to execute the move (freight/fuel/tolls, temporary accommodation, rental move-in deposits, furnishing buffer, pet travel costs).
_Avoid_: Moving budget, cash reserve

### Warsaw Property & Rental Outgoing

**Warsaw Handover Protocol (*Protokół zdawczo-odbiorczy*)**:
The formal statutory A4 printable apartment handover sheet incorporating utility meter readings (Electricity kWh, Cold/Hot Water m³, Heating GJ), key & remote counts, room inventory condition, Polish Civil Code legal clauses (*art. 675 & art. 681 k.c.*), and dual signature blocks.
_Avoid_: Handover form, exit protocol

**Warsaw Handover Inventory**:
The structured room-by-room catalog of furniture, fixtures, appliances, and items staying in the Warsaw apartment for the incoming tenant, including condition status and replacement value.
_Avoid_: Leftover list, remaining stuff

**Warsaw Net Rental Yield**:
The net passive monthly cashflow generated from renting out the Warsaw primary residence ($\text{Gross Rent} - \text{Czynsz} - \text{Ryczałt Tax 8.5\%} - \text{Reserve}$) converted into EUR to fund Spanish living expenses.
_Avoid_: Warsaw rent, passive income

**Effective Spanish Rent**:
The net out-of-pocket housing cost in Valencia after deducting the Warsaw Net Rental Yield from the Spanish monthly rent.
_Avoid_: True rent, adjusted price

**Household Net Income Model**:
The aggregate verifiable monthly earnings combining Patryk's and Marlena's independent remote/B2B net earnings (selectable in EUR or PLN), minus existing debts, plus the Warsaw Net Rental Yield, used for Spanish *Seguro de Impago* solvency underwriting.
_Avoid_: Total salary, joint pay

**Valencia District Geospatial Zone**:
Geocoded district polygon boundaries and centroid metadata (Ruzafa, Benimaclet, El Botànic, El Carmen, El Cabanyal) displaying safety ratings, average rental/purchase prices per m², and live candidate property pins on an interactive Leaflet/OSM map canvas.
_Avoid_: Map bubble, neighborhood tag

### Cloud Sync, Diagnostics & Feeds

**Cloud Storage Engine**:
Dual-mode LibSQL database architecture connecting transparently to either local SQLite (`data/properties.db`) or remote Turso Cloud (AWS EU-West) via `@libsql/client` and Drizzle ORM.
_Avoid_: Central database, local db only

**Cloud Sync & Diagnostics HUD**:
The live telemetry status indicator in the top header displaying storage engine mode (`🟢 Cloud (Turso)` vs `🟡 Local (SQLite)`), roundtrip query latency in milliseconds, active partner session TTL, and 1-click full-database JSON snapshot backups.
_Avoid_: Status badge, ping tool

**Webcal Calendar Hub**:
Interactive subscription modal generating personalized RFC 5545 feed URLs with `webcal://` launch intent for Apple Calendar (iOS / macOS), direct Google Calendar subscribe hooks, token authentication, and live scannable QR codes for instant mobile synchronization.
_Avoid_: Calendar link, ics download only

**Valencia Atelier Mobile PWA**:
Standalone mobile progressive web application configured with `#FAF8F5` background, `#EA580C` terracotta accents, high-resolution SVG/PNG app icons, and verified touch targets $\ge 44\text{px}$ across sticky mobile bottom navigation.
_Avoid_: Mobile site, responsive web page

**Pyrenees Offline PWA Cache**:
The Service Worker cache separates static assets, previously fetched document/export responses and map tiles. Offline availability depends on what has been fetched and retained; the cache does not guarantee that every page, document or map is available.
_Avoid_: Browser cache, local storage dump

**Offline Status Indicator Banner (`OfflineStatusBar`)**:
The sticky banner shown when `navigator.onLine === false` explains that previously opened pages may be available and plan/hotel changes need a connection. It offers the existing pocket-card and document shortcuts without claiming their contents are cached.
_Avoid_: Offline popup, error toast

### Legal, Tax & Document Binding

**LAU Rental Contract Auditor**:
The statutory Spanish lease agreement clause analyzer verifying compliance with *Ley de Arrendamientos Urbanos* and *Ley 12/2023* (0€ tenant agency fees, 1-month fianza + max 2-month garantía adicional cap, 5-year extensions, IRAV rent indexation, early termination limits, and landlord habitability maintenance).
_Avoid_: Contract checker, lease scanner

**Spanish Tax Residency & Autónomo Simulator**:
The multi-regime fiscal model evaluating net monthly retained income under Spanish Autónomo (Tarifa Plana €80 / RETA + Valencian IRPF brackets), Polish B2B Ryczałt (8.5%/12%), and Beckham Law (*Art. 93 LIRPF* 24% flat), incorporating the 183-day Double Tax Treaty (DTT) tie-breaker rule.
_Avoid_: Tax calculator, salary tool

**Relocation Master Document Binder**:
The list of the app's 11 printable A4 documents (shown as "Documents to print"), each with its purpose, document language, preview and completeness check. It does not verify the documents; the household checks the details before printing.
_Avoid_: Doc folder, all pdfs

**Route A Transit Packing Protocol**:
The cross-border vehicle equipment checklist (2x warning triangles, high-vis vests, Crit'Air vignette, DGT Art. 18.1 pet harness) and pet comfort interval calculator (every 3.5 hours or $\le 350\text{km}$) with water reserves and cooling guidelines.
_Avoid_: Car checklist, road items

**Route A Telemetry & Fuel Variance Logger**:
The expense and pace telemetry engine compares receipts with a computed budget for the active route (see **Route Cost Estimate**) and uses the active-route or default Route Catalog distance for remaining distance and ETA. The old fixed €662.33 runway is gone from the calculation; it is not a verified route quote.
_Avoid_: Fuel list, gas calculator

**Overnight Stay Vault**:
Suggested nights come from the saved plan; hotel details and lock/cancel state are shared between both partners through `trip_overnight_stays`. Supports 0–6 nights and a saved default night rate (€100). A garage passes only when its height is at least the measured vehicle height plus 0.05 m; an unknown vehicle or garage height never passes. Locked stays keep booked-address navigation and QR check-in passes. The vault and pass carry no pet fields; household pet services and the pocket-card pet panel remain, and no animals ride in the car. Legacy hotel fixtures and booking references were removed in #41.3.
_Avoid_: Pet-friendly hotel vault, hotel list, booking tracker

**European Corridor Breakdown Protocol Engine**:
The multilingual roadside emergency dispatch system specifying statutory highway safety protocols across Poland (A2 helpline), Germany (ADAC 22 22 22 / Notrufsäule), France (Orange Call Boxes / exclusive motorway towing), and Spain (DGT 061), featuring a 1-click WhatsApp GPS emergency location beacon.
_Avoid_: Tow truck guide, emergency text

**Transit Pocket Card**:
The existing foldable four-panel A4 card uses the current saved trip for route emergencies, equipment/toll notes and booked hotel contacts. The pet panel stays unchanged; missing vehicle credentials are labelled. See **Saved Trip Document Snapshot** for loading and PDF behavior.
_Avoid_: Pocket paper, printed sheet

### Document Export, Preview & Print Pre-flight Engine

**In-App Zoomable A4 Document Previewer & Print Pre-flight Hub**:
The interactive on-screen A4 viewport modal (`A4DocumentPreviewModal.tsx`) with authentic 210mm x 297mm (794px x 1123px) sheet geometry, React portal mounting to document.body, dynamic scale factor calculations (`calculateA4Scale`), discrete zoom step state machine (50%, 75%, 100%, 125%, Fit-to-Width), expandable pre-flight readiness drawer (`PreflightBadge.tsx`), direct `window.print()` isolation, and multi-channel dismissal (`Escape`, backdrop click, >=44px close button).
_Avoid_: Simple PDF viewer, iframe preview

**Document Pre-flight Completeness Validator**:
The statutory validation engine in `src/lib/export/document_preview_helpers.ts` validating data completeness across all 10 relocation dossiers (Solvency Dossier, Warsaw Handover, Pet Transit Pass, Road Emergency Pass, DGT Matriculation, LAU Lease Audit, SIP Healthcare, SEPA Mandate, RIVIA Pet Registration, Transit Pocket Card) before printing.
_Avoid_: Empty check, form validator

### Landing & Post-Arrival Bureaucracy Execution

**Cita Previa Assistant**:
The step-by-step appointment scheduling guide and official dossier generator for *Empadronamiento* (Ajuntament de València) and *NIE Verde / EX-18* (Policía Nacional), ensuring strict prerequisite verification (valid lease, landlord IBI, Polish passport, proof of funds) and generating high-fidelity A4 printable submission packets.
_Avoid_: Appointment bot, booking tool

**Tasa 790 Código 012 Fee Tracker**:
The administrative payment checklist and receipt manager calculating statutory fees (€12.00 per applicant under *RD 240/2007*) for EU Citizen Registration (NIE Verde), coordinating 3-copy PDF generation, Spanish bank mechanical NRC stamping, and submission verification.
_Avoid_: Police fee, tax form

**RIVIA Companion Animal Registration Engine**:
The statutory companion animal onboarding system managing regional registration with the *Consell Valencià de Col·legis Veterinaris* (RIVIA) within 30 days of arrival (*Ley 2/2023*), municipal census declaration (*Cens d'Animals de Companyia*), microchip verification for 2 cats, and printable A4 Spanish Veterinary Transfer Requests.
_Avoid_: Pet signup, vet registration form

**RIVIA Animal Registration (*Ley 2/2023*)**:
The statutory companion animal onboarding mandate under Valencian regional animal welfare legislation (*Ley 2/2023, de 13 de marzo, de protección, bienestar y tenencia de animales de compañía de la Comunitat Valenciana*) requiring all companion animals (dogs, cats, ferrets) imported into the Valencian Community to be formally enrolled in the *Registro Informático Valenciano de Identificación Animal* (RIVIA) via a licensed collaborating veterinarian (*veterinario colaborador habilitado*) within 30 calendar days of arrival.
_Avoid_: Vet checkup, pet sign-in, animal list

**30-Day Statutory Arrival Countdown Timer**:
The statutory compliance countdown calculated from the verified arrival date in the Valencian Community, alerting relocation partners with visual status badges: Green (15–30 days remaining), Amber (1–14 days remaining), or Red (expired/overdue registration incurring risk of administrative sanction under *Ley 2/2023*).
_Avoid_: Moving deadline, pet timer

**Collaborating Veterinarian (*Veterinario Colaborador Habilitado*)**:
A veterinary surgeon officially collegiate with the *Colegio Oficial de Veterinarios de Valencia* (ICOVV) granted authorized access to the RIVIA portal. Pet owners cannot self-register; the collaborating veterinarian must physically scan and verify the 15-digit ISO 11784/11785 microchip transponder, review the EU Pet Passport rabies vaccination history, process the interstate animal transfer (*cambio de comunidad autónoma*), and submit the electronic application.
_Avoid_: Local vet, private doctor

**RIVIA & Municipal Fee Breakdown**:
The official statutory administrative fee structure totaling €39.43 per companion animal: €25.00 vet registration fee payable to the collaborating veterinary clinic for RIVIA electronic processing + €14.43 municipal census fee payable via *Tasa del Censo de Animales de Compañía* to the Ajuntament de València.
_Avoid_: Vet cost, pet price

**Spanish Veterinary Transfer Request (*Solicitud de Transferencia RIVIA*)**:
The formal Spanish submission document generated as an A4 printable dossier containing owner NIE/passport data, Polish previous registry details (SAFE-ANIMAL / Weterynaryjny Identyfikator), animal microchip number, rabies validity dates, and dual veterinary certification signatures.
_Avoid_: Vet paper, transfer letter

**DGT Matriculation Submission Pipeline & ITV Hub**:
The 8-step vehicle import and tax exemption workflow executing *Ley 38/1992 Art. 66.1.d* (100% registration tax exemption saving €2,730 on Volvo V60), 60-day statutory countdown simulator, Valencia ITV station directory with online booking links, Valencia municipal road tax (IVTM Modelo A601), Agencia Tributaria Modelo 06, and DGT Tasa 1.1 plate assignment.
_Avoid_: Car import tool, car re-register

**Automated Turso Cloud Backup & Disaster Recovery Scheduler**:
The automated continuous backup workflow (`.github/workflows/backup-cron.yml`) and diagnostic snapshot validator (`src/lib/diagnostics/backup_scheduler.ts`) executing daily at 03:00 UTC and on-demand, generating schema-validated JSON database backups with 30-day artifact retention and zero-downtime restoration runbook (`docs/deployment-runbook.md`).
_Avoid_: Manual export, dump script

**SEPA Utility Direct Debit Migration Utility**:
The recurring bill migration coordinator transferring Spanish utilities (Iberdrola/Endesa electric, Aguas de Valencia, telecom fiber, and community fees) to the new Spanish bank account, generating official Spanish SEPA Direct Debit Mandates (*Orden de Domiciliación de Adeudo Directo SEPA*).
_Avoid_: Direct debit helper, utility switcher


**SIP Healthcare Registration Engine (*Tarjeta Sanitaria SIP*)**:
The statutory public healthcare onboarding engine managing registration with the *Conselleria de Sanitat Universal i Salut Pública* (Generalitat Valenciana). Determines neighborhood *Centro de Salud* assignment (Ruzafa, Botànic, Benimaclet, Pla del Real, Camins al Grau, Arrancapins/Patraix), coordinates 24h emergency point (PAC) lookup, allocates assigned primary care doctors (*Médico de Cabecera*), validates strict prerequisite gating (Empadronamiento < 3 months, NIE Verde/Passport), verifies S1 Form (Polish NFZ) vs Spanish Alta Autónomo (INSS) entitlement pathways, and renders high-fidelity A4 printable SIP Card Application Submission Dossiers.
_Avoid_: Health signup, medical bot, doctor form

**Primary Care Health Center & PAC (*Centro de Salud & Punto de Atención Continuada*)**:
The municipal public health center assigned based strictly on the residential Empadronamiento catchment area in Valencia. In addition to regular family medicine appointments, it identifies the designated *Punto de Atención Continuada* (PAC) providing 24/7 urgent primary medical care outside normal clinic operating hours.
_Avoid_: Local clinic, hospital desk

**Primary Care Doctor (*Médico de Cabecera / Médico de Familia*)**:
The designated general practitioner assigned to each registered resident in the Valencian Community responsible for routine consultations, chronic care management, referrals to specialized hospital consultations (*médico especialista*), and official prescription subsidization (*receta electrónica*).
_Avoid_: General doctor, family physician

**Form S1 Cross-Border Healthcare Entitlement (*Formulario S1*)**:
The official EU/EEA certificate issued by the Polish National Health Fund (NFZ - *Narodowy Fundusz Zdrowia*) granting posted workers, cross-border remote workers, or state pensioners and their dependents statutory full-coverage public healthcare in Spain financed by Poland under EU Regulation 883/2004.
_Avoid_: Polish health paper, EU insurance letter

### Security, Perimeter & Auth Hardening

**Constant-Time PIN Authentication Gate**:
The timing-attack-resistant authentication gate in `src/lib/auth.ts` utilizing the Web Crypto API (`crypto.subtle.digest('SHA-256')`) to normalize both user-supplied PIN inputs and stored partner credentials (`APP_PIN_PATRYK`, `APP_PIN_MARLENA`) into fixed 32-byte hash buffers before performing constant-time byte-by-byte comparisons. This prevents timing side-channel attacks and eliminates buffer length mismatch exceptions.
_Avoid_: String equality, token check

**Sliding-Window IP Attempt Throttling**:
The in-memory rate limiter in `src/lib/rate_limit.ts` enforcing a strict ceiling of 5 failed PIN attempts per 60-second sliding window per client IP address. Exceeding this threshold triggers exponential backoff lockout (starting at 60s cooldown) and returns HTTP 429 / lockout warnings with `retryAfterSeconds` telemetry. Includes self-cleaning garbage collection pruning expired IP windows every 5 minutes.
_Avoid_: Firewall block, sleep delay

**Production Content Security Policy (CSP) Perimeter**:
The enterprise HTTP response header perimeter configured in `next.config.ts` and validated at the edge in `src/middleware.ts`. Enforces `Strict-Transport-Security` (HSTS preload, 2 years), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, restrictive `Permissions-Policy`, and a strict Content Security Policy allowing Next.js App Router scripts/styles, OpenStreetMap (`*.tile.openstreetmap.org`) and CartoDB (`*.basemaps.cartocdn.com`) map tiles, and PWA Service Worker assets with edge `/sw.js` whitelist.
_Avoid_: Relaxed headers, wildcard CSP

**Universal PL ⇄ EN Localization & Linguistic Engine**:
The bilingual UI dictionary in `src/lib/i18n/translations.ts` and `LanguageContext.tsx` providing complete key parity between Polish and English. Strictly adheres to `/no-ai-slop` natural phrasing guidelines (eliminating machine-translated jargon and unnatural literal calques), providing instant language switching across all 9 workspaces, 25+ modals, form inputs, action sheets, print triggers, and partner attribution badges.
_Avoid_: Machine translation, half-translated UI







### Spanish Banking & SEPA Direct Debit Migration

**Spanish IBAN (*Código Internacional de Cuenta Bancaria*)**:
The 24-character Spanish account identifier (ES + 2 check digits + 20-digit CCC: 4 bank + 4 branch + 2 control digits DC + 10 account number) verified via dual-layer checksums: national Spanish Control Digits (DC1 & DC2) and European ISO 7064 MOD 97-10 algorithm.
_Avoid_: Account number, ES bank number

**SEPA Direct Debit Mandate (*Orden de Domiciliación de Adeudo Directo SEPA*)**:
The official European Payments Council (EPC) authorization document granting utility providers (Iberdrola, Aguas de Valencia, Digi), building communities (*Comunidades de Propietarios*), or landlords permission to debit recurring monthly living expenses directly from the Spanish IBAN with statutory 8-week refund protection under the SEPA Core Scheme.
_Avoid_: Direct debit form, autopay slip

**Creditor Identifier (*Identificador del Acreedor / CID*)**:
The standardized corporate entity code identifying authorized Spanish utility billers and companies within the SEPA network (e.g. ES08000A95748375 for Iberdrola, ES14000A46011980 for Aguas de Valencia).
_Avoid_: Company ID, biller code


### Reactive UI & Optimistic Action Engine

**Lightweight Toast Store (`toast_store.ts`)**:
The zero-dependency in-memory reactive state and subscription store dispatching tactile feedback on user actions (`showToast`, `dismissToast`, `dismissAllToasts`) with auto-dismiss timers (default 4000ms), queue limit enforcement, and action callbacks (`onClick`).
_Avoid_: Snackbar manager, notification alert queue

**Accessible Toast Viewport (`ToastContainer.tsx`)**:
The fixed viewport positioned above mobile navigation drawer and desktop corners, rendering ARIA live announcements (`role="region"`, `aria-live="polite"`, `role="status"`), Mediterranean Atelier palette styling (`#FAF8F5`, `#1C1917`), $\ge 44\text{px}$ touch targets, and tactile undo controls.
_Avoid_: Alert box, notification popup

**Optimistic Action Reconciliation**:
The immediate optimistic user interface update on high-frequency state changes (cargo box status transitions and property status updates) paired with an actionable *"Undo"* toast callback for error recovery. Task completion notifications wait for server confirmation; an uncertain response shows recovery guidance instead of a success message.
_Avoid_: Delayed spinner update, blocking wait

### UI Navigation & Ergonomics

**Unified Workspace Navigation Bar (`CommandCenterApp.tsx`)**:
The single high-contrast horizontal navigation bar rendering all 9 relocation workspaces (`Overview [1]` to `Valencia Landing [9]`) with counter badges, keyboard shortcut indicators (`[1]`–`[9]`), instant keyboard navigation (`1`–`9`, `/`, `Alt + ←/→`), and bidirectional URL search parameter synchronization (`?tab=<id>`).
_Avoid_: Multi-row navigation, duplicate flight plan stepper, tab dropdown

**Universal Dual-Currency Input Switcher (`DualCurrencyInput.tsx`)**:
The reusable currency input control providing instant nominal toggle between EUR and PLN (`[ € EUR | zł PLN ]`), live real-time counterpart conversion display (`≈ €X` / `≈ X zł`), face-value numeric preservation across currency shifts, and touch-optimized $\ge 44\text{px}$ segments across all budget forms and modal dialogs.
_Avoid_: Currency dropdown, locked-currency input, raw number field

**Multi-Partner Household Runway Engine (`RunwayTab.tsx`, `PartnerIncomeCard.tsx`, `HouseholdCommandCard.tsx`)**:
The granular financial planning and simulation engine providing separate income, tax regime (B2B Polish Ryczałt vs Flat Net contracts), social security (ZUS), health contributions, and individual liquid reserve tracking for both Patryk and Marlena alongside combined household cashflow aggregation, joint runway coverage, and Seguro de Impago solvency underwriting.
_Avoid_: Single-user budget, blended lump-sum salary, flat expense sheet

### Autonomous Agent Orchestration & Execution Infrastructure

**Parallel Wave Execution Engine (`execute-parallel`)**:
The multi-ticket concurrent implementation coordinator executing up to 5 independent roadmap tickets in isolated branch worktrees (`Workspace: "branch"`). Orchestrates pre-flight conflict scouting, atomic subagent dispatch, worker lifecycle gating (TDD, pure logic domain isolation, DevTools MCP verification, and $\text{CC} \le 10$), sequential rebasing into `master`, and unified verification gating.
_Avoid_: Thread pool, async batcher, concurrent runner

**Type-Safe Server Action Pipeline (`safe_action.ts`)**:
The standardized Zod validation wrapper `createSafeAction(schema, handler)` that guarantees runtime input validation, unhandled exception containment, and typed response payloads conforming to `{ success: true, data: T } | { success: false, error: string, fieldErrors?: Record<string, string[]> }`.
_Avoid_: Unchecked action handler, raw FormData parser

**Typed Test Mock Factories (`tests/fixtures/factories.ts`)**:
The centralized mock entity creation functions (`buildMockProperty`, `buildMockCargoBox`, `buildMockExpense`, `buildMockTask`, `buildMockProfile`, `buildMockHandoverItem`) providing schema-compliant default test objects with type-safe partial override capabilities to eliminate test suite drift.
_Avoid_: Inline ad-hoc mock objects, hardcoded JSON fixtures

**Playwright E2E Regression Suite (`playwright.config.ts`, `e2e/`)**:
The automated end-to-end user journey suite drives Chromium against its own Next.js server across authentication, property ingestion/CRUD, cargo payload calculations, Warsaw handover meter ledgers, runway expense settlement, and statutory A4 printable dossiers. A focused iPhone-class journey proves the mobile drawer and registered-service-worker offline shell. Export, backup, and diagnostics contracts reject anonymous requests. Each run recreates and seeds `.e2e/properties.db`; it cannot use the developer database or Turso. It is a pull-request CI gate with retained failure diagnostics.
_Avoid_: Unit test runner, mock-only integration test

**Requirements Traceability Matrix (RTM) & Wave 6 E2E Strategy**:
The RTM records browser-test scope and current limitations; it is not a coverage percentage or release metric. Tier 1 statutory, transit, and property-ingestion journeys exist. The approved hardening queue is [RD-41](https://github.com/WPatryk/vlcHousing/issues/19) through [RD-46](https://github.com/WPatryk/vlcHousing/issues/24): trustworthy assertions, Partner Session Gate enforcement, CI, mobile/offline coverage, authenticated exports, and mutation/ingestion integration contracts.
_Avoid_: Ad-hoc testing, unmapped specs, untraced coverage

**Client Form Hardening Engine (`form_validators.ts`)**:
Standardized client-side validation, inline field error rendering (`fieldErrors` in `text-rose-600 text-xs`), loading spinners (`isPending`), disabled buttons on submission, automatic clean form resets, and robust multi-channel modal dismissal (`Escape` key, backdrop click, and $\ge 44\text{px}$ touch targets).
_Avoid_: Unchecked form, unhandled action rejection


### Adaptive Trip Planner — Route Catalog

**Route Catalog (`src/lib/routes/`)**:
The sourced offline dataset for four Warsaw–Valencia corridors and two Polish entry legs. R1 plus PL_S8_A4 is the default selection. Total distance is derived from segment road kilometres; uncertain prices and rules retain provenance and confidence.
_Avoid_: Fixed Route A distance, live routing API, guaranteed toll quote.

**Entry Leg**:
The Polish approach: S8/A4 through Wrocław, Görlitz and Dresden, or A2 through Poznań, Świecko and Leipzig. New S8 trips continue via Chemnitz and Hof on A72; A2 joins at Hermsdorfer Kreuz as before. The choice is editable before progress and stays fixed once a check-in is recorded or waiting to sync.
_Avoid_: Interchangeable city endpoints, a separate complete route.

**German Connection**:
The German road layout used by the shared trip: A72 through Chemnitz and Hof for new S8 trips, or the original road through Hermsdorfer Kreuz; A2 keeps its existing road. Empty old S8 trips adopt A72 when opened, while progress, saved stays and explicit original-path choices retain their connection so those records keep their meaning.
_Avoid_: Corridor switch, progress conversion, automatic booking release.

**Route Segment**:
A directed road section between two consecutive route nodes, with road kilometres, typical driving minutes, offline geometry, road identifiers, fuel default, toll records and seasonal rules. Cumulative kilometres are derived by kmFromStart, never stored a second time.
_Avoid_: Straight-line distance, cumulative checkpoint kilometre field.

**Seasonal Rule**:
A sourced equipment obligation attached to a segment: a dated_zone uses a recurring calendar window, while weather_triggered applies when specified road conditions occur. French qualifying tyres OR carried chains/socks are alternatives; German wintry-condition tyre requirements cannot be satisfied by carrying chains. Unverified zone applicability must not become a confirmed compliant result.
_Avoid_: One Europe-wide winter rule, chains always sufficient, automatic whole-department restriction.

**Overnight Candidate**:
A corridor town suggested for a hotel search, not a booking or verified secure-parking guarantee. Parking security, availability, detour distance and roof-box clearance must be checked with the actual accommodation. A border-town node can also carry overnight search notes.
_Avoid_: Booked hotel, verified garage height, mandatory stop.


### Adaptive Trip Planner — Planner Engine & Persistence (W2)

**Driving Block**:
An uninterrupted stretch of driving within one day, preferred 4h and at most 5h, with a 15-minute stop mid-block; at most two per day, separated by a 60-minute main break.
_Avoid_: Leg, stint.

**Day-specific Driving Allowance**:
The maximum driving time chosen for a local trip date, with breaks counted separately. **Today only** applies to that exact date and expires by date, even after reopening. **Every remaining day** applies from that date onward; earlier dates keep their rules. An exact-date exception takes priority over a remaining-days default. Block lengths, block count, daylight rules and bookings still constrain what can be driven. Time already driven today is estimated only from today's check-in, counted from the last check-in before today (else the saved day start); an earlier-date check-in counts as no driving today.
_Avoid_: Extra recorded progress, permission to skip breaks, booking change.

**Departure Exception**:
A chosen local start time for one later trip date, for example 09:30 on 4 November. That date starts at that time on the clock of the place the day starts; every other date keeps the normal earliest start. It does not move a pinned trip departure or a day already under way (a check-in today), and today and earlier dates cannot be changed. Clearing it restores the normal start. A change that would drop a held stop or make a booked night unreachable cannot be saved.
_Avoid_: Departure anchor, new normal start, booking change.

**Pinned Anchor**:
One of departure time, arrival time or number of days fixed by the household; exactly two are pinned and the planner derives the third. With departure + arrival pinned, arrival is a target/deadline and the plan uses the minimum number of days.
_Avoid_: Deadline (as a synonym for all anchors), target date.

**Slack**:
Minutes to spare between the planned arrival and the pinned arrival; negative means late. Zero when no arrival is pinned. Stored as `slack_minutes` next to the target arrival and the scheduled arrival.

**Locked Stay**:
A booked overnight at a named node and night number; a fixed waypoint the planner solves around and never moves. Consecutive nights at one node are allowed and cost no driving.
_Avoid_: Suggested stop, held stop, overnight candidate.

**Re-plan**:
Planning only the kilometres beyond a given position, starting at the position's time, keeping locked stays and pins.

**Departure / Arrival Anchors**:
`trip_plan` holds the household trip. Two of departure, arrival and day count are pinned; the engine derives the third. The default household trip pins arrival 2026-11-06 15:00 Europe/Madrid and 4 days, so departure is derived as 2026-11-03 07:00 (scheduled arrival 14:22, slack 38 minutes; no longer provisional). The countdown targets departure until it passes, then arrival; Warsaw items, handover, pet departure and travel-document validity follow departure, Spain items follow arrival, and the Master Dossier and emergency print view show both. `relocation_profile.moveDate` is a **deprecated** mirror of the arrival date kept in sync by `updateRelocationProfileAction`, `saveSetupCoreAction` and `saveTripSettingsAction`; new code uses `getTripDeparture` / `getTripArrival` / `getNextTripAnchor`. The retired fixed-date trip (Nov 15–18, 2,650 km) is history only.
_Avoid_: Move date, single trip date, provisional departure.

**Additive vs Destructive Migration**:
Startup applies only additive, idempotent schema steps (create missing tables and columns, default `trip_plan` row) on every environment including Turso. Startup runs one call at a time per server process. Fixture purge, sample-milestone replacement and `move_date` mirror re-sync are destructive: they run on local SQLite only and in production only as an approved step of `docs/deployment-runbook.md`.
_Avoid_: Auto-migrate production data.

### Route Costs, Check-ins & Daylight (W3)

**Route Cost Estimate**:
Per-segment fuel, country tolls, vignettes and planned hotel nights for the selected route and pinned plan. Unverified tolls prevent a full quote: known costs stay a separate subtotal and cheapest markers need complete quotes. The expense budget uses a labelled legacy €92 French toll estimate in place of the whole French subtotal. The trip plan saves the default hotel night rate (€100); locked stays override it. Route comparison cards (collapsed once the trip has started) and the trip settings panel are part of the Road Trip workspace.
_Avoid_: Verified quote, total toll price, cheapest route.

**French tolls unverified**:
French motorway toll amounts in the Route Catalog are unknown (NaN), never zero. Route cards show them as unverified and any total that includes them is incomplete.
_Avoid_: Free, 0 EUR, assumed toll.

**Check-in**:
A timestamped household position recorded by tap, confirmed GPS snap or odometer. The latest instant determines position; equal instants prefer tap, then odometer, then GPS. An odometer departure reading establishes the 0 km baseline. A check-in belongs to the route it was tapped on (`route_id`); progress uses only the active route's check-ins, and rows without a route (saved before route stamping) count for the active one.
_Avoid_: Continuous tracking, inferred live location.

**Route switch**:
A change of the active corridor that needs confirmation when that corridor has check-ins; switching back restores its progress without deleting history. An older form, re-plan apply or a **Restore** cannot restore a corridor or entry leg that has since changed.
_Avoid_: Reset progress, delete check-ins.

**Off-route**:
A GPS fix more than 25 km from the selected catalog polyline. It is shown as off-route and cannot be saved through GPS confirmation; the user can choose a checkpoint or odometer instead.
_Avoid_: Automatically rerouted, verified road location.

**Check-in Outbox**:
Pending check-ins durably stored on the originating browser before submission. Writes leave only after server acknowledgment or reconciliation with an identical saved payload. Server rejections remain visible for discard; transport failures stay queued. Replay happens while the card is mounted, on reconnect, remount or manual sync. This is not database-enforced exactly-once delivery. The card that shows and feeds the outbox sits in the Road Trip workspace, and the queue refreshes server check-ins before dropping an acknowledged entry.
_Avoid_: Shared unsynced position, background GPS tracking.

**Offline Daylight Provider**:
Pure NOAA/Meeus calculation for a calendar date and decimal latitude/longitude, returning UTC sunrise, sunset and civil dusk. Invalid inputs or absent polar events throw `RangeError`. It is the default `DaylightProvider`: day cards show sunrise and sunset, and after-dark warnings give the minutes before sunrise or after sunset. The saved trip stays daylight-free, so `forbid` mode cannot block saving; in `forbid` mode future driving waits for sunrise and uses daylight-safe block endpoints and overnight choices. Pinned departure remains the first drive start; recorded progress is a lower bound and can wait for daylight. Impossible pins yield an infeasible diagnostic plan (D12). See `docs/research/daylight-model-2026.md`.
_Avoid_: Live weather, sunset guarantee.

**Placement**:
Where a car-borne cargo box rides: trunk (default), cabin or roof box. Only roof-box placement draws on the **Roof Box Budget** (see **Trunk Payload Budget**).
_Avoid_: Channel, destination.

### Re-plan Options & Overnight Stays (W4)

**Target Arrival** vs **Scheduled Arrival**:
The target arrival is the pinned instant the household must meet (`trip_plan.arrival_at`). The scheduled arrival is when the plan actually reaches Valencia; **Slack** is the gap between them. Neither silently replaces the other: a re-plan option shows both, and moving the target needs confirmation.
_Avoid_: ETA (for either), deadline.

**Re-plan Option**:
A ranked proposal from the current position at an explicit time: extend today, start earlier tomorrow, add a night, shift the arrival or change a suggested stop when behind schedule; finish earlier or take a longer break when ahead. It carries a candidate plan, the proposed settings and suggested stops, the hotel-only cost change, and whether it moves the target arrival. Nothing is saved until the household applies it; Undo afterwards opens the **Previous Plan** restore preview.
_Avoid_: Reroute, alternative plan, fix.

**Requires Unlock**:
A re-plan option that would move a **Locked Stay**. It is never applied and the workspace says a booked stay is in the way; the household must first remove that booking from the app themselves.
_Avoid_: Blocked, conflict.

**Tonight’s Stop**:
The listed route town planned for the next overnight on today’s trip date, or the first trip night before departure. A choice is a plan change from recorded progress, never a check-in; a remaining driving-time request excludes breaks but still respects day rules, daylight and fixed bookings.
_Avoid_: Arbitrary-town routing, recorded arrival, hotel reservation.

**Tentative Hotel**:
A named hotel kept with a held overnight stop, including its address and optional booking link, without claiming a reservation exists. It can be changed or released while it remains unbooked.
_Avoid_: Booked hotel, confirmed availability.

**Booked Hotel**:
A hotel the household explicitly marks as reserved, with a fixed overnight town and night until it is explicitly released. Releasing it in the app does not cancel the reservation with the hotel.
_Avoid_: Automatic reservation, cancellation with the hotel, tentative hotel.

**Suggested Stop** and **Held Stop**:
A suggested stop is a planner-chosen overnight town for a night with no booking. Applying a re-plan option holds its suggested stops: the plan keeps using them as planning constraints, but they remain unbooked and can be released ("Remove tentative stop"). A held stop that no longer fits is dropped from the plan with a notice. Neither is a **Locked Stay**: only a booked night entered by the household is locked.
_Avoid_: Reserved night, booked stop, pinned stop.

### Active Route Reference (W5 #41.8)

**Active Route Map**:
The selected composed catalog polyline, including the saved Polish entry leg, with borders, the last recorded active-route position and locked/held/suggested overnight states. Route switching stays in the existing cards with confirmation and stale-write protection. No check-in means no position marker. This is a trip reference; Google Maps handles navigation/offline maps. Neighbourhood and housing geography stays unchanged.

**Saved Trip Document Snapshot**:
The existing folding pocket card and emergency dossier read current saved route, equipment and stays when opened, including master-dossier previews. The card keeps four compact panels, route emergencies/toll notes, booked hotel contacts and its unchanged pet panel. The emergency dossier holds the detailed day plan, addresses and booking references. Only locked stays are bookings. Departure, target arrival and saved scheduled arrival remain distinct; missing credentials and incomplete tolls remain labelled. R3 includes sourced Swiss numbers and vignette notes. Regenerate exported PDFs after saved changes; no custom offline snapshot/download feature is added.

### Complete Trip Saves (#66)

**Complete Trip Save**:
A shared trip adjustment whose settings and related held stops become the saved plan together, or all remain as they were if saving fails.
_Avoid_: Best-effort reversal, partly saved adjustment.

**Plan Version**:
The revision of the household's saved trip settings and stays. Each successful plan or stay edit advances it; recording progress does not.
_Avoid_: Check-in revision, partner-specific plan.

**Outdated Screen**:
A screen showing a plan version older than the household's latest saved edit. It must reload the shared plan before it can save changes.
_Avoid_: Lost edit, silent overwrite.

**Previous Plan**:
The one complete plan replaced by the latest successful plan or hotel edit, shared by both partners after reopening, including day rules, overnight towns and saved hotel details and states.
_Avoid_: Timeline, plan history, previous recorded position.

**Restore**:
An explicit return to the previous plan's saved intent, previewed from current time and recorded progress, with current bookings protected and acceptance before moving the target arrival. It changes hotel state in the app only, never a reservation with the hotel.
_Avoid_: Rewind progress, restore an outside reservation, automatic booking release.
