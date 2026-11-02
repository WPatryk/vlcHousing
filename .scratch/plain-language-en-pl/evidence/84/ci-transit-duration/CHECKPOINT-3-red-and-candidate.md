# Checkpoint 3

Old 30s budget reproduced the overall timeout with bounded 3s road-trip document delays. See proof/red-summary.txt and ignored raw red-result.json/trace. Initial two calibration runs did not inject delays because the service worker handled navigation; retained, not counted as red proof. Scratch configuration now blocks service workers solely to make request interception reliable; the same configuration is used for red and green.

Candidate is two added lines in e2e/transit_execution.spec.ts: a named 60,000ms budget and test.setTimeout inside this journey only. Assertions, expectation budgets, retries, global config and app code are unchanged. Sixty seconds covers earlier CI's estimated 40–50s total with 10s allowance. Next measure same-delay green, run all 11 real file cases with normal config, then tsc/lint/verify once.
