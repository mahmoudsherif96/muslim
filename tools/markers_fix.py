# -*- coding: utf-8 -*-
"""يحوّل علامات المصدر $ و% لنص نظيف: كل علامة بتتحول لسطر جديد (U+2028)،
والكلام نفسه ما يتغيرش حرف. بيتأكد إن النص بعد إزالة العلامات = النص بعد إزالة الفواصل."""
import json, brotli, glob, os, re

BOOKS = "/home/sandbox/app/assets/data/books"
SEP = "\u2028"


def ws(s):
    return re.sub(r"\s+", " ", s).strip()


def fix_str(s):
    if "$" not in s and "%" not in s:
        return s, 0, 0
    d, p = s.count("$"), s.count("%")
    t = s.replace("%", SEP).replace("$", SEP)
    segs = [x.strip() for x in t.split(SEP)]
    segs = [x for x in segs if x]
    out = SEP.join(segs)
    assert ws(out.replace(SEP, " ")) == ws(re.sub(r"[$%]", " ", s)), s[:80]
    return out, d, p


def walk(o, stats):
    if isinstance(o, str):
        n, d, p = fix_str(o)
        stats["d"] += d
        stats["p"] += p
        if n != o:
            stats["strings"] += 1
        return n
    if isinstance(o, list):
        return [walk(x, stats) for x in o]
    if isinstance(o, dict):
        return {k: walk(v, stats) for k, v in o.items()}
    return o


total = {"d": 0, "p": 0, "strings": 0, "files": 0}
for path in sorted(glob.glob(os.path.join(BOOKS, "*.br"))):
    raw = open(path, "rb").read()
    d = json.loads(brotli.decompress(raw))
    txt = json.dumps(d, ensure_ascii=False)
    if "$" not in txt and "%" not in txt:
        continue
    before = (txt.count("$"), txt.count("%"))
    st = {"d": 0, "p": 0, "strings": 0}
    d2 = walk(d, st)
    out = json.dumps(d2, ensure_ascii=False, separators=(",", ":")).encode()
    open(path, "wb").write(brotli.compress(out, quality=11))
    after_txt = json.dumps(d2, ensure_ascii=False)
    print("%-24s before $%-5d %%%-6d -> after $%d %% %d | strings changed %d"
          % (os.path.basename(path), before[0], before[1],
             after_txt.count("$"), after_txt.count("%"), st["strings"]))
    total["d"] += before[0]
    total["p"] += before[1]
    total["strings"] += st["strings"]
    total["files"] += 1
print("TOTAL files %d | $ %d -> 0 | %% %d -> 0 | strings changed %d"
      % (total["files"], total["d"], total["p"], total["strings"]))
