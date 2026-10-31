# #81 T3 preview check and packing touch sizes (test sub-agent, 2026-10-31)

Server: `next dev -p 3182` from this worktree, seeded `.e2e/properties.db`, E2E clock and PINs as in `e2e/server.ts`. 0 `TURSO*` variable names before start. Stopped afterwards (PID 54512, port 3182 free).

## T3 preview tool results (raw)

1. `preview_status` → `{"available":false,"visible":false,"tabId":null,...}`.
2. `preview_open {url: http://localhost:3182/login, open:false, reuseExistingTab:false, profileId:"incognito"}` → `{"available":true,"visible":false,"tabId":"tab_a_cef03187-...",...}`. So the tool works; "status unavailable" only meant no tab was open yet.
3. `preview_resize freeform 1440×900` → `"viewport":{"width":1280,"height":800}` in the reply, but `preview_evaluate` read `innerWidth 1440, innerHeight 900`.
4. `preview_snapshot` → `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` Retried once after `preview_open {open:true}` (tab still reported `visible:false`): same timeout. No T3 screenshots.
5. `preview_click` (PL language button) → `Preview automation click timed out after 15000ms.` Page scripts through `preview_evaluate` worked, so login, language switch and measuring were done that way.
6. `preview_resize freeform 390×844` and `preset iphone-12-pro` → reply `"setting":{"width":390,"height":844}`, but the page kept `innerWidth 1440, innerHeight 900` (`visualViewport` 1434×900), also after reloading. **The phone size could not be checked in T3.**
7. The app's service worker served the old page after a source edit. Unregistering it and clearing caches `vlc-static-v1`, `vlc-dossiers-v1` fixed this (T3 tab only; the e2e tests block service workers).

Result: T3 covered the packing workspace at 1440×900 in English and Polish (measured sizes, sideways scroll, cut-off text, visible text). The 390×844 checks and all screenshots come from the Playwright test `e2e/trip_language.spec.ts` in the full run (`e2e-attempt-4.txt`, `browser/`).

## Packing workspace controls under 44 px (1440×900, measured with getBoundingClientRect)

| Control (file) | Touched by #81 | Before | After |
| --- | --- | --- | --- |
| Box card "See contents / Pokaż zawartość" icon button (`CargoBoxCard.tsx`) | file and label | 36×36 | 44×44 |
| Box card "Edit box / Edytuj karton" icon button | file and label | 36×36 | 44×44 |
| Box card "Delete box / Usuń karton" icon button | file and label | 36×36 | 44×44 |
| Box card "Copy number / Kopiuj numer" icon button | file and label | 16×16 | 44×44 |
| Box card status list | options rewritten | 169×36 (EN) | 169×44 EN, 184×44 PL |
| Boot limit presets 150/180/220 kg (`PayloadBudgetGauge.tsx`) | labels now `formatKg` | 67×24, 69×26, 67×24 | 67×44, 69×44, 67×44 |
| Box card carrier tracking link (DPD, "Other Carrier") | no | 32×16, 98×16 | unchanged, older control not touched by #81 |

The "before" values were measured on the current #81 page (new wording visible) before the class change. After the change: no sideways scrolling (`scrollWidth - innerWidth = -6`) and no cut-off text in the workspace in either language.

## Seen in Polish, not changed

- "Other Carrier" is shown in the Polish view. It is a fixed fallback name in `src/lib/calculators/cargo_budget.ts:125`, not translated.
- "Box #04 (DPD)", box titles, rooms and notes are saved household data and stay as saved (as the handoff says).
