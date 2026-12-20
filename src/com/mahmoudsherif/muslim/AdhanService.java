package com.mahmoudsherif.muslim;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;
import android.telephony.TelephonyManager;

import java.util.Calendar;

import org.json.JSONArray;
import org.json.JSONObject;

/** يشغّل صوت الأذان في وقته بالثانية، ويجدول المنبهات من جديد بعد إعادة التشغيل. */
public class AdhanService extends Service {

    private MediaPlayer player;
    private PowerManager.WakeLock wakeLock;
    private final VolumeTap tap = new VolumeTap();
    private boolean volRegistered = false;
    private static AdhanService live;
    private boolean playedSecond = false;
    /* ضغطة واحدة ممكن توصل كحدثين مختلفين (تغيير صوت + كتم)، فبنتجاهل التاني
       لو جاي من نوع تاني في أقل من ٤٠٠ مللي. وبنسأل الصوت بنفسنا كخطة بديلة
       لو الجهاز مش بيبعت البثّ للتطبيق وهو في الخلفية. */
    private long lastEvtMs = 0;
    private String lastEvtAct = null;
    private long lastBcastMs = 0;
    private android.os.Handler volPoll = null;
    private int lastVolSig = -1;
    /** true لما يكون التطبيق قدام المستخدم: ساعتها الشاشة نفسها بتستقبل ضغطات الزر،
     *  والبثّ بيتجاهَل عشان الضغطة الواحدة ما تتعدّش مرتين. */
    static volatile boolean uiForeground = false;

    /** زر الصوت مرتين بسرعة = وقف الأذان. بتتنادى من الشاشة لو التطبيق قدام،
     *  ومن المستقبِل لو الشاشة مقفولة. */
    public static void noteVolumeKey() {
        AdhanService s = live;
        if (s == null) return;
        if (s.player == null) return;
        if (s.tap.note(SystemClock.elapsedRealtime())) s.shutDown();
    }

    private void shutDown() {
        try { stopVolPoll(); } catch (Exception e) {}
        try { stopPlayback(); } catch (Exception e) {}
        try { if (volRegistered) { unregisterReceiver(volRx); volRegistered = false; } } catch (Exception e) {}
        live = null;
        try { stopForeground(true); } catch (Exception e) {}
        stopSelf();
    }

