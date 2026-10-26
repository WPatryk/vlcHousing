# W5 #41.8 execution ledger

- 2026-10-26: execution instruction supersedes the planning-only state.
- Worktree: C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-41-8-map-and-dossiers; branch feat/41-8-map-and-dossiers.
- Base and fetched origin/master: 0b53209754cfa595c54b46e05492afc3ab4b923c. Initial status clean; no open repository PRs (WPatryk authenticated).
- Imported only six approved planning files from the read-only main checkout; reviewed reduced-scope diff.
- Implementer: codex / gpt-6.1-sol, reasoningEffort medium, serviceTier default (live catalog confirmed).
- Review target available: claudeAgent_claude_personal / claude-opus-5-5, effort medium. No implementation subagents.
- Approved test seams: active-route map model/rendering, current-saved document loading/rendering, existing route-switch/rejection E2E flow. No interview repeated: these behaviors are specified in the execution contract.
- Open: implementation, complexity baseline, verification, browser evidence, independent review, PR and exact-head merge gate.
- W4 Chrome DevTools-specific item remains open.

## Implementation checkpoints

- Planning checkpoint: 8d0ca25.
- WIP source checkpoint: 8d3b4ac (GPT only).
- Red-first logs: map-red.txt and documents-red.txt; rendering regression additionally caught missing React import, corrected and rerun green.
- Initial verification green: 89 files / 1092 unit tests; lint and production build succeeded. Final exact-candidate validation pending.
- Complexity: legacy map detail function 16 removed; master-dossier render callback baseline 11 and remains 11; all other measured new/touched source functions <=10. Raw before/after ESLint JSON included. Existing eslint9 setup requires ESLINT_USE_FLAT_CONFIG=false for direct CLI measurement; standard next lint unchanged.
- Independent review not dispatched yet; no PR/push/merge yet.

## Verification corrections

- First full E2E attempt is retained as e2e-first-attempt.txt: 53 passed, 4 failed, 7 skipped. It overlapped source edits and had transient client errors/SQLite busy; the new equipment test also used an overly exact label selector. No passing claim is based on that attempt.
- Corrected selector; frozen focused road-trip rerun: 11 passed (e2e-focused.txt).
- Print inspection found a blank second sheet caused by body's 100vh minimum inside A4 page margins. Added an exact one-page PDF regression, observed red (print-red.txt), then reset the minimum only while a document portal is printing. Focused print/master run: 2 passed (print-and-master.txt). All eight EN/PL desktop/mobile PDFs now have one content-bearing page.
- Added red/green coverage for whole-trip night numbering when the remaining map plan starts after day one (map-night-red.txt). Fixed by matching the existing day card's date-based night calculation.
- Final pnpm verify: exit 0, 1093 unit tests in 89 files, production build passed. Final full E2E is running on frozen source; review not started yet.

## Final implementation validation

- Typecheck exit 0 (typecheck.txt); pnpm verify exit 0 (1093 tests / 89 files, lint and production build); full pnpm test:e2e exit 0 (64 passed, 4.3m) on frozen source.
- Browser paths cover all routes, both entry legs, recorded/absent/route-scoped position, held/locked/suggested stops, route-confirmation cancellation/acceptance, stale-write rejections, document equipment/booking reopening and master-dossier loading. Touched Road Trip tests assert zero console/page errors.
- 1440x900 and 390x844, EN/PL: screenshots, PDFs and measured controls in browser/. All measured map buttons/markers/zoom controls >=44 x 44 CSS px. Attribution visible. Existing pet panel retained.
- Pocket card and default dossier PDFs: one content-bearing A4 page each in all four viewport/language combinations. Rendered print PNGs were inspected; blank second sheets corrected by regression test. Longer real itineraries can naturally require more dossier pages; the folding card contains no detailed addresses/references.
- No DevTools/Chrome tools are exposed in the current catalog. T3 snapshot failures and Playwright fallback recorded in docs-impact.md. W4 Chrome DevTools-specific acceptance stays open.
- Remaining external facts: complete French toll quotes/zone boundaries and hotel/garage details remain unverified; no production deployment/DB verification performed. Local Node24 versus CI20 difference remains pending CI.
- Independent review and PR receipts are tracked in review-state.local.json after this commit is frozen; this local orchestration ledger is ignored so recording a review task receipt cannot change the exact reviewed head. The committed implementation/evidence is the review subject.

## Independent review round 1 and correction

- Claude personal Opus 5.5 medium returned CHANGES REQUESTED on a9571c3 (see review-round1.md for task ID, every finding, response and evidence limitation).
- GPT implemented both blockers with red/green regressions. Optional cleanup/output-location/arrival-label/localization points also addressed; server-only row-conversion duplication remains a deliberate small client-side conversion.
- Round 2 verification and fresh independent exact-head review are required before any PR. No PR has been opened.

## Round 2 correction and provider fallback

- GPT (codex / gpt-6.1-sol) hit a real usage-limit failure mid-round 2. WIP preserved; continued in the same worktree on claudeAgent_claude_personal / claude-opus-5-5 (the session the fallback landed on). Contributing families: OpenAI + Anthropic, so the next independent review uses Google.
- GPT's unfinished master-dossier print regression first failed on a wrong locator ("Zoom Out" vs the dictionary's "Zoom Out (-)"). Corrected the locator; the real red (master-print-red.txt) showed a zoomed-out preview printing at matrix(0.75…). Fixed by a print-only `transform: none` on the A4 sheet inside `.trip-document-dialog`; focused rerun green (master-print-green.txt) with W5_CAPTURE_EVIDENCE=1 producing browser/master-dossier.pdf. The PDF was not rasterised (no poppler locally); the CSS assertion is the regression.
- Round 2 validation: typecheck exit 0 (typecheck-r2.txt); pnpm verify exit 0, 1094 tests / 90 files (verify-r2.txt); full E2E 64 passed (e2e-r2.txt).
