# Warsaw–Valencia route alternatives: evidence and offline fixtures

Research date: **2026-10-25**. Travel brief: arrive **2026-11-06 at approximately 15:00 Europe/Madrid**, one driver, no animals in the car (household pets remain), Škoda Octavia Combi with roof box, no trailer, authorised maximum mass below 3.5 tonnes. This report supports ticket #41.1; it does not certify live road conditions or hotel availability.

## Findings for the catalog

- Keep **R1 + PL_S8_A4** as the default corridor recommendation: its corrected distance is **2,766.8 km**, displayed as **2,767 km**. This is a planning recommendation based on the motorway corridor, not a measured comfort ranking.
- **S8/A4 is free for this car.** The A4 listing in Dz.U. 2026 poz. 33 concerns electronic tolls for the specified heavy-vehicle categories, not a new passenger-car charge.
- **A2 Konin–Świecko costs 141 PLN standard payment or 137 PLN with the documented videotolling promotion**, not the older 111/138 PLN figures. Charge only the concession, not Warsaw–Konin.
- The **2026 Swiss vignette costs CHF 40** and has the calendar validity **2025-12-01 through 2027-01-31**. It is an additional R3 cost.
- **Germany's weather-triggered tyre rule cannot be satisfied by carrying chains/socks.** French dated-zone requirements can be satisfied by carrying suitable devices for two driven wheels instead of four qualifying winter tyres.
- **Le Perthus is not in the 47-commune annex inspected below.** Do not turn that fact into an unconditional assertion that every A9 border approach is exempt: the order also discusses access roads and border-road signage. Keep that road-boundary interpretation explicit.
- **R2 uses tolled A79.** Do not label Beaune–Clermont-Ferrand free, or treat the Millau toll as its only French toll.
- Some French prices are verified gate-pair fixtures, while others remain **unverified** or **unknown**. The README's approximate €90/€50 route budgets are not test fixtures. A complete current French route total has **not** been established for any branch.

## Evidence recovered before additional searches

The previous research was recovered from `.scratch/roadmap-trip-planner/evidence/41-1/recovered-research.txt` and the existing `tools/*.json`. Its useful findings include the A2 September tariff extraction, Dz.U. 2026/33, operator Millau tariffs, the EU fuel workbook extraction, routing responses and independent sparse checks. Search snippets and previous agent summaries were treated as leads; neither is a substitute for a primary order or operator tariff.

The parent subsequently corrected routing in `tools/route_data_refined.json`, preserved route references in `tools/refine.log`, and created `tools/route_data_catalog.json` for additional overnight nodes. Only this report was edited by this research contribution. Geometry, catalog implementation, tests and reviews belong to the parent.

Confidence vocabulary:

- **verified**: directly supported by the identified primary document, for the scope and date stated.
- **likely**: a route-level inference from primary rules and approximate geometry; not a surveyed legal boundary.
- **unverified**: secondary-only evidence, stale applicability, or an unresolved gate/road-boundary match.
- **unknown / null**: no defensible numeric amount. It means missing evidence, never zero.

## Route geometry and distance fixtures

