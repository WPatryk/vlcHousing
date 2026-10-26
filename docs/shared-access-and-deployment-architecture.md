# 🚀 Shared Access & Deployment Architecture

Lean deployment blueprint for exposing the **Warsaw ➔ Valencia Relocation & Housing Command Center** for simultaneous, secure access by **Patryk & Marlena** across desktop and mobile devices.

---

## 1. Core Architecture

- **Database: Turso (LibSQL)** — Free tier cloud SQLite. Zero code change for query layer (`@libsql/client` is already installed). Instant synchronization between devices.
- **Hosting: Vercel** — Free Hobby tier with native Next.js 15 App Router & Server Actions support.
- **Auth: PIN Cookie** — Signed 90-day HTTP-only session cookie via standard Web Crypto HMAC (`crypto.subtle`). No external OAuth providers or complex identity brokers.
- **Mobile: Standalone PWA** — `manifest.json`, iOS web app meta tags and the existing service worker cache the shell, dossiers and tiles. #41.5 provides a localStorage check-in outbox behind the `WhereAreWeCard`, mounted in the Road Trip workspace by #41.6b. Check-ins replay through authenticated server actions on reconnect or manual sync while the card is mounted; there is no background tracking or service-worker POST caching. Pending check-ins stay on the device that recorded them until acknowledged by the server.
- **Calendar Feed: Dual-Auth Webcal** — Live dynamic `.ics` subscription authenticated via `?token=` parameter for calendar clients and session cookie for in-app downloads.

---

## 2. Environment Variables

| Variable | Description | Example |
| :--- | :--- | :--- |
| `TURSO_DATABASE_URL` | Turso remote database connection URL | `libsql://vlc-housing-db-xxx.turso.io` |
| `TURSO_AUTH_TOKEN` | Turso database authentication token | `eyJhbGciOi...` |
| `APP_PIN_PATRYK` | 4-digit access PIN for Patryk | `0070` |
| `APP_PIN_MARLENA` | 4-digit access PIN for Marlena | `7496` |
| `SESSION_SECRET` | 32-byte hex secret for HMAC cookie signing | `openssl rand -hex 32` |
| `CALENDAR_TOKEN` | Secret UUID for external Webcal feeds | `openssl rand -hex 16` |

---

## 3. Step-by-Step Deployment Runbook

### Step 1: Initialize Turso Cloud Database
```bash
# 1. Install Turso CLI & login
turso auth login

# 2. Create remote database directly from existing local SQLite file
turso db create vlc-housing-db --from-file data/properties.db

# 3. Retrieve URL and Auth Token
turso db show --url vlc-housing-db
turso db tokens create vlc-housing-db
```

### Step 2: Deploy to Vercel
1. Push branch to GitHub: `WPatryk/vlcHousing`.
2. Import project in Vercel Dashboard.
3. Configure the 6 Environment Variables listed above.
4. Deploy!

### Step 3: Mobile PWA & Calendar Setup
1. **Patryk & Marlena**: Navigate to deployed domain on Safari (iOS) / Chrome (Android).
2. Select partner profile and enter PIN.
3. Tap browser share menu ➔ **"Add to Home Screen"**.
4. **Subscribe to live calendar**: Add Subscribed Calendar in phone settings using:
   `webcal://<your-vercel-domain>/api/export/calendar?partner=Both&token=<CALENDAR_TOKEN>`
