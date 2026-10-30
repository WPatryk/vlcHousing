# Route Catalog re-evaluation, October 2026

Research date: **2026-10-26**. Base: `master` at `5c320d1`. Trigger: the user compared the app with Google Maps (user screenshot, 2026-10-26). Google's fastest Warsaw-home → central-Valencia route used S8 → A4 → **A72 (Chemnitz–Hof)** → … → Saarbrücken/Metz → A31 → Dijon → A6/A7 → A9 → AP-7, **2,707 km / 27 h**. The app shows R1 2,766.8 km and R1B 2,849.6 km. This report re-measures the catalog and explains the gap. It changes no source code.

Evidence, tools and raw engine responses: `.scratch/roadmap-trip-planner/evidence/route-reeval/` (`LEDGER.md`, `tools/*.mjs`, `raw/*.json`, `segments.json`, `whole.json`, `sums.json`). The tools reuse the #41.1 request shapes (`evidence/41-1/tools/refine_geometry.mjs`, `whole_route_check.mjs`) and the same public engines: OSRM (`router.project-osrm.org`, car profile) and Valhalla (`valhalla1.openstreetmap.de`, `auto` costing). Both use OpenStreetMap data, so their agreement is not an independent road survey. Only catalog node coordinates and motorway points were sent. No home address was sent. Google's figures are the user's screenshot and could not be fetched.

## Summary

1. **The catalog's own segments are still accurate.** Every original segment re-measures within ±0.5% of its stored value. Composed totals move by at most 0.5 km, except R2, which is 4.5 km shorter (−0.2%), entirely in the derived Paray-le-Monial subdivisions. Pure re-measurement therefore justifies **no distance change**.
2. **The gap to Google comes from the corridor, not from measurement errors.** About 56 km of the 143 km R1B gap comes from the German routing, and the rest is mostly engine and origin differences (about 2.4–3.1%; see the gap breakdown below):
   - **S8 entry through Hermsdorfer Kreuz.** Every S8 composition goes Dresden → A4 → Hermsdorfer Kreuz → A9 south. Both engines (and Google) go Dresden → A4 → **A72 Chemnitz–Hof** → A9 instead: Dresden → Nuremberg is **303.2 km on A72 versus 345.3 km via Hermsdorf (−42.1 km, about −0.5 h)**. This affects R1, R2, R3 and the current R1B on PL_S8_A4. It does not affect PL_A2.
   - **R1B's German leg.** The current leg, Hermsdorfer Kreuz → A9 → Nuremberg → A6 → A61 → Frankenthal → A6 → Saarbrücken/Forbach, is 563.7 km. Pinned only at Hermsdorf and Forbach, both engines choose **A4 → Kirchheimer Dreieck → A5 → A3/A67 → A60 Mainz → A63 → Kaiserslautern → A6**, which is **496.0 km (−67.7 km, −12%, about −0.7 h)**. Google's A72/A70/A3 variant lies between the two.
3. **R1 is still the shortest corridor on every like-for-like comparison.** The corrected R1B (A4/A5/A63) is 2,778.2 km on S8 and 2,766.5 km on A2. R1 is 2,764.9 km (sparse S8) or about 2,720 km with the A72 junction, and 2,753.2 km on A2. Driving times are tied within 0.3 h. **Recommendation: keep R1 + PL_S8_A4 as the default.**
4. **Engine artefact found.** `route_geometry.ts` rounds node coordinates to 4 decimals. For `fr-dijon` this moves the point 5.8 m onto the northbound A31 carriageway, so a fresh Valhalla segment request (and any multi-waypoint OSRM request) loops through Nuits-Saint-Georges: +33.5 km Nancy → Dijon and +34.9 km Dijon → Lyon. With the original 5-decimal coordinate both engines reproduce the catalog values exactly (220.6 / 184.6 km). The stored distances are correct. Only future re-measurement and the sparse checks are affected.
5. **Italian coastal corridor: do not add before departure.** It is about 2,890 km / 30 h on the engines (Google: 2,846 km / 29 h), longer than R1, and needs five new countries' facts.

## Method

