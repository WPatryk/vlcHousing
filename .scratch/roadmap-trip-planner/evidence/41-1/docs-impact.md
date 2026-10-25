# #41.1 documentation impact — 2026-10-25

Integration refresh: origin/master 49c469e was merged normally as c9af5ce. Dependency/security changes remain identical to master; no production code was edited during this refresh. [Integration evidence](integration.md) records the fresh install, audit, verify, E2E, local browser results and unchanged console blocker. Gemini review is requested on the committed integration head; its durable task result supplies the independent verdict. Root and decision-log changes below still belong to W1 synchronization. The original implementation/review handoff below is historical.

The coordinator owns shared documents. No shared root document, decision log, ledger or group file was edited. Implementation contributors: Anthropic (recovered types, routing/research tools and evidence) and OpenAI (recovered-source research report, corrected geometry, tests, catalog, distance migration and verification). Independent Gemini review remains the coordinator's responsibility.

## Complete document inventory

| Document | Status | Reason |
| --- | --- | --- |
| `ROADMAP.md` | **change requested** | Replace #41.1's planned row with the review-aware row below; remove unsupported cheapest/zone-free claims. |
| `CONTEXT.md` | **change requested** | Add the five new glossary terms below; distance is now catalog-derived while legacy itinerary rewiring remains pending. |
| `AGENTS.md` | **change requested** | Add route module inventory and correct two calculator descriptions below. |
| `README.md` | **change requested** | Add the current catalog feature and its research limits using the exact paragraph below. |
| `QUICK_START.md` | **no change needed** | No command, dependency, setup key, database schema or installation workflow changed. |
| `docs/agents/domain.md` | **no change needed** | CONTEXT remains the glossary; its discovery convention is unchanged. |
| `docs/agents/issue-tracker.md` | **no change needed** | No issue workflow or GitHub configuration changed. |
| `docs/agents/triage-labels.md` | **no change needed** | No labels changed. |
| `docs/architecture-review-ponytail.md` | **no change needed** | Historical review of deployment/shared-access design; no route facts or changed interfaces are prescribed. |
| `docs/codebase-analysis-ux-dx-ax.md` | **changed** | Replaced the inventory's stale fixed-distance claim; identified old size figures as historical. |
| `docs/deploy-ready-implementation-plan.md` | **no change needed** | Route data does not alter the deployment plan, authentication or persistence. |
| `docs/deployment-runbook.md` | **no change needed** | No production migration, backup contract or environment change; all verification used local databases. |
| `docs/shared-access-and-deployment-architecture.md` | **no change needed** | No shared-access or deployment architecture change. |
| `docs/research/pet-transit-compliance.md` | **no change needed** | Household pets remain; this ticket neither edits pet guidance nor assumes they ride in the car. |
| `docs/research/spanish-rental-regulations.md` | **no change needed** | Housing law is outside route-data scope. |
| `docs/research/warsaw-valencia-driving-route.md` | **changed** | Dated supersession banner replaces route/distance/toll/three-night guidance; DGT matriculation sections explicitly remain valid. |
| `docs/research/route-alternatives-2026.md` | **changed (new)** | Primary-source report, route/distance fixtures, prefecture findings, sourced fuel defaults, explicit unknown prices and unverified facts. |
| `.scratch/roadmap-trip-planner/issues/41-1-route-catalog-research-and-dataset.md` | **changed** | Acceptance status and delivery limitations recorded honestly; no other ticket changed. |
| `.scratch/roadmap-trip-planner/README.md` | **change requested** | Correct outdated A2 price, winter advice and household/travel distinction below. |
| `.scratch/roadmap-trip-planner/IMPLEMENTATION_PROMPT.md` | **change requested** | Its original environment-copy instruction must match the stricter database guard used for this worker. |
| `.scratch/roadmap-trip-planner/evidence/41-1/real-run.md` | **changed (new)** | Commands, screenshots, observed success/rejection paths and baseline-proven blockers. |
| `.scratch/roadmap-trip-planner/evidence/41-1/docs-impact.md` | **changed (new)** | This inventory and coordinator handoff. |

## Exact shared-document changes requested

### ROADMAP.md

Replace the #41.1 Wave 8 row with the following. Keep the blocker status until the coordinator resolves the zero-console-error requirement and independent review; do not label the ticket merged merely because a branch exists.

