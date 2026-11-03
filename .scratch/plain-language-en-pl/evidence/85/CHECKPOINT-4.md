# Ticket 85 checkpoint 4: calendar file and download responses (2026-11-02)

Done (uncommitted, Anthropic Claude Opus 5.5):
- Calendar file (`src/lib/export/calendar.ts`): new `language` option (default `en`). The download route passes the `vlc_lang` cookie language. App-written text follows it: calendar name, "Both" owner tag (`common.both`, PL "Razem"), topic/stage/status lines (existing `timeline.track*`, `timeline.phaseNumber` + `phases.phaseN`, `common.*` labels instead of `pet_transit` / `in_progress` codes) and the two reminder texts. Saved titles and descriptions are inserted as entered (`replace("{title}", () => summary)`, so `$&` and `{tokens}` stay literal). Machine fields unchanged: PRODID, UID, DTSTART, CATEGORIES, STATUS, TRIGGER, X-WR-TIMEZONE.
- Calendar subscriptions opened with `?token=` carry no cookie and stay English (recorded in OTHER-TICKET-FINDINGS #9).
- Download routes (`/api/export/calendar`, `/todoist`, `/backup`): sign-in and failure messages come from the new `exportResponse` group in the cookie language. `/api/diagnostics/health` is unchanged (#80 scope).
- Todoist CSV unchanged on purpose: it holds saved text plus Todoist import tokens (`TYPE`, `DATE_LANG=en`, `RESPONSIBLE`). The buttons that start the downloads already had plain EN/PL labels.
- `e2e/authenticated_contracts.spec.ts`: the anonymous check now pins the exact English message per download instead of `/Unauthorized/` (health keeps `/Unauthorized/`). Not yet browser-run.

Red → green:
- `red-exports.txt`: 3 failed, 2 passed (2 calendar tests, the signed-out language test).
- The signed-in failure test (500 in Polish) was written after the route change, so it has no separate red run; before this change all three routes returned hard-coded English text.
- Description pins captured from a temporary capture test (deleted; it ran through `run-check.ps1`), not guessed.
- `green-exports.txt`: 59 passed in 11 files (`src/lib/export`, `src/app`, `src/lib/i18n`). `tsc-chunk4.txt` exit 0.
- The route test mocks `@/db`, so `src/db/index.ts` never opens a database. The worktree's `data/properties.db` is an empty file last changed 2026-10-31 and was not touched.

Process note: one capture attempt called pnpm from Git Bash without the runner's TURSO guard; it produced no output. `env` showed 0 `TURSO*` names at that moment, and the retry used the runner.

Next: new E2E journey and targeted E2E for changed specs, browser proof, docs, final gates.
