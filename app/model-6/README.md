# Clevart Model 6

**Version 6.0.0 | CpE-494 | ArchWorks | Option C prototype**

Clevart helps a customer or delivery picker navigate a store. Model 6 adds a driver picking workflow, a store simulator, more specific product categories, food-label filters, and an Android BLE scanner. Both the customer and driver routes use the four-aisle practice map by default. The physical BLE trial has its own screen and evidence.

## Open the prototype

| Device | File | What to try |
|---|---|---|
| Windows, Mac or desktop Linux | Open `index.html` in Chrome or Edge after extracting the ZIP. The separately supplied HTML has the same content. | Customer, Delivery driver, Simulator and Lab tools. |
| Android 8 or later with a current Android System WebView | Use `Clevart_Model_6.apk`. The APK is signed for testing. | The same offline workflows, plus **BLE scanner** in the Android toolbar. |

The app runs offline. The default floor layout, products, prices and food labels are illustrative. Room 27 measurements and Device D checks are still pending.

## Try it in three minutes

1. In **Customer**, choose a specific category below the aisle filters, or open **Diet & allergens**. Load the sample list or add items. **Start shopping** guides the cart to each shelf. On a phone, **My list** opens the basket.
2. In the customer basket, select **Open in driver view** to copy the requested items and quantities. The driver can also load **Talabat sample**, **Keeta sample** or a Clevart order JSON. Start picking, mark pickups, and review unavailable lines. These orders stay local. Opening the driver view does not place a delivery order.
3. In **Simulator**, choose **Scripted zones and signal loss** and start the scenario. Stop updates, wait for the last location to expire after five seconds, and reconnect. The practice list survives the pause. Use **Apply zone** to try a new aisle, or switch to the pickup walkthrough for simulated movement along the route.
4. In the Android app select **BLE scanner → Discover nearby BLE** while one configured board is powered. For a zone trial, save four known beacon identifiers for A–D, start the trial scan and open the BLE trial panel. See the Android instructions for the team handoff.

The customer, driver and simulator each have their own working list in memory. The customer can download order JSON. The driver view covers in-store picking and handoff. Live partner orders, accounts, payment and road navigation are outside this prototype.

## Documents to open

| Document | Use |
|---|---|
| [Model history](docs/MODEL_HISTORY.md) | Changes from Models 1–6, including the Verified Model 5 baseline |
| [Model 6 demo guide](docs/MODEL_6_DEMO_GUIDE.md) | Short committee demo, speaking notes and code to have open |
| [Android scanner setup](android/README.md) | Discovery, permissions, beacon mapping and APK rebuild |
| [Position interface](POSITION_INTERFACE.md) | Scripted input, physical scanner message and accuracy trial |
| [Platform order interface](docs/PLATFORM_ORDER_INTERFACE.md) | Local order format, example and future partner connection |
| [Map and catalogue](REAL_STORE_INTEGRATION.md) | Replace the practice map and enter verified product-label data |
| [Development verification](evidence/model6/README.md) | Browser and JVM results, scope and pending Device D checks |

## Build and review the source

```bash
node build.mjs
node --test test/*.test.cjs
```

The Node build regenerates the self-contained HTML and dataset template. The browser runtime does not need Node or network resources. The Android build packages the same HTML with the scanner. Source files are under `src/` and `android/src/`. The included Git bundle has the Model 5 baseline and the Model 6 commits. See `VERSION.txt` for the exact snapshot and restore command.

For acceptance, use **Lab tools** on Device D after loading the measured map. AC1/AC3/AC4 use scripted software positions. For AC2 use a separate physical session with measured ground truth and 20 eligible observations per condition. The target is at least 18 of 20 correct in each condition. A scan or a simulator run alone does not establish AC2 accuracy.
