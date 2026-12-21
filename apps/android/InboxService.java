package dev.maclo.messenger;

import android.app.*;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.net.Network;
import android.os.*;

// Only the explicitly enabled sender and media category can accompany a single alert.
public final class InboxService extends Service {
    private static final String STATUS = "inbox-status", MESSAGES = "messages";
    private static final int SERVICE_ID = 73, MESSAGE_ID = 74;
    static boolean running;
    private static int unread;
    private static long mutedUntil;
    static void clearAlerts(Activity activity) {
        unread=0;
        activity.getSystemService(NotificationManager.class).cancel(MESSAGE_ID);
    }
    private final Handler timer = new Handler(Looper.getMainLooper());
    private NotificationManager notices;
    private PendingIntent open;
    private ConnectivityManager connectivity;
    private final ConnectivityManager.NetworkCallback changes = new ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(Network network) { MainActivity.nativeReconnect(); }
    };

    private Notification.Builder notice(String channel) {
        return new Notification.Builder(this, channel)
            .setSmallIcon(R.drawable.launcher)
            .setContentTitle("Nexora")
            .setContentIntent(open)
            .setVisibility(Notification.VISIBILITY_PRIVATE);
    }

    private final Runnable receive = new Runnable() {
        @Override public void run() {
            if (!MainActivity.nativeActive()) {
                notices.cancel(MESSAGE_ID);
                stopSelf();
                return;
            }
            int count = MainActivity.nativeInbox();
            long ticket = MainActivity.nativeNoticeTicket();
            StringBuilder label = new StringBuilder();
            if(count==1 && unread==0 && !MainActivity.visible &&
                    !getSystemService(KeyguardManager.class).isKeyguardLocked()){
                for(int i=0;i<128;i++){
                    int unit=MainActivity.nativeNoticeUnit(i);
                    if(unit==0)break;
                    label.append((char)unit);
                }
            }
            MainActivity.nativeNoticeUnit(-1);
            if (count > 0 && !MainActivity.visible && notices.areNotificationsEnabled()) {
                unread=Math.min(999,unread+count);
                PendingIntent destination = open;
                if (unread == 1 && ticket > 0) {
                    Intent view = new Intent(InboxService.this, MainActivity.class)
                        .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                        .putExtra("nexora.notice", ticket);
                    destination = PendingIntent.getActivity(InboxService.this, 3, view,
                        PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_CANCEL_CURRENT);
                }
                PendingIntent mute=PendingIntent.getService(InboxService.this,2,new Intent(InboxService.this,InboxService.class).setAction("mute"),PendingIntent.FLAG_IMMUTABLE);
                if(SystemClock.elapsedRealtime()>=mutedUntil) notices.notify(MESSAGE_ID, notice(MESSAGES)
                    .setContentIntent(destination)
                    .setPublicVersion(notice(MESSAGES).setContentText("Новое сообщение")
                        .setVisibility(Notification.VISIBILITY_PUBLIC).build())
                    .setVisibility(label.length()>0 ? Notification.VISIBILITY_SECRET : Notification.VISIBILITY_PRIVATE)
                    .setContentText(label.length()>0 ? label.toString() :
                        unread==1 ? "Новое сообщение" : "Новых сообщений · "+unread)
                    .setNumber(unread).setOnlyAlertOnce(true)
                    .addAction(new Notification.Action.Builder(null,"Тишина на час для всех",mute).build())
                    .setCategory(Notification.CATEGORY_MESSAGE)
                    .setAutoCancel(true).build());
            }
            timer.postDelayed(this, 750);
        }
    };

    @Override public void onCreate() {
        super.onCreate();
        notices = getSystemService(NotificationManager.class);
        notices.createNotificationChannel(new NotificationChannel(STATUS,
            "Фоновый приём", NotificationManager.IMPORTANCE_LOW));
        notices.createNotificationChannel(new NotificationChannel(MESSAGES,
            "Новые сообщения", NotificationManager.IMPORTANCE_HIGH));
        open = PendingIntent.getActivity(this, 0,
            new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE);
        Intent settings = new Intent(android.provider.Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName())
                .putExtra(android.provider.Settings.EXTRA_CHANNEL_ID, STATUS);
        if (settings.resolveActivity(getPackageManager()) == null)
            settings = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                android.net.Uri.parse("package:" + getPackageName()));
        PendingIntent configure = PendingIntent.getActivity(this, 1, settings,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification status = notice(STATUS).setContentText("Приём сообщений в фоне")
            .setOngoing(true).setShowWhen(false)
            .addAction(new Notification.Action.Builder(null, "Настроить", configure).build()).build();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(SERVICE_ID, status, ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING);
        } else {
            startForeground(SERVICE_ID, status);
        }
    }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        if (!MainActivity.initialized()) {
            stopSelf();
        } else if(intent!=null && "mute".equals(intent.getAction())){
            mutedUntil=SystemClock.elapsedRealtime()+3600000L;
            notices.cancel(MESSAGE_ID);
        } else if (!running) {
            running = true;
            MainActivity.nativeBackground(true);
            connectivity = getSystemService(ConnectivityManager.class);
            connectivity.registerDefaultNetworkCallback(changes);
            timer.post(receive);
        }
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() {
        timer.removeCallbacks(receive);
        if (running) {
            connectivity.unregisterNetworkCallback(changes);
            MainActivity.nativeBackground(false);
            running = false;
        }
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
