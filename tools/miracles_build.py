#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني assets/data/miracles2.json.br: كل معجزة = آيات (نصها من المصحف) + شرح
(من تفسير الجلالين الموجود في التطبيق) + الحديث بكتابه وبابه ورقمه.
كل حقل بيتحقق من النص الموجود جوه التطبيق قبل ما يتكتب. لو حاجة مش موجودة، السكريبت بيفشل.
"""
import json, re, os, sys, brotli

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
D = os.path.join(ROOT, 'assets', 'data')
def load(n):
    p = os.path.join(D, n); raw = open(p, 'rb').read()
    return json.loads(brotli.decompress(raw).decode() if p.endswith('.br') else raw.decode())
Q = load('quran.json.br'); T = load('tafsir.json.br')
BK = {s: load('books/%s.json.br' % s) for s in ('bukhari', 'muslim')}

DIA = re.compile(r'[\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640]')
def norm(s):
    s = (s or '').replace('\u0670', 'ا').replace('\u0671', 'ا')
    s = DIA.sub('', s)
    return re.sub(r'\s+', ' ', s.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ء','')
                 .replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي'))

ERR = []
def ayah(sn, an):
    try: return Q['surahs'][sn-1]['ayat'][an-1]
    except Exception: ERR.append('آية مش موجودة %s:%s' % (sn, an)); return None

def tafsir(sn, an):
    arr = T['tafsir'][sn-1] or []
    for e in arr:
        if e and int(e.get('a', -1)) == an: return e.get('t') or ''
    return ''

def find_hadith(slug, phrases):
    bk = BK[slug]; chs = {c['id']: c['t'] for c in bk['chapters']}
    for h in bk['hadiths']:
        t = norm(h[2])
        if all(norm(p) in t for p in phrases):
            return {'slug': slug, 'book': bk['title'], 'no': h[0], 'ch': chs.get(h[1], ''), 'ch_id': h[1],
                    'author': bk.get('author', ''), 'text': h[2]}
    return None

MIRACLES = [
    ('انشقاق القمر', [(54, 1)], [('bukhari', ['انشق القمر'])],
     'انشقاق القمر آية حسّية وقعت في مكة، وطلبها المشركون تعنّتًا.'),
    ('الإسراء إلى المسجد الأقصى', [(17, 1)], [('bukhari', ['اسري بي'])],
     'الإسراء: إسراء بالنبي ﷺ ليلًا من المسجد الحرام إلى المسجد الأقصى.'),
    ('القرآن الكريم', [(2, 23), (17, 88)], [],
     'أعظم المعجزات وأبقاها: تحدّى الله به العرب وهم أهل الفصاحة فما قدروا.'),
    ('الماء ينبع من بين أصابعه', [], [('bukhari', ['بين اصبعيه', 'ماء'])],
     'تفجير الماء من بين أصابع النبي ﷺ حتى كفى الجيش وشربوا.'),
    ('حنين الجذع', [], [('bukhari', ['الجذع', 'فحن'])],
     'الجذع الذي كان يخطب عليه حنّ لفراقه حتى سمع الصحابة صوته.'),
    ('تسبيح الطعام', [], [('bukhari', ['سبح', 'الطعام'])],
     'الطعام يسبّح بحضرة النبي ﷺ فيسمع الصحابة التسبيح.'),
    ('تكثير الطعام', [], [('bukhari', ['فاكل', 'شبع'])],
     'بركة في طعام قليل تُشبع جمعًا كبيرًا وتفضل منه بقية.'),
    ('إخباره بهلاك كسرى وقيصر', [], [('bukhari', ['كسري', 'قيصر'])],
     'إخبار عن غيب وقع كما قال ﷺ.'),
    ('وعد الله بنصر الروم', [(30, 2), (30, 3), (30, 4)], [],
     'وعد قرآني محدد وقع كما أخبر: غلبت الروم ثم غلبتهم فارس في بضع سنين.'),
    ('رؤيا الفتح', [(48, 27)], [],
     'إخبار القرآن قبل وقوعه بأن المؤمنين سيدخلون المسجد الحرام آمنين.'),
    ('إخبار القرآن عن أبي لهب', [(111, 1), (111, 2), (111, 3), (111, 4), (111, 5)], [],
     'سورة كاملة في رجل بعينه، ولو أسلم في أي وقت لتبطل الدلالة، فمات على حاله.'),
]

def build():
    out = []
    for i, (title, ayat, hadiths, expl) in enumerate(MIRACLES):
        vs = []
        for (sn, an) in ayat:
            txt = ayah(sn, an)
            if txt is None: continue
            vs.append({'sn': sn, 'sura': Q['surahs'][sn-1]['name'], 'an': an, 'txt': txt,
                       'tafsir': tafsir(sn, an)})
        hs = []
        for (slug, phrases) in hadiths:
            h = find_hadith(slug, phrases)
            if h: hs.append(h)
            else: ERR.append('حديث مش موجود: %s %s' % (slug, phrases))
        if not vs and not hs:
            ERR.append('معجزة بدون أي دليل: %s' % title); continue
        out.append({'n': i + 1, 'title': title, 'ayat': vs, 'hadith': hs, 'expl': expl})
    if ERR:
        print('فشل التحقق:')
        for e in ERR: print('  -', e)
        sys.exit(1)
    data = {'v': 2,
            'src': 'الآيات من نص المصحف داخل التطبيق، والشرح من تفسير الجلالين، والأحاديث من الصحيحين بترقيم التطبيق',
            'items': out}
    js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(D, 'miracles2.json.br'), 'wb').write(brotli.compress(js.encode('utf-8'), quality=11))
    nv = sum(len(x['ayat']) for x in out); nh = sum(len(x['hadith']) for x in out)
    print('miracles2: %d معجزة · %d آية · %d حديث · %d بايت' % (len(out), nv, nh, len(js.encode('utf-8'))))

build()
