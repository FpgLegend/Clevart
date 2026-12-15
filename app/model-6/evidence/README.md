# Observed development results — Model 5

These are actual software measurements from the development Chrome browser (1363 × 936 CSS-pixel viewport), using the illustrative four-zone graph (map ID illustrative-lab-v5, fingerprint 310ab403). No actual Samsung phone, measured Room 27 graph, physical BLE observations or battery test was used. They demonstrate software feasibility only; **official CpE-494 device/lab acceptance is pending**.

## Recorded runs

| Version / run | Initial (AC1) | Revised (AC1) | Loss (AC3) | Quality (AC4) |
|---|---:|---:|---:|---:|
| 5.0.0 — software-mx3j7x2m-98z1ioe | 20/20 | 20/20 | 9/20 | 20/20 |
| 5.0.1 — software-mx3jee08-bpt2n8d | 20/20 | 20/20 | 20/20 | 20/20 |

5.0.0 used a second visible animation-frame proxy; it did not meet the AC3 development timing target (11/20 exceeded 1 s). The initial raw export is preserved. Investigation found that an extra animation frame in the remote browser added substantial latency to the conservative proxy. 5.0.1 records synchronous DOM/canvas completion, the first visible frame and the following task (a paint-opportunity proxy), preserving elapsed monotonic latency. It also distributes the revised four-case action groups across all zones. No result rows were edited to pass. The timings/inputs of those two method versions must not be pooled. Actual physical panel timing and device behaviour must still be confirmed with the advisor.

## 5.0.1 measured summary

| Check | Recorded passing cases | Maximum elapsed display proxy | Median | Maximum synchronous render |
|---|---:|---:|---:|---:|
| AC1 initial | 20/20 | 538.3 ms | 518.3 ms | 55.1 ms |
| AC1 revised | 20/20 | 602.2 ms | 597.3 ms | 13.4 ms |
| AC3 loss | 20/20 | 848.1 ms | 563.5 ms | 51.0 ms |
| AC4 quality | 20/20 | 548.4 ms | 517.5 ms | 41.9 ms |

AC4 maximum measured-route / independent-reference ratio = 100.000000% (rounding), with all reachable stops covered and valid path/flags. AC4 elapsed time is informational; its pass rule is route coverage and length, not latency.

## Additional verified checks

- 24 Node.js code/regression tests passed (see unit-tests.txt); these include synthetic fixtures for malformed data, disconnected graph, duplicate timestamps and the physical recorder logic. Synthetic test data are not physical observations.
- Browser UI: 20 products rendered; search for milk, empty-list start rejection, load sample, automatically arrive at shelf, collect 2 units, add rice and reroute, end trip; lab dashboard and exports.
- 390 × 844 CSS-pixel phone viewport (not physical phone): shopping, list, route, exact simulated arrival, pickup, 2D map switch and Arabic RTL screen verified.
- Physical lab panel verified empty, pending for clear and occupied; scanner connection absent and observation submit disabled before real setup. No simulated accuracy observations entered.

## Files

- development-initial-run.json: raw 5.0.0 export including failed timings.
- development-browser-evidence.json: raw 5.0.1 export, retaining both runs, input datasets/cases, events and results.
- development-browser-events.csv: matching flat event export.
- unit-tests.txt: actual Node.js test output.

The interactive file-picker import check was interrupted by a browser/environment interruption. Dataset validation, changed graph weights, catalogue updates and malformed data were exercised in the unit tests. Verify the end-to-end file-picker import on the target device. No team GitHub upload, physical BLE run, Device D validation or final video is claimed. Re-run the app on actual Device D with the team-supplied map and export new evidence.
