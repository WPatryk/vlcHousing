# Uncommitted test repair for coordinator review

The recurring road-trip journey failure is reproduced as an overall time-budget overrun. The candidate adds exactly two test-only lines: a named 60s journey budget and its test.setTimeout call. No assertions, global config, expectation waits, retry settings or app code changed. The comparison receipt verifies all 87 assertion lines remain unchanged.

Controlled red: the old 30s budget times out during navigation. Controlled green: all six 3s document delays and every original assertion pass in 43.066s. Normal full file: 11/11 pass, no retries/skips, repaired journey 22.021s. See VERIFICATION.md for final checks.

Read DIAGNOSIS.md for saved-CI trace findings and the retry-2 evidence limit; proof/COMMANDS.md describes reproduction. The local delay model proves the budget issue, not identical performance to every CI machine. No actual app defect was reproduced.

## Ownership and next actions

This is an uncommitted candidate on fix/84-transit-journey-timeout at base 7ecab9917712b1a62b608aa897a04a1093c1e56e. OpenAI implemented the two-line repair and new evidence; prior Anthropic diagnosis and records are preserved. The coordinator must obtain fresh independent Google review, then make its own scoped commit and PR and complete required exact-head checks including the full browser suite. The builder did not use personal Claude, start another worker, rerun CI, commit, push, create a PR, change issues/watchers or change power settings. Keep-awake 49452 was left alone. #84 remains open, #85 not started.

## Preservation and proposed commit scope

All 1,716 incoming historical image/JSON files, including #84 committed captures, were backed up and hashed before browser work. Restore uses incoming archive bytes, never git restore. Existing progress/history/untracked files and old archives stay untouched. Test runs use only the local .e2e database and owned port 3183, stopped after each run.

Use safe-allowlist.txt as a review list, not an instruction to add the whole directory. Raw CI logs, trace cookies, test PINs, browser result JSON/logs, snapshots and backup ZIP stay ignored and excluded. Scratch proof scripts and configuration are retained untracked for reproducibility, outside the proposed commit list. Existing root RESUME/LEDGER modifications predate this worker and were not overwritten or included.
