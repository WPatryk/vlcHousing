# Docs impact — deps-audit-2026-10

| Doc | Status | Reason |
|---|---|---|
| ROADMAP.md | changed | Replaced the outdated override list and zero-vulnerabilities claim with the bounded overrides and dated zero high/critical audit result; moderate findings may remain. |
| CONTEXT.md | no change needed | Domain glossary; no dependency versions. |
| AGENTS.md | no change needed | CI line says "dependency audit" generically; `safe_action.ts` described as "Zod Server Action pipeline" — still true. Node 20/pnpm 9 unchanged. |
| README.md | changed | Pin setup to pnpm 9.15.5 and warn that pnpm 11+ ignores the package.json security overrides. |
| QUICK_START.md | changed | Replace pnpm@latest with pnpm@9.15.5 and explain the pnpm 11+ override incompatibility. |
| docs/agents/domain.md | no change needed | Not dependency related. |
| docs/agents/issue-tracker.md | no change needed | Not dependency related. |
| docs/agents/triage-labels.md | no change needed | Not dependency related. |
| docs/architecture-review-ponytail.md | no change needed | Historical review. |
| docs/codebase-analysis-ux-dx-ax.md | no change needed | Dated snapshot ("Next.js 15.1.7", 401 tests) already stale; historical. Optional refresh left to owner. |
| docs/deploy-ready-implementation-plan.md | no change needed | No affected versions. |
| docs/deployment-runbook.md | no change needed | Deploy steps unchanged. |
| docs/shared-access-and-deployment-architecture.md | no change needed | Not dependency related. |
| docs/research/*.md (3 files) | no change needed | Domain research only. |
