---
name: execute-parallel
description: Execute up to 5 roadmap tickets concurrently using isolated worktree subagents (Workspace: branch), ponytail minimal implementation, TDD test suites, DevTools MCP verification, and master branch integration.
---

# Parallel Wave Execution Coordinator

Multi-ticket coordinator orchestrating concurrent execution of up to 5 independent roadmap tickets in isolated branch worktrees.

```mermaid
graph TD
    A["Step 1: Conflict Scout<br>(Inspect Candidate Footprints)"] --> B["Step 2: Subagent Contracts<br>(Synthesize Worker Prompts)"]
    B --> C["Step 3: Atomic Dispatch<br>(Single invoke_subagent Call)"]
    C --> D["Step 4: Parallel Worker Execution<br>(Workspace: branch, TDD, DevTools MCP)"]
    D --> E["Step 5: Sequential Rebase & Master Merge<br>(pnpm test && pnpm build)"]
```

---

## 🎯 Invocation & Arguments

The skill accepts a list of ticket IDs, paths, or automatically selects ready frontier tickets:
- `execute-parallel 28.1 28.2 28.3`
- `execute-parallel .scratch/roadmap-frontier/issues/28-1-*.md .scratch/roadmap-frontier/issues/28-2-*.md`
- When invoked without arguments, scout `.scratch/roadmap-frontier/issues/` for up to 5 unblocked, non-conflicting tickets marked ready.

---

## 🚦 Coordinator Protocol

### Step 1: Conflict Scout

1. **Scan Frontier**: Read candidate ticket specifications in `.scratch/roadmap-frontier/issues/`.
2. **Analyze File Footprints**: Extract planned file touch points across components, calculators, database schemas, and routes for each candidate.
3. **Validate Disjoint Workspaces**: Ensure zero overlapping files between any two tickets in the batch. If conflicts exist, partition into sequential waves.
4. **Bound Concurrency**: Select at most 5 disjoint tickets for the current wave.

**Completion Criterion**: Disjoint ticket batch of size $N \le 5$ validated with zero overlapping file footprints.

---

### Step 2: Synthesize Subagent Contracts

For each candidate ticket in the batch, generate an explicit, self-contained worker contract:
1. **Target Ticket Path**: Path to `.scratch/roadmap-frontier/issues/<ticket>.md`.
2. **Branch Name**: `feat/ticket-<id>-<slug>`.
3. **Assigned Skills**: [`execute-ticket`](../execute-ticket/SKILL.md), [`ponytail`](../ponytail/SKILL.md), and [`cyclomatic-complexity`](../cyclomatic-complexity/SKILL.md).
4. **Gated Lifecycle Protocol**: Instruct the subagent to execute the 4 gates of [`execute-ticket`](../execute-ticket/SKILL.md):
   - Gate 1: Implementation scoping & ponytail minimal design.
   - Gate 2: TDD unit tests first in `src/lib/`, pure logic isolation, Server Actions, and UI components.
   - Gate 3: Live Chrome DevTools MCP browser smoke test & multi-channel modal dismissal verification.
   - Gate 4: Cyclomatic complexity audit ($\text{CC} \le 10$), `pnpm test`, and local git commit.
5. **Handoff Contract**: The worker commits all changes to its isolated branch and reports its commit hash, touched files, and test results back to the coordinator.

**Completion Criterion**: Structured prompt contracts formulated for all $N$ worker subagents.

---

### Step 3: Atomic `invoke_subagent` Dispatch

Emit a single `invoke_subagent` tool call containing all $N$ workers simultaneously:

```json
{
  "Subagents": [
    {
      "TypeName": "self",
      "Role": "Ticket <id1> Worker",
      "Workspace": "branch",
      "Prompt": "<contract1>"
    },
    {
      "TypeName": "self",
      "Role": "Ticket <id2> Worker",
      "Workspace": "branch",
      "Prompt": "<contract2>"
    }
  ]
}
```

**Completion Criterion**: Single atomic `invoke_subagent` invocation dispatched with unique conversation IDs assigned to all workers.

---

### Step 4: Worker Lifecycle Oversight

1. **Reactive Wakeup**: Rely on the system messaging bus for subagent progress and completion notifications.
2. **Verify Delivery Deliverables**: As each worker finishes, inspect its reported status:
   - All acceptance criteria in `.scratch/roadmap-frontier/issues/<ticket>.md` marked complete (`- [x]`).
   - TDD unit test suites passing with 0 failures.
   - Domain formulas isolated in `src/lib/calculators/` or `src/lib/export/`.
   - Browser verification executed via DevTools MCP.
   - Cyclomatic complexity compliant ($\text{CC} \le 10$).
   - Branch committed cleanly with message `feat(#[ID]): [TITLE]`.

**Completion Criterion**: All $N$ subagents complete their assigned tickets with clean commits and passing tests.

---

### Step 5: Sequential Rebase & Master Integration

1. **Checkout Master**: Ensure working tree on `master` is clean.
2. **Sequential Merge**: For each completed worker branch `feat/ticket-<id>-<slug>` in sequence:
   ```bash
   git merge feat/ticket-<id>-<slug> --no-edit
   ```
3. **Master Verification Gate**: Run the full validation suite on `master`:
   ```bash
   pnpm test && pnpm build
   ```
4. **Synchronize Master Artifacts**:
   - Update `ROADMAP.md` completed deliverables tracker with all finished tickets.
   - Update `CONTEXT.md` with newly introduced domain terms.
   - Update `AGENTS.md` test metrics and calculator inventory.
5. **Final Clean State**: Verify git status on `master` is clean.

**Completion Criterion**: `pnpm test && pnpm build` passes with zero errors on `master`, documentation is synchronized, and working tree is clean.