    private final BroadcastReceiver volRx = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            String a = i != null ? i.getAction() : null;
            if (a == null) return;
            if (!"android.media.VOLUME_CHANGED_ACTION".equals(a) && !"android.media.STREAM_MUTE_CHANGED_ACTION".equals(a)) return;
            long now = SystemClock.elapsedRealtime();
            lastBcastMs = now;
            if (uiForeground) return;
            /* حدثين مختلفين ورا بعض = ضغطة واحدة، مش ضغطتين */
            if (lastEvtAct != null && !lastEvtAct.equals(a) && now - lastEvtMs < 400) { lastEvtAct = a; lastEvtMs = now; return; }
            lastEvtAct = a; lastEvtMs = now;
            if (tap.note(now)) shutDown();
        }
    };

    /** خطة بديلة: بنقرا مستوى الصوت كل ربع ثانية وقت الأذان، لو الجهاز مش بيبعت البثّ. */
    private void startVolPoll() {
        stopVolPoll();
        try {
            final android.media.AudioManager am =
                    (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            lastVolSig = -1;
            volPoll = new android.os.Handler(android.os.Looper.getMainLooper());
            Runnable r = new Runnable() {
                @Override public void run() {
                    try {
                        if (player == null) { stopVolPoll(); return; }
                        int sig = am.getStreamVolume(android.media.AudioManager.STREAM_MUSIC) * 1000
                                + am.getStreamVolume(android.media.AudioManager.STREAM_ALARM);
                        if (lastVolSig >= 0 && sig != lastVolSig) {
                            long now = SystemClock.elapsedRealtime();
                            /* لو البثّ شغال عندنا، سيب له الحساب عشان ما نتعدّش مرتين */
                            if (now - lastBcastMs > 1500 && !uiForeground) {
                                if (tap.note(now)) { shutDown(); return; }
                            }
                        }
                        lastVolSig = sig;
                    } catch (Exception e) {}
                    if (volPoll != null) volPoll.postDelayed(this, 250);
                }
            };
            volPoll.postDelayed(r, 250);
        } catch (Exception e) {}
    }

    private void stopVolPoll() {
        try { if (volPoll != null) { volPoll.removeCallbacksAndMessages(null); volPoll = null; } } catch (Exception e) {}
        lastVolSig = -1;
    }

    private void listenVolume() {
        if (volRegistered) return;
        try {
            IntentFilter f = new IntentFilter();
            f.addAction("android.media.VOLUME_CHANGED_ACTION");
            f.addAction("android.media.STREAM_MUTE_CHANGED_ACTION");
            if (Build.VERSION.SDK_INT >= 33) {
                registerReceiver(volRx, f, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(volRx, f);
            }
            volRegistered = true;
        } catch (Exception e) {}
    }

    public static final String ACTION_ADHAN_END = "com.mahmoudsherif.muslim.ADHAN_END";
    private static volatile String liveLabel = null;
    private static volatile String liveSound = null;
    private static volatile String liveKind = "adhan";
    private static volatile String liveBg = null;

    /** اسم الصلاة اللي بتتشغّل دلوقتي، أو null لو مفيش صوت شغال. */
    public static String currentLabel() {
        AdhanService s = live;
        if (s == null || s.player == null) return null;
        return liveLabel;
    }

    /** اسم ملف صوت الأذان اللي شغّال دلوقتي — شاشة الأذان بتختار خلفيته بيه. */
    public static String currentSound() {
        return liveSound;
    }

    /** نوع التنبيه الشغّال: adhan أو salawat — شاشة التنبيه بتتغيّر بيه. */
    public static String currentKind() {
        return liveKind;
    }

    /** خلفية الشاشة اللي جاية مع المنبّه (خلفية الصلاة أو الصلاة على النبي). */
    public static String currentBg() {
        return liveBg;
    }

    /** إيقاف فوري من شاشة الأذان. */
    public static void stopNow(Context c) {
        try {
            Intent i = new Intent(c, AdhanService.class);
            i.setAction("stop");
            c.startService(i);
        } catch (Exception e) {
        }
    }

    private void sendEnd() {
        try {
            Intent i = new Intent(ACTION_ADHAN_END);
            i.setPackage(getPackageName());
            sendBroadcast(i);
        } catch (Exception e) {
        }
    }

    public static final String CH_ID = "adhan_play";
    public static final String CH_ALERT = "adhan_alert";
    public static final String DEFAULT_SOUND = "adhan/adhan_01_alafasy.mp3";

    @Override
    public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if ("stop".equals(action)) {
            stopPlayback();
            stopSelf();
            return START_NOT_STICKY;
        }
        String sound = intent != null ? intent.getStringExtra("sound") : null;
        String label = intent != null ? intent.getStringExtra("label") : "الأذان";
        String kind = intent != null ? intent.getStringExtra("kind") : "adhan";
        String bg = intent != null ? intent.getStringExtra("bg") : null;
        liveBg = (bg != null && bg.length() > 0) ? bg : null;
        final String sound2 = intent != null ? intent.getStringExtra("sound2") : null;
        if (kind == null || kind.length() == 0) kind = "adhan";
        if (label == null || label.length() == 0) label = "الأذان";

        final String flabel = label;
        final String fkind = kind;
        if (sound == null || sound.length() == 0) {
            // وضّح الصامت: إشعار بالوقت من غير صوت
            notifyPrayer(label, "salawat".equals(kind) ? "وقت الصلاة على النبي — وضع صامت" : "حان وقت الصلاة — وضع صامت");
            stopSelf();
            return START_NOT_STICKY;
        }

        if (inCall(this)) {
            // مفيش صوت فوق مكالمة، بس الأذان مبيتضيّعش
            notifyPrayer(label, "salawat".equals(kind) ? "وقت الصلاة على النبي — أنت في مكالمة" : "حان وقت الصلاة — أنت في مكالمة");
            stopSelf();
            return START_NOT_STICKY;
        }

        startForegroundNotice(label);
        try {
            stopPlayback();
            player = new MediaPlayer();
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
            player.setAudioAttributes(attrs);
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            /* الصوت بقى بينزل من جوه التطبيق: بنجرّب مجلد الصوتيات الأول، وبعده الأصول */
            java.io.File base = getExternalFilesDir(null);
            if (base == null) base = getFilesDir();
            java.io.File mf = new java.io.File(base, sound);
            if (mf.isFile() && mf.length() > 1024) {
                player.setDataSource(mf.getAbsolutePath());
            } else {
                android.content.res.AssetFileDescriptor afd = getAssets().openFd(sound);
                player.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                afd.close();
            }
            player.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                @Override
                public void onCompletion(MediaPlayer mp) {
                    /* تذكير من نوعين: «صلي على محمد» وبعده الصلاة الإبراهيمية */
                    if (sound2 != null && sound2.length() > 0 && !playedSecond) {
                        playedSecond = true;
                        try {
                            MediaPlayer p2 = new MediaPlayer();
                            p2.setAudioAttributes(attrs);
                            p2.setWakeMode(AdhanService.this, PowerManager.PARTIAL_WAKE_LOCK);
                            java.io.File b2 = getExternalFilesDir(null);
                            if (b2 == null) b2 = getFilesDir();
                            java.io.File f2 = new java.io.File(b2, sound2);
                            if (f2.isFile() && f2.length() > 1024) {
                                p2.setDataSource(f2.getAbsolutePath());
                            } else {
                                android.content.res.AssetFileDescriptor a2 = getAssets().openFd(sound2);
                                p2.setDataSource(a2.getFileDescriptor(), a2.getStartOffset(), a2.getLength());
                                a2.close();
                            }
                            p2.setOnCompletionListener(new MediaPlayer.OnCompletionListener() {
                                @Override public void onCompletion(MediaPlayer m2) { stopSelf(); }
                            });
                            p2.prepare();
                            p2.start();
                            player = p2;
                            return;
                        } catch (Exception e) {
                            stopSelf();
                            return;
                        }
                    }
                    stopSelf();
                }
            });
            player.setOnErrorListener(new MediaPlayer.OnErrorListener() {
                @Override
                public boolean onError(MediaPlayer mp, int what, int extra) {
                    notifyPrayer(flabel, "تعذّر تشغيل صوت الأذان");
                    stopSelf();
                    return true;
                }
            });
            player.prepare();
            player.start();
            acquireWake();
            live = this;
            liveLabel = label;
            liveSound = sound;
            liveKind = kind;
            tap.reset();
            listenVolume();
            startVolPoll();
        } catch (Exception e) {
            notifyPrayer(flabel, "تعذّر تشغيل صوت الأذان");
            stopPlayback();
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private void acquireWake() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "muslim:adhan");
                wakeLock.setReferenceCounted(false);
                wakeLock.acquire(20 * 60 * 1000L);
            }
        } catch (Exception e) {
        }
    }

    private void releaseWake() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        } catch (Exception e) {
        }
        wakeLock = null;
    }

    private void stopPlayback() {
        try {
            if (player != null) {
                if (player.isPlaying()) player.stop();
                player.release();
            }
        } catch (Exception e) {
        }
        player = null;
        releaseWake();
    }

    private static boolean inCall(Context ctx) {
        try {
            AudioManager am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.getMode() == AudioManager.MODE_IN_CALL) return true;
            TelephonyManager tm = (TelephonyManager) ctx.getSystemService(Context.TELEPHONY_SERVICE);
            return tm != null && tm.getCallState() != TelephonyManager.CALL_STATE_IDLE;
        } catch (Exception e) {
            return false;
        }
    }

    private PendingIntent openAppIntent() {
        int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        Intent show = new Intent(this, MainActivity.class);
        show.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(this, 401, show, flags);
    }

    private PendingIntent stopIntent() {
        int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        Intent stop = new Intent(this, AdhanService.class);
        stop.setAction("stop");
        return PendingIntent.getService(this, 9, stop, flags);
    }

    private Notification.Builder builder(String chId, String label, String text) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, chId) : new Notification.Builder(this);
        b.setContentTitle(label)
                .setContentText(text)
                .setSmallIcon(R.drawable.ic_adhan)
                .setContentIntent(openAppIntent())
                .setAutoCancel(false);
        return b;
    }

    /** الإشعار الدائم وقت التشغيل — فيه زرار إيقاف وزرار فتح التطبيق. */
    private void startForegroundNotice(String label) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26 && nm != null) {
                NotificationChannel ch = new NotificationChannel(CH_ID, "صوت الأذان",
                        NotificationManager.IMPORTANCE_LOW);
                ch.setSound(null, null);
                nm.createNotificationChannel(ch);
            }
            Notification.Builder b = builder(CH_ID, label, "يتم تشغيل الأذان الآن");
            b.setOngoing(true).addAction(android.R.drawable.ic_media_pause, "إيقاف", stopIntent());
            /* شاشة الأذان بتظهر مع الإشعار ده بس (يعني لما فيه صوت فعلًا) */
            try {
                Intent fs = new Intent(this, AdhanActivity.class);
                fs.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                int fl = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
                PendingIntent fpi = PendingIntent.getActivity(this, 88, fs, fl | PendingIntent.FLAG_UPDATE_CURRENT);
                b.setFullScreenIntent(fpi, true);
            } catch (Exception e) {
            }
            startForeground(77, b.build());
        } catch (Exception e) {
            // لو الإشعار الدائم فشل، التطبيق لازم يعرف بدل ما يموت في صمت
            notifyPrayer(label, "يتم تشغيل الأذان — تعذّر إظهار الإشعار الدائم");
        }
    }

    /** إشعار عادي (من غير صوت) — بيستخدم لما الأذان ميتشغّلش صوتيًا. */
    private void notifyPrayer(String label, String text) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(CH_ALERT, "تنبيه الأذان",
                        NotificationManager.IMPORTANCE_HIGH);
                ch.setSound(null, null);
                nm.createNotificationChannel(ch);
            }
            Notification.Builder b = builder(CH_ALERT, label, text);
            b.setAutoCancel(true);
            nm.notify(78, b.build());
        } catch (Exception e) {
        }
    }

    @Override
    public void onDestroy() {
        sendEnd();
        liveLabel = null;
        liveSound = null;
        liveKind = "adhan";
        stopVolPoll();
        stopPlayback();
        try { if (volRegistered) { unregisterReceiver(volRx); volRegistered = false; } } catch (Exception e) {}
        live = null;
        try { stopForeground(true); } catch (Exception e) {
        }
        super.onDestroy();
    }

    /** يجدول أذان كل صلاة في وقتها بالثانية باستخدام setAlarmClock (الأدق في Doze). */
    public static void scheduleAdhan(Context ctx, JSONArray times, String sound, boolean vibrateOnly, int minutesBefore) {
        try {
            ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE).edit()
                    .putLong("lastSchedAt", System.currentTimeMillis()).apply();
        } catch (Exception e) {
        }
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        for (int i = 0; i < 40; i++) {
            Intent it = new Intent(ctx, AdhanReceiver.class);
            am.cancel(PendingIntent.getBroadcast(ctx, 300 + i, it, flags | PendingIntent.FLAG_UPDATE_CURRENT));
        }
        if (times == null) return;
        for (int i = 0; i < times.length() && i < 40; i++) {
            try {
                JSONObject o = times.getJSONObject(i);
                long at = o.getLong("at");
                String name = o.optString("name", "الصلاة");
                Intent it = new Intent(ctx, AdhanReceiver.class);
                /* كل صلاة بصوتها: اللي جاي في العنصر، وإلا الصوت الافتراضي */
                String itemSound = o.optString("sound", sound);
                it.putExtra("label", "أذان " + name);
                it.putExtra("sound", vibrateOnly ? "" : itemSound);
                it.putExtra("bg", o.optString("bg", ""));
                it.putExtra("time", o.optString("time", ""));
                it.putExtra("vibrate", vibrateOnly);
                PendingIntent pi = PendingIntent.getBroadcast(ctx, 300 + i, it,
                        flags | PendingIntent.FLAG_UPDATE_CURRENT);
                if (at < System.currentTimeMillis()) continue;
                if (Build.VERSION.SDK_INT >= 21) {
                    Intent show = new Intent(ctx, MainActivity.class);
                    PendingIntent showPi = PendingIntent.getActivity(ctx, 400 + i, show, flags);
                    AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(at, showPi);
                    am.setAlarmClock(info, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, at, pi);
                }
            } catch (Exception e) {
            }
        }
    }

    /** بيعيد حساب وجدولة ٧ أيام من المواقيت من الإعدادات المخزّنة — بيتنادى بعد كل أذان. */
    public static void rescheduleFromPrefs(Context ctx) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE);
            double lat = Double.parseDouble(sp.getString("p_lat", "999"));
            double lon = Double.parseDouble(sp.getString("p_lon", "999"));
            if (lat > 900 || lon > 900) return;
            String method = sp.getString("p_method", "egypt");
            String asr = sp.getString("p_asr", "standard");
            String tzId = sp.getString("p_tz", "");
            java.util.TimeZone tz = tzId == null || tzId.length() == 0
                    ? java.util.TimeZone.getDefault() : java.util.TimeZone.getTimeZone(tzId);
            String sound = sp.getString("adhan_sound", DEFAULT_SOUND);
            boolean vib = sp.getBoolean("adhan_vibrate", false);
            String[] keys = {"fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"};
            String[] names = {"الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"};
            JSONArray out = new JSONArray();
            long now = System.currentTimeMillis();
            for (int d = 0; d < 7; d++) {
                Calendar day = Calendar.getInstance(tz);
                day.add(Calendar.DAY_OF_MONTH, d);
                double tzHours = tz.getOffset(day.getTimeInMillis()) / 3600000.0;
                double[] t = PrayerCalc.times(day, lat, lon, tzHours, method, asr);
                for (int i = 0; i < t.length; i++) {
                    if (i == 1 || Double.isNaN(t[i])) continue;
                    int hh = (int) Math.floor(((t[i] % 24) + 24) % 24);
                    int mm = (int) Math.round(((((t[i] % 24) + 24) % 24) - hh) * 60);
                    if (mm == 60) { mm = 0; hh = (hh + 1) % 24; }
                    Calendar at = Calendar.getInstance(tz);
                    at.set(Calendar.HOUR_OF_DAY, hh);
                    at.set(Calendar.MINUTE, mm);
                    at.set(Calendar.SECOND, 0);
                    at.set(Calendar.MILLISECOND, 0);
                    at.add(Calendar.DAY_OF_MONTH, d);
                    if (at.getTimeInMillis() < now + 5000) continue;
                    JSONObject o = new JSONObject();
                    o.put("name", names[i]);
                    o.put("key", keys[i]);
                    o.put("at", at.getTimeInMillis());
                    out.put(o);
                }
            }
            if (out.length() > 0) scheduleAdhan(ctx, out, sound, vib, 0);
        } catch (Exception e) {
        }
    }

    /** يجدول منبّهات صوتية بوقت وصوت مخصصين (تذكير الصلاة على النبي). */
    public static void scheduleSoundAlarms(Context ctx, JSONArray in) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
            for (int i = 0; i < 20; i++) {
                Intent it0 = new Intent(ctx, AdhanReceiver.class);
                am.cancel(PendingIntent.getBroadcast(ctx, 500 + i, it0, flags | PendingIntent.FLAG_UPDATE_CURRENT));
            }
            if (in == null) return;
            long now = System.currentTimeMillis();
            for (int i = 0; i < in.length() && i < 20; i++) {
                JSONObject o = in.getJSONObject(i);
                long at = o.optLong("at", 0L);
                if (at <= now) continue;
                Intent it = new Intent(ctx, AdhanReceiver.class);
                it.putExtra("sound", o.optString("sound", ""));
                it.putExtra("sound2", o.optString("sound2", ""));
                it.putExtra("label", o.optString("label", "تذكير"));
                it.putExtra("kind", o.optString("kind", "adhan"));
                it.putExtra("bg", o.optString("bg", ""));
                PendingIntent pi = PendingIntent.getBroadcast(ctx, 500 + i, it,
                        flags | PendingIntent.FLAG_UPDATE_CURRENT);
                if (Build.VERSION.SDK_INT >= 21) {
                    Intent show = new Intent(ctx, MainActivity.class);
                    PendingIntent showPi = PendingIntent.getActivity(ctx, 600 + i, show, flags);
                    am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showPi), pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, at, pi);
                }
            }
        } catch (Exception e) {
        }
    }

    public static class AdhanReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            String sound = intent.getStringExtra("sound");
            boolean vibrate = intent.getBooleanExtra("vibrate", false);
            String label = intent.getStringExtra("label");
            /* سلسلة: كل أذان بيعيد جدولة الأسبوع اللي بعده — قبل أي فرع،
               وإلا الوضع الصامت بيقطع السلسلة وبعد ٧ أيام يقف الأذان خالص */
            rescheduleFromPrefs(ctx);
            if (vibrate) {
                try {
                    android.os.Vibrator v = (android.os.Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
                    if (v != null) v.vibrate(new long[]{0, 700, 500, 700}, -1);
                } catch (Exception e) {
                }
                /* إشعار صامت: المستخدم لازم يعرف دي أي صلاة */
                try {
                    String when = intent.getStringExtra("time");
                    String ttl = (label == null || label.length() == 0) ? "حان وقت الصلاة" : ("حان وقت " + label);
                    MuslimWidget.notifyNow(ctx, ttl,
                            (when == null || when.length() == 0) ? "الوضع الصامت — الاهتزاز شغال" : when, 7001);
                } catch (Exception e) {
                }
                return;
            }
            Intent svc = new Intent(ctx, AdhanService.class);
            svc.putExtra("sound", sound);
            svc.putExtra("sound2", intent.getStringExtra("sound2"));
            svc.putExtra("label", label);
            svc.putExtra("bg", intent.getStringExtra("bg"));
            try {
                if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(svc);
                else ctx.startService(svc);
            } catch (Exception e) {
            }
        }
    }

    /**
     * إعادة الجدولة بعد إعادة التشغيل أو تغيير الوقت.
     * بيستخدم اللحظات المخزّنة (epoch millis) زي ما هي — مفيش إعادة حساب للمواقيت هنا،
     * عشان منطق المواقيت يفضل في مكان واحد (الـJS) وميتكررش في Java.
     */
    /** إعادة جدولة كل حاجة من الإعدادات المحفوظة — من غير ما التطبيق يتفتح.
     *  بتتنادى من مستقبل الإقلاع، ومن الـwatchdog، ومن تغيير الوقت/المنطقة. */
    /** تخزين متاح قبل فك القفل (device-protected) — عشان الأذان يتسجّل حتى لو الجهاز مقفول. */
    private static SharedPreferences dpPrefs(Context ctx) {
        try {
            Context dp = ctx.createDeviceProtectedStorageContext();
            if (dp != null) return dp.getSharedPreferences("muslim_dp", Context.MODE_PRIVATE);
        } catch (Exception e) {
        }
        return null;
    }

    /** يقرأ من التخزين المحمي بالجهاز، ولو مفيش يرجع للتخزين العادي. */
    private static String bootValue(Context ctx, String key, String dflt) {
        try {
            SharedPreferences dp = dpPrefs(ctx);
            if (dp != null) {
                String v = dp.getString(key, null);
                if (v != null) return v;
            }
        } catch (Exception e) {
        }
        try {
            return ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE).getString(key, dflt);
        } catch (Exception e) {
            return dflt;
        }
    }

    /** يكتب سطر في سجل الإقلاع — بيظهر في شاشة التشخيص. */
    static void bootLog(Context ctx, String line) {
        try {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.US);
            String s = f.format(new java.util.Date()) + " — " + line;
            SharedPreferences sp = ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE);
            String prev = sp.getString("bootLog", "");
            String[] parts = prev.split("\n");
            StringBuilder sb = new StringBuilder(s);
            int keep = 0;
            for (int i = parts.length - 1; i >= 0 && keep < 5; i--) {
                if (parts[i].trim().length() == 0) continue;
                sb.append("\n").append(parts[i]);
                keep++;
            }
            sp.edit().putString("bootLog", sb.toString()).apply();
        } catch (Exception e) {
        }
    }

    public static void rescheduleAll(Context ctx) {
        int done = 0;
        boolean unlocked = true;
        try {
            android.app.KeyguardManager km = (android.app.KeyguardManager) ctx.getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null && Build.VERSION.SDK_INT >= 24) unlocked = km.isDeviceLocked() == false;
        } catch (Exception e) {
        }
        /* ١) الأذان */
        try {
            String json = bootValue(ctx, "adhan_at", null);
            if (json == null) {
                bootLog(ctx, "إقلاع: مفيش مواقيت محفوظة");
            } else {
                JSONArray arr = new JSONArray(json);
                JSONArray fresh = new JSONArray();
                long now = System.currentTimeMillis();
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.getJSONObject(i);
                    if (o.optLong("at", 0) > now) fresh.put(o);
                }
                if (fresh.length() == 0) {
                    bootLog(ctx, "إقلاع: المواقيت المحفوظة كلها عدّت (" + arr.length() + ")");
                } else {
                    String sound = bootValue(ctx, "adhan_sound", DEFAULT_SOUND);
                    boolean vib = "1".equals(bootValue(ctx, "adhan_vibrate", "0"));
                    scheduleAdhan(ctx, fresh, sound, vib, 0);
                    done += fresh.length();
                    bootLog(ctx, "إقلاع: سجّلت " + fresh.length() + " أذان" + (unlocked ? "" : " (الجهاز مقفول)"));
                }
            }
        } catch (Exception e) {
            bootLog(ctx, "إقلاع فشل (أذان): " + (e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage()));
        }
        /* ٢) التنبيهات */
        try {
            String rj = bootValue(ctx, "reminders_at", null);
            if (rj != null) {
                JSONArray arr2 = new JSONArray(rj);
                JSONArray fresh2 = new JSONArray();
                long now2 = System.currentTimeMillis();
                for (int i = 0; i < arr2.length(); i++) {
                    JSONObject o = arr2.getJSONObject(i);
                    if (o.optLong("at", 0) > now2) fresh2.put(o);
                }
                if (fresh2.length() > 0) {
                    MuslimWidget.scheduleReminders(ctx, fresh2);
                    done += fresh2.length();
                }
            }
        } catch (Exception e2) {
            bootLog(ctx, "إقلاع فشل (تنبيهات): " + (e2.getMessage() == null ? e2.getClass().getSimpleName() : e2.getMessage()));
        }
        /* ٣) منبّهات الصلاة على النبي */
        try {
            String sj = bootValue(ctx, "sound_alarms", null);
            if (sj != null) scheduleSoundAlarms(ctx, new JSONArray(sj));
        } catch (Exception e3) {
            bootLog(ctx, "إقلاع فشل (صلاة على النبي): " + (e3.getMessage() == null ? e3.getClass().getSimpleName() : e3.getMessage()));
        }
        bootLog(ctx, "إقلاع خلص: " + done + " منبّه مسجّل");
    }

    public static class BootReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            rescheduleAll(ctx);
        }
    }
}