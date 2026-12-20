# -*- coding: utf-8 -*-
"""يبني جدول غرر الشهور الهجرية جوه js/core.js.

- الشهور اللي دار الإفتاء المصرية أعلنتها: التاريخ من بيان الدار نفسه (src=iftar)
  ومعاه تاريخ البيان (ann).
- الشهور اللي لسه ما اتعلنتش: بتتحسب بالخوارزمية الجدولية اللي في التطبيق (src=est)
  وبتتعرض في التطبيق على إنها «تقديري لحد ما يُعلن».
يشتغل أكتر من مرة بأمان: بيستبدل البلوك اللي بين العلامتين.
"""
import datetime, json, math, os

CORE = "/home/sandbox/app/assets/js/core.js"
START = "/* HIJRI-TABLE-START */"
END = "/* HIJRI-TABLE-END */"

# بيان دار الإفتاء المصرية: (سنة هجرية، شهر هجري، أول يوم ميلادي، تاريخ البيان)
ANNOUNCED = [
    (1448, 1, "2026-06-16", "2026-06-15"),
    (1448, 2, "2026-07-15", "2026-07-14"),
    (1448, 3, "2026-08-13", "2026-08-12"),
    (1448, 4, "2026-09-12", "2026-09-11"),
    (1448, 5, "2026-10-12", "2026-10-11"),
    (1448, 6, "2026-11-11", "2026-11-09"),
    (1448, 7, "2026-12-10", "2026-12-09"),
]

# نفس خوارزمية التطبيق (تحويل ميلادي -> هجري) عشان التقديرات تبقى متسقة معاه
def julian(y, m, d):
    if m <= 2:
        y -= 1
        m += 12
    A = y // 100
    B = 2 - A + A // 4
    return math.floor(365.25 * (y + 4716)) + math.floor(30.6001 * (m + 1)) + d + B - 1524.5


def greg_to_hijri(y, m, d):
    jd = julian(y, m, d) + 2
    l = math.floor(jd) - 1948440 + 10632
    n = math.floor((l - 1) / 10631)
    l = l - 10631 * n + 354
    j = (math.floor((10985 - l) / 5316)) * (math.floor((50 * l) / 17719)) + \
        (math.floor(l / 5670)) * (math.floor((43 * l) / 15238))
    l = l - (math.floor((30 - j) / 15)) * (math.floor((17719 * j) / 50)) - \
        (math.floor(j / 16)) * (math.floor((15238 * j) / 43)) + 29
    mo = math.floor((24 * l) / 709)
    dd = l - math.floor((709 * mo) / 24)
    yy = 30 * n + j - 30
    return yy, mo, dd


def first_of(hy, hm, after):
    d = after
    for _ in range(800):
        d = d + datetime.timedelta(days=1)
        if greg_to_hijri(d.year, d.month, d.day) == (hy, hm, 1):
            return d
    raise RuntimeError("not found %s-%s" % (hy, hm))


rows = [{"h": [hy, hm], "g": g, "s": "iftar", "a": ann} for hy, hm, g, ann in ANNOUNCED]
# التقديرات: من آخر شهر معلن لحد آخر ١٤٥٠
cur = datetime.date(*map(int, ANNOUNCED[-1][2].split("-")))
hy, hm = ANNOUNCED[-1][0], ANNOUNCED[-1][1] + 1
if hm > 12:
    hm, hy = 1, hy + 1
while (hy, hm) <= (1450, 12):
    d = first_of(hy, hm, cur)
    rows.append({"h": [hy, hm], "g": d.isoformat(), "s": "est", "a": ""})
    cur = d
    hm += 1
    if hm > 12:
        hm, hy = 1, hy + 1

block = START + "\nApp.HIJRI_MONTHS = " + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n" + END

src = open(CORE, encoding="utf-8").read()
if START in src and END in src:
    a = src.index(START)
    b = src.index(END) + len(END)
    src = src[:a] + block + src[b:]
else:
    anchor = "App.HJ_MONTHS = ["
    i = src.index(anchor)
    src = src[:i] + block + "\n\n" + src[i:]
open(CORE, "w", encoding="utf-8").write(src)

ann = sum(1 for r in rows if r["s"] == "iftar")
print("rows", len(rows), "announced", ann, "estimated", len(rows) - ann)
print("first", rows[0], "last", rows[-1])
