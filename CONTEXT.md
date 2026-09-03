# Warsaw ➔ Valencia Relocation & Housing Assistant

Centralized command center and digital assistant for managing the end-to-end relocation from Warsaw to Valencia, including Valencia rental/purchase property hunting, moving logistics, timeline bureaucracy, pet travel, partner task allocation, financial planning, and Spanish tenant solvency underwriting.

## Language & Domain Terms

### Users, Authentication & Ownership

**Relocation Partner**:
An assigned owner of tasks, cargo boxes, document submissions, or property candidate viewings: `Patryk`, `Marlena`, or `Both`.
_Avoid_: User, assignee, collaborator

**Partner Session Gate**:
Secure HMAC SHA-256 signed session cookie (`vlc_partner_session`) authenticating Patryk (PIN `1234`) and Marlena (PIN `5678`) for 90 days with automatic context switching.
_Avoid_: Simple password, token login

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

### Relocation & Logistics

**Packing Channel**:
The assigned routing destination for a household item during relocation: `Car Trunk`, `Freight/Courier Van`, `Sell/Donate in Warsaw`, or `Buy in Valencia`.
_Avoid_: Shipping method, box type

**Trunk Payload Budget**:
The live vehicle cargo weight limit calculation (default 350 kg) warning against car overloading with Green (<75%), Amber (75–100%), and Red (>100%) alerts.
_Avoid_: Car limit, trunk size

**DPD Courier Dispatch Hub**:
The automated freight tracking system normalizing package tracking numbers into direct 1-click official tracking URLs alongside a box sealing & fragile labeling checklist.
_Avoid_: Shipping manager, parcel list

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

### Legal, Tax & Document Binding

**LAU Rental Contract Auditor**:
The statutory Spanish lease agreement clause analyzer verifying compliance with *Ley de Arrendamientos Urbanos* and *Ley 12/2023* (0€ tenant agency fees, 1-month fianza + max 2-month garantía adicional cap, 5-year extensions, IRAV rent indexation, early termination limits, and landlord habitability maintenance).
_Avoid_: Contract checker, lease scanner

**Spanish Tax Residency & Autónomo Simulator**:
The multi-regime fiscal model evaluating net monthly retained income under Spanish Autónomo (Tarifa Plana €80 / RETA + Valencian IRPF brackets), Polish B2B Ryczałt (8.5%/12%), and Beckham Law (*Art. 93 LIRPF* 24% flat), incorporating the 183-day Double Tax Treaty (DTT) tie-breaker rule.
_Avoid_: Tax calculator, salary tool

**Relocation Master Document Binder**:
The central master export hub consolidating all 6 statutory A4 printable dossiers (Solvency Dossier, Warsaw Handover Protocol, Pet Transit Pass, Road Emergency Dossier, DGT Matriculation Dossier, LAU Contract Audit Sheet) into a single verified package.
_Avoid_: Doc folder, all pdfs

**Route A Transit Packing Protocol**:
The cross-border vehicle equipment checklist (2x warning triangles, high-vis vests, Crit'Air vignette, DGT Art. 18.1 pet harness) and pet comfort interval calculator (every 3.5 hours or $\le 350\text{km}$) with water reserves and cooling guidelines.
_Avoid_: Car checklist, road items

**Route A Telemetry & Fuel Variance Logger**:
The real-time expense and pace telemetry engine comparing actual fuel fill-ups, French/Polish highway tolls, and driver stint pace against the €662.33 estimated transit runway.
_Avoid_: Fuel list, gas calculator

**Overnight Pet-Friendly Transit Hotel Vault**:
The secure accommodations manager for the 3 mandatory transit stops (Schwabach, Valence, Girona) verifying dog acceptance policies, pet surcharges, enclosed/monitored parking for cargo-loaded estate, and 1-click contactless check-in QR passes.
_Avoid_: Hotel list, booking tracker

**European Corridor Breakdown Protocol Engine**:
The multilingual roadside emergency dispatch system specifying statutory highway safety protocols across Poland (A2 helpline), Germany (ADAC 22 22 22 / Notrufsäule), France (Orange Call Boxes / exclusive motorway towing), and Spain (DGT 061), featuring a 1-click WhatsApp GPS emergency location beacon.
_Avoid_: Tow truck guide, emergency text

**Mobile Offline Transit Pocket Card**:
The foldable 4-panel A4 pocket emergency card compiling emergency hotlines, PZU Green Card insurance policy numbers, 15-digit ISO pet microchip IDs, and hotel vouchers with local offline PWA caching for zero-network border crossings.
_Avoid_: Pocket paper, printed sheet


