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
  'الإحرام':  ('hajj', 'أحرم الحاج "المتمتع" من مكانه الذي هو نازل فيه'),
  'التلبية':  ('hajj', 'بالحج قائلاً'),
  'طواف القدوم':  ('umrah', 'ثم يتقدم نحو الحجر الأسود ليبتدئ طوافه منه'),
  'السعي بين الصفا والمروة':  ('umrah', 'فإذا دنا من الصفا قرأ قوله تعالى'),
  'المبيت بمنى يوم التروية':  ('hajj', 'ثم يخرج إلى منى فيصلى بها الظهر والعصر'),
  'الوقوف بعرفة':  ('hajj', 'ثم يقف داخل حدود عرفة حتى غروب الشمس'),
  'المبيت بمزدلفة':  ('hajj', 'فإذا غربت الشمس دفع الحاج إلى مزدلفة بسكينة ووقار'),
  'رمي جمرة العقبة':  ('hajj', 'فإذا وصل جمرة العقبة الكبرى وهي القريبة من مكة'),
  'ذبح الهدي':  ('hajj', 'فإذا فرغ من الرمي ذبح هديه إن كان متمتعًا أو قارنًا'),
  'الحلق أو التقصير والتحلل': ('hajj', 'ثم يحلق الرجل رأسه أو يقصره، والحلق أفضل'),
  'طواف الإفاضة': ('hajj', 'وبعد التحلل الأول يتوجه الحاج إلى مكة ليطوف بالبيت طواف الإفاضة'),
  'المبيت بمنى أيام التشريق ورمي الجمرات': ('hajj', 'ويجب على الحاج أن يرمي الجمرات الثلاث في أيام التشريق'),
  'طواف الوداع': ('hajj', 'فلا يخرج حتى يطوف بالبيت طواف الوداع'),
 },
 'umrah': {
  'الإحرام': ('umrah', 'يسن لمريد العمرة إذا وصل الميقات أن يغتسل ويتنظف'),
  'التلبية': ('umrah', 'ثم يشرع بعدها في التلبية قائلاً'),
  'الطواف حول الكعبة': ('umrah', 'ويطوف بالبيت سبعة أشواط مبتدئا بالحجر الأسود'),
  'ركعتا الطواف': ('umrah', 'ثم يتقدم إلى مقام إبراهيم ويقرأ قوله تعالى'),
  'السعي بين الصفا والمروة': ('umrah', 'فإذا وصل إلى المروة صعد عليها وفعل ما فعله على الصفا'),
  'الحلق أو التقصير والتحلل': ('umrah', 'فإذا أتم السعي فإنه يحلق رأسه أو يقصره إن كان رجلاً'),
 },
}
MAXC = 900
TITLE = {('hajj', 1): 'الإحرام', ('umrah', 1): 'الإحرام'}

def sent_end(t, i):
    """نهاية أول جملة مكتملة عند/بعد الموضع i (نقطة أو ؟ أو !)."""
    j = i
    while j < len(t):
        if t[j] in '.؟!':
            return j + 1
        j += 1
    return len(t)

def segments(tab):
    """يرجّع {n: نص} — كل منسك من مرساته لحد مرساة المنسك اللي بعده في نفس الصفحة."""
    t = TXT['hajj'] if tab == 'hajj' else None
    out = {}
    for key in ('hajj', 'umrah'):
        steps = [(t, ANCHOR[tab][t][1]) for t in ANCHOR[tab] if ANCHOR[tab][t][0] == key]
        pos = []
        for t, anc in steps:
            if anc.startswith('re:'):
                m = re.search(anc[3:], TXT[key]); i = m.start() if m else -1
            else:
                i = TXT[key].find(anc)
            if i < 0:
                print('ANCHOR-MISS', tab, t); continue
            pos.append((i, t))
        pos.sort()
        cs = clause_starts(TXT[key])
        def clause_of(i):
            k = 0
            for j, c in enumerate(cs):
                if c <= i: k = j
                else: break
            return k
        for idx, (i, t) in enumerate(pos):
            k = clause_of(i)
            start = cs[k]
            end = sent_end(TXT[key], i)
            txt = TXT[key][start:end].strip()
            out[t] = (key, txt)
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
            if st['title'] == 'مواقيت الإحرام':
                continue
            a = ANCHOR[tab].get(st['title'])
            if not a:
                print('NO-ANCHOR', tab, n, st['title']); bad += 1; continue
            seg = SEGT.get(st['title'])
            if not seg:
                print('NO-SEG', tab, n, st['title']); bad += 1; continue
            key, ex = seg
            if not ex or ex not in TXT[key]:
                print('MISS', tab, n, st['title']); bad += 1; continue
            st['body'] = [{'text': ex, 'src': {'name': PAGES[key]['name'], 'url': PAGES[key]['url']}}]
            if (tab, n) in TITLE: st['title'] = TITLE[(tab, n)]
            st.pop('src', None)
            st.pop('source', None)
    # منسك مستقل: مواقيت الإحرام
    tm = TXT['miqat']
    i0 = tm.find('فريضة الحج من أركان الإسلام')
    if i0 < 0: print('MIQAT ANCHOR MISS'); bad += 1
    else:
        end = len(tm)
        seg = tm[i0:end].strip()
        assert seg in tm
        d['hajj'] = [x for x in d['hajj'] if x.get('title') != 'مواقيت الإحرام']
        d['hajj'].insert(0, {'n': 1, 'title': 'مواقيت الإحرام', 'hukm': 'شرط',
            'body': [{'text': seg, 'src': {'name': PAGES['miqat']['name'], 'url': PAGES['miqat']['url']}}]})
        for i, st in enumerate(d['hajj']):
            st['n'] = i + 1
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
                assert para['text'].rstrip()[-1] in '.؟!', (tab, st['n'], 'para does not end a sentence', para['text'][-40:])
    if bad: print('FAILED — not writing'); return
    print('paragraphs ok; steps', len(d['hajj']), len(d['umrah']), 'bad', bad)
    if '--write' in sys.argv:
        out = brotli.compress(json.dumps(d, ensure_ascii=False).encode(), quality=11)
        open(f, 'wb').write(out)
        print('written', len(out))

main()
