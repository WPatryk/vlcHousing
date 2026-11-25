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
3. Under **Environment Variables**, configure the 6 required keys:

| Environment Variable | Value / Description | Example |
| :--- | :--- | :--- |
| `TURSO_DATABASE_URL` | Output from `turso db show --url vlc-housing-db` | `libsql://vlc-housing-db-xxx.turso.io` |
| `TURSO_AUTH_TOKEN` | Output from `turso db tokens create vlc-housing-db` | `eyJhbGciOi...` |
| `APP_PIN_PATRYK` | Patryk's 4-digit security PIN | `0070` |
| `APP_PIN_MARLENA` | Marlena's 4-digit security PIN | `7496` |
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

Subscribe once per phone. The feed is one calendar called **Casita** for the whole household (since step 9):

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

### If Google Calendar shows no reminders

Google may ignore the alarms inside a subscribed feed (to be confirmed by Patryk's test after the step 9 merge). Then set them once per phone: Google Calendar ➔ **Settings** ➔ the **Casita** calendar ➔ **Default notifications** (for example 1 day before at 09:00 for all-day entries).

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

The file holds `version`, `exportedAt`, `engine`, `tables` (every table, as rows), `recordCounts` and `schema` (the table definitions). The daily job's file and a Settings download made since step 4 both have `schema`; the restore refuses an older Settings download without it. Check that `exportedAt` is the date you expect and that `recordCounts` look right (for example the number of expenses). The job already checked each table's rows against its `COUNT(*)` before saving the file.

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

Run the restore before the app first starts against the new database: on start the app creates its tables and a default `trip_plan` row, and the restore then refuses the database.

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
pnpm tsx src/db/restore.ts "valencia-db-backup-YYYY-MM-DD.json"   # must print the counts and no "Restore failed"
turso db destroy vlc-housing-restore-check
# 2. Dry run, then write, on production
export TURSO_DATABASE_URL="$(turso db show vlc-housing-db --url)"
export TURSO_AUTH_TOKEN="$(turso db tokens create vlc-housing-db --expiration 1d)"
pnpm tsx src/db/history_import.ts 2026-11
pnpm tsx src/db/history_import.ts 2026-11 --write
```

---

## 🧭 Trip Plan Persistence Migration (#41.3) — additive part automatic, destructive part manual

### #41.5 check-in delivery (2026-10-25)

This ticket adds pure position helpers and a client check-in outbox; it changes no database schema, startup migration or server action. `WhereAreWeCard` has been mounted in the Road Trip workspace since #41.6b, so check-in controls are live. There is no production data step for #41.5.

Pending writes live under `vlc-checkins-v1` in the originating browser's localStorage. Reconnect, remount or manual sync replays them while the card is open. Clearing site storage removes pending writes. Server rejections stay visible for explicit discard; transport failures stay queued. A write with a lost response is reconciled against saved payloads before retrying. Web Locks serialize local tabs where supported; this is not database-enforced exactly-once delivery. See the [real-run evidence and limitations](../.scratch/roadmap-trip-planner/evidence/41-5/real-run.md).

> **Status (2026-10-26): the additive part is live on production; the destructive part is not needed.** Master auto-deploys to Vercel Production, so every additive step below except #41.11 (merged in PR #56 on 2026-10-26, but its deployment and column are not independently verified, so it is not part of this claim) has run on Turso. A production snapshot taken by the app's backup export on 2026-10-26 (v2.5.0, engine `turso`) showed: all 15 tables present with every schema column; one seeded `trip_plan` row; `trip_overnight_stays` 0 rows and `trip_checkins` 0 rows; `transit_receipts` 0 and `transit_logs` 0 (so there is nothing to purge); 5 milestones, none of the sample "Route A Leg" ones (so nothing to replace). Steps 1–3 below therefore stay unexecuted and agents never run them. Only `relocation_profile.move_date` is stale; no screen reads it any more. The destructive steps and rollback below are kept only as history and as a restore procedure.
>
> **Deploy behaviour.** On every start (`initializeDatabase()`, all environments including Turso) the app runs only idempotent, **additive** steps: `CREATE TABLE IF NOT EXISTS` for the three trip tables, `ALTER TABLE … ADD COLUMN` for missing columns, and `INSERT … ON CONFLICT DO NOTHING` of the default `trip_plan` row (only if none exists). Existing rows are never updated. When `TURSO_DATABASE_URL` is set (`isRemoteDatabase()` in `src/db/index.ts`) the **destructive / data-rewriting** step is skipped (`shouldRunDestructiveMigrations()` is false): the fake-fixture purge. Local SQLite runs it. Casita step 1 deleted the sample-milestone replacement and the `move_date` mirror rewrite. Merging therefore does **not** 500 production. Take the backup (step 1) **before the first deploy** anyway, because the deploy itself adds tables, columns and one row.

### What changes
- Automatic on deploy (additive): tables `trip_plan` (single row, `id = 1`), `trip_overnight_stays`, `trip_checkins`; `relocation_profile` columns `roof_box_fitted` (default 1), `vehicle_height_with_box_m`, `roof_load_limit_kg` (75), `roof_box_speed_cap_kmh` (130), `loaded_consumption_l_per_100_km` (8.5); the default plan row arrival `2026-11-06T15:00:00+01:00`, 4 days, pinned `arrival,days` (derived departure `2026-11-03T07:00:00+01:00`, scheduled arrival `2026-11-06T14:22:00+01:00`, slack 38 min).
- #41.4 automatic additive extension: `trip_plan.hotel_night_rate_eur REAL NOT NULL DEFAULT 100` is created in the base DDL and added to existing tables when missing. Existing trips receive the safe €100 default; later startups preserve saved rates. No data-rewriting step is added. Tyres/socks remain in the existing trip settings fields; consumption and measured roof-box height remain in the profile. The settings panel and comparison cards are mounted in the Road Trip workspace by #41.6b.
- #41.11 (merged in PR #56 at `5829012`; pending production verification: deployment of the column is not independently verified, and it is excluded from the 2026-10-26 production status above, whose snapshot predates the column) automatic additive extension: `trip_checkins.route_id TEXT` (nullable) is created in the base DDL and added to existing tables when missing. No data step: rows saved before it keep `route_id = NULL` and count for whichever route is active, and replayed pre-deploy queue payloads are stamped with the active route at insert time. Production held 0 check-ins in the 2026-10-26 snapshot.
- #41.10 automatic additive extension: `cargo_boxes.placement TEXT NOT NULL DEFAULT 'trunk'` (existing boxes become trunk), `relocation_profile.roof_bars_kg REAL NOT NULL DEFAULT 5` and `relocation_profile.roof_box_empty_kg REAL NOT NULL DEFAULT 15` are created in the base DDL and added to existing tables when missing. No data-rewriting step is added; later startups preserve saved values. Roof-box capacity is `roof_load_limit_kg - roof_bars_kg - roof_box_empty_kg` (55 kg by default). Boxes already placed on the roof stay stored and counted if the box is later un-fitted (`roof_box_fitted = 0`); the cargo workspace then shows a warning instead of the capacity bar.
- #41.6a–#41.6d (W4) add no schema, migration or data step: the re-plan engine is pure, held stops reuse `trip_overnight_stays` rows (status `suggested`), the vault reuses the existing stay actions and the roof-box switch reuses `roof_box_fitted`. Self-hosted fonts are described in the section above.
- Manual, user-approved (destructive; not needed on production, see the status note above): removal of the exact historical sample receipts/stints (Nov 15–18 `ORL-WAW-01`, `ARAL-SCW-02`, `TOT-BES-03`, `REP-JON-04`, `AW-A2-TOLL-01`, `APRR-A36-02`, `VINCI-A9-03`, `DGT-AP7-FREE` and the two sample stints), matched on **all** columns in `src/db/trip_migration.ts`; replacement of the four sample "Route A Leg" milestones by one `Trip day N: <town>` milestone per planned day; optional `move_date` mirror re-sync. Real household rows are never matched.
- Until the manual steps run, consumers read the anchors from `trip_plan`; `relocation_profile.move_date` is a deprecated column that no screen reads.

### 1. Backup (read-only, before the first deploy of this change)
```bash
turso db shell vlc-housing-db .dump > backups/vlc-housing-pre-41-3-$(date +%F).sql
turso db create vlc-housing-db-pre-41-3 --from-db vlc-housing-db   # point-in-time copy; keep it until verification passes
curl -s -H "Cookie: vlc_partner_session=<session>" https://<your-vercel-domain>/api/export/backup -o backups/app-snapshot-pre-41-3.json
```
Record row counts of `relocation_profile`, `transit_receipts`, `transit_logs`, `milestones`, `properties` for later comparison.

### 2. Dry run (SELECT only)
Run the `SELECT` form of each purge `DELETE` from `src/db/trip_migration.ts` and confirm it matches only the sample rows (expected: 8 receipts and 2 stints at most; zero if the household already removed them).

### 3. Destructive migration (manual, only after explicit approval; the additive schema and default plan row already exist after deploy)
1. Run the purge `DELETE`s from step 2 (receipts, stints) in one `turso db shell` session.
2. Replace the four sample milestones (`track = 'road_trip'`, `status = 'pending'`, exact titles in `migrateTripMilestonesIfNeeded`) with one `Trip day N: <town>` milestone per planned day from the saved plan.
3. Optional: re-sync the mirror with `UPDATE relocation_profile SET move_date = substr((SELECT arrival_at FROM trip_plan WHERE id = 1), 1, 10)`; skipping it is safe because no screen reads it.

### 4. Verify
```sql
SELECT count(*) FROM trip_plan;                                   -- 1
SELECT pinned_anchors, arrival_at, departure_at FROM trip_plan;    -- two pins, arrival is the target
SELECT count(*) FROM trip_overnight_stays;                        -- 0 (no invented bookings)
SELECT count(*) FROM transit_receipts WHERE receipt_ref IN ('ORL-WAW-01','ARAL-SCW-02','TOT-BES-03','REP-JON-04','AW-A2-TOLL-01','APRR-A36-02','VINCI-A9-03','DGT-AP7-FREE'); -- 0 unless a real row re-used a ref
SELECT pets_count, pet_names FROM relocation_profile;             -- unchanged
```
Check `/api/diagnostics/health`, sign in as both partners, change a limit as one and confirm the other sees it.

### 5. Rollback
- Before the deploy: restore from the point-in-time copy (`vlc-housing-db-pre-41-3`) or replay the `.dump` into a fresh database and re-point `TURSO_DATABASE_URL`.
- After the deploy: redeploy the previous Vercel build **and** restore the data copy; the additive tables/columns are ignored by the old build, but old code would recreate the deleted sample receipts only if the old seed runs on an empty `transit_receipts` table — do not run `pnpm db:seed` against production.
