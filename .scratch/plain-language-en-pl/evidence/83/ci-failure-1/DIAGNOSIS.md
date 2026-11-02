# Why the merged #83 check failed (CI run 41416951581)

Written 2026-11-02 by the test diagnosis helper (work Claude account, Opus 5.5). Read-only diagnosis: no source, test or config change, no commit, push, PR, issue or power action, no CI rerun. Issue 83 stays open. Issue 84 is not started. This is not a completion claim.

## Short answer

The failing road-trip test did not find a bug. It ran out of time. This CI machine was about 1.6 times slower than usual at everything, including unit tests that do not use a browser. The road-trip journey test loads the road-trip page six times and normally needs 13–29 seconds of its 30-second limit. On this machine it needed more than 30 seconds, so Playwright stopped it partway. Every step that ran before the stop passed.

The code is byte-for-byte the same as the PR head that passed all 115 browser tests in CI 22 minutes earlier (08:36 vs 08:58 UTC). On the same Windows PC, this test took about as long after #83 as before it.

**Recommended next step:** rerun the unchanged CI run for the exact merge commit f8c8161. Do not change the test first. If the rerun fails the same way, a measured time limit for this one test is a justified repair (see "If the rerun fails again").

## What the failure looks like, and what it really is

The CI summary says the test could not find the trip header (`trip-header`) after opening the page, and then "session closed". That wording misleads.

The retry-1 trace shows this sequence (times from the start of the test):

| Time | Step | Result |
| --- | --- | --- |
| 0–5.4 s | Sign in | passed |
| 5.4–11.8 s | Open road trip (1st time), check the four days | passed |
| 11.8–18.5 s | Open road trip (2nd time, on schedule), check in at Sieradz | passed |
| 18.5–28.7 s | Open road trip (3rd time, delayed), check in at Wrocław, apply the Mulhouse option | passed |
| 28.7 s | Open road trip (4th time, spec line 63) | still loading |
| **30.0 s** | **Test time limit reached** | Playwright starts closing the test |
| about 33 s | The trip header from the 4th load appears | passed (after the limit) |
| 34.4 s | Mulhouse check (line 64) | passed |
| 35.3–38.9 s | Open road trip (5th time, line 67) | page loaded |
| 38.9–40.0 s | Header check after the 5th load | Playwright closes the page at about 40 s, so this check ends with "session closed" |

So the reported line (67) is where the browser was closed, not where time ran out. "Session closed" means Playwright closed the page; it is not an app or server error. The page snapshot at that moment shows the Overview screen, because the app first draws Overview and switches to Road trip after its code starts in the browser (`src/components/CommandCenterApp.tsx:117` and `:165`). That is a page still loading.

The first attempt has the same error text and the same Overview snapshot. Retry 2 got slightly further (line 69, filling in the hotel name) before the same 30-second limit. All three attempts are the same thing: the time limit ran out partway through a journey whose steps were all passing.

Each road-trip page load cost about 3.0–4.5 s, plus 0.9–1.6 s before the header appeared. Sign-in cost 5.4 s. The full journey has sign-in, six page loads and about ten clicks and checks. From where each attempt was when the limit came, it needed about 40–50 s on this machine:
- Retry 1 had reached the header check after the 5th load (line 67) at 38.9 s. Still to come: four fields, a save and two checks (lines 69–75), the 6th load (line 77) and a check-in with two checks. At this machine's step costs that is about 10 s more, so about 50 s in total.
- Retry 2 was already filling in the hotel (line 69) at 30 s. The same remaining steps make about 40 s.

A 40 s limit would therefore still have failed on this machine.

## Evidence the machine was slow, not the app

Same code, same setup:
- The merge commit and the passing PR head have the same file tree (`8db30cf3…`).
- Same runner image (ubuntu-24.04 20261025.353.1), runner 2.338.2, Node 20.20.2 and Next.js 15.5.28. Only the Azure region differed: centralus (passed) and eastus3 (failed).

The slowdown started before any browser test:

