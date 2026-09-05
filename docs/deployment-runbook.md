# 🚀 Deployment Runbook — Warsaw ➔ Valencia Relocation Hub

Step-by-step checklist to deploy the **Valencia MoveOS Relocation Command Center** to **Turso (LibSQL)** and **Vercel** with PIN authentication and mobile PWA access.

---

## 🎯 Architecture Overview

- **Database**: [Turso (LibSQL)](https://turso.tech) *(Free Tier)* — Cloud SQLite with sub-millisecond edge latency and instant synchronization across devices.
- **Hosting**: [Vercel](https://vercel.com) *(Free Hobby Tier)* — Next.js 15 App Router & Server Actions hosting with auto-deploy from GitHub.
- **Security**: 90-day signed HTTP-only cookie session (`vlc_partner_session`) via Web Crypto HMAC-SHA256.
- **Mobile**: Standalone PWA (`manifest.json` + Apple web app meta tags) with "Add to Home Screen".
- **Live Feeds**: Dual-auth RFC 5545 dynamic Webcal calendar subscription via `?token=`.

---

## 📋 Pre-Deployment Checklist

- [ ] GitHub repository is up to date: `https://github.com/WPatryk/vlcHousing`
- [ ] Turso account created at [turso.tech](https://turso.tech)
- [ ] Vercel account connected to GitHub at [vercel.com](https://vercel.com)

---

## 🛠️ Step 1: Initialize Turso Cloud Database

Upload your existing local SQLite database file (`data/properties.db`) directly to Turso:

```bash
# 1. Install Turso CLI (if not installed)
# Windows (PowerShell):
irm https://get.tur.so/install.ps1 | iex
# macOS / Linux:
# curl -sSfL https://get.tur.so/install.sh | bash

# 2. Authenticate CLI with your browser
turso auth login

# 3. Create cloud database initialized with your local data
turso db create vlc-housing-db --from-file data/properties.db

# 4. Copy the database connection URL (libsql://...)
turso db show --url vlc-housing-db

# 5. Generate a long-lived authentication token
turso db tokens create vlc-housing-db
```

---

## 🌐 Step 2: Deploy to Vercel

1. Navigate to [vercel.com/new](https://vercel.com/new).
2. Select and import your GitHub repository: **`WPatryk/vlcHousing`**.
3. Under **Environment Variables**, configure the 6 required keys:

| Environment Variable | Value / Description | Example |
| :--- | :--- | :--- |
| `TURSO_DATABASE_URL` | Output from `turso db show --url vlc-housing-db` | `libsql://vlc-housing-db-xxx.turso.io` |
| `TURSO_AUTH_TOKEN` | Output from `turso db tokens create vlc-housing-db` | `eyJhbGciOi...` |
| `APP_PIN_PATRYK` | Patryk's 4-digit security PIN | `0070` |
| `APP_PIN_MARLENA` | Marlena's 4-digit security PIN | `5678` |
| `SESSION_SECRET` | 32-byte hex secret (`openssl rand -hex 32` or 64 random chars) | `4a8f9c2d1e...` |
| `CALENDAR_TOKEN` | Secret UUID for external Webcal feed (`openssl rand -hex 16`) | `9d7e3a1f8b...` |

4. Click **Deploy**. Vercel will build and assign a production URL (e.g. `https://vlc-housing.vercel.app`).

---

## 📱 Step 3: Mobile PWA Setup (Patryk & Marlena)

### iPhone (iOS Safari)
1. Open your deployed URL (`https://<your-project>.vercel.app`) in Safari.
2. Select your partner profile (`Patryk` or `Marlena`) and enter your 4-digit PIN.
3. Tap the **Share** button (box with arrow pointing up) at the bottom.
4. Scroll down and tap **"Add to Home Screen"**.
5. Tap **Add** in top right. The app will appear on your home screen with the custom sunburst compass icon and run standalone (no browser bars).

### Android (Chrome)
1. Open your deployed URL in Chrome.
2. Select your profile and enter your PIN.
3. Tap the **three dots menu (⋮)** in the top right corner.
4. Tap **"Install app"** or **"Add to Home screen"**.

---

## 📅 Step 4: Subscribe to Live Calendar Feed

Subscribe once to receive live milestones, viewing appointments, and T-30 countdown reminders directly in your native calendar app with alarms.

### iOS Calendar Setup (iPhone / Mac):
1. Go to iPhone **Settings** ➔ **Calendar** ➔ **Calendar Accounts** ➔ **Add Account** ➔ **Other** ➔ **Add Subscribed Calendar**.
2. Paste your personalized Webcal URL:

```text
webcal://<your-vercel-domain>/api/export/calendar?partner=Both&token=<YOUR_CALENDAR_TOKEN>
```

> **Tip**: Replace `partner=Both` with `partner=Patryk` or `partner=Marlena` to filter calendar events specifically for your tasks.

3. Tap **Next**, leave auto-refresh set to *Every Hour* or *Every 15 min*, and tap **Save**.

### Google Calendar Setup:
1. Open Google Calendar on desktop ➔ next to **Other calendars**, click **+** ➔ **From URL**.
2. Paste the `https://` version of the feed:
   `https://<your-vercel-domain>/api/export/calendar?partner=Both&token=<YOUR_CALENDAR_TOKEN>`
3. Click **Add calendar**.

---

## 🔄 Updating Data & Automated Daily Backups

- Any property, viewing note, expense, cargo box, or milestone created by either Patryk or Marlena immediately writes to the Turso cloud database and syncs instantly across all devices.
- **Automated GitHub Actions Backup Cron**: `.github/workflows/backup-cron.yml` runs daily at 03:00 UTC (and on manual trigger `workflow_dispatch`), generating timestamped JSON snapshots of all 9 core tables with 30-day artifact retention.
- Instant manual snapshot download is available via `/api/export/backup?token=<CALENDAR_TOKEN>` or the System Diagnostics modal in the app.

---

## 🛡️ Disaster Recovery & Restore Runbook

In the event of accidental data corruption, database loss, or provider outage, follow this procedure to restore from a backup snapshot.

### Step 1: Obtain Latest Validated Backup Snapshot

1. Navigate to **GitHub Actions** in `WPatryk/vlcHousing` ➔ **Scheduled Database Backup & Disaster Recovery**.
2. Select the most recent successful run and download the `valencia-db-backup-<timestamp>` zip artifact.
3. Extract the `valencia-db-backup-<timestamp>.json` file.

### Step 2: Validate Snapshot Integrity

Verify that the snapshot is non-corrupt and contains all 9 core tables using the built-in validator:

```bash
# Run test suite to verify validator readiness
pnpm test src/lib/diagnostics/backup_scheduler.test.ts
```

### Step 3: Restore to Turso Cloud (Option A)

If restoring to a new or existing Turso cloud database:

```bash
# 1. Create a fresh database if previous was destroyed
turso db create vlc-housing-db-restored

# 2. Run schema initialization
pnpm db:push

# 3. Import data tables from snapshot via seed script or Turso CLI
# Set environment variable pointing to restored DB URL and token
export TURSO_DATABASE_URL="libsql://vlc-housing-db-restored-xxx.turso.io"
export TURSO_AUTH_TOKEN="<new-turso-token>"

# 4. Verify deployment health endpoint
curl -s https://<your-vercel-domain>/api/diagnostics/health
```

### Step 4: Emergency Local SQLite Offline Fallback (Option B)

If internet or Turso cloud is unreachable during the Pyrenees transit:

```bash
# 1. Place database file locally
cp data/properties.db data/properties.db.bak

# 2. Seed database locally
pnpm db:seed

# 3. Start local server with zero cloud dependencies
pnpm dev
# App will run in local SQLite fallback mode on http://localhost:3000
```