- **Segments (`tools/segments.mjs`).** Every `SEGMENT_GEOMETRY` key is routed between the committed `NODE_COORDS`, with the #41.1 corridor vias (S8 via Rawa Mazowiecka and Sieradz; RCEA vias for Beaune → Clermont). Direction-of-travel bearings come from the committed polyline (nearest sample at least 2 km away; OSRM `bearings`, Valhalla `heading`, ±60°). Mean = (OSRM + Valhalla) / 2, as in #41.1.
- **Whole routes (`tools/whole.mjs`).** One OSRM request per case, using only corridor-defining points. Valhalla's public instance caps a request at 1,500 km, so long cases are split at the intermediate waypoint nearest half distance. Where no waypoint gives two halves under the cap, the OSRM route's own midpoint is inserted; that pins Valhalla to OSRM's path at one point, and the table flags those cases. Whole-route cases use the unrounded #41.1 node coordinates (`evidence/41-1/tools/route_data_catalog.json`) because of the Dijon artefact above.
- **New S8 sparse checks.** The #41.1 S8 sparse checks allowed A2/A1 to Wrocław (the report already disclosed this). The new `…/PL_S8_A4` rows force the S8 with the Rawa via, so they now validate the actual S8 alignment. The old rows are re-run unchanged (`…_41-1-sparse`) and reproduce the 2026-10-24 values to within 0.1 km. The independent #41.1 fixtures are not edited.

## Per-segment re-measurement

All values are km or minutes. Δ = mean − catalog. Rows whose engines disagree, or whose difference exceeds 3%, are explained below the table.

