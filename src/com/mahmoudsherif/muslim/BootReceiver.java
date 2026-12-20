package com.mahmoudsherif.muslim;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * مستقبل مستقل للإقلاع: يعيد جدولة كل الأذان والتنبيهات من الإعدادات المحفوظة
 * من غير ما المستخدم يفتح التطبيق. مستقل عن AdhanService$BootReceiver عشان
 * أسماء الكلاسات الداخلية بتختلف بين الأجهزة/الإصدارات.
 */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent == null ? "" : String.valueOf(intent.getAction());
        try {
            AdhanService.rescheduleAll(ctx);
        } catch (Exception e) {
        }
        /* لو لسه مفيش أي منبّه بعد الجدولة، بنأجّل محاولة تانية قريبة */
        try {
            Watchdog.scheduleCheck(ctx, a.indexOf("BOOT") >= 0 ? 3 : 30);
        } catch (Exception e) {
        }
    }
}
