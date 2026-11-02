# #84 checkpoint 11: second full browser run

Date: 2026-11-02. Nothing committed. Candidate unchanged (29 files, `manifest.py check` "manifest match" before and after).

- Full `pnpm test:e2e` run 2 on the unchanged candidate (`e2e-final-2.txt`, 15:58–16:14): **exit 1, 118 passed, 1 failed of 119.**
- This time the trip-save spec passed in all four cases. The failure is a different spec: `e2e/departure_exception.spec.ts:152`, "390 in en". The journey's steps and database checks passed; only the final "no console errors" check failed with one `Failed to load resource: net::ERR_FAILED`. Failure files: `e2e-final-2-failure/`.
- The #84 browser journey passed in all four language and screen-size cases; `browser/` now holds the run 2 captures (run 1 captures kept on disk in `work/browser-run1/`).
- History captures restored again: 274 files, 1,429 hashes match, archive bytes unchanged (`historical-before-run2-receipt.txt`, `historical-restore-receipt-2.txt`).
- Failed-check count for #84: full E2E unexpected failure 1 (run 1) and 2 (run 2, different test); repair attempts 0. No rerun, no repair.

Next: coordinator decides. #84 is not claimed complete.
