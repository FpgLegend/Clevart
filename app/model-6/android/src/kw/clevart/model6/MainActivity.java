package kw.clevart.model6;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

public final class MainActivity extends Activity implements BleScanner.Listener {
    private static final String LOCAL_APP = "file:///android_asset/index.html";
    private static final String[] ZONES = {"A","B","C","D"};
    private static final int PERMISSION_REQUEST = 41;
    private static final int CHOOSE_FILE = 42;
    private static final int SAVE_FILE = 43;
    private static final int MAX_EXPORT = 16 * 1024 * 1024;
    private static final int INK = Color.rgb(36,43,74);

    private final Map<String,EditText> ids = new LinkedHashMap<>();
    private WebView web;
    private ScrollView scannerScreen;
    private TextView mapLabel;
    private TextView scannerStatus;
    private TextView scannerEntries;
    private Button scannerToggle;
    private Button discoverButton;
    private Button trialButton;
    private Button stopButton;
    private Button saveButton;
    private SharedPreferences config;
    private BleScanner scanner;
    private ScanMode pendingPermission;
    private boolean foreground;
    private ValueCallback<Uri[]> chooseFile;
    private byte[] pendingExport;

    private enum ScanMode { DISCOVERY, TRIAL }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        config = getSharedPreferences("clevart-beacon-map",MODE_PRIVATE);
        scanner = new BleScanner(this);

