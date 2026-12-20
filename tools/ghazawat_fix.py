# -*- coding: utf-8 -*-
"""يصلّح مراجع الغزوات على السيرة، ويشيل السطر اللي تحت الاسم لما يكون مكرر أو مش وصف.
كل التغييرات مربوطة بنص المصدر نفسه (assert على أول باراجراف في كل باب)."""
import json, brotli, sys

SRC = "/home/sandbox/app/assets/data/books/seerah.json.br"
GZ  = "/home/sandbox/app/assets/data/ghazawat.json.br"

seerah = json.loads(brotli.decompress(open(SRC, "rb").read()))
gz = json.loads(brotli.decompress(open(GZ, "rb").read()))
ch = seerah["chapters"]
B = gz["battles"]
by = {b["name"]: b for b in B}

# --- 1) الخندق: الباب 144 نصه من الباراجراف 4 حديث الخندق، ودومة الجندل هو 0..3
assert ch[144]["ps"][0].startswith("قال ابن اسحاق ثم انصرف رسول الله"), ch[144]["ps"][0][:60]
assert ch[144]["ps"][4].startswith("اليهود تحزب"), ch[144]["ps"][4][:60]
assert "الخندق" in ch[144]["ps"][70], ch[144]["ps"][70][:60]
k = by["غزوة الخندق (الأحزاب)"]
k["ch"], k["from"], k["to"] = 144, 4, 71
k["title"] = ""
d = by["غزوة دومة الجندل"]
d["ch"], d["from"], d["to"] = 144, 0, 3
# عنوان الباب (دومة الجندل) هو وصفها فعلاً — يفضل زي ما هو

# --- 2) تبوك: الباب 99 عنوانه «إسلام عبدالله بن سلام»، ونص تبوك في الباب 171 من 72
assert ch[99]["t"].startswith("إسلام عبدالله"), ch[99]["t"]
assert ch[171]["ps"][72].startswith("التهيؤ للغزو"), ch[171]["ps"][72][:60]
assert "تبوك" in ch[171]["ps"][99], ch[171]["ps"][99][:60]
t = by["غزوة تبوك"]
t["ch"], t["from"], t["to"] = 171, 72, len(ch[171]["ps"])
t["title"] = ""

# --- 3) أحد: السطر اللي تحتها عنوان جزء من الكتاب مش وصف الغزوة
u = by["غزوة أحد"]
assert u["title"].startswith("تم بعون الله الجز الثالث"), u["title"][:40]
u["title"] = ""

# --- 4) أي سطر مكرر للاسم يتشال
removed = []
for b in B:
    if (b.get("title") or "").strip() == (b.get("name") or "").strip():
        removed.append(b["name"]); b["title"] = ""

out = json.dumps(gz, ensure_ascii=False, separators=(",", ":")).encode()
open(GZ, "wb").write(brotli.compress(out, quality=11))

print("battles:", len(B))
print("subtitle removed (duplicate of name):", len(removed), removed)
print("no subtitle at all:", sum(1 for b in B if not (b.get("title") or "").strip()))
for n in ["غزوة الخندق (الأحزاب)", "غزوة تبوك", "غزوة دومة الجندل", "غزوة أحد"]:
    b = by[n]; print(" %-24s ch%-4d[%d:%d] title=%r" % (n, b["ch"], b["from"], b["to"], b.get("title")))
print("br bytes:", len(open(GZ, "rb").read()))
