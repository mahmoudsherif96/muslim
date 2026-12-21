#!/usr/bin/env python3
"""يضبط نص «الأخطاء الشائعة» حرفيًا من صفحات دار الإفتاء، ويرفض لو أي جملة مش موجودة في صفحتها."""
import json, brotli, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = {
 '23958': 'tools/src/daralifta_23958.txt',
 '23977': 'tools/src/daralifta_23977.txt',
 '20657': 'tools/src/daralifta_20657.txt',
 '15413': 'tools/src/daralifta_15413.txt',
 'haj':   'tools/src/daralifta_haj.txt',
}
URL = {
 '23958': 'https://www.dar-alifta.org/ar/fatwa/details/23958',
 '23977': 'https://www.dar-alifta.org/ar/fatwa/details/23977',
 '20657': 'https://www.dar-alifta.org/ar/fatwa/details/20657',
 '15413': 'https://www.dar-alifta.org/ar/Fatwa/Details/15413',
 'haj':   'https://www.dar-alifta.org/ar/haj',
}
NAME = {
 '23958': 'دار الإفتاء المصرية — حكم تجاوز الميقات بدون إحرام للقادم عبر الطائرة',
 '23977': 'دار الإفتاء المصرية — حكم تقديم طواف الإفاضة والسعي على رمي جمرة العقبة',
 '20657': 'دار الإفتاء المصرية — كيفية إتمام الطواف لمن شك في عدد مرات الطواف',
 '15413': 'دار الإفتاء المصرية — حكم المبيت بمكة بعد طواف الوداع',
 'haj':   'دار الإفتاء المصرية — بوابة الحج (شروط الطواف، محظورات الإحرام)',
}
TXT = {k: re.sub(r'\s+', ' ', open(os.path.join(ROOT, v), encoding='utf-8').read()) for k, v in P.items()}

# لكل خطأ: (الصفحة، بداية المقطع، نهاية المقطع) — المقطع يتقص من الصفحة نفسها حرفيًا
SPAN = {
 1: ('23958', 'فإن جاوز الميقات', 'فلا يسقط عنه الدم.'),
 2: ('23977', 'لا مانع شرعًا', 'ليس شرطًا ولا ركنًا ولا واجبًا.'),
 3: ('23977', 'وشرط صحة السعي', 'لم يجزه ذلك السعي بلا خلاف.'),
 4: ('haj', 'أن يكون الطواف حول الكعبة', 'لم يصح طوافه'),
 5: ('haj', 'وأن يكون الطواف سبعة أشواط', 'الموالاة بين أشواط الطواف.'),
 6: ('20657', 'طاف الحاج', 'تكملة للسبعة، وهكذا.'),
 7: ('haj', 'ومن فعل أي محرم منها', 'فلا فدية على المفتى به.'),
 8: ('15413', 'اتفق الفقهاء على أن المكث', 'خروجًا ووداعًا في العادة.'),
}

def cut(page, a, b):
    t = TXT[page]
    i = t.find(a)
    if i < 0: return None
    j = t.find(b, i)
    if j < 0: return None
    seg = t[i:j + len(b)]
    if seg.startswith('الجواب:'):
        seg = seg[len('الجواب:'):].strip()
    return seg

def main():
    f = os.path.join(ROOT, 'assets/data/hajj.json.br')
    d = json.loads(brotli.decompress(open(f, 'rb').read()))
    bad = 0
    for e in d['errors']:
        n = d['errors'].index(e) + 1
        if n not in SPAN:
            continue
        key, a, b = SPAN[n]
        why = cut(key, a, b)
        if not why:
            print('SPAN MISS', n); bad += 1; continue
        if why not in TXT[key]:
            print('NOT VERBATIM', n, why[:50]); bad += 1; continue
        e['why'] = why
        e['source'] = {'name': NAME[key], 'url': URL[key], 'section': 'الجواب'}
    # بوابة: كل why لازم يكون حرفي في صفحته
    for e in d['errors']:
        u = e.get('source', {}).get('url', '')
        k = [x for x, v in URL.items() if v == u]
        if not k: print('NO SOURCE', e['text'][:30]); bad += 1; continue
        if e['why'] not in TXT[k[0]]:
            print('GATE FAIL', e['text'][:30]); bad += 1
    print('errors', len(d['errors']), 'bad', bad)
    if bad:
        print('FAILED — not writing'); return
    if '--write' in sys.argv:
        open(f, 'wb').write(brotli.compress(json.dumps(d, ensure_ascii=False).encode(), quality=11))
        print('written')

main()
