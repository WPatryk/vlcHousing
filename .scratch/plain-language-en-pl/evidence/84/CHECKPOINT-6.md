# #84 checkpoint 6: car registration (DGT)

Date: 2026-11-02. Nothing committed.

## Done

- The DGT window is now a labelled dialog ("Registering the car in Spain (DGT)" / "Rejestracja auta w Hiszpanii (DGT)") with a translated close button.
- Plain English and Polish tiles, tabs, step cards, deadline explainer, slider labels, ITV station cards and the Road Trip DGT card.
- Step text is looked up by step number while drawing (`localizeMatriculationStep`), so ticked steps survive a language switch. `getDefaultMatriculationSteps()` stays English because the print view (#85) and calculator tests read it.
- ITV opening hours and station services are translated at display time (`localizeItvText`); unknown text falls back to the original.
- Claims made accurate: "100% Tax Saved" now says whether the exemption applies (`isExempt`); the deadline text names the two other conditions the calculator already checks (6 months of ownership, 12 months living outside Spain); the "€0 (Exempt)" badge became "No fee" (step 8, deregistering in Poland, is not a tax exemption).
- Money uses `formatMoney`, fiscal horsepower uses the existing `formatNumber`.
- Step tick button 44 px with `aria-pressed` and a label; website links, ITV booking link and the slider are 44 px high; the slider has a label.
- Road Trip card button now says what it does ("Open car registration steps"); it opens the helper, it never exported a file.
- Unchanged: calculator numbers and rules, print/preview buttons and the print view (#85; its headings are Spanish and its step table shows the English calculator titles).

## Tests

- Red: `red-dgt.txt` (dialog with the Polish name missing). Green: `green-dgt.txt` (5 files, 138 tests). `tsc --noEmit` exit 0 (`tsc-dgt.txt`).

## Next

Pet transit workspace and the pet transit dossier window chrome.
