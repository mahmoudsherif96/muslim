# بناء «مسلم» من الصفر

## المتطلبات
- JDK 17 (تم اختباره على OpenJDK 17)
- Android cmdline-tools + platform 34 + build-tools 34.0.0 (aapt2, d8, zipalign, apksigner)
- Python 3 (لبعض سكربتات المحتوى) — لا مكتبات خارجية وقت البناء

## المتغيّرات
```
export JAVA_HOME=$HOME/jdk17
export ANDROID_HOME=$HOME/sdk
export PATH=$JAVA_HOME/bin:$ANDROID_HOME/build-tools/34.0.0:$ANDROID_HOME/platform-tools:$PATH
```

## المفتاح
`muslim-release.keystore` + كلمة السر في `~/.kspass` (سطر واحد).
لو المفتاح ضاع: مفيش تحديث للتطبيق على أي جهاز مثبّت.

## أمر البناء
```
bash build.sh
```
بيعمل ٧ خطوات: تجهيز الأصول → aapt2 link → javac → d8 → zip → zipalign → apksigner + فحص الكتب من داخل الـAPK.
الناتج: `build/Muslim-release.apk`.

## الأصول المضمّنة
- `assets/audio/adhan/` ١٠ أذان (جودة أصلية)
- `assets/audio/adhkar/{morning,sleep,wakeup,full}/` ٤٣ ملف
- `assets/audio/quran/{afasy,basit,minshawi}/` ٩ تلاوات مضمّنة ٩٦ كيلوبت
- `assets/audio/salawat*`, `assets/audio/dua/`
- `assets/data/*.json.br` (بروتلي) و`assets/data/books/*.json.br`
- `assets/fonts/` (Amiri, Cairo, Tajawal, ReemKufi, ArefRuqaa, AmiriQuran)

## ملاحظات
- `assets/css/tokens2.css` هو عقد التصميم، بيتحمّل آخر حاجة بعد كل ملفات الثيم.
- `assets/js/covers2.js` مولّد الأغلفة (أرابيسر + رمز + عنوان).
- البيانات مضغوطة brotli؛ الـWebView بيفكها عبر الجسر الأصلي. في المتصفح العادي لازم تُفك لـjson.
