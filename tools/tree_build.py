#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني assets/data/tree2.json (+ .br) — شجرة أنبياء بعلاقات نسب، كل وصلة بمصدرها.
كل مصدر بيتحقق منه على النص الموجود جوه التطبيق قبل ما الملف يتكتب.
"""
import json, re, sys, os
try:
    import brotli
except ImportError:
    brotli = None

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
D = os.path.join(ROOT, 'assets', 'data')

DIA = re.compile(r'[\u0610-\u061a\u064b-\u065f\u06d6-\u06ed\u0640]')
def norm(s):
    s = (s or '').replace('\u0670', 'ا').replace('\u0671', 'ا')   # ألف خنجرية وألف الوصل
    s = DIA.sub('', s)
    s = (s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ء', '')
          .replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي'))
    return re.sub(r'\s+', ' ', s)

def load(name):
    p = os.path.join(D, name)
    raw = open(p, 'rb').read()
    if p.endswith('.br'):
        return json.loads(brotli.decompress(raw).decode('utf-8'))
    return json.loads(raw.decode('utf-8'))

QURAN = load('quran.json.br')
BOOKS = {}
for slug in ('bukhari', 'muslim'):
    BOOKS[slug] = load('books/%s.json.br' % slug)
SEERAH = load('books/seerah.json.br')
PROPHETS = load('prophets.json.br')
TRUNK = load('tree.json.br')

ERRORS = []
def vq(sn, an, token):
    try:
        t = QURAN['surahs'][sn - 1]['ayat'][an - 1]
    except Exception:
        ERRORS.append('آية مش موجودة: %s:%s' % (sn, an)); return False
    if token and norm(token) not in norm(t):
        ERRORS.append('الآية %s:%s مش فيها «%s»' % (sn, an, token)); return False
    return True

def vh(slug, no, token):
    for h in BOOKS[slug]['hadiths']:
        if str(h[0]) == str(no):
            if token and norm(token) not in norm(h[2]):
                ERRORS.append('%s %s مش فيه «%s»' % (slug, no, token)); return False
            return True
    ERRORS.append('حديث مش موجود: %s %s' % (slug, no)); return False

def vs(ch, token):
    ps = SEERAH['chapters'][ch].get('ps', [])
    blob = norm(' '.join(ps))
    if token and norm(token) not in blob:
        ERRORS.append('السيرة باب %s مش فيه «%s»' % (ch, token)); return False
    return True

def vp(n, token):
    pr = None
    for x in PROPHETS['prophets']:
        if str(x['n']) == str(n):
            pr = x; break
    if not pr:
        ERRORS.append('نبي مش موجود %s' % n); return False
    blob = norm(json.dumps(pr, ensure_ascii=False))
    if token and norm(token) not in blob:
        ERRORS.append('قصة النبي %s مش فيها «%s»' % (n, token)); return False
    return True

def V(src):
    t = src[0]
    if t == 'q': return vq(src[1], src[2], src[3])
    if t == 'h': return vh(src[1], src[2], src[3])
    if t == 's': return vs(src[1], src[2])
    if t == 'p': return vp(src[1], src[2])
    ERRORS.append('نوع مصدر مجهول %s' % t); return False

N = []          # nodes
def add(id, name, **kw):
    n = {'id': id, 'name': name}
    n.update(kw)
    N.append(n)
    return n

# ---------- ١) عمود النسب (ابن هشام) ----------
PI = {1: 1, 7: 2, 10: 3, 20: 6, 21: 8, 50: 25}   # n في العمود -> n في prophets.json
prev = None
for t in TRUNK['trunk']:
    i = t['n']
    nid = 't%d' % i
    kw = {'f': prev, 'tr': 1}
    if t.get('prophet'):
        kw['pr'] = 1
        if i in PI: kw['pi'] = PI[i]
    if t.get('alias'): kw['al'] = t['alias']
    if i == 1: kw['src'] = [['q', 2, 35, 'زوجك']]
    else: kw['src'] = [['s', 1, t['name']]]
    add(nid, t['name'], **kw)
    prev = nid

def tnode(i):
    for n in N:
        if n['id'] == 't%d' % i: return n
    raise KeyError(i)

tnode(2)['src'] = [['p', 1, 'شيث'], ['s', 1, 'شيث']]
tnode(33)['note'] = 'إلياس بن مضر — جدّ من أجداد النبي ﷺ، وليس إلياس النبي المذكور في القرآن.'
tnode(18)['note'] = 'ناحور بن ساروغ (غير ناحور بن تارح في الرقم ٢٦).'
tnode(11)['note'] = 'سام بن نوح — منه جاء العرب كما في عمود النسب.'

# ---------- ٢) أزواج وأمهات ----------
add('hawwa', 'حواء', g='f', sp=['t1'], src=[['q', 2, 35, 'زوجك'], ['p', 1, 'حواء']],
    note='القرآن يسميها «زوجك» ولم يذكر اسمها؛ الاسم من كتب التفسير والسير.')
add('habil', 'هابيل', f='t1', m='hawwa', src=[['q', 5, 27, 'ابني آدم'], ['p', 1, 'هابيل']],
    note='القرآن يسميهما «ابني آدم» ولم يذكر اسميهما؛ الاسم من كتب التفسير.')
add('qabil', 'قابيل', f='t1', m='hawwa', src=[['q', 5, 27, 'ابني آدم'], ['p', 1, 'قابيل']],
    note='القرآن يسميهما «ابني آدم» ولم يذكر اسميهما؛ الاسم من كتب التفسير.')
add('sara', 'سارة', g='f', sp=['t20'], src=[['q', 11, 71, 'امراته']])
add('hajar', 'هاجر', g='f', sp=['t20'], src=[['p', 8, 'هاجر']])
add('ishaq', 'إسحاق', f='t20', m='sara', pr=1, pi=9,
    src=[['q', 11, 71, 'إسحاق'], ['q', 37, 112, 'إسحاق']])
add('yaqub', 'يعقوب', f='ishaq', pr=1, pi=10, al='إسرائيل',
    src=[['q', 21, 72, 'يعقوب'], ['q', 11, 71, 'يعقوب'], ['h', 'bukhari', 3390, 'يعقوب']])
add('raheel', 'راحيل', g='f', sp=['yaqub'], src=[['p', 10, 'راحيل']])
add('yusuf', 'يوسف', f='yaqub', m='raheel', pr=1, pi=11,
    src=[['h', 'bukhari', 3390, 'يوسف بن يعقوب'], ['q', 12, 4, 'يوسف']])
add('lawi', 'لاوي', f='yaqub', src=[['p', 14, 'لاوي بن يعقوب']])
add('qahith', 'قاهث', f='lawi', src=[['p', 14, 'قاهث']])
add('azir', 'عازر', f='qahith', src=[['p', 14, 'عازر']])
add('imran_m', 'عمران', f='azir', src=[['p', 14, 'عمران بن قاهث']])
add('musa', 'موسى', f='imran_m', pr=1, pi=14,
    src=[['p', 14, 'موسى بن عمران'], ['q', 19, 51, 'موسى']])
add('harun', 'هارون', f='imran_m', pr=1, pi=15,
    src=[['q', 19, 53, 'هارون'], ['q', 20, 30, 'هارون']])
# سلسلة داود (ابن كثير، قصة داود)
chain = [('yahudha', 'يهوذا', 'يهوذا بن يعقوب'), ('farid', 'فارِض', 'فارض'),
         ('hasrun', 'حصرون', 'حصرون'), ('iram', 'إرَم', 'إرم'),
         ('awinazib', 'عويناذب', 'عويناذب'), ('nahshun', 'نحشون', 'نحشون'),
         ('salmon', 'سلمون', 'سلمون'), ('abir', 'عابر', 'عابر'),
         ('uwid', 'عويد', 'عويد'), ('isha', 'إيشا', 'إيشا')]
par = 'yaqub'
for nid, nm, tok in chain:
    add(nid, nm, f=par, dim=1, src=[['p', 17, tok]])
    par = nid
add('dawud', 'داود', f='isha', pr=1, pi=17, src=[['p', 17, 'داود بن إيشا'], ['q', 27, 16, 'داود']])
add('sulayman', 'سليمان', f='dawud', pr=1, pi=18, src=[['q', 27, 16, 'سليمان'], ['q', 38, 30, 'سليمان']])
# سلسلة اليسع
for nid, nm, f, tok in [('afraim', 'أفراثيم', 'yusuf', 'أفراثيم بن يوسف'),
                        ('shutlam', 'شوتلم', 'afraim', 'شوتلم'),
                        ('adi', 'عدي', 'shutlam', 'عدي بن شوتلم')]:
    add(nid, nm, f=f, dim=1, src=[['p', 20, tok]])
add('yasa', 'اليسع', f='adi', pr=1, pi=20, src=[['p', 20, 'اليسع'], ['q', 6, 86, 'اليسع']])
# سلسلة أيوب
for nid, nm, f, tok in [('ays', 'العيص', 'ishaq', 'العيص بن إسحق'),
                        ('rizah', 'رزاح', 'ays', 'رزاح'),
                        ('mus', 'موص', 'rizah', 'موص')]:
    add(nid, nm, f=f, dim=1, src=[['p', 12, tok]])
add('ayyub', 'أيوب', f='mus', pr=1, pi=12, src=[['p', 12, 'أيوب بن موص'], ['q', 6, 84, 'أيوب']],
    note='وفي نسبه أقوال أخرى عند ابن كثير، فالمذكور هنا رواية ابن إسحاق.')
# سلسلة إلياس
for nid, nm, f, tok in [('eizar', 'العيزار', 'harun', 'العيزار'),
                        ('azar2', 'العازر', 'eizar', 'العازر')]:
    add(nid, nm, f=f, dim=1, src=[['p', 19, tok]])
add('ilyas', 'إلياس', f='azar2', pr=1, pi=19, src=[['p', 19, 'إلياس بن العازر']],
    note='النسب مذكور بصيغة «وقيل» عند ابن كثير، والقرآن لا يذكر نسبه.')
# مريم وعيسى (عمران تانٍ — مختلف عن عمران والد موسى)
add('imran_mr', 'عمران', src=[['q', 3, 35, 'عمران']],
    note='هذا عمران والد مريم، وهو غير عمران والد موسى وهارون؛ بينهما قرون.')
add('imrat_imran', 'امرأة عمران', g='f', sp=['imran_mr'], src=[['q', 3, 35, 'امرات عمران']])
add('maryam', 'مريم', g='f', f='imran_mr', m='imrat_imran', src=[['q', 66, 12, 'ابنت عمران'], ['q', 3, 45, 'مريم']])
add('isa', 'عيسى', m='maryam', pr=1, pi=24, src=[['q', 3, 45, 'عيسى ابن مريم']],
    note='بلا أب — خلقه الله بكلمة منه، وهذا موضع اعتقاد لا نسب.')
# زكريا ويحيى
add('barakhya', 'برخيا', src=[['p', 22, 'برخيا']], note='والد زكريا كما في كتب الأنساب، ولم يُذكر له نسب متصل.')
add('zakariya', 'زكريا', f='barakhya', pr=1, pi=22, src=[['q', 3, 37, 'زكريا'], ['q', 21, 89, 'زكريا']])
add('yahya', 'يحيى', f='zakariya', pr=1, pi=23, src=[['q', 3, 39, 'يحيى'], ['q', 21, 90, 'يحيى']])
# أسرة النبي ﷺ
tnode(50)['m'] = 'amina'
tnode(50)['sp'] = ['khadija']
add('amina', 'آمنة بنت وهب', g='f', sp=['t49'], src=[['s', 17, 'آمنة بنت وهب']])
add('khadija', 'خديجة بنت خويلد', g='f', sp=['t50'], src=[['h', 'bukhari', 3, 'خديجة']])
add('fatima', 'فاطمة', g='f', f='t50', m='khadija', src=[['h', 'bukhari', 3714, 'فاطمة بضعة مني']])
# ---------- ٣) أنبياء بلا نسب موصول ----------
add('hud', 'هود', pr=1, pi=4, det='«أخو عاد»: أخوّة قبيلة، مفيش نسب متصل.',
    src=[['q', 7, 65, 'هود']])
add('salih', 'صالح', pr=1, pi=5, det='«أخو ثمود»: أخوّة قبيلة، مفيش نسب متصل.', src=[['q', 7, 73, 'صالح']])
add('shuayb', 'شعيب', pr=1, pi=13, det='في نسبه أقوال متعارضة، فما وصلناهاش.',
    src=[['q', 7, 85, 'شعيب']])
add('yunus', 'يونس', pr=1, pi=21, det='مفيش له نسب متصل في المصادر.', src=[['q', 6, 86, 'يونس']])
add('dhulkifl', 'ذو الكفل', pr=1, pi=16, det='قيل إنه ابن أيوب، ولم يثبت.',
    src=[['q', 21, 85, 'الكفل']])
add('lut', 'لوط', pr=1, pi=7, det='ابن أخي إبراهيم، والقرآن ما ذكرش نسبه.',
    src=[['p', 6, 'ابن أخيه لوط'], ['q', 21, 71, 'لوط']])

# ---------- ٤) تحقّق من كل مصدر ثم بناء الخرج ----------
QN = [s['name'] for s in QURAN['surahs']]
PROPH = {x['n']: x for x in PROPHETS['prophets']}
ids = set(n['id'] for n in N)
bad = []
for n in N:
    srcs = n.get('src') or []
    if not srcs:
        bad.append('%s: مفيش مصدر' % n['id'])
    for s in srcs:
        if not V(s): bad.append('%s: %s' % (n['id'], s))
    for k in ('f', 'm'):
        if n.get(k) and n[k] not in ids: bad.append('%s: أب/أم مش موجود %s' % (n['id'], n[k]))
    for s in (n.get('sp') or []):
        if s not in ids: bad.append('%s: زوج/زوجة مش موجود %s' % (n['id'], s))
if ERRORS or bad:
    print('فشل التحقق:')
    for e in ERRORS + bad: print('  -', e)
    sys.exit(1)

def fmt(s):
    t = s[0]
    if t == 'q':
        sn, an = s[1], s[2]
        txt = QURAN['surahs'][sn - 1]['ayat'][an - 1]
        return {'t': 'q', 'ref': 'سورة %s · آية %d' % (QN[sn - 1], an),
                'lab': QN[sn - 1], 'sn': sn, 'an': an, 'txt': txt}
    if t == 'h':
        slug, no = s[1], s[2]
        bk = BOOKS[slug]
        for h in bk['hadiths']:
            if str(h[0]) == str(no):
                ch = h[1]; break
        return {'t': 'h', 'ref': '%s · حديث %s' % (bk['title'], no), 'lab': bk['title'],
                'slug': slug, 'no': no, 'ch': ch, 'txt': h[2]}
    if t == 's':
        ch = SEERAH['chapters'][s[1]]
        return {'t': 's', 'ref': 'السيرة النبوية — ابن هشام · %s' % (ch.get('t') or ''), 'lab': 'السيرة', 'ch': s[1]}
    if t == 'p':
        pr = PROPH[s[1]]
        return {'t': 'p', 'ref': 'البداية والنهاية — ابن كثير · %s' % pr['name'], 'lab': 'البداية والنهاية', 'pn': s[1]}

out_nodes = []
for n in N:
    o = {'id': n['id'], 'name': n['name']}
    for k in ('al', 'g', 'pr', 'pi', 'f', 'm', 'sp', 'note', 'dim', 'det'):
        if n.get(k): o[k] = n[k]
    o['src'] = [fmt(s) for s in n['src']]
    o['solid'] = any(x['t'] in ('q', 'h') for x in o['src'])
    out_nodes.append(o)

# الأنبياء اللي في قصص الأنبياء ومش موصولين في الشجرة
linked_pi = set(o.get('pi') for o in out_nodes)
band = []
for pn in sorted(PROPH):
    if pn in linked_pi: continue
    band.append({'n': pn, 'name': PROPH[pn]['name'], 'why': 'مفيش له نسب في المصادر المتاحة.'})
det = [{'id': o['id'], 'name': o['name'], 'why': o.get('det', ''), 'pi': o.get('pi')}
       for o in out_nodes if o.get('det')]

data = {
    'v': 2,
    'src': 'عمود النسب من سيرة ابن هشام، والعلاقات من القرآن الكريم والصحيحين وكتب الأنساب عند ابن كثير',
    'nodes': out_nodes,
    'detached': det,
    'band': band,
    'legend': [
        ['solid', 'نسب ثابت في القرآن أو الصحيح'],
        ['dash', 'نسب من كتب السيرة والأنساب'],
        ['spouse', 'زوجية'],
        ['det', 'مش موصول في المصادر']
    ]
}
js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(D, 'tree2.json.br'), 'wb').write(brotli.compress(js.encode('utf-8'), quality=11))
print('tree2: %d عقدة · %d نبي في قصة · %d مش موصول · %d بايت' %
      (len(out_nodes), len(linked_pi), len(det) + len(band), len(js.encode('utf-8'))))
