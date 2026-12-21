package com.mahmoudsherif.muslim;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

/** ويدجت الشاشة الرئيسية: يعرض الصلاة القادمة والتاريخ الهجري من بيانات حسبها التطبيق. */
public class MuslimWidget extends BroadcastReceiver {

    public static final String ACTION_TICK = "com.mahmoudsherif.muslim.WIDGET_TICK";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(intent.getAction())
                || ACTION_TICK.equals(intent.getAction())
                || intent.getAction() == null) {
            updateAll(ctx);
        }
    }

    public static void updateAll(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            ComponentName cn = new ComponentName(ctx, MuslimWidget.class);
            int[] ids = mgr.getAppWidgetIds(cn);
            for (int id : ids) mgr.updateAppWidget(id, build(ctx));
        } catch (Exception e) {
        }
    }

    static final String[] NAMES = {"الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"};
    static final String[] KEYS = {"fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"};

    /** يحسب المواقيت محليًا في جافا بدل ما يعتمد على آخر مرة التطبيق اتفتح فيها */
    static String[] compute(Context ctx, SharedPreferences sp) {
        try {
            double lat = Double.parseDouble(sp.getString("p_lat", "999"));
            double lon = Double.parseDouble(sp.getString("p_lon", "999"));
            if (lat > 900 || lon > 900) return null;
            String method = sp.getString("p_method", "egypt");
            String asr = sp.getString("p_asr", "standard");
            String tzId = sp.getString("p_tz", "");
            /* فاضي معناها مفيش مدينة متظبطة — نرجع لتوقيت الجهاز، مش GMT */
            java.util.TimeZone tz = (tzId == null || tzId.length() == 0)
                    ? java.util.TimeZone.getDefault() : java.util.TimeZone.getTimeZone(tzId);
            Calendar now = Calendar.getInstance(tz);
            double tzHours = tz.getOffset(now.getTimeInMillis()) / 3600000.0;
            double[] t = PrayerCalc.times(now, lat, lon, tzHours, method, asr);
            int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
            int pick = -1;
            for (int i = 0; i < t.length; i++) {
                if (i == 1) continue; /* الشروق مش صلاة */
                if (Double.isNaN(t[i])) continue;
                int m = (int) Math.round(((t[i] % 24) + 24) % 24 * 60);
                if (m > nowMin) { pick = i; break; }
            }
            String name, time;
            if (pick >= 0) {
                name = NAMES[pick];
                time = PrayerCalc.fmt(t[pick], KEYS[pick]);
            } else {
                Calendar tm = (Calendar) now.clone();
                tm.add(Calendar.DAY_OF_YEAR, 1);
                double[] t2 = PrayerCalc.times(tm, lat, lon, tzHours, method, asr);
                name = "الفجر";
                time = PrayerCalc.fmt(t2[0], "fajr");
            }
            int[] hj = PrayerCalc.hijri(now.get(Calendar.YEAR), now.get(Calendar.MONTH) + 1, now.get(Calendar.DAY_OF_MONTH));
            String hijri = PrayerCalc.arDigits(String.valueOf(hj[2])) + " " + PrayerCalc.HIJRI_MONTHS[Math.max(0, Math.min(11, hj[1] - 1))] + " " + PrayerCalc.arDigits(String.valueOf(hj[0])) + "هـ";
            StringBuilder other = new StringBuilder();
            int cnt = 0;
            for (int i = 0; i < t.length && cnt < 3; i++) {
                if (i == 1 || Double.isNaN(t[i])) continue;
                if (other.length() > 0) other.append(" · ");
                other.append(NAMES[i]).append(" ").append(PrayerCalc.fmt(t[i], KEYS[i]));
                cnt++;
            }
            return new String[]{name, time, hijri, other.toString()};
        } catch (Exception e) {
            return null;
        }
    }

    public static RemoteViews build(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE);
        RemoteViews rv = new RemoteViews(ctx.getPackageName(), R.layout.widget_muslim);
        String[] live = compute(ctx, sp);
        rv.setTextViewText(R.id.w_prayer, live != null ? live[0] : sp.getString("w_next_name", "الصلاة القادمة"));
        rv.setTextViewText(R.id.w_time, live != null ? live[1] : sp.getString("w_next_time", "—"));
        rv.setTextViewText(R.id.w_hijri, live != null ? live[2] : sp.getString("w_hijri", ""));
        rv.setTextViewText(R.id.w_other, live != null ? live[3] : sp.getString("w_other", ""));
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, flags);
        rv.setOnClickPendingIntent(R.id.w_root, pi);
        return rv;
    }

    /* ---------- تنبيهات الصلاة ---------- */

    /** بيجدول تنبيهات عامة: كل عنصر {at, title, body, id}. */
    public static void scheduleReminders(Context ctx, JSONArray list) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
        /* نلغي كل التنبيهات القديمة الأول */
        for (int i = 0; i < 40; i++) {
            Intent old = new Intent(ctx, ReminderReceiver.class);
            PendingIntent opi = PendingIntent.getBroadcast(ctx, 5000 + i, old, flags | PendingIntent.FLAG_UPDATE_CURRENT);
            am.cancel(opi);
        }
        if (list == null) return;
        try {
            ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE).edit()
                    .putString("reminders_at", list.toString()).apply();
            try {
                android.content.Context dp = ctx.createDeviceProtectedStorageContext();
                if (dp != null) dp.getSharedPreferences("muslim_dp", Context.MODE_PRIVATE).edit()
                        .putString("reminders_at", list.toString()).apply();
            } catch (Exception e) {
            }
        } catch (Exception e) {
        }
        for (int i = 0; i < list.length() && i < 40; i++) {
            try {
                JSONObject o = list.getJSONObject(i);
                long at = o.getLong("at");
                if (at < System.currentTimeMillis() + 5000) continue;
                Intent it = new Intent(ctx, ReminderReceiver.class);
                it.putExtra("title", o.optString("title", "مسلم"));
                it.putExtra("body", o.optString("body", ""));
                it.putExtra("bg", o.optString("bg", ""));
                it.putExtra("kind", o.optString("kind", ""));
                it.putExtra("id", 5000 + i);
                PendingIntent pi = PendingIntent.getBroadcast(ctx, 5000 + i, it, flags | PendingIntent.FLAG_UPDATE_CURRENT);
                try {
                    if (Build.VERSION.SDK_INT >= 23) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                    else am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
                } catch (SecurityException se) {
                    am.setWindow(AlarmManager.RTC_WAKEUP, at, 600000L, pi);
                }
            } catch (Exception e) {
            }
        }
    }

    public static void scheduleAlarms(Context ctx, JSONArray times, int minutesBefore, boolean enabled) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        for (int i = 0; i < 40; i++) {
            Intent it = new Intent(ctx, NotifReceiver.class);
            int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 100 + i, it, flags | PendingIntent.FLAG_UPDATE_CURRENT);
            am.cancel(pi);
        }
        if (!enabled || times == null) return;
        for (int i = 0; i < times.length() && i < 40; i++) {
            try {
                JSONObject o = times.getJSONObject(i);
                long at = o.getLong("at") - minutesBefore * 60000L;
                if (at < System.currentTimeMillis() + 5000) continue;
                Intent it = new Intent(ctx, NotifReceiver.class);
                it.putExtra("name", o.optString("name", "الصلاة"));
                it.putExtra("time", o.optString("time", ""));
                it.putExtra("minutes", minutesBefore);
                int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
                PendingIntent pi = PendingIntent.getBroadcast(ctx, 100 + i, it,
                        flags | PendingIntent.FLAG_UPDATE_CURRENT);
                try {
                    if (Build.VERSION.SDK_INT >= 23) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
                    }
                } catch (SecurityException se) {
                    am.setWindow(AlarmManager.RTC_WAKEUP, at, 600000L, pi);
                }
            } catch (Exception e) {
            }
        }
    }

    /** تنبيه عام (صيام / أذكار): العنوان والنص بييجوا مع الـIntent. */
    public static class ReminderReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            notifyNow(ctx, intent.getStringExtra("title"), intent.getStringExtra("body"),
                    intent.getIntExtra("id", 5000), intent.getStringExtra("bg"), intent.getStringExtra("kind"));
        }
    }

    /** بينشئ إشعار في قناة التنبيهات — بيستخدمه التذكير والسبحة. */
    public static void notifyNow(Context ctx, String title, String body, int id) {
        notifyNow(ctx, title, body, id, null, null);
    }

    /** نفس التنبيه، ومعاه خلفية: الشاشة الكاملة بتفتح بنفس صورة النوع ده. */
    public static void notifyNow(Context ctx, String title, String body, int id, String bg, String kind) {
        {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            boolean full = bg != null && bg.length() > 0;
            String ch = full ? "reminders_full" : "reminders";
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel c = new NotificationChannel(ch, "تنبيهات الصيام والأذكار",
                        full ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT);
                c.setSound(null, null);
                c.enableVibration(false);
                nm.createNotificationChannel(c);
            }
            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
            PendingIntent pi = PendingIntent.getActivity(ctx, id, open, flags);
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) b = new Notification.Builder(ctx, ch);
            else b = new Notification.Builder(ctx);
            b.setContentTitle(title == null ? "مسلم" : title)
                    .setContentText(body == null ? "" : body)
                    .setSmallIcon(R.drawable.ic_notif)
                    .setAutoCancel(true)
                    .setContentIntent(pi);
            if (Build.VERSION.SDK_INT >= 16) b.setPriority(full ? Notification.PRIORITY_HIGH : Notification.PRIORITY_DEFAULT);
            if (full) {
                try {
                    Intent fs = new Intent(ctx, AdhanActivity.class);
                    fs.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                    fs.putExtra("label", body == null ? "" : body);
                    fs.putExtra("word", wordFor(kind));
                    fs.putExtra("kind", kind == null ? "reminder" : kind);
                    fs.putExtra("bg", bg);
                    PendingIntent fpi = PendingIntent.getActivity(ctx, 900 + id, fs, flags | PendingIntent.FLAG_UPDATE_CURRENT);
                    b.setFullScreenIntent(fpi, true);
                } catch (Exception e) {
                }
            }
            nm.notify(id, b.build());
        }
    }

    /** الكلمة الكبيرة اللي بتظهر في نص الشاشة حسب نوع التنبيه. */
    public static String wordFor(String kind) {
        if ("fasting".equals(kind)) return "الصيام";
        if ("adhkar".equals(kind)) return "الأذكار";
        if ("preadhan".equals(kind)) return "قبل الأذان";
        if ("salawat".equals(kind)) return "ﷺ";
        return "تنبيه";
    }

    public static class NotifReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            String name = intent.getStringExtra("name");
            String time = intent.getStringExtra("time");
            int minutes = intent.getIntExtra("minutes", 10);
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel("prayer", "مواقيت الصلاة",
                        NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("تنبيه قبل الأذان");
                nm.createNotificationChannel(ch);
            }
            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, flags);
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                b = new Notification.Builder(ctx, "prayer");
            } else {
                b = new Notification.Builder(ctx);
            }
            b.setContentTitle("اقترب وقت " + name)
                    .setContentText("بعد " + minutes + " دقيقة — " + time)
                    .setSmallIcon(R.drawable.ic_notif)
                    .setAutoCancel(true)
                    .setContentIntent(pi);
            if (Build.VERSION.SDK_INT >= 16) b.setPriority(Notification.PRIORITY_HIGH);
            try {
                Intent fs = new Intent(ctx, AdhanActivity.class);
                fs.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                fs.putExtra("label", "بعد " + minutes + " دقيقة — " + time);
                fs.putExtra("word", "اقترب وقت " + name);
                fs.putExtra("kind", "preadhan");
                fs.putExtra("bg", "bg/n_preadhan.webp");
                PendingIntent fpi = PendingIntent.getActivity(ctx, 900 + minutes, fs, flags | PendingIntent.FLAG_UPDATE_CURRENT);
                b.setFullScreenIntent(fpi, true);
            } catch (Exception e) {
            }
            nm.notify(1000 + minutes, b.build());
        }
    }
}
