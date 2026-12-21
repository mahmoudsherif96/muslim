#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص أرقام الأحاديث المذكورة في ملفات المحتوى ومطابقتها بالترقيم القياسي
من نسخ fawazahmed0/hadith-api (ara-bukhari, ara-muslim, ...).
لا يغيّر شيئًا: يطلّع تقرير JSON بالحالات (مطابق / يحتاج تصحيح / مش لاقي مطابقة).
"""
import json, re, os, sys, glob, brotli

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
D = os.path.join(ROOT, 'assets', 'data')
API = '/tmp'          # ملفات ara-*.json
BOOKS = {'bukhari': 'صحيح البخاري', 'muslim': 'صحيح مسلم', 'abudawud': 'سنن أبي داود',
         'tirmidhi': 'سنن الترمذي', 'nasai': 'سنن النسائي', 'ibnmajah': 'سنن ابن ماجه'}
ALIAS = [('صحيح البخاري', 'bukhari'), ('البخاري', 'bukhari'), ('صحيح مسلم', 'muslim'), ('مسلم', 'muslim'),
         ('سنن أبي داود', 'abudawud'), ('أبي داود', 'abudawud'), ('أبو داود', 'abudawud'),
         ('سنن الترمذي', 'tirmidhi'), ('الترمذي', 'tirmidhi'),
         ('سنن النسائي', 'nasai'), ('النسائي', 'nasai'),
         ('سنن ابن ماجه', 'ibnmajah'), ('ابن ماجه', 'ibnmajah'), ('ابن ماجة', 'ibnmajah')]
DIA = re.compile(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
AR_D = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
def nz(s):
    s = DIA.sub('', s or '')
    s = (s.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ء','').replace('ى','ي')
          .replace('ة','ه').replace('ؤ','و').replace('ئ','ي'))
    return re.sub(r'[^\u0621-\u064A0-9 ]+', ' ', s)
def words(s):
    return [w for w in nz(s).split() if len(w) > 2]

def load_api():
    out = {}
    for b in BOOKS:
        p = os.path.join(API, f'api_{b}.json')
        if not os.path.exists(p): continue
        d = json.load(open(p))
        m = {}
        for h in d['hadiths']:
            try: n = int(str(h['hadithnumber']).split('.')[0])
            except Exception: continue
            m.setdefault(n, h['text'])
        out[b] = m
    return out

def main():
    api = load_api()
    idx = {}
    for b, m in api.items():
        inv = {}
        for n, t in m.items():
            for w in set(words(t)):
                inv.setdefault(w, set()).add(n)
        idx[b] = inv
    pat = re.compile('(' + '|'.join(re.escape(a) for a, _ in ALIAS) + r')\s*[·—:،-]?\s*(?:كتاب[^0-9٠-٩]{0,40})?(?:حديث|رقم)?\s*([٠-٩0-9]{1,5})')
    rep = []
    for f in sorted(glob.glob(os.path.join(D, '*.json.br'))):
        try: d = json.loads(brotli.decompress(open(f, 'rb').read()))
        except Exception: continue
        s = json.dumps(d, ensure_ascii=False)
        for m in pat.finditer(s):
            book = dict(ALIAS)[m.group(1)]
            num = int(m.group(2).translate(AR_D))
            ctx = s[max(0, m.start() - 400):m.start()]
            q = words(ctx)[-40:]
            inv = idx.get(book, {})
            score = {}
            for w in set(q):
                for n in inv.get(w, ()): score[n] = score.get(n, 0) + 1
            best = sorted(score.items(), key=lambda x: -x[1])[:3]
            top = best[0] if best else (None, 0)
            rep.append({'file': os.path.basename(f), 'book': book, 'num': num,
                        'quote_words': len(set(q)),
                        'best': top[0], 'best_score': top[1],
                        'same': (top[0] == num),
                        'alts': [b2[0] for b2 in best[:3]]})
    json.dump(rep, open('/tmp/hadith_audit.json', 'w'), ensure_ascii=False, indent=1)
    from collections import Counter
    print('total refs', len(rep))
    print(Counter((r['book'], r['same']) for r in rep))
    for r in rep[:8]:
        print(r['file'], BOOKS[r['book']], r['num'], '-> best', r['best'], 'score', r['best_score'], '/', r['quote_words'])

if __name__ == '__main__':
    main()
