# Deploy-Ready Architecture — Ticket Roadmap

Each change is organized into clean, focused tickets across 3 groups. Each ticket:
1. Gets its own branch (`feat/<ticket-id>`)
2. Implement the change
3. Run test and lint checks (`pnpm test`, `pnpm build`)
4. Commit and push to origin
5. Switch to the next ticket

---

## Group 1: Database (Dual-Mode Client)

### Ticket 1.1 — `feat/db-dual-mode-client` `[COMPLETED ✅]`
**Scope**: Update `src/db/index.ts` to support both Turso (cloud LibSQL) and local file SQLite.
- Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` support to `createClient()`.
- Guard `fs.mkdirSync(dbDir)` so it only executes for local file DB (`if (!process.env.TURSO_DATABASE_URL)`).
- Fall back cleanly to `file:data/properties.db` when env vars are absent.

### Ticket 1.2 — `feat/db-guard-init` `[COMPLETED ✅]`
> **Superseded (2026-10-25, #41.3):** the guard described below no longer matches the code. `initializeDatabase()` now runs only idempotent additive migrations on every environment including Turso (`CREATE TABLE IF NOT EXISTS`, missing columns, default `trip_plan` row); data-rewriting steps run on local SQLite only (`shouldRunDestructiveMigrations()`) and reach production through the approved step in [`deployment-runbook.md`](deployment-runbook.md). Original text kept as history.

**Scope**: Guard `initializeDatabase()` so DDL/DROP migrations never run against cloud DB.
- Guard inside `initializeDatabase()`: `if (process.env.TURSO_DATABASE_URL || process.env.NODE_ENV === 'production') return;`.
- Keeps raw table creation and schema upgrade checks strictly for local dev SQLite.
- `src/app/page.tsx` can continue calling `await initializeDatabase()` safely as a zero-cost no-op.

### Ticket 1.3 — `feat/db-env-example` `[COMPLETED ✅]`
**Scope**: Create `.env.local.example` documenting all configuration keys.
- Variables: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `APP_PIN_PATRYK`, `APP_PIN_MARLENA`, `SESSION_SECRET`, `CALENDAR_TOKEN`.
- Concise inline comments explaining usage and generation instructions (e.g. `openssl rand -hex 32`).

---

## Group 2: Auth System (PIN Cookie)

### Ticket 2.1 — `feat/auth-utilities` `[COMPLETED ✅]`
**Scope**: Create `src/lib/auth.ts` — HMAC cookie sign & verify utilities.
- Implemented with standard Web Crypto API (`crypto.subtle`) — 0 runtime dependencies, Edge compatible.
- Exports: `signCookie(partner)`, `verifyCookie(value)`, `AUTH_COOKIE_NAME`, and `Partner` types.

### Ticket 2.2 — `feat/auth-login-page` `[COMPLETED ✅]`
**Scope**: Create login UI and authentication Server Action.
- `src/app/login/page.tsx`: Client Component with partner selector (`Patryk` / `Marlena`), 4-digit PIN input pad, and warm slate/amber styling.
- `src/app/login/actions.ts`: Server Action validating PIN against `APP_PIN_PATRYK` or `APP_PIN_MARLENA`, issuing signed HTTP-only cookie, and redirecting to `/`.
*(Note: Built before middleware so route redirection targets an existing page).*

### Ticket 2.3 — `feat/auth-middleware` `[COMPLETED ✅]`
**Scope**: Create `src/middleware.ts` — Next.js Edge Middleware gatekeeper.
- Validates `vlc_partner_session` cookie on incoming requests.
- Redirects unauthenticated requests to `/login`.
- Whitelists: `/login`, `/api/export/calendar`, `/_next/`, static assets (`/icons/`, `favicon.ico`), `manifest.json`.
- Dev-mode resilience: If in `development` and `SESSION_SECRET` is unset, logs a warning and allows request through.

---

## Group 3: Calendar Token & Mobile PWA

### Ticket 3.1 — `feat/calendar-token-auth` `[COMPLETED ✅]`
**Scope**: Add dual-mode authorization to `src/app/api/export/calendar/route.ts`.
- Allows access if request has a valid `vlc_partner_session` cookie (in-app download button) OR valid `?token=<CALENDAR_TOKEN>` query param (Webcal calendar subscription).
- Prevents breaking in-app calendar exports while keeping external subscriptions authenticated.

### Ticket 3.2 — `feat/pwa-support` `[COMPLETED ✅]`
**Scope**: Complete PWA standalone configuration.
- `public/manifest.json`: Web app manifest with `display: standalone`, theme colors, start URL, and icon paths.
- `src/app/layout.tsx`: Add PWA metadata (`manifest: "/manifest.json"`, `appleWebApp` settings, theme colors) via Next.js 15 `Metadata` export.
- Generate standard app icon placeholders in `public/icons/`.

---

## Execution Protocol (per ticket)

```bash
1. git checkout master
2. git checkout -b feat/<ticket-id>
3. Implement the changes
4. Run verification: pnpm test && pnpm build
5. git add . && git commit -m "feat: <description>"
6. git push -u origin feat/<ticket-id>
7. Switch to next ticket
```

## Final Verification & Deployment Testing
After all 3 groups (8 tickets) are completed and merged:
- Run `pnpm build` to ensure end-to-end type safety, Edge Middleware compilation, and static asset packaging.
- Test login flow with PIN credentials, Turso cloud connection toggle, and calendar feed subscription.
- Verify PWA installation on mobile and desktop devices.

---

## Next Milestone: Final UI/UX Shape & Design Consolidation

Following successful cloud deployment and mobile access setup:
1. **Real-Device Ergonomics Review**:
   - Test UI Archetype A (*Linear Precision Dark Workbench*), Archetype B (*Warm Editorial Linen*), and Archetype C (*Journey Canvas / Kanban Flow*) directly on laptop screens and mobile touchscreens via the deployed PWA.
2. **Consolidation & Refinement**:
   - Merge the selected layout elements into the master production command center (`src/components/CommandCenterApp.tsx` and workspace views).
   - Perfect mobile interactions (swipe gestures, bottom drawers, touch targets $\ge 44\text{px}$).
   - Polish typography, palette tokens, micro-animations, and printable protocols.
   - Decommission the floating `PrototypeSwitcher` and archive temporary prototype files.

