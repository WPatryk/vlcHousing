# #85 T3 preview check (development candidate, after the toolbar fix)

Date: 2026-11-02, evening.

- `preview_status` before any tab: `{"available":false,"visible":false,"tabId":null,...}`.
- Owned server: `next dev -p 3183` from this worktree, `.e2e/properties.db` freshly seeded by `e2e/database_bootstrap.ts`, the same test-only values as `e2e/server.ts`, no `TURSO_*` names. Start script and raw server log are kept private (outside the repo) because they hold the test PINs.
- `preview_open` (own incognito tab, background) on `http://localhost:3183/login` worked. Resized to 390×844, chose Polski, signed in as Patryk.
- The app's service worker served an old cached script on the first try (binder still showed raw ISO dates and "Bundle Ref"), as in #84. After unregistering it and deleting `vlc-static-v1` / `vlc-dossiers-v1`, the reload showed the current code.

## What it showed (Polish, 390×844)

- Binder dates: "Wyjazd: wt., 3 lis, 07:00 · Docelowy przyjazd: pt., 6 lis, 15:00".
- Contract-check row: "Język dokumentu: język, którego używasz w aplikacji".
- Preview toolbar: title "Sprawdzenie umowy najmu (LAU i Ley 12/2023)" and the language line shown in full; 7 controls, all 44 px high and at least 44 px wide; none past the right edge (Print ends at x=361 of 390); nothing cut off; page overflow 0.
- Calendar file fetched with the Polish cookie: `X-WR-CALNAME:🇪🇸 Przeprowadzka Warszawa → Walencja: terminy i zadania`, 14 events, reminders start "Przypomnienie: [Patryk] …" (saved task titles stay as saved, in English), PRODID unchanged, no "Track:/Phase:/Status: in_progress" codes.

The measured EN/PL × 1440/390 captures, PDFs and console-error checks come from `e2e/documents_language.spec.ts` (repeatable on the final candidate); this preview is the live check.

Closed my own tab (`t3_preview_close`). Stopped only my own server tree (PIDs 28196 and 48820, started by my shell). Port 3183 has no listener afterwards. Keep-awake 49452 still running and untouched.
