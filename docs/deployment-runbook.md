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
| `APP_PIN_PATRYK` | Patryk's 4-digit security PIN | `1234` |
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

## 🔄 Updating Data or Adding Listings on the Go

- Any property, viewing note, expense, cargo box, or milestone created by either Patryk or Marlena immediately writes to the Turso cloud database and syncs instantly across all devices.
- Backups can be downloaded anytime by running:
  ```bash
  turso db dump vlc-housing-db > backup.sql
  ```
