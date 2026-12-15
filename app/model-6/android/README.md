# Model 6 Android BLE scanner

## Start with one powered board

1. Install the test-signed APK on Device D (Android 8+). Use an up-to-date Android System WebView. Ask the hardware teammate to supply one configured, powered board and confirm which format it transmits. The app reads advertisements without pairing or changing firmware.
2. Turn on Bluetooth and Location. Open **BLE scanner → Discover nearby BLE**. Grant Nearby devices where requested and select precise location, which the aisle scanner uses. The discovery screen shows advertiser IDs and RSSI for 20 seconds. With only one team board powered, confirm which entry appears when it starts advertising.
3. Ask the hardware teammate for the confirmed board model, stable ID per zone, broadcast format, actual advertising interval, TX power and placement. If the boards are DFRobot TEL0168, the manufacturer's page lists several configurable formats. Use the actual configured format. [DFRobot TEL0168 guide](https://wiki.dfrobot.com/tel0168)
4. When four board IDs are confirmed, load the intended Clevart map and enter the IDs in **Aisle mapping**, A–D. Save the rules for the active map. The fifth board is a spare.
5. Start the trial scan and select **Open BLE trial panel**. Document the actual phone, permissions, format, interval, power, ID rules and placement. Press **Use latest** at the agreed capture point and enter the physical ground truth and measured distance/time. The phone scanner times out after three minutes per trial scan and stops if the app goes into the background. Start a fresh scan for subsequent batches as needed.

Discovery displays nearby identifiers temporarily on the phone. The app saves the four configured rules locally. The trial output contains readings from those known rules. See Android's permission reference for version-specific requirements. [Android Bluetooth permissions](https://developer.android.com/develop/connectivity/bluetooth/bt-permissions)

## Accepted mapping rules

| Rule | Expected value |
|---|---|
| `ibeacon:<uuid>:<major>:<minor>` | Full advertised UUID with decimal major and minor |
| `eddystone:<namespace>:<instance>` | Eddystone-UID with a 20-hex-character namespace and 12-hex-character instance |
| `manufacturer:<company>:<hex-prefix>` | Four-hex-character company ID followed by a stable prefix of the manufacturer payload, starting after the company ID |
| `service:<uuid>:<hex-prefix>` | Full service UUID or four-hex-character assigned ID plus a stable prefix of the service-data payload |
| `mac:<address>` | A confirmed fixed six-byte MAC address |

The logic rejects overlapping prefix rules within the same format. An advertisement that matches two different rules is ignored. A random or rotating address is unsuitable for a MAC rule. For custom data, verify the distinguishing payload bytes with the hardware teammate. The Discovery screen displays up to 28 bytes of each manufacturer/service field and the canonical format identifier when recognized.

## How the estimate works

The scanner keeps up to five recent readings per zone, expires readings after three seconds and uses median signal strength. The leading zone needs at least two packets, median RSSI at least −90 dBm, and a lead of at least 6 dB over the runner-up when one is present. It reports unavailable if those conditions fail. These are starting software thresholds to calibrate in the lab. They do not describe the board configuration or measured accuracy.

The foreground scanner scans locally, keeps packet time from Android, and sends the zone estimate to the same APK's BLE trial panel. The fixture-tested parser and estimator are in `BeaconIdentity.java` and `ZoneEstimator.java`. The UI exposes documents through Android's local file picker.

## Rebuild the APK

Use Bash on Linux, macOS or WSL with JDK 17+ (including `javac`), Node.js, Python 3, Android SDK Platform 35 and Build Tools 35.0.0. Set `ANDROID_SDK_ROOT` or `ANDROID_HOME`.

```bash
bash android/build-apk.sh
```

The script regenerates the included HTML, compiles the Android code, runs the JVM fixtures, and verifies `android/build/Clevart_Model_6.apk` with Android's APK signer tool. The local debug signing key stays under `android/build/`. Rebuilds use the developer's own debug key. This is a development APK.
