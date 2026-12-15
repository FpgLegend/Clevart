# Model 5 — software and physical trial protocol

Source: 29 Nov PoC Progress Update pp. 2–4, 14–16; Dr. Maha Nov 30 feedback and B11/B13. These checks apply to Option C. Development runs using illustrative graph are **not** final Room 27 or Device D results.

Before testing record version/commit, actual Device D model/OS, graph/catalogue file, map ID and scan config. Load measured map and confirm physical geometry and IDs. Select environment in Lab tools; Device D declaration requires actual model and OS. Keep foreground tab and live route witness visible. Suspension or unavailable rendered output means a failed/not measured case, not a pass.

| ID / requirement | Fixed trials | Pass rule | Evidence |
|---|---|---|---|
| AC1 / NFR-02 T04/T05 | 20 initial (7 x 1, 7 x 5, 6 x 15 distinct products); 20 revised (4 add, 3 remove, 3 collect, 3 skip, 3 resume, 4 departure) | >=19/20 initial AND independently >=19/20 revised usable routes displayed within 2,000 ms | Trigger, compute, render and display proxy times, list, start, path, stops, unreachable |
| AC2 / NFR-03 T03 | Five eligible per A–D **in each** clear/occupied = 40 total | >=18/20 correct in clear AND >=18/20 occupied; speed 1.0 +/- 0.2 m/s | Actual config, placement, condition, truth/estimate, distance/time/speed, RSSI if available; retain failures/exclusions |
| AC3 / NFR-04 T03 | 10 explicit invalid, 10 stopped scripted updates | All 20 warn AND pause <=1,000 ms from invalid notification or last-good becoming 5,000 ms old; retain list and recover | Last valid, trigger, warning/completed pause, list, recovery |
| AC4 / NFR-10 T12 | 20 dedicated quality cases using predeclared initial input lists/start zones | All 20 cover reachable Remaining, identify unreachable, walkable, correct origin, length <=110% independently exact feasible open route | Graph/inputs, computed/reference length, path and coverage |

## Run software tests

Lab tools > Software tests > Run all tests. Each run records fixed inputs/data before timing. Independent trip per case, same actual UI/Trip/RouteEngine, 1 Hz scripted zone feed. In-session shortest-path cache reused; not cold restart per case. Ten stopped cases wait real elapsed 5 s. Cancellation preserves results and run status.

Route trigger = start/item action or second distinct off-route observation. Start rejects empty/no valid/no reachable. Runner verifies expected item state and current origin. Quality reference is implemented separately (Floyd–Warshall all-pairs metric + bottom-up subset DP), not production Dijkstra/top-down optimizer. Compare graph walkability, coverage, unreachable and distance.

**5.0.1 timing**: record trigger, completed synchronous DOM/canvas render, first visible animation-frame callback, then subsequent task as first-frame paint-opportunity proxy. Monotonic elapsed clock, epoch timestamps. Verify same visible route revision/paused state in foreground. This is app-display timing approximation, not a physical display sensor. Earlier 5.0.0 measured a conservative second animation-frame proxy; first run retained, not pooled. Browser suspension or hidden witness can fail timing. Agree display-proxy method with supervisor and record actual phone screen in demo.

## AC2 physical method

Fill actual equipment and software setup; verify format/interval/power, actual A–D ID mapping, placement, scanner permissions/config, filtering/calibration and occupied arrangement. Native scan not included. Record actual estimates manually or use bridge from actual scanner. Ground truth independent of estimator. Measure segment length and elapsed time, compute speed. Unknown prediction counts incorrect for eligible observation. Outside 0.8–1.2 m/s retain excluded attempt and repeat. First five eligible per zone/condition count; surplus remains without replacing failures. Evaluate separately 18/20. No simulated observations counted.

Hardware unavailable: apply cutoff fallback and mark unmeasured. 30-minute runtime worksheet is preliminary evidence only toward 2-hour NFR-06.

## Exports & retention

Software JSON (full data/cases/events/results), CSV (flat event rows + JSON detail), physical JSON (setup/map/observations) and CSV (observation rows) separate. Export after runs; retain failed, cancelled/interrupted/error runs and earlier map versions. Local browser storage when available; blocked/full storage leaves session data and warning. No shopper identities or network uploads. Export intended evidence before closing/clearing site or file storage; agree retention with team. Evidence is operator-recorded, not cryptographically authenticated.