| Measure | Passing run | Failing run | Ratio |
| --- | --- | --- | --- |
| Unit tests (no browser) | 54.0 s | 86.5 s | 1.60 |
| Code checker (lint) | 6 s | 10 s | 1.7 |
| Chromium install | 16 s | 23 s | 1.4 |
| Next.js dev server ready | 1031 ms | 1609 ms | 1.56 |
| First compile of `/` | 7.2 s | 10.8 s | 1.5 |
| Median time of all server requests | 48 ms | 78 ms | 1.6 |
| Median road-trip page request | 195 ms | 399 ms | 2.0 |
| 105 tests that ran in both: total of first attempts | 922 s | 1482 s | 1.6 |

Almost every one of the 105 tests was 1.3–2.0 times slower (`duration-comparison.txt`). The whole browser suite took 29.6 min instead of 16.9 min.

## History: this test always runs close to its limit

In 19 earlier CI runs from 30 October to 2 November, this test passed in 13.3–28.8 s. Six of those runs took 27.1–28.8 s, which is 90–96% of the limit. It is slowest on the runs with the slowest unit tests (`history-comparison.txt`). Locally on the Windows PC, it took 16.1–19.7 s in eight full runs.

This is a predictable time overrun on a slow machine. It is not random flakiness and not a hang.

## Did #83 make the road-trip page slower?

No evidence of that. On the same Windows PC, with full browser runs:
- #82 candidate runs (before #83): 17.8, 19.2, 17.9 and 19.7 s (`evidence/82/e2e-resume-final.txt`, `e2e-visible-fixes-final-2.txt`, `e2e-visible-fixes-final.txt`, `e2e-final.txt`).
- #83 candidate runs: 17.7, 16.3, 16.1 and 19.3 s (`evidence/83/e2e-final-candidate-10.txt`, `-7`, `-8`, `-9`).

In CI, the same-region (centralus) road-trip page request was 207 ms before #83 and 195 ms after it. #83 made the shared translation file 20% larger (176 KB to 212 KB). Any effect on this test is smaller than the normal 3–4 second variation between runs. That variation is the only reason a small 1–3 second effect cannot be fully ruled out.

## Hypotheses tested

| # | Hypothesis | What it predicts | Result |
| --- | --- | --- | --- |
| H1 | The CI machine was slower overall | Steps that are unrelated to the browser are slower by a similar factor | **Confirmed.** Unit tests 1.60×, lint 1.7×, server start 1.56×, every route about 2× |
| H2 | The app hung or failed | A request over 5 s, a server error, or a console/page error in the trace | **Rejected.** All steps passed in order. No console or page errors and no failed app requests. The `ECONNRESET aborted` server lines also appear in the passing run (13 vs 15) |
| H3 | #83 made the road-trip journey heavier | Same-machine before/after times go up | **Not supported.** Local before 17.8–19.7 s, after 16.1–19.3 s. The CI road-trip request in the same region was not slower |
| H4 | Map tiles from the internet held up page loading | Tile requests finish before the page load ends and take a long time | **Rejected.** Tiles were requested only after the page load had finished, and each took about 0.15 s |
| H5 | Data left over from earlier tests in the same group broke it | Only later attempts fail, at different points | **Rejected.** The first attempt (first in its group, reset data) stopped at the same point as retry 1 |

## The four tests that passed on retry

The other four cases that passed only on retry also waited for a fixed time on a slow step:
- **Sign-in (`auth_session.spec.ts:12`):** the 15 s sign-in wait. The first compile of `/` took 15.2 s here, against 9.5 s on the passing run.
- **Driving allowance at 1440 px in Polish, housing and money in English at 1440 px, tonight stop at 1440 px in English:** each failed a 5 s check on its first attempt.

They passed on retry and are not why the run failed. A rerun on another slow machine could hit them again.

## What is proved and what is not

Proved:
- The code is identical to the PR head that passed 115 of 115 tests in CI and locally.
- The failing machine was about 1.6 times slower at work that has nothing to do with this test.
- All three attempts ran out of the 30 s limit while every finished step passed. There was no app error, server error or hang.
- The 10 tests that did not run are the rest of the same test group (serial mode). They were skipped on every attempt. The dependency security audit and production build steps were skipped as well. **This merge commit has no CI result for those 10 tests, the audit or the build.**

Not proved:
- Why GitHub gave this run a slower machine. We cannot see that from the logs; region is the only difference shown.
- That a rerun will get a normal-speed machine.
- A fully exact before/after effect of #83 in CI. Local same-machine timings show no slowdown.

## Why no local reproduction was run

