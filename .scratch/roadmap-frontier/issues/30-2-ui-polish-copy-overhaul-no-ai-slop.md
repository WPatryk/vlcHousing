# 30.2: UI Polish, Natural Translations (/no-ai-slop) & Partner Property Attribution

**What to build:**
Comprehensive UI and language refinement across the entire application:
1. **Purge AI Slop**: Re-write all titles, subtitles, card headers, tooltips, and badges in `src/lib/i18n/translations.ts` into natural human Polish and direct English using `/no-ai-slop` principles (remove "Matryca Sprintu", "Zaalokowany Runway", "Hub Dossier", "Wariancja Kosztów", "Centrum Misji").
2. **2-Cats Pet Unification**: Update all pet travel protocols, checklists, carrier dimensions, and RIVIA references specifically for **2 cats** (remove all dog/canine references).
3. **Valencia Map Streamlining**: Remove unnecessary district & Turia park toggle checkboxes from the map view.
4. **Partner Property Attribution**: Add an explicit `"Added by [Partner]"` badge/label on every property card in Housing Workspace.

**Blocked by:**
None (Immediate Frontier)

**Status:**
ready-for-agent

- [ ] Complete re-write of `src/lib/i18n/translations.ts` with natural human Polish and concise English.
- [ ] Replacement of all dog/canine references with 2-cat travel protocols across checklists, dossiers, and navigation.
- [ ] Removal of district/Turia toggle checkboxes on `ValenciaNeighborhoodMap.tsx`.
- [ ] Prominent `"Added by Patryk"`, `"Added by Marlena"`, or `"Added by Both"` partner badge on each property listing card.
- [ ] 100% test coverage and zero lint or type errors.