```markdown
| **#41.1** | **Route Catalog (4 Routes, Researched Offline Data)** | • R1 Rhône, R1B Lorraine, R2 Massif Central and R3 Switzerland; two Polish entries join at Hermsdorfer Kreuz.<br>• Offline road geometry, derived distances, town candidates, fuel defaults and sourced toll/seasonal facts; unknown French prices remain explicit.<br>• Default R1/S8–A4 distance 2,767 km replaces duplicated totals; legacy checkpoint/hotel/map rewires remain in later tickets.<br>• 695 unit tests; see ticket evidence for browser/E2E results and blockers. | **Tier 1** | **IMPLEMENTED — REVIEW / REAL-RUN BLOCKER** | [Issue #41.1](.scratch/roadmap-trip-planner/issues/41-1-route-catalog-research-and-dataset.md) |
```

Historical completed rows can retain their original delivered distances only when clearly identified as historical. Current guidance should link the new report, rather than repeat 2,650 km or claim R2 is proven cheapest / R1B entirely exempt from winter zones.

### CONTEXT.md

Append this glossary section:

```markdown
### Adaptive Trip Planner — Route Catalog

**Route Catalog (`src/lib/routes/`)**:
The sourced offline dataset for four Warsaw–Valencia corridors and two Polish entry legs. R1 plus PL_S8_A4 is the default selection. Total distance is derived from segment road kilometres; uncertain prices and rules retain provenance and confidence.
_Avoid_: Fixed Route A distance, live routing API, guaranteed toll quote.

**Entry Leg**:
The switchable Polish approach: S8/A4 through Wrocław, Görlitz and Dresden, or A2 through Poznań, Świecko and Leipzig. Both connect to the same Hermsdorfer Kreuz join node before the route body.
_Avoid_: Interchangeable city endpoints, a separate complete route.

**Route Segment**:
A directed road section between two consecutive route nodes, with road kilometres, typical driving minutes, offline geometry, road identifiers, fuel default, toll records and seasonal rules. Cumulative kilometres are derived by kmFromStart, never stored a second time.
_Avoid_: Straight-line distance, cumulative checkpoint kilometre field.

**Seasonal Rule**:
A sourced equipment obligation attached to a segment: a dated_zone uses a recurring calendar window, while weather_triggered applies when specified road conditions occur. French qualifying tyres OR carried chains/socks are alternatives; German wintry-condition tyre requirements cannot be satisfied by carrying chains. Unverified zone applicability must not become a confirmed compliant result.
_Avoid_: One Europe-wide winter rule, chains always sufficient, automatic whole-department restriction.

**Overnight Candidate**:
A corridor town suggested for a hotel search, not a booking or verified secure-parking guarantee. Parking security, availability, detour distance and roof-box clearance must be checked with the actual accommodation. A border-town node can also carry overnight search notes.
_Avoid_: Booked hotel, verified garage height, mandatory stop.
```

### AGENTS.md

Add this inventory entry:

```markdown
- `routes/route_catalog.ts`, `route_types.ts`, `route_geometry.ts`, `route_facts.ts`: Sourced offline Route Catalog for R1/R1B/R2/R3 and S8/A4 or A2 entry legs; Hermsdorfer Kreuz composition, typed invalid-selection errors, derived cumulative kilometres, approximate overnight town candidates, national petrol defaults, toll provenance and seasonal rules. Unknown toll amounts use NaN and must be rejected by money consumers; French route totals are not verified quotes. See `docs/research/route-alternatives-2026.md`.
```

Replace the existing two inventory entries with:

```markdown
- `calculators/driving_transit_costs.ts`: Uses the default Route Catalog distance for the legacy fuel budget and retains the existing fixed toll/hotel/badge assumptions and DGT Modelo 06 exemption checks. Active-route costs and itinerary generation belong to later Wave 8 tickets.
- `calculators/transit_expense_log.ts`: Fuel/toll receipt variance and driving-stint telemetry; default remaining-distance/ETA calculations read the Route Catalog total. Legacy runway, fake receipts and checkpoint rewiring remain owned by later Wave 8 tickets.
```

### README.md

Add to the current feature description:

```markdown
The offline Route Catalog compares four Warsaw–Valencia corridors with S8/A4 or A2 Polish entry legs. The default R1/S8–A4 corridor is 2,767 km. Distances, geometry, fuel defaults and toll/seasonal provenance are documented in [Route alternatives 2026](docs/research/route-alternatives-2026.md); complete French toll totals and some road-zone boundaries remain unverified. Existing checkpoint, hotel and active-route planner integration is delivered by the remaining Wave 8 tickets. Verification evidence: [#41.1 real run](.scratch/roadmap-trip-planner/evidence/41-1/real-run.md).
```

### Wave 8 decision log

Replace the Polish-entry sentence in decision 8 with:

```markdown
- Polish entry leg is switchable: **S8 + A4 (free for this under-3.5-tonne car)** or **A2 via Poznań/Berlin (141 PLN standard / 137 PLN eligible videotolling, September 2026 tariff)**. Both entries continue to Hermsdorfer Kreuz. See the #41.1 research report; earlier 111/138 PLN estimates are superseded.
```

