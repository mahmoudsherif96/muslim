package com.mahmoudsherif.muslim;

/** عدّاد ضغطتَي زر الصوت: ضغطتان خلال ثانية واحدة = إشارة إيقاف الأذان.
 *  منطق خالص من غير أندرويد، عشان يتّختبر على الجافا العادية. */
public class VolumeTap {

    public static final long WINDOW_MS = 1000L;

    private long lastMs = 0L;
    private boolean hasLast = false;
    private int count = 0;

    /** بترجع true لما الضغطة الحالية تكمّل الضغطتين. */
    public boolean note(long nowMs) {
        if (hasLast && nowMs >= lastMs && nowMs - lastMs <= WINDOW_MS) {
            count++;
        } else {
            count = 1;
        }
        lastMs = nowMs;
        hasLast = true;
        if (count >= 2) {
            count = 0;
            hasLast = false;
            return true;
        }
        return false;
    }

    public void reset() {
        lastMs = 0L;
        hasLast = false;
        count = 0;
    }
}
