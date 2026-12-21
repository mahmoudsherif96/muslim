#!/usr/bin/env python3
"""يربط مناسك الحج بنص حرفي من مصدر واحد كامل (إسلام ويب - صفة الحج، مقال 136278)."""
import json, brotli, sys, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools/src/hajj_islamweb.txt')
NAME = 'إسلام ويب - صفة الحج (مقال 136278)'
URL = 'https://www.islamweb.net/ar/article/136278/صفة-الحج'
SRC2 = os.path.join(ROOT, 'tools/src/umrah_islamweb.txt')
NAME2 = 'إسلام ويب - صفة العمرة (مقال 136272) — وصف الطواف والسعي'
URL2 = 'https://www.islamweb.net/ar/article/136272/صفة-العمرة'

MAP = {
 1: 'أحرم الحاج "المتمتع" من مكانه الذي هو نازل فيه، فيغتسل ويتنظف ويتطيب، ويلبس ملابس الإحرام',
 2: 'لبيك اللهم لبيك..إلخ',
 5: 'ثم يخرج إلى منى فيصلى بها الظهر والعصر والمغرب والعشاء والفجر، يصلي الرباعية ركعتين قصراً في وقتها من غير جمع',
 6: 'ثم يقف داخل حدود عرفة حتى غروب الشمس، ويتفرغ للدعاء والتضرع والذكر وقراءة القرآن',
 7: 'فإذا غربت الشمس دفع الحاج إلى مزدلفة بسكينة ووقار وهو يكثر من التلبية',
 8: 'فإذا وصل جمرة العقبة الكبرى وهي القريبة من مكة قطع التلبية عندها ورماها بسبع حصيات متعاقبات',
 9: 'فإذا فرغ من الرمي ذبح هديه إن كان متمتعًا أو قارنًا',
 10: 'ثم يحلق الرجل رأسه أو يقصره، والحلق أفضل، والمرأة عليها التقصير دون الحلق',
 11: 'وبعد التحلل الأول يتوجه الحاج إلى مكة ليطوف بالبيت طواف الإفاضة، وهو ركن من أركان الحج لا يتم الحج إلا به',
 12: 'ويجب على الحاج أن يرمي الجمرات الثلاث في أيام التشريق، مبتدءاً بالجمرة الصغرى وهي أبعد الجمرات عن مكة',
 13: 'فلا يخرج حتى يطوف بالبيت طواف الوداع، لقوله صلى الله عليه وسلم',
}

MAP2 = {
 3: 'ثم يتقدم نحو الحجر الأسود ليبتدئ طوافه منه، وقبل الشروع في الطواف يسن له أن يجعل وسط الرداء تحت إبطه الأيمن وطرفيه على كتفه الأيسر وهو ما يعرف بالاضطباع',
 4: 'فإذا دنا من الصفا قرأ قوله تعالى: { إن الصفا والمروة من شعائر الله } (البقرة: 158)، ويقول: "أبدأ بما بدأ الله به"',
}

MAPU = {
 1: 'يسن لمريد العمرة إذا وصل الميقات أن يغتسل ويتنظف، ويتطيب في بدنه ورأسه ولحيته',
 2: 'ثم يشرع بعدها في التلبية قائلاً: "لبيك اللهم لبيك، لبيك لا شريك لك لبيك، إن الحمد والنعمة لك والملك، لا شريك لك"',
 3: 'ويطوف بالبيت سبعة أشواط مبتدئا بالحجر الأسود ومنتهياً به',
 4: 'ثم يتقدم إلى مقام إبراهيم ويقرأ قوله تعالى: { واتخذوا من مقام إبراهيم مصلى } (البقرة:125) فيصلي ركعتين خلف المقام',
 5: 'فإذا وصل إلى المروة صعد عليها وفعل ما فعله على الصفا',
 6: 'فإذا أتم السعي فإنه يحلق رأسه أو يقصره إن كان رجلاً، والحلق أفضل',
}

def main():
    txt = open(SRC, encoding='utf-8').read()
    norm = re.sub(r'\s+', ' ', txt)
    norm2 = re.sub(r'\s+', ' ', open(SRC2, encoding='utf-8').read())
    d = json.loads(brotli.decompress(open(os.path.join(ROOT,'assets/data/hajj.json.br'),'rb').read()))
    ok = miss = 0
    for s in d['hajj']:
        n = s['n']
        if n in MAP:
            q = re.sub(r'\s+', ' ', MAP[n])
            if q in norm:
                s['src'] = {'text': MAP[n], 'name': NAME, 'url': URL}
                ok += 1
            else:
                print('MISS', n, s['title']); miss += 1
        elif n in MAP2:
            q = re.sub(r'\s+', ' ', MAP2[n])
            if q in norm2:
                s['src'] = {'text': MAP2[n], 'name': NAME2, 'url': URL2}
                ok += 1
            else:
                print('MISS2', n, s['title']); miss += 1
        else:
            print('NO-MAP', n, s['title'])
    print(f'linked {ok} / {len(d["hajj"])}  miss {miss}')
    ok2 = 0
    for s2 in d.get('umrah', []):
        n = s2['n']
        if n in MAPU:
            q = re.sub(r'\s+', ' ', MAPU[n])
            if q in norm2:
                s2['src'] = {'text': MAPU[n], 'name': NAME2, 'url': URL2}
                ok2 += 1
            else:
                print('MISSU', n, s2['title'])
        else:
            print('NO-MAPU', n, s2['title'])
    print(f'umrah linked {ok2} / {len(d.get("umrah", []))}')
    if '--write' in sys.argv:
        out = brotli.compress(json.dumps(d, ensure_ascii=False).encode(), quality=11)
        open(os.path.join(ROOT,'assets/data/hajj.json.br'),'wb').write(out)
        print('written', len(out))

main()
