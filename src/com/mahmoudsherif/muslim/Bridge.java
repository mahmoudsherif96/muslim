package com.mahmoudsherif.muslim;

import android.Manifest;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** JS <-> Android bridge. Everything the page needs from the platform lives here. */
public class Bridge {

    private final MainActivity activity;
    private final WebView web;
    private final File mediaDir;
    private android.hardware.SensorManager sensorManager;
    private android.hardware.Sensor headingSensor;
    private android.hardware.SensorEventListener headingListener;
    private int headingAccuracy = 3;
    private String pendingLocationCallback;
    private LocationManager locManager;
    private LocationListener locListener;

    public Bridge(MainActivity activity, WebView web, File mediaDir) {
        this.activity = activity;
        this.web = web;
        this.mediaDir = mediaDir;
    }

    private void js(final String code) {
        web.post(new Runnable() {
            @Override
            public void run() {
                if (Build.VERSION.SDK_INT >= 19) {
                    web.evaluateJavascript(code, null);
                } else {
                    web.loadUrl("javascript:" + code);
                }
            }
        });
    }



    @JavascriptInterface
    public void setWidgetData(String json) {
        try {
            org.json.JSONObject o = new org.json.JSONObject(json);
            android.content.SharedPreferences sp =
                    activity.getSharedPreferences("muslim", Context.MODE_PRIVATE);
            android.content.SharedPreferences.Editor e = sp.edit();
            e.putString("w_next_name", o.optString("next_name", "الصلاة القادمة"));
            e.putString("w_next_time", o.optString("next_time", "—"));
            e.putString("w_hijri", o.optString("hijri", ""));
            e.putString("w_other", o.optString("other", ""));
            e.apply();
            MuslimWidget.updateAll(activity);
        } catch (Exception ex) {
        }
    }

