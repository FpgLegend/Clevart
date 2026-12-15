# Model 6 development verification

| Check | Result |
|---|---|
| JavaScript unit tests | 29 passed, including the 24 tests retained from Model 5. See `unit-tests.txt`. |
| Browser workflows | Category, allergen and vegan filters, local basket handoff and JSON import/export, unmatched SKUs, driver picking and unavailable items, independent lists, simulator pause and recovery, BLE receiver isolation, and mobile-width Arabic layout passed. See `browser-smoke.json`. |
| AC1 initial route display | 20 of 20 development cases passed. |
| AC1 revised route display | 20 of 20 development cases passed. |
| AC3 pause and recovery | 20 of 20 development cases passed, including ten stopped feeds and ten explicit invalid positions. |
| AC4 route quality | 20 of 20 development cases passed. |
| Android build | Native source compiled, JVM advertisement/RSSI fixtures passed, and the signed APK verified with Android Build Tools 35.0.0. |
| Device D and physical BLE | Pending installation and on-device validation. No physical observations were recorded. |

The 80 formal software cases ran in headless Chromium on Linux with the bundled illustrative map. The app recorded a browser paint-opportunity timing proxy. The summary lists the worst observed time for each group and identifies the map fingerprint and browser. The full JSON retains the case definition, results and events.

A mobile smoke test exposed that Model 5's phone stylesheet hid new cards by default. The driver and simulator explicitly restore their display on phones, and the final mobile test passed. The Android JVM checks use synthetic payloads and do not measure radio behavior.

## Reproduce

```bash
node build.mjs
node --test test/*.test.cjs
python -m pip install playwright
python -m playwright install chromium
python test/browser-smoke.py
```

For the 80-case run, open the app at desktop width, enter **Lab tools → Software tests**, leave the environment set to **Development browser**, and press **Run all tests**. The stopped-feed trials use real five-second waits. Export the new run separately from the historical Model 5 evidence in the parent directory. The measured-room and phone runs use the same criteria with their actual environment recorded.