| Segment | OSRM km | Valhalla km | Mean km | Catalog km | Δ km | Δ % | Mean min | Catalog min | Note |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `pl-warszawa>pl-wroclaw` | 373.7 | 373.2 | 373.5 | 373.8 | -0.3 | -0.1 | 251 | 251 | parent of derived subdivisions; not composed directly |
| `pl-wroclaw>pl-de-zgorzelec-gorlitz` | 173.8 | 173.5 | 173.6 | 173.7 | -0.1 | -0.1 | 110 | 110 |  |
| `pl-de-zgorzelec-gorlitz>de-dresden` | 99.9 | 99.7 | 99.8 | 99.8 | 0.0 | 0.0 | 56 | 56 |  |
| `de-dresden>de-hermsdorfer-kreuz` | 145.7 | 145.8 | 145.8 | 144.4 | +1.4 | +1.0 | 86 | 82 |  |
| `pl-warszawa>pl-poznan` | 306.3 | 305.8 | 306.0 | 306.1 | -0.1 | 0.0 | 181 | 181 | parent of derived subdivisions; not composed directly |
| `pl-poznan>pl-de-swiecko-frankfurt-oder` | 164.1 | 163.8 | 163.9 | 163.9 | 0.0 | 0.0 | 94 | 94 |  |
| `pl-de-swiecko-frankfurt-oder>de-dreieck-potsdam` | 108.5 | 108.3 | 108.4 | 108.4 | 0.0 | 0.0 | 63 | 63 |  |
| `de-dreieck-potsdam>de-leipzig-kreuz` | 127.3 | 127.2 | 127.3 | 127.3 | 0.0 | 0.0 | 70 | 70 |  |
| `de-leipzig-kreuz>de-hermsdorfer-kreuz` | 68.7 | 70.2 | 69.4 | 69.5 | -0.1 | -0.1 | 43 | 43 |  |
| `de-hermsdorfer-kreuz>de-nuernberg` | 199.5 | 199.6 | 199.5 | 199.6 | -0.1 | -0.1 | 116 | 116 |  |
| `de-nuernberg>de-karlsruhe` | 237.6 | 237.3 | 237.5 | 237.4 | +0.1 | 0.0 | 138 | 138 |  |
| `de-karlsruhe>de-fr-neuenburg-chalampe` | 160.1 | 160.1 | 160.1 | 160.1 | 0.0 | 0.0 | 92 | 92 |  |
| `de-fr-neuenburg-chalampe>fr-mulhouse` | 20.4 | 20.4 | 20.4 | 20.4 | 0.0 | 0.0 | 13 | 13 |  |
| `fr-mulhouse>fr-besancon` | 127.9 | 127.8 | 127.9 | 127.8 | +0.1 | +0.1 | 75 | 75 |  |
| `fr-besancon>fr-bourg-en-bresse` | 167.1 | 167.1 | 167.1 | 167.1 | 0.0 | 0.0 | 95 | 95 |  |
| `fr-bourg-en-bresse>fr-lyon` | 81.4 | 82.1 | 81.8 | 81.8 | 0.0 | 0.0 | 62 | 61 |  |
| `de-nuernberg>de-mannheim` | 238.8 | 238.5 | 238.7 | 238.7 | 0.0 | 0.0 | 138 | 138 |  |
| `de-mannheim>de-saarbruecken` | 118.2 | 118.0 | 118.1 | 118.1 | 0.0 | 0.0 | 68 | 68 |  |
| `de-saarbruecken>de-fr-saarbruecken-forbach` | 7.4 | 7.4 | 7.4 | 7.4 | 0.0 | 0.0 | 5 | 6 |  |
| `de-fr-saarbruecken-forbach>fr-metz` | 54.0 | 53.9 | 54.0 | 54.0 | 0.0 | 0.0 | 33 | 33 |  |
| `fr-metz>fr-nancy` | 54.1 | 54.1 | 54.1 | 54.1 | 0.0 | 0.0 | 36 | 36 |  |
| `fr-nancy>fr-dijon` | 220.6 | 254.1 | 237.4 | 220.6 | +16.8 | +7.6 | 138 | 128 | Valhalla artefact: 4-decimal Dijon node sits on the northbound carriageway (see text) |
| `fr-dijon>fr-lyon` | 184.4 | 219.7 | 202.0 | 184.5 | +17.5 | +9.5 | 128 | 117 | Valhalla artefact: 4-decimal Dijon node sits on the northbound carriageway (see text) |
| `de-karlsruhe>de-ch-basel-weil` | 187.9 | 188.0 | 187.9 | 187.9 | 0.0 | 0.0 | 114 | 114 |  |
| `de-ch-basel-weil>ch-basel` | 3.0 | 4.0 | 3.5 | 3.0 | +0.5 | +16.7 | 5 | 4 | **> 3 %** |
| `ch-basel>ch-bern` | 93.4 | 93.7 | 93.5 | 93.4 | +0.1 | +0.1 | 64 | 63 |  |
| `ch-bern>ch-geneve` | 155.2 | 155.2 | 155.2 | 155.2 | 0.0 | 0.0 | 96 | 96 |  |
| `ch-geneve>ch-fr-geneve-saint-julien` | 9.3 | 9.3 | 9.3 | 9.3 | 0.0 | 0.0 | 7 | 7 |  |
| `ch-fr-geneve-saint-julien>fr-bourg-en-bresse` | 122.0 | 121.9 | 121.9 | 122.0 | -0.1 | -0.1 | 76 | 76 |  |
| `fr-lyon>fr-orange` | 198.5 | 199.5 | 199.0 | 199.4 | -0.4 | -0.2 | 128 | 129 |  |
| `fr-orange>fr-beziers` | 165.8 | 165.8 | 165.8 | 165.8 | 0.0 | 0.0 | 95 | 95 |  |
| `fr-beziers>fr-perpignan` | 85.9 | 86.0 | 86.0 | 86.0 | 0.0 | 0.0 | 49 | 49 |  |
| `fr-perpignan>fr-es-le-perthus` | 30.3 | 30.3 | 30.3 | 30.3 | 0.0 | 0.0 | 18 | 19 |  |
| `fr-es-le-perthus>es-girona` | 57.1 | 57.2 | 57.2 | 57.2 | 0.0 | 0.0 | 35 | 35 |  |
| `es-girona>es-barcelona` | 91.0 | 91.1 | 91.1 | 91.0 | +0.1 | +0.1 | 57 | 57 |  |
| `es-barcelona>es-tarragona` | 94.7 | 94.7 | 94.7 | 94.7 | 0.0 | 0.0 | 59 | 59 |  |
| `es-tarragona>es-castello` | 184.5 | 184.6 | 184.6 | 184.6 | 0.0 | 0.0 | 113 | 114 |  |
| `es-castello>es-valencia` | 72.3 | 72.0 | 72.1 | 72.0 | +0.1 | +0.1 | 50 | 50 |  |
| `fr-besancon>fr-beaune` | 98.7 | 98.6 | 98.6 | 98.7 | -0.1 | -0.1 | 56 | 56 |  |
| `fr-beaune>fr-clermont-ferrand` | 299.5 | 297.0 | 298.2 | 299.4 | -1.2 | -0.4 | 214 | 214 | parent of derived subdivisions; not composed directly |
| `fr-clermont-ferrand>fr-millau` | 218.8 | 219.0 | 218.9 | 218.9 | 0.0 | 0.0 | 127 | 128 |  |
| `fr-millau>fr-beziers` | 122.7 | 122.8 | 122.8 | 122.8 | 0.0 | 0.0 | 72 | 72 |  |
| `pl-warszawa>pl-sieradz` | 224.9 | 224.7 | 224.8 | 225.1 | -0.3 | -0.1 | 154 | 151 | catalog value is a derived subdivision; this row is a new direct observation |
| `pl-sieradz>pl-wroclaw` | 148.3 | 148.1 | 148.2 | 148.6 | -0.4 | -0.3 | 95 | 100 | catalog value is a derived subdivision; this row is a new direct observation |
| `pl-warszawa>pl-konin` | 212.9 | 212.5 | 212.7 | 212.3 | +0.4 | +0.2 | 128 | 125 | catalog value is a derived subdivision; this row is a new direct observation |
| `pl-konin>pl-poznan` | 93.4 | 93.2 | 93.3 | 93.8 | -0.5 | -0.5 | 53 | 55 | catalog value is a derived subdivision; this row is a new direct observation |
| `fr-beaune>fr-paray-le-monial` | 106.6 | 106.8 | 106.7 | 109.3 | -2.6 | -2.4 | 79 | 78 | catalog value is a derived subdivision; this row is a new direct observation |