    @JavascriptInterface
    public void scheduleAlarms(String json, int minutes, boolean enabled) {
        try {
            if (enabled && Build.VERSION.SDK_INT >= 33
                    && activity.checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    != PackageManager.PERMISSION_GRANTED) {
                activity.runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        askNotifOnce(72);
                    }
                });
            }
            org.json.JSONArray arr = new org.json.JSONArray(json);
            MuslimWidget.scheduleAlarms(activity, arr, minutes, enabled);
        } catch (Exception ex) {
        }
    }

    /** تنبيه تجريبي بعد دقيقتين — بره نطاق التنبيهات المحفوظة، فمش بيمسح حاجة. */
    /** هل النظام بيسمح لشاشة الأذان تظهر فوق شاشة القفل؟ */
    @JavascriptInterface
    public boolean canFullScreen() {
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                android.app.NotificationManager nm =
                        (android.app.NotificationManager) activity.getSystemService(Context.NOTIFICATION_SERVICE);
                return nm == null || nm.canUseFullScreenIntent();
            }
            return true;
        } catch (Exception e) {
            return true;
        }
    }

    /** فتح الإعداد اللي بيسمح بشاشة الأذان (أو إعدادات التطبيق لو الإعداد ده مش موجود). */
    @JavascriptInterface
    public void openFullScreenSettings() {
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= 34) {
                i = new Intent(android.provider.Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                        android.net.Uri.parse("package:" + activity.getPackageName()));
            } else {
                i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        android.net.Uri.parse("package:" + activity.getPackageName()));
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(i);
        } catch (Exception e) {
            try {
                Intent i2 = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        android.net.Uri.parse("package:" + activity.getPackageName()));
                i2.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(i2);
            } catch (Exception e2) {
            }
        }
    }

    @JavascriptInterface
    public void testReminder() {
        try {
            long at = System.currentTimeMillis() + 2 * 60 * 1000L;
            Intent it = new Intent(activity, MuslimWidget.ReminderReceiver.class);
            it.putExtra("title", "تنبيه تجريبي");
            it.putExtra("body", "لو شفت التنبيه ده، التنبيهات شغالة.");
            it.putExtra("id", 4999);
            int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
            PendingIntent pi = PendingIntent.getBroadcast(activity, 4999, it, flags | PendingIntent.FLAG_UPDATE_CURRENT);
            android.app.AlarmManager am = (android.app.AlarmManager) activity.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            try {
                if (Build.VERSION.SDK_INT >= 23) am.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi);
                else am.setExact(android.app.AlarmManager.RTC_WAKEUP, at, pi);
            } catch (SecurityException se) {
                am.setWindow(android.app.AlarmManager.RTC_WAKEUP, at, 600000L, pi);
            }
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void scheduleReminders(String json) {
        try {
            askNotifOnce(73);
            org.json.JSONArray arr = new org.json.JSONArray(json);
            MuslimWidget.scheduleReminders(activity, arr);
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void shareText(final String text) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(android.content.Intent.EXTRA_TEXT, text);
                    activity.startActivity(android.content.Intent.createChooser(i, "مشاركة"));
                } catch (Exception e) {
                }
            }
        });
    }

    /** إشعار فوري من غير ما يلمس التنبيهات المجدولة (السبحة مثلًا). */
    @JavascriptInterface
    public void notifyNow(final String title, final String body) {
        try {
            if (Build.VERSION.SDK_INT >= 33
                    && activity.checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    != PackageManager.PERMISSION_GRANTED) {
                activity.runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        askNotifOnce(73);
                    }
                });
                return;
            }
            MuslimWidget.notifyNow(activity, title, body, 6001);
        } catch (Exception e) {
        }
    }

    /** هل التطبيق مسموح له يغيّر وضع الصامت؟ (صلاحية الوصول لعدم الإزعاج) */
    @JavascriptInterface
    public boolean canDnd() {
        try {
            android.app.NotificationManager nm = (android.app.NotificationManager)
                    activity.getSystemService(Context.NOTIFICATION_SERVICE);
            return nm != null && nm.isNotificationPolicyAccessGranted();
        } catch (Exception e) {
            return false;
        }
    }

    @JavascriptInterface
    public void openDndSettings() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    android.content.Intent i = new android.content.Intent(
                            android.provider.Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS);
                    i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                    activity.startActivity(i);
                } catch (Exception e) {
                }
            }
        });
    }

    /** بيحوّل الموبايل لـ«الأولويات بس» أو يرجّعه زي ما كان. */
    @JavascriptInterface
    public boolean setDnd(boolean on) {
        try {
            android.app.NotificationManager nm = (android.app.NotificationManager)
                    activity.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || !nm.isNotificationPolicyAccessGranted()) return false;
            nm.setInterruptionFilter(on
                    ? android.app.NotificationManager.INTERRUPTION_FILTER_PRIORITY
                    : android.app.NotificationManager.INTERRUPTION_FILTER_ALL);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** بيفتح لينك في المتصفح أو واتساب — من غير أي صلاحية زيادة. */
    @JavascriptInterface
    public void openUrl(final String url) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW,
                            android.net.Uri.parse(url));
                    i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                    activity.startActivity(i);
                } catch (Exception e) {
                }
            }
        });
    }

    /** بياخد صورة PNG بترميز base64 ويشاركها مع أي تطبيق تاني. */
    @JavascriptInterface
    public void shareImage(final String base64) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    String b = base64 == null ? "" : base64;
                    int comma = b.indexOf(',');
                    if (comma >= 0) b = b.substring(comma + 1);
                    byte[] bytes = android.util.Base64.decode(b, android.util.Base64.DEFAULT);
                    java.io.File dir = new java.io.File(activity.getCacheDir(), "share");
                    if (!dir.exists()) dir.mkdirs();
                    java.io.File f = new java.io.File(dir, "ayah.png");
                    java.io.FileOutputStream fo = new java.io.FileOutputStream(f);
                    fo.write(bytes);
                    fo.close();
                    android.net.Uri u = android.net.Uri.parse("content://" + ShareProvider.AUTHORITY + "/ayah.png");
                    android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
                    i.setType("image/png");
                    i.putExtra(android.content.Intent.EXTRA_STREAM, u);
                    i.putExtra(android.content.Intent.EXTRA_TEXT, "من تطبيق مسلم");
                    i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    activity.startActivity(android.content.Intent.createChooser(i, "مشاركة الصورة"));
                } catch (Exception e) {
                }
            }
        });
    }

    /** بيحفظ ملف النسخة الاحتياطية ويشاركه. */
    @JavascriptInterface
    public void shareBackup(final String json) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    java.io.File dir = new java.io.File(activity.getCacheDir(), "share");
                    if (!dir.exists()) dir.mkdirs();
                    java.io.File f = new java.io.File(dir, "muslim-backup.json");
                    java.io.FileOutputStream fo = new java.io.FileOutputStream(f);
                    fo.write((json == null ? "" : json).getBytes("UTF-8"));
                    fo.close();
                    android.net.Uri u = android.net.Uri.parse("content://" + ShareProvider.AUTHORITY + "/muslim-backup.json");
                    android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_SEND);
                    i.setType("application/json");
                    i.putExtra(android.content.Intent.EXTRA_STREAM, u);
                    i.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    activity.startActivity(android.content.Intent.createChooser(i, "حفظ النسخة الاحتياطية"));
                } catch (Exception e) {
                }
            }
        });
    }

    @JavascriptInterface
    public String appVersion() {
        try {
            android.content.pm.PackageInfo pi = activity.getPackageManager()
                    .getPackageInfo(activity.getPackageName(), 0);
            String vn = pi.versionName;
            return vn == null ? ("" + pi.versionCode) : vn;
        } catch (Exception e) {
            return "—";
        }
    }


    @JavascriptInterface
    public boolean isIgnoringBattery() {
        try {
            if (Build.VERSION.SDK_INT < 23) return true;
            android.os.PowerManager pm =
                    (android.os.PowerManager) activity.getSystemService(Context.POWER_SERVICE);
            return pm != null && pm.isIgnoringBatteryOptimizations(activity.getPackageName());
        } catch (Exception e) {
            return true;
        }
    }

    @JavascriptInterface
    public void requestIgnoreBattery() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    android.content.Intent i = new android.content.Intent(
                            android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    i.setData(android.net.Uri.parse("package:" + activity.getPackageName()));
                    activity.startActivity(i);
                } catch (Exception e) {
                    try {
                        activity.startActivity(new android.content.Intent(
                                android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                    } catch (Exception e2) {
                    }
                }
            }
        });
    }

    /** فتح شاشة إعدادات التطبيق (عشان المستخدم يفعّل إذن الموقع لو رفضه) */
    @JavascriptInterface
    public void openAppSettings() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    android.content.Intent i = new android.content.Intent(
                            android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    i.setData(android.net.Uri.parse("package:" + activity.getPackageName()));
                    activity.startActivity(i);
                } catch (Exception e) {
                    try {
                        activity.startActivity(new android.content.Intent(android.provider.Settings.ACTION_SETTINGS));
                    } catch (Exception e2) {
                    }
                }
            }
        });
    }

    /** هل إذن الموقع ممنوح دلوقتي؟ */
    @JavascriptInterface
    public boolean hasLocation() {
        try {
            return activity.checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED
                    || activity.checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
        } catch (Exception e) {
            return false;
        }
    }

    @JavascriptInterface
    public void openNotificationSettings() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 26) {
                        android.content.Intent i = new android.content.Intent(
                                android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                        i.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, activity.getPackageName());
                        activity.startActivity(i);
                    } else {
                        activity.startActivity(new android.content.Intent(
                                android.provider.Settings.ACTION_SETTINGS));
                    }
                } catch (Exception e) {
                }
            }
        });
    }


    /** طلب إذن الإشعارات مرة واحدة بس — بعد كده البانر هو اللي بيذكّر المستخدم */
    private void askNotifOnce(final int code) {
        try {
            if (Build.VERSION.SDK_INT < 33) return;
            if (activity.checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    == PackageManager.PERMISSION_GRANTED) return;
            android.content.SharedPreferences sp = activity.getSharedPreferences("muslim_store", 0);
            if (sp.getBoolean("notifAsked", false)) return;
            sp.edit().putBoolean("notifAsked", true).apply();
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        activity.requestPermissions(
                                new String[]{"android.permission.POST_NOTIFICATIONS"}, code);
                    } catch (Exception e) {
                    }
                }
            });
        } catch (Exception e) {
        }
    }

    /** هل الإشعارات مفعّلة للتطبيق؟ (الصلاحية + إعدادات النظام) */
    @JavascriptInterface
    public boolean canNotify() {
        try {
            if (Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
            android.app.NotificationManager nm = (android.app.NotificationManager)
                    activity.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 24 && nm != null) return nm.areNotificationsEnabled();
            return true;
        } catch (Exception e) {
            return true;
        }
    }

    /** سجل الإقلاع: كل مرة الـreceiver اشتغل وعدّد كام منبّه سجّل. */
    @JavascriptInterface
    public String bootLog() {
        try {
            return activity.getSharedPreferences("muslim", Context.MODE_PRIVATE).getString("bootLog", "");
        } catch (Exception e) {
            return "";
        }
    }

    /** آخر خطأ تنزيل — بيظهر في شاشة التشخيص عشان نعرف السبب بالظبط. */
    @JavascriptInterface
    public String lastDownloadError() {
        try {
            return activity.getSharedPreferences("muslim_store", 0).getString("dlLastError", "");
        } catch (Exception e) {
            return "";
        }
    }

    private void noteDownloadError(String msg, String url) {
        try {
            String v = msg + " | " + url;
            activity.getSharedPreferences("muslim_store", 0).edit().putString("dlLastError", v).apply();
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void requestNotifPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    activity.requestPermissions(
                            new String[]{"android.permission.POST_NOTIFICATIONS"}, 72);
                }
            });
        }
    }

    @JavascriptInterface
    public boolean canScheduleExact() {
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                android.app.AlarmManager am = (android.app.AlarmManager)
                        activity.getSystemService(Context.ALARM_SERVICE);
                return am != null && am.canScheduleExactAlarms();
            }
            return true;
        } catch (Exception e) {
            return true;
        }
    }

    @JavascriptInterface
    public void openExactAlarmSettings() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    if (Build.VERSION.SDK_INT >= 31) {
                        android.content.Intent i = new android.content.Intent(
                                android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                        i.setData(android.net.Uri.parse("package:" + activity.getPackageName()));
                        activity.startActivity(i);
                    }
                } catch (Exception e) {
                }
            }
        });
    }


    @JavascriptInterface
    public void scheduleAdhan(String timesJson, String sound, boolean vibrate) {
        try {
            android.content.SharedPreferences sp =
                    activity.getSharedPreferences("muslim", Context.MODE_PRIVATE);
            org.json.JSONArray in = new org.json.JSONArray(timesJson);
            org.json.JSONArray out = new org.json.JSONArray();
            long now = System.currentTimeMillis();
            for (int i = 0; i < in.length(); i++) {
                org.json.JSONObject o = in.getJSONObject(i);
                /* الوقت بييجي من الـJS كقيمة مطلقة (at) بالمللي ثانية — مش ساعة ودقيقة */
                long at = o.optLong("at", 0L);
                if (at <= 0L) {
                    /* توافق مع الشكل القديم لو حد لسه بيبعته */
                    java.util.Calendar c = java.util.Calendar.getInstance();
                    c.set(java.util.Calendar.HOUR_OF_DAY, o.optInt("h"));
                    c.set(java.util.Calendar.MINUTE, o.optInt("m"));
                    c.set(java.util.Calendar.SECOND, 0);
                    c.set(java.util.Calendar.MILLISECOND, 0);
                    at = c.getTimeInMillis();
                }
                if (at < now) continue;
                out.put(new org.json.JSONObject().put("at", at)
                        .put("name", o.optString("name")));
            }
            sp.edit().putString("adhan_times", timesJson)
                    .putString("adhan_at", out.toString())
                    .putString("adhan_sound", sound)
                    .putBoolean("adhan_vibrate", vibrate).apply();
            /* نسخة في التخزين المحمي بالجهاز: متاحة قبل فك القفل بعد إعادة التشغيل */
            try {
                android.content.Context dp = activity.createDeviceProtectedStorageContext();
                if (dp != null) {
                    dp.getSharedPreferences("muslim_dp", Context.MODE_PRIVATE).edit()
                            .putString("adhan_at", out.toString())
                            .putString("adhan_sound", sound)
                            .putString("adhan_vibrate", vibrate ? "1" : "0").apply();
                }
            } catch (Exception e) {
            }
            AdhanService.scheduleAdhan(activity, out, sound, vibrate, 0);
        } catch (Exception e) {
        }
    }

    /** منبّه صوتي بوقت وصوت محدّدين (تذكير الصلاة على النبي وأمثاله). */
    @JavascriptInterface
    public void scheduleSoundAlarm(String json) {
        try {
            activity.getSharedPreferences("muslim", Context.MODE_PRIVATE).edit()
                    .putString("sound_alarms", json).apply();
            try {
                android.content.Context dp = activity.createDeviceProtectedStorageContext();
                if (dp != null) dp.getSharedPreferences("muslim_dp", Context.MODE_PRIVATE).edit()
                        .putString("sound_alarms", json).apply();
            } catch (Exception e) {
            }
            AdhanService.scheduleSoundAlarms(activity, new org.json.JSONArray(json));
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void setPrayerConfig(String json) {
        try {
            org.json.JSONObject o = new org.json.JSONObject(json);
            activity.getSharedPreferences("muslim", Context.MODE_PRIVATE).edit()
                    .putString("p_lat", String.valueOf(o.optDouble("lat", 999)))
                    .putString("p_lon", String.valueOf(o.optDouble("lon", 999)))
                    .putString("p_method", o.optString("method", "egypt"))
                    .putString("p_asr", o.optString("asr", "standard"))
                    .putString("p_tz", o.optString("tz", ""))
                    .apply();
            MuslimWidget.updateAll(activity);
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void testAdhan(String sound) {
        try {
            android.content.Intent svc = new android.content.Intent(activity, AdhanService.class);
            svc.putExtra("sound", sound);
            svc.putExtra("label", "تجربة الأذان");
            if (Build.VERSION.SDK_INT >= 26) activity.startForegroundService(svc);
            else activity.startService(svc);
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void stopAdhan() {
        try {
            activity.stopService(new android.content.Intent(activity, AdhanService.class));
        } catch (Exception e) {
        }
    }



    private static android.speech.tts.TextToSpeech tts;
    private static boolean ttsReady = false;
    private static boolean ttsArOk = false;
    private static float ttsPitch = 0.9f;
    private static float ttsRate = 0.92f;

    @JavascriptInterface
    public void setVoice(final float pitch, final float rate) {
        ttsPitch = pitch;
        ttsRate = rate;
        try { if (tts != null) { tts.setPitch(pitch); tts.setSpeechRate(rate); } } catch (Exception e) {}
    }

    @JavascriptInterface
    public void speak(final String text) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    if (tts == null) {
                        tts = new android.speech.tts.TextToSpeech(activity,
                                new android.speech.tts.TextToSpeech.OnInitListener() {
                                    @Override
                                    public void onInit(int status) {
                                        ttsReady = status == android.speech.tts.TextToSpeech.SUCCESS;
                                        if (!ttsReady) {
                                            js("window.__tts && window.__tts('error')");
                                            return;
                                        }
                                        int r = tts.setLanguage(new java.util.Locale("ar", "EG"));
                                        ttsArOk = r != android.speech.tts.TextToSpeech.LANG_MISSING_DATA
                                                && r != android.speech.tts.TextToSpeech.LANG_NOT_SUPPORTED;
                                        if (!ttsArOk) {
                                            js("window.__tts && window.__tts('noarabic')");
                                            return;
                                        }
                                        tts.setPitch(ttsPitch);
                                        tts.setSpeechRate(ttsRate);
                                        tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "muslim");
                                    }
                                });
                        return;
                    }
                    if (!ttsReady) { js("window.__tts && window.__tts('error')"); return; }
                    if (!ttsArOk) { js("window.__tts && window.__tts('noarabic')"); return; }
                    tts.setPitch(ttsPitch);
                    tts.setSpeechRate(ttsRate);
                    tts.speak(text, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "muslim");
                } catch (Exception e) {
                    js("window.__tts && window.__tts('error')");
                }
            }
        });
    }

    @JavascriptInterface
    public void stopSpeak() {
        try { if (tts != null) tts.stop(); } catch (Exception e) {}
    }

    @JavascriptInterface
    public String platform() {
        return "android:" + Build.VERSION.SDK_INT;
    }

    @JavascriptInterface
    public String mediaPath() {
        return mediaDir.getAbsolutePath();
    }

    @JavascriptInterface
    public void keepScreenOn(boolean on) {
        activity.keepScreenOn(on);
    }

    @JavascriptInterface
    public void toast(final String msg) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(activity, msg, Toast.LENGTH_SHORT).show();
            }
        });
    }

    /** Does a file already exist in the app's media folder? */
    @JavascriptInterface
    public boolean hasFile(String name) {
        File f = new File(mediaDir, name);
        return f.isFile() && f.length() > 1024;
    }

    @JavascriptInterface
    public long totalSize(String sub) {
        try {
            File d = dirFor(sub);
            File[] fs = d.listFiles();
            if (fs == null) return 0;
            long s = 0;
            for (File f : fs) s += f.length();
            return s;
        } catch (Exception e) {
            return 0;
        }
    }

    @JavascriptInterface
    public long fileSize(String name) {
        File f = new File(mediaDir, name);
        return f.isFile() ? f.length() : -1;
    }

    @JavascriptInterface
    public void deleteFile(String name) {
        File f = new File(mediaDir, name);
        if (f.isFile()) f.delete();
    }

    private final java.util.Map<String, boolean[]> active = new java.util.HashMap<String, boolean[]>();

    private File dirFor(String sub) {
        if (sub == null || sub.length() == 0) return mediaDir;
        File d = new File(mediaDir, sub);
        if (!d.exists()) d.mkdirs();
        return d;
    }

    @JavascriptInterface
    public int countFiles(String sub) {
        try {
            File d = dirFor(sub);
            String[] fs = d.list();
            if (fs == null) return 0;
            int n = 0;
            for (String f : fs) {
                if (f.endsWith(".mp3") || f.endsWith(".opus")) n++;
            }
            return n;
        } catch (Exception e) {
            return 0;
        }
    }

    @JavascriptInterface
    public void deleteFolder(String sub) {
        try {
            File d = dirFor(sub);
            File[] fs = d.listFiles();
            if (fs != null) for (File f : fs) f.delete();
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void cancelDownload(String id) {
        boolean[] flag = active.get(id);
        if (flag != null) flag[0] = true;
    }

    /** ينزّل ملفًا داخل مجلد فرعي ويبلّغ JS عبر window.__dlcb(id, status, pct, done, total) */
    @JavascriptInterface
    public void downloadTo(final String url, final String subdir, final String name,
                           final String id, final String callback) {
        final boolean[] cancel = new boolean[]{false};
        active.put(id, cancel);
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection conn = null;
                File dir = dirFor(subdir);
                File tmp = new File(dir, name + ".part");
                File out = new File(dir, name);
                try {
                    conn = (HttpURLConnection) new URL(url).openConnection();
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "MuslimApp/1.0");
                    conn.setInstanceFollowRedirects(true);
                    int code = conn.getResponseCode();
                    if (code < 200 || code >= 300) {
                        noteDownloadError("HTTP " + code, url);
                        js(callback + "('" + id + "','error','HTTP " + code + "',0,0)");
                        return;
                    }
                    long total = conn.getContentLength();
                    InputStream in = conn.getInputStream();
                    FileOutputStream fos = new FileOutputStream(tmp);
                    byte[] buf = new byte[32768];
                    long done = 0;
                    int n;
                    long lastReport = 0;
                    while ((n = in.read(buf)) > 0) {
                        if (cancel[0]) {
                            fos.close();
                            tmp.delete();
                            js(callback + "('" + id + "','cancel',0," + done + "," + total + ")");
                            return;
                        }
                        fos.write(buf, 0, n);
                        done += n;
                        long now = System.currentTimeMillis();
                        if (now - lastReport > 350) {
                            lastReport = now;
                            int pct = total > 0 ? (int) (done * 100 / total) : -1;
                            js(callback + "('" + id + "','progress'," + pct + "," + done + "," + total + ")");
                        }
                    }
                    fos.flush();
                    fos.close();
                    in.close();
                    if (tmp.length() < 1024) {
                        tmp.delete();
                        noteDownloadError("ملف فاضي (" + tmp.length() + " بايت)", url);
                        js(callback + "('" + id + "','error','ملف فاضي',0,0)");
                        return;
                    }
                    if (out.exists()) out.delete();
                    tmp.renameTo(out);
                    js(callback + "('" + id + "','done',100," + out.length() + "," + out.length() + ")");
                } catch (Exception e) {
                    try {
                        if (tmp.exists()) tmp.delete();
                    } catch (Exception ignored) {
                    }
                    String msg = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                    noteDownloadError(msg, url);
                    msg = msg.replace("'", " ").replace("\"", " ");
                    js(callback + "('" + id + "','error','" + msg + "',0,0)");
                } finally {
                    if (conn != null) conn.disconnect();
                    active.remove(id);
                }
            }
        }, "download-" + id).start();
    }

    /** الحجم الحقيقي للملف على السيرفر قبل التحميل: window.__szcb(url, bytes) */
    @JavascriptInterface
    public void sizeOf(final String url, final String callback) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection conn = null;
                long len = -1;
                try {
                    conn = (HttpURLConnection) new URL(url).openConnection();
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(15000);
                    conn.setRequestMethod("HEAD");
                    conn.setRequestProperty("User-Agent", "MuslimApp/1.0");
                    conn.setInstanceFollowRedirects(true);
                    int code = conn.getResponseCode();
                    if (code >= 200 && code < 400) len = conn.getContentLength();
                } catch (Exception e) {
                    len = -1;
                } finally {
                    if (conn != null) conn.disconnect();
                }
                js(callback + "('" + url.replace("\\", "\\\\").replace("'", "") + "'," + len + ")");
            }
        }, "sizeOf").start();
    }

    /** تخزين دائم مستقل عن الـWebView (SharedPreferences) */
    @JavascriptInterface
    public String prefGet(String key) {
        try {
            return activity.getSharedPreferences("muslim_store", 0).getString(key, null);
        } catch (Exception e) {
            return null;
        }
    }

    @JavascriptInterface
    public void prefSet(String key, String value) {
        try {
            activity.getSharedPreferences("muslim_store", 0).edit().putString(key, value).apply();
        } catch (Exception e) {
        }
    }

    @JavascriptInterface
    public void prefDel(String key) {
        try {
            activity.getSharedPreferences("muslim_store", 0).edit().remove(key).apply();
        } catch (Exception e) {
        }
    }

    /** هل الاتصال الحالي واي فاي؟ (للتنزيل التلقائي) */
    @JavascriptInterface
    public boolean isWifi() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager)
                    activity.getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
            android.net.NetworkInfo ni = cm.getActiveNetworkInfo();
            if (ni == null || !ni.isConnected()) return false;
            return ni.getType() == android.net.ConnectivityManager.TYPE_WIFI ||
                   ni.getType() == android.net.ConnectivityManager.TYPE_ETHERNET;
        } catch (Exception e) {
            return false;
        }
    }

    @JavascriptInterface
    public boolean isOnline() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager)
                    activity.getSystemService(android.content.Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            if (android.os.Build.VERSION.SDK_INT >= 23) {
                android.net.Network net = cm.getActiveNetwork();
                if (net == null) return false;
                android.net.NetworkCapabilities nc = cm.getNetworkCapabilities(net);
                if (nc == null) return false;
                boolean hasNet = nc.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET);
                boolean up = nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI)
                        || nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_CELLULAR)
                        || nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_ETHERNET)
                        || nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_VPN);
                if (hasNet && up) return true;
            }
            android.net.NetworkInfo ni = cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Exception e) {
            /* لو الفحص نفسه وقع (صلاحية أو استثناء) ما نبلغش إن الجهاز أوفلاين —
               نرجّع true ونسيب محاولة التنزيل نفسها تبان نتيجتها */
            return true;
        }
    }

    /** المساحة الفاضية على الجهاز بالبايت */
    @JavascriptInterface
    public long freeBytes() {
        try {
            android.os.StatFs st = new android.os.StatFs(mediaDir.getAbsolutePath());
            return st.getAvailableBytes();
        } catch (Exception e) {
            return -1;
        }
    }

    @JavascriptInterface
    public void download(final String url, final String name, final String callback) {
        downloadTo(url, "", name, "single", "__dlcb");
    }

    @JavascriptInterface
    public void requestLocation(String callback) {
        pendingLocationCallback = callback;
        if (Build.VERSION.SDK_INT >= 23 &&
                activity.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                        != PackageManager.PERMISSION_GRANTED) {
            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    activity.requestPermissions(
                            new String[]{Manifest.permission.ACCESS_FINE_LOCATION,
                                    Manifest.permission.ACCESS_COARSE_LOCATION}, 71);
                }
            });
            return;
        }
        deliverLocation();
    }

    /** توزيع نتيجة الإذن حسب نوع الطلب: ٧١ موقع، ٧٢ إشعارات. */
    public void onPermissionResult(int requestCode, boolean granted) {
        if (requestCode == 71) onLocationPermission(granted);
        /* الإشعارات (٧٢/٧٣): لازم التطبيق يعرف إن المستخدم رفض، يقولله إيه اللي مش هيشتغل وإزاي يفعّلها */
        if (requestCode == 72 || requestCode == 73) {
            final int rc = requestCode;
            final boolean g = granted;
            try {
                activity.runOnUiThread(new Runnable() {
                    @Override public void run() {
                        try {
                            web.evaluateJavascript("(function(){try{if(window.__perm)window.__perm(" + rc + "," + g + ");}catch(e){}})()", null);
                        } catch (Exception e) {
                        }
                    }
                });
            } catch (Exception e) {
            }
        }
    }

    /** هل الجهاز عنده حساس اتجاه؟ */
    @JavascriptInterface
    public boolean hasCompass() {
        try {
            if (sensorManager == null) {
                sensorManager = (android.hardware.SensorManager)
                        activity.getSystemService(Context.SENSOR_SERVICE);
            }
            if (sensorManager == null) return false;
            return sensorManager.getDefaultSensor(android.hardware.Sensor.TYPE_ROTATION_VECTOR) != null
                    || sensorManager.getDefaultSensor(android.hardware.Sensor.TYPE_ORIENTATION) != null;
        } catch (Exception e) {
            return false;
        }
    }

    /** يبدأ بثّ اتجاه الجهاز: بينادي window.__hdg(degrees, accuracy) */
    @JavascriptInterface
    public void watchHeading() {
        try {
            if (sensorManager == null) {
                sensorManager = (android.hardware.SensorManager)
                        activity.getSystemService(Context.SENSOR_SERVICE);
            }
            if (sensorManager == null) return;
            if (headingSensor == null) {
                headingSensor = sensorManager.getDefaultSensor(android.hardware.Sensor.TYPE_ROTATION_VECTOR);
            }
            if (headingSensor == null) {
                headingSensor = sensorManager.getDefaultSensor(android.hardware.Sensor.TYPE_ORIENTATION);
            }
            if (headingSensor == null) return;
            if (headingListener == null) {
                headingListener = new android.hardware.SensorEventListener() {
                    private final float[] rot = new float[9];
                    private final float[] ori = new float[3];

                    @Override
                    public void onSensorChanged(android.hardware.SensorEvent e) {
                        try {
                            float deg;
                            if (e.sensor.getType() == android.hardware.Sensor.TYPE_ROTATION_VECTOR) {
                                android.hardware.SensorManager.getRotationMatrixFromVector(rot, e.values);
                                android.hardware.SensorManager.getOrientation(rot, ori);
                                deg = (float) Math.toDegrees(ori[0]);
                            } else {
                                deg = e.values[0];
                            }
                            if (deg < 0) deg += 360f;
                            if (deg >= 360f) deg -= 360f;
                            js("window.__hdg&&window.__hdg(" + deg + "," + headingAccuracy + ")");
                        } catch (Exception ignored) {
                        }
                    }

                    @Override
                    public void onAccuracyChanged(android.hardware.Sensor sensor, int accuracy) {
                        headingAccuracy = accuracy;
                    }
                };
            }
            sensorManager.registerListener(headingListener, headingSensor,
                    android.hardware.SensorManager.SENSOR_DELAY_UI);
        } catch (Exception ignored) {
        }
    }

    /** يوقف بثّ الاتجاه */
    @JavascriptInterface
    public void stopHeading() {
        try {
            if (sensorManager != null && headingListener != null) {
                sensorManager.unregisterListener(headingListener);
            }
        } catch (Exception ignored) {
        }
    }

    /** يقفل مستمع الموقع والـTTS. بينادى من onDestroy. */
    public void cleanup() {
        stopHeading();
        stopLocation();
        try {
            if (tts != null) {
                tts.stop();
                tts.shutdown();
            }
        } catch (Exception e) {
        }
        tts = null;
        ttsReady = false;
    }

    private void stopLocation() {
        try {
            if (locManager != null && locListener != null) locManager.removeUpdates(locListener);
        } catch (Exception e) {
        }
        locManager = null;
        locListener = null;
    }

    public void onLocationPermission(boolean granted) {
        if (!granted) {
            String cb = pendingLocationCallback;
            pendingLocationCallback = null;
            if (cb != null) js(cb + "('denied')");
            return;
        }
        deliverLocation();
    }

    private void deliverLocation() {
        final String cb = pendingLocationCallback;
        pendingLocationCallback = null;
        try {
            final LocationManager lm = (LocationManager) activity.getSystemService(Context.LOCATION_SERVICE);
            Location best = null;
            for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
                try {
                    Location l = lm.getLastKnownLocation(p);
                    if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
                } catch (SecurityException ignored) {
                } catch (Exception ignored) {
                }
            }
            if (best != null && cb != null) {
                js(cb + "('ok'," + best.getLatitude() + "," + best.getLongitude() + ")");
                return;
            }
            stopLocation();
            final String[] providers = new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER};
            final boolean[] done = new boolean[]{false};
            final LocationListener listener = new LocationListener() {
                @Override
                public void onLocationChanged(Location l) {
                    if (done[0]) return;
                    done[0] = true;
                    stopLocation();
                    if (cb != null) js(cb + "('ok'," + l.getLatitude() + "," + l.getLongitude() + ","
                            + l.getAccuracy() + "," + l.getTime() + ")");
                }

                @Override
                public void onStatusChanged(String provider, int status, Bundle extras) {
                }

                @Override
                public void onProviderEnabled(String provider) {
                }

                @Override
                public void onProviderDisabled(String provider) {
                }
            };
            boolean asked = false;
            for (String p : providers) {
                try {
                    if (lm.isProviderEnabled(p)) {
                        lm.requestLocationUpdates(p, 1000, 0, listener);
                        asked = true;
                    }
                } catch (Exception ignored) {
                }
            }
            if (asked) {
                locManager = lm;
                locListener = listener;
            }
            if (!asked && cb != null) js(cb + "('unavailable')");
        } catch (Exception e) {
            if (cb != null) js(cb + "('unavailable')");
        }
    }

    /** نداء شبكة يدوي فقط: بيتنفذ لما المستخدم يدوس، وبيرجّع النص لصفحة الويب. */
    @JavascriptInterface
    public void httpGet(final String url, final String cb) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                String out = "";
                HttpURLConnection c = null;
                try {
                    URL u = new URL(url);
                    c = (HttpURLConnection) u.openConnection();
                    c.setConnectTimeout(12000);
                    c.setReadTimeout(15000);
                    c.setInstanceFollowRedirects(true);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13)");
                    InputStream in = c.getInputStream();
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                    byte[] b = new byte[8192];
                    int n;
                    while ((n = in.read(b)) > 0) bo.write(b, 0, n);
                    in.close();
                    out = new String(bo.toByteArray(), "UTF-8");
                } catch (Exception e) {
                    out = "";
                } finally {
                    if (c != null) c.disconnect();
                }
                js("window.__netCb && window.__netCb(" + org.json.JSONObject.quote(cb) + "," +
                   org.json.JSONObject.quote(out) + ");");
            }
        }).start();
    }

    /** تفعيل/تعطيل عدّ السبحة بأزرار الصوت. */
    @JavascriptInterface
    public void tasbihKeys(final boolean on) {
        activity.tasbihKeys = on;
    }
}