The two routing sources are the [OSRM Route service](https://project-osrm.org/docs/v5.24.0/api/#route-service) and [Valhalla automobile routing](https://valhalla.github.io/valhalla/api/turn-by-turn/api-reference/), queried through `router.project-osrm.org` and `valhalla1.openstreetmap.de`. Saved responses are the primary evidence for distances. Both use OpenStreetMap-derived road data, so agreement is useful but not independent road surveying. City labels generally identify snapped corridor points, not hotel entrances.

For each original segment, road km is the arithmetic mean of the two observed distances. Time is the mean of their predicted driving minutes; it excludes breaks, border delays, queues, overnight access and adverse weather. Simplified OSRM geometry supplies the display line. The additional Sieradz, Konin and Paray-le-Monial subdivisions allocate the already measured parent distance/time in proportion to sampled polyline length; they are **derived subdivisions**, not new independent routing measurements. Preserve that distinction in tests and provenance.

The corrected S8 leg is forced through the Rawa/Sieradz corridor. The original nominal S8 leg actually used A2/A1. Excess detours from unnecessary off-motorway vias were also removed. Road labels in older skeletons are advisory: the refined observed references are stronger evidence. In particular, R2's recorded references include **A79**, and the actual Bern–Geneva observation is **A1**, despite an older A12 label.

### Independent sparse checks versus corrected sums

The sparse fixture is the saved `tools/whole_route_check.json`, collected 2026-10-24. OSRM routed the sparse corridor in one request; the public Valhalla instance rejected journeys above its 1,500 km request limit, so its sparse check was split into two halves and summed. It is independent of the detailed segment re-sum, but not a single uninterrupted Valhalla request.

| Route / entry | Sparse OSRM km | Sparse Valhalla km | Sparse mean km | Corrected segment sum km | Difference from sparse mean |
| --- | ---: | ---: | ---: | ---: | ---: |
| R1 / S8–A4 | 2739.1 | 2742.5 | 2740.8 | 2766.8 | +0.95% |
| R1 / A2 | 2750.7 | 2755.6 | 2753.2 | 2750.4 | −0.10% |
| R1B / S8–A4 | 2822.1 | 2821.6 | 2821.9 | 2849.6 | +0.98% |
| R1B / A2 | 2833.8 | 2834.7 | 2834.3 | 2833.2 | −0.04% |
| R2 / S8–A4 | 2843.1 | 2842.5 | 2842.8 | 2892.5 | +1.75% |
| R2 / A2 | 2854.8 | 2855.6 | 2855.2 | 2876.1 | +0.73% |
| R3 / S8–A4 | 2834.4 | 2834.6 | 2834.5 | 2862.2 | +0.98% |
| R3 / A2 | 2846.1 | 2847.7 | 2846.9 | 2845.8 | −0.04% |

All corrected sums are within the ticket's ±3% threshold. **The old S8 sparse requests also allowed A2 on the way to the Wrocław bypass**, so those four sparse values do not validate the precise S8 alignment. Keep them as disclosed historical cross-checks, not proof of the corrected entry corridor. R2's stronger waypoint constraints also explain its remaining difference. Do not alter independent fixtures just to make a test pass.

Earlier detailed sums were approximately 2,801/2,907/2,928/2,918 km with the nominal S8 leg; several exceeded the sparse checks by 3%. Those results mixed extra forced vias with a wrongly identified entry leg. They are superseded, not alternative accepted totals. The parent owns geometry corrections; this report records the explanation.

The historical sparse driving estimates span approximately 27–30 hours. Under the approved 10-hour daily driving cap, three days is the theoretical minimum; preferred eight-hour driving days normally require four days. These are planning arithmetic, not arrival promises.

## Tolls, vignette and vehicle classification

### Poland and Germany

[Dz.U. 2026 poz. 33](https://eli.gov.pl/eli/DU/2026/33/ogl/pol/pdf), effective 2026-02-01, annex 1 lists A4 Zgorzelec–Murckowska, while annex 3 gives the applicable heavy-vehicle categories. The [official e-TOLL explanation of the 2026 extension](https://etoll.gov.pl/artykuly/zmiany-w-systemie-e-toll-od-1-lutego-2026-r/) confirms the heavy-vehicle scope. Thus the ordinary under-3.5-tonne Octavia pays **0 PLN** on the S8/A4 entry. Do not confuse this with the separate Katowice–Kraków concession, which is outside the route. The [2023 light-vehicle exemption notice](https://etoll.gov.pl/artykuly/zniesienie-oplat-za-przejazdy-pojazdow-lekkich-po-panstwowych-autostradach-od-1-lipca-2023-r/) also confirms that the state A2 Konin–Stryków section is free.

The [operator's September 2026 category 1 table](https://www.autostrada-a2.pl/wp-content/uploads/2026/09/AW-tabele-oplat-09.2026_01.pdf), page 1, gives Konin Modła–Świecko **141 PLN**, Konin–Poznań **82 PLN**, Poznań–Świecko **59 PLN**, and Nowy Tomyśl–Świecko **18 PLN**. Its [videotolling announcement](https://www.autostrada-a2.pl/en/news/save-with-electronic-payment/), effective 2026-09-11, reduces category 1 payment at Nagradowice and Lądek from 41 to **39 PLN each**. Therefore the full promoted journey is **39 + 39 + 41 + 18 = 137 PLN**. This total is derived from the operator's stated rates; it requires eligible videotolling, not merely an ordinary bank-card payment.

| Entry segment | Standard PLN | Eligible videotolling PLN | Confidence |
| --- | ---: | ---: | --- |
| Warsaw–Konin, state A2 | 0 | 0 | verified |
| Konin–Poznań concession | 82 | 78 | verified; promotional sum derived |
| Poznań–Świecko concession | 59 | 59 | verified |
| Full A2 concession | 141 | 137 | verified; promotional sum derived |
| S8/A4 entry | 0 | 0 | verified for this car |

[BALM's vehicle-scope notice](https://www.balm.bund.de/SharedDocs/Downloads/DE/Chefredaktion/2024/Kurzinfo_Mautpflicht_ab_Juli2024.pdf?__blob=publicationFile&v=2) confirms that vehicles at or below 3.5 tonnes are outside the German motorway heavy-vehicle toll. The German corridor fixture for this car is **€0**. This does not describe every privately tolled tunnel in Germany.

### French class 1 fixtures: exact scope matters

The catalog nodes are corridor checkpoints. Passing Besançon, Bourg or Orange does **not** imply exiting and repurchasing a motorway ticket. Closed-system through tolls need a real entry/exit pair; adding city-to-city calculator fares can double-count or change the price. Attach a through charge once, with its covered road span in its label. Do not distribute charges by distance and present the result as an operator tariff.

[APRR's tariff PDF](https://voyage.aprr.fr/sites/default/files/2026-02/TARIFS_APRR.pdf), effective 2026-02-01, supplies these exact category 1 gate-pair fixtures. They verify **prices**, not automatically the gate match for every refined polyline:

| Gate pair / charge | EUR | Branch relevance | PDF page, 1-based |
| --- | ---: | --- | ---: |
| Fontaine-Larivière, open barrier | 3.10 | R1, R2 approach | 114 |
| Saint Maurice → Besançon Nord | 8.80 | approach if actually exiting | 43 |
| Besançon Nord → Viriat | 15.60 | R1 if exiting/re-entering | 43 |
| Saint Maurice → La Boisse | 34.00 | R1 continuous approach candidate | 220 |
| Besançon Nord → Beaune Nord | 8.90 | R2 if using that exit | 41 |
| Dijon Sud → Villefranche-Limas | 17.90 | R1B southern approach | 96 |

The open-barrier amount is also independently readable in [APRR's open-system table](https://voyage.aprr.fr/sites/default/files/2026-02/2026-%20Syst%C3%A8mes%20Ouverts%20APRR-AREA.pdf). The exact mapping of La Boisse versus the other Lyon-area tariff points must be checked before making 34.00 a verified full R1 approach charge. Never add 8.80 and 15.60 on top of that through charge.

[VINCI's current tariff landing page](https://www.vinci-autoroutes.com/fr/conseils/autoroute-mode-demploi/tarifs-peage-vinci-autoroutes/) labels ASF prices applicable **2026-06-01**. The retrieved [ASF class 1 PDF](https://public-content.vinci-autoroutes.com/PDF/Tarifs-peage-asf/ASF-tarifs-2026-non-mailles-C1.pdf) instead states **2026-02-01**, subject to final state validation. Its precise historical row for Vienne/its main barrier → Spanish frontier is **€55.50**. Treat current November applicability as **unverified** until the June grid or a current operator calculation is captured. A primary URL alone does not make a stale tariff current.

Recovered secondary calculator results are retained below solely as **unverified** leads. They are exact observations of those pages, not invented gap-fillers and not interchangeable with continuous motorway prices:

| Catalog span / relevant charge | Amount EUR | Source / operator | Confidence and limitation |
| --- | ---: | --- | --- |
| Mulhouse–Besançon | 3.10 barrier; remaining through charge unresolved | APRR, above | barrier verified; full segment unknown |
| Besançon–Bourg-en-Bresse | 15.60 | [secondary city route](https://distanceenvoiture.fr/fr/itineraire/Besançon/Bourg-en-Bresse); APRR | **unverified for catalog**: Besançon Nord–Viriat, May 2026; primary price corroborated above |
| Bourg-en-Bresse–Lyon | null | [attempted secondary route](https://distanceenvoiture.fr/fr/itineraire/Bourg-en-Bresse/Lyon); APRR | **unknown**, page had no amount; do not use zero |
| Forbach–Metz | null | [attempted secondary route](https://distanceenvoiture.fr/fr/itineraire/Forbach/Metz); SANEF | **unknown** current matched gate pair |
| Metz–Nancy | null | SANEF / state A31 | corridor-specific gate verification outstanding; no numeric fee invented |
| Nancy–Dijon | 16.50 | [secondary city route](https://distanceenvoiture.fr/fr/itineraire/Nancy/Dijon); APRR | **unverified**: Gye–Dijon-Arc-sur-Tille, May 2026 |
| Dijon–Lyon | 17.90 | [secondary city route](https://distanceenvoiture.fr/fr/itineraire/Dijon/Lyon); APRR | primary Dijon Sud–Limas price verified; checkpoint/gate match still required |
| Lyon–Orange | 20.40 | [secondary city route](https://distanceenvoiture.fr/fr/itineraire/Lyon/Orange); ASF | **unverified**: Vienne–Orange Centre, May 2026, before current June grid |
| Orange–Béziers | null | [attempted secondary route](https://distanceenvoiture.fr/fr/itineraire/Orange/Béziers); ASF | **unknown**, page had no amount |
| Béziers–Perpignan | 9.10 | [secondary city route](https://distanceenvoiture.fr/fr/itineraire/Béziers/Perpignan); ASF | **unverified**: Béziers Ouest–Perpignan Nord, May 2026 |
| Perpignan–Le Perthus / border | null | ASF | **unknown** exact current entry/exit; do not derive by subtracting unrelated fares |
| Béziers Ouest–Le Boulou, direct | 12.00 | [secondary tariff observation](https://www.badge-autoroute.com/economiser-peage/a9b-beziers-ouest-le-boulou/); ASF | **unverified**, observed 2026-07-29; Le Boulou is not the Spanish frontier |
| Besançon–Beaune | 8.90 | [secondary city route](https://distanceenvoiture.fr/fr/itineraire/Besançon/Beaune); APRR | matching gate price corroborated above; do not charge both this and a through fare |
| Beaune–Paray–Clermont-Ferrand | null | APRR + ALIAE A79 | **unknown** exact combined toll; explicitly tolled A79 observation |
| Clermont-Ferrand–Millau approach | 0 on ordinary A75 | [operator A75 information](https://ulys.com/autoroute/a75/) | verified A75 free outside viaduct; attach viaduct only once |
| Millau–Béziers, viaduct crossing | 11.30 | [Eiffage tariff](https://www.leviaducdemillau.com/sites/viaducdemillau/accueil-viaduc-de-millau/tarifs-du-peage.html) | **verified** November class 1, effective 2026-02-01 |
| Saint-Julien/Geneva–Bourg, A40 | null combined | ATMB + APRR | **unknown** full matched route price; ATMB subfixture below |

The [ALIAE 2026 tariff](https://www.aliae.com/files/live/sites/aliae/files/Documents/TARIFS_ALIAE-2026.pdf) explicitly covers both A79 free-flow gantries and Deux-Chaises. It gives **Deux-Chaises–Clermont-Barrière €7.70** in class 1 (page 5), but that is **not** the toll for every A79 traversal. The refined R2 references include A79 plus N7/local-road transitions near Moulins; its exact gantry span has not been reconstructed. Keep the R2 combined amount null/unverified until that match is made. Do not charge an assumed full Digoin–Deux-Chaises trip, and do not reuse the old PDF text extraction whose multi-column rows were misaligned.

[ATMB's 2026 A40 table](https://www.atmb.com/telepeage-tarifs/tarifs-peage-autoroute-blanche-a40-vehicules-legers/) gives **Viry–Bellegarde €5.80**, **Viry–Éloise €4.40**, **Bellegarde–Éloise €1.40**, effective 2026-02-01. These are verified subfixtures, not the complete R3 French approach. APRR continuation and exact border entry remain unresolved.

Eiffage's Millau class 1 price is **€11.30 from 16 September to 14 June**, versus **€13.80 from 15 June to 15 September**. For this November trip use the former. The actual crossing belongs where the polyline crosses the bridge, not merely whichever checkpoint happens to be called Millau.

### Per-branch composition, without invented totals

| Branch | Required toll components | Current complete EUR total |
| --- | --- | --- |
| R1 | Fontaine + matched APRR A36/A39/A40/A42 through fare + ASF A7/A9 to border | **unknown** |
| R1B | matched SANEF A320/A4 charge + APRR A31/A6 through fare + ASF A7/A9 to border | **unknown** |
| R2 | Fontaine + matched APRR A36/A6 charges + actual A79 gantries + A71 if used + Millau + ASF A9 to border | **unknown** |
| R3 | CHF 40 vignette + matched ATMB/APRR A40/A42 charges + ASF A7/A9 to border | **unknown** |

Add **141 PLN** standard or **137 PLN** eligible videotolling to any branch using PL_A2; add **0 PLN** for PL_S8_A4. Do not encode missing French components as an empty toll list that implies a verified free journey. A numeric-only consumer needs an explicit uncertainty representation or a separately labelled incomplete estimate.

### Roof box and Swiss vignette

[APRR's operator rule](https://voyage.aprr.fr/aide-contact/peage/mon-passage-au-peage/jai-un-chargement-sur-le-toit-est-ce-que-cela-modifie-le) explicitly excludes roof boxes, roof bars and similar accessories from toll-class calculation. Its [vehicle classification page](https://voyage.aprr.fr/aide-contact/peage/mon-passage-au-peage/quelles-sont-les-differentes-classes-de-vehicules) confirms this. Consequently **measured height including the box must not automatically upgrade an Octavia to class 2**. It still determines physical lane/garage clearance: APRR says not to use a height-restricted 2 m lane when the loaded vehicle exceeds that clearance. The VINCI classification page describes vehicle height/mass classes but the retrieved text does not explicitly resolve this accessory exception; ATMB and Millau accessory treatment were not independently established. Record that operator-specific gap rather than invent a rule. Class 1 tariff comparisons above are conditional on the operator's class treatment.

The [Swiss customs authority's vignette FAQ](https://www.bazg.admin.ch/en/faq-vignette-and-e-vignette-purchase) establishes **CHF 40**, annual validity from 1 December of the preceding year to 31 January of the following year, and no short-stay vignette. Thus the **2026** product covers **2025-12-01–2027-01-31**, not 12 months after purchase. Sticker and electronic versions have the same tariff. [Official purchase information](https://www.bazg.admin.ch/en/electronic-vignette-via-portal-purchase) identifies the Via shop. Do not apply the 2027 product before its validity begins. R3 also crosses the EU customs boundary; clearance of relocation goods is a separate unresolved task, not covered by Schengen membership or the vignette.

### Spanish tail

All four routes use AP-7 toward Valencia, with **€0** ordinary motorway toll on this corridor. [Spanish government confirmation](https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/transportes/paginas/2021/010921-enlacecastellbisball.aspx) records the removal of La Jonquera–Tarragona tolls from 2021-09-01. [Government documentation](https://www.lamoncloa.gob.es/Documents/18022021_Cumpliendo2020_Catalunya_v2.pdf) records the removal of Tarragona–Alicante tolls. This does not make every road named AP-7 in Spain free, nor the C-32 alternative. Re-check route choice if leaving the stored corridor.

## Seasonal equipment: legal rule and route exposure

### Germany: weather-triggered, all branches

[StVO §2(3a)](https://www.gesetze-im-internet.de/stvo_2013/__2.html) permits driving in black ice, snow-covered/slippery roads, slush, ice or hoarfrost only with qualifying tyres on **all wheels** of this passenger car. [StVZO §36(4)](https://www.gesetze-im-internet.de/stvzo_2012/__36.html) requires the Alpine/3PMSF mark. The older M+S concession in [StVO §52(2)](https://www.gesetze-im-internet.de/stvo_2013/__52.html) expired on **2024-09-30**. Since **2024-10-01**, M+S alone is insufficient for that weather-triggered obligation.

Store `kind: weather_triggered`, `satisfiedBy: [3PMSF_TYRES]`, confidence **verified** on German segments. There is no statutory fixed November–March trigger here. Chains/socks in the boot do not replace the tyre requirement; a dry-weather journey without 3PMSF is a different case from entering German snow/ice. Unknown tyre equipment must not produce a compliant badge. Chain signs and road closures are additional instructions.

### France: dated zones and separate chain-use instructions

[Service Public's 2026–27 notice](https://www.service-public.gouv.fr/particuliers/actualites/A14389), published 2026-10-20, confirms **2026-11-01–2027-03-31** in designated signed zones. For this car the alternatives are **four qualifying winter tyres** or **devices carried suitable for at least two driven wheels**. Only 3PMSF tyres satisfy the tyre alternative; suitable textile socks can satisfy the carried-device alternative. Compatibility with wheel size and wheel-arch clearance matters. Merely carrying devices is not the same as fitting them when required.

For a confirmed zone, store `kind: dated_zone`, `activeFrom: 11-01`, `activeTo: 03-31`, and OR alternatives `[3PMSF_TYRES, CHAINS_OR_SOCKS_CARRIED]`. Do not interpret the array as an AND. B58/B59 define zonal entry/exit; a separate B26 chain-use instruction can require devices **fitted**, not simply carried. The [Jura prefecture explanation](https://www.jura.gouv.fr/Actions-de-l-Etat/Permis-de-conduire-et-securite-routiere/Deplacements-sur-les-routes-du-Jura/Reglementation-diverse/Decret-pneus-neige/Obligation-d-equipements-hivernaux) explicitly distinguishes these. The README's advice to buy socks does not solve Germany's tyre rule.

### Prefecture-by-prefecture motorway investigation

Standing orders are not automatically replaced every winter. The sources below establish their stated recurring scopes; **a complete search proving absence of all later 2026–27 amendments has not been achieved**. The national 2026–27 notice confirms the national regime, not every local boundary. Recovered `communes_by_segment.json` is sparse reverse-geocoding of the older simplified route, useful for candidate intersections but not a legal GIS overlay. In particular, it is not proof that a road never crosses a narrow commune between samples.

| Department / branch | Primary order or prefecture source | Motorway finding and confidence |
| --- | --- | --- |
| **Doubs (25), R1/R2 A36** | [Order 25-2021-07-29-00004, 2021-07-29](https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/25-ap.pdf); [prefecture confirmation](https://www.doubs.gouv.fr/Actualites/Actualites-2021/Securite-routiere-Obligation-d-equipement-de-certains-vehicules-en-periode-hivernale) | Article 2 explicitly excludes **A36 in the Doubs**. Verified exemption while staying on A36; off-motorway hotel detours need their own check. Do not apply a whole-segment rule merely because Écot, Dampierre-sur-le-Doubs or Saint-Maurice-Colombier is listed. |
| **Jura (39), R1 A36/A39; R2 A36** | [Order 2021-08-19-001](https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/39-ap.pdf), article 1 list and article 2 RN83 extension; [prefecture publication](https://www.jura.gouv.fr/Actions-de-l-Etat/Permis-de-conduire-et-securite-routiere/Deplacements-sur-les-routes-du-Jura/Reglementation-diverse/Decret-pneus-neige/Obligation-d-equipements-hivernaux) | No intersection found between the inspected commune list and the saved lowland A36/A39 candidates. **Likely no dated-zone exposure on the stored motorway**, not a general A39 exemption. Nevy-lès-Dole on the route is not listed Nevy-sur-Seille. RN83's explicit extension must not be misapplied to A36. |
| **Ain (01), R1 A39/A40/A42; R3 A40** | [Original order](https://www.ain.gouv.fr/contenu/telechargement/21264/148864/file/20211806arreteprefectoralobligationperiodehivernalev2.pdf); [2021-09-20 amendment](https://www.ain.gouv.fr/contenu/telechargement/21265/148869/file/20210920modificatifarreteprefectoralobligationperiodehivernalev3.pdf); [rectification signed 2021-10-18](https://www.ain.gouv.fr/contenu/telechargement/21266/148874/file/20211011rectificatifarreteprefectoralobligationperiodehivernalev4raa.pdf) | R1's lowland candidates Bourg, Viriat, Pont-d'Ain, Druillat and A42 towns are absent: **likely no zone on this alignment**. R3 A40 intersects listed Valserhône, Saint-Germain-de-Joux, Le Poizat-Lalleyriat, Charix, Les Neyrolles, Nantua, Montréal-la-Cluse, Port, Saint-Martin-du-Frêne, Maillat, Ceignes, Challes-la-Montagne and Saint-Alban. Commune inclusion verified; exact geometry intersection likely. No general A40 exemption found. |
| **Haute-Savoie (74), R3 A40** | [DDT-2021-1275, 2021-09-30, official order](https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/74-ap.pdf); [prefecture reminder updated 2025-11-03](https://www.haute-savoie.gouv.fr/index.php/Actions-de-l-Etat/Prevenir-le-risque-et-se-proteger/Securite-routiere/Equipements-hivernaux-obligatoires) | Whole departmental road network: **verified dated-zone rule**. Candidate A40 communes: Saint-Julien-en-Genevois, Feigères, Viry, Chênex, Valleiry, Dingy-en-Vuache, Vulbens, Clarafond-Arcine, Éloise. [ATMB also explicitly confirms A40 equipment obligations](https://www.atmb.com/preparer-mon-trajet/conduire-sur-autoroute/). |
| **Vosges (88), R1B A31** | [Official prefectural order copy](https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/88-ap.pdf); [prefecture's named commune list](https://www.vosges.gouv.fr/Actualites/Obligation-d-equipement-de-certains-vehicules-en-periode-hivernale2) | No matches with the saved western A31 candidates, including Châtenois, Sandaucourt, Bulgnéville, Vrécourt, Robécourt and Damblain. **Likely no dated-zone exposure on A31**; not a department-wide exemption. The mountain communes on the prefecture list lie outside this sampled corridor. |
| **Cantal (15), R2 A75** | [Prefecture publication of order 2021-1221, 2021-09-09](https://www.cantal.gouv.fr/Actualites/Espace-presse/2021/SEPTEMBRE/Securite-routiere-Obligation-d-equipement-speciaux-en-periode-hivernale-dans-le-Cantal) | Whole road network, **verified**. Candidate communes: Massiac, Saint-Poncy, Bonnac, Saint-Mary-le-Plain, Vieillespesse, Mentières, Coren, Saint-Flour, Saint-Georges, Anglards-de-Saint-Flour, Ruynes-en-Margeride, Val d'Arcomie. A75 is not exempt. |
| **Lozère (48), R2 A75** | [Prefecture publication and signed order of 2021-10-15](https://www.lozere.gouv.fr/Actualites/Actualites-des-services/ARCHIVES/2021/Octobre/Equipements-hivernaux-des-vehicules/%28theme%29/8) | All communes and all road/autoroute axes, **verified**. Candidates: Albaret-Sainte-Marie, Les Monts-Verts, Saint-Chély-d'Apcher, Rimeize, Peyre en Aubrac, Le Buisson, Antrenas, Bourgs sur Colagne, La Canourgue, Saint-Germain-du-Teil, Banassac-Canilhac, La Tieule. |
| **Aveyron (12), R2 A75** | [Order 12-2021-10-06-00002, article 3](https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/12-ap.pdf); [prefecture reminder, 2024-11-19](https://www.aveyron.gouv.fr/Actions-de-l-Etat/Securite-des-personnes-et-des-biens/Securite-routiere/Dossiers-particuliers) | Matching northern A75 candidates **Campagnac, Sévérac d'Aveyron, Verrières** are listed. Inclusion verified; sampled intersection likely. **Millau, La Cavalerie, L'Hospitalet-du-Larzac, La Couvertoirade and Cornus are not in that list**. Do not impose a whole-department dated rule. |
| **Hérault (34), R2 A75 and common A9** | [Prefectural decision announced 2021-10-14](https://www.herault.gouv.fr/content/download/40267/263582/file/20211014_CP_hiver_d%C3%A9cret%20%C3%A9quipement_H%C3%A9rault.pdf) | **No communes designated** in this decision, verified. Thus Le Caylar, Saint-Félix-de-l'Héras, Pégairolles-de-l'Escalette and Lodève are not automatically dated zones merely because A75 is mountainous. Temporary weather orders remain possible. No nonexistent commune-list order is invented. |
| **Pyrénées-Orientales (66), common A9** | [DDTM/SER/2021278-0001, 2021-10-05, articles 1–3 and annex 1](https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/66-ap.pdf); [prefecture explanation](https://www.pyrenees-orientales.gouv.fr/Actions-de-l-Etat/Transports-deplacements-securite-routiere/Viabilite-hivernale/Des-equipements-obligatoires-dans-48-communes-de-la-zone-montagne-du-1er-novembre-au-31-mars) | **Le Perthus is absent from the 47 named communes in annex 1**, verified by image inspection. The prefecture page says 48, a count discrepancy. Article 1 also mentions access roads; article 2 mentions signs on border routes. **A9-specific boundary/application remains unverified**; neither the page title nor the frontier's low altitude settles it. |

The original Ain order's filename is not a reliable signature date. The corrective file's filename suggests 11 October, but its signed final page says **18 October 2021**.

For auditability, the 47 names read from the Pyrénées-Orientales annex are: Py; Fontpédrouse; Bourg-Madame; Ur; Estavar; Osséja; Latour-de-Carol; Enveitg; Saillagouse; Sainte-Léocadie; Nahuja; Ayguatébia-Talau; Railleu; Angoustrine-Villeneuve-des-Escaldes; Err; Sansa; Llo; Réal; Dorres; Puyvalador; Fontrabiouse; Sauto; Planès; La Cabanasse; Porta; Formiguères; Matemale; Mantet; Eyne; Saint-Pierre-dels-Forcats; Targassonne; Valcebollère; Mont-Louis; Caudiès-de-Conflent; Bolquère; Porté-Puymorens; Les Angles; La Llagonne; Égat; Font-Romeu-Odeillo-Via; Nyer; Souanyas; Thuès-Entre-Valls; Oreilla; Canaveilles; Jujols; Palau-de-Cerdagne. Olette's communal roads are explicitly excluded, with the RN116 boundary at RD4. None of this proves a blanket A9 exemption.

Practical segment recommendation: R3 Saint-Julien–Bourg gets the French dated rule, with the confirmed Haute-Savoie basis. R2 Clermont–Millau gets it for the Cantal/Lozère/northern Aveyron portions. Mark approximate boundaries as such. For R1 and R1B, do not invent a confirmed mountain zone on the lowland motorway; retain the unresolved common A9 border advisory. Additional departments on R2 (Puy-de-Dôme and Haute-Loire), plus all hotel detours, need boundary checks before claiming an exhaustive route-wide compliance result.

### Switzerland and Czechia

[Swiss federal guidance](https://www.ch.ch/fr/voyager-et-emigrer/vacances-en-suisse/comportement-dans-la-circulation-routiere/pneus-d-hiver/) states there is **no general obligation to fit winter tyres**, while the driver must remain in control. Do not invent a Swiss November–March 3PMSF mandate or claim carrying chains establishes safe/legal driving in every condition. Signed chain instructions remain separate. A Czech rule or vignette is **not applicable to these four stored corridors**, which do not enter Czechia. A future Czech detour requires fresh Czech evidence rather than applying German or Swiss rules to it.

## Fuel and exchange-rate fixtures

The implementation's `speedLimitKmh` is nominal road-class information, not a surveyed legal limit at every polyline point: Polish motorways 140 km/h and dual-carriageway S roads 120 ([EU country rules](https://europa.eu/youreurope/citizens/travel/driving-abroad/road-rules-and-safety/poland/index_de.htm)); Germany's 130 is advisory, not a general statutory limit ([European Commission](https://road-safety.transport.ec.europa.eu/eu-road-safety-policy/priorities/safe-road-use/safe-speed/archive/speeding/speed-limits_en)); Switzerland's motorway default is 120 ([federal guidance](https://www.ch.ch/de/fahrzeuge-und-verkehr/verhalten-im-strassenverkehr/verkehrsregeln/geschwindigkeitsuberschreitung/)). France/Spain motorway defaults are 130/120 respectively ([France](https://europa.eu/youreurope/citizens/travel/driving-abroad/road-rules-and-safety/france/index_en.htm), [Spain](https://europa.eu/youreurope/citizens/travel/driving-abroad/road-rules-and-safety/spain/index_en.htm)). Mixed local/RCEA sections and posted, rain, temporary and vehicle-specific limits remain **unverified at point level**; never treat the nominal field as permission to drive that speed throughout a segment. The user's roof-box speed cap is a separate vehicle-planning constraint.

Use national pump-price averages as labelled planning defaults, **not motorway prices**. No arbitrary motorway uplift was sourced. Fuel grade is **Euro-super 95 petrol**; the brief does not establish the Octavia's engine/fuel type. Diesel is included to avoid silently applying petrol to a diesel vehicle.

Primary source: [European Commission Weekly Oil Bulletin](https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en), [prices-with-taxes workbook](https://energy.ec.europa.eu/document/download/264c2d0f-f161-4ea3-a777-78faae59bea0_en?filename=Weekly%20Oil%20Bulletin%20Weekly%20prices%20with%20Taxes%20-%202026-09-21.xlsx), inspected again in memory. **Cell A2 is Excel date serial 46314 = 2026-10-19**. The filename's September date is not the observation date. Columns B/C are EUR per **1,000 litres**, divided by 1,000 below; France row 12, Germany 13, Poland 23, Spain 28.

| Country | Petrol 95 EUR/L | Diesel EUR/L | Observation date | Confidence |
| --- | ---: | ---: | --- | --- |
| PL | 1.560051986712 | 1.790456282664 | 2026-10-19 | verified national average |
| DE | 2.179000000000 | 2.266000000000 | 2026-10-19 | verified national average |
| FR | 2.228880000000 | 2.345840000000 | 2026-10-19 | verified national average |
| ES | 1.780474317000 | 1.889221250000 | 2026-10-19 | verified national average |
| CH | 2.340955890322 | 2.655250894115 | 2026-10-16 | sourced CHF average; EUR conversion derived |

Swiss primary measurement publisher: [TCS petrol-price series](https://www.tcs.ch/fr/camping-voyages/informations-touristiques/bon-a-savoir/peages-frais/prix-essence-suisse.php), 2026-10-16: petrol 95 **CHF 2.16/L**, petrol 98 CHF 2.27/L, diesel **CHF 2.45/L**. The EUR figures above divide CHF by **0.9227 CHF per EUR**. They are not November forecasts.

Recovered [ECB reference-rate observation](https://data-api.ecb.europa.eu/service/data/EXR/D.CHF+PLN.EUR.SP00.A?lastNObservations=1&format=csvdata), **2026-10-23**: **1 EUR = 0.9227 CHF = 4.3945 PLN**. For offline reproducibility pin that date/value rather than assuming the mutable `lastNObservations` URL will always return it. Derived display comparisons: vignette **€43.351035**; A2 standard **€32.085561**; A2 promotion **€31.175333**, excluding payment-provider fees. Keep original currencies authoritative.

The approved **8.5 L/100 km** loaded-consumption default is a user planning assumption, not a sourced vehicle measurement. Model fuel as `sum(segmentKm × litresPer100Km / 100 × countryPricePerL)`. Border-spanning segments need a documented allocation; assigning all their km to an endpoint country is an approximation. Do not assert a fully sourced total fuel budget before that allocation and fuel type are fixed.

## Overnight candidates and remaining trip decisions

These are corridor-town search suggestions, not verified hotel/secure-parking claims. Main stretches can use candidates roughly every 150–250 km; shorter intermediate towns allow flexible stopping:

- S8 entry: Sieradz → Wrocław → Görlitz/Dresden → Gera/Hermsdorf. A2 entry: Konin → Poznań → Frankfurt (Oder) → Leipzig/Hermsdorf.
- Shared German trunk: Nuremberg → Heilbronn/Karlsruhe. R1/R2: Freiburg/Mulhouse → Besançon. R1: Dole/Lons area → Bourg → Lyon.
- R1B: Mannheim/Kaiserslautern → Saarbrücken/Metz → Nancy → Langres/Dijon → Lyon.
- R2: Beaune → Paray-le-Monial/Moulins → Clermont-Ferrand → Saint-Flour/Saint-Chély → Millau → Béziers. Plateau weather makes R2 the less conservative winter recommendation even when equipment is compliant.
- R3: Basel → Bern/Fribourg → Lausanne/Geneva → Bourg → Lyon. Customs and vignette add preparation.
- Common southbound options: Valence/Orange → Nîmes/Montpellier → Béziers/Perpignan → Girona → Barcelona ring → Tarragona → Castelló → Valencia.

Actual hotel availability, secure parking, roof-box clearance and detour distances remain **unverified**. Town names do not establish a typical garage height. Measure the vehicle with the box fitted and obtain the booked property's entrance/garage limit. Keep one-driver limits and breaks from the approved brief separate from bare routing times.

## Unverified facts and handoff limits

1. Complete current French toll totals and exact tariff-point matches for all refined branches. Secondary figures above must retain `confidence: unverified`; null components must not become zero.
2. Current June ASF grid amounts; the February €55.50 frontier fixture is historical until confirmed against the June publication.
3. R2's exact A79 gantry traversal and any A71 charge. The primary tariff exists, but road-name presence alone cannot determine the bill.
4. Exact mapped 2026–27 French zone boundaries, later local amendments, and R2's additional Puy-de-Dôme/Haute-Loire coverage. All ten mandated prefectures are investigated above; that does not certify every other department or detour.
5. A9-specific effect of the Pyrénées-Orientales order's access/border-road wording. Le Perthus's absence from annex 1 is settled; unconditional motorway exemption is not.
6. VINCI/ATMB/Millau roof-accessory classification rules beyond the directly established APRR rule; actual vehicle documents and loaded clearance.
7. Actual fuel type, November pump prices, motorway-specific fuel prices, border-distance fuel allocation, hotel/security claims, and customs procedure for household goods in Switzerland.
8. Historical sparse S8 checks use the wrong allowed entry path. They remain disclosed historical evidence, not corrected S8 route validation.

No values were invented to satisfy a numeric field. No billable model run, database operation, production edit, commit, push, delegation or review was performed by this research contribution.

### Implemented unknown-price representation

`TollItem.amountEur` remains a TypeScript number as specified. The catalog uses **`Number.NaN`** when no defensible numeric quote exists, with `confidence: "unverified"`, a source URL and an explicit unknown-price note. A2, Millau and vignette original-currency fixtures are pinned separately. R1 retains provisional primary gate-pair quotes (Fontaine 3.10 + Saint Maurice–La Boisse 34.00 + historical ASF frontier 55.50), without claiming their sum is a verified current route total. R1B retains the sourced 16.50/17.90 quotes plus an unknown SANEF component. R2 retains Millau and the secondary 12.00 Béziers–Le Boulou quote plus explicit unknowns for unmatched charges. R3 retains its vignette and an unknown combined ATMB/APRR through fare. Through charges are attached once and cover later segments; they must not be charged again at intermediate checkpoints.

Consumers must test `Number.isFinite` before showing a complete money total. JavaScript JSON serialization turns NaN into null; future persistence/adapters must preserve missingness rather than turn it into zero. #41.4 preserves incomplete totals in `route_costs.ts` and displays known subtotals separately. Numeric French fixtures marked unverified also prevent a complete quote. The mounted expense tracker alone substitutes the legacy €92 estimate for the entire incomplete French subtotal, labels it as an estimate, and adds plan-based hotel nights and per-segment fuel. No cost ordering between complete route totals can be asserted from this report.

## Machine-readable integration recommendations

This block is a research handoff, not a request to implement a new schema. Amounts in `verifiedFixtures` retain the exact scope in their keys. French branch totals are deliberately null.

```json
{
  "researchedAt": "2026-10-25",
  "default": { "routeId": "R1", "entryLeg": "PL_S8_A4", "roadKm": 2766.8, "displayKm": 2767 },
  "verifiedFixtures": {
    "PL_S8_A4_PLN": 0,
    "A2_Konin_Poznan_standard_PLN": 82,
    "A2_Konin_Poznan_videotoll_PLN": 78,
    "A2_Poznan_Swiecko_PLN": 59,
    "A2_Konin_Swiecko_standard_PLN": 141,
    "A2_Konin_Swiecko_videotoll_PLN": 137,
    "DE_passenger_car_EUR": 0,
    "APRR_Fontaine_open_EUR": 3.1,
    "APRR_SaintMaurice_LaBoisse_EUR": 34,
    "APRR_BesanconNord_Viriat_EUR": 15.6,
    "APRR_BesanconNord_BeauneNord_EUR": 8.9,
    "APRR_DijonSud_VillefrancheLimas_EUR": 17.9,
    "ATMB_Viry_Bellegarde_EUR": 5.8,
    "Millau_class1_November_EUR": 11.3,
    "CH_vignette2026_CHF": 40,
    "ES_stored_AP7_corridor_EUR": 0
  },
  "frenchBranchTotalsEur": { "R1": null, "R1B": null, "R2": null, "R3": null },
  "unverifiedHistoricalFixture": { "ASF_Vienne_SpanishFrontier_EUR": 55.5, "effectiveDate": "2026-02-01", "currentApplicability": "unverified: June revision" },
  "fuelGrade": "Euro-super 95 petrol; confirm vehicle fuel type",
  "fuelNationalEurPerL": { "PL": 1.560051986712, "DE": 2.179, "FR": 2.22888, "ES": 1.780474317, "CH": 2.340955890322 },
  "fuelObservedAt": { "EU": "2026-10-19", "CH": "2026-10-16" },
  "fx": { "observedAt": "2026-10-23", "PLNperEUR": 4.3945, "CHFperEUR": 0.9227 },
  "rules": {
    "DE": { "kind": "weather_triggered", "satisfiedBy": ["3PMSF_TYRES"], "confidence": "verified" },
    "FR_confirmed_zone": { "kind": "dated_zone", "activeFrom": "11-01", "activeTo": "03-31", "satisfiedByOr": ["3PMSF_TYRES", "CHAINS_OR_SOCKS_CARRIED"] },
    "Doubs_A36": "verified explicit exclusion",
    "Jura_lowland_A36_A39": "likely no intersection; not a motorway-wide exemption",
    "R3_SaintJulien_Bourg": "dated zone: Haute-Savoie verified; Ain commune intersection likely",
    "R2_Clermont_Millau": "dated zone in Cantal/Lozere/northern Aveyron; boundaries approximate",
    "Herault": "verified no designated communes in retrieved prefectural decision",
    "LePerthus_listed": false,
    "A9_border_zone": "unverified road-boundary interpretation",
    "CH": "no general winter-tyre mandate; control and signage obligations remain"
  },
  "doNot": ["replace missing tolls with zero", "sum overlapping through and city-exit tolls", "label A79 free", "treat chains carried as satisfying German tyre law", "upgrade toll class solely from roof-box height"]
}
```

## Per-segment routing audit

Reproduction uses the snapped coordinates and requests in `tools/route_data_refined.json`, `tools/route_data_catalog.json`, `tools/refine.log` and the existing routing scripts under the evidence directory. OSRM returns metres; Valhalla returns kilometres with `units: kilometers`. No straight-line distance is used as road distance.

The appendix below is generated from the parent's saved catalog-routing evidence, retaining original engine observations. Split-parent rows are omitted when the derived overnight subdivisions replace them. Displayed means may differ by 0.1 km from sums of independently rounded subrows; composition fixtures above follow the parent's saved rounded catalog convention. Observed road-reference lists in `refine.log` take precedence over the older manually supplied road labels.


| Segment (node IDs) | OSRM km | Valhalla km | Mean km | Mean driving min | Measurement |
| --- | ---: | ---: | ---: | ---: | --- |
| pl-wroclaw → pl-de-zgorzelec-gorlitz | 173.8 | 173.5 | 173.7 | 110.0 | two-engine observation |
| pl-de-zgorzelec-gorlitz → de-dresden | 99.9 | 99.7 | 99.8 | 56.0 | two-engine observation |
| de-dresden → de-hermsdorfer-kreuz | 144.6 | 144.3 | 144.4 | 82.0 | two-engine observation |
| pl-poznan → pl-de-swiecko-frankfurt-oder | 164.1 | 163.8 | 163.9 | 94.0 | two-engine observation |
| pl-de-swiecko-frankfurt-oder → de-dreieck-potsdam | 108.5 | 108.3 | 108.4 | 63.0 | two-engine observation |
| de-dreieck-potsdam → de-leipzig-kreuz | 127.3 | 127.2 | 127.2 | 69.5 | two-engine observation |
| de-leipzig-kreuz → de-hermsdorfer-kreuz | 68.7 | 70.2 | 69.5 | 43.0 | two-engine observation |
| de-hermsdorfer-kreuz → de-nuernberg | 199.5 | 199.6 | 199.6 | 115.5 | two-engine observation |
| de-nuernberg → de-karlsruhe | 237.6 | 237.3 | 237.4 | 137.5 | two-engine observation |
| de-karlsruhe → de-fr-neuenburg-chalampe | 160.1 | 160.1 | 160.1 | 91.5 | two-engine observation |
| de-fr-neuenburg-chalampe → fr-mulhouse | 20.4 | 20.4 | 20.4 | 13.0 | two-engine observation |
| fr-mulhouse → fr-besancon | 127.9 | 127.8 | 127.8 | 75.0 | two-engine observation |
| fr-besancon → fr-bourg-en-bresse | 167.1 | 167.1 | 167.1 | 95.0 | two-engine observation |
| fr-bourg-en-bresse → fr-lyon | 81.5 | 82.1 | 81.8 | 61.0 | two-engine observation |
| de-nuernberg → de-mannheim | 238.8 | 238.5 | 238.7 | 138.0 | two-engine observation |
| de-mannheim → de-saarbruecken | 118.2 | 118.0 | 118.1 | 68.0 | two-engine observation |
| de-saarbruecken → de-fr-saarbruecken-forbach | 7.4 | 7.4 | 7.4 | 5.5 | two-engine observation |
| de-fr-saarbruecken-forbach → fr-metz | 54.0 | 53.9 | 54.0 | 32.5 | two-engine observation |
| fr-metz → fr-nancy | 54.1 | 54.1 | 54.1 | 35.5 | two-engine observation |
| fr-nancy → fr-dijon | 220.6 | 220.6 | 220.6 | 127.5 | two-engine observation |
| fr-dijon → fr-lyon | 184.4 | 184.6 | 184.5 | 117.0 | two-engine observation |
| de-karlsruhe → de-ch-basel-weil | 187.9 | 188.0 | 187.9 | 114.0 | two-engine observation |
| de-ch-basel-weil → ch-basel | 3.0 | 3.0 | 3.0 | 3.5 | two-engine observation |
| ch-basel → ch-bern | 93.4 | 93.4 | 93.4 | 63.0 | two-engine observation |
| ch-bern → ch-geneve | 155.2 | 155.2 | 155.2 | 96.0 | two-engine observation |
| ch-geneve → ch-fr-geneve-saint-julien | 9.3 | 9.3 | 9.3 | 7.0 | two-engine observation |
| ch-fr-geneve-saint-julien → fr-bourg-en-bresse | 122.0 | 121.9 | 122.0 | 75.5 | two-engine observation |
| fr-lyon → fr-orange | 199.3 | 199.5 | 199.4 | 129.0 | two-engine observation |
| fr-orange → fr-beziers | 165.8 | 165.8 | 165.8 | 95.0 | two-engine observation |
| fr-beziers → fr-perpignan | 85.9 | 86.0 | 86.0 | 49.0 | two-engine observation |
| fr-perpignan → fr-es-le-perthus | 30.3 | 30.3 | 30.3 | 18.5 | two-engine observation |
| fr-es-le-perthus → es-girona | 57.1 | 57.2 | 57.2 | 34.5 | two-engine observation |
| es-girona → es-barcelona | 91.0 | 91.1 | 91.0 | 57.0 | two-engine observation |
| es-barcelona → es-tarragona | 94.7 | 94.7 | 94.7 | 59.0 | two-engine observation |
| es-tarragona → es-castello | 184.5 | 184.6 | 184.6 | 113.5 | two-engine observation |
| es-castello → es-valencia | 71.9 | 72.0 | 72.0 | 50.0 | two-engine observation |
| fr-besancon → fr-beaune | 98.7 | 98.6 | 98.7 | 56.0 | two-engine observation |
| fr-clermont-ferrand → fr-millau | 218.8 | 219.0 | 218.9 | 127.5 | two-engine observation |
| fr-millau → fr-beziers | 122.7 | 122.8 | 122.8 | 71.5 | two-engine observation |
| pl-warszawa → pl-sieradz | 225.1 | 225.2 | 225.1 | 150.9 | derived subdivision |
| pl-sieradz → pl-wroclaw | 148.6 | 148.7 | 148.6 | 99.7 | derived subdivision |
| pl-warszawa → pl-konin | 212.4 | 212.1 | 212.2 | 125.2 | derived subdivision |
| pl-konin → pl-poznan | 93.9 | 93.7 | 93.8 | 55.3 | derived subdivision |
| fr-beaune → fr-paray-le-monial | 109.4 | 109.2 | 109.3 | 78.1 | derived subdivision |
| fr-paray-le-monial → fr-clermont-ferrand | 190.1 | 190.0 | 190.1 | 135.9 | derived subdivision |
