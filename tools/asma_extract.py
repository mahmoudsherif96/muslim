#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يستخرج شرح أسماء الله الحسنى من «شأن الدعاء» للخطابي (ت ٣٨٨هـ) — نص حرفي + رقم الصفحة.
كل شرح مقتطع حرفيًا من نص المصدر (بالحركات كما هو)، والسكريبت يتحقق أن المقطع موجود في المصدر.
لا يوجد أي تأليف: الاسم اللي مالهوش مقطع يُدرج في missing ويوقف البناء.
"""
import json, re, os, sys, bisect, brotli

SRC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(os.path.dirname(HERE), 'assets', 'data')
SRC_NAME = 'شأن الدعاء — أبو سليمان الخطابي (ت ٣٨٨هـ)، تحقيق أحمد يوسف الدقاق'

DIA = re.compile(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
def nchar(c):
    if DIA.match(c): return ''
    return (c.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ء','')
             .replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي'))
def nz(s): return ''.join(nchar(c) for c in s if nchar(c))
def dia_re(word):
    """نمط يسمح بالحركات بين حروف الكلمة"""
    return r'[\u0610-\u061a\u064b-\u065f\u0670]*'.join(re.escape(c) for c in word)

def pages(fn):
    out, cur, buf = [], None, []
    for line in open(os.path.join(SRC_DIR, fn), encoding='utf-8').read().split('\n'):
        m = re.match(r'^ص\s*(\d+)\s*$', line.strip())
        if m:
            if cur is not None: out.append((cur, '\n'.join(buf)))
            cur, buf = int(m.group(1)), []
        elif cur is not None:
            buf.append(line)
    if cur is not None: out.append((cur, '\n'.join(buf)))
    return out

def clean(t):
    for mk in ('نص المحقق', 'الحواشي'):
        t = t.split(mk)[0]
    return t

def build():
    orig, pmap = '', []
    for fn in ('khattabi.txt', 'khattabi2.txt'):
        for p, t in pages(fn):
            pmap.append((len(orig), p)); orig += clean(t) + '\n'
    Nl, M, prev = [], [], False
    for i, c in enumerate(orig):
        nc = nchar(c)
        if not nc: continue
        if nc.isspace():
            if prev: continue
            prev = True; Nl.append(' '); M.append(i); continue
        prev = False; Nl.append(nc); M.append(i)
    return orig, ''.join(Nl), M, pmap

def main():
    orig, N, M, pmap = build()
    starts = [x[0] for x in pmap]
    page_at = lambda p: pmap[max(0, bisect.bisect_right(starts, p) - 1)][1]
    hdr = [(m.start(), m.end(), m.group(1), m.group(2).strip())
           for m in re.finditer(r'(?:^|[\s.،؛])([٠-٩]{1,3})\s*[-–]\s*(?:[٠-٩]{1,3}\s*[-–]\s*)?([^:：\n]{2,45})[:：]', N)]
    names = json.loads(brotli.decompress(open(os.path.join(D, 'asma.json.br'), 'rb').read()))['names']
    ANCHOR = {
        'الْمُذِلُّ': r'٢٥\s*-\s*٢٦\s*-\s*المعز',
        'مَالِكُ الْمُلْكِ': r'مالك\s+الملك\s*:',
        'ذُو الْجَلالِ وَالإِكْرَامِ': r'ذو\s+الجلال\s+والاكرام\s*:',
    }
    H = re.compile(r'[\u0610-\u061a\u064b-\u065f]')

    def span_to_text(so, eo):
        return re.sub(r'\s+', ' ', orig[so:eo]).strip()

    def tidy(seg):
        seg = re.sub(r'^\[[٠-٩]+\]\s*', '', seg)
        seg = re.sub(r'^[٠-٩]{1,3}(\s*[-–]\s*[٠-٩]{1,3})?\s*[-–]\s*', '', seg)
        seg = re.sub(r'\s*\([٠-٩]+\)', '', seg)
        seg = re.sub(r'\s+', ' ', seg).strip()
        if len(seg) > 620:
            cut = seg.rfind('.', 320, 620)
            seg = seg[:cut + 1] if cut > 0 else seg[:620]
        return seg

    res, miss = {}, []
    for n in names:
        k = nz(n['n']); core = k[2:] if k.startswith('ال') else k
        hit = None
        for i, (a, b, num, ph) in enumerate(hdr):
            if re.search(r'(?:^|\s)ال?' + re.escape(core) + r'(?:\s|$)', ph):
                hit = i; break
        if hit is None:
            anc = ANCHOR.get(n['n'])
            m = re.search(anc, N) if anc else None
            if not m:
                miss.append(n['n']); continue
            nxt = [h for h in hdr if h[0] >= m.start()]
            a, b = m.start(), m.end()
            num = nxt[0][2] if nxt else '؟'
            end = nxt[1][0] if len(nxt) > 1 else b + 700
            raw = span_to_text(M[a], M[min(end - 1, len(M) - 1)])
            res[n['n']] = {'num': num, 'page': page_at(a), 'text': tidy(raw), 'raw': raw}
            continue
        a, b, num, ph = hdr[hit]
        end = hdr[hit + 1][0] if hit + 1 < len(hdr) else b + 700
        seg = span_to_text(M[a], M[min(end - 1, len(M) - 1)])
        mates = [n2 for n2 in names if n2 is not n and
                 re.search(r'(?:^|\s)ال?' + re.escape((nz(n2['n'])[2:] if nz(n2['n']).startswith('ال') else nz(n2['n']))) + r'(?:\s|$)', ph)]
        if mates:
            words = [n['n']] + [m2['n'] for m2 in mates]
            def pos_in_ph(w):
                b2 = nz(w); b2 = b2[2:] if b2.startswith('ال') else b2
                mm = re.search(re.escape(b2), ph)
                return mm.start() if mm else 999
            words.sort(key=pos_in_ph)
            marks = []
            for w in words:
                bare = nz(w); bare = bare[2:] if bare.startswith('ال') else bare
                m2 = re.search(r'(?:\[?و\]?|ف)[\u0610-\u061a\u064b-\u065f]*\s*(?:\([٠-٩]+\)\s*)?ال?'
                               + dia_re(bare) + r'[\u0610-\u061a\u064b-\u065f]*\s*:', seg)
                marks.append(m2.start() if m2 else None)
            idx = words.index(n['n'])
            ms = [(i, p2) for i, p2 in enumerate(marks) if p2 is not None]
            if len(ms) >= 2 and any(i != idx for i, p2 in ms):
                before = [p2 for i, p2 in ms if i < idx]
                after = [p2 for i, p2 in ms if i > idx]
                st = marks[idx] if marks[idx] is not None else (max(before) if before else 0)
                en = min(after) if after else len(seg)
                if en - st > 60:
                    seg = seg[st:en]
        res[n['n']] = {'num': num, 'page': page_at(a), 'text': tidy(seg), 'raw': seg}

    flat = re.sub(r'\s+', ' ', orig)
    bad = [k2 for k2, v in res.items() if re.sub(r'\s+', ' ', v['raw']) not in flat]
    out = {'source': SRC_NAME, 'items': res, 'missing': miss, 'unverified': bad}
    json.dump(out, open(os.path.join(D, 'asma_src.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('covered', len(res), 'missing', len(miss), 'unverified', len(bad))
    if miss: print('MISSING:', ' | '.join(miss))
    if bad: print('UNVERIFIED:', ' | '.join(bad[:6]))
    if miss or bad or len(res) != len(names):
        print('BUILD STOPPED: مش كل الأسماء عندها نص حرفي متحقق منه')
        sys.exit(1)
    # دمج الشرح في asma.json.br مع الحفاظ على الاسم والمصدر القرآني/الحديثي
    data = json.loads(brotli.decompress(open(os.path.join(D, 'asma.json.br'), 'rb').read()))
    for item in data['names']:
        e = res.get(item['n'])
        if not e:
            print('STOP: لا يوجد شرح لـ', item['n']); sys.exit(1)
        item['m'] = e['text']
        item['msrc'] = SRC_NAME
        item['mpage'] = e['page']
    data['source'] = (data.get('source', '') +
                      ' | الشرح: شأن الدعاء للخطابي (ت ٣٨٨هـ) ت. أحمد يوسف الدقاق، بأرقام الصفحات')
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
    open(os.path.join(D, 'asma.json.br'), 'wb').write(brotli.compress(raw, quality=11))
    print('wrote asma.json.br', len(raw), 'bytes raw')


if __name__ == '__main__':
    main()
