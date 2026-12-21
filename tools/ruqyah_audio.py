#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يربط كل عنصر رقية بالملف الصوتي بتاعه.
- عناصر القرآن: يتحدد موضعها من ملف القرآن نفسه (مطابقة نصية)، والصوت من assets/audio/ruqyah/r_SSSAAA.opus
- السور الكاملة: audio/quran/001|112|113|114.opus
مفيش ربط بالتخمين: العنصر اللي نصه مش موجود في المصحف ما بياخدش ملف.
"""
import json, os, re, sys, brotli

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
D = os.path.join(ROOT, 'assets', 'data')
AUD = os.path.join(ROOT, 'assets', 'audio', 'ruqyah')
DIA = re.compile(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
def nz(x):
    x = (x or '').replace('\u0670', 'ا').replace('ٱ', 'ا')
    x = DIA.sub('', x)
    return re.sub(r'[^\u0621-\u064A ]+', ' ', x.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ى','ي').replace('ة','ه'))

def main():
    q = json.loads(brotli.decompress(open(os.path.join(D, 'quran.json.br'), 'rb').read()))
    r = json.loads(brotli.decompress(open(os.path.join(D, 'ruqyah.json.br'), 'rb').read()))
    verses = []
    for s in q['surahs']:
        for i, a in enumerate(s['ayat'], 1):
            verses.append((s['n'], i, nz(a)))
    have = set(os.listdir(AUD)) if os.path.isdir(AUD) else set()
    def fname(sn, an):
        k = '%03d%03d' % (sn, an)
        return 'audio/ruqyah/r_%s.opus' % k if ('r_%s.opus' % k) in have else None
    linked = 0
    for sec in r['sections']:
        for it in sec.get('items', []):
            t = nz(it.get('t', ''))
            if t.startswith('بسم الله الرحمن الرحيم'):
                t = t[len('بسم الله الرحمن الرحيم'):].strip()
            au = []
            src = it.get('src', '')
            if 'الفاتحة' in src and not au:
                au = ['audio/quran/001.opus']
            elif ('الإخلاص' in src or 'المعوذتين' in src) and not au:
                if 'قل هو' in t: au = ['audio/quran/112.opus']
                elif 'الفلق' in t: au = ['audio/quran/113.opus']
                elif 'الناس' in t: au = ['audio/quran/114.opus']
            if not au:
                probe = t[:30]
                for sn, an, vt in verses:
                    if probe and probe in vt:
                        f = fname(sn, an)
                        if f:
                            au = [f]
                            # خواتيم البقرة: العنصر بيغطي ٢٨٥ و٢٨٦
                            if (sn, an) == (2, 285):
                                f2 = fname(2, 286)
                                if f2 and nz(verses[[ (a,b) for a,b,_ in verses].index((2,286))][2])[:20] in t:
                                    au.append(f2)
                        break
            it['au'] = au
            if au: linked += 1
    raw = json.dumps(r, ensure_ascii=False, separators=(',', ':')).encode()
    open(os.path.join(D, 'ruqyah.json.br'), 'wb').write(brotli.compress(raw, quality=11))
    print('linked', linked, 'of', sum(len(s.get('items', [])) for s in r['sections']))

if __name__ == '__main__':
    main()
