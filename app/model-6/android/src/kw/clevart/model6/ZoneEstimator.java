package kw.clevart.model6;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class ZoneEstimator {
    static final long WINDOW_MS = 3000;
    static final int MAX_SAMPLES = 5;
    static final int MIN_SAMPLES = 2;
    static final int MIN_RSSI = -90;
    static final int MIN_MARGIN_DB = 6;

    private final Map<String,Deque<Reading>> zones = new LinkedHashMap<>();

    ZoneEstimator() {
        for (String zone : new String[]{"A","B","C","D"}) zones.put(zone,new ArrayDeque<>());
    }

    void add(String zone, long capturedElapsedMs, int rssi) {
        Deque<Reading> readings = zones.get(zone);
        if (readings == null || rssi < -130 || rssi > 0 || capturedElapsedMs < 0) return;
        if (!readings.isEmpty() && capturedElapsedMs <= readings.getLast().elapsedMs) return;
        readings.addLast(new Reading(capturedElapsedMs,rssi));
        if (readings.size() > MAX_SAMPLES) readings.removeFirst();
    }

    Estimate estimate(long nowElapsedMs) {
        List<Signal> signals = new ArrayList<>();
        long latest = 0;
        for (Map.Entry<String,Deque<Reading>> entry : zones.entrySet()) {
            Deque<Reading> readings = entry.getValue();
            while (!readings.isEmpty() && nowElapsedMs - readings.getFirst().elapsedMs >= WINDOW_MS) {
                readings.removeFirst();
            }
            if (readings.isEmpty()) continue;
            List<Integer> values = new ArrayList<>();
            for (Reading reading : readings) {
                if (reading.elapsedMs > nowElapsedMs) continue;
                values.add(reading.rssi);
                latest = Math.max(latest,reading.elapsedMs);
            }
            if (values.isEmpty()) continue;
            Collections.sort(values);
            int n = values.size();
            double median = (values.get((n - 1) / 2) + values.get(n / 2)) / 2.0;
            signals.add(new Signal(entry.getKey(), median, n));
        }
        signals.sort(Comparator.comparingDouble((Signal signal) -> signal.rssi).reversed());
        if (signals.isEmpty()) return new Estimate(null, nowElapsedMs, signals, "No recent mapped advertisements");
        Signal strongest = signals.get(0);
        if (strongest.count < MIN_SAMPLES) return new Estimate(null, latest, signals, "Waiting for a second packet");
        if (strongest.rssi < MIN_RSSI) return new Estimate(null, latest, signals, "Mapped signal is too weak");
        if (signals.size() > 1 && strongest.rssi - signals.get(1).rssi < MIN_MARGIN_DB) {
            return new Estimate(null, latest, signals, "Two aisles are too close in signal strength");
        }
        return new Estimate(strongest.zone, latest, signals, "Estimated aisle " + strongest.zone);
    }

    private static final class Reading {
        final long elapsedMs;
        final int rssi;

        Reading(long elapsedMs, int rssi) {
            this.elapsedMs = elapsedMs;
            this.rssi = rssi;
        }
    }

    static final class Signal {
        final String zone;
        final double rssi;
        final int count;

        Signal(String zone, double rssi, int count) {
            this.zone = zone;
            this.rssi = rssi;
            this.count = count;
        }
    }

    static final class Estimate {
        final String zone;
        final long capturedElapsedMs;
        final List<Signal> signals;
        final String status;

        Estimate(String zone, long capturedElapsedMs, List<Signal> signals, String status) {
            this.zone = zone;
            this.capturedElapsedMs = capturedElapsedMs;
            this.signals = signals;
            this.status = status;
        }
    }
}
