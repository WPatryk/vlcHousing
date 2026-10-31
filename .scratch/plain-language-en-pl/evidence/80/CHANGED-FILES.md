# Candidate files

Source, tests and current docs (uncommitted):

- `AGENTS.md`
- `CONTEXT.md`
- `docs/language-guide.md`
- `e2e/auth_session.spec.ts`
- `e2e/cargo_payload.spec.ts`
- `e2e/complete_trip_save.spec.ts`
- `e2e/helpers/auth.ts`
- `e2e/helpers/navigation.ts`
- `e2e/mobile_offline.spec.ts`
- `e2e/shared_language.spec.ts`
- `e2e/trip_persistence.spec.ts`
- `public/sw.js`
- `src/app/layout.tsx`
- `src/app/login/page.tsx`
- `src/components/CommandCenterApp.tsx`
- `src/components/brand/BrandLogo.tsx`
- `src/components/layout/CommandPaletteModal.tsx`
- `src/components/layout/DiagnosticsModal.test.tsx`
- `src/components/layout/DiagnosticsModal.tsx`
- `src/components/layout/HeaderHUD.tsx`
- `src/components/layout/MobileNav.tsx`
- `src/components/pwa/OfflineStatusBar.tsx`
- `src/components/ui/DualCurrencyInput.test.tsx`
- `src/components/ui/DualCurrencyInput.tsx`
- `src/components/ui/ToastContainer.tsx`
- `src/components/wizard/SettingsModal.tsx`
- `src/components/wizard/SetupWizardModal.test.tsx`
- `src/components/wizard/SetupWizardModal.tsx`
- `src/components/wizard/shared_language.test.tsx`
- `src/components/workspaces/browser_smoke_audit.test.ts`
- `src/lib/TripCostContext.test.tsx`
- `src/lib/TripCostContext.tsx`
- `src/lib/calculators/currency_converter.ts`
- `src/lib/e2e_roadmap_delivery.test.ts`
- `src/lib/i18n/LanguageContext.test.tsx`
- `src/lib/i18n/LanguageContext.tsx`
- `src/lib/i18n/shared_feedback.ts`
- `src/lib/i18n/translations.test.ts`
- `src/lib/i18n/translations.ts`
- `src/lib/search/command_palette.test.ts`
- `src/lib/search/command_palette_index.ts`

Evidence: `.scratch/plain-language-en-pl/evidence/80/`. Preserve coordinator batch records and planning imports. The local bin wrapper is host tooling; omit it from application/CI source. Coordinator can force-add intended evidence if ignored.

## 2026-10-31 correction — repair round 1 files

Changed on top of reviewed HEAD a1c1e31 (uncommitted; GPT partial plus Claude completion):

- `docs/language-guide.md`
- `e2e/shared_language.spec.ts`
- `e2e/trip_persistence.spec.ts`
- `src/components/CommandCenterApp.tsx`
- `src/components/layout/DiagnosticsModal.test.tsx`
- `src/components/layout/DiagnosticsModal.tsx`
- `src/components/layout/MobileNav.tsx`
- `src/components/wizard/SettingsModal.tsx`
- `src/components/wizard/SetupWizardModal.tsx`
- `src/components/wizard/shared_language.test.tsx`
- `src/lib/calculators/trip_planner_input.ts`
- `src/lib/calculators/trip_settings.ts`
- `src/lib/i18n/shared_feedback.ts`
- `src/lib/i18n/translations.ts`
- `src/lib/search/command_palette.test.ts`
- `src/lib/search/command_palette_index.ts`

Evidence: `repair-claude-1/` (REPAIR-REPORT.md, logs, `browser/` captures). Leave `repair-claude-1/historical-before.zip` out of the commit.
