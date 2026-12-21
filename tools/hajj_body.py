#!/usr/bin/env python3
"""يبني body كقايمة فقرات، كل فقرة بمصدرها، ويرفض لو أي فقرة مش حرفية في صفحتها.
القاعدة: مفيش فقرة من غير صفحة، ومفيش فقرة مش موجودة حرفيًا في صفحتها."""
import json, brotli, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {
 'hajj': dict(path=os.path.join(ROOT,'tools/src/hajj_islamweb.txt'),
              name='إسلام ويب — صفة الحج (مقال 136278)',
              url='https://www.islamweb.net/ar/article/136278/صفة-الحج'),
 'miqat': dict(path=os.path.join(ROOT,'tools/src/miqat_islamweb.txt'),
               name='إسلام ويب — المواقيت الزمانية والمكانية (مختارات الحج)',
               url='https://islamweb.net/ar/hajj/moktarat/المواقيت-الزمانية-والمكانية'),
 'umrah': dict(path=os.path.join(ROOT,'tools/src/umrah_islamweb.txt'),
               name='إسلام ويب — صفة العمرة (مقال 136272)',
               url='https://www.islamweb.net/ar/article/136272/صفة-العمرة'),
}
def _clean(raw):
    raw = re.sub(r'!\[[^\]]*\]\([^)]*\)', ' ', raw)
    raw = re.sub(r'\b\d{4,}\b', ' ', raw)
    if 'الكاتب:' in raw:
        raw = raw[raw.index('الكاتب:') + len('الكاتب:'):]
        raw = re.sub(r'^\s*إسلام ويب\s*', '', raw)
    return re.sub(r'\s+', ' ', raw)
TXT = {k: _clean(open(v['path'], encoding='utf-8').read()) for k, v in PAGES.items()}

def clause_starts(t):
    st = [0]
    for m in re.finditer(r'(?<=[.،؟!])\s+', t):
        st.append(m.end())
    return st

# منسك -> (المفتاح, نص المرساة الحرفي)
ANCHOR = {
 'hajj': {
  1:  ('hajj', 'أحرم الحاج "المتمتع" من مكانه الذي هو نازل فيه'),
  2:  ('hajj', 'بالحج قائلاً'),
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

def segments(tab):
    """يرجّع {n: نص} — كل منسك من مرساته لحد مرساة المنسك اللي بعده في نفس الصفحة."""
    t = TXT['hajj'] if tab == 'hajj' else None
    out = {}
    for key in ('hajj', 'umrah'):
        steps = [(n, ANCHOR[tab][n][1]) for n in ANCHOR[tab] if ANCHOR[tab][n][0] == key]
        pos = []
        for n, anc in steps:
            if anc.startswith('re:'):
                m = re.search(anc[3:], TXT[key]); i = m.start() if m else -1
            else:
                i = TXT[key].find(anc)
            if i < 0:
                print('ANCHOR-MISS', tab, n); continue
            pos.append((i, n))
        pos.sort()
        cs = clause_starts(TXT[key])
        def clause_of(i):
            k = 0
            for j, c in enumerate(cs):
                if c <= i: k = j
                else: break
            return k
        for idx, (i, n) in enumerate(pos):
            k = clause_of(i)
            endk = clause_of(pos[idx + 1][0]) if idx + 1 < len(pos) else len(cs)
            start = cs[k]
            end = cs[endk] if endk < len(cs) else len(TXT[key])
            txt = TXT[key][start:end].strip()
            if len(txt) > 1400:
                cut = cs[clause_of(start + 1400)]
                txt = TXT[key][start:cut].strip()
            out[n] = (key, txt)
    return out

def main():
    f = os.path.join(ROOT, 'assets/data/hajj.json.br')
    d = json.loads(brotli.decompress(open(f, 'rb').read()))
    bad = 0
    SEG = segments('hajj')
    SEGU = segments('umrah')
    for tab in ('hajj', 'umrah'):
        SEGT = SEG if tab == 'hajj' else SEGU
        for st in d[tab]:
            n = st['n']
            a = ANCHOR[tab].get(n)
            if not a:
                print('NO-ANCHOR', tab, n, st['title']); bad += 1; continue
            seg = SEGT.get(n)
            if not seg:
                print('NO-SEG', tab, n, st['title']); bad += 1; continue
            key, ex = seg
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
                key = [k for k, v in PAGES.items() if v['url'] == url][0]
                assert para['text'] in TXT[key], (tab, st['n'], 'para not verbatim', para['text'][:60])
    # منسك مستقل: مواقيت الإحرام
    tm = TXT['miqat']
    i0 = tm.find('فريضة الحج من أركان الإسلام')
    if i0 < 0: print('MIQAT ANCHOR MISS'); bad += 1
    else:
        cs = clause_starts(tm)
        end = len(tm)
        if end - i0 > 1400:
            end = next(c for c in cs if c > i0 + 1400)
        seg = tm[i0:end].strip()
        assert seg in tm
        d['hajj'].insert(0, {'n': 1, 'title': 'مواقيت الإحرام', 'hukm': 'شرط',
            'body': [{'text': seg, 'src': {'name': PAGES['miqat']['name'], 'url': PAGES['miqat']['url']}}]})
        for i, st in enumerate(d['hajj']):
            st['n'] = i + 1
    if bad: print('FAILED — not writing'); return
    print('paragraphs ok; steps', len(d['hajj']), len(d['umrah']), 'bad', bad)
    if '--write' in sys.argv:
        out = brotli.compress(json.dumps(d, ensure_ascii=False).encode(), quality=11)
        open(f, 'wb').write(out)
        print('written', len(out))

main()
