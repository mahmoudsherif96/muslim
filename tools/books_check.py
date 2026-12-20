# فحص صحة كل كتاب من داخل الـAPK المبني نفسه: يفتح، عنوانه موجود، وكل باب/فقرة قابلة للقراءة
import sys, zipfile, json, brotli
apk = sys.argv[1]
z = zipfile.ZipFile(apk)
names = sorted(n for n in z.namelist() if n.startswith('assets/data/books/') and n.endswith('.json.br'))
rows=[]; ok=0; bad=0
for n in names:
    slug = n.split('/')[-1].replace('.json.br','')
    try:
        d = json.loads(brotli.decompress(z.read(n)))
        title = (d.get('title') or '').strip()
        chs = d.get('chapters') or []
        hs = d.get('hadiths') or []
        problems = []
        notes = []
        if not title: problems.append('بلا عنوان')
        if hs:
            empt = [h for h in hs if not (str(h[2]) if len(h) > 2 else '').strip()]
            nonum = [h for h in hs if len(h) < 3]
            paras = len(hs) - len(empt)
            if empt: problems.append('%d حديث فاضي' % len(empt))
            if nonum: problems.append('%d حديث بلا ترقيم' % len(nonum))
            # أبواب فاضية: مسموح بيها في المصدر، بس لازم تتعرض برسالة مش شاشة بيضا
            from collections import Counter
            cnt = Counter(h[1] for h in hs if len(h) > 2)
            empty_ch = [c for c in chs if cnt.get(c.get('id'), 0) == 0]
            if empty_ch: notes.append('%d باب فاضي (مخفي من القايمة)' % len(empty_ch))
        else:
            if not chs: problems.append('بلا أبواب')
            notitle = [c for c in chs if not (c.get('t') or '').strip()]
            emptch = [c for c in chs if not [p for p in (c.get('ps') or []) if str(p).strip()]]
            emptp = sum(1 for c in chs for p in (c.get('ps') or []) if not str(p).strip())
            paras = sum(len([p for p in (c.get('ps') or []) if str(p).strip()]) for c in chs)
            if notitle: problems.append('%d باب بلا عنوان' % len(notitle))
            if emptch: problems.append('%d باب فاضي' % len(emptch))
            if emptp: problems.append('%d فقرة فاضية' % emptp)
        good = not problems and paras > 0
        verdict = ('سليم' if good else '؛ '.join(problems)) + ((' · ' + '؛ '.join(notes)) if notes else '')
        rows.append((slug, len(chs), paras, verdict))
        ok += 1 if good else 0; bad += 0 if good else 1
    except Exception as e:
        rows.append((slug, 0, 0, 'تالف: ' + str(e)[:40])); bad += 1
print('%-18s %8s %10s  %s' % ('الكتاب','الأبواب','الفقرات','النتيجة'))
for r in rows: print('%-18s %8d %10d  %s' % (r[0], r[1], r[2], r[3]))
print('\n%d سليم · %d مشكلة · من %d كتاب' % (ok, bad, len(rows)))
sys.exit(1 if bad else 0)
