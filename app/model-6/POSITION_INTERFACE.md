# Model 6 positioning interface

## Option C data paths

| Path | Flow | Purpose |
|---|---|---|
| Software | Simulator or scripted zone feed → PositionAdapter → Trip → RouteEngine → GuidanceUI | Demonstrate and time route planning, pause and recovery. The automatic walkthrough simulates exact node and edge positions. |
| Physical | Beacon advertisements → Android BLE scanner → aisle estimate → BLE trial panel → physical observation log | Measure aisle classification against independent ground truth. |

A BLE observation identifies an approximate aisle. Product pickups come from the catalogue and map.

## Android scanner output

The APK sends real mapped estimates to `window.ClevartModel6.receiveBleObservation(message)`. The browser-only prototype can accept the same trusted message or a manual estimate. For the Android setup and rule syntax, see [Android scanner setup](android/README.md).

| Field | Rule |
|---|---|
| `mapId` | Exact ID of the loaded map as reported by `getDatasetInfo()`. Rebind native beacon rules after changing maps. |
| `zoneId` | A, B, C or D if valid, otherwise `null` |
| `observedAtMs` | Android packet capture time converted to device epoch milliseconds. Unavailable events use the device time when the absence was determined. |
| `valid` | Boolean. True only when the estimator has a usable aisle. |
| `readings` | Optional array of configured identifiers and RSSI in dBm. The APK sends the current medians from matched beacons. |
| `status` | Optional short scanner message, such as the cause of an unavailable estimate. |

The receiver checks shape, map, aisle, timestamp and RSSI. It ignores duplicate/out-of-order captures and reports readings at least five seconds old as stale. It returns `routeUsed: false`. The operator chooses **Use latest**, then records ground truth, measured distance and time in the physical log. Set trial Beacon A–D IDs to the exact saved Android rule strings. If the scanner supplies identifiers, the recorder checks those IDs against the current trial. An unavailable prediction is retained as an error on an otherwise eligible run. The same capture cannot be recorded twice in one session.

### Formal physical check

Use four placed beacons and keep the spare off the floor. Run five eligible passes per ground-truth aisle in both clear and occupied conditions. Walk at 0.8–1.2 m/s and record the speed measurement for each pass. The AC2 target is at least 18 correct out of 20 independently in each condition. Keep exclusions and wrong estimates. Model 6 development checks include parser fixtures and the receiver contract. Physical observations and Android permission behavior on Device D still require a phone and configured boards.

## Scripted-only development bridge

```js
const app = window.ClevartModel6;
const info = app.getDatasetInfo();
app.ingestScriptedPosition({
  source: "scripted",
  mapId: info.mapId,
  zoneId: "B",
  observedAtMs: Date.now(),
  valid: true
});
```

The bridge accepts labelled, zone-only scripted messages that match the active map. The previous `window.ClevartModel5` namespace is available as a compatibility alias in this release. Built-in methods `useScriptedPositionFeed("A")`, `setScriptedZone("C")` and `useAutomaticDemo()` affect the active workspace. `getState()`, `getSoftwareEvidence()` and `getBleEvidence()` inspect their respective outputs.

PositionAdapter discards unusable position messages. Five seconds after the last valid position, guidance pauses and keeps the list. A fresh valid estimate restores the route. Two distinct off-route estimates trigger departure replanning, and list changes replan from the latest valid position.