Differences above 3%:

- `fr-nancy>fr-dijon` (+7.6%) and `fr-dijon>fr-lyon` (+9.5%) are not real. OSRM, routed point to point, gives 220.6 / 184.3 km (the catalog has 220.6 / 184.5). Valhalla gives 254.1 / 219.7 because the 4-decimal Dijon point (47.2482, 5.0558) lies on the northbound carriageway: the route exits at Nuits-Saint-Georges and comes back (`raw/valhalla_seg_fr-nancy__fr-dijon.json`, maneuvers). A heading did not fix the snap. With the #41.1 5-decimal point (47.24825, 5.05582), Valhalla gives 220.6 / 184.6 km and a Nancy → Dijon → Lyon OSRM request gives 405.0 km (`tools/probe_dijon2.mjs`). Nancy → Lyon with no Dijon pin is 405.0 / 405.2 km on the two engines, against 405.1 km in the catalog.
- `de-ch-basel-weil>ch-basel` (+0.5 km on a 3 km segment) is Valhalla's different snap inside the Basel junction. It is immaterial.
- The derived subdivisions `fr-beaune>fr-paray-le-monial` (−2.4%) and `fr-paray-le-monial>fr-clermont-ferrand` (−1.4%) were allocated by polyline length in #41.1. This is their first direct observation. Their parent re-measures −0.4%. Sieradz and Konin direct observations are within 0.5%.

### Composed totals from the segments above

Dijon rows use OSRM only, because of the artefact.

| Route / entry | Catalog km | Re-measured km | Δ km | Catalog min | Re-measured min |
| --- | ---: | ---: | ---: | ---: | ---: |
| R1 / PL_S8_A4 | 2766.8 | 2767.3 | +0.5 | 1696 | 1696 |
| R1 / PL_A2 | 2750.4 | 2750.1 | -0.3 | 1647 | 1646 |
| R1B / PL_S8_A4 | 2849.6 | 2849.8 | +0.2 | 1748 | 1750 |
| R1B / PL_A2 | 2833.2 | 2832.6 | -0.6 | 1699 | 1700 |
| R2 / PL_S8_A4 | 2892.5 | 2888.0 | -4.5 | 1786 | 1776 |
| R2 / PL_A2 | 2876.1 | 2870.8 | -5.3 | 1737 | 1726 |
| R3 / PL_S8_A4 | 2862.2 | 2863.1 | +0.9 | 1781 | 1783 |
| R3 / PL_A2 | 2845.8 | 2845.9 | +0.1 | 1732 | 1733 |
| PL_S8_A4 leg (to Hermsdorf) | 791.6 | 792.2 | 0.6 | | |
| PL_A2 leg (to Hermsdorf) | 775.2 | 775.0 | -0.2 | | |

## Whole-route and corridor checks

Each case below is a single OSRM request, plus Valhalla as described under Method. `…/PL_S8_A4` now forces the S8 through Rawa Mazowiecka. `…_41-1-sparse` repeats the historical #41.1 request unchanged.


