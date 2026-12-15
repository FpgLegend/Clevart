# B11 demonstration checklist

Model 6 demo steps and code pointers are in [Model 6 committee demo and code walkthrough](MODEL_6_DEMO_GUIDE.md). Use the checks below for the original Option C route and physical trial.

Confirm actual due date (7/9 Dec discrepancy). No final physical video or hardware results in this package.

1. Show actual Device D model/OS, Model 5 version/commit, loaded measured map ID/fingerprint (or label illustrative fallback), offline app.
2. Search and build a list; choose Scripted 1 Hz in Lab tools; show valid current zone/time and calculated route.
3. Set scripted zone, collect, skip/resume, add/remove during trip. Show reroute from latest valid zone and two distinct off-route updates. Do not claim shelf-level localization from a zone.
4. Explicit invalid and stopped-feed 5 s cutoff → warning/pause/list retained; reconnect → fresh route. Show logs.
5. Show actual acceptance result exports, thresholds, failures and scope. Proposed top 3 software NFRs: 02, 04, 10; team confirms. AC2 physical evidence separate, not a scripted result.
6. Hardware owner separately shows actual scanner, placement, measured walking speed, ground truth and observations; or explicitly marks unmeasured.

One continuous narrated video if possible; disclose cuts/time/reason. Show actual environment/version/dataset. Backup slide 1 objective/top 3 thresholds and assumptions; slide 2 actual results/logs/limits/next test. Include separate physical results if measured. TeamName_Project_POCdemo.mp4, TeamName_Project_Slides.pdf, README/repo URL/actual commit, map and JSON/CSV evidence. Confirm Decision Record owners, software backup, AI log, budget and hardware status with team. Use agreed cutoff fallback if needed. Live integrated BLE navigation is CpE-495.
