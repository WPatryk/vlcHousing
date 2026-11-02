# #84 checkpoint 8: real screen review (development runs)

Date: 2026-11-02. Nothing committed. These are development runs, not the final candidate.

## T3 preview

See `browser-preview.md`: preview opened and worked; it found a 13 px page overflow on the Polish phone pets page (fixed with `flex-wrap` on the step row) and confirmed the DGT dialog at 390 px. The measured captures use the Playwright journey because each snapshot returns a ~20 KB tree and cannot save named captures.

## New browser journey

`e2e/valencia_pets_language.spec.ts`: English and Polish at 1440x900 and 390x844. Opens the landing page, appointments (Tasa tab), SIP (steps and centre), RIVIA (deadline and steps), SEPA (short IBAN message and bills), DGT (tick step 1, 75 days → tax due, ITV, print tab), the Road Trip DGT card, the pets page, the add-step window and the pet travel papers window. Each screen: no control under 44 px (checkbox measured by its label, as in the #82 journey), no clipped text, no page overflow, no page or console errors. Captures and `*-measurements.json` in `browser/`.

Runs: `browser-dev-1.txt` (4 failed: the #83 tax-card checkbox measured without its label; fixed in the test), `browser-dev-2.txt` (4 failed: SIP emergency phone link 18 px high; fixed to 44 px), `browser-dev-3.txt` to `browser-dev-5.txt` (4 passed each).

## Fixes from reading the captures

- "Preview A4" and "Print Dossier (PDF)" were English inside Polish dialogs (SIP, SEPA, RIVIA, DGT). They now use the existing `masterDossier.previewAction` key and a new `dgtMatriculation.print` key. The five existing print-button labels moved to sentence case (EN/PL). Print views are unchanged (#85).
- Appointments, SIP and DGT dialog headers squeezed the title into a narrow column on phones; the header now wraps the buttons under the title (`flex-wrap`, title `min-w-[16rem]`).
- The Road Trip card capture was hidden under the sticky top bar; the journey now centres the card heading first.
- Unit test: the Polish DGT test also checks the two translated print-area buttons.

## Next

Docs (language guide, AGENTS, CONTEXT), evidence files, then the full gates once on the unchanged candidate.
