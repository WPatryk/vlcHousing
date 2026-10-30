# Browser transport

T3 preview_status: available false, no tab. preview_open(open=false, reuseExistingTab=false) succeeded with tab_4_cef03187-2776-44ef-84d4-b7510d523a54. Navigated successfully to the isolated E2E server at http://localhost:3166/login.

Both successive preview_snapshot calls failed on that open tab with the same raw error:

> Preview snapshot failed: Preview automation snapshot timed out after 15000ms.

Switched to the batch's documented standalone Playwright Chromium fallback. No DevTools, Safari, Firefox or physical-phone acceptance claimed. Browser screenshots and control measurements come from the real two-partner E2E journey, not HTML mockups.
