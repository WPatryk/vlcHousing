# Checkpoint 5

Normal entire transit_execution.spec.ts passed 11/11 with no retry or skip, original config, service worker enabled, no injected delay. Repaired journey 22,021ms, whole file run 99.25s. See proof/normal-summary.txt.

All 1,716 incoming historical PNG/JSON hashes match; restore checked the archive and needed to replace zero files. Test output is kept under this repair's ignored test-results directory.

Exactly two added test lines were compared to UTF-8 base 7ecab99; all 87 assertion lines across the spec and scratch harness match the base. Receipt proof/scope-receipt.txt. Earlier equality attempts used the Windows locale default; corrected to explicit UTF-8, no file edit needed.

Final TypeScript check, changed-file lint and pnpm verify are now running once, sequentially, through run-final-checks.ps1 in this exact worktree. The build/test process uses only the local .e2e database. No CI, commit, push, PR, issue, power or personal-Claude action.
