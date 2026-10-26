# Complexity evidence

Direct ESLint complexity measurement (threshold 10), with the repository legacy ESLint configuration enabled. Raw JSON includes messages and source for reproducibility.

| Function | Before | After |
| --- | ---: | ---: |
| Legacy WaypointDetailCard | 16 | removed |
| MasterDossierModal renderDossierContent | 11 | 11 |
| ActiveRouteMap and its callbacks | new | <=10 |
| buildRouteMap / position projection | new | <=10 |
| buildTripDocuments and its callbacks | new | <=10 |
| useSavedTripDocuments and loader | new | <=10 |
| Pocket/emergency modals and print views | <=10 | <=10 |

Only functions exceeding 10 appear as complexity warnings. Existing over-limit master callback is unchanged in decision count; no threshold suppression was added. Existing neighbourhood helper complexity is outside the changed functions and was not refactored.
