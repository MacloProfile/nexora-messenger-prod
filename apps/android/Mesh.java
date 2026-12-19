package dev.maclo.messenger;

import java.io.*;
import java.util.*;
import java.util.concurrent.TimeUnit;

/** Routing independent of Android. A request can only name a rendezvous slot. */
final class Mesh {
    static final int HOPS = 6, MAX_BYTES = 12 * 1024;
    private static final int MAGIC = 0x4d424c31; // MBL1
    private final Map<UUID, Long> seen = new LinkedHashMap<>();
    private final Deque<Long> arrivals = new ArrayDeque<>();

    static final class Request {
        final UUID id;
        final byte[] slot;
        final int remaining;

        Request(UUID id, byte[] slot, int remaining) throws IOException {
            if (slot.length != 32 || remaining < 1 || remaining > HOPS) throw new IOException();
            this.id = id;
            this.slot = slot.clone();
            this.remaining = remaining;
        }

        static Request read(InputStream stream) throws IOException {
            DataInputStream in = new DataInputStream(stream);
            if (in.readInt() != MAGIC) throw new IOException();
            int ttl = in.readUnsignedByte();
            UUID id = new UUID(in.readLong(), in.readLong());
            byte[] slot = new byte[32];
            in.readFully(slot);
            return new Request(id, slot, ttl);
        }

        void write(OutputStream stream) throws IOException {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream(53);
            DataOutputStream out = new DataOutputStream(bytes);
            out.writeInt(MAGIC);
            out.writeByte(remaining);
            out.writeLong(id.getMostSignificantBits());
            out.writeLong(id.getLeastSignificantBits());
            out.write(slot);
            stream.write(bytes.toByteArray());
            stream.flush();
        }
    }

    interface Routes<T> {
        T internet(byte[] slot) throws IOException;
        List<String> neighbors();
        T send(String neighbor, Request next) throws IOException;
    }

    // IDs exist in memory only. Limit new incoming attempts independently of local sends.
    private synchronized boolean admit(UUID id, boolean incoming) {
        long now = System.nanoTime();
        long minute = TimeUnit.MINUTES.toNanos(1);
        seen.values().removeIf(t -> now - t > 2 * minute);
        while (!arrivals.isEmpty() && now - arrivals.peekFirst() > minute) arrivals.removeFirst();
        if (seen.containsKey(id) || seen.size() >= 128) return false;
        if (incoming) {
            if (arrivals.size() >= 24) return false;
            arrivals.addLast(now);
        }
        seen.put(id, now);
        return true;
    }

    <T> T find(Request req, String previous, Routes<T> routes) throws IOException {
        boolean incoming = previous != null;
        if (!admit(req.id, incoming)) return null;
        if (incoming) {
            try {
                T gateway = routes.internet(req.slot);
                if (gateway != null) return gateway;
            } catch (IOException unavailable) { /* Another phone might have connectivity. */ }
            if (req.remaining == 1) return null;
        }
        Request next = new Request(req.id, req.slot, req.remaining - (incoming ? 1 : 0));
        int attempts = 0;
        for (String neighbor : routes.neighbors()) {
            if (neighbor.equals(previous)) continue;
            if (++attempts > 3) break;
            try {
                T link = routes.send(neighbor, next);
                if (link != null) return link;
            } catch (IOException lost) { /* Out of range. */ }
        }
        return null;
    }

    static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] buffer = new byte[1024];
        int left = MAX_BYTES;
        while (true) {
            int n = in.read(buffer);
            if (n < 0) return;
            if (n > left) throw new IOException();
            left -= n;
            out.write(buffer, 0, n);
            out.flush();
        }
    }
}