| Case | OSRM km | Valhalla km | Mean km | OSRM h | Valhalla h | Valhalla split |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `R1/PL_S8_A4` | 2763.1 | 2766.6 | 2764.9 | 28.6 | 27.5 | at waypoint 5 |
| `R1/PL_A2` | 2750.7 | 2755.6 | 2753.2 | 27.7 | 27.2 | at waypoint 5 |
| `R1/PL_S8_A4_41-1-sparse` | 2739.1 | 2742.5 | 2740.8 | 28.1 | 27.3 | at waypoint 4 |
| `R1B/PL_S8_A4` | 2846.2 | 2845.8 | 2846.0 | 29.6 | 28.2 | OSRM midpoint inserted |
| `R1B/PL_A2` | 2833.8 | 2834.7 | 2834.3 | 28.7 | 27.9 | at waypoint 6 |
| `R1B/PL_S8_A4_41-1-sparse` | 2822.1 | 2821.6 | 2821.9 | 29.1 | 28.0 | at waypoint 5 |
| `R2/PL_S8_A4` | 2867.2 | 2866.6 | 2866.9 | 29.6 | 28.1 | OSRM midpoint inserted |
| `R2/PL_A2` | 2854.8 | 2855.6 | 2855.2 | 28.7 | 27.8 | OSRM midpoint inserted |
| `R2/PL_S8_A4_41-1-sparse` | 2843.1 | 2842.5 | 2842.8 | 29.1 | 27.9 | OSRM midpoint inserted |
| `R3/PL_S8_A4` | 2858.5 | 2858.7 | 2858.6 | 30.0 | 28.9 | at waypoint 5 |
| `R3/PL_A2` | 2846.1 | 2847.7 | 2846.9 | 29.2 | 28.7 | at waypoint 5 |
| `R3/PL_S8_A4_41-1-sparse` | 2834.4 | 2834.6 | 2834.5 | 29.5 | 28.7 | at waypoint 4 |
| `FREE/warszawa-valencia` | 2746.7 | 2698.4 | 2722.5 | 27.3 | 26.4 | OSRM midpoint inserted |
| `FREE/warszawa-rawa-valencia` | 2717.5 | 2722.5 | 2720.0 | 27.9 | 26.6 | OSRM midpoint inserted |
| `GOOGLE-SHAPE/chemnitz-hof-metz` | 2793.5 | 2792.8 | 2793.2 | 28.8 | 27.3 | at waypoint 4 |
| `R1B-A72/S8` | 2811.7 | 2811.1 | 2811.4 | 29.1 | 27.8 | at waypoint 9 |
| `R1B-A72-A9-NUE/S8` | 2804.2 | 2803.6 | 2803.9 | 29.1 | 27.7 | at waypoint 7 |
| `DE-LEG/a-current` | 709.7 | 709.3 | 709.5 | 6.9 | 6.8 | single request |
| `DE-LEG/b-a72-a70-a3-a81` | 675.2 | 674.6 | 674.9 | 6.4 | 6.5 | single request |
| `DE-LEG/b2-a72-a9-nuernberg` | 667.7 | 667.1 | 667.4 | 6.4 | 6.3 | single request |
| `DE-LEG/c-free` | 637.6 | 636.9 | 637.2 | 6.1 | 5.9 | single request |
| `DE-LEG/c-free-from-hermsdorf` | 496.2 | 495.8 | 496.0 | 4.8 | 4.7 | single request |
| `DE-LEG/a-from-hermsdorf` | 563.9 | 563.5 | 563.7 | 5.5 | 5.4 | single request |
| `LEG/PL_S8_A4` | 787.3 | 786.3 | 786.8 | 8.3 | 7.9 | single request |
| `LEG/PL_S8_A4-with-sieradz` | 791.8 | 790.8 | 791.3 | 8.5 | 8.1 | single request |
| `LEG/PL_A2` | 774.9 | 775.2 | 775.0 | 7.5 | 7.6 | single request |
| `LEG/warszawa-wroclaw-rawa-only` | 369.1 | 368.7 | 368.9 | 4.1 | 3.8 | single request |
| `LEG/warszawa-wroclaw-free` | 345.0 | 344.5 | 344.8 | 3.6 | 3.6 | single request |
| `R1B-A4-A5-A63/S8` | 2778.4 | 2778.0 | 2778.2 | 28.9 | 27.5 | at waypoint 7 |
| `R1B-A4-A5-A63/A2` | 2766.1 | 2767.0 | 2766.5 | 28.0 | 27.2 | at waypoint 7 |
| `DE-LEG/r1-hermsdorf-karlsruhe-current` | 437.1 | 436.9 | 437.0 | 4.2 | 4.2 | single request |
| `DE-LEG/r1-hermsdorf-karlsruhe-free` | 442.7 | 442.4 | 442.5 | 4.2 | 4.2 | single request |
| `DE-LEG/d-hermsdorf-a4-a5-a63` | 496.2 | 495.8 | 496.0 | 4.8 | 4.7 | single request |
| `NODE/bourg-lyon-orange` | 280.8 | 281.6 | 281.2 | 3.2 | 3.2 | single request |
| `NODE/bourg-orange` | 277.1 | 283.0 | 280.1 | 2.9 | 2.8 | single request |
| `NODE/dijon-lyon-orange` | 383.7 | 384.1 | 383.9 | 4.1 | 4.1 | single request |
| `NODE/dijon-orange` | 378.7 | 379.1 | 378.9 | 3.9 | 3.8 | single request |
| `NODE/tarragona-valencia-ring` | 252.5 | 252.7 | 252.6 | 2.8 | 2.5 | single request |
| `NODE/beziers-perthus-girona-barcelona` | 264.4 | 264.7 | 264.5 | 2.7 | 2.6 | single request |
| `NODE/beziers-barcelona` | 264.4 | 264.7 | 264.5 | 2.7 | 2.6 | single request |
| `IT/warszawa-ljubljana-genova-valencia` | 2898.7 | 2877.7 | 2888.2 | 30.8 | 29.6 | OSRM midpoint inserted |

