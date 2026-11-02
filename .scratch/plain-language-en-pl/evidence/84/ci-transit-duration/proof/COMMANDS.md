# Technical reference

All commands ran with explicit working directory `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-80-plain-language-shared`. No command used the main checkout. The local wrapper directory was first in PATH and pnpm reported 9.15.5. Environment checks inspected TURSO_* names only; none were present. Browser port 3183 was owned solely by each test run. Database bootstrap and browser global setup use `.e2e/properties.db`; final build/verification explicitly set E2E_DATABASE_PATH to that local path.

## Controlled red and green

```powershell
pnpm exec tsx e2e/database_bootstrap.ts
pnpm exec playwright test --config .scratch/plain-language-en-pl/evidence/84/ci-transit-duration/harness/playwright.proof.config.ts --grep 'plans four days'
```

Set E2E_PORT=3183. Red used the scratch copy without the two candidate lines; green used those lines. The harness config blocks service workers for reliable document interception, preserves default expectation waits and uses zero retries. The test itself retains all actual server writes and assertions. Delay is a bounded 3,000ms for each main-frame `/?tab=road-trip` document request. Green confirms all six. To reproduce red again, remove the candidate timeout constant/call from the scratch spec only; never edit the production spec for the proof. Raw outputs, traces and JSON results are ignored under test-results. The first two calibration runs injected no delays and are retained separately.

## Normal file and final checks

```powershell
pnpm test:e2e --project=chromium e2e/transit_execution.spec.ts --reporter=list,json --output=.scratch/plain-language-en-pl/evidence/84/ci-transit-duration/test-results/normal-browser
pnpm exec tsc --noEmit
pnpm exec next lint --file e2e/transit_execution.spec.ts
pnpm verify
python .scratch/plain-language-en-pl/evidence/84/ci-transit-duration/preserve-incoming.py restore
```

Normal file used the repository config (service worker enabled), with E2E_PORT=3183 and PLAYWRIGHT_JSON_OUTPUT_FILE pointing to the private normal-result.json. Final checks ran once each with the repository lint command. A preliminary direct ESLint attempt stopped for tooling/config compatibility; TypeScript was not repeated and pnpm verify was not started until that invocation was corrected.

## Evidence and privacy

Incoming historical images/JSON were archived before tests in ignored `test-results/incoming-history.zip`, with hashes in `proof/incoming-history-hashes.json`. Existing archives were not replaced. The restore tool restores incoming bytes, never git versions. Raw CI logs, browser logs/results/traces/cookies, test PINs and archive stay ignored and excluded from safe-allowlist.txt. Scratch scripts/harness are retained for review but excluded from that proposed commit list.