Replace the socks-only pre-trip bullet with:

```markdown
- If the tyres lack 3PMSF, suitable carried chains/socks can satisfy the French dated-zone alternative, but they do not satisfy Germany's weather-triggered tyre obligation. Avoid German wintry conditions without qualifying tyres; check route conditions and all posted restrictions.
```

Replace decision 14 with wording consistent with the user's clarification:

```markdown
14. Household pets remain in the profile and pet features. No animals ride in the car on this trip. Ticket #41.9 controls profile-driven visibility; #41.1 does not delete or change pet features.
```

The approximate French €90/€50 claims in decision 8 should become:

```markdown
French class 1 route totals are provisional: exact current gate matches, the June ASF revision and R2's A79/A71 charges remain unresolved. R2 is not proven cheapest, and R1B is not certified free of all dated-zone obligations. Consult the report's Unverified facts before choosing on price or winter-equipment grounds.
```

### IMPLEMENTATION_PROMPT.md

Replace worker bootstrap's environment-copy instruction with:

```markdown
Create the worktree's `.env.local` using ONLY `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET` and `CALENDAR_TOKEN` from the main checkout. Never copy `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` or `VERCEL_OIDC_TOKEN`; never read `.env.prod`; never print secrets. Before every database push/seed, dev server or E2E run, confirm `TURSO_DATABASE_URL` is unset in the shell and absent from the worktree environment file. Stop if it is present.
```

## In-code documentation inventory

| In-code document | Status | Reason |
| --- | --- | --- |
| `routes/route_types.ts` header and price-field JSDoc | **changed (new)** | Defines derived distances, provenance and NaN unknown-price semantics. |
| `routes/route_catalog.ts` header, composeRoute / kmFromStart JSDoc | **changed (new)** | Explains the public boundary, typed errors, join and origin-zero/unknown-node behavior. |
| `routes/route_geometry.ts` generated header | **changed (new)** | Names the final input/generator, two-engine means, sampled geometry and estimated subdivisions. |
| `routes/route_facts.ts` header and fuel/unknown-price comments | **changed (new)** | Distinguishes national petrol defaults, quote scope and unresolved amounts. |
| `calculators/driving_transit_costs.ts` header | **changed** | Removed fixed 2,650 km claim and explicitly retained legacy cost assumptions. |
| `calculators/transit_expense_log.ts` module/function JSDoc | **no change needed** | Existing telemetry description still applies; implementation now imports the catalog default. |
| `calculators/transit_execution.ts` progress JSDoc | **no change needed** | Still calculates checkpoint progress; no new checkpoint model or dates introduced. |
| `calculators/road_emergency_protocols.ts` nearest-clinic JSDoc | **changed** | Replaced stale distance description; pet wording and clinic behavior preserved. |
| `maps/route_map_data.ts` module comments | **no change needed** | Existing legacy map/waypoint contract remains, with only destination distance metadata changed. |
| `export/master_dossier.ts`, `pwa/service_worker_config.ts`, `search/command_palette_index.ts` comments | **no change needed** | Only distance-labelled titles changed; binder, cache and search contracts unchanged. |
| Changed UI components and translations | **no change needed** | Existing interaction contracts unchanged; only distance expressions/imports changed. |
| E2E route-distance comment | **changed** | References catalog distance instead of the old fixed number. |
| Cargo/housing fixture test comments | **no change needed** | Existing intent unchanged; added existing factory defaults to fix baseline type errors. |

## Compatibility and deferred work

- No deprecated distance shims remain: all three old constants had only local readers, which were migrated. The grep-style regression test excludes test files but scans every source module.
- Two old literal occurrences remain intentionally: `src/db/seed.ts`'s expense name and the final checkpoint in `getDefaultCheckpoints()`. Checkpoints, hotel fixtures and map/corridor coordinates are explicitly outside #41.1. A completed legacy final checkpoint can therefore disagree with the new total until #41.6; this ticket does not silently rewrite its data.
- The old cost calculator still charges its legacy Polish/French toll assumptions. Only its distance changed, as requested; route-aware money integration is #41.4.
- Unknown toll prices are `Number.NaN`, `confidence: unverified`, with source URLs and notes. JSON serializes NaN as null. #41.4 must detect non-finite amounts and show an incomplete estimate, never add them as zero or show a verified complete price.
- `speedLimitKmh` is nominal country/road-class information, not point-by-point legal guidance. Germany's 130 is advisory. Mixed RCEA/local-road limits and temporary signed limits are not surveyed.
- Console warning is reproduced on e27ead6 in `baseline-browser.json`. The coordinator must resolve or explicitly handle the real-run gate; this worker does not change the unrelated production toast store.