A local run cannot show this failure. The cause is that the whole CI machine was slow, both the app server and the browser. Slowing only the browser would not copy that, and the local PC runs this test in 16–20 s. Twenty CI runs with timings already measure the behaviour. So no test, server, database or historical capture was touched during this diagnosis.

## Next step for the coordinator

1. **Rerun the unchanged CI run** for merge commit f8c81613a977586c0f4250df8e95ab4535398037 (run 41416951581, whole job). It is needed anyway: this merge has no result yet for the 10 skipped road-trip tests, the security audit or the build. Before closing #83, compare the new run's unit-test time with the 54 s to 87 s range above. A fast-machine pass is a clean result.
2. **If the rerun fails again with the same pattern** (time limit reached while the steps are passing, no app errors), a specific test repair is justified for this one test. This is not a general timeout or retry increase:
   - The same file already gives one long journey its own limit (`e2e/transit_execution.spec.ts:180`, `test.setTimeout(BROWSER_EVIDENCE_TIMEOUT_MS)`). Test `:37` could get a measured limit in the same way. The data for choosing it: 13–29 s on normal CI machines, about 40–50 s on this slow machine (worked out from where each attempt was at 30 s; never measured to the end), and 16–20 s locally.
   - Splitting the test is possible but changes more: the stay applied at lines 58–64 is used by lines 66–75, and each test resets trip data in `beforeEach`.
   - Repair needs the coordinator's decision. It is test-only, and no assertion would change.
3. If the rerun fails differently (an app error, a failed request, or a different step), treat that as a new failure and diagnose it again.

## Technical reference

- Failed run: https://github.com/WPatryk/vlcHousing/actions/runs/41416951581 (job 125183031734), merge f8c81613a977586c0f4250df8e95ab4535398037, attempt 1, eastus3.
- Comparison run: https://github.com/WPatryk/vlcHousing/actions/runs/41414331692 (job 125174390345), PR #93 head 60cb2118eaccf7c731e20400411d079274e5a5a7, centralus.
- Failing test: `e2e/transit_execution.spec.ts:37` "plans four days, flags a delay, holds a suggested stop and vetoes moving a locked hotel". Default 30 000 ms test timeout (`playwright.config.ts` sets none); `beforeEach` sign-in counts toward it. CI retries 2, workers 1, trace on first retry, `next dev` server (`e2e/server.ts`).
- Artifact: `playwright-diagnostics` id 13129349165, downloaded to `artifact/`. Only retry 1 of the failing test has a trace (`trace: on-first-retry`).
- Files in this folder:
  - `CHECKPOINT-1-ci-evidence.md`, `CHECKPOINT-2-diagnosis.md`: progress checkpoints.
  - `duration-comparison.txt`: per-test times, failed run vs passing run.
  - `server-timing-comparison.txt`: server request times by route.
  - `history-comparison.txt`, `history-normalized.txt`: 20 CI runs, region, unit-test time and this test's time.
  - `trace-retry1-steps.txt`, `trace-retry1-actions.txt`, `trace-retry1-network.txt`: fields extracted from the retry-1 trace. They contain no headers, cookies or request bodies.
  - `failed-run-logs/`, `passing-run-logs/`, `history-logs/`: raw CI logs (`*.log` are gitignored) and extracted `tests.tsv`.
  - `tools/`: the read-only Python scripts used (`python -I`).
- Commands used (read-only): `gh run view <id> --log`, `gh run view <id> --json …`, `gh api repos/WPatryk/vlcHousing/actions/runs/<id>/artifacts`, `gh run download 41416951581 -n playwright-diagnostics -D artifact`, `git rev-parse <sha>^{tree}`, `git diff --stat b069a38 60cb211`.
- Commit safety: `artifact/` (gitignored by `test-results/` and `playwright-report/`) and `*.log` (gitignored) must stay out of any commit. Traces and the HTML report contain test-session cookies. Everything else here is small text with no secrets. A search of the text outputs for token, secret, cookie, authorization or PIN found only two test titles in `*/tests.tsv`. Those titles include the fixed test-only PINs, which are already in the committed specs.
- Nothing outside this folder was written. No file outside it is newer than the first download at 10:33 (checked with `find -newer`). Branch `feat/83-plain-language-housing-finances` HEAD is still 60cb2118eaccf7c731e20400411d079274e5a5a7. No server or test process was started, and keep-awake 49452 was not touched.
