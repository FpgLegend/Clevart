# Model 6 committee demo and code walkthrough

## Short walkthrough

| Show | What to say |
|---|---|
| **Customer → Category → Diet & allergens** | “The customer builds a shopping list and can filter the catalogue by more specific categories or package-label information. This prototype uses sample labels.” |
| **My list → Open in driver view → Start picking** | “The driver gets the requested items and quantities. The app shows where to pick each item and leaves unavailable items visible for review.” |
| **Delivery driver → Talabat sample or Keeta sample** | “This local example shows the handoff from a delivery platform into the same picking workflow. Live orders would arrive through an approved store integration.” |
| **Simulator → Scripted zones and signal loss → Start scenario → Stop updates → Reconnect** | “I can simulate a cart location without the beacons. Five seconds after the last update, the route pauses and the list stays. A fresh position brings the route back.” |
| **Android BLE scanner → Discover nearby BLE** | “This screen reads real Bluetooth advertisements. Four known IDs map to four aisles. The separate BLE trial checks the estimated aisle against where we actually walked.” |

For the simulator, use `A`, `B`, `C` or `D` as an approximate position. Try a zone well away from the displayed route and wait for two distinct 1 Hz readings. When the automatic pickup walkthrough reaches an exact simulated shelf, press **Picked up** to move to the next pickup.

## Code to have open

| If asked about | File and entry point | Explain in one or two sentences |
|---|---|---|
| Shortest path | `src/core.js` → `RouteEngine.pathsFrom()` | Walkways form a graph. Nodes are places the cart can be, edges are walkable connections, and Dijkstra finds the shortest path between nodes using distances in metres. |
| Order of stops | `src/core.js` → `RouteEngine.plan()` | It calculates distances between pickup nodes, then uses dynamic programming over remaining stops to choose the shortest open pickup order for up to 15 distinct products. Dijkstra provides the distances for that second step. |
| Position loss and rerouting | `src/core.js` → `PositionAdapter`, `Trip.ingestPosition()`, `Trip.replan()` | The adapter checks validity and capture time. The trip pauses on invalid or stale input and replans after two fresh off-route positions, a fresh recovery, or a change to the list. |
| Customer and driver state | `src/app.js` → `makeSession()`, `useSession()`, `installOrder()`; `src/workspaces.js` | The two interfaces have independent lists and use the same route engine. Switching to the driver sends a local copy of the customer list. |
| Orders and filters | `src/order-flow.js` → `normalize()`, `summary()`; `src/core.js` → `ProductCatalog.search()` | The order includes a map ID, SKU and quantity. Unmatched products stay visible and block starting. Food filters look at recorded label data, including unknown or possible allergen entries. |
| Real BLE | `android/src/kw/clevart/model6/BleScanner.java` and `ZoneEstimator.java`; `src/lab-ui.js` → `receiveBleObservation()` | Android reads signal strength from each configured advertiser. The estimator uses recent median RSSI and returns an aisle if the best signal is strong and distinct enough. The browser trial panel receives that estimate. |
| Verification | `test/`, `evidence/model6/` and **Lab tools** | The development log identifies the map, case and environment for each software trial. The physical trial needs the cart, configured beacons and independent ground truth. |

## Answers to likely questions

**Why show a delivery driver?** The same navigation can guide someone picking an order for a customer. The driver gets a picking checklist and exceptions, while the customer gets search, filters and a basket.

**What is the simulator?** It is a way to make the software think the cart is moving or losing position while we sit at a computer. It lets us repeat a scenario and watch the result.

**What did the beacon prove?** A detected advertisement proves that the phone received a packet. Accuracy is measured later by comparing the estimated aisle with measured ground truth in clear and occupied aisles.

**Are we connected to the delivery platforms?** The prototype loads sample or normalized local orders. A store or approved partner would connect the platform order feed to the same schema.

**What are the actual results?** The development browser passed 20 initial route, 20 revised route, 20 loss/recovery and 20 quality cases. The Android APK compiled and its signature verified. Physical beacon accuracy and Device D validation are pending.