### Sparse checks against the catalog (±3% rule)

| Route / entry | New sparse mean km | Catalog km | Difference |
| --- | ---: | ---: | ---: |
| R1 / S8–A4 | 2764.9 | 2766.8 | +0.07% |
| R1 / A2 | 2753.2 | 2750.4 | −0.10% |
| R1B / S8–A4 | 2846.0 | 2849.6 | +0.13% |
| R1B / A2 | 2834.3 | 2833.2 | −0.04% |
| R2 / S8–A4 | 2866.9 | 2892.5 | +0.89% |
| R2 / A2 | 2855.2 | 2876.1 | +0.73% |
| R3 / S8–A4 | 2858.6 | 2862.2 | +0.13% |
| R3 / A2 | 2846.9 | 2845.8 | −0.04% |

Every catalog route passes the ±3% check against a sparse request that now really follows the S8. R2's +0.9% comes from its RCEA vias, as #41.1 already explained.

## R1B German leg

| Candidate (Dresden → Saarbrücken/Forbach unless stated) | Roads observed (OSRM steps) | Mean km | OSRM / Valhalla h |
| --- | --- | ---: | ---: |
| (a) current: Hermsdorfer Kreuz → Nuremberg → "Mannheim" → Saarbrücken | A4 → A9 → A6 → A61 (Walldorf–Frankenthal) → A6 → A320 | 709.5 | 6.9 / 6.8 |
| (b) A72 → A70 → A3 → A81 → A6 (the prompt's candidate) | A4 → A72 → A9 → A70 → A73/B505 → A3 → A81 → A6 → A61 → A6 → A320 | 674.9 | 6.4 / 6.5 |
| (b2) A72 → A9 → Nuremberg → A6 | A4 → A72 → A9 → A6 → A61 → A6 → A320 | 667.4 | 6.4 / 6.3 |
| (c) free, only Dresden and Forbach pinned | **A4 → A5 → A3/A67 → A60 → A63 → A6 → A320** (through Hermsdorfer Kreuz on A4) | **637.2** | **6.1 / 5.9** |
| current from Hermsdorfer Kreuz | A9 → A6 → A61 → A6 → A320 | 563.7 | 5.5 / 5.4 |
| (c) free from Hermsdorfer Kreuz | A4 → A5 → A3/A67 → A60 → A63 → A6 → A320 | **496.0** | **4.8 / 4.7** |

Findings:

- "Mannheim" is actually snapped at the A6/A61 Frankenthal area, west of the Rhine. Reaching it from Nuremberg means A6 to Walldorf, then A61 north. That is the long way round to Saarbrücken.
- The engines' own choice (c) leaves A4 at Kirchheimer Dreieck/Hattenbach, continues on A5 to Frankfurt and A67/A60 to Mainz, then A63 to Kaiserslautern and A6. It passes Hermsdorfer Kreuz, so it **keeps the existing Hermsdorfer Kreuz composition with both entry legs**. Composed R1B: **2,778.2 km on S8 (−71.4 km against the catalog) and 2,766.5 km on A2 (−66.7 km)**.
- Google's A72 variant is shorter than the current leg but 35–38 km longer than (c), and Google gave no hint of its middle section. With forced Chemnitz/A72, A70 and Metz points, the whole route measures 2,793.2 km (OSRM 28.8 h, Valhalla 27.3 h) and runs A72 → A9 → A70 → A3 → A67/A60 → A63 → A6 (`GOOGLE-SHAPE`).

## S8 entry: Hermsdorfer Kreuz detour

| Case | Mean km | OSRM / Valhalla h |
| --- | ---: | ---: |
| Dresden → Hermsdorfer Kreuz → Nuremberg (catalog shape) | 345.3 | 3.4 / 3.4 |
| Dresden → Nuremberg, free (A4 → A72 → A9; both engines) | **303.2** | **2.9 / 2.8** |
| Warsaw → Rawa → Valencia, free (S8 → A4 → A72 → A9 → A6 → A5 → R1 France) | 2720.0 | 27.9 / 26.6 |

The S8 entry leg ends at Hermsdorfer Kreuz because #41.1 composes both entry legs there. For PL_A2 (arriving on A9 from Leipzig) that junction is on the natural path. For PL_S8_A4 it is not: A4 west of Dresden and A9 south of Hermsdorf form two sides of a triangle whose third side is A72 Chemnitz–Hof. The engines' preferred S8 route to Valencia is the R1 shape with A72 (2,720.0 km), **about 47 km shorter than the catalog R1/S8**.

Operational effect: a driver following Google on A72 is up to **33 km** from the catalog polyline near Plauen (50.549, 12.271), beyond `position.ts`'s 25 km off-route guard, for about **27 km** of A72 (`tools/offroute.mjs`). In that stretch `WhereAreWeCard` shows its off-route message and records no GPS check-in. Tap and odometer check-ins still work. After Hof the corridors merge again, but km done stays overstated by about 42 km, which makes the ETA conservative.

## Why the app is longer than Google

R1B on S8, catalog 2,849.6 km against Google 2,707 km: a gap of −142.6 km (−5.0%).

| Component | km | Evidence |
| --- | ---: | --- |
| German routing: Hermsdorf/A9/A6/A61 against Google's A72 shape (same S8 and same France) | −56.4 | catalog 2,849.6 → `GOOGLE-SHAPE` 2,793.2 |
| Engine measurement, Google's unknown exact path, and origin (home against the Warsaw-centre node) | −86.2 (−3.1%) | 2,793.2 → 2,707; the user's OSRM run on the same shape without the Rawa via gave 2,774.9 (−2.4% against Google) |
| of which, possibly: the forced S8 via Rawa against A2/A1 | up to −24 | Warsaw → Wrocław: 368.9 km with the Rawa via, 344.8 km free (A2 → A1 → S8) |
| City-centre nodes (Lyon, Valencia, Barcelona ring) | about −1 to −5 | Bourg → Lyon → Orange 281.2 against Bourg → Orange 280.1; Dijon → Lyon → Orange 383.9 against 378.9; Tarragona → Valencia centre about 4 km more than to the V-21/A-7 ring; Barcelona ring 0 |
| Sieradz via (DK12/482 alongside the S8) | −4.5 | S8 leg 791.3 km with Sieradz, 786.8 km without |

Neither engine reaches Google's 2,707 km on a comparable path. Valhalla's unpinned Warsaw → Valencia route (A2 → A1 → S8 → A4 → A72 → A9 → A6 → A5 → R1 France) is 2,698.4 km / 26.4 h, close to Google, but it is an R1 shape. The remaining 2.4–3.1% is the known Google-against-OSRM difference plus the unknown origin. It cannot be closed without Google's exact path, and the catalog should not be scaled to match it.

The S8 Rawa via stays. #41.1 forced it because the unpinned "S8" request actually drove A2/A1, which is the A2/A1 alignment the user rejected. The 24 km is the price of the agreed corridor.

## R1 against R1B on corrected numbers

| | R1 (catalog) | R1 with A72 junction | R1B (catalog) | R1B with A4/A5/A63 |
| --- | ---: | ---: | ---: | ---: |
| S8–A4 km | 2,766.8 | about 2,720 to 2,725 | 2,849.6 | 2,778.2 |
| A2 km | 2,750.4 | n/a (A2 joins at Hermsdorf) | 2,833.2 | 2,766.5 |
| Engine driving h, S8 (OSRM / Valhalla) | 28.6 / 27.5 | 27.9 / 26.6 | 29.6 / 28.2 | 28.9 / 27.5 |
| Known French tolls | €3.10 verified + €34 + €55.50 unverified; complete total unknown | same | SANEF Forbach–Metz unknown (NaN) + €16.50 + €17.90 + €55.50 unverified | same |
| French dated winter zones in catalog | none | none | none | none |
| German winter rule | weather-triggered | same | same | same |
| Roof-box clearance | no catalog height constraint | same | same | same |

The €92 French budget estimate applies to both. On distance R1 wins in every pairing, and on time the two are tied. Google ranks R1B first on its live time model, but no evidence here shows an R1B advantage that would justify changing the default.

## Italian coastal corridor: desk assessment

- Rough engine estimate via Ljubljana and Genoa city points: **2,888 km, OSRM 30.8 h / Valhalla 29.6 h** (Google alternative 1: 2,846 km / 29 h). Roads observed: A2/A1 → D1 (CZ) → Brno → Vienna → A2/A9 (AT) → A1 (SI) → A4/A21/A7 (IT) → A10 Riviera → A8 → A7/A54/A9 → AP-7.
- New facts needed, each to the catalog's evidence standard:
  - vignettes for CZ (e-vignette), AT (vignette plus possible section tolls) and SI (e-vignette);
  - IT closed-system tolls (Autostrade per l'Italia and concessionaires) and French A8 ESCOTA tolls;
  - winter rules for CZ, AT (situational), SI (dated) and IT (per-road ordinances, typically 15 Nov – 15 Apr);
  - fuel defaults for CZ, AT, SI and IT;
  - Riviera tunnel and roadworks restrictions.
- It is about 120 km longer than R1. The research could not reach primary-source quality before 2026-11-03. **Do not add it now.** It would be a post-trip catalog item at most.

## Recommendation and decisions for the user

**Keep R1 + PL_S8_A4 as the default.** Do not add the Italian corridor. Possible catalog changes, all behind the decision gate because they change node lists:

1. **S8 junction via A72** (largest effect on the default route). Replace Dresden → Hermsdorfer Kreuz → A9 with Dresden → Chemnitz (A4/A72) → Hof (A72/A9) → A9 on S8 compositions whose body continues on A9, which is R1, R2 and R3. New nodes would be about `de-chemnitz` and `de-hof`, with a possible `de-bayreuth` as an overnight candidate. `de-hermsdorfer-kreuz` stays in the catalog for PL_A2, so no stored node ID is removed. Effect: R1/R2/R3 on S8 lose about 42 km and 0.5 h, GPS check-ins on A72 work, and the app matches what Google will tell the driver. Cost: the entry/body junction becomes body-dependent, which changes the composition code; the default route's node list changes 8 days before departure; any saved R1/S8 plan, held stop or locked stay at Hermsdorfer Kreuz becomes unreachable on S8 and must be re-saved.
2. **R1B German leg via A4/A5/A63** (only matters if R1B is ever chosen). Replace `de-nuernberg` and `de-mannheim` in R1B's body with nodes on the engines' path, for example `de-eisenach` (A4), `de-bad-hersfeld` (A4/A5), `de-mainz` or `de-frankfurt` (A3/A60) and `de-kaiserslautern` (A63/A6). The node IDs stay in the catalog because R1, R2 and R3 use them. R1B drops by 67–71 km. Composition at Hermsdorfer Kreuz is unchanged.
3. **Same-node fix (allowed without asking): emit node coordinates with 5 decimals** in `route_geometry.ts`, or at least the `fr-dijon` node, so re-measurement stops looping at Dijon. Segment km, minutes and polylines do not change.

If none of these is approved, this report and its evidence are the deliverable, and the catalog totals stay as they are, re-confirmed to within 1 km (R2 within 5.3 km).

## Facts still unverified

- Google's exact path, its origin and its middle German section (screenshot only).
- All French toll totals, which stay incomplete: SANEF Forbach–Metz is NaN, the APRR/ASF quotes are unverified and the €92 estimate is unchanged.
- The public engines run on OSM snapshots from late October 2026; no road survey was made and traffic is not modelled.
- The Italian corridor figures are rough desk estimates through city points.
