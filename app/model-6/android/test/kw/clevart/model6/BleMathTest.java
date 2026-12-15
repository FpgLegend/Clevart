package kw.clevart.model6;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

public final class BleMathTest {
    public static void main(String[] args) {
        parseAdvertisementsAndRules();
        distinguishZonesAndExpireSamples();
        System.out.println("Android JVM fixtures passed: advertisement parsing, ID rules, RSSI zone selection, expiry.");
    }

    private static void parseAdvertisementsAndRules() {
        Map<Integer,byte[]> manufacturer = new LinkedHashMap<>();
        manufacturer.put(0x004c, bytes("0215f00102030405060708090a0b0c0d0e0f01020304c5"));
        Map<UUID,byte[]> services = new LinkedHashMap<>();
        services.put(BeaconIdentity.EDDYSTONE_SERVICE, bytes("00f50102030405060708090a1011121314150000"));
        BeaconIdentity.Packet packet = new BeaconIdentity.Packet("B0:11:22:33:44:55",null,manufacturer,services);
        check(BeaconIdentity.parse("ibeacon:f0010203-0405-0607-0809-0a0b0c0d0e0f:258:772").matches(packet),"iBeacon UUID and big-endian numbers");
        check(!BeaconIdentity.parse("ibeacon:f0010203-0405-0607-0809-0a0b0c0d0e0f:258:773").matches(packet),"iBeacon minor mismatch");
        check(BeaconIdentity.parse("eddystone:0102030405060708090a:101112131415").matches(packet),"Eddystone UID");
        check(BeaconIdentity.parse("MAC:B0:11:22:33:44:55").matches(packet),"fixed address case normalization");
        check(BeaconIdentity.parse("manufacturer:004c:0215f0").matches(packet),"manufacturer prefix");
        check(BeaconIdentity.parse("service:feaa:00f5").matches(packet),"service prefix");
        check(BeaconIdentity.parse("service:FEAA:00").overlaps(BeaconIdentity.parse("service:0000feaa-0000-1000-8000-00805f9b34fb:00f5")),"overlap guard");
        check(!BeaconIdentity.parse("manufacturer:004c:0215a0").overlaps(BeaconIdentity.parse("manufacturer:004c:0215b0")),"distinct manufacturer rules");
        check(new BeaconIdentity.Packet("00:00:00:00:00:00",null,Collections.emptyMap(),Collections.emptyMap()).discoveryLines().size() == 1,"no false payload identifiers");
        for (String invalid : new String[]{"mac:random", "service:feaa:f", "ibeacon:f0010203-0405-0607-0809-0a0b0c0d0e0f:65536:0"}) {
            try { BeaconIdentity.parse(invalid); throw new AssertionError("Accepted malformed ID: " + invalid); }
            catch (IllegalArgumentException expected) { }
        }
    }

    private static void distinguishZonesAndExpireSamples() {
        ZoneEstimator estimator = new ZoneEstimator();
        estimator.add("A",100,-62);
        estimator.add("A",100,-40);
        check(estimator.estimate(100).zone == null,"duplicate sample cannot establish a zone");
        estimator.add("A",130,-60);
        estimator.add("A",140,-11);
        estimator.add("B",190,-69);
        ZoneEstimator.Estimate separated = estimator.estimate(200);
        check("A".equals(separated.zone),"select strongest separated zone by median");
        check(separated.signals.get(0).rssi == -60,"median excludes isolated outlier");
        check(separated.capturedElapsedMs == 190,"capture timestamp remains an actual packet time");
        estimator.add("B",230,-63);
        estimator.add("B",260,-64);
        check(estimator.estimate(280).zone == null,"near-equal signals do not force a zone");
        check(estimator.estimate(3260).signals.isEmpty(),"samples expire at the three-second boundary");
        estimator.add("C",3300,-94);
        estimator.add("C",3400,-92);
        check(estimator.estimate(3410).zone == null,"weak signals cannot support a zone");
        estimator.add("D",3460,-50);
        estimator.add("D",3500,-50);
        check("D".equals(estimator.estimate(3510).zone),"fresh strong samples recover the estimate");
    }

    private static byte[] bytes(String hex) {
        byte[] bytes = new byte[hex.length() / 2];
        for (int index = 0; index < bytes.length; index++) bytes[index] = (byte) Integer.parseInt(hex.substring(index * 2,index * 2 + 2),16);
        return bytes;
    }

    private static void check(boolean statement, String message) {
        if (!statement) throw new AssertionError(message);
    }
}
