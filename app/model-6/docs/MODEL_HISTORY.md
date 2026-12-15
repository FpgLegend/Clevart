# Clevart model history

| Model | Verified milestone | Evidence used |
|---|---|---|
| 1 | The first shopper prototype had basic position and route guidance. | Model 2 README describes what it changed from Model 1. |
| 2 | Scripted aisle selection updated route guidance. Remaining routes adapted as the cart progressed and as users edited lists. The position timestamp stayed in the controller and was hidden on the screen. | `Clevart_Model_2.zip` |
| 3 | An automatic demo, sample catalogue and floor geometry, shortest-path routing and a position-message format were in use. | Model 4 README identifies these as inherited from Model 3. |
| 4 | Added a responsive cart layout, larger controls, improved pickup cards and an isometric view of the same map. Aisle-level estimates were labelled approximate. | `Clevart_Model_4.zip` |
| 5 | Added the configurable four-zone dataset, Option C position adapter, 1 Hz scripted feed, engineering workspace, automated acceptance cases, and a separate physical BLE receiver and recorder. | `Clevart_Model_5.zip`, release 5.0.1 |
| 6 | Added the driver workspace, local order exchange, detailed categories, food-label filters, interactive simulator and Android BLE scanner. | This release, version 6.0.0 |

Models 1 and 3 are summarized from the successor archives. The detailed source comparison starts from Model 5, commit `7a4022118a2c97c1b7c25b51720e537abfa3e505`.

## Model 5 to Model 6

| Area | Model 5 | Model 6 |
|---|---|---|
| Shopping workflow | One customer cart interface | Customer shopping, driver picking and simulator workspaces each hold a separate trip. The customer can copy a list into the local driver workspace. |
| Driver orders | No driver view or order import | Read-only requested quantities, exact SKU and map matching, picking progress, unavailable items, resume, handoff status and local JSON import/export |
| Delivery platforms | No order handoff | Talabat and Keeta sample orders and a common Clevart order format. Live connection depends on partner onboarding and a store SKU crosswalk. |
| Catalogue | 20 illustrative products grouped by aisle | 11 specific product categories for the same 20 sample items, with an uncategorized fallback for older datasets |
| Food preferences | No dietary or allergen filters | Vegan and vegetarian options plus nine allergen selections. Missing and possible allergen declarations are excluded when the selected allergen is being filtered. Demo labels are tagged so they are dropped from a team-supplied dataset. |
| Simulation | Automatic motion and engineering position feed | Dedicated practice workspace with automatic pickup, scripted aisle changes, invalid estimates, a stopped feed and reconnection |
| BLE | Browser accepted zone estimates from a separate scanner or manual record | Android scans advertisements, shows identifiers and RSSI, maps four known beacons to zones, and sends a zone estimate to the separate trial panel. |
| Routing | Weighted Dijkstra and exact open pickup ordering | Same routing engine, now shared by customer, driver and simulator. |
| Engineering | Scripted tests and individually recorded BLE observations | Baseline tests retained, new regression checks added, and new evidence identifies the Model 6 run. |

## Milestones still to verify

- Confirm the actual board model, power, advertising settings and Android phone. Discover one beacon first, then map four known IDs and keep the fifth as spare.
- Validate the measured Room 27 graph, touch layout, Android permissions, scan stability, and mounted device operation. Run AC2 with real ground truth, measured movement and both aisle conditions. Re-run the scripted acceptance suite on Device D.
- Decide with the supervisor whether delivery picking becomes a formal project requirement. Confirm partner access and available merchant workflow before claiming live order integration.
