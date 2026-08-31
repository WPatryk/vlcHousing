# 02: Cloud Sync Health & Diagnostics HUD

**What to build:**
Provide real-time visibility into the active database engine, cloud sync status, and partner authentication session directly from the header navigation bar. Include a diagnostic modal that checks database latency, shows session expiration details, and provides a quick backup export option.

**Blocked by:** 01: Turso Cloud DB Readiness & Migration Tooling

**Status:** ready-for-agent

- [ ] Status indicator in the top header displaying whether the app is connected to Cloud (Turso) or Local (SQLite)
- [ ] Diagnostics modal showing active partner profile (Patryk / Marlena), session TTL, and database connectivity health
- [ ] Quick-access database backup trigger allowing one-click snapshot downloads
- [ ] Unit tests for health check and session status utilities
