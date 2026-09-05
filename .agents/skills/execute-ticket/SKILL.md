---
name: execute-ticket
description: Execute a single roadmap ticket end-to-end fusing execute-plan lifecycle gating with ponytail minimal implementation, TDD test suite, live Chrome DevTools MCP browser UI & visual verification, cyclomatic complexity checks, and master branch integration.
---

# Execute Ticket Protocol

Autonomous, high-rigor implementation workflow fusing the structured **`execute-plan`** lifecycle (branch isolation, step-by-step TDD verification, complexity auditing, and atomic merging) with the **`ponytail`** implementation discipline (simplest working solution, stdlib/native platform features first, zero bloat).

```mermaid
graph TD
    A["Ticket Input (#ID or Frontier)"] --> B["Gate 1: Implementation Plan & Ponytail Scoping<br>(execute-plan Plan Gate)"]
    B -->|User Approval| C["Gate 2: Branch & TDD First Implementation<br>(ponytail Minimal Code + execute-plan TDD)"]
    C --> D["Gate 3: Live DevTools MCP Browser UI Verification<br>(Desktop & Mobile Visual Smoke Test)"]
    D --> E["Gate 4: Complexity Audit, pnpm build & Master Merge<br>(execute-plan Integration Gate)"]
```

---

## 🎯 Invocation & Arguments

The skill accepts a ticket identifier or path as an argument:
- `execute-ticket 27.0`
- `execute-ticket .scratch/roadmap-frontier/issues/27-1-service-worker-offline-pwa-cache.md`
- If no argument is provided, automatically find the first unblocked `ready-for-agent` ticket in `.scratch/roadmap-frontier/issues/`.

---

## 🚦 Execution Protocol

### Gate 1: Ticket Ingestion & Implementation Planning (Zero Source Changes)

1. **Locate Ticket**: Read the target ticket from `.scratch/roadmap-frontier/issues/<ticket>.md`. Read `CONTEXT.md` and `AGENTS.md` for domain terminology and architecture rules.
2. **Scout Codebase Seams**: Inspect existing calculators in `src/lib/calculators/`, database schemas in `src/db/schema.ts`, and workspace components in `src/components/`.
3. **Formulate `implementation_plan.md`**:
   - Explicit domain formulas to isolate in `src/lib/calculators/` or `src/lib/export/`.
   - UI component changes, touch targets ($\ge 44\text{px}$), and modal dismissals (`Escape`, backdrop click, high-contrast close button).
   - Test-Driven Development (TDD) test suites to write.
   - Channel **`ponytail`**: remove unnecessary dependencies, avoid speculative abstractions, use standard Web APIs and Next.js built-ins, but keep domain/statutory formulas 100% exact.
4. **Obtain Approval**: Stop and request user review on the implementation plan before writing code.

---

### Gate 2: Branching, TDD First & Ponytail Implementation

1. **Feature Branch**: Create and checkout `feat/ticket-<ticket-id>-<slug>` from `master`.
2. **TDD Unit Tests First**: Create `src/lib/.../<module>.test.ts` before writing production logic. Cover all acceptance criteria, statutory rules, calculations, and edge cases.
3. **Domain Implementation**: Implement formulas in `src/lib/calculators/` or `src/lib/export/`. Keep functions flat and modular.
4. **UI & Server Actions**: Implement React components and Server Actions in `src/app/actions.ts` with Drizzle ORM sanitization.
5. **Test Verification**: Run `pnpm test` on the modified test files and verify all test suites pass.

---

### Gate 3: Live Chrome DevTools MCP Browser UI Verification

1. **Dev Server Health Check**:
   - Check if `http://localhost:3000` is responding. If not, launch `pnpm dev` as a background task via `run_command` and wait for HTTP 200.
2. **Authenticate Session Gate**:
   - Open browser via `navigate_page` to `http://localhost:3000`.
   - If redirected to `/login`, select partner profile `Patryk` and enter PIN `0070` (or `Marlena` PIN `5678`) via interactive clicks, then submit.
3. **Feature Interaction & Ergonomics Testing**:
   - Navigate to the target workspace tab.
   - Interact with the newly built component, form inputs, buttons, and trigger modals.
   - Test multi-channel dismissal on all modals:
     - Press `Escape` key (`press_key "Escape"`).
     - Click the backdrop outside the modal card.
     - Click the $\ge 44\text{px}$ close button.
4. **Multi-Viewport & Accessibility Checks**:
   - Verify on Desktop ($1440 \times 900$) and Mobile ($390 \times 844$).
   - Check `list_console_messages` to ensure **0 runtime errors or unhandled rejections**.
   - Capture a screenshot (`take_screenshot`) of the working feature for the verification walkthrough.

---

### Gate 4: Complexity Review, Build, Full-Stack Docs & Master Integration

1. **Complexity Audit**: Run a cyclomatic complexity check on all modified files. Ensure all functions have CC $\le 10$ using guard clauses and early returns.
2. **Production Build & Test Verification**:
   - Run `pnpm test` to capture latest test suite count (e.g. `X/X passing tests`).
   - Run `pnpm build` to verify zero type errors, lint warnings, or Turbopack compilation failures.
3. **Exhaustive Documentation Synchronization**:
   - **`ROADMAP.md`**: Move ticket from *Upcoming* to *Completed Deliverables Tracker* table with status `DONE`, commit hash/branch, key achievements, and updated test suite totals.
   - **`CONTEXT.md`**: Add and sharpen any newly introduced domain terms, entities, and avoided synonyms in the official glossary.
   - **`AGENTS.md`**: Update domain calculator / exporter inventory lists, architectural invariants, and test counts.
   - **`README.md` & `QUICK_START.md`**: Update feature matrices, test metrics, workspace tabs, or environment variable requirements.
   - **`.scratch/roadmap-frontier/issues/<ticket>.md`**: Check off all acceptance criteria checkboxes (`- [x]`) and update status to `done`.
   - **`walkthrough.md`**: Create or update the artifact walkthrough with before/after comparisons, DevTools MCP verification screenshots, and test summary.
4. **Git Commit & Master Integration**:
   ```bash
   git add <touched-files>
   git commit -m "feat(#[TICKET_ID]): [TICKET_TITLE]"
   git checkout master
   git merge feat/ticket-[TICKET_ID]-[TICKET_SLUG]
   ```
