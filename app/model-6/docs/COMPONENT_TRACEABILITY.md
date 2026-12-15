# B8/B9 alignment to Model 5

Use one hyphenated requirement ID format and canonical names. The 18 Nov gap table flagged missing list-change and position flows; 29 Nov updated several diagrams. Check current report/figures rather than treating every older issue as still open. Assigned report authors retain responsibility for edits.

| Component | Source / previous name | Interface | Deployment |
|---|---|---|---|
| ProductCatalog | ProductCatalog (core.js) | search and product ID lookup | Device D local |
| Trip | Trip (TripController alias) | List/item change, position → remaining and route request | Device D |
| PositionAdapter | PositionAdapter (core.js) | zone/timestamp/validity → representative node or unavailable | Device D |
| RouteEngine | RouteEngine (RoutePlanner alias) | graph, current valid position, remaining → walkable route/flags | Device D |
| GuidanceUI | mountGuidanceUI, map-view.js | shopper events and state → route/position/guard reason | Device D |
| TrialLog | TrialLog (engineering.js) | timestamped events/trials → local records and exports | Device D |
| Physical scanner/estimator | Pending native scanner; lab-ui.js receiver | real known-beacon data → actual zone/time/validity, separate log | Device D; beacons outside |

| Requirement | Component and implementation scope |
|---|---|
| FR-02 / T01 | ProductCatalog, GuidanceUI: bilingual search and category |
| FR-03 / T02 | Trip, GuidanceUI: add/remove/quantity, 15 distinct |
| FR-04 / T03 | PositionAdapter, GuidanceUI: current estimate, precision label and small last-good update time (not a clock) |
| FR-05 / T04 | RouteEngine, Trip/catalogue/map: initial route, AC1 |
| FR-06 / T05 | Trip, RouteEngine, PositionAdapter: list/state change, second distinct off-route estimate, revised AC1 |
| FR-07, FR-14 / T06 | Trip, GuidanceUI: Remaining/Collected/Skipped/Resume |
| FR-13 / T04 | GuidanceUI: current position, next shelf, path and distances |
| FR-16 / T03 | PositionAdapter, Trip, GuidanceUI: invalid/stale warns, pauses, retains and recovers, AC3 |
| FR-17 / T04 | Trip, GuidanceUI: can't start → reason (no remaining/no valid/no reachable) |
| FR-09, FR-18 | StaffUI/AccessGate full system, planned only |
| FR-12, FR-15 | Existing conditional shared-screen trip/end/10 min inactivity safeguard; outside committed Option C; mark assumed 10 min if no evidence |
| FR-19 / T10 | English and Arabic implemented; formal user validation pending |
| NFR-02 | AC1 >=19/20 each initial/revised within 2 s |
| NFR-03 | AC2 >=18/20 independently per clear/occupied at 0.8–1.2 m/s, actual hardware result pending |
| NFR-04 | AC3 all 20 within 1 s from invalid/5 s cutoff; 5 s assumed unless sourced |
| NFR-10 | AC4 20/20 coverage, <=110% independent exact |

Component/deployment diagrams: local map/catalogue/logs and processing inside Device D; external shopper/authorized staff/fixed beacons; separate physical BLE trial (not route input); labelled BLE advertisement vs scripted 1 Hz vs local read/write. List changes feed Trip → RouteEngine; invalid/stale guard → paused/list retained; FR-17 start guard → message state. No runtime cloud/PC relay. Configuration PC/tool is hardware setup only.
