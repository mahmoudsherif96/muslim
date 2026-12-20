package com.mahmoudsherif.muslim;

import java.util.Calendar;

/** حساب مواقيت الصلاة في جافا — نفس خوارزمية التطبيق (App.prayerTimes) بالحرف. */
public class PrayerCalc {

    /* زوايا الطرق: {fajr, isha, ishaMinutes} */
    static double[] methodAngles(String m) {
        if ("mwl".equals(m)) return new double[]{18, 17, 0};
        if ("ummqura".equals(m)) return new double[]{18.5, 0, 90};
        if ("isna".equals(m)) return new double[]{15, 15, 0};
        if ("karachi".equals(m)) return new double[]{18, 18, 0};
        if ("dubai".equals(m)) return new double[]{18.2, 18.2, 0};
        if ("kuwait".equals(m)) return new double[]{18, 17.5, 0};
        if ("qatar".equals(m)) return new double[]{18, 18, 0};
        if ("turkey".equals(m)) return new double[]{18, 17, 0};
        if ("singapore".equals(m)) return new double[]{20, 18, 0};
        return new double[]{19.5, 17.5, 0}; /* egypt */
    }

    static double julian(int y, int m, int d) {
        if (m <= 2) { y -= 1; m += 12; }
        int A = (int) Math.floor(y / 100.0);
        int B = 2 - A + (int) Math.floor(A / 4.0);
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
    }

    /** يرجع ساعات اليوم العشرية: fajr, sunrise, dhuhr, asr, maghrib, isha (قد تكون NaN) */
    public static double[] times(Calendar date, double lat, double lng, double tzHours, String method, String asrMadhab) {
        double[] ang = methodAngles(method);
        double jd = julian(date.get(Calendar.YEAR), date.get(Calendar.MONTH) + 1, date.get(Calendar.DAY_OF_MONTH)) - lng / (15 * 24);
        double D = jd - 2451545.0;
        double rad = Math.PI / 180;
        double g = (357.529 + 0.98560028 * D) % 360;
        double q = (280.459 + 0.98564736 * D) % 360;
        double L = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360;
        double e = 23.439 - 0.00000036 * D;
        double RA = Math.atan2(Math.cos(e * rad) * Math.sin(L * rad), Math.cos(L * rad)) / rad / 15;
        double decl = Math.asin(Math.sin(e * rad) * Math.sin(L * rad)) / rad;
        double eqt = q / 15 - ((RA % 24) + 24) % 24;
        if (eqt > 12) eqt -= 24;
        if (eqt < -12) eqt += 24;

        double dhuhr = 12 + tzHours - lng / 15 - eqt;
        double latR = lat * rad, decR = decl * rad;

        double sunT = hourAngle(0.833, latR, decR, rad);
        double fajrT = hourAngle(ang[0], latR, decR, rad);
        double ishaT = ang[2] > 0 ? Double.NaN : hourAngle(ang[1], latR, decR, rad);
        double factor = "hanafi".equals(asrMadhab) ? 2 : 1;
        double asrAlt = Math.atan(1 / (factor + Math.tan(Math.abs(latR - decR)))) / rad;
        double asrT = hourAngleUp(asrAlt, latR, decR, rad);

        double fajr = Double.isNaN(fajrT) ? Double.NaN : dhuhr - fajrT;
        double sunrise = Double.isNaN(sunT) ? Double.NaN : dhuhr - sunT;
        double asr = Double.isNaN(asrT) ? Double.NaN : dhuhr + asrT;
        double maghrib = Double.isNaN(sunT) ? Double.NaN : dhuhr + sunT;
        double isha = ang[2] > 0 ? (dhuhr + (Double.isNaN(sunT) ? 0 : sunT) + ang[2] / 60.0)
                : (Double.isNaN(ishaT) ? Double.NaN : dhuhr + ishaT);
        /* قاعدة خطوط العرض العالية: الفجر والعشاء = سُبع الليل لو الزاوية ما تحققتش */
        double nightLen = 24 - (maghrib - sunrise);
        if (!Double.isNaN(sunrise) && !Double.isNaN(maghrib) && nightLen > 0) {
            if (Double.isNaN(fajr)) fajr = sunrise - nightLen / 7;
            if (Double.isNaN(isha) && ishaT == 0) isha = maghrib + nightLen / 7;
        }
        return new double[]{fajr, sunrise, dhuhr, asr, maghrib, isha};
    }

    /* زاوية ساعة لارتفاع موجب (العصر) */
    static double hourAngleUp(double altDeg, double latR, double decR, double rad) {
        double cosH = (Math.sin(altDeg * rad) - Math.sin(latR) * Math.sin(decR)) / (Math.cos(latR) * Math.cos(decR));
        if (cosH > 1 || cosH < -1) return Double.NaN;
        return Math.acos(cosH) / rad / 15;
    }

    static double hourAngle(double angleDeg, double latR, double decR, double rad) {
        double cosH = (-Math.sin(angleDeg * rad) - Math.sin(latR) * Math.sin(decR)) / (Math.cos(latR) * Math.cos(decR));
        if (cosH > 1 || cosH < -1) return Double.NaN;
        return Math.acos(cosH) / rad / 15;
    }

    /** التاريخ الهجري — نفس معادلة App.gregToHijri */
    public static int[] hijri(int y, int m, int d) {
        double jd = julian(y, m, d) + 2;
        int l = (int) Math.floor(jd) - 1948440 + 10632;
        int n = (int) Math.floor((l - 1) / 10631.0);
        l = l - 10631 * n + 354;
        int j = (int) (Math.floor((10985 - l) / 5316.0) * Math.floor((50 * l) / 17719.0)
                + Math.floor(l / 5670.0) * Math.floor((43 * l) / 15238.0));
        l = (int) (l - Math.floor((30 - j) / 15.0) * Math.floor((17719 * j) / 50.0)
                - Math.floor(j / 16.0) * Math.floor((15238 * j) / 43.0) + 29);
        int mo = (int) Math.floor((24 * l) / 709.0);
        int dd = (int) (l - Math.floor((709 * mo) / 24.0));
        int yy = 30 * n + j - 30;
        return new int[]{yy, mo, dd};
    }

    static final String[] HIJRI_MONTHS = {"محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
            "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"};

    public static String arDigits(String s) {
        char[] ar = {'٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'};
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            sb.append(c >= '0' && c <= '9' ? ar[c - '0'] : c);
        }
        return sb.toString();
    }

    /* نفس App.fmtTime بالحرف: ١٢ ساعة + لاحقة حسب الصلاة */
    public static String fmt(double hours, String key) {
        if (Double.isNaN(hours)) return "—";
        double h = ((hours % 24) + 24) % 24;
        int hh = (int) Math.floor(h);
        int mm = (int) Math.round((h - hh) * 60);
        if (mm == 60) { mm = 0; hh = (hh + 1) % 24; }
        String suffix = "ص";
        if ("dhuhr".equals(key)) suffix = "ظ";
        else if ("asr".equals(key) || "maghrib".equals(key) || "isha".equals(key)) suffix = "م";
        int h12 = hh % 12;
        if (h12 == 0) h12 = 12;
        return arDigits(h12 + ":" + (mm < 10 ? "0" + mm : "" + mm)) + " " + suffix;
    }
}
