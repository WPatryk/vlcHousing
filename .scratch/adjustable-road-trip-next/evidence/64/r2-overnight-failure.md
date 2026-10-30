# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: transit_execution.spec.ts >> Road Trip workspace journey (E2E) >> keeps the expense log, protocols and pocket card, with suggested nights unbooked
- Location: e2e\transit_execution.spec.ts:296:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('overnight-1').getByText(/Suggested · not booked|Propozycja · bez rezerwacji/)
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('overnight-1').getByText(/Suggested · not booked|Propozycja · bez rezerwacji/) with timeout 5000ms
  - waiting for getByTestId('overnight-1').getByText(/Suggested · not booked|Propozycja · bez rezerwacji/)

```

```yaml
- alert
- banner:
  - img
  - text: VALENCIA ATELIER Vol. 02 Warsaw ➔ Valencia Relocation & Living
  - paragraph: "Active route: 2,767 km"
  - button "Global search across properties, cargo, tasks & dossiers (Cmd+K / Ctrl+K / /)":
    - img
    - text: Search... ⌘K
  - group "Filter by partner":
    - text: "VIEW:"
    - button "Whole Family" [pressed]
    - button "Patryk":
      - img
      - text: Patryk
    - button "Marlena":
      - img
      - text: Marlena
    - button "Both":
      - img
      - text: Both
  - group "Language selection":
    - button "🇵🇱 PL"
    - button "🇬🇧 EN" [pressed]
  - group "Currency selection":
    - button "€ EUR" [pressed]
    - button "zł PLN"
  - button "Settings":
    - img
    - text: Settings
  - button "Dossiers":
    - img
    - text: Dossiers
  - button "Sync HUD":
    - img
    - text: Sync HUD
  - button ".ICS":
    - img
    - text: .ICS
  - link "Todoist":
    - /url: /api/export/todoist?partner=all
    - img
    - text: Todoist
  - text: Departure Nov 3, 2026 T-4 Days
