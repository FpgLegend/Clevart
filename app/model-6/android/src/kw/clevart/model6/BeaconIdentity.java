package kw.clevart.model6;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

final class BeaconIdentity {
    static final int APPLE_COMPANY_ID = 0x004c;
    static final UUID EDDYSTONE_SERVICE = UUID.fromString("0000feaa-0000-1000-8000-00805f9b34fb");

    private final String kind;
    private final String discriminator;
    private final String prefix;
    final String value;

    private BeaconIdentity(String kind, String discriminator, String prefix, String value) {
        this.kind = kind;
        this.discriminator = discriminator;
        this.prefix = prefix;
        this.value = value;
    }

    static BeaconIdentity parse(String input) {
        String rule = input.trim().toLowerCase(Locale.ROOT);
        String[] fields = rule.split(":", -1);
        if (rule.matches("mac:(?:[0-9a-f]{2}:){5}[0-9a-f]{2}")) {
            return new BeaconIdentity("mac", "", "", rule);
        }
        if (fields.length == 4 && "ibeacon".equals(fields[0])) {
            String uuid = fullUuid(fields[1]).toString();
            int major = unsignedShort(fields[2]);
            int minor = unsignedShort(fields[3]);
            return new BeaconIdentity("ibeacon", "", "", "ibeacon:" + uuid + ":" + major + ":" + minor);
        }
        if (rule.matches("eddystone:[0-9a-f]{20}:[0-9a-f]{12}")) {
            return new BeaconIdentity("eddystone", "", "", rule);
        }
        if (fields.length == 3 && fields[2].matches("(?:[0-9a-f]{2}){1,28}")) {
            if ("manufacturer".equals(fields[0]) && fields[1].matches("[0-9a-f]{4}")) {
                return new BeaconIdentity(fields[0], fields[1], fields[2], rule);
            }
            if ("service".equals(fields[0])) {
                String uuid = fields[1].matches("[0-9a-f]{4}")
                        ? "0000" + fields[1] + "-0000-1000-8000-00805f9b34fb"
                        : fullUuid(fields[1]).toString();
                return new BeaconIdentity(fields[0], uuid, fields[2], "service:" + uuid + ":" + fields[2]);
            }
        }
        throw new IllegalArgumentException("Enter a matching rule in one of the displayed formats.");
    }

    private static UUID fullUuid(String value) {
        if (!value.matches("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")) {
            throw new IllegalArgumentException("Enter the full UUID.");
        }
        return UUID.fromString(value);
    }

    private static int unsignedShort(String value) {
        if (!value.matches("[0-9]{1,5}") || Integer.parseInt(value) > 65535) {
            throw new IllegalArgumentException("Use 0–65535 for iBeacon major and minor.");
        }
        return Integer.parseInt(value);
    }

    boolean overlaps(BeaconIdentity other) {
        if (value.equals(other.value)) return true;
        return kind.equals(other.kind) && !discriminator.isEmpty() && discriminator.equals(other.discriminator)
                && (prefix.startsWith(other.prefix) || other.prefix.startsWith(prefix));
    }

    boolean matches(Packet packet) {
        switch (kind) {
            case "mac": return value.equals("mac:" + packet.address);
            case "ibeacon": return value.equals(iBeacon(packet.manufacturers.get(APPLE_COMPANY_ID)));
            case "eddystone": return value.equals(eddystoneUid(packet.services.get(EDDYSTONE_SERVICE)));
            case "manufacturer":
                return startsWith(packet.manufacturers.get(Integer.parseInt(discriminator, 16)));
            case "service": return startsWith(packet.services.get(UUID.fromString(discriminator)));
            default: return false;
        }
    }

    private boolean startsWith(byte[] payload) {
        return payload != null && hex(payload, 0, payload.length).startsWith(prefix);
    }

    static String hex(byte[] payload, int from, int to) {
        char[] digits = "0123456789abcdef".toCharArray();
        StringBuilder text = new StringBuilder((to - from) * 2);
        for (int i = from; i < to; i++) {
            int value = payload[i] & 255;
            text.append(digits[value >>> 4]).append(digits[value & 15]);
        }
        return text.toString();
    }

    private static String iBeacon(byte[] payload) {
        if (payload == null || payload.length < 23 || payload[0] != 2 || payload[1] != 0x15) return "";
        String uuid = hex(payload,2,6) + "-" + hex(payload,6,8) + "-" + hex(payload,8,10)
                + "-" + hex(payload,10,12) + "-" + hex(payload,12,18);
        int major = (payload[18] & 255) * 256 + (payload[19] & 255);
        int minor = (payload[20] & 255) * 256 + (payload[21] & 255);
        return "ibeacon:" + uuid + ":" + major + ":" + minor;
    }

    private static String eddystoneUid(byte[] payload) {
        if (payload == null || payload.length < 18 || payload[0] != 0) return "";
        return "eddystone:" + hex(payload,2,12) + ":" + hex(payload,12,18);
    }

    static final class Packet {
        final String address;
        final String name;
        final Map<Integer,byte[]> manufacturers;
        final Map<UUID,byte[]> services;

        Packet(String address, String name, Map<Integer,byte[]> manufacturers, Map<UUID,byte[]> services) {
            this.address = address.toLowerCase(Locale.ROOT);
            this.name = name;
            this.manufacturers = manufacturers;
            this.services = services;
        }

        List<String> discoveryLines() {
            List<String> lines = new ArrayList<>();
            String ibeacon = iBeacon(manufacturers.get(APPLE_COMPANY_ID));
            String eddystone = eddystoneUid(services.get(EDDYSTONE_SERVICE));
            if (!ibeacon.isEmpty()) lines.add(ibeacon);
            if (!eddystone.isEmpty()) lines.add(eddystone);
            lines.add("mac:" + address);
            for (Map.Entry<Integer,byte[]> entry : manufacturers.entrySet()) {
                byte[] bytes = entry.getValue();
                if (bytes != null && bytes.length > 0) lines.add(String.format(Locale.ROOT,"manufacturer:%04x:%s",
                        entry.getKey(), hex(bytes,0,Math.min(bytes.length,28))));
            }
            for (Map.Entry<UUID,byte[]> entry : services.entrySet()) {
                byte[] bytes = entry.getValue();
                if (bytes != null && bytes.length > 0) lines.add("service:" + entry.getKey() + ":" + hex(bytes,0,Math.min(bytes.length,28)));
            }
            return lines;
        }
    }
}
