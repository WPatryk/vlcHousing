# Current T3 browser attempts

2026-10-30, this checkout's live isolated E2E server on port 3164:

1. `preview_status({})`: no attached browser.
2. `preview_open({})`: successful, available true, owned tab `tab_3_cef03187-2776-44ef-84d4-b7510d523a54`.
3. `preview_navigate({target:{kind:"environment-port",port:3164,path:"/login"},timeoutMs:30000})`: successful local login page and correct app title.
4. `preview_snapshot({})`: `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.`
5. Retried `preview_snapshot({})` on the same page: identical `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.`

Two current failures on the same step satisfy the documented fallback condition. Reported the raw error in commentary and switched to standalone Playwright Chromium for page evidence. This is not Chrome DevTools, Safari, Firefox or physical-phone acceptance. No human-owned tab was used. No app data was changed by the T3 attempts.

R2 repair, 2026-10-30 ~18:06 Europe/Warsaw: rechecked preview_status (same agent-owned tab), navigated the current focused-E2E server /login successfully, then retried preview_snapshot twice. Both returned the identical current error `Preview snapshot failed: Preview automation snapshot timed out after 15000ms.` Reported the raw error again and continued current proof through standalone Playwright Chromium. These were fresh repair-round attempts, not assumptions from the earlier candidate.
