# Test-only follow-up for ticket 83

## Problem and change

The Polish position-card test clicked a button while the first server sync could still have it disabled. An ignored click left the one-time refusal response unused, so the next test also failed. Wait for the button to become enabled before clicking, matching six sibling tests. No production code, assertion, time limit or retry setting changes.

## Decisions for Patryk to review

Use a separate test-only branch and pull request from merged master. This inherited test failure blocks trustworthy verification of ticket 83; do not bundle it into ticket 84. Preserve the earlier failed CI attempts and diagnose them rather than repeatedly rerunning unchanged work. The first Road Trip duration failure is separately documented in ci-failure-1; this fix does not claim to repair it.

## Proof

Coordinator reproduced the same two unit failures on the original file using the saved 5 ms React scheduling probe: repair-red.txt, exit 1, 18 passed and 2 failed. After the change, repair-probe-green.txt: exit 0, all 20 passed. Normal file run repair-normal-green.txt: exit 0, all 20 passed. Temporary probe TypeScript copies were removed before project checks; the text copies remain as reproducible diagnostic material.

Full verification and typecheck receipts are recorded after their completion. An initial verification command resolved nested pnpm to globally installed version 11 and stopped before lint/tests/build. The existing pinned-pnpm wrapper and PATH correct this command setup without changing the repository configuration; the final receipt is repair-verify-pinned.txt.

## Limits and delivery

Issue 83 stays open until the follow-up is independently reviewed, merged and integrated CI passes. Browser coverage, audit and build were skipped in master CI attempt 2. The app data, position queue, initial sync protections and all household information stay unchanged. No physical-device acceptance is claimed.

Contributors: Anthropic work Claude Opus 5.5 diagnosis, reproduction and proposed repair; OpenAI GPT-6.1-sol applied repair and verification. Independent Google review is required. Raw CI logs and downloaded traces remain ignored and excluded because they can contain test session information.

Final local repair checks (2026-11-02): pinned-pnpm verify exit 0 (119 files, 1348 tests, lint and production build); typecheck exit 0. Targeted normal and scheduling-probe checks both passed 20/20. Only source/test change is 2 added lines and 1 removed line in WhereAreWeCard.test.tsx. No local full browser rerun for this test-only change; required full browser suite, audit and build must pass in the follow-up PR and on merged master. Temporary probe .ts copies removed.
