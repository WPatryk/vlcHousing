# 01: Flight Plan Phase Stepper & In-Place Priority Task Editing

**What to build:** Flight Plan Phase Stepper & In-Place Priority Task Editing

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Parent
Part of #1

## What to build
Enable the 4 Flight Plan Phase buttons (`01 Warsaw Exit`, `02 Cargo & Housing`, `03 Road & Pet Transit`, `04 Valencia Landing`) in the top flight plan bar to actively filter the dashboard, Morning Sync matrix, and Priority Focus tasks to that phase.
Make all Priority Focus tasks and Milestone items fully editable across the app (inline title/date editing, priority tag switching, partner assignment to Patryk/Marlena/Both, adding new tasks, and deleting tasks with optimistic server actions).

## Acceptance criteria
- [ ] Clicking any of the 4 Flight Plan Phase buttons filters the dashboard and active phase task list accordingly.
- [ ] Priority Focus tasks support in-place editing of title, target date, and partner assignment (`Patryk`, `Marlena`, `Both`).
- [ ] Users can add new custom milestone tasks with a phase ID and track tag.
- [ ] Users can delete or archive milestone tasks.
- [ ] Changes persist to the SQLite database via server actions and update UI optimistically.
- [ ] All automated Vitest tests pass (`pnpm test`) and `pnpm build` succeeds.

## Blocked by
None (can start immediately).
