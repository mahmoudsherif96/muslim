/* ===== مسلم — حساب المواريث (الفرض والتعصيب) =====
   يغطي الحالات المعروفة فقط، ويظهر تنبيه «راجع عالمًا» في الحالات النادرة أو الخلافية. */
(function () {
  function g(a, b) {
    if (b === 0) return { n: 0, d: 1 };
    if (b < 0) { a = -a; b = -b; }
    var x = a, y = b, t;
    while (y) { t = x % y; x = y; y = t; }
    var k = Math.abs(x) || 1;
    return { n: a / k, d: b / k };
  }
  function add(a, b) { return g(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return g(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return g(a.n * b.n, a.d * b.d); }
  function div(a, b) { return g(a.n * b.d, a.d * b.n); }
  function cmp(a, b) { return a.n * b.d - b.n * a.d; }
  function F(n, d) { return g(n, d); }
  function txt(f) {
    if (f.d === 1) return String(f.n);
    return f.n + '/' + f.d;
  }

  App.faraid = function (h) {
    var res = [], warns = [];
    var E = h.estate || 0;
    var sons = h.sons | 0, daus = h.daughters | 0;
    var gsons = h.grandsons | 0, gdaus = h.granddaughters | 0;
    var father = h.father | 0, mother = h.mother | 0;
    var gfather = (h.gfather | 0) && !father ? 1 : 0;
    var gmother = (h.gmother | 0) && !mother ? 1 : 0;
    var husb = h.husband | 0, wives = h.wives | 0;
    var fbro = h.fbro | 0, fsis = h.fsis | 0;
    var pbro = h.pbro | 0, psis = h.psis | 0;
    var mat = h.maternal | 0;

    var hasDesc = (sons + daus + gsons + gdaus) > 0;
    var hasMaleDesc = (sons + gsons) > 0;
    var sibTotal = fbro + fsis + pbro + psis + mat;

    if (husb && wives) { warns.push('لا يجتمع زوج وزوجة في مسألة واحدة.'); return { items: [], warns: warns }; }
    if (!hasDesc && !father && !gfather && !mother && !gmother && !sibTotal && !husb && !wives) {
      warns.push('لا يوجد وارث من الأصول أو الفروع أو الحواشي المذكورة — راجع عالمًا.');
      return { items: [], warns: warns };
    }

    var total = F(0, 1);
    var items = [];
    function give(name, frac, reason) {
      if (cmp(frac, F(0, 1)) <= 0) return;
      items.push({ name: name, f: frac, reason: reason });
      total = add(total, frac);
    }

    /* الزوجية */
    if (husb) give('الزوج', hasDesc ? F(1, 4) : F(1, 2), hasDesc ? 'الربع لوجود الفرع الوارث' : 'النصف لعدم الفرع الوارث');
    if (wives) give('الزوجة', hasDesc ? F(1, 8) : F(1, 4), (hasDesc ? 'الثمن' : 'الربع') + ' لعدم/وجود الفرع الوارث' + (wives > 1 ? ' — تُقسم بين ' + wives : ''));

    /* الأم */
    var motherFrac = null;
    if (mother) {
      if (hasDesc || sibTotal >= 2) motherFrac = F(1, 6);
      else if (father && !hasDesc && sibTotal === 0 && !gfather) {
        var spouseShare = husb ? F(1, 2) : (wives ? F(1, 4) : F(0, 1));
        motherFrac = mul(F(1, 3), sub(F(1, 1), spouseShare));
        warns.push('هذه من مسألتي «الغراوين»: الأم تأخذ ثلث الباقي بعد نصيب الزوجية، لا ثلث التركة.');
      } else motherFrac = F(1, 3);
      give('الأم', motherFrac, motherFrac.n === 1 && motherFrac.d === 6 ? 'السدس لوجود الفرع الوارث أو تعدد الإخوة' :
        (motherFrac.n === 1 && motherFrac.d === 3 ? 'الثلث لعدم الفرع الوارث وعدم تعدد الإخوة' : 'ثلث الباقي (الغراوين)'));
    }

    /* الجدة */
    if (gmother) give('الجدة', F(1, 6), 'السدس لعدم الأم');

    /* الأب */
    if (father) {
      if (hasMaleDesc) give('الأب', F(1, 6), 'السدس مع وجود الفرع الوارث الذكر');
      else if (hasDesc) { give('الأب', F(1, 6), 'السدس فرضًا مع الفرع الوارث الأنثى، وله الباقي تعصيبًا'); }
      else { items.push({ name: 'الأب', f: null, reason: 'عاصب: يأخذ الباقي بعد أصحاب الفروض' }); }
    }

    /* الجد */
    if (gfather) {
      if (sibTotal > 0) warns.push('الجد مع الإخوة مسألة خلافية بين الفقهاء — النتيجة هنا تقديرية، راجع عالمًا.');
      if (hasMaleDesc) give('الجد', F(1, 6), 'السدس مع الفرع الوارث الذكر (يقوم مقام الأب)');
      else if (hasDesc) give('الجد', F(1, 6), 'السدس مع الفرع الوارث الأنثى');
      else items.push({ name: 'الجد', f: null, reason: 'عاصب: يأخذ الباقي (يقوم مقام الأب)' });
    }

    /* البنات */
    var dauAsaba = false;
    if (daus > 0) {
      if (sons > 0) dauAsaba = true;
      else if (daus === 1) give('البنت', F(1, 2), 'النصف لانفرادها وعدم وجود ابن');
      else give('البنات', F(2, 3), 'الثلثان لتعددهن وعدم وجود ابن');
    }

    /* أولاد الابن */
    if (sons === 0 && (gsons > 0 || gdaus > 0)) {
      if (gsons > 0) { if (gdaus > 0) { /* asaba together */ } }
      else if (gdaus === 1) give('بنت الابن', daus === 1 ? F(1, 6) : F(1, 2), daus === 1 ? 'السدس تكملة للثلثين' : 'النصف');
      else if (gdaus >= 2) give('بنات الابن', daus === 1 ? F(1, 6) : F(2, 3), daus === 1 ? 'السدس تكملة' : 'الثلثان');
    }

    /* الأخوات الشقيقات */
    var fsisAsaba = false, fsisFard = null;
    var blockedSiblings = hasDesc || father || gfather;
    if (!blockedSiblings) {
      if (fbro > 0) { if (fsis > 0) fsisAsaba = true; }
      else if (fsis === 1) { fsisFard = F(1, 2); give('الأخت الشقيقة', F(1, 2), 'النصف لانفرادها وعدم وجود أخ شقيق أو فرع وارث'); }
      else if (fsis >= 2) { fsisFard = F(2, 3); give('الأخوات الشقيقات', F(2, 3), 'الثلثان لتعددهن'); }
    }

    /* الأخوات لأب */
    if (!blockedSiblings && fbro === 0 && fsis === 0) {
      if (pbro > 0) { /* asaba */ }
      else if (psis === 1) give('الأخت لأب', fsisFard ? F(1, 6) : F(1, 2), fsisFard ? 'السدس تكملة للثلثين' : 'النصف');
      else if (psis >= 2) give('الأخوات لأب', fsisFard ? F(1, 6) : F(2, 3), fsisFard ? 'السدس تكملة' : 'الثلثان');
    }

    /* الإخوة لأم */
    if (!blockedSiblings && mat > 0) {
      if (mat === 1) give('الأخ/الأخت لأم', F(1, 6), 'السدس لانفراده');
      else give('الإخوة لأم', F(1, 3), 'الثلث لتعددهم، يُقسم بالتساوي');
    }

    /* العول */
    if (cmp(total, F(1, 1)) > 0) {
      warns.push('المسألة فيها «عول»: مجموع الفروض أكبر من التركة، فتُنقص الأنصبة بالتناسب.');
    }

    /* التعصيب */
    var residue = sub(F(1, 1), total);
    var asaba = null, asabaReason = '';
    if (cmp(residue, F(0, 1)) > 0) {
      if (sons > 0) {
        var parts = sons * 2 + daus;
        var per = div(residue, F(parts, 1));
        var out = [];
        if (sons > 0) out.push({ name: 'الابن', f: mul(per, F(2, 1)), reason: 'عصبة: للذكر مثل حظ الأنثيين' });
        if (daus > 0) out.push({ name: 'البنت', f: per, reason: 'عصبة مع الابن: للذكر مثل حظ الأنثيين' });
        asaba = out; asabaReason = 'الباقي للابن والبنت تعصيبًا';
        // remove daughters' fard entry if it existed
        items = items.filter(function (x) { return x.name !== 'البنت' && x.name !== 'البنات'; });
      } else if (gsons > 0 && sons === 0) {
        var parts2 = gsons * 2 + gdaus;
        var per2 = div(residue, F(parts2, 1));
        asaba = [];
        asaba.push({ name: 'ابن الابن', f: mul(per2, F(2, 1)), reason: 'عصبة' });
        if (gdaus > 0) asaba.push({ name: 'بنت الابن', f: per2, reason: 'عصبة مع ابن الابن' });
        items = items.filter(function (x) { return x.name.indexOf('بنت الابن') < 0 && x.name.indexOf('بنات الابن') < 0; });
      } else if (father) {
        asaba = [{ name: 'الأب', f: residue, reason: 'الباقي للأب تعصيبًا' }];
        items = items.filter(function (x) { return x.name !== 'الأب' || x.f !== null; });
        var hadFard = false;
        for (var i = 0; i < items.length; i++) if (items[i].name === 'الأب') hadFard = true;
        if (hadFard) asaba = [{ name: 'الأب (الباقي)', f: residue, reason: 'الباقي للأب بعد السدس' }];
      } else if (gfather) {
        asaba = [{ name: 'الجد (الباقي)', f: residue, reason: 'الباقي للجد تعصيبًا' }];
      } else if (fbro > 0) {
        var parts3 = fbro * 2 + fsis;
        var per3 = div(residue, F(parts3, 1));
        asaba = [{ name: 'الأخ الشقيق', f: mul(per3, F(2, 1)), reason: 'عصبة' }];
        if (fsis > 0) asaba.push({ name: 'الأخت الشقيقة', f: per3, reason: 'عصبة مع الأخ الشقيق' });
        if (fsisAsaba) items = items.filter(function (x) { return x.name.indexOf('الأخت') < 0 && x.name.indexOf('الأخوات') < 0; });
      } else if (pbro > 0) {
        var parts4 = pbro * 2 + psis;
        var per4 = div(residue, F(parts4, 1));
        asaba = [{ name: 'الأخ لأب', f: mul(per4, F(2, 1)), reason: 'عصبة' }];
        if (psis > 0) asaba.push({ name: 'الأخت لأب', f: per4, reason: 'عصبة مع الأخ لأب' });
      } else {
        warns.push('لا يوجد عاصب، وبقي من التركة نصيب — هذه حالة «رد» أو «ذوي أرحام»، راجع عالمًا.');
      }
    }
    if (asaba) {
      for (var k = 0; k < asaba.length; k++) items.push(asaba[k]);
    }
    if (gsons === 0 && gdaus > 0 && sons === 0 && cmp(residue, F(0, 1)) > 0) {
      warns.push('بنت الابن مع الفرع الوارث الأنثى: تحقق من التكملة، راجع عالمًا.');
    }

    /* الحساب النهائي */
    var sum = F(0, 1);
    for (var m = 0; m < items.length; m++) if (items[m].f) sum = add(sum, items[m].f);
    var scale = cmp(sum, F(0, 1)) > 0 ? sum : F(1, 1);
    var out = [];
    for (var n = 0; n < items.length; n++) {
      var it = items[n];
      var share = it.f ? div(it.f, scale) : F(0, 1);
      out.push({
        name: it.name,
        frac: it.f ? txt(it.f) : '—',
        pct: Math.round(share.n / share.d * 1000) / 10,
        amount: Math.round(share.n / share.d * E * 100) / 100,
        reason: it.reason
      });
    }
    return { items: out, warns: warns };
  };
})();
