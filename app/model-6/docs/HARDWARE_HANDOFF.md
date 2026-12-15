# Hardware handoff — Ayed and Ali

Model 6 includes an Android scanner. Begin with one team board in discovery, then confirm A–D in collaboration with the hardware team. [Android scanner setup](../android/README.md)

Yousof Osama: route app, ProductCatalog/Trip, PositionAdapter, RouteEngine, GuidanceUI, TrialLog, scripted source, software tests, source/repo/README, scanner/log interface support. Ayed/Ali: phone/mount, beacon procurement/configuration, measured lab setup, actual placement, physical trials and speed check. Ayed coordinates evidence. Confirm backup software owner.

## Inputs pending
- Actual Samsung make/model, Android OS, local HTML/WebView capability and mount/power.
- Third-floor Room 27 access, measured boundaries, walkable paths, 20 pickups, ground-truth zones.
- Four distinct TEL0168 beacon IDs A–D and spare; verified broadcast format, actual interval and power. Confirm manufacturer config and actual equipment before any permanent configuration (Run in RAM before one-time programming as applicable).
- Scanner/permissions/config, observation clock/interval, zone rule/calibration, placements/occupied arrangement.
- Measured versioned dataset matching map ID and A–D mapping.

## Integration and evidence
1. Exchange map and IDs. Validate schema and map with team; no illustrative floor claim.
2. Use POSITION_INTERFACE.md contract. Actual receiver only feeds separate BLE experiment for Option C, never route demo. Manual actual scanner entry is fallback.
3. Run 40 eligible physical observations (5/zone/condition, 0.8–1.2 m/s; clear and occupied separately). Keep all failures/exclusions; export separate physical log.
4. Run AC1/3/4 on actual mounted phone with measured graph. Check touch usability, offline operation and output/export.
5. Proposed preliminary 30-minute foreground scanner run: sustained behavior, interruptions, battery drain and overheating checks. Fill runtime-check-template.csv with actual clocks, battery values, scanner activity and notes. It does **not** demonstrate the 2-hour NFR-06 target.
6. If unavailable at agreed 5 Dec cutoff, continue scripted and report AC2 not completed, or actual narrower scope. Confirm 7/9 Dec package deadline with doctor.
