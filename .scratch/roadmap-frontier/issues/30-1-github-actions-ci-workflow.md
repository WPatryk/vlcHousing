# 30.1: GitHub Actions CI/CD Verification Workflow

**What to build:**
An automated continuous integration workflow (`.github/workflows/ci.yml`) running on pull requests and pushes to `master`, executing `pnpm lint`, `pnpm test`, and `pnpm build` across Node.js 20.x environment with store caching.

**Blocked by:**
None (can start immediately)

**Status:**
ready-for-agent

- [ ] CI pipeline triggers on all PRs and pushes to `master`.
- [ ] Fast caching of `pnpm` store and `.next/cache`.
- [ ] Zero tolerance for lint, test, or build regressions.
