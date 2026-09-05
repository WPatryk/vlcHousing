# 30.2: Automated Turso Cloud Backup & Disaster Recovery Scheduler

**What to build:**
An automated scheduled workflow (`.github/workflows/backup-cron.yml`) and CLI backup utility that pulls full JSON snapshots from the LibSQL / Turso database and stores timestamped backup artifacts to prevent data loss.

**Blocked by:**
Ticket 30.1: GitHub Actions CI/CD Verification Workflow

**Status:**
ready-for-agent

- [ ] Scheduled daily/weekly database snapshot generator via GitHub Actions cron.
- [ ] Verified export schema with properties, cargo, milestones, expenses, and transit logs.
- [ ] Disaster recovery restore runbook documented in `docs/deployment-runbook.md`.
