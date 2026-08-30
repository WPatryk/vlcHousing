---
name: execute-plan
description: Execute multi-ticket implementation plans sequentially with branch isolation, complexity bounds, automated verification, git commits, and master integration. Use when given an implementation plan, roadmap milestone, or ticket sequence to execute end-to-end.
---

# Execute Plan

Sequential execution protocol for multi-ticket implementation plans. Each ticket executes as an atomic verified unit so subsequent tickets build strictly on top of working code.

## Protocol Per Ticket

For each ticket in the plan sequence:

1. **Branch**: Create & checkout `feat/<ticket-id>` from `master` (or target integration branch).
2. **Implement**: Write minimal, clean code via `/ponytail` (reach for stdlib/native platform features before adding abstractions or dependencies).
3. **Complexity Review**: Run `/cyclomatic-complexity` on all touched files. Keep CC $\le 5$ per function using guard clauses, early returns, and extracted helpers. Record before/after numbers.
4. **Verify**: Run the full test suite (`pnpm test`) and production build (`pnpm build`). Fix any regressions immediately before proceeding.
5. **Commit & Push**:
   ```bash
   git add <touched-files>
   git commit -m "feat(<ticket-id>): <concise description>"
   git push -u origin feat/<ticket-id>
   ```
6. **Merge to Master**:
   ```bash
   git checkout master
   git merge feat/<ticket-id>
   git push origin master
   ```
7. **Mark Done**: Update the source plan/roadmap document to mark the ticket completed (`[COMPLETED ✅]`).

---

## Final Gate

Once all tickets in the sequence are merged:

1. Run the full verification suite on `master`:
   ```bash
   pnpm test && pnpm build
   ```
2. Output a summary table with:
   - All merged tickets and descriptions
   - Before/after cyclomatic complexity metrics
   - Verification status
