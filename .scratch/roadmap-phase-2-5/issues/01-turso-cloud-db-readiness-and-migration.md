# 01: Turso Cloud DB Readiness & Migration Tooling

**What to build:**
Enable seamless switching between local SQLite development and the Turso cloud LibSQL database. Ensure all Next.js Server Actions, Drizzle ORM queries, and Edge API routes execute reliably without file locks or runtime exceptions in both local and cloud-hosted environments, with automated CLI scripts to push schema updates and seed remote instances.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Support `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` environment variables with automatic fallback to local SQLite when unset
- [ ] Safe database initialization guards that prevent accidental DDL migrations or drops against production and cloud databases
- [ ] Automated verification test suite validating dual-mode client connectivity and remote query execution
- [ ] Database push and seed scripts (`pnpm db:push`, `pnpm db:seed`) compatible with Turso cloud endpoints
- [ ] Zero build or typecheck regressions across Next.js App Router and Edge Middleware
