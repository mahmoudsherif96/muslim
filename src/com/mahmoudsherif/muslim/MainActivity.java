package com.mahmoudsherif.muslim;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

public class MainActivity extends Activity {

    /** لما السبحة مفتوحة، أزرار الصوت بتزوّد العدّاد. */
    public boolean tasbihKeys = false;

    private WebView web;
    private LocalServer server;
    private Bridge bridge;

    /** زر الصوت مرتين بسرعة = وقف الأذان. مش بنستهلك الحدث،
     *  فالضغطة الواحدة بتغيّر الصوت زي العادي. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        try {
            if (e != null && e.getAction() == KeyEvent.ACTION_DOWN) {
                int k = e.getKeyCode();
                if (k == KeyEvent.KEYCODE_VOLUME_UP || k == KeyEvent.KEYCODE_VOLUME_DOWN) {
                    AdhanService.noteVolumeKey();
                    if (tasbihKeys && web != null) {
                        web.evaluateJavascript("window.__tasbihKey && window.__tasbihKey()", null);
                    }
                }
            }
        } catch (Throwable t) {}
        return super.dispatchKeyEvent(e);
    }

    @Override
    protected void onResume() {
        super.onResume();
        AdhanService.uiForeground = true;
    }

    @Override
    protected void onPause() {
        AdhanService.uiForeground = false;
        super.onPause();
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        server = new LocalServer(getAssets(), getMediaDir());
        int port = server.start();
        /* حرس الجدولة: يتأكد كل ٦ ساعات إن المنبّهات لسه مسجّلة */
        try { Watchdog.arm(this); } catch (Exception e) { }

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDefaultTextEncodingName("utf-8");
        if (Build.VERSION.SDK_INT >= 17) {
            s.setMediaPlaybackRequiresUserGesture(false);
        }
        if (Build.VERSION.SDK_INT >= 21) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        web.setBackgroundColor(0xFF0B1512);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        bridge = new Bridge(this, web, getMediaDir());
        web.addJavascriptInterface(bridge, "Android");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return url == null || !url.startsWith("http://127.0.0.1");
            }
        });
        web.setWebChromeClient(new WebChromeClient());

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0B1512);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        if (port > 0) {
            web.loadUrl("http://127.0.0.1:" + port + "/index.html");
        }
    }

    private java.io.File getMediaDir() {
        java.io.File base = getExternalFilesDir(null);
        if (base == null) base = getFilesDir();
        return new java.io.File(base, "media");
    }

    public void keepScreenOn(final boolean on) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (on) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            }
        });
    }

    public void onPermissionResult(int requestCode, String[] permissions, int[] results) {
        boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (bridge != null) bridge.onPermissionResult(requestCode, granted);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        onPermissionResult(requestCode, permissions, grantResults);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null) {
            web.evaluateJavascript("(function(){try{return window.appHandleBack?window.appHandleBack():false}catch(e){return false}})()",
                    new android.webkit.ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (value == null || !value.contains("true")) {
                                if (web.canGoBack()) web.goBack();
                                else finish();
                            }
                        }
                    });
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (bridge != null) bridge.cleanup();
        if (server != null) server.stop();
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
