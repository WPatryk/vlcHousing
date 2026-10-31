# Complexity

Measured with the repository ESLint parser and its `complexity` rule. Raw messages include every measured function. Existing higher-complexity functions must not worsen; new functions stay at most 10. Only interface language/feedback changes are in scope, so existing unrelated hotspots are retained.

| Function | Before | After |
| --- | ---: | ---: |
| LoginPage | 7 | 9 |
| DiagnosticsModal | 18 | 8 |
| HeaderHUD | 26 | 15 |
| SettingsModal | 85 | 23 |
| SetupWizardModal | 63 | 24 |
| CommandCenterApp | 13 | 13 |
| Existing keyboard handler | 21 | 21 |
| DualCurrencyInput | 22 | 22 |
| Existing search property mapper | 13 | 13 |
| Shared route-distance hook | 1 | 1 |

Required translation fields replace redundant English fallbacks; this reduces branches without changing available translations. DiagnosticsDetails (7) and sessionDescription (3) keep the newly translated status view below the limit. The download callback is 6. profileFieldErrors is below the limit. Other new/touched small functions remain at most 10. No schema, calculation or persistence function was refactored.

The new matrix test initially repeated 24 language decisions. A small `inLanguage` helper with many concrete call sites removes that repetition; the final new test/helper lint with complexity limit 10 passes. This changes neither the selected phrases nor assertions.

Behavior proof: final typecheck/verify and full isolated browser receipts in VERIFICATION.md.
