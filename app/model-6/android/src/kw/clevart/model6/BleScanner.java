package kw.clevart.model6;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.os.ParcelUuid;
import android.util.SparseArray;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

final class BleScanner {
    private static final long DISCOVERY_MS = 20_000;
    private static final long TRIAL_MS = 180_000;
    private static final int MAX_DISCOVERED = 18;

    interface Listener {
        void onDisplay(String summary, String entries);
        void onObservation(JSONObject message);
    }

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Listener listener;
    private final LinkedHashMap<String,String> discovered = new LinkedHashMap<>();
    private BluetoothLeScanner scanner;
    private ScanCallback callback;
    private ZoneEstimator estimator;
    private String mapId;
    private Map<String,BeaconIdentity> mapping = Collections.emptyMap();
    private long endsAt;
    private long lastSentElapsed;
    private boolean lastWasValid;
    private int ambiguousFrames;
    private final Runnable publish = this::onTick;

    BleScanner(Listener listener) {
        this.listener = listener;
    }

    boolean running() {
        return callback != null;
    }

    void start(BluetoothAdapter adapter, String mapId, Map<String,BeaconIdentity> mapping) {
        stop("Previous scan stopped");
        scanner = adapter.getBluetoothLeScanner();
        if (scanner == null) {
            listener.onDisplay("Enable Bluetooth to access the BLE scanner.", "");
            return;
        }
        this.mapId = mapId;
        this.mapping = mapping;
        estimator = new ZoneEstimator();
        discovered.clear();
        ambiguousFrames = 0;
        lastSentElapsed = -1;
        lastWasValid = false;
        endsAt = SystemClock.elapsedRealtime() + (mapId == null ? DISCOVERY_MS : TRIAL_MS);
        callback = new ScanCallback() {
            @Override public void onScanResult(int callbackType, ScanResult result) {
                handler.post(() -> { if (BleScanner.this.callback == this) process(result); });
            }

            @Override public void onBatchScanResults(List<ScanResult> results) {
                handler.post(() -> {
                    if (BleScanner.this.callback == this) for (ScanResult result : results) process(result);
                });
            }

            @Override public void onScanFailed(int errorCode) {
                handler.post(() -> {
                    if (BleScanner.this.callback == this) stop("Android could not start scanning (code " + errorCode + ").");
                });
            }
        };
        ScanSettings.Builder settings = new ScanSettings.Builder()
                .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).setReportDelay(0);
        if (adapter.isLeExtendedAdvertisingSupported()) settings.setLegacy(false);
        try {
            scanner.startScan(null, settings.build(), callback);
        } catch (IllegalStateException | SecurityException error) {
            stop("Scanner could not start. Check Bluetooth and app permissions.");
            return;
        }
        onTick();
    }

    void stop(String reason) {
        if (callback == null) return;
        handler.removeCallbacks(publish);
        ScanCallback active = callback;
        callback = null;
        try {
            scanner.stopScan(active);
        } catch (IllegalStateException | SecurityException ignored) {
            // The device can revoke scanning access while the app is open.
        }
        if (mapId != null) emit(null, SystemClock.elapsedRealtime(), Collections.emptyList(), reason);
        listener.onDisplay(reason, mapId == null ? discoveryText() : "");
        scanner = null;
        mapId = null;
    }

    private void process(ScanResult result) {
        ScanRecord record = result.getScanRecord();
        long now = SystemClock.elapsedRealtime();
        long captured = result.getTimestampNanos() / 1_000_000;
        if (record == null || captured > now || now - captured >= ZoneEstimator.WINDOW_MS) return;
        Map<Integer, byte[]> manufacturers = new LinkedHashMap<>();
        SparseArray<byte[]> bytes = record.getManufacturerSpecificData();
        for (int i = 0; bytes != null && i < bytes.size(); i++) {
            manufacturers.put(bytes.keyAt(i),bytes.valueAt(i));
        }
        Map<UUID,byte[]> services = new LinkedHashMap<>();
        Map<ParcelUuid,byte[]> rawServices = record.getServiceData();
        if (rawServices != null) rawServices.forEach((key,value) -> services.put(key.getUuid(),value));
        BeaconIdentity.Packet packet;
        try {
            packet = new BeaconIdentity.Packet(result.getDevice().getAddress(),record.getDeviceName(),manufacturers,services);
        } catch (SecurityException denied) {
            stop("Nearby devices access was revoked.");
            return;
        }
        if (mapId == null) {
            String key = packet.address;
            discovered.remove(key);
            String name = packet.name == null ? "BLE advertiser" : packet.name.replace('\n',' ').replace('\r',' ');
            discovered.put(key,name + " · " + result.getRssi() + " dBm\n" + String.join("\n",packet.discoveryLines()));
            if (discovered.size() > MAX_DISCOVERED) discovered.remove(discovered.keySet().iterator().next());
            return;
        }
        String match = null;
        for (Map.Entry<String,BeaconIdentity> entry : mapping.entrySet()) {
            if (!entry.getValue().matches(packet)) continue;
            if (match != null) {
                ambiguousFrames++;
                return;
            }
            match = entry.getKey();
        }
        if (match != null) estimator.add(match, captured, result.getRssi());
    }

    private String discoveryText() {
        return discovered.isEmpty() ? "No advertisements received yet." : String.join("\n\n", discovered.values());
    }

    private void onTick() {
        long now = SystemClock.elapsedRealtime();
        if (now >= endsAt) {
            stop("Scan finished. Start a new scan to continue.");
            return;
        }
        long remaining = (endsAt - now + 999) / 1000;
        if (mapId == null) {
            listener.onDisplay("Discovery running · " + remaining + " s",discoveryText());
        } else {
            ZoneEstimator.Estimate estimate = estimator.estimate(now);
            long captured = estimate.zone == null ? now : estimate.capturedElapsedMs;
            if (captured > lastSentElapsed && (estimate.zone != null || lastWasValid || lastSentElapsed < 0 || !estimate.signals.isEmpty())) {
                emit(estimate.zone,captured,estimate.signals,estimate.status);
                lastSentElapsed = captured;
                lastWasValid = estimate.zone != null;
            }
            StringBuilder detail = new StringBuilder("Map: ").append(mapId);
            for (ZoneEstimator.Signal signal : estimate.signals) {
                detail.append(String.format(Locale.ROOT,"\n%s: %.1f dBm · %d packet(s)",signal.zone,signal.rssi,signal.count));
            }
            if (ambiguousFrames > 0) detail.append("\nIgnored advertisements matching two zones: ").append(ambiguousFrames);
            listener.onDisplay(estimate.status + " · " + remaining + " s", detail.toString());
        }
        handler.postDelayed(publish,1000);
    }

    private void emit(String zone, long capturedElapsed, List<ZoneEstimator.Signal> signals, String reason) {
        if (mapId == null) return;
        long capturedEpoch = System.currentTimeMillis() - Math.max(0, SystemClock.elapsedRealtime() - capturedElapsed);
        try {
            JSONArray readings = new JSONArray();
            for (ZoneEstimator.Signal signal : signals) {
                readings.put(new JSONObject().put("identifier",mapping.get(signal.zone).value).put("rssiDbm",signal.rssi));
            }
            listener.onObservation(new JSONObject().put("mapId",mapId).put("zoneId",zone == null ? JSONObject.NULL : zone)
                    .put("observedAtMs",capturedEpoch).put("valid",zone != null).put("readings",readings).put("status",reason));
        } catch (JSONException error) {
            listener.onDisplay("Could not serialize the scanner estimate.", "");
        }
    }
}
