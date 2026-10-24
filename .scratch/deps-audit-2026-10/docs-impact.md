# Docs impact — deps-audit-2026-10

| Doc | Status | Reason |
|---|---|---|
| ROADMAP.md | change requested | #29.1 states pnpm overrides (postcss, esbuild) "achieving 0 audit vulnerabilities". Suggested text: append "; 2026-10-24 refresh added overrides for shell-quote, source-map-js, brace-expansion and bumped next 15.5.28, vite 6.4.5, vitest 4, zod 4 to clear high/critical advisories." Optional: #35.5 mention Zod 4 (`z.flattenError`). |
| CONTEXT.md | no change needed | Domain glossary; no dependency versions. |
| AGENTS.md | no change needed | CI line says "dependency audit" generically; `safe_action.ts` described as "Zod Server Action pipeline" — still true. Node 20/pnpm 9 unchanged. |
| README.md | no change needed | No pinned dependency versions affected. |
| QUICK_START.md | no change needed | Commands unchanged. |
| docs/agents/domain.md | no change needed | Not dependency related. |
| docs/agents/issue-tracker.md | no change needed | Not dependency related. |
| docs/agents/triage-labels.md | no change needed | Not dependency related. |
| docs/architecture-review-ponytail.md | no change needed | Historical review. |
| docs/codebase-analysis-ux-dx-ax.md | no change needed | Dated snapshot ("Next.js 15.1.7", 401 tests) already stale; historical. Optional refresh left to owner. |
| docs/deploy-ready-implementation-plan.md | no change needed | No affected versions. |
| docs/deployment-runbook.md | no change needed | Deploy steps unchanged. |
| docs/shared-access-and-deployment-architecture.md | no change needed | Not dependency related. |
| docs/research/*.md (3 files) | no change needed | Domain research only. |
