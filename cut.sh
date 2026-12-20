#!/bin/bash
# قصّ محتوى عشان الـAPK يدخل تحت حد درايف (26,214,400 بايت). مفيش تنفيذ غير لما يتحدد الخيار.
# الاستخدام: bash cut.sh a|b|c   (ده بيعمل النسخة ويطبع الحجم، من غير رفع)
set -e
cd "$(dirname "$0")"
case "$1" in
  a)  # التلاوات الست المضمّنة
      for f in 001 103 108 112 113 114; do rm -f "assets/audio/quran/$f.opus"; done
      echo "removed bundled surah audio";;
  b)  # أصغر صوت أذان: azan9
      rm -f assets/audio/adhan/azan9.opus
      python3 - <<'PY'
import brotli,json
p='assets/data/adhan.json.br'
d=json.loads(brotli.decompress(open(p,'rb').read()))
d['adhan']=[a for a in d['adhan'] if a['file']!='azan9.opus']
open(p,'wb').write(brotli.compress(json.dumps(d,ensure_ascii=False).encode(),quality=11,lgwin=24))
print('adhan list now', len(d['adhan']))
PY
      echo "removed azan9";;
  c)  # كتاب بدل الصوت: تفسير ابن كثير
      rm -f assets/data/books/tafsir_ibnkathir.json.br
      python3 - <<'PY'
import brotli,json
p='assets/data/books_index.json.br'
d=json.loads(brotli.decompress(open(p,'rb').read()))
def prune(o):
    if isinstance(o,dict):
        return {k:prune(v) for k,v in o.items()}
    if isinstance(o,list):
        return [x for x in prune_any(o)]
    return o
def prune_any(lst):
    out=[]
    for x in lst:
        if isinstance(x,dict) and x.get('slug')=='tafsir_ibnkathir': continue
        out.append(prune(x))
    return out
d=prune(d)
open(p,'wb').write(brotli.compress(json.dumps(d,ensure_ascii=False).encode(),quality=11,lgwin=24))
print('books index pruned')
PY
      echo "removed tafsir_ibnkathir";;
  *) echo "usage: bash cut.sh a|b|c"; exit 2;;
esac
bash build.sh 2>&1 | tail -2
stat -c%s build/Muslim-release.apk
