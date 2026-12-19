package dev.maclo.messenger;

import java.io.*;
import java.util.*;

public final class MeshTest {
    private static final byte[] SLOT = new byte[32];
    private static class Phone implements Mesh.Routes<String> {
        final String name;
        final Mesh mesh = new Mesh();
        final Map<String,Phone> nearby = new LinkedHashMap<>();
        boolean online;
        int visits;

        Phone(String name) { this.name = name; }
        public List<String> neighbors() { return new ArrayList<>(nearby.keySet()); }
        public String internet(byte[] slot) throws IOException {
            visits++;
            assert Arrays.equals(SLOT, slot);
            if (!online) throw new IOException();
            return name;
        }
        public String send(String next, Mesh.Request request) throws IOException {
            ByteArrayOutputStream radio = new ByteArrayOutputStream();
            request.write(radio);
            assert radio.size() == 53;
            Phone other = nearby.get(next);
            Mesh.Request received = Mesh.Request.read(new ByteArrayInputStream(radio.toByteArray()));
            String result = other.mesh.find(received, name, other);
            return result == null ? null : name + "/" + result;
        }
        void link(Phone peer) {
            nearby.put(peer.name, peer);
            peer.nearby.put(name, this);
        }
    }

    public static void main(String[] args) throws Exception {
        new Random(1).nextBytes(SLOT);
        Phone a = new Phone("sender"), b = new Phone("street"), c = new Phone("park");
        Phone d = new Phone("wifi");
        a.link(b);
        b.link(c);
        c.link(a);
        c.link(d);
        Mesh.Request lost = new Mesh.Request(UUID.randomUUID(), SLOT, Mesh.HOPS);
        assert a.mesh.find(lost, null, a) == null;
        assert a.visits == 0 && b.visits == 1 && c.visits == 1 && d.visits == 1;
        d.online = true;
        assert a.mesh.find(lost, null, a) == null;
        Mesh.Request retry = new Mesh.Request(UUID.randomUUID(), SLOT, Mesh.HOPS);
        assert "sender/street/park/wifi".equals(a.mesh.find(retry, null, a));
        assert d.visits == 2;
        assert b.mesh.find(retry, "other", b) == null;
        // A one-hop budget cannot escape the street.
        assert b.mesh.find(new Mesh.Request(UUID.randomUUID(), SLOT, 1), "sender", b) == null;
        for (int ttl : new int[]{0, Mesh.HOPS + 1}) {
            try { new Mesh.Request(UUID.randomUUID(), SLOT, ttl); throw new AssertionError(); }
            catch (IOException expected) {}
        }
        try { Mesh.Request.read(new ByteArrayInputStream(new byte[53])); throw new AssertionError(); }
        catch (IOException expected) {}
        Phone limited = new Phone("gateway");
        limited.online = true;
        for (int i = 0; i < 25; i++) {
            Mesh.Request r = new Mesh.Request(UUID.randomUUID(), SLOT, 1);
            assert (limited.mesh.find(r, "neighbor", limited) != null) == (i < 24);
        }
        assert limited.visits == 24;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            Mesh.copy(new ByteArrayInputStream(new byte[Mesh.MAX_BYTES + 1]), out);
            throw new AssertionError();
        } catch (IOException expected) {}
        assert out.size() == Mesh.MAX_BYTES;
        System.out.println("Mesh: offline cycle, retry to Wi-Fi, hop and byte limits passed");
    }
}
