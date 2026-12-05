# 🚀 Deployment Runbook — La Casita

Step-by-step checklist to deploy **La Casita** to **Turso (LibSQL)** and **Vercel** with PIN authentication and mobile PWA access.

---

## 🎯 Architecture Overview

- **Database**: [Turso (LibSQL)](https://turso.tech) *(Free Tier)* — Cloud SQLite with sub-millisecond edge latency and instant synchronization across devices.
- **Hosting**: [Vercel](https://vercel.com) *(Free Hobby Tier)* — Next.js 15 App Router & Server Actions hosting with auto-deploy from GitHub.
- **Security**: 90-day signed HTTP-only cookie session (`vlc_partner_session`) via Web Crypto HMAC-SHA256.
- **Mobile**: Standalone PWA (`manifest.json` + Apple web app meta tags) with "Add to Home Screen".
- **Live Feeds**: Dual-auth RFC 5545 dynamic Webcal calendar subscription via `?token=`.

---

## Self-hosted fonts (#41.6c, 2026-10-25)

The app bundles Schibsted Grotesk (400–700), Young Serif (400) and JetBrains Mono (400–700) through `next/font/local` (Casita step 3). The WOFF2 files and their SIL Open Font Licences live in `src/app/fonts/`. All three are complete files, so Polish letters print; JetBrains Mono (printouts only) is one complete file per weight (400, 500, 600, 700) since Casita step 11 and is not preloaded. Font builds do not require access to Google Fonts. Keep the three existing CSS variables when updating fonts. Source URLs and the blocked-host build proof are in [#41.6c evidence](../.scratch/roadmap-trip-planner/evidence/41-6c/real-run.md).

For isolated parallel checks, `E2E_PORT` selects the browser and test-server port (default 3000). #41.6c uses 3003.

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
3. Under **Environment Variables**, configure the 6 required keys (and the optional `GEMINI_API_KEY`, see [Receipt scanning: Gemini key](#-receipt-scanning-gemini-key)):

| Environment Variable | Value / Description | Example |
| :--- | :--- | :--- |
| `TURSO_DATABASE_URL` | Output from `turso db show --url vlc-housing-db` | `libsql://vlc-housing-db-xxx.turso.io` |
| `TURSO_AUTH_TOKEN` | Output from `turso db tokens create vlc-housing-db` | `eyJhbGciOi...` |
| `APP_PIN_PATRYK` | Patryk's 4-digit security PIN | `0070` |
| `APP_PIN_MARLENA` | Marlena's 4-digit security PIN | `7496` |
| `SESSION_SECRET` | 32-byte hex secret (`openssl rand -hex 32` or 64 random chars) | `4a8f9c2d1e...` |
| `CALENDAR_TOKEN` | Secret UUID for external Webcal feed (`openssl rand -hex 16`) | `9d7e3a1f8b...` |
| `GEMINI_API_KEY` | Optional. Google AI Studio key for "Zeskanuj paragon"; without it the button is hidden | `AIza...` |

4. Click **Deploy**. Vercel will build and assign a production URL (`https://vlc-housing.vercel.app`). The main address is `https://la-casita.vercel.app`, added by hand: see [Address la-casita.vercel.app](#-address-la-casitavercelapp).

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

Subscribe once per phone. The feed is one calendar called **La Casita** (a subscription made before the rename may still show **Casita**) for the whole household (since step 9):

- Every entry starts with who it is for: `[Patryk]`, `[Marlena]` or `[Razem]` (`[Both]` in the English feed, `lang=en`, which the subscribe window in Ustawienia adds when the app is in English).
- **Bills:** all-day on each due date, name only (no amount), alarm at 09:00 the day before.
- **Dated to-dos** (not done): all-day, alarm at 09:00 that day.
- **Events:** with a start time they last 1 hour (Madrid time) and alarm 1 hour, 1 day or 7 days before, as chosen; all-day events alarm at 09:00 that day ("1 hour"), the day before ("1 day") or 7 days before ("7 days").
- **Planned ideas:** `[Razem]`, like an event with the "1 day" reminder.
- **Papers** (open rows): an appointment at its time (or all-day) and a deadline all-day, each with two alarms, 7 days and 1 day before (09:00 when all-day).
- **Pets:** open dated pet steps all-day with alarms at 09:00 7 days and 1 day before; the cat flight day all-day, `[Razem]`, alarm at 09:00 the day before.
- Covers one month back to 13 months ahead.
- An old link with `partner=` still works; the filter is ignored.

### iOS Calendar Setup (iPhone / Mac):
1. Go to iPhone **Settings** ➔ **Calendar** ➔ **Calendar Accounts** ➔ **Add Account** ➔ **Other** ➔ **Add Subscribed Calendar**.
2. Copy the link from Ustawienia › calendar export (it already carries the `CALENDAR_TOKEN`), or build it by hand:

```text
webcal://<your-vercel-domain>/api/export/calendar?token=<YOUR_CALENDAR_TOKEN>
```

3. Tap **Next**, leave auto-refresh set to *Every Hour* or *Every 15 min*, and tap **Save**.

### Google Calendar Setup:
1. Open Google Calendar on desktop ➔ next to **Other calendars**, click **+** ➔ **From URL**.
2. Paste the `https://` version of the feed:
   `https://<your-vercel-domain>/api/export/calendar?token=<YOUR_CALENDAR_TOKEN>`
3. Click **Add calendar**.

Vercel previews sit behind the Vercel login, so Google cannot subscribe to a preview feed; test the feed on production.

### Google Calendar reminders

Google ignores the alarms inside a subscribed feed: every La Casita event uses the calendar's own default reminders (checked 2026-11-25, when the "1 day before" alarm never arrived). Each partner sets them once on calendar.google.com ➔ **Settings** ➔ the **La Casita** calendar (a subscription made before the rename may still show **Casita**) ➔ **Event notifications** and **All-day event notifications** (for example 1 day before; Patryk did on 2026-11-25). If La Casita events do not show on a phone, turn the calendar on in the Google Calendar app ➔ **Settings** ➔ **La Casita** ➔ **Sync**.

---

## 🧾 Receipt scanning: Gemini key

"Zeskanuj paragon" in Dodaj wydatek sends the shrunk receipt photo to Google's Gemini (`gemini-3.8-flash`).
The button shows only where `GEMINI_API_KEY` is set.
Use a paid project: on the paid tier Google does not use prompts and answers to improve its products ([terms](https://aistudio.google.com/docs/terms)).

Patryk, once (done 2026-12-05 for the project "La Casita"):

1. [aistudio.google.com](https://aistudio.google.com) ➔ **Projects**: import or choose the project. The **Billing Tier** column must show a paid tier, not **Free** ([billing](https://aistudio.google.com/docs/billing)).
2. **Billing** ➔ **Set up prepay** for that project.
3. **Spend** ➔ **Set spend cap**: a small monthly cap, about $5.
4. **API Keys** ➔ **Create API key** in that project ([API key](https://aistudio.google.com/docs/api-key)).
5. Vercel ➔ project **vlc-housing** ➔ **Settings** ➔ **Environment Variables**: add `GEMINI_API_KEY` for **Production** and **Preview**, then redeploy.

Check: the Dodaj wydatek sheet on the preview shows "Zeskanuj paragon".
Agents check only that the variable exists (its name in Vercel); they never read or print the key.
Tests never call Google: the e2e server points `GEMINI_API_BASE_URL` at a fake server (`e2e/fake_gemini.ts`) with a dummy key.

---

## 🏠 Address la-casita.vercel.app

The main address is `https://la-casita.vercel.app`.
The old address `https://vlc-housing.vercel.app` keeps working, with no redirect.
Both open the same app and the same data.

### Add the address (Patryk, once, after the merge)

1. Open vercel.com ➔ project **vlc-housing** ➔ **Settings** ➔ **Domains**.
2. Click **Add Domain** and type `la-casita.vercel.app`.
3. If Vercel says the name is taken, use `la-casita-vlc.vercel.app` instead (and read it for `la-casita` below).
4. Connect it to **Production**. Do not choose a redirect.
5. Leave `vlc-housing.vercel.app` as it is. Do not add a redirect to it.
6. Open both addresses. Both must show the sign-in screen, and after signing in, the same data.

The subscribe window builds its links from the address the page was opened on, so the fallback name works without a code change.
`https://la-casita.vercel.app` in `CalendarSubscriptionModal.tsx` and `calendar_feed.ts` is only a default for server rendering; change it there if the fallback name is used.

### Switch each phone (optional, whenever convenient)

The old address, the old home-screen icon and the old calendar subscription keep working until you do this.

1. Open `https://la-casita.vercel.app` in Safari (iPhone) or Chrome (Android).
2. Sign in again with your PIN. Sign-in is kept per address, so the new one asks once.
3. Add it to the home screen (Step 3 above), then delete the old icon.
4. In the new app open **Ustawienia** ➔ calendar subscribe window and subscribe again (Step 4 above). The links now carry the new address.
5. Set the new calendar's default reminders in Google ([Google Calendar reminders](#google-calendar-reminders)).
6. Once the new calendar shows entries, remove the old one in Google Calendar ➔ **Settings** ➔ old calendar ➔ **Unsubscribe**. With both on, every entry shows twice.

---

## 🔄 Updating Data & Automated Daily Backups

- Any expense, to-do, event or bill created by either Patryk or Marlena immediately writes to the Turso cloud database and syncs instantly across all devices.
- **Daily backup job.** `.github/workflows/backup-cron.yml` runs every day at 03:00 UTC (and on a manual run from the Actions tab). `src/db/backup.ts` connects to Turso with the read-only repo secrets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, copies every table in the database (from its own table list, so new tables are included) and saves one JSON file as a GitHub artifact kept 90 days. The file holds `schema`, the database's own `CREATE TABLE` and `CREATE INDEX` statements, so a restore rebuilds the exact tables production has; its rows keep the database's own column names and values (`created_at`, `0`/`1`). Since step 4 the manual download is made by the same code (`readFullSnapshot()`), so it has the same shape and can be restored the same way. The log shows only table names, row counts and, on failure, a short error code.
- The run turns red when a secret is missing, Turso cannot be reached, the database has no tables, the backup holds 0 rows, a table's copied rows differ from its `COUNT(*)`, a table holds binary or infinite values that JSON cannot store, the run takes longer than 10 minutes, or there is no file to upload. GitHub emails a red scheduled run to the person who last changed the schedule in the workflow file, if that person has **Actions** notifications turned on (GitHub → Settings → Notifications → Actions: *Only notify for failed workflows*).
- Instant manual snapshot download: the **Backup copy** card in Settings (`/api/export/backup`, signed-in partners only; the calendar key no longer opens it since step 4). It reads the database the app is connected to and can be restored with `src/db/restore.ts` like the daily file.

---

## 🛡️ Disaster Recovery & Restore Runbook

In the event of accidental data corruption, database loss, or provider outage, follow this procedure to restore from a backup snapshot.

### Step 1: Obtain Latest Validated Backup Snapshot

1. Navigate to **GitHub Actions** in `WPatryk/vlcHousing` ➔ **Scheduled Database Backup & Disaster Recovery**.
2. Select the most recent successful (green) run and download the `valencia-db-backup-<timestamp>` zip artifact (kept 90 days).
3. Extract the `valencia-db-backup-<timestamp>.json` file.

### Step 2: Check the Snapshot

The file holds `version`, `exportedAt`, `engine`, `tables` (every table, as rows), `recordCounts` and `schema` (the table definitions). The daily job's file (`valencia-db-backup-<timestamp>.json`) and a Settings download made since step 4 (`la-casita-backup-<date>.json`, named `valencia-db-backup-<date>.json` before the La Casita rename) both have `schema`; the restore refuses an older Settings download without it. Check that `exportedAt` is the date you expect and that `recordCounts` look right (for example the number of expenses). The job already checked each table's rows against its `COUNT(*)` before saving the file.

### Step 3: Restore to Turso Cloud (Option A)

`src/db/restore.ts` loads the backup file into a database with **no tables at all** and builds the tables from the file's `schema`, so they match production exactly (do not run `pnpm db:push` first: its tables differ slightly from production's, and the restore refuses a database that has any table). It refuses a file without `schema`, without tables or with 0 rows, and a file whose rows do not match `recordCounts`. In one transaction it creates the tables and indexes, checks that every row has exactly the table's columns, inserts all rows and checks each table's `COUNT(*)` against `recordCounts`; if anything fails, nothing is saved. The log shows only table names, row counts and, on failure, a short error code. Agents never run it against the production database; a person runs it, against a new database.

```bash
# 1. Create a new database and a token that can write to it
turso db create vlc-housing-db-restored
turso db show vlc-housing-db-restored --url
turso db tokens create vlc-housing-db-restored

# 2. Point this terminal at the new database (do this before any pnpm command)
export TURSO_DATABASE_URL="libsql://vlc-housing-db-restored-xxx.turso.io"
export TURSO_AUTH_TOKEN="paste-the-new-token-here"
BACKUP_FILE="valencia-db-backup-YYYY-MM-DD_HHMMSS.json"

# 3. Build the tables and load the backup (no pnpm db:push)
pnpm tsx src/db/restore.ts "$BACKUP_FILE"

# 4. Go on only if it printed the counts and no "Restore failed". Compare the counts with
#    recordCounts in the file, then point Vercel's TURSO_DATABASE_URL and TURSO_AUTH_TOKEN
#    at the new database, redeploy and check health
curl -s https://your-vercel-domain/api/diagnostics/health
```

Run the restore before the app first starts against the new database: on start the app creates its tables and starting rows, and the restore then refuses the database.

### Step 4: Emergency Local SQLite Offline Fallback (Option B)

If Turso cloud is unreachable:

```bash
# 1. Move any old local database and its -wal / -shm files out of the way (the restore needs an empty one)
mkdir -p data
for f in data/properties.db data/properties.db-wal data/properties.db-shm; do
  if [ -e "$f" ]; then mv "$f" "$f.bak"; fi
done

# 2. Point this terminal at the local file (the token is required but not checked for files)
export TURSO_DATABASE_URL="file:data/properties.db"
export TURSO_AUTH_TOKEN="local"
BACKUP_FILE="valencia-db-backup-YYYY-MM-DD_HHMMSS.json"

# 3. Build the tables and load the backup (no pnpm db:push)
pnpm tsx src/db/restore.ts "$BACKUP_FILE"

# 4. Go on only if it printed the counts and no "Restore failed". Start the app on the
#    local file: keep TURSO_DATABASE_URL exported, because .env.local may hold the cloud
#    URL and a variable set in the terminal wins over .env.local
pnpm dev
# App runs on the local file at http://localhost:3000
```


---

## 🧪 Preview Database

Since 2026-11-23 Vercel **Preview** deployments (pull requests and branches) use their own Turso database `vlc-housing-preview`, a copy of `vlc-housing-db` made that day (table counts checked equal). In Vercel → Settings → Environment Variables, `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` have one value for **Production** (`vlc-housing-db`) and another for **Preview** (`vlc-housing-preview`). Anything typed on a preview never reaches the live database, so nothing needs cleaning up before Money goes live.

The copy was made with the Turso Platform API (`POST /v1/organizations/wpatryk/databases` with `"seed": {"type": "database", "name": "vlc-housing-db"}`), which is what `--from-db` does below. Refresh the copy with today's live data (this deletes everything typed on previews):

```bash
turso db destroy vlc-housing-preview
turso db create vlc-housing-preview --from-db vlc-housing-db
turso db tokens create vlc-housing-preview
# Put the new token in Vercel as the Preview value of TURSO_AUTH_TOKEN
# (check that the Preview TURSO_DATABASE_URL still matches `turso db show vlc-housing-preview --url`), then redeploy the preview.
```

Undo the split: in Vercel set the Preview values of `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` back to the production ones, redeploy the preview, then delete the copy with `turso db destroy vlc-housing-preview`.

### Starting rows check (Casita step 11)

Startup seeds Papers and pet steps only into empty tables. Before merging step 11, or any later change to those seeds, open the preview signed in and check:

1. Dokumenty shows 8 rows when `papers` was empty before the deploy (Patryk: NIE Verde and bank under "Załatwione", padrón on 27.11 12:30, SIP; Marlena: NIE Verde, bank, padrón, SIP).
2. A reload, and a second deploy, add no rows.
3. Zwierzęta shows the 6 seeded steps only if `pet_transit_steps` was empty; a table that already had rows gets none. Check the count first with `turso db shell vlc-housing-preview "SELECT COUNT(*) FROM pet_transit_steps"`.

Deleting every Papers row makes the next server start seed the 8 rows again.

---

## 📒 Excel History Import (Casita step 7)

`src/db/history_import.ts` reads the joint budget files `D:\OneDrive\Finanse i praca\budżet domowy\Budżet domowy {2024,2025,2026} - PLN - wspólny.xlsx` (sheet `CAŁY ROK` for the amounts, each month sheet's expense `SUMA:` row for the check) and saves monthly PLN totals per subcategory in `money_history`. It runs only on Patryk's PC (`read-excel-file` is a dev dependency). It connects like the app: `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` from the terminal (`.env.local` is not read), or `data/properties.db` when they are not set. The app must have started once on that database after the deploy, so `money_history` exists.

- The argument is the last month to import: the month before Money goes live (`2026-11` for a 1 December start).
- **Dry run (default):** prints every month's Casita total, Excel SUMA and difference, the totals per year, old rows with no new subcategory and every category change. It runs everything in one transaction and rolls it back, so it needs the same write token but saves nothing.
- `--write` does the same and saves only when every month's difference is 0,00 zł and nothing is listed under "Problems": it applies the category changes (renames, hides and adds; ones already done or renamed by hand are skipped) and replaces the whole `money_history` table. Running it again gives the same rows.
- `--remove` empties only `money_history`. Expenses, plans, income and settle-up are never touched.

```bash
# Preview first (agents only run it here, with a one-day write token for vlc-housing-preview)
export TURSO_DATABASE_URL="$(turso db show vlc-housing-preview --url)"
export TURSO_AUTH_TOKEN="$(turso db tokens create vlc-housing-preview --expiration 1d)"
pnpm tsx src/db/history_import.ts 2026-11            # dry run: every difference must be 0,00 zł
pnpm tsx src/db/history_import.ts 2026-11 --write    # ends with "Written N history rows."
pnpm tsx src/db/history_import.ts --remove           # only if the preview check shows it is wrong

# Production (Patryk only, after the preview check passed)
# 1. Ustawienia › Backup copy: download the file, then prove it restores into a database with no tables
turso db create vlc-housing-restore-check
export TURSO_DATABASE_URL="$(turso db show vlc-housing-restore-check --url)"
export TURSO_AUTH_TOKEN="$(turso db tokens create vlc-housing-restore-check --expiration 1d)"
pnpm tsx src/db/restore.ts "la-casita-backup-YYYY-MM-DD.json"   # must print the counts and no "Restore failed"
turso db destroy vlc-housing-restore-check
# 2. Dry run, then write, on production
export TURSO_DATABASE_URL="$(turso db show vlc-housing-db --url)"
export TURSO_AUTH_TOKEN="$(turso db tokens create vlc-housing-db --expiration 1d)"
pnpm tsx src/db/history_import.ts 2026-11
pnpm tsx src/db/history_import.ts 2026-11 --write
```

---

## 🧹 Retire Old Tables (Casita step 12)

`src/db/retire_old_tables.ts` drops the 14 old move tables (`OLD_TABLES`: `properties`, `viewings`, `neighborhoods`, `cargo_boxes`, `cargo_items`, `warsaw_apartment_items`, `transit_logs`, `transit_receipts`, `trip_plan`, `trip_overnight_stays`, `trip_checkins`, `milestones`, `relocation_expenses`, `relocation_profile`). The app stopped creating and reading them in step 12; startup never drops anything, so this one-off script is the only way they go. Money, Papers, Pets and every other current table are never touched.

- **Dry run (default):** prints each old table that still exists with its row count, and the ones already gone. Changes nothing.
- `--write --backup <file>`: refuses without `--backup`. The file must restore in full with `restore.ts` into a throwaway in-memory database and hold every old table that still exists with exactly its live row count. Then every old table is dropped in one transaction; if anything fails, nothing is dropped. A second run prints "Nothing to drop".
- **Undo:** restore the backup file into a new database (*Disaster Recovery* above). The code is in git (tag `relocation-final` for the old screens).

Run it only after the step 12 code is deployed to that environment; older code would create the empty tables again on its next start.

```bash
# 1. Preview first (agents only run it here, with a one-day write token for vlc-housing-preview)
export TURSO_DATABASE_URL="$(turso db show vlc-housing-preview --url)"
export TURSO_AUTH_TOKEN="$(turso db tokens create vlc-housing-preview --expiration 1d)"
pnpm tsx src/db/retire_old_tables.ts                                   # dry run: lists the 14 tables and counts
pnpm tsx src/db/backup.ts "backups/preview-backup.json"               # same file as the daily job
pnpm tsx src/db/retire_old_tables.ts --write --backup "backups/preview-backup.json"   # ends with "Dropped 14 tables."
# open the preview app: every section loads; Ustawienia › Backup copy still downloads

# 2. Production (Patryk only, after the preview passed)
#    a. Ustawienia › Backup copy: download the file right before the drop
#    b. Prove it restores into a database with no tables, and compare recordCounts with the app
turso db create vlc-housing-restore-check
export TURSO_DATABASE_URL="$(turso db show vlc-housing-restore-check --url)"
export TURSO_AUTH_TOKEN="$(turso db tokens create vlc-housing-restore-check --expiration 1d)"
pnpm tsx src/db/restore.ts "la-casita-backup-YYYY-MM-DD.json"        # must print the counts and no "Restore failed"
turso db destroy vlc-housing-restore-check
#    c. Restore the same file into a local file database too (Option B above, data/properties.db)
#    d. Dry run, then drop, on production
export TURSO_DATABASE_URL="$(turso db show vlc-housing-db --url)"
export TURSO_AUTH_TOKEN="$(turso db tokens create vlc-housing-db --expiration 1d)"
pnpm tsx src/db/retire_old_tables.ts
pnpm tsx src/db/retire_old_tables.ts --write --backup "la-casita-backup-YYYY-MM-DD.json"
# open the live app: every section loads
```
