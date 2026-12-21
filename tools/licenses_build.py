#!/usr/bin/env python3
"""يبني assets/data/licenses.json.br — كل مصدر في التطبيق وترخيصه، بصراحة."""
import json, brotli, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

TEXT = [
 {"name": "نص القرآن الكريم", "src": "تنزيل — tanzil.net", "lic": "يُستخدم بلا تعديل مع نسبة المصدر",
  "url": "https://tanzil.net"},
 {"name": "حصن المسلم (الأذكار والأدعية)", "src": "نسخة rn0x/hisn_almuslim_json على GitHub", "lic": "نسخة إلكترونية من الكتاب المتداول",
  "url": "https://github.com/rn0x/hisn_almuslim_json"},
 {"name": "أسماء الله الحسنى (شرح الخطابي)", "src": "مكتبة موقع Qur'an Gallery — كتاب 95700", "lic": "نصوص منقولة حرفيًا مع رقم الصفحة",
  "url": "https://qurangallery.com/maktabah/book/95700/p/1"},
 {"name": "مناسك الحج والعمرة", "src": "إسلام ويب — صفة الحج (136278)، صفة العمرة (136272)", "lic": "نصوص منقولة حرفيًا مع الروابط",
  "url": "https://www.islamweb.net/ar/article/136278/صفة-الحج"},
 {"name": "مواقيت الإحرام", "src": "إسلام ويب — مختارات الحج: المواقيت الزمانية والمكانية", "lic": "نصوص منقولة حرفيًا مع الروابط",
  "url": "https://islamweb.net/ar/hajj/moktarat/المواقيت-الزمانية-والمكانية"},
 {"name": "الأحاديث وترقيمها", "src": "fawazahmed0/hadith-api (البخاري، مسلم، أبو داود، الترمذي، النسائي، ابن ماجه)", "lic": "مشروع مفتوح على GitHub",
  "url": "https://github.com/fawazahmed0/hadith-api"},
 {"name": "قصص الأنبياء", "src": "البداية والنهاية — ابن كثير", "lic": "نص الكتاب المتداول",
  "url": ""},
 {"name": "القراء وقوائم التلاوة", "src": "mp3quran.net (واجهة القراء)", "lic": "تُبَث التلاوات من خوادم mp3quran.net وقت الطلب",
  "url": "https://mp3quran.net"},
]

AUDIO_OTHER = [
 {"name": "أذكار الصباح والمساء والاستيقاظ، والصلاة على النبي", "src": "تسجيل صوتي — قراءة حمد الدريهم (archive.org: 20230814_20230814_1138)", "lic": "مصدر غير موثق للترخيص",
  "url": "https://archive.org/details/20230814_20230814_1138"},
 {"name": "تلاوة الرقية (المنشاوي المرتل)", "src": "everyayah.com — Minshawy Murattal 128kbps", "lic": "مصدر غير موثق للترخيص",
  "url": "https://everyayah.com/data/Minshawy_Murattal_128kbps/"},
 {"name": "تلاوات القرآن المحفوظة في التطبيق", "src": "ملفات opus محفوظة داخل التطبيق", "lic": "مصدر غير موثق للترخيص",
  "url": ""},
]

def main():
    d = json.loads(brotli.decompress(open(os.path.join(ROOT, 'assets/data/adhan.json.br'), 'rb').read()))
    adh = []
    for a in d['adhan']:
        adh.append({"name": a['name'], "src": a.get('credit', ''), "lic": a.get('lic', 'مصدر غير موثق'), "url": a.get('src', '')})
    out = {"title": "المصادر والتراخيص",
           "note": "كل نص وصوت في التطبيق ومصدره وترخيصه. اللي ترخيصه مش واضح مكتوب عليه «مصدر غير موثق» بصراحة.",
           "sections": [
             {"t": "النصوص والبيانات", "items": TEXT},
             {"t": "الأذان", "items": adh},
             {"t": "أصوات أخرى", "items": AUDIO_OTHER},
           ]}
    p = os.path.join(ROOT, 'assets/data/licenses.json.br')
    open(p, 'wb').write(brotli.compress(json.dumps(out, ensure_ascii=False).encode(), quality=11))
    print('items', sum(len(s['items']) for s in out['sections']), 'bytes', os.path.getsize(p))

main()
