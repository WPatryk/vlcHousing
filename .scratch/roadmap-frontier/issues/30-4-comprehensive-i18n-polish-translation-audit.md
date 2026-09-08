# 30.4: App-Wide PL ⇄ EN Translation Parity & Comprehensive Browser Walkthrough Audit

**What to build:**
A comprehensive audit and implementation of full bilingual Polish ⇄ English localization across all 9 workspaces, 25+ modals, action sheets, print triggers, confirmation dialogs, and form fields.

1. **Root Cause Resolution**: Wire `useLanguage()` across all 8 unwired workspaces (`HousingWorkspace`, `CargoWorkspace`, `WarsawHandoverWorkspace`, `TimelineWorkspace`, `PetTransitWorkspace`, `RoadTransitWorkspace`, `RunwayWorkspace`, `ValenciaLandingWorkspace`) and all modals/cards.
2. **Dictionary Expansion (`src/lib/i18n/translations.ts`)**: Complete key symmetry between `en` and `pl` covering all UI buttons, partner attribution badges (`"Dodane przez: Patryk"`, `"Wspólne"`), table headers, tooltips, confirm prompts, empty states, and toast messages.
3. **Natural Polish Phrasing (`/no-ai-slop`)**: Thoroughly refine all Polish terminology to sound natural, concise, and native—avoiding literal machine-translations and artificial corporate jargon.
4. **Live Browser Talk-Through Verification**: Use Chrome DevTools MCP to systematically walk through every workspace and modal in both `PL` and `EN`, verifying zero untranslated English strings, correct layout flows, and zero console errors.

**Blocked by:**
Ticket #30.3

**Status:**
ready-for-agent

- [x] Complete codebase scan and AST audit identifying all hardcoded strings in `src/components/`.
- [x] Wire `useLanguage()` into all 8 workspaces and all subcomponents/modals.
- [x] Expand `src/lib/i18n/translations.ts` with complete namespaces for all workspaces, modals, and actions.
- [x] Polish copy refinement adhering strictly to natural Polish conventions and `/no-ai-slop`.
- [x] 100% key parity unit tests in `src/lib/i18n/translations.test.ts`.
- [x] Interactive Chrome DevTools browser walk-through across all 9 workspaces in `PL` and `EN` with visual confirmation.