- main:
  - heading "Initialize project" [level=1]
  - paragraph: Add the route and move date to start. Household, housing, logistics, and companion animals remain optional.
  - button "Initialize project"
  - tablist "Workspaces":
    - text: Global Command & Operations
    - tab "Mission Control [1]":
      - img
      - text: Mission Control [1]
    - tab "Timeline & Tasks 13 [2]":
      - img
      - text: Timeline & Tasks 13 [2]
    - tab "Finances & Budget €7,268 [3]":
      - img
      - text: Finances & Budget €7,268 [3]
    - text: Relocation Execution Corridors
    - tab "Housing Hunt 4 [4]":
      - img
      - text: Housing Hunt 4 [4]
    - tab "Warsaw Handover 18 [5]":
      - img
      - text: Warsaw Handover 18 [5]
    - tab "Cargo Logistics 8/11 [6]":
      - img
      - text: Cargo Logistics 8/11 [6]
    - tab "Pet Transit LOT [7]":
      - img
      - text: Pet Transit LOT [7]
    - tab "Road Trip 2,767 km [8]" [selected]:
      - img
      - text: Road Trip 2,767 km [8]
    - tab "Valencia Landing Phase 4 [9]":
      - img
      - text: Valencia Landing Phase 4 [9]
  - region "Active Workspace":
    - region "Warsaw ➔ Valencia Road Trip & Live Transit Hub":
      - img
      - heading "Warsaw ➔ Valencia Road Trip & Live Transit Hub" [level=2]
      - paragraph: Day-by-day plan, live position and re-plan options for the active route.
      - paragraph:
        - text: "Active route:"
        - strong: R1 · Rhône motorway corridor
      - paragraph: Original path via Hermsdorfer Kreuz
      - paragraph:
        - text: "Departure:"
        - strong: Tue 3 Nov, 07:00
        - text: "→ Target arrival:"
        - strong: Fri 6 Nov, 15:00
      - paragraph: Scheduled arrival Fri 6 Nov, 14:22
      - text: On track 0 / 2,767 km
      - button "Trip settings":
        - img
        - text: Trip settings
      - button "Pocket Card (A4)":
        - img
        - text: Pocket Card (A4)
      - button "Emergency Dossier (A4)":
        - img
        - text: Emergency Dossier (A4)
    - region "Where are we?":
      - heading "Where are we?" [level=3]
      - paragraph: Position along the active route
      - paragraph: 0 km done · 2767 km remaining
      - paragraph: No check-ins yet.
      - button "We're at Sieradz"
      - button "We're at Wrocław"
      - button "We're at Zgorzelec / Görlitz"
      - status: 0 check-ins waiting to sync
      - button "Sync pending check-ins"
      - button "Use my location"
      - text: Odometer (km)
      - paragraph: At departure, record the starting odometer before driving. This sets position to 0 km.
      - spinbutton "Odometer (km)"
      - button "Save departure reading"
    - region "Day-by-day plan":
      - heading "Day-by-day plan" [level=3]
      - article "Day 1 · Tue 3 Nov":
        - heading "Day 1 · Tue 3 Nov" [level=4]
        - text: 07:00–14:40
        - list:
          - listitem:
            - text: Drive 07:00–10:20, km 0–324
            - paragraph: 15 min stop at km 162
            - paragraph: 60 min break at km 324
          - listitem:
            - text: Drive 11:20–14:40, km 324–647
            - paragraph: 15 min stop at km 486
        - paragraph: "Overnight: Dresden"
        - text: Suggested
        - paragraph: Sunrise 07:00 · Sunset 16:35
        - list:
          - listitem: Weather-dependent equipment rule on this stretch
      - article "Day 2 · Wed 4 Nov":
        - heading "Day 2 · Wed 4 Nov" [level=4]
        - text: 07:00–15:46
        - list:
          - listitem:
            - text: Drive 07:00–10:53, km 647–1028
            - paragraph: 15 min stop at km 838
            - paragraph: 60 min break at km 1028
          - listitem:
            - text: Drive 11:53–15:46, km 1028–1409
            - paragraph: 15 min stop at km 1219
        - paragraph: "Overnight: Mulhouse"
        - text: Suggested
        - paragraph: Sunrise 07:19 · Sunset 17:08
        - list:
          - listitem: Driving starts 3 min before sunrise
          - listitem: Weather-dependent equipment rule on this stretch
      - article "Day 3 · Thu 5 Nov":
        - heading "Day 3 · Thu 5 Nov" [level=4]
        - text: 07:00–15:34
        - list:
          - listitem:
            - text: Drive 07:00–10:47, km 1409–1780
            - paragraph: 15 min stop at km 1595
            - paragraph: 60 min break at km 1780
          - listitem:
            - text: Drive 11:47–15:34, km 1780–2151
            - paragraph: 15 min stop at km 1966
        - paragraph: "Overnight: Béziers"
        - text: Suggested
        - paragraph: Sunrise 07:27 · Sunset 17:33
        - list:
          - listitem: Driving starts 21 min before sunrise
      - article "Day 4 · Fri 6 Nov":
        - heading "Day 4 · Fri 6 Nov" [level=4]
        - text: 07:00–14:22
        - list:
          - listitem:
            - text: Drive 07:00–10:11, km 2151–2459
            - paragraph: 15 min stop at km 2305
            - paragraph: 60 min break at km 2459
          - listitem:
            - text: Drive 11:11–14:22, km 2459–2767
            - paragraph: 15 min stop at km 2613
        - paragraph: "Arrival: Valencia"
        - paragraph: Sunrise 07:35 · Sunset 17:54
        - list:
          - listitem: Driving starts 29 min before sunrise
          - listitem: Seasonal equipment rule unverified
    - region "Active route map":
      - heading "Active route map · R1 · 2767 km" [level=3]
      - button "Fit full route"
      - img
      - button "•"
      - button "•"
      - button "•"
      - button "•"
      - button "•"
      - button "1"
      - button "2"
      - button "3"
      - button "Zoom in"
      - button "Zoom out"
      - link "Leaflet":
        - /url: https://leafletjs.com
      - text: ©
      - link "OpenStreetMap":
        - /url: https://www.openstreetmap.org/copyright
      - text: contributors
      - paragraph: No recorded position
      - list "Map stops":
        - listitem: ● Warsaw · Departure
        - listitem: ● Zgorzelec / Görlitz · Border
        - listitem: ● Neuenburg / Chalampé · Border
        - listitem: ● Le Perthus / La Jonquera · Border
        - listitem: ● Valencia · Destination
        - listitem: ● Dresden · Suggested, not booked
        - listitem: ● Mulhouse · Suggested, not booked
        - listitem: ● Béziers · Suggested, not booked
    - button "Hide route comparison" [expanded]
    - region "Compare routes":
      - heading "Compare routes" [level=2]
      - article "R1":
        - heading "R1 · Rhône motorway corridor" [level=3]
        - text: Active
        - paragraph: 2766.8 km · 26.4 driving hours
        - paragraph: "4 days · Departure: 11/3/26, 7:00 AM"
        - text: Fewest days
        - term: Fuel
        - definition: €470.46
        - term: Tolls
        - definition: Unverified
        - term: Vignettes
        - definition: €0.00
        - term: Hotels
        - definition: €300.00
        - paragraph: "Known costs only: €863.06"
        - paragraph: PLN 3,711.15
        - paragraph: French tolls unverified; full total unavailable.
        - paragraph: Compliance unverified
        - paragraph: German winter tyre rules depend on actual road conditions; check weather and signs.
        - list:
          - listitem: French toll gates and current tariffs need checking.
          - listitem: Seasonal boundaries and temporary orders need checking, including the A9 border.
          - listitem: National petrol 95 averages; confirm fuel type and loaded vehicle clearance.
      - article "R1B":
        - heading "R1B · Lorraine corridor" [level=3]
        - paragraph: 2849.6 km · 27.1 driving hours
        - paragraph: "4 days · Departure: 11/3/26, 7:00 AM"
        - text: Fewest days
        - term: Fuel
        - definition: €486.29
        - term: Tolls
        - definition: Unverified
        - term: Vignettes
        - definition: €0.00
        - term: Hotels
        - definition: €300.00
        - paragraph: "Known costs only: €876.19"
        - paragraph: PLN 3,767.60
        - paragraph: French tolls unverified; full total unavailable.
        - paragraph: Compliance unverified
        - paragraph: German winter tyre rules depend on actual road conditions; check weather and signs.
        - list:
          - listitem: French toll gates and current tariffs need checking.
          - listitem: Seasonal boundaries and temporary orders need checking, including the A9 border.
          - listitem: National petrol 95 averages; confirm fuel type and loaded vehicle clearance.
        - button "Use this route"
      - article "R2":
        - heading "R2 · Massif Central corridor" [level=3]
        - paragraph: 2892.5 km · 27.5 driving hours
        - paragraph: "4 days · Departure: 11/3/26, 7:00 AM"
        - text: Fewest days
        - term: Fuel
        - definition: €494.27
        - term: Tolls
        - definition: Unverified
        - term: Vignettes
        - definition: €0.00
        - term: Hotels
        - definition: €300.00
        - paragraph: "Known costs only: €820.67"
        - paragraph: PLN 3,528.89
        - paragraph: French tolls unverified; full total unavailable.
        - paragraph: Compliance unverified
        - paragraph: German winter tyre rules depend on actual road conditions; check weather and signs.
        - list:
          - listitem: French toll gates and current tariffs need checking.
          - listitem: Seasonal boundaries and temporary orders need checking, including the A9 border.
          - listitem: National petrol 95 averages; confirm fuel type and loaded vehicle clearance.
          - listitem: "A75 plateau: winter weather and dated equipment zones."
        - button "Use this route"
      - article "R3":
        - heading "R3 · Swiss corridor" [level=3]
        - paragraph: 2862.2 km · 27.3 driving hours
        - paragraph: "4 days · Departure: 11/3/26, 7:00 AM"
        - text: Fewest days
        - term: Fuel
        - definition: €490.90
        - term: Tolls
        - definition: Unverified
        - term: Vignettes
        - definition: €43.35
        - term: Hotels
        - definition: €300.00
        - paragraph: "Known costs only: €889.75"
        - paragraph: PLN 3,825.93
        - paragraph: French tolls unverified; full total unavailable.
        - paragraph: Compliance unverified
        - paragraph: German winter tyre rules depend on actual road conditions; check weather and signs.
        - list:
          - listitem: French toll gates and current tariffs need checking.
          - listitem: Seasonal boundaries and temporary orders need checking, including the A9 border.
          - listitem: National petrol 95 averages; confirm fuel type and loaded vehicle clearance.
          - listitem: Swiss vignette and non-EU customs preparation required.
        - button "Use this route"
    - img
    - heading "Emergency & Breakdown Quick-Dial (Poland ➔ Spain)" [level=3]
    - text: 24/7 Hotlines
    - link "EU Single European Emergency Number Poland, Germany, France, Spain 112":
      - /url: tel:112
      - text: EU Single European Emergency Number
      - paragraph: Poland, Germany, France, Spain
      - img
      - text: "112"
    - link "DE ADAC Roadside Breakdown Assistance All German Autobahns & Federal Roads +49 89 22 22 22":
      - /url: tel:+4989222222
      - text: DE ADAC Roadside Breakdown Assistance
      - paragraph: All German Autobahns & Federal Roads
      - img
      - text: +49 89 22 22 22
    - link "FR APRR / VINCI Emergency Call Post French Autoroutes (A36, A39, A7, A9) 0806 004 004":
      - /url: tel:0806004004
      - text: FR APRR / VINCI Emergency Call Post
      - paragraph: French Autoroutes (A36, A39, A7, A9)
      - img
      - text: 0806 004 004
    - link "ES DGT Traffic & Road Emergency Assistance Spanish AP-7 Motorway & National Roads 061":
      - /url: tel:061
      - text: ES DGT Traffic & Road Emergency Assistance
      - paragraph: Spanish AP-7 Motorway & National Roads
      - img
      - text: "061"
    - link "PL Autostrada A2 Emergency Helpline A2 Motorway (Warsaw ➔ Świecko) +48 61 83 83 112":
      - /url: tel:+48618383112
      - text: PL Autostrada A2 Emergency Helpline
      - paragraph: A2 Motorway (Warsaw ➔ Świecko)
      - img
      - text: +48 61 83 83 112
    - img
    - heading "Cat Travel Care & Rest Stops" [level=3]
    - paragraph: Driving intervals, carrier ventilation, water access, and calm comfort stops.
    - text: 9 Rest Stops (≤350 km)
    - img
    - text: Recommended Stops 9
    - img
    - text: Driving Leg Distance ~277 km
    - img
    - text: Stop Duration 25 mins
    - img
    - text: Water Reserve 7.2 L
    - img
    - heading "Route A Vehicle Equipment & Travel Checklist" [level=4]
    - paragraph: Essential safety gear and 2-cat travel care across PL ➔ DE ➔ FR ➔ ES.
    - img
    - text: 1 mandatory items missing ⚠️ 7/8 (88%)
    - checkbox "2x Warning Triangles (Mandatory in Spain & Europe) ES / FR / DE Mandatory" [checked]
    - text: 2x Warning Triangles (Mandatory in Spain & Europe) ES / FR / DE Mandatory
    - checkbox "High-Visibility Reflective Vests (1 per passenger in cabin) ES / FR / DE Mandatory" [checked]
    - text: High-Visibility Reflective Vests (1 per passenger in cabin) ES / FR / DE Mandatory
    - checkbox "DIN 13164 First-Aid Kit + Tick Remover & Pet Antiseptic EU Standard Mandatory" [checked]
    - text: DIN 13164 First-Aid Kit + Tick Remover & Pet Antiseptic EU Standard Mandatory
    - checkbox "French Crit'Air Ecological Vignette (Lyon/Rhône) FR Mandatory"
    - text: French Crit'Air Ecological Vignette (Lyon/Rhône) FR Mandatory
    - checkbox "DGT Art. 18.1 Dog Seatbelt Restraint / Crash Crate DGT España Mandatory" [checked]
    - text: DGT Art. 18.1 Dog Seatbelt Restraint / Crash Crate DGT España Mandatory
    - checkbox "Original EU Pet Passport + Microchip Certificate Binder EU 576/2013 Mandatory" [checked]
    - text: Original EU Pet Passport + Microchip Certificate Binder EU 576/2013 Mandatory
    - checkbox "Bip&Go / Fulli Electronic Toll Tag + Spare Vehicle Key FR / ES Motorways" [checked]
    - text: Bip&Go / Fulli Electronic Toll Tag + Spare Vehicle Key FR / ES Motorways
    - checkbox "Non-Spill Dog Travel Bowl, 5L Water Reserve & Cooling Mat Pet Welfare Mandatory" [checked]
    - text: Non-Spill Dog Travel Bowl, 5L Water Reserve & Cooling Mat Pet Welfare Mandatory
    - img
    - heading "Route A Waypoint Telemetry & Expense Variance" [level=3]
    - paragraph: "Computed route budget €862.46. Estimate: includes €92 for unverified French tolls."
    - button "Overview"
    - button "Fuel Logs (0)"
    - button "Tolls (0)"
    - button "Stints (0)"
    - text: Runway Target €862.46
    - paragraph: ~3709 PLN
    - text: Actual Spent So Far €0.00
    - paragraph: ~0 PLN (Receipts only)
    - text: Variance
    - img
    - text: €-862.46
    - paragraph: €862.46 (3709 PLN buffer)
    - text: Average Fuel Price €0.00/L
    - paragraph: Across 0 Litres
    - heading "Corridor Toll Breakdown by Country" [level=4]
    - button "Sync to Runway Expenses":
      - img
      - text: Sync to Runway Expenses
    - text: 🇵🇱 POLAND (A2) €0.00 🇩🇪 GERMANY (Autobahn) €0.00 (Free) 🇫🇷 FRANCE (A36/A9) €0.00 🇪🇸 SPAIN (AP-7) €0.00 (Toll-Free)
    - region "Overnight stays & check-in passes":
      - heading "Overnight stays & check-in passes" [level=3]
      - paragraph: Suggested towns from the saved trip plan. Confirm hotel details and measured garage clearance before booking.
      - paragraph: "Locked stays total: €0.00"
      - status: Loading overnight stays…
    - img
    - heading "Corridor Emergency & Breakdown Protocols (PL • DE • FR • ES)" [level=3]
    - paragraph: Official motorway emergency safety mandates, Orange Call Box procedures, and 1-click WhatsApp GPS beacon.
    - button "🇵🇱 Poland"
    - button "🇩🇪 Germany"
    - button "🇫🇷 France"
    - button "🇪🇸 Spain"
    - 'heading "Roadside Safety Mandate: France (Autoroutes APRR / VINCI A36 / A7 / A9)" [level=4]':
      - img
      - text: "Roadside Safety Mandate: France (Autoroutes APRR / VINCI A36 / A7 / A9)"
    - link "0806 004 004":
      - /url: tel:0806004004
      - img
      - text: 0806 004 004
    - list:
      - listitem: Pull over onto the hard shoulder (Bande d'Arrêt d'Urgence - BAU).
      - listitem: Put on reflective vests before exiting on the RIGHT passenger side.
      - listitem: Move all occupants and dog behind the safety rail immediately (DO NOT stay in vehicle).
      - listitem: Walk behind guardrail to the nearest Orange Emergency Call Box (Borne d'appel d'urgence) every 2 km.
      - listitem: DO NOT call private breakdown services directly; French autoroutes require official certified public tow concessionaires dispatched via the orange call box or APRR SOS app.
    - strong: "⚠️ French Motorway Law (Concessionnaire Exclusif):"
    - paragraph: Private breakdown assistance cannot enter French autoroutes. You MUST use the Orange Emergency Call Box (Borne d'Appel) or the official APRR / VINCI SOS app to dispatch certified recovery.
    - text: "Warning Triangle: 100m behind vehicle Safety Barrier: Stand behind guardrail at all times"
    - heading "1-Click WhatsApp GPS Beacon" [level=4]:
      - img
      - text: 1-Click WhatsApp GPS Beacon
    - button "Get Device GPS Location":
      - img
    - paragraph: Broadcasts exact coordinates and safety status to WhatsApp in 1-click.
    - text: Latitude
    - spinbutton: "44.9125"
    - text: Longitude
    - spinbutton: "4.8856"
    - text: Language
    - combobox:
      - option "🇵🇱 Polski (Polish)" [selected]
      - option "🇬🇧 English"
      - option "🇫🇷 Français (French)"
      - option "🇪🇸 Español (Spanish)"
      - option "🇩🇪 Deutsch (German)"
    - link "Send WhatsApp GPS Beacon":
      - /url: https://api.whatsapp.com/send?text=%F0%9F%9A%A8%20AWARIA%20W%20TRASIE%20(Route%20A%20Relocation)%0APojazd%3A%20WI%209928X%20(Volvo%20V60)%0AStatus%3A%20Vehicle%20breakdown%20on%20hard%20shoulder%0ALokalizacja%20GPS%3A%20https%3A%2F%2Fmaps.google.com%2F%3Fq%3D44.9125%2C4.8856%0AWsp%C3%B3%C5%82rz%C4%99dne%3A%2044.91250%2C%204.88560%0AWszyscy%20pasa%C5%BCerowie%20i%20pies%20bezpieczni%20za%20barierk%C4%85.
      - img
      - text: Send WhatsApp GPS Beacon
    - button "Copy Coordinates & Text":
      - img
      - text: Copy Coordinates & Text
    - heading "Critical Vehicle & Pet Symptom Triage" [level=4]:
      - img
      - text: Critical Vehicle & Pet Symptom Triage
    - button "critical Engine Overheating / Coolant Warning":
      - text: critical
      - strong: Engine Overheating / Coolant Warning
      - img
    - button "urgent Tire Puncture / TPMS Pressure Drop":
      - text: urgent
      - strong: Tire Puncture / TPMS Pressure Drop
      - img
    - button "critical Dog Heat Distress & Heatstroke Prevention":
      - text: critical
      - strong: Dog Heat Distress & Heatstroke Prevention
      - img
    - strong: "Immediate Action:"
    - text: Immediately stop in shade, offer cool (not icy) water, apply wet towels to paws, groin, and neck.
    - list:
      - listitem: Turn car AC onto MAX pointed toward pet crate.
      - listitem: "Symptoms: excessive heavy panting, dark red gums, lethargy, glassy eyes, vomiting."
      - listitem: DO NOT submerge dog in ice water (can cause fatal circulatory shock).
      - listitem: Locate nearest 24h emergency vet clinic along the route immediately.
    - paragraph: ⚠️ Canine heatstroke is a life-threatening veterinary emergency within 20 minutes.
    - heading "Nearest 24h Emergency Vet Clinic along Route A" [level=4]:
      - img
      - text: Nearest 24h Emergency Vet Clinic along Route A
    - text: "24/7 Notdienst Current Route Progress:"
    - strong: 1400 km / 2,767 km
    - slider: "1400"
    - text: FR • Valence / Lyon English Spoken
    - strong: Centre Hospitalier Vétérinaire 24h Fregis Rhône / Lyon Sud
    - paragraph:
      - img
      - text: Avenue de Marseille 114, 26000 Valence, France
    - 'link "Call 24h Vet: +33 4 75 43 00 22"':
      - /url: tel:+33475430022
      - img
      - text: "Call 24h Vet: +33 4 75 43 00 22"
    - img
    - 'heading "DGT Modelo 06: 100% Matriculation Tax Exemption" [level=3]'
    - button "Export DGT Dossier":
      - img
      - text: Export DGT Dossier
    - paragraph: By declaring a change of residence (traslado de residencia habitual), you are 100% exempt from paying the Spanish registration tax (IEDMT), saving between €500 and €2,500+.
    - text: "8-Step Matriculation Workflow:"
    - list:
      - listitem: Obtain European Certificate of Conformity (COC) or Ficha Reducida
      - listitem: Pass Import ITV Inspection at a Valencia ITV station (~€120)
      - listitem: Pay Municipal Road Tax (IVTM Modelo A601) at Ajuntament de València
      - listitem: File Modelo 06 Tax Exemption at Agencia Tributaria (within 60 days)
      - listitem: Submit DGT Application at Jefatura Provincial de Tráfico Valencia (€99.77 Tasa 1.1)
      - listitem: Manufacture and affix physical acrylic plates (~€30)
      - listitem: Contract Spanish Auto Insurance & buy Correos DGT Eco-Sticker (€5)
      - listitem: Deregister vehicle in Poland (Wydział Komunikacji) & claim OC refund
```

# Test source

```ts
  199 |           expect(control.width).toBeGreaterThanOrEqual(44);
  200 |           expect(control.height).toBeGreaterThanOrEqual(44);
  201 |         }
  202 |         measurements.push({ width, language, controls });
  203 |         await page.screenshot({ path: `${evidence}/map-${width}-${language}.png` });
  204 |         await page.getByRole("button", { name: language === "en" ? "Pocket Card (A4)" : "Karta Kieszonkowa (A4)", exact: true }).click();
  205 |         await expect(page.getByRole("dialog")).toContainText("PL_S8_A4");
  206 |         await page.screenshot({ path: `${evidence}/pocket-${width}-${language}.png` });
  207 |         const pocketPdf = await page.pdf({ path: `${evidence}/pocket-${width}-${language}.pdf`, format: "A4", printBackground: true });
  208 |         expect(pocketPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  209 |         await page.keyboard.press("Escape");
  210 |         await page.getByRole("button", { name: language === "en" ? "Emergency Dossier (A4)" : "Raport Awaryjny (A4)", exact: true }).click();
  211 |         await expect(page.getByTestId("emergency-dossier")).toContainText("2026-11-06T15:00:00+01:00");
  212 |         await page.screenshot({ path: `${evidence}/dossier-${width}-${language}.png` });
  213 |         await page.pdf({ path: `${evidence}/dossier-${width}-${language}.pdf`, format: "A4", printBackground: true });
  214 |         await page.keyboard.press("Escape");
  215 |       }
  216 |     }
  217 |     await writeFile(`${evidence}/touch-targets.json`, JSON.stringify(measurements, null, 2));
  218 |   });
  219 | 
  220 |   test("progress belongs to the route it was checked in on and returns when switching back", async ({ page }) => {
  221 |     await openRoadTripAt(page);
  222 |     await page.getByRole("button", { name: "We're at Sieradz" }).click();
  223 |     await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
  224 |     await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");
  225 | 
  226 |     const r2 = page.getByRole("article", { name: "R2", exact: true });
  227 |     await r2.getByRole("button", { name: "Use this route" }).click();
  228 |     await expect(page.getByRole("alertdialog")).toContainText("Progress resets for this route; check-ins stay stored.");
  229 |     await page.getByRole("button", { name: "Keep current route" }).click();
  230 |     await expect(page.getByTestId("route-name")).toContainText("R1 ·");
  231 | 
  232 |     await r2.getByRole("button", { name: "Use this route" }).click();
  233 |     await page.getByRole("button", { name: "Switch route" }).click();
  234 |     await expect(page.getByTestId("route-name")).toContainText("R2");
  235 |     await expect(page.getByTestId("trip-km-progress")).toHaveText(/^0 \//);
  236 |     await expect(page.getByTestId("active-route-map")).toContainText("No recorded position");
  237 | 
  238 |     await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
  239 |     await expect(page.getByTestId("route-name")).toContainText("R1 ·");
  240 |     await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
  241 |     await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");
  242 |   });
  243 | 
  244 |   test("a stale open settings form cannot silently restore a route the partner switched", async ({ page, browser }) => {
  245 |     await openRoadTripAt(page);
  246 |     await page.getByRole("button", { name: "Trip settings" }).click();
  247 |     await page.getByLabel("3PMSF tyres").selectOption("yes");
  248 | 
  249 |     const partnerContext = await browser.newContext();
  250 |     const partner = await partnerContext.newPage();
  251 |     await loginViaKeypad(partner, "Marlena");
  252 |     await openRoadTripAt(partner);
  253 |     await partner.getByRole("article", { name: "R2", exact: true }).getByRole("button", { name: "Use this route" }).click();
  254 |     await expect(partner.getByTestId("route-name")).toContainText("R2");
  255 |     await partnerContext.close();
  256 | 
  257 |     await page.getByRole("button", { name: "Save settings" }).click();
  258 |     await expect(page.getByRole("alert").filter({ hasText: "Your partner changed the route" })).toBeVisible();
  259 |     await page.reload();
  260 |     await expect(page.getByTestId("route-name")).toContainText("R2");
  261 |     await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
  262 |     await expect(page.getByTestId("route-name")).toContainText("R1 ·");
  263 |   });
  264 | 
  265 |   test("the seasonal badge follows the tyre setting", async ({ page }) => {
  266 |     await openRoadTripAt(page);
  267 |     const card = page.getByRole("article", { name: "R2", exact: true });
  268 |     await expect(card).toContainText("Compliance unverified");
  269 |     await page.getByRole("button", { name: "Trip settings" }).click();
  270 |     await page.getByLabel("3PMSF tyres").selectOption("no");
  271 |     await page.getByRole("button", { name: "Save settings" }).click();
  272 |     await expect(page.getByText("Settings saved.")).toBeVisible();
  273 |     await expect(card).toContainText("Not compliant in this period");
  274 |     await page.getByLabel("3PMSF tyres").selectOption("unknown");
  275 |     await page.getByRole("button", { name: "Save settings" }).click();
  276 |     await expect(card).toContainText("Compliance unverified");
  277 |   });
  278 | 
  279 |   test("a tapped check-in survives a reload and is visible to the other partner", async ({ page, browser }) => {
  280 |     await openRoadTripAt(page);
  281 |     await page.getByRole("button", { name: "We're at Sieradz" }).click();
  282 |     await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
  283 |     await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");
  284 |     await page.reload();
  285 |     await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
  286 |     await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");
  287 | 
  288 |     const partnerContext = await browser.newContext();
  289 |     const partner = await partnerContext.newPage();
  290 |     await loginViaKeypad(partner, "Marlena");
  291 |     await openRoadTripAt(partner);
  292 |     await expect(partner.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
  293 |     await partnerContext.close();
  294 |   });
  295 | 
  296 |   test("keeps the expense log, protocols and pocket card, with suggested nights unbooked", async ({ page }) => {
  297 |     await switchWorkspace(page, "road-trip");
  298 |     await expect(page.getByText(/Fuel|Paliwo|⛽/i).first()).toBeVisible();
> 299 |     await expect(page.getByTestId("overnight-1").getByText(/Suggested · not booked|Propozycja · bez rezerwacji/)).toBeVisible();
      |                                                                                                                   ^ Error: expect(locator).toBeVisible() failed
  300 |     await expect(page.getByRole("button", { name: "Check-in QR Pass" })).toHaveCount(0);
  301 |     await expect(page.getByText(/IHG-99281-WAW|ACCOR-VAL-8831|HCG-GIR-4419/)).toHaveCount(0);
  302 | 
  303 |     await page.getByRole("button", { name: "🇫🇷 France" }).click();
  304 |     await expect(page.getByText(/Orange Emergency Call Box/i).first()).toBeVisible();
  305 | 
  306 |     await page.getByRole("button", { name: /Pocket Card|Karta Kieszonkowa/i }).first().click();
  307 |     const dialog = page.locator("div[role='dialog']").first();
  308 |     await expect(dialog.getByText(/Green Card|Insurance|Ubezpieczenie|Zielona Karta/i).first()).toBeVisible();
  309 |     await page.keyboard.press("Escape");
  310 |     await expect(dialog).not.toBeVisible();
  311 |   });
  312 | });
  313 | 
```