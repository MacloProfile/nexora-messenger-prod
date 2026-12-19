package dev.maclo.messenger;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.os.IBinder;
import java.io.IOException;

/** One explicit session. Never restart, launch at boot or persist a service token. */
public final class NearbyService extends Service {
    private static final String CHANNEL = "nearby";
    private static final String STOP = "dev.maclo.messenger.STOP_NEARBY";
    private static final int NOTICE = 72;

    interface Connection {
        void start() throws IOException;
        void stop();
        void failed();
    }

    // Only touched on the main thread. A stopped service cannot revive an old session.
    private static Connection requested;

    static void enable(Activity owner, Connection current) {
        if (requested == current) return;
        requested = current;
        try {
            owner.startForegroundService(new Intent(owner, NearbyService.class));
        } catch (RuntimeException unavailable) {
            requested = null;
            current.failed();
        }
    }

    static void disable(Activity owner, Connection current) {
        if (requested != current) return;
        requested = null;
        owner.stopService(new Intent(owner, NearbyService.class));
    }

    private Connection running;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        Connection next = requested;
        if (next == null || intent == null || STOP.equals(intent.getAction())) {
            requested = null;
            if (next != null) next.stop();
            stopSelf(id);
            return START_NOT_STICKY;
        }
        try {
            NotificationManager manager = getSystemService(NotificationManager.class);
            manager.createNotificationChannel(new NotificationChannel(CHANNEL,
                "Передача поблизости", NotificationManager.IMPORTANCE_LOW));
            if (!manager.areNotificationsEnabled() ||
                manager.getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE)
                throw new IOException();
            PendingIntent stop = PendingIntent.getService(this, NOTICE,
                new Intent(this, NearbyService.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE);
            Notification notice = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.launcher)
                .setContentTitle("Nexora · Передача поблизости")
                .setContentText("Bluetooth включён для передачи сообщений. Расходуется трафик.")
                .setOngoing(true)
                .setDeleteIntent(stop)
                .setOnlyAlertOnce(true)
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .addAction(new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(this, R.drawable.launcher),
                    "Остановить", stop).build())
                .build();
            startForeground(NOTICE, notice, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE);
            running = next;
            next.start();
        } catch (IOException | RuntimeException unavailable) {
            if (requested == next) requested = null;
            next.failed();
            stopSelf(id);
        }
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() {
        if (running != null && running == requested) {
            requested = null;
            running.stop();
        }
        running = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
