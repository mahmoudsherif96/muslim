#!/usr/bin/env python3
"""يبني body كقايمة فقرات، كل فقرة بمصدرها، ويرفض لو أي فقرة مش حرفية في صفحتها.
القاعدة: مفيش فقرة من غير صفحة، ومفيش فقرة مش موجودة حرفيًا في صفحتها."""
import json, brotli, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {
 'hajj': dict(path=os.path.join(ROOT,'tools/src/hajj_islamweb.txt'),
              name='إسلام ويب — صفة الحج (مقال 136278)',
              url='https://www.islamweb.net/ar/article/136278/صفة-الحج'),
 'umrah': dict(path=os.path.join(ROOT,'tools/src/umrah_islamweb.txt'),
               name='إسلام ويب — صفة العمرة (مقال 136272)',
               url='https://www.islamweb.net/ar/article/136272/صفة-العمرة'),
}
TXT = {k: re.sub(r'\s+', ' ', open(v['path'], encoding='utf-8').read()) for k, v in PAGES.items()}

# منسك -> (المفتاح, نص المرساة الحرفي)
ANCHOR = {
 'hajj': {
  1:  ('hajj', 'أحرم الحاج "المتمتع" من مكانه الذي هو نازل فيه'),
  2:  ('hajj', 'لبيك اللهم لبيك..إلخ'),
  3:  ('umrah', 'ثم يتقدم نحو الحجر الأسود ليبتدئ طوافه منه'),
  4:  ('umrah', 'فإذا دنا من الصفا قرأ قوله تعالى'),
  5:  ('hajj', 'ثم يخرج إلى منى فيصلى بها الظهر والعصر'),
  6:  ('hajj', 'ثم يقف داخل حدود عرفة حتى غروب الشمس'),
  7:  ('hajj', 'فإذا غربت الشمس دفع الحاج إلى مزدلفة بسكينة ووقار'),
  8:  ('hajj', 'فإذا وصل جمرة العقبة الكبرى وهي القريبة من مكة'),
  9:  ('hajj', 'فإذا فرغ من الرمي ذبح هديه إن كان متمتعًا أو قارنًا'),
  10: ('hajj', 'ثم يحلق الرجل رأسه أو يقصره، والحلق أفضل'),
  11: ('hajj', 'وبعد التحلل الأول يتوجه الحاج إلى مكة ليطوف بالبيت طواف الإفاضة'),
  12: ('hajj', 'ويجب على الحاج أن يرمي الجمرات الثلاث في أيام التشريق'),
  13: ('hajj', 'فلا يخرج حتى يطوف بالبيت طواف الوداع'),
 },
 'umrah': {
  1: ('umrah', 'يسن لمريد العمرة إذا وصل الميقات أن يغتسل ويتنظف'),
  2: ('umrah', 'ثم يشرع بعدها في التلبية قائلاً'),
  3: ('umrah', 'ويطوف بالبيت سبعة أشواط مبتدئا بالحجر الأسود'),
  4: ('umrah', 'ثم يتقدم إلى مقام إبراهيم ويقرأ قوله تعالى'),
  5: ('umrah', 'فإذا وصل إلى المروة صعد عليها وفعل ما فعله على الصفا'),
  6: ('umrah', 'فإذا أتم السعي فإنه يحلق رأسه أو يقصره إن كان رجلاً'),
 },
}
MAXC = 900
TITLE = {('hajj', 1): 'الإحرام', ('umrah', 1): 'الإحرام'}

def excerpt(key, anchor):
    t = TXT[key]
    i = t.find(anchor)
    if i < 0:
        return None
    # ابدأ من بداية الجملة اللي فيها المرساة (أو من ٢٠٠ حرف قبلها)
    start = max(0, i - 200)
    for sep in ['۔', '.', '!', '؟']:
        j = t.rfind(sep, 0, i)
        if j > start: start = j + 1
    while start < len(t) and t[start] == ' ': start += 1
    # كمّل لحد حد أقصى عند نهاية جملة
    end = min(len(t), start + MAXC)
    k = t.rfind('.', start, end)
    if k > start + 150: end = k + 1
    return t[start:end].strip()

def main():
    f = os.path.join(ROOT, 'assets/data/hajj.json.br')
    d = json.loads(brotli.decompress(open(f, 'rb').read()))
    bad = 0
    for tab in ('hajj', 'umrah'):
        for st in d[tab]:
            n = st['n']
            a = ANCHOR[tab].get(n)
            if not a:
                print('NO-ANCHOR', tab, n, st['title']); bad += 1; continue
            key, anc = a
            ex = excerpt(key, anc)
            if not ex or ex not in TXT[key]:
                print('MISS', tab, n, st['title']); bad += 1; continue
            st['body'] = [{'text': ex, 'src': {'name': PAGES[key]['name'], 'url': PAGES[key]['url']}}]
            if (tab, n) in TITLE: st['title'] = TITLE[(tab, n)]
            st.pop('src', None)
            st.pop('source', None)
    # بوابة التحقق: كل فقرة لازم تكون حرفية في صفحتها
    for tab in ('hajj', 'umrah'):
        for st in d[tab]:
            body = st.get('body')
            if not isinstance(body, list):
                print('STILL-STRING', tab, st['n'], st['title']); bad += 1; continue
            for para in body:
                url = para['src']['url']
                key = 'hajj' if '136278' in url else 'umrah'
                assert para['text'] in TXT[key], (tab, st['n'], 'para not verbatim', para['text'][:60])
    if bad: print('FAILED — not writing'); return
    print('paragraphs ok; steps', len(d['hajj']), len(d['umrah']), 'bad', bad)
    if '--write' in sys.argv:
        out = brotli.compress(json.dumps(d, ensure_ascii=False).encode(), quality=11)
        open(f, 'wb').write(out)
        print('written', len(out))

main()
