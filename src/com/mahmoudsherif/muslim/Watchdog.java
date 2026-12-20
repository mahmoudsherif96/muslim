package com.mahmoudsherif.muslim;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/**
 * حرس جدولة: كل ٦ ساعات بيتأكد إن فيه منبّهات مسجّلة فعلًا، ولو مفيش بيعيد الجدولة.
 * كمان بيشتغل كطوق نجاة لو مستقبل الإقلاع ما اشتغلش (توفير بطارية أو قيود الشركة).
 */
public class Watchdog extends BroadcastReceiver {

    public static final int REQ_PERIODIC = 9100;
    public static final int REQ_RETRY = 9101;

    static PendingIntent pi(Context ctx, int flags, int req, String action) {
        Intent i = new Intent(ctx, Watchdog.class);
        i.setAction(action);
        return PendingIntent.getBroadcast(ctx, req, i, flags | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** فحص مؤجّل بعد دقايق محددة. */
    public static void scheduleCheck(Context ctx, int minutes) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
            long at = System.currentTimeMillis() + Math.max(1, minutes) * 60000L;
            am.set(AlarmManager.RTC_WAKEUP, at, pi(ctx, flags, REQ_RETRY, "watchdog.retry"));
        } catch (Exception e) {
        }
    }

    /** الفحص الدوري (كل ٦ ساعات) — يتسجّل من التطبيق نفسه. */
    public static void arm(Context ctx) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;
            am.setInexactRepeating(AlarmManager.RTC_WAKEUP,
                    System.currentTimeMillis() + 6 * 3600 * 1000L,
                    6 * 3600 * 1000L, pi(ctx, flags, REQ_PERIODIC, "watchdog.periodic"));
        } catch (Exception e) {
        }
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        /* منبّه النظام بيرجع أقرب منبّه في الجهاز كله مش بتاعنا — فبنقيس على
           وقت آخر جدولة ناجحة اتسجّل في التخزين بدل getNextAlarmClock */
        boolean stale = false;
        long last = 0;
        try {
            last = ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE).getLong("lastSchedAt", 0L);
            long now = System.currentTimeMillis();
            stale = (last == 0L) || (now - last > 24L * 3600L * 1000L);
        } catch (Exception e) {
        }
        try {
            if (stale) {
                AdhanService.rescheduleAll(ctx);
                AdhanService.bootLog(ctx, "حرس: الجدولة فات عليها أكتر من ٢٤ ساعة — أعدت");
                long after = 0;
                try {
                    after = ctx.getSharedPreferences("muslim", Context.MODE_PRIVATE).getLong("lastSchedAt", 0L);
                } catch (Exception e) {
                }
                if (after == last) scheduleCheck(ctx, 60);
            }
        } catch (Exception e) {
        }
        try {
            arm(ctx);
        } catch (Exception e) {
        }
    }
}
