package dev.maclo.messenger;

import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.TextView;
import java.io.*;
import java.util.ArrayList;
import java.security.SecureRandom;

public final class MainActivity extends Activity {
    private String origin;
    private static native int nativeStart();
    private static native void nativeDeviceKey(long a,long b,long c,long d);

    // Keep only an encrypted random wrapping key in app-private storage.
    private void prepareVault() throws Exception {
        final String alias="nexora.resume.v1";
        java.security.KeyStore store=java.security.KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        javax.crypto.SecretKey key=(javax.crypto.SecretKey) store.getKey(alias,null);
        if (key==null) {
            javax.crypto.KeyGenerator gen=javax.crypto.KeyGenerator.getInstance("AES","AndroidKeyStore");
            gen.init(new android.security.keystore.KeyGenParameterSpec.Builder(alias,
                android.security.keystore.KeyProperties.PURPOSE_ENCRYPT |
                android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes("GCM").setEncryptionPaddings("NoPadding").setKeySize(256).build());
            key=gen.generateKey();
        }
        android.content.SharedPreferences prefs=getSharedPreferences("vault",MODE_PRIVATE);
        String encoded=prefs.getString(alias,null);
        javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        byte[] raw=new byte[32];
        try {
            if(encoded==null) {
                new SecureRandom().nextBytes(raw);
                cipher.init(javax.crypto.Cipher.ENCRYPT_MODE,key);
                byte[] blob=java.nio.ByteBuffer.allocate(60).put(cipher.getIV()).put(cipher.doFinal(raw)).array();
                if(!prefs.edit().putString(alias,android.util.Base64.encodeToString(blob,android.util.Base64.NO_WRAP)).commit())
                    throw new IOException();
            } else {
                byte[] blob=android.util.Base64.decode(encoded,android.util.Base64.NO_WRAP);
                if(blob.length!=60)throw new IOException();
                cipher.init(javax.crypto.Cipher.DECRYPT_MODE,key,new javax.crypto.spec.GCMParameterSpec(128,blob,0,12));
                raw=cipher.doFinal(blob,12,48);
                if(raw.length!=32)throw new IOException();
            }
            java.nio.ByteBuffer buf=java.nio.ByteBuffer.wrap(raw);
            nativeDeviceKey(buf.getLong(),buf.getLong(),buf.getLong(),buf.getLong());
        } finally {java.util.Arrays.fill(raw,(byte)0);}
    }
    private static native void nativeStop(int port);
    private static final Object lifecycle = new Object();
    // One Rust owner per process, independent of WebView recreation.
    private static volatile int port;
    private static String device;
    static native boolean nativeActive();
    static native int nativeInbox();
    static native void nativeBackground(boolean running);
    static native void nativeReconnect();
    static native void nativeLogout();
    static boolean initialized() { return port > 0; }
    static boolean visible;
    private final android.os.Handler handler = new android.os.Handler(android.os.Looper.getMainLooper());
    private boolean asked;
    private final Runnable monitor = new Runnable() {
        @Override public void run() {
            if (closed) return;
            if (port > 0 && nativeActive() && !InboxService.running) {
                try {
                    startForegroundService(new android.content.Intent(MainActivity.this, InboxService.class));
                } catch (RuntimeException unavailable) {
                    android.widget.Toast.makeText(MainActivity.this,
                        "Android запретил фоновый приём. Откройте настройки приложения.", android.widget.Toast.LENGTH_LONG).show();
                    return;
                }
            }
            handler.postDelayed(this, 750);
        }
    };
    private Proximity nearby;
    private WebView page;
    private volatile boolean closed;
    private PermissionRequest pending;
    private ValueCallback<android.net.Uri[]> picker;
    @Override protected void onActivityResult(int code,int status,android.content.Intent intent) {
        super.onActivityResult(code,status,intent);
        if(code!=9 || picker==null)return;
        ValueCallback<android.net.Uri[]> handler=picker;
        picker=null;
        ArrayList<android.net.Uri> picked=new ArrayList<>();
        if(status==RESULT_OK && intent!=null){
            android.content.ClipData items=intent.getClipData();
            if(items!=null) {
                for(int i=0;i<Math.min(10,items.getItemCount());i++)picked.add(items.getItemAt(i).getUri());
            } else picked.add(intent.getData());
        }
        picked.removeIf(uri->uri==null || !"content".equals(uri.getScheme()));
        handler.onReceiveValue(picked.isEmpty()?null:picked.toArray(new android.net.Uri[0]));
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        TextView loading = new TextView(this);
        loading.setText("Запуск Nexora…");
        loading.setGravity(android.view.Gravity.CENTER);
        setContentView(loading);
        try { nearby = new Proximity(this); }
        catch (IOException unavailable) { nearby = null; }
        new Thread(() -> {
            try {
                byte[] nonce = new byte[32];
                new SecureRandom().nextBytes(nonce);
                StringBuilder hex = new StringBuilder();
                for (byte b : nonce) hex.append(String.format(java.util.Locale.ROOT,"%02x",b & 255));
                synchronized (lifecycle) {
                    if(closed)return;
                    if (nearby != null) nearby.configure();
                    if (port > 0) {
                        origin="http://127.0.0.1:"+port;
                        runOnUiThread(() -> { if (!closed) open(device); });
                        return;
                    }
                    System.loadLibrary("messenger");
                    try { prepareVault(); }
                    catch (Exception unavailable) {
                        runOnUiThread(() -> android.widget.Toast.makeText(this,
                            "Хранилище Android недоступно. После перезапуска потребуется вход.",
                            android.widget.Toast.LENGTH_LONG).show());
                    }
                    // Android may alias /data/user/0. Resolve the app-owned directory
                    // before SQLite opens the database with SQLITE_OPEN_NOFOLLOW.
                    android.system.Os.setenv("MESSENGER_HOME",getFilesDir().getCanonicalPath(),true);
                    android.system.Os.setenv("TMPDIR",getCacheDir().getAbsolutePath(),true);
                    android.system.Os.setenv("MESSENGER_WEB_TOKEN",hex.toString(),true);
                    String endpoint=getString(R.string.relay);
                    if(!endpoint.isEmpty())android.system.Os.setenv("MESSENGER_RELAY",endpoint,true);
                    int result=nativeStart();
                    if(result<=0) {
                        showError(loading, result==-2?"Не удалось открыть хранилище профиля":"Не удалось открыть локальный порт",result);
                        return;
                    }
                    if(closed) {nativeStop(result);return;}
                    device=hex.toString();
                    port=result;
                    origin="http://127.0.0.1:"+port;
                }
                runOnUiThread(() -> { if (!closed) open(hex.toString()); });
            } catch (LinkageError failure) {
                showError(loading,"Не удалось загрузить библиотеку Nexora для ARM64",-4);
            } catch (Exception failure) {
                showError(loading,"Не удалось подготовить клиент",-5);
            }
        },"nexora-start").start();
    }
    private void showError(TextView loading,String reason,int code) {
        runOnUiThread(()->{
            if(closed)return;
            loading.setText(reason+" ("+code+"). Нажмите, чтобы повторить.");
            loading.setOnClickListener(v->recreate());
        });
    }
    private void open(String token) {
        page = new WebView(this);
        WebSettings settings = page.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setGeolocationEnabled(false);
        CookieManager.getInstance().setAcceptCookie(false);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                return !request.getUrl().toString().startsWith(origin+"/");
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest request) {
                if(request.getUrl().toString().startsWith(origin+"/"))return null;
                return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        page.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> cb,FileChooserParams params) {
                if(picker!=null)return false;
                picker=cb;
                android.content.Intent choose=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
                choose.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                choose.setType("*/*");
                choose.putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(choose,9); }
                catch(android.content.ActivityNotFoundException ex){picker=null;cb.onReceiveValue(null);}
                return true;
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                if (pending!=null || !origin.equals(request.getOrigin().toString().replaceFirst("/$",""))) {
                    request.deny(); return;
                }
                ArrayList<String> permissions = new ArrayList<>();
                for (String r:request.getResources()) {
                    if(r.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE))permissions.add(android.Manifest.permission.RECORD_AUDIO);
                    else if(r.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE))permissions.add(android.Manifest.permission.CAMERA);
                    else { request.deny();return; }
                }
                pending=request;
                requestPermissions(permissions.toArray(new String[0]), 8);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if(pending==request) pending=null;
            }
        });
        setContentView(page);
        page.loadUrl(origin+"/#device="+token);
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants) {
        super.onRequestPermissionsResult(code,permissions,grants);
        if(nearby!=null && nearby.result(code))return;
        if(code!=8 || pending==null)return;
        PermissionRequest request=pending;pending=null;
        if(grants.length!=request.getResources().length){request.deny();return;}
        for(int grant:grants)if(grant!=PackageManager.PERMISSION_GRANTED){request.deny();return;}
        request.grant(request.getResources());
    }
    @Override protected void onResume() {
        super.onResume();
        visible=true;
        InboxService.clearAlerts(this);
        handler.post(monitor);
        if (!asked && android.os.Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            asked=true;
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 10);
        }
    }
    @Override protected void onPause() {
        handler.removeCallbacks(monitor);
        visible=false;
        super.onPause();
    }
    @Override protected void onStart() {
        super.onStart();
        if(nearby!=null)nearby.visible(true);
    }
    @Override protected void onStop() {
        if(nearby!=null)nearby.visible(false);
        super.onStop();
    }
    @Override protected void onDestroy() {
        if(nearby!=null)nearby.close();
        closed=true;
        if(picker!=null)picker.onReceiveValue(null);
        if(pending!=null)pending.deny();
        if(page!=null)page.destroy();
        super.onDestroy();
    }
}
