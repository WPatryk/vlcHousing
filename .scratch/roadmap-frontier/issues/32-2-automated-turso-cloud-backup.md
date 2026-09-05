# 32.2: Automated Turso Cloud Backup & Disaster Recovery Scheduler

**What to build:**
An automated scheduled GitHub Actions workflow (`.github/workflows/backup-cron.yml`) and CLI backup utility that pulls full JSON snapshots from the LibSQL / Turso database and stores timestamped backup artifacts to prevent data loss.

**Blocked by:**
Ticket #29.1

**Status:**
ready-for-agent

- [ ] Scheduled daily/weekly database snapshot generator via GitHub Actions cron.
- [ ] Direct verification against `/api/export/backup` endpoint with schema validation.
- [ ] Disaster recovery restore runbook documentation in `docs/deployment-runbook.md`.
- [ ] 100% unit test coverage for backup export serialization and restore validation.
