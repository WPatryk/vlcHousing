# Why the unchanged CI rerun failed two unit tests (run 41416951581, attempt 2)

Written 2026-11-02 by the test diagnosis helper (work Claude account, Opus 5.5). Read-only diagnosis: no source, test or config change, no commit, push, PR, issue or power action, no CI rerun. Issue 83 stays open. Issue 84 is not started. No repair attempt was made, so 0 of the 3 allowed repair attempts are used.

## Short answer

This is a timing gap in one older test. It is not a bug in the app and #83 did not cause it.

The Polish test "shows Polish controls and does not silently drop a rejected item" taps the Sieradz button straight after the card appears. At that moment the card is still doing its first sync with the server, and during that sync the buttons are disabled on purpose. Usually React re-enables the buttons before the tap. In attempt 2 the tap came first, so the tap was ignored. Nothing was sent and the test waited in vain for the "not saved" message.

The second failure was caused by the first. The Polish test had set up a one-time "the server refuses this" answer. Because nothing was sent, that answer was never used, and the file's `beforeEach` does not clear one-time answers. The next test, "undoes a saved tap…", then got the refusal and showed the English "This position update was not saved. The server refused it." message instead of the result it expected.

**Recommended next step:** apply the one-line test-only repair below on a small separate branch from current master, with its own PR. Do not put it in the #84 branch:
- The test problem dates from 25 October (`2a36fc9`), so under the batch rules it is an unrelated older defect. It should be logged and repaired on its own, not folded into a ticket.
- Closing #83 should not wait for #84's full build, review and merge.
- A one-line PR can get a quick independent review. If the coordinator writes the change, Anthropic counts as a contributor for reviewer choice.

A normal green run cannot prove this fix, because the unmodified test also passes normally. The PR proof should be: the timing probe goes red on the unmodified file, then green on the fixed file; one normal run of the file; then the full `pnpm test`. After merge, master CI must pass before #83 closes. Do not rerun CI unchanged again. No production change is needed. Record the separate-branch choice under "Decisions for Patryk to review".

## The proof

### 1. What CI printed (`CHECKPOINT-1-ci-evidence.md`)

