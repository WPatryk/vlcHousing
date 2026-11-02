# Recurring road-trip test time limit

The latest saved CI evidence shows this long journey ran out of its total 30-second budget. The retry-1 trace completes the Mulhouse save checks; it does not show a rejected save or a wrong result before the deadline. A controlled local run reproduces the total-budget failure, and the same journey completes all assertions with the candidate budget.

## Latest trace

Sign-in ends at 5.72s. The first three road-trip document loads take 4.70s, 4.67s and 5.03s, with additional rendering/check time. Apply begins at 28.55s. The 30s deadline starts cleanup, but in-flight work continues: Mulhouse passes at 31.53s; tentative stay, map and notification checks pass through 32.22s. The fourth navigation starts at 32.23s, and context closure at 36.35s interrupts its header check. No page/console errors were recorded. Completed responses are successful; the one incomplete GET is /sw.js. See trace-retry1-steps.txt and proof/trace-health-summary.txt.

All three attempts report the overall 30s timeout. Retry 2 was waiting for Mulhouse while Karlsruhe remained displayed. Its exact save completion cannot be proved: the CI configuration kept a trace only for retry 1. This is not evidence of a separate save defect. The independent local green run checks the saved Mulhouse result, reload, booking and locked-stay veto without changing an assertion.

The earlier #83 diagnosis remains intact: 19 normal CI passes took 13.3–28.8s; slow-run remaining-work estimates were about 40–50s. This is a recurring test duration problem, not a reason to remove assertions.

## Reproduction and repair

The scratch harness copies the real full spec and changes helper import paths. It adds a bounded 3s delay to each of the six main-frame road-trip document requests. Service workers are blocked in both proof runs so interception actually applies; application requests and server actions still execute normally. No expectation timeout, retry or product code changes.

Two initial calibration runs passed without injecting delays because service-worker navigation bypassed interception. They are retained privately and are not presented as failing proof.

With interception working, the original 30s budget fails with the same overall timeout during navigation (33,914ms reported including cleanup). With only the candidate two lines added, all six delays and every original assertion pass in 43,066ms. See proof/red-summary.txt and proof/green-summary.txt. This reproduces accumulated time pressure, not every aspect of a slower CI machine.

The minimal candidate adds REPLAN_JOURNEY_TIMEOUT_MS = 60_000 and calls test.setTimeout for this one test. Sixty seconds covers the earlier estimated 40–50s slow-run total and the measured 43.1s controlled run with remaining allowance. The existing separate 120s browser-evidence journey stays unchanged. Global timeout, expectation waits, retries and all assertions stay unchanged.

## Limits

No live CI rerun or full local browser suite was requested for this tiny repair. The coordinator must obtain fresh independent Google review and complete PR checks, including full browser coverage, before accepting it. The earlier failed master run still has ten skipped serial cases and skipped audit/build steps. This local work does not replace those CI results. #84 stays open and #85 has not started.
