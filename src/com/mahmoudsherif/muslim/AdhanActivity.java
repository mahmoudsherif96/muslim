package com.mahmoudsherif.muslim;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageButton;
import android.widget.TextView;

/** شاشة الأذان: بتظهر مع الصوت وبتقفل معاه — مفيش واحدة تعيش لوحدها. */
public class AdhanActivity extends Activity {

    private BroadcastReceiver endRx;
    private String extraBg = null;
    private String kindNow = "adhan";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        /* تظهر فوق شاشة القفل وتنوّر الشاشة */
        try {
            if (Build.VERSION.SDK_INT >= 27) {
                setShowWhenLocked(true);
                setTurnScreenOn(true);
            } else {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                        | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
            }
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } catch (Exception e) {
        }

        /* الشاشة دي بتفتح بأذان صوتي، أو بتنيه (صيام/أذكار/قبل الأذان) بخلفيته */
        String inLabel = getIntent().getStringExtra("label");
        String inWord = getIntent().getStringExtra("word");
        String inBg = getIntent().getStringExtra("bg");
        String inKind = getIntent().getStringExtra("kind");
        boolean silentScreen = inWord != null && inWord.length() > 0;

        String label = (inLabel != null && inLabel.length() > 0) ? inLabel : AdhanService.currentLabel();
        if (label == null || label.length() == 0) {
            /* مفيش صوت شغال ومفيش نص → مفيش شاشة */
            finish();
            return;
        }
        this.extraBg = inBg;
        this.kindNow = (inKind != null && inKind.length() > 0) ? inKind
                : ("salawat".equals(AdhanService.currentKind()) ? "salawat" : "adhan");

        setContentView(R.layout.adhan_screen);
        try {
            TextView t0 = (TextView) findViewById(R.id.tvAdhan);
            if (t0 != null) {
                String w = (inWord != null && inWord.length() > 0) ? inWord
                        : ("salawat".equals(kindNow) ? "ﷺ" : "أذان");
                t0.setText(w);
                if ("salawat".equals(kindNow) || "adhkar".equals(kindNow)) t0.setTextSize(72f);
                else if (w.length() > 6) t0.setTextSize(46f);
            }
        } catch (Exception e) {
        }
        try {
            TextView p = (TextView) findViewById(R.id.tvPrayer);
            if (p != null) p.setText(label);
        } catch (Exception e) {
        }

        applyBg();

        ImageButton close = (ImageButton) findViewById(R.id.btnClose);
        if (close != null) {
            close.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { closeAll(); }
            });
        }

        if (AdhanService.currentSound() == null) {
            try {
                new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(new Runnable() {
                    @Override public void run() { finish(); }
                }, 90000L);
            } catch (Exception e) {
            }
        }

        endRx = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) { finish(); }
        };
        try {
            IntentFilter f = new IntentFilter(AdhanService.ACTION_ADHAN_END);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(endRx, f, Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(endRx, f);
        } catch (Exception e) {
        }
    }

    /** الخلفية اللي المستخدم اختارها من الإعدادات — صورة من assets/img. */
    private void applyBg() {
        try {
            android.content.SharedPreferences sp = getSharedPreferences("muslim_store", 0);
            String sound = AdhanService.currentSound();
            String name = null;
            /* ١) اختيار المستخدم لمؤذن معيّن  ٢) خلفية الصلاة اللي بتتأذن  ٣) الافتراضي */
            if (sound != null && sound.length() > 0) name = sp.getString("adhanBg_" + sound, null);
            if (name == null || name.length() == 0) name = extraBg;
            if (name == null || name.length() == 0) name = AdhanService.currentBg();
            if (name == null || name.length() == 0) name = sp.getString("adhanBg", null);
            if (name == null || name.length() == 0) return;
            if (name.indexOf("..") >= 0 || name.startsWith("/")) return;
            android.widget.ImageView iv = (android.widget.ImageView) findViewById(R.id.bgImg);
            if (iv == null) return;
            android.graphics.Bitmap bm = loadAsset(name);
            if (bm != null) iv.setImageBitmap(bm);
        } catch (Exception e) {
        }
    }

    private android.graphics.Bitmap loadAsset(String name) {
        java.io.InputStream in = null;
        try {
            in = getAssets().open("img/" + name);
            android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
            o.inSampleSize = 2;
            return android.graphics.BitmapFactory.decodeStream(in, null, o);
        } catch (Exception e) {
            return null;
        } finally {
            try { if (in != null) in.close(); } catch (Exception ignored) {}
        }
    }

    /** الإغلاق بالضغط على × أو زر الرجوع: الصوت يقف والشاشة تقفل مع بعض. */
    private void closeAll() {
        try { AdhanService.stopNow(this); } catch (Exception e) {}
        finish();
    }

    @Override
    public void onBackPressed() { closeAll(); }

    @Override
    protected void onDestroy() {
        try { if (endRx != null) unregisterReceiver(endRx); } catch (Exception e) {}
        endRx = null;
        super.onDestroy();
    }
}
