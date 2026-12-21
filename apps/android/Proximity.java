package dev.maclo.messenger;

import android.Manifest;
import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.ParcelUuid;
import android.os.SystemClock;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

/** An opt-in adapter. No persistent Bluetooth identifiers or messages. */
final class Proximity implements Closeable {
    private static final ParcelUuid SERVICE = ParcelUuid.fromString("730d6b46-e694-4a05-a34c-6e9a29a8c148");
    private static final int REQUEST = 71;
    private static final String[] PERMISSIONS = Build.VERSION.SDK_INT >= 31 ?
        new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT,
            Manifest.permission.BLUETOOTH_ADVERTISE} :
        new String[]{Manifest.permission.ACCESS_FINE_LOCATION};

    private final MainActivity owner;
    private final ServerSocket server;
    private final ScheduledThreadPoolExecutor clock = new ScheduledThreadPoolExecutor(2);
    private final Semaphore localLimit = new Semaphore(5);
    private final byte[] secret = new byte[32];
    private final String token;
    private volatile Session current;
    private volatile boolean foreground;
    private boolean prompting;

    Proximity(MainActivity owner) throws IOException {
        this.owner = owner;
        server = new ServerSocket(0, 6, InetAddress.getByName("127.0.0.1"));
        new SecureRandom().nextBytes(secret);
        StringBuilder text = new StringBuilder();
        for (byte b : secret) text.append(String.format(Locale.ROOT, "%02x", b & 255));
        token = text.toString();
        clock.setRemoveOnCancelPolicy(true);
        new Thread(this::acceptLocal, "companion").start();
    }

    void configure() throws android.system.ErrnoException {
        android.system.Os.setenv("MESSENGER_BLE_PORT", Integer.toString(server.getLocalPort()),true);
        android.system.Os.setenv("MESSENGER_BLE_TOKEN", token,true);
        if (Build.VERSION.SDK_INT >= 31) android.system.Os.setenv("MESSENGER_BLE_SERVICE", "1",true);
    }

    private static void end(Closeable socket) {
        if (socket != null) try { socket.close(); } catch (IOException | RuntimeException ignored) {}
    }

    @Override public void close() {
        end(server);
        Session session = current;
        if (session != null) session.close();
        clock.shutdownNow();
    }

    private void acceptLocal() {
        while (!server.isClosed()) {
            try {
                Socket s = server.accept();
                if (!localLimit.tryAcquire()) { end(s); continue; }
                new Thread(() -> {
                    try (Socket socket = s) {
                        socket.setSoTimeout(2000);
                        DataInputStream in = new DataInputStream(socket.getInputStream());
                        int op = in.readUnsignedByte();
                        if (op == 'C' || (op == 'B' && Build.VERSION.SDK_INT >= 31)) {
                            byte[] auth = new byte[64];
                            in.readFully(auth);
                            if (!MessageDigest.isEqual(auth, token.getBytes(StandardCharsets.US_ASCII))) return;
                            byte[] key = new byte[32];
                            in.readFully(key);
                            int port = in.readUnsignedShort();
                            if (port < 1024 || server.isClosed()) return;
                            Session session = new Session(socket, key, port, op == 'B');
                            synchronized (Proximity.this) {
                                if (current != null) current.close();
                                current = session;
                            }
                            try {
                                socket.setSoTimeout(0);
                                owner.runOnUiThread(() -> resume(session));
                                in.read();
                            } finally { session.close(); }
                        } else if (op == 'S') {
                            Session session = current;
                            byte[] key = new byte[32];
                            in.readFully(key);
                            if (session == null || !MessageDigest.isEqual(key, session.key)) return;
                            byte[] slot = new byte[32];
                            in.readFully(slot);
                            Radio radio = session.radio;
                            if (radio == null) return;
                            socket.setSoTimeout(32000);
                            radio.route(new Link(socket), null, new Mesh.Request(UUID.randomUUID(), slot, Mesh.HOPS));
                        }
                    } catch (IOException | RuntimeException ignored) {
                        // Closing the socket returns an error to the client without logging user data.
                    } finally { localLimit.release(); }
                }, "local-radio").start();
            } catch (IOException stopped) { break; }
        }
    }

    void visible(boolean visible) {
        foreground = visible;
        Session s = current;
        if (s == null) return;
        if (visible) resume(s);
        else if (!s.background) s.pause();
    }

    private String[] permissions(Session session) {
        if (!session.background || Build.VERSION.SDK_INT < 33) return PERMISSIONS;
        String[] result = Arrays.copyOf(PERMISSIONS, PERMISSIONS.length + 1);
        result[PERMISSIONS.length] = Manifest.permission.POST_NOTIFICATIONS;
        return result;
    }

    private boolean permitted(Session session) {
        for (String p : permissions(session))
            if (owner.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
        return true;
    }

    boolean result(int code) {
        if (code != REQUEST) return false;
        prompting = false;
        Session session = current;
        if (session != null) {
            if (permitted(session)) resume(session);
            else session.close();
        }
        return true;
    }

    private void resume(Session s) {
        if (current != s || s.closed || !foreground) return;
        try {
            if (!permitted(s)) {
                if (!prompting) {
                    prompting = true;
                    owner.explainPermissions("Bluetooth нужен для поиска устройств рядом и пересылки зашифрованных сообщений."+
                        (Build.VERSION.SDK_INT<31?" На этой версии Android поиск требует доступа к местоположению.":"")+
                        (s.background?" Для фонового режима нужны уведомления.":""),
                        permissions(s),REQUEST,()->current==s && !s.closed && foreground,()->{prompting=false;s.close();});
                }
                return;
            }
            if (s.background) NearbyService.enable(owner, s);
            else s.start();
        } catch (RuntimeException | IOException e) { s.close(); }
    }

    private final class Session implements Closeable, NearbyService.Connection {
        final Socket control;
        final byte[] key;
        final int port;
        final boolean background;
        final Mesh mesh = new Mesh();
        volatile Radio radio;
        volatile boolean closed;

        Session(Socket control, byte[] key, int port, boolean background) {
            this.background = background;
            this.control = control;
            this.key = key;
            this.port = port;
        }
        synchronized void status(int c) {
            if (closed) return;
            try { control.getOutputStream().write(c); }
            catch (IOException lost) { close(); }
        }
        @Override public synchronized void start() throws IOException {
            if (closed || current != this) throw new IOException();
            if (radio != null) return;
            status('W');
            if (closed) return;
            radio = new Radio(this);
            radio.start();
        }
        @Override public synchronized void stop() {
            status('O');
            close();
        }
        @Override public void failed() { close(); }
        synchronized void pause() {
            if (closed) return;
            Radio old = radio;
            radio = null;
            end(old);
            status('P');
        }
        @Override public synchronized void close() {
            if (closed) return;
            closed = true;
            if (background) owner.runOnUiThread(() -> NearbyService.disable(owner, this));
            end(control);
            end(radio);
            radio = null;
        }
    }

    private static final class Link implements Closeable {
        final Closeable socket;
        final InputStream in;
        final OutputStream out;

        Link(Socket socket) throws IOException {
            this.socket = socket;
            in = socket.getInputStream();
            out = socket.getOutputStream();
        }
        Link(BluetoothSocket socket) throws IOException {
            this.socket = socket;
            in = socket.getInputStream();
            out = socket.getOutputStream();
        }
        public void close() { end(socket); }
    }

    private static final class Beacon {
        final BluetoothDevice device;
        final int psm;
        final long time = SystemClock.elapsedRealtime();
        Beacon(BluetoothDevice device, int psm) {
            this.device = device;
            this.psm = psm;
        }
    }

    private final class Radio implements Mesh.Routes<Link>, Closeable {
        final Session session;
        final BluetoothServerSocket listener;
        final BluetoothLeScanner scanner;
        final BluetoothLeAdvertiser advertiser;
        final Semaphore incoming = new Semaphore(3);
        final Set<Closeable> channels = ConcurrentHashMap.newKeySet();
        final Map<String, Beacon> known = new LinkedHashMap<>();
        final AtomicBoolean stopped = new AtomicBoolean();
        final ThreadLocal<Long> deadline = new ThreadLocal<>();

        Radio(Session session) throws IOException {
            this.session = session;
            BluetoothAdapter adapter = owner.getSystemService(BluetoothManager.class).getAdapter();
            if (adapter == null || !adapter.isEnabled()) throw new IOException();
            scanner = adapter.getBluetoothLeScanner();
            advertiser = adapter.getBluetoothLeAdvertiser();
            if (scanner == null || advertiser == null) throw new IOException();
            listener = adapter.listenUsingInsecureL2capChannel();
        }

        boolean active() {
            return !stopped.get() && (foreground || session.background) && current == session && session.radio == this;
        }

        final ScanCallback scans = new ScanCallback() {
            @Override public void onScanResult(int type, ScanResult result) {
                if (!active() || result.getScanRecord() == null) return;
                try {
                    byte[] data = result.getScanRecord().getServiceData(SERVICE);
                    if (data == null || data.length != 2 || data[0] != 1 || (data[1] & 255) < 128) return;
                    BluetoothDevice device = result.getDevice();
                    synchronized (known) {
                        String address = device.getAddress();
                        known.remove(address);
                        if (known.size() >= 48) known.remove(known.keySet().iterator().next());
                        known.put(address, new Beacon(device, data[1] & 255));
                    }
                } catch (SecurityException denied) { session.close(); }
            }
            @Override public void onScanFailed(int code) { if (active()) session.close(); }
        };

        final AdvertiseCallback ads = new AdvertiseCallback() {
            @Override public void onStartSuccess(AdvertiseSettings settings) {
                if (active()) session.status(session.background ? 'B' : 'A');
            }
            @Override public void onStartFailure(int code) { if (active()) session.close(); }
        };

        void start() throws IOException {
            int psm = listener.getPsm();
            if (psm < 128 || psm > 255) throw new IOException();
            ScanFilter filter = new ScanFilter.Builder().setServiceData(SERVICE, new byte[]{1}).build();
            scanner.startScan(Collections.singletonList(filter),
                new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_BALANCED).build(), scans);
            advertiser.startAdvertising(new AdvertiseSettings.Builder().setConnectable(true)
                    .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_BALANCED).build(),
                new AdvertiseData.Builder().setIncludeDeviceName(false)
                    .addServiceData(SERVICE, new byte[]{1, (byte)psm}).build(), ads);
            new Thread(this::accept, "nearby-accept").start();
        }

        @Override public void close() {
            if (!stopped.compareAndSet(false, true)) return;
            end(listener);
            for (Closeable s : channels) end(s);
            try { scanner.stopScan(scans); } catch (RuntimeException ignored) {}
            try { advertiser.stopAdvertising(ads); } catch (RuntimeException ignored) {}
            synchronized (known) { known.clear(); }
        }

        void accept() {
            while (active()) {
                try {
                    BluetoothSocket peer = listener.accept();
                    if (!active() || !incoming.tryAcquire()) { end(peer); continue; }
                    new Thread(() -> {
                        try (BluetoothSocket s = peer) {
                            route(new Link(s), s.getRemoteDevice().getAddress(), null);
                        } catch (IOException | RuntimeException ignored) {
                        } finally { incoming.release(); }
                    }, "nearby-incoming").start();
                } catch (IOException | RuntimeException e) {
                    if (active()) session.close();
                    break;
                }
            }
        }

        void route(Link from, String previous, Mesh.Request request) throws IOException {
            channels.add(from);
            try {
                if (!active()) return;
                if (previous != null) {
                    ScheduledFuture<?> timer = clock.schedule(from::close, 4, TimeUnit.SECONDS);
                    try { request = Mesh.Request.read(from.in); }
                    finally { timer.cancel(false); }
                }
                deadline.set(SystemClock.elapsedRealtime() + 26000);
                try (Link to = session.mesh.find(request, previous, this)) {
                    if (to == null || !active()) {
                        from.out.write('N');
                        return;
                    }
                    channels.add(to);
                    ScheduledFuture<?> timer = clock.schedule(() -> {
                        end(from);
                        end(to);
                    }, 30, TimeUnit.SECONDS);
                    try {
                        if (!active()) return;
                        from.out.write('P');
                        from.out.flush();
                        new Thread(() -> {
                            try { Mesh.copy(to.in, from.out); }
                            catch (IOException ignored) {}
                            finally { end(from); end(to); }
                        }, "nearby-return").start();
                        Mesh.copy(from.in, to.out);
                    } finally {
                        timer.cancel(false);
                        channels.remove(to);
                    }
                }
            } finally {
                deadline.remove();
                channels.remove(from);
                end(from);
            }
        }

        long remaining() throws IOException {
            long left = deadline.get() - SystemClock.elapsedRealtime();
            if (!active() || left <= 0) throw new IOException();
            return left;
        }

        @Override public List<String> neighbors() {
            if (!active()) return Collections.emptyList();
            synchronized (known) {
                known.values().removeIf(b -> SystemClock.elapsedRealtime() - b.time > 18000);
                List<String> peers = new ArrayList<>(known.keySet());
                Collections.shuffle(peers);
                return peers;
            }
        }

        @Override public Link internet(byte[] slot) throws IOException {
            if (!active()) return null;
            ConnectivityManager cm = owner.getSystemService(ConnectivityManager.class);
            NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
            if (caps == null || !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) return null;
            Socket socket = new Socket();
            channels.add(socket);
            boolean connected = false;
            try {
                remaining();
                socket.connect(new InetSocketAddress("127.0.0.1", session.port), 1000);
                socket.setSoTimeout((int)Math.min(remaining(), 13000));
                Link link = new Link(socket);
                link.out.write(session.key);
                link.out.write(slot);
                link.out.flush();
                if (link.in.read() != 'P' || !active()) return null;
                socket.setSoTimeout(30000);
                connected = true;
                return link;
            } finally {
                channels.remove(socket);
                if (!connected) end(socket);
            }
        }

        @Override public Link send(String address, Mesh.Request next) throws IOException {
            Beacon b;
            synchronized (known) { b = known.get(address); }
            if (b == null || !active()) return null;
            BluetoothSocket socket = b.device.createInsecureL2capChannel(b.psm);
            channels.add(socket);
            boolean connected = false;
            try {
                ScheduledFuture<?> timer = clock.schedule(() -> end(socket), Math.min(remaining(), 4500),
                    TimeUnit.MILLISECONDS);
                try { socket.connect(); }
                finally { timer.cancel(false); }
                Link link = new Link(socket);
                timer = clock.schedule(link::close, remaining(), TimeUnit.MILLISECONDS);
                try {
                    if (!active()) return null;
                    next.write(link.out);
                    if (link.in.read() != 'P' || !active()) return null;
                    connected = true;
                    return link;
                } finally { timer.cancel(false); }
            } finally {
                channels.remove(socket);
                if (!connected) end(socket);
            }
        }
    }
}
