#!/usr/bin/env python3
"""يربط مناسك الحج بنص حرفي من مصدر واحد كامل (إسلام ويب - صفة الحج، مقال 136278)."""
import json, brotli, sys, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools/src/hajj_islamweb.txt')
NAME = 'إسلام ويب - صفة الحج (مقال 136278)'
URL = 'https://www.islamweb.net/ar/article/136278/صفة-الحج'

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

def main():
    txt = open(SRC, encoding='utf-8').read()
    norm = re.sub(r'\s+', ' ', txt)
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
        else:
            print('NO-MAP', n, s['title'])
    print(f'linked {ok} / {len(d["hajj"])}  miss {miss}')
    if '--write' in sys.argv:
        out = brotli.compress(json.dumps(d, ensure_ascii=False).encode(), quality=11)
        open(os.path.join(ROOT,'assets/data/hajj.json.br'),'wb').write(out)
        print('written', len(out))

main()
