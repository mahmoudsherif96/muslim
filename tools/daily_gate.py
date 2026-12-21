#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""بوابة: كل حديث في daily.json لازم رقمه يلاقي اسم كتابه في App.DAILY_CH.
بتقف البناء لو مدخل واحد مش لاقي (عشان ما يطلعش «صحيح مسلم · حديث ٦» بدل الكتاب)."""
import json, os, re, sys, brotli

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
D = os.path.join(ROOT, 'assets', 'data', 'daily.json.br')
CORE = os.path.join(ROOT, 'assets', 'js', 'core.js')

d = json.loads(brotli.decompress(open(D, 'rb').read()))
core = open(CORE, encoding='utf-8').read()
CH = json.loads(re.search(r'App\.DAILY_CH = (\{.*?\});', core, re.S).group(1))
bad = []
for h in d['hadiths']:
    m = CH.get(h['src'], {})
    if not m.get(str(h.get('b'))):
        bad.append((h['src'], h.get('b'), (h.get('t') or '')[:40]))
if bad:
    print('STOP: %d حديث من غير كتاب في DAILY_CH:' % len(bad))
    for b in bad[:10]:
        print('  ', b)
    sys.exit(1)
print('daily: %d/%d حديث لاقي كتابه' % (len(d['hadiths']), len(d['hadiths'])))
