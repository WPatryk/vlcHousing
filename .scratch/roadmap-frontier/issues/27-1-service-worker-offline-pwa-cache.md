# 27.1: Service Worker & Pyrenees Offline PWA Cache

**What to build:**
A production-grade Service Worker caching the application shell, fonts, offline stylesheets, and all critical printable dossiers (4-panel Transit Pocket Card, Road Emergency Dossier, EU Pet Pass, Tenant Solvency) to guarantee uninterrupted offline access during Pyrenees mountain passes and border crossing network dead zones.

**Blocked by:**
None (can start immediately)

**Status:**
ready-for-agent

- [ ] Service worker registered in `RootLayout` via `public/sw.js` without React 19 / Turbopack build errors.
- [ ] Cache-First strategy for static assets, fonts, icons, and stylesheets.
- [ ] Stale-While-Revalidate caching for all 6 statutory printable dossiers and Route A map tiles.
- [ ] Real-time offline status indicator banner (`OfflineStatusBar`) displayed when `navigator.onLine === false`.
- [ ] 100% unit test coverage for PWA cache configuration (`src/lib/pwa/service_worker_config.test.ts`).
