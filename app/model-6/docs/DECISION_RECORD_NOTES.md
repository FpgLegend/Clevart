# B13 technical discussion notes (not submitted Decision Records)

Team writes each one-page DR using B13 template and names an owner. These are discussion inputs and implemented technical facts; verify and write formal decisions yourselves. No invented hardware settings or measured results.

| DR | Fair options and implemented/proposed choice | IDs | Verification |
|---|---|---|---|
| DR-01 Processing location | Phone vs local server vs cloud. Current app local on phone/browser; no runtime server/network dependency; compute/runtime on actual phone pending. | FR-05, FR-06, NFR-02 | AC1 >=19/20 initial and revised separately within 2 s; 0 external runtime requests (verify offline). |
| DR-02 Position source | Scripted only vs live BLE routing vs separate proofs. Team selected Option C. | FR-04, FR-16, NFR-03, NFR-04 | Scripted target 1 Hz; 5 s stale; AC3 20/20 within 1 s and recovery; AC2 >=18/20 each separately. |
| DR-03 Zone/routing method | For BLE compare stable RSSI baseline vs calibrated zone rule; hardware team documents actual rule. Route Dijkstra + exact open-order subset optimization vs greedy heuristic. Exact at <=15 products; CPU/memory grows exponentially. | NFR-03, NFR-10, NFR-02 | AC4 20/20 <=110% independent exact and all reachable covered; AC1 2 s; AC2 independently. |
| DR-04 Data/privacy | Local file/storage vs local database vs cloud. Local catalogue and evidence, no shopper identity or runtime upload; manual export. Agree retention/readers/deletion with team. | Verify privacy ID; FR-12/FR-15 conditional | 0 runtime external requests, test export; conditional reset; agree numerical retention threshold with advisor, don't invent source. |
| DR-05 Device/beacons | Samsung/Fermion vs alternative device/beacon vs script-only. Hardware owners confirm model, supported format, interval/power, cost, runtime. | NFR-03, NFR-06 | AC2 independently per condition; 2 h target, preliminary 30 min not validation. |
| DR-06 optional Storage | Versioned JSON + local records vs small DB, bounded 20-product proof; DB later at scale. | Confirm data req ID | 20 valid catalogue IDs/locations, correct graph version/import/export, 0 runtime network requests. |

Suggested owners for discussion: Yousof Osama lead DR-01 and routing part of DR-03; contribute DR-02/04/06; support physical DR-05 with Ayed/Ali. Team confirms assignment. B13 asks two+ fair options, requirement IDs, quality/accuracy, speed/compute, bandwidth/privacy and 2–3 measurable thresholds (number, unit, method). Mark datasheet facts Seen/Reported and not tested where appropriate. Write formal records and AI disclosure yourselves.
