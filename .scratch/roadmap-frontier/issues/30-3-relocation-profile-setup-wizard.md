# 30.3: Relocation Profile Setup Wizard & Dynamic Configuration Engine

**What to build:**
A dynamic relocation configuration engine replacing hardcoded values with user-defined settings:
1. Database schema `relocation_profile` storing move date, pet profiles, vehicle model & payload budget, and B2B incomes / Warsaw rental yields.
2. 4-step first-run onboarding setup wizard + persistent "Settings" modal in HeaderHUD.
3. Dynamic binding across all 9 workspaces (calculating countdowns, trunk payload warnings, cat transport compliance, and solvency ratios from user answers).

**Blocked by:**
Ticket #30.2

**Status:**
ready-for-agent

- [x] SQLite/LibSQL table `relocation_profile` and Server Actions in `src/app/actions.ts`.
- [x] 4-step setup wizard modal for initial configuration.
- [x] HeaderHUD "Settings" gear button to modify profile parameters at any time.
- [x] Dynamic integration across calculators: Route costs, Cargo budget, Solvency, Warsaw yield, and Pet transit.
- [x] 100% unit test coverage for relocation profile state and recalculation helpers.
