# Ticket #41.9: Profile-Driven Pet Features (Hidden at 0 Pets)

**Module**: `src/db/schema.ts` / `seed.ts` (profile defaults), workspace navigation, `PetTransitWorkspace.tsx`, `rivia_registry.ts` consumers, `readiness_index.ts`, `command_palette_index.ts`, `transit_checklist.ts`, `MasterDossierModal.tsx`  
**Branch**: `feat/41-9-pet-gating`  
**Skills**: `execute-ticket`, `tdd`  
**Priority**: **Tier 2 (Nice-to-have)**  
**Depends on**: — (independent; can run in parallel with #41.1)

---

> **Superseded scope, 2026-10-25:** The household HAS pets; they do not ride in the car. The zero-pet reset and hiding of household pet services below are withdrawn proposals, not implementation authority. Preserve pet profiles, Pet Transit, RIVIA, landlord and solvency mentions. This ticket is deferred until a revised Gate 1 for trip-specific pet visibility is approved. The original proposal is retained below as history.

## 🎯 Context & Objective
The household is relocating **without animals**. The profile currently seeds "2 cats, Mimi & Gucio", while other parts of the app assume a dog. Pet features should follow the profile: present when `petsCount > 0`, hidden completely when it's 0. Nothing is deleted from the codebase.

---

## 🏗️ Architectural Specification
- Profile seed and defaults: `petsCount: 0`, `petsType: "none"`, `petNames: null`. Add a data fix for existing DBs, applied to local and Turso.
- Add a single helper `hasPets(profile)`, and route every pet surface through it:
  - Pet Transit workspace tab: hidden, and shortcut numbers re-flow without gaps;
  - the readiness index pet pillar: weight redistributed to the remaining pillars, with weights summing to 100%;
  - command palette pet entries;
  - Master Dossier pet dossiers;
  - RIVIA registry cards in Valencia Landing;
  - pet comfort-stop intervals in `transit_checklist.ts` (the general driver-fatigue stops stay);
  - pocket card microchip panel.
- `?tab=pet-transit` with 0 pets redirects to Mission Control. No dead link.

---

## ✅ Acceptance Criteria
- [ ] Unit tests: readiness weights sum to 100% with and without pets. Palette index excludes pet entries at 0 pets.
- [ ] E2E: with 0 pets, no pet UI is reachable (tab, palette, dossier, landing). Setting `petsCount: 1` in Settings restores it.
- [ ] Hotkeys `1`–`n` stay contiguous.
- [ ] PL/EN parity. `pnpm verify` and `pnpm test:e2e` green.