- Polish test, line 220, failed after 1033 ms (Testing Library's 1000 ms default wait). Page: queue count **0**, "Nie zapisano jeszcze pozycji.", **no alert**. So the tap never added anything to the queue.
- Undo test, line 232, failed after 1048 ms. Page: queue count **1** and the alert **"This position update was not saved. The server refused it. Discard it and save your position again."** The undo test sets up no refusal of its own. This is the English version of the exact message the Polish test was waiting for.

### 2. Why the tap was ignored (code)

- `src/components/transit/WhereAreWeCard.tsx:112`: `isDisabled = !outbox.isReady || outbox.isBusy`; the check-in buttons use it (line 117).
- `src/components/transit/useCheckinQueue.ts`: on mount, an online card starts `synchronize()`, which sets `isBusy` to true and only clears it after `getTripStateAction` returns. React applies that "not busy" update in a `setImmediate` callback (`node_modules/scheduler/cjs/scheduler.development.js:210-218`).
- Testing Library's `findByRole` returns after a `setTimeout(0)` (`node_modules/@testing-library/react/dist/pure.js:84-98`). Whichever of the two timers runs first decides whether the button is still disabled at the tap. React ignores clicks on a disabled button.
- If the tap had been processed, the queue would show 1 even on a refusal, because `enqueue` saves to local storage before sending. CI showed 0.

### 3. Why the refusal moved to the next test (code)

`node_modules/@vitest/spy/dist/index.js:142-157`: `vi.clearAllMocks()` (used in this file's `beforeEach`) runs `mockClear`, which clears call history only. Only `mockReset` empties the queue of one-time answers (`onceMockImplementations`). `vi.restoreAllMocks()` in `afterEach` only restores `vi.spyOn` spies.

### 4. Reproduction (`CHECKPOINT-2-reproduction.md`)

- Unmodified test file, normal: 53 of 53 runs pass (21 one at a time, 32 at once on 16 cores). General slowness alone does not trigger it. The earlier "slow CI machine" explanation for attempt 1 does not explain this failure.
- Unmodified test file with a timing probe that only makes React's update 5 ms late: **10 of 10 runs fail with the exact CI result**: the same 2 tests, lines 220:16 and 232:16, about 1 s each, the same page contents.
- With the probe on, the undo test **passes on its own** and the Polish test **fails on its own**. This proves the undo failure is only the leftover refusal.
- With the proposed one-line wait (throwaway copy): 10 of 10 pass with the probe, 5 of 5 without.

### 5. Why only this test is exposed

| Test group | Why safe or exposed |
| --- | --- |
| 6 tests that start offline | `synchronize()` stops at once when offline, so the buttons are never disabled for a sync |
| 7 online tests that click | Six wait for `disabled` to be false first (lines 57, 112, 123, 135, 229, 245). The test at line 34 fires `change` events first (lines 38–39); Testing Library wraps those in `act()`, which applies the pending React update before the click |
| 6 online tests (2 single tests and the 4-case route list at line 92) | Do not click |
| **"shows Polish controls and does not silently drop a rejected item" (line 216)** | **Online, and its first action is a click with no wait: exposed** |

### 6. Inherited, not introduced by #83

- The click without a wait has been in this test since `2a36fc9` (2026-10-25, #41.5). #81 (`67551af`) only renamed button labels.
- The test file, the card, the queue hook and `checkin_queue.ts` are byte-identical on the base `b069a38`, the PR head `60cb211` and the merge `f8c8161`. #83 changed no transit, check-in or language-provider file, and none of this card's text.
- In 20 earlier CI logs this file passed every time (986–1892 ms). Attempt 1 of this same run passed it too. Attempt 2 is the first failure seen.

## Proposed test-only repair (not applied)

One line, using the pattern this file already uses at line 229 (`tools/repair-proposal.diff.txt`):

```diff
-  fireEvent.click(await screen.findByRole("button", { name: "Jesteśmy w: Sieradz" }));
+  await waitFor(() => expect(screen.getByRole("button", { name: "Jesteśmy w: Sieradz" }).hasAttribute("disabled")).toBe(false));
+  fireEvent.click(screen.getByRole("button", { name: "Jesteśmy w: Sieradz" }));
```

It does not raise a time limit, add a retry or change an assertion. The test still proves that a refused item stays visible in Polish.

Optional, separate decision: changing `vi.clearAllMocks()` to `vi.resetAllMocks()` in `beforeEach` would stop any future one-time answer from leaking into the next test. Vitest 4's `mockReset` clears one-time answers and returns `vi.fn(impl)` mocks to their original behaviour (`index.js:151-157`). I did not test it against this file, so I don't recommend it as part of the repair.

## Production change

None needed. The card disables its buttons on purpose while a sync runs, so one tap cannot be sent twice. The test taps before the card is ready.

## What remains unknown

- Why the CI machine ran React's update late in attempt 2 but not in attempt 1 or the 20 earlier runs. Timer order between `setImmediate` and `setTimeout` depends on machine timing, so this is expected to be rare. The probe proves the mechanism but not the exact timing on that machine.
- A slow machine makes it more likely but is not enough on its own. Node turns `setTimeout(0)` into 1 ms, so on a slow event-loop turn the timer is more likely to fire before React's `setImmediate`. Attempt 2's unit step took 90 s against a 54 s normal run. But the 32-at-once local runs were about 4 times slower and still passed 32 of 32.
- No run on Node 20.20.2 (CI's version). The only local Node 20 (20.12.2) cannot start Vitest 4.

## Technical reference

- CI: run 41416951581, attempt 2, job 125204773633, head `f8c81613a977586c0f4250df8e95ab4535398037`. Unit 1346 of 1348 passed, 118 of 119 files, `WhereAreWeCard.test.tsx` 3787 ms. Browser, audit and build skipped.
- Fetch: `gh run view -R WPatryk/vlcHousing --job 125204773633 --log`.
- Green loop: `corepack pnpm@9.15.5 exec vitest run src/components/transit/WhereAreWeCard.test.tsx`.
- Red loop: copy `tools/slow-immediate.setup.ts.txt` and `tools/vitest.slow-immediate.config.ts.txt` back to `.ts` names in `tools/`, then `corepack pnpm@9.15.5 exec vitest run --config <tools>/vitest.slow-immediate.config.ts src/components/transit/WhereAreWeCard.test.tsx`. Delete the `.ts` copies afterwards; `tsconfig.json` includes `**/*.ts`.
- Local: Node 24.21.0, pnpm 9.15.5, Vitest 4.1.12, React 19.2.8, Testing Library React 16.3.3 / DOM 10.4.2, jsdom 29.1.1. No `TURSO_*` names present.
- Raw logs: `raw/*.log` (ignored by git; the one masked auth header line in the job log reads `***`).
