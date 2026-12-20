#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص ملف الأنبياء قبل الدمج في التطبيق."""
import json, re, sys, unicodedata

QP = '/home/sandbox/app/assets/data/quran.json'
PP = sys.argv[1] if len(sys.argv) > 1 else '/home/sandbox/app/assets/data/prophets.json'

AR2EN = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')

def norm(s):
    s = s.translate(AR2EN)
    s = re.sub(r'[أإآٱ]', 'ا', s)
    s = re.sub(r'ى', 'ي', s)
    s = re.sub(r'ة', 'ه', s)
    s = re.sub(r'[^\u0621-\u064A]', '', s)
    return s

q = json.load(open(QP, encoding='utf-8'))
surahs = q['surahs']
by_name = {norm(s['name']): s for s in surahs}

d = json.load(open(PP, encoding='utf-8'))
ps = d.get('prophets', [])
errs, warns = [], []

if len(ps) != 25:
    errs.append(f'عدد الأنبياء {len(ps)} مش ٢٥')

ns = [p.get('n') for p in ps]
if sorted(ns) != list(range(1, 26)):
    errs.append(f'أرقام n مش ١..٢٥: {sorted(ns)}')

sec_total = 0
for p in ps:
    n = p.get('n')
    if not p.get('name'):
        errs.append(f'نبي {n}: من غير اسم')
    if not isinstance(p.get('ayat'), list):
        errs.append(f'{p.get("name")}: ayat مش مصفوفة')
    else:
        for a in p['ayat']:
            if not (isinstance(a, list) and len(a) == 2):
                errs.append(f'{p.get("name")}: زوج آيات غلط {a}'); continue
            sn, an = a
            if not (1 <= sn <= 114 and 1 <= an <= len(surahs[sn-1]['ayat'])):
                errs.append(f'{p.get("name")}: آية مش موجودة {a}')
    for i, part in enumerate(p.get('story', [])):
        sec_total += 1
        t = part.get('t') or ''
        if len(t.strip()) < 80:
            warns.append(f'{p.get("name")} قسم {i}: متن قصير ({len(t.strip())} حرف)')
        if 'summary' not in part:
            errs.append(f'{p.get("name")} قسم {i}: مفتاح summary ناقص')
        if part.get('p') is not None and not re.match(r'^ص\s*\d+(\s*[-–]\s*\d+)?$', part['p'].translate(AR2EN)):
            warns.append(f'{p.get("name")} قسم {i}: صيغة صفحة غريبة {part.get("p")!r}')
        # Quran refs inside text
        for m in re.finditer(r'\[([^\]]{2,40})\]', t):
            inner = m.group(1).translate(AR2EN)
            mm = re.match(r'^\s*([^:：]+)[:：]\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$', inner)
            if not mm:
                errs.append(f'{p.get("name")} قسم {i}: مرجع مش مفهوم [{m.group(1)}]')
                continue
            sn_name, a1, a2 = mm.group(1), int(mm.group(2)), mm.group(3)
            s = by_name.get(norm(sn_name))
            if not s:
                errs.append(f'{p.get("name")} قسم {i}: سورة غير معروفة «{sn_name}»')
                continue
            last = len(s['ayat'])
            if not (1 <= a1 <= last):
                errs.append(f'{p.get("name")} قسم {i}: آية {a1} خارج {s["name"]}')
            if a2 and not (1 <= int(a2) <= last):
                errs.append(f'{p.get("name")} قسم {i}: نهاية مدى {a2} خارج {s["name"]}')
    if not p.get('lessons'):
        warns.append(f'{p.get("name")}: مفيش lessons')
    if not p.get('rejected'):
        warns.append(f'{p.get("name")}: مفيش rejected')
    src = p.get('source') or {}
    if not src.get('name'):
        errs.append(f'{p.get("name")}: مفيش source.name')

# عناوين ميكانيكية: «... — الجزء 1 من 12» في أي موضع
mech = 0
for p in ps:
    for part in p.get('story', []):
        h = (part.get('h') or '').translate(AR2EN)
        if re.search(r'الجزء\s*\d+\s*من\s*\d+', h):
            mech += 1
nop = sum(1 for p in ps for part in p.get('story', []) if not part.get('p'))
print(f'عناوين ميكانيكية: {mech} | أقسام بدون p: {nop}')
print(f'بدون lessons: {[p.get("name") for p in ps if not p.get("lessons")]}')
print(f'بدون rejected: {[p.get("name") for p in ps if not p.get("rejected")]}')
print(f'أنبياء: {len(ps)} | أقسام: {sec_total}')
print(f'أخطاء: {len(errs)} | تحذيرات: {len(warns)}')
for e in errs[:40]:
    print('  ✗', e)
for w in warns[:15]:
    print('  !', w)
sys.exit(1 if errs else 0)
