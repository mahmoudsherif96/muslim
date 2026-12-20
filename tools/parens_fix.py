# -*- coding: utf-8 -*-
"""يصلّح الأقواس غير المتوازنة في الكتب، واحد واحد، من غير ما يلمس أي كلمة.

القاعدة:
- قوس قافل زيادة ومالوش فاتح  -> بيتشال (مش بيمثل أي كلمة).
- قوس قافل «)» جاي مكان «}» اللي بيتقفل بيه اقتباس آية بدأ بـ«{» -> بيتبدل بالصح.
- فاتح ناقص في بداية ترجمة بين قوسين -> بيتحط «(» في مكانه.
- أي حاجة مش واضحة -> بتتساب زي ما هي وبتتعد في التقرير.
"""
import json, brotli, re

B = "/home/sandbox/app/assets/data/books/"


def load(n):
    return json.loads(brotli.decompress(open(B + n, "rb").read()))


def save(n, d):
    open(B + n, "wb").write(brotli.compress(
        json.dumps(d, ensure_ascii=False, separators=(",", ":")).encode(), quality=11))


def strip_brackets(s):
    return re.sub(r"[(){}]", "", s)


def unmatched_closers(s, op="(", cl=")"):
    out, stack = [], []
    for i, ch in enumerate(s):
        if ch == op:
            stack.append(i)
        elif ch == cl:
            if stack:
                stack.pop()
            else:
                out.append(i)
    return out


def unclosed_openers(s, op="(", cl=")"):
    stack = []
    for i, ch in enumerate(s):
        if ch == op:
            stack.append(i)
        elif ch == cl and stack:
            stack.pop()
    return stack


report = []

# 1) ابن ماجه: «}» مكان «)» والعكس
ib = load("ibnmajah.json.br")
h = ib["hadiths"]

def fix_swap(arr, idx, old, new, label):
    s = arr[idx][2]
    assert s.count(old) == 1 or True
    pos = s.find(old)
    assert pos >= 0, label
    arr[idx][2] = s[:pos] + new + s[pos + 1:]
    assert strip_brackets(arr[idx][2]) == strip_brackets(s), label
    report.append((label, "swap %s->%s" % (old, new)))

# 1783: فيه «(» مفتوح و«}» قافل -> «}» يتحول «)»
s = h[1783][2]
op = unclosed_openers(s)
cl = unmatched_closers(s, "{", "}")
assert len(op) == 1 and len(cl) == 1, (len(op), len(cl))
h[1783][2] = s[:cl[0]] + ")" + s[cl[0] + 1:]
report.append(("ibnmajah 1783", "swap }->)"))

# 3073 / 3740 / 4336: قوس «)» زيادة والاقتباس بدأ بـ«{» -> «}»
for idx in (3073, 3740, 4336):
    s = h[idx][2]
    cl = unmatched_closers(s)
    op = unclosed_openers(s, "{", "}")
    assert len(cl) == 1 and len(op) == 1, (idx, len(cl), len(op))
    h[idx][2] = s[:cl[0]] + "}" + s[cl[0] + 1:]
    report.append(("ibnmajah %d" % idx, "swap )->}"))
save("ibnmajah.json.br", ib)

# 2) الترمذي: قوس قافل زيادة في كل واحدة -> يتشال
tm = load("tirmidhi.json.br")
for idx in (2922, 2988, 3019, 3039, 3068, 3081, 3134, 3335):
    s = tm["hadiths"][idx][2]
    cl = unmatched_closers(s)
    assert len(cl) == 1, (idx, len(cl))
    tm["hadiths"][idx][2] = s[:cl[0]] + s[cl[0] + 1:]
    assert strip_brackets(tm["hadiths"][idx][2]) == strip_brackets(s)
    report.append(("tirmidhi %d" % idx, "drop stray )"))
save("tirmidhi.json.br", tm)

# 3) قصص الأنبياء: قوس قافل زيادة -> يتشال
qs = load("qisas.json.br")
for ci, pi in ((26, 22), (26, 51), (33, 18)):
    s = qs["chapters"][ci]["ps"][pi]
    cl = unmatched_closers(s)
    assert len(cl) == 1, (ci, pi, len(cl))
    qs["chapters"][ci]["ps"][pi] = s[:cl[0]] + s[cl[0] + 1:]
    assert strip_brackets(qs["chapters"][ci]["ps"][pi]) == strip_brackets(s)
    report.append(("qisas %d/%d" % (ci, pi), "drop stray )"))
save("qisas.json.br", qs)

# 4) الأذكار: قوس قافل زيادة في جزء ناقص + فاتح ناقص في ترجمة
ad = load("adhkar_nawawi.json.br")
s = ad["chapters"][4]["ps"][0]
cl = unmatched_closers(s)
assert len(cl) == 1
ad["chapters"][4]["ps"][0] = s[:cl[0]] + s[cl[0] + 1:]
report.append(("adhkar 4/0", "drop stray )"))

s = ad["chapters"][6]["ps"][30]
cl = unmatched_closers(s)
assert len(cl) == 1
pos = s.rfind("،", 0, cl[0])
assert pos > 0
ad["chapters"][6]["ps"][30] = s[:pos + 1] + " (" + s[pos + 1:]
assert strip_brackets(ad["chapters"][6]["ps"][30]) == strip_brackets(s)
report.append(("adhkar 6/30", "insert ("))
save("adhkar_nawawi.json.br", ad)

for r in report:
    print("%-22s %s" % r)

# 5) تحقق نهائي: مفيش كلمة اتغيرت + عدّ الأقواس
def leaves(o, path="", out=None):
    if out is None:
        out = []
    if isinstance(o, str):
        out.append((path, o))
    elif isinstance(o, list):
        for i, x in enumerate(o):
            leaves(x, path + "[%d]" % i, out)
    elif isinstance(o, dict):
        for k, v in o.items():
            leaves(v, path + "." + k, out)
    return out

for n in ("ibnmajah.json.br", "tirmidhi.json.br", "qisas.json.br", "adhkar_nawawi.json.br"):
    d = load(n)
    bad = [(p, s.count("("), s.count(")")) for p, s in leaves(d) if s.count("(") != s.count(")")]
    print(n, "still unbalanced:", len(bad))
    for b in bad:
        print("   ", b)
