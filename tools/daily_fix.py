#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يضبط أرقام أحاديث «حديث اليوم» على الترقيم القياسي (خرائط الفيريفاير).
- البخاري: زي ما هو.
- مسلم: الرقم القياسي + حرف الرواية (25a → ٢٥أ).
- المدخل المدمج (٦+٧) بيتفك لمدخلين، كل واحد بنصه.
كل عنصر بياخد اسم كتابه صريحًا (chap) عشان مايتأثرش بتغيير الرقم.
"""
import json, os, re, sys, brotli

HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(os.path.dirname(HERE), 'assets', 'data')
MAP = '/downloads/daily40_mapping-09572754.json'
SUF = {'a': 'أ', 'b': 'ب', 'c': 'ج', 'd': 'د', 'e': 'هـ', 'f': 'و', 'g': 'ز', 'h': 'ح', 'i': 'ي'}

DIA = re.compile(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
def find_split(txt):
    """موضع بداية الحديث الثاني داخل نص مدمج (يتجاهل الحركات)"""
    keep, idx = [], []
    for i, ch in enumerate(txt):
        if DIA.match(ch): continue
        keep.append(ch); idx.append(i)
    flat = ''.join(keep)
    m2 = re.search(r'و?حدثني\s*حرملة', flat)
    return idx[m2.start()] if m2 else -1

def main():
    m = json.load(open(MAP))
    src = json.loads(brotli.decompress(open(os.path.join(D, 'daily.json.br'), 'rb').read()))
    core = open(os.path.join(os.path.dirname(HERE), 'assets', 'js', 'core.js'), encoding='utf-8').read()
    CH = json.loads(re.search(r'App\.DAILY_CH = (\{.*?\});', core, re.S).group(1))
    had = src['hadiths']
    if len(had) != len(m):
        print('STOP: عدد الأحاديث', len(had), 'مش زي الخريطة', len(m)); sys.exit(1)
    out, fixed, split = [], 0, 0
    for h, row in zip(had, m):
        if h['src'] != row['source']:
            print('STOP: ترتيب مختلف عند', row['#']); sys.exit(1)
        chap = CH.get(h['src'], {}).get(str(h['b']), h.get('chap', ''))
        ref = str(row['sunnah_ref'])
        if '+' in ref:                      # مدخل مدمج: نفكّه لنصين
            a, b = ref.split('+')
            txt = h['t']
            cut = find_split(txt)
            if cut < 0:
                print('STOP: مش لاقي حدّ الحديثين في المدخل', row['#']); sys.exit(1)
            parts = [txt[:cut].rstrip(' ,،'), txt[cut:].lstrip(' ,،')]
            for part, num in zip(parts, (a, b)):
                item = dict(h); item['t'] = part
                item['b'] = int(num); item['suf'] = ''; item['chap'] = chap
                out.append(item)
            split += 1
            continue
        mm = re.match(r'^(\d+)([a-z]?)$', ref)
        if not mm:
            print('STOP: رقم غير مفهوم', ref); sys.exit(1)
        h['b'] = int(mm.group(1))
        h['suf'] = SUF.get(mm.group(2), '')
        h['chap'] = chap
        if row['status'] != 'صحيح': fixed += 1
        out.append(h)
    src['hadiths'] = out
    raw = json.dumps(src, ensure_ascii=False, separators=(',', ':')).encode()
    open(os.path.join(D, 'daily.json.br'), 'wb').write(brotli.compress(raw, quality=11))
    print('total', len(out), 'fixed', fixed, 'split', split)

if __name__ == '__main__':
    main()
