# Complexity audit

ESLint's complexity rule was applied to the three production files changed by #41.6d with a maximum of 10. `complexity.txt` contains the passing result. `measure-complexity.mjs` compares every function with local master `cdb65fe`; its full output is `complexity-details.json`.

Maximum function complexity by file:

- `transit_hotels.ts`: base 9, final 9. The new garage check is 8; the projection callback is 9. Room/parking budget is 5 (was 7).
- `TransitHotelVaultCard.tsx`: base 5, final 8. The per-night card owns its draft form; the outer card owns loading and shared refresh.
- `TransitHotelPassModal.tsx`: base 7, final 7.

The first projection draft measured 20 because of repeated optional/default branches. A required parking projection and a single missing-stay fallback brought it to 9; no generic abstraction or new dependency was added. `stayParking` has one caller because it is the small named domain boundary needed to satisfy the explicit complexity gate. No legacy function above 10 was touched; `RoadTripWorkspace.tsx` was not changed.

Commands: `node .scratch/roadmap-trip-planner/evidence/41-6d/measure-complexity.mjs`; with `ESLINT_USE_FLAT_CONFIG=false`, `corepack pnpm@9.15.5 exec eslint <three files> --rule 'complexity: [error, 10]'`.
