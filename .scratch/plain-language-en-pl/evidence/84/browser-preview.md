# #84 T3 preview check (development, not the final candidate)

Date: 2026-11-02, about 15:10 local.

- `preview_status` (before any tab): `{"available":false,"visible":false,"tabId":null,...}`.
- Owned server: `next dev -p 3183` from this worktree, `.e2e/properties.db` freshly seeded by `e2e/database_bootstrap.ts`, the same test-only environment values as `e2e/server.ts`, no `TURSO_*` names (count 0). Log: `preview-server.log`.
- `preview_open` (own incognito tab, background) on `http://localhost:3183/login` worked; the first `preview_snapshot` returned the login page.
- Signed in as Patryk in Polish at 390x844.

## What it found

- Pets page at 390 px, Polish: the page was 13 px wider than the screen (`scrollWidth` 397, `clientWidth` 384). Cause: the right-hand group (status, edit, delete) on each step row could not wrap; the delete button ended at x=397. Fixed by letting the step row wrap (`flex-wrap`). After the fix: `scrollWidth` 384 = `clientWidth` 384; no control under 44 px; no clipped text.
- The app's service worker kept serving the old script after the edit; the tab only showed the fix after unregistering it and clearing `vlc-static-v1` / `vlc-dossiers-v1`. The Playwright journeys block service workers for this reason.
- Car registration dialog at 390 px, Polish, all four tabs: no control under 44 px, no clipped text, page overflow 0.

## Why the measured captures use Playwright

The preview worked, but every `preview_snapshot` returns the full accessibility tree (about 20 KB) with no option to leave it out, and it cannot save captures under a chosen name. Four language and width combinations with about nine screens each would not fit, and the captures must be taken again on the unchanged final candidate. The repeatable journeys in `e2e/valencia_pets_language.spec.ts` take the measured captures instead; they run inside the full E2E command.

Closed my own tab (`t3_preview_close`). Stopped only my own server tree (PIDs 12476 and 42060, started from this worktree). Port 3183 has no listener afterwards. Keep-awake 49452 still running and untouched.