        LinearLayout root = vertical();
        root.setBackgroundColor(Color.rgb(247,247,251));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, windowInsets) -> {
                Insets inset = windowInsets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(inset.left,inset.top,inset.right,inset.bottom);
                return windowInsets;
            });
        }
        LinearLayout bar = new LinearLayout(this);
        bar.setPadding(dp(13),dp(2),dp(6),dp(2));
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(INK);
        TextView title = text("Clevart · Android",16);
        title.setTextColor(Color.WHITE);
        title.setTypeface(null,Typeface.BOLD);
        bar.addView(title,new LinearLayout.LayoutParams(0,-2,1));
        scannerToggle = button("BLE scanner",() -> showScanner(scannerScreen.getVisibility() != View.VISIBLE));
        bar.addView(scannerToggle);
        root.addView(bar);

        FrameLayout screen = new FrameLayout(this);
        web = createWebView();
        scannerScreen = createScannerScreen();
        screen.addView(web,new FrameLayout.LayoutParams(-1,-1));
        screen.addView(scannerScreen,new FrameLayout.LayoutParams(-1,-1));
        scannerScreen.setVisibility(View.GONE);
        root.addView(screen,new LinearLayout.LayoutParams(-1,0,1));
        setContentView(root);
        web.loadUrl(LOCAL_APP);
    }

    private WebView createWebView() {
        WebView browser = new WebView(this);
        WebSettings settings = browser.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setTextZoom(100);
        browser.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !LOCAL_APP.equals(request.getUrl().toString());
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (scannerScreen.getVisibility() == View.VISIBLE) refreshMapLabel();
            }
        });
        // Only the bundled asset can invoke the narrow local file-save bridge.
        browser.addJavascriptInterface(new LocalFiles(),"ClevartFiles");
        browser.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chooseFile != null) chooseFile.onReceiveValue(null);
                chooseFile = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {
                    startActivityForResult(intent,CHOOSE_FILE);
                } catch (RuntimeException error) {
                    chooseFile = null;
                    callback.onReceiveValue(null);
                    toast("No document picker is available.");
                }
                return true;
            }
        });
        return browser;
    }

    private ScrollView createScannerScreen() {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setClickable(true);
        scroll.setBackgroundColor(Color.rgb(247,247,251));
        LinearLayout content = vertical();
        content.setPadding(dp(17),dp(15),dp(17),dp(24));
        scroll.addView(content);
        heading(content,"BLE scanner",24);
        content.addView(text("Use discovery to identify configured, powered beacons. The trial estimates aisles from the four saved rules.",15));

        heading(content,"Discovery",18);
        discoverButton = button("Discover nearby BLE",() -> requestScan(ScanMode.DISCOVERY));
        content.addView(discoverButton);
        scannerStatus = text("Scanner idle",15);
        scannerStatus.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        content.addView(scannerStatus);
        stopButton = button("Stop scan",() -> scanner.stop("Scan stopped."));
        stopButton.setEnabled(false);
        content.addView(stopButton);
        scannerEntries = text("",13);
        scannerEntries.setTypeface(Typeface.MONOSPACE);
        scannerEntries.setTextIsSelectable(true);
        content.addView(scannerEntries);

        heading(content,"Aisle mapping",18);
        mapLabel = text("Loading active store map…",14);
        content.addView(mapLabel);
        content.addView(text("Use an ID from discovery. Only use mac: if the address stays fixed. For a custom format, confirm the stable payload prefix.",14));
        TextView formats = text("ibeacon:<uuid>:<major>:<minor>\neddystone:<namespace>:<instance>\nmanufacturer:<company hex>:<payload prefix hex>\nservice:<uuid>:<payload prefix hex>\nmac:00:11:22:33:44:55",12);
        formats.setTypeface(Typeface.MONOSPACE);
        content.addView(formats);
        for (String zone : ZONES) {
            EditText input = new EditText(this);
            TextView label = text("Aisle " + zone,14);
            input.setId(View.generateViewId());
            label.setLabelFor(input.getId());
            input.setText(config.getString(zone,""));
            input.setHint("Beacon identifier");
            input.setSingleLine(true);
            input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
            input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
            ids.put(zone,input);
            content.addView(label);
            content.addView(input,new LinearLayout.LayoutParams(-1,-2));
        }
        saveButton = button("Save mapping for active map",this::saveMapping);
        trialButton = button("Start trial scan",() -> requestScan(ScanMode.TRIAL));
        content.addView(saveButton);
        content.addView(trialButton);
        content.addView(button("Open BLE trial panel",() -> {
            showScanner(false);
            web.evaluateJavascript("window.ClevartModel6?.openBleTrial() ?? false",result -> {
                if (!"true".equals(result)) toast("Open the BLE trial panel after the app or software run is ready.");
            });
        }));
        content.addView(text("Trial scans stop after three minutes or when Clevart goes into the background. The estimate is recorded in the separate BLE trial panel.",13));
        return scroll;
    }

    private void showScanner(boolean visible) {
        scannerScreen.setVisibility(visible ? View.VISIBLE : View.GONE);
        // Keep the WebView attached and visible under the scanner so the trial receiver remains active.
        web.setImportantForAccessibility(visible ? View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
                : View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        scannerToggle.setText(visible ? "Back to Clevart" : "BLE scanner");
        if (visible) refreshMapLabel();
    }

    private void getMapId(Consumer<String> callback) {
        web.evaluateJavascript("window.ClevartModel6?.getDatasetInfo().mapId ?? null",raw -> {
            try {
                Object value = new JSONArray("[" + raw + "]").get(0);
                callback.accept(value instanceof String ? (String)value : null);
            } catch (JSONException error) {
                toast("The store map is still loading.");
            }
        });
    }

    private void refreshMapLabel() {
        getMapId(map -> mapLabel.setText(map == null ? "Loading active store map…" : "Active map: " + map
                + "\nSaved mapping: " + config.getString("mapId","none")));
    }

    private Map<String,BeaconIdentity> mapping(boolean fromFields) {
        Map<String,BeaconIdentity> rules = new LinkedHashMap<>();
        for (String zone : ZONES) {
            String value = fromFields ? ids.get(zone).getText().toString() : config.getString(zone,"");
            BeaconIdentity identity;
            try {
                identity = BeaconIdentity.parse(value);
            } catch (IllegalArgumentException error) {
                throw new IllegalArgumentException("Aisle " + zone + ". " + error.getMessage());
            }
            for (BeaconIdentity rule : rules.values()) {
                if (identity.overlaps(rule)) throw new IllegalArgumentException("Use four distinct, non-overlapping rules.");
            }
            rules.put(zone,identity);
        }
        return rules;
    }

    private void saveMapping() {
        try {
            Map<String,BeaconIdentity> rules = mapping(true);
            getMapId(map -> {
                if (map == null) { toast("Open an active map before saving rules."); return; }
                SharedPreferences.Editor edit = config.edit().putString("mapId",map);
                rules.forEach((zone,identity) -> {
                    edit.putString(zone,identity.value);
                    ids.get(zone).setText(identity.value);
                });
                edit.apply();
                refreshMapLabel();
                toast("Saved four aisle rules for " + map);
            });
        } catch (IllegalArgumentException error) {
            onDisplay(error.getMessage(),"");
        }
    }

    private List<String> missingPermissions() {
        List<String> missing = new ArrayList<>();
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            // Android 12 presents precise/approximate when both location permissions are requested.
            missing.add(Manifest.permission.ACCESS_COARSE_LOCATION);
            missing.add(Manifest.permission.ACCESS_FINE_LOCATION);
        }
        if (Build.VERSION.SDK_INT >= 31) {
            if (checkSelfPermission(Manifest.permission.BLUETOOTH_SCAN) != PackageManager.PERMISSION_GRANTED)
                missing.add(Manifest.permission.BLUETOOTH_SCAN);
            if (checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED)
                missing.add(Manifest.permission.BLUETOOTH_CONNECT);
        }
        return missing;
    }

    private void requestScan(ScanMode mode) {
        if (scanner.running()) return;
        List<String> missing = missingPermissions();
        if (missing.isEmpty()) {
            launchScan(mode);
        } else {
            pendingPermission = mode;
            requestPermissions(missing.toArray(new String[0]),PERMISSION_REQUEST);
        }
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(request,permissions,grants);
        if (request != PERMISSION_REQUEST) return;
        if (!missingPermissions().isEmpty()) {
            pendingPermission = null;
            onDisplay("Allow Nearby devices and precise location in App info to run the scanner.","");
            return;
        }
        runPendingScan();
    }

    private void runPendingScan() {
        if (!foreground || pendingPermission == null || !missingPermissions().isEmpty()) return;
        ScanMode mode = pendingPermission;
        pendingPermission = null;
        if (scannerScreen.getVisibility() == View.VISIBLE) launchScan(mode);
    }

    private void launchScan(ScanMode mode) {
        BluetoothManager bluetooth = getSystemService(BluetoothManager.class);
        BluetoothAdapter adapter = bluetooth == null ? null : bluetooth.getAdapter();
        try {
            if (adapter == null || !getPackageManager().hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)) {
                onDisplay("This device does not have BLE scanning hardware.","");
                return;
            }
            if (!adapter.isEnabled()) {
                onDisplay("Turn Bluetooth on in Android settings and try again.","");
                return;
            }
            LocationManager location = getSystemService(LocationManager.class);
            if (location == null || (Build.VERSION.SDK_INT >= 28 ? !location.isLocationEnabled()
                    : !location.isProviderEnabled(LocationManager.GPS_PROVIDER) && !location.isProviderEnabled(LocationManager.NETWORK_PROVIDER))) {
                onDisplay("Turn Location on in Android settings and try again.","");
                return;
            }
            if (mode == ScanMode.DISCOVERY) {
                scanner.start(adapter,null,new LinkedHashMap<>());
                return;
            }
            getMapId(map -> {
                if (!foreground || scannerScreen.getVisibility() != View.VISIBLE || scanner.running()) return;
                if (map == null || !map.equals(config.getString("mapId",null))) {
                    onDisplay("Save a mapping for the active store map first.","");
                    return;
                }
                try {
                    Map<String,BeaconIdentity> rules = mapping(false);
                    if (!fieldsMatchSaved(rules)) {
                        onDisplay("Save the edited aisle rules before starting.","");
                        return;
                    }
                    scanner.start(adapter,map,rules);
                } catch (IllegalArgumentException | SecurityException error) {
                    onDisplay("Check the saved aisle rules and Bluetooth permissions. " + error.getMessage(),"");
                }
            });
        } catch (SecurityException error) {
            onDisplay("Bluetooth access was denied. Check permissions in App info.","");
        }
    }

    private boolean fieldsMatchSaved(Map<String,BeaconIdentity> saved) {
        for (Map.Entry<String,BeaconIdentity> entry : saved.entrySet()) {
            if (!entry.getValue().value.equals(BeaconIdentity.parse(ids.get(entry.getKey()).getText().toString()).value)) return false;
        }
        return true;
    }

    @Override public void onDisplay(String summary, String entries) {
        scannerStatus.setText(summary);
        if (!scannerEntries.getText().toString().equals(entries)) scannerEntries.setText(entries);
        boolean running = scanner.running();
        discoverButton.setEnabled(!running);
        trialButton.setEnabled(!running);
        saveButton.setEnabled(!running);
        stopButton.setEnabled(running);
        for (EditText input : ids.values()) input.setEnabled(!running);
    }

    @Override public void onObservation(JSONObject message) {
        String value = JSONObject.quote(message.toString());
        web.evaluateJavascript("(function(payload){const app=window.ClevartModel6;"
                + "if(app&&app.getDatasetInfo().mapId===payload.mapId)app.receiveBleObservation(payload);})(JSON.parse("
                + value + "))",null);
    }

    @Override public void onResume() {
        super.onResume();
        foreground = true;
        runPendingScan();
    }

    @Override public void onPause() {
        foreground = false;
        scanner.stop("Scan stopped while Clevart was in the background.");
        super.onPause();
    }

    @Override public void onBackPressed() {
        if (scannerScreen.getVisibility() == View.VISIBLE) showScanner(false);
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (chooseFile != null) chooseFile.onReceiveValue(null);
        web.removeJavascriptInterface("ClevartFiles");
        web.destroy();
        super.onDestroy();
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if (request == CHOOSE_FILE && chooseFile != null) {
            Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            chooseFile.onReceiveValue(uri != null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null);
            chooseFile = null;
        }
        if (request == SAVE_FILE && pendingExport != null) {
            byte[] bytes = pendingExport;
            pendingExport = null;
            Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            if (uri != null && "content".equals(uri.getScheme())) {
                new Thread(() -> writeExport(uri,bytes),"Clevart export").start();
            }
        }
    }

    private void writeExport(Uri uri, byte[] bytes) {
        try (OutputStream stream = getContentResolver().openOutputStream(uri,"wt")) {
            if (stream == null) throw new IOException("Document stream unavailable");
            stream.write(bytes);
            runOnUiThread(() -> toast("File saved."));
        } catch (IOException | SecurityException error) {
            runOnUiThread(() -> toast("Could not save the file."));
        }
    }

    public final class LocalFiles {
        @JavascriptInterface public void save(String name, String mime, String content) {
            if (name == null || !name.matches("[A-Za-z0-9_-]{1,110}\\.(json|csv|html)") ||
                    (!"application/json".equals(mime) && !"text/csv".equals(mime) && !"text/html".equals(mime))) return;
            if (content == null || content.length() > MAX_EXPORT) { runOnUiThread(() -> toast("File is too large.")); return; }
            byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
            runOnUiThread(() -> {
                if (pendingExport != null) { toast("Finish the current save first."); return; }
                if (bytes.length > MAX_EXPORT) { toast("File is too large."); return; }
                pendingExport = bytes;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(mime).putExtra(Intent.EXTRA_TITLE,name);
                try {
                    startActivityForResult(intent,SAVE_FILE);
                } catch (RuntimeException error) {
                    pendingExport = null;
                    toast("No document picker is available.");
                }
            });
        }
    }

    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }

    private LinearLayout vertical() {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.VERTICAL);
        return row;
    }

    private TextView text(String value, int size) {
        TextView label = new TextView(this);
        label.setText(value);
        label.setTextSize(size);
        label.setTextColor(INK);
        label.setPadding(0,dp(3),0,dp(3));
        return label;
    }

    private void heading(LinearLayout parent, String value, int size) {
        TextView label = text(value,size);
        label.setTypeface(null,Typeface.BOLD);
        parent.addView(label);
    }

    private Button button(String label, Runnable action) {
        Button button = new Button(this);
        button.setText(label);
        button.setAllCaps(false);
        button.setOnClickListener(view -> action.run());
        return button;
    }

    private void toast(String message) {
        Toast.makeText(this,message,Toast.LENGTH_SHORT).show();
    }
}
