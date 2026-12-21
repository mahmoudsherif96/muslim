/* ===== مسلم — screens part 4: ruqyah, duas, asma, calendar, zakat, wird, search, settings ===== */
/* صوت الرقية من ملفات القرآن الموجودة جوه التطبيق — مفيش أي ملف صوت جديد */
/* يعزل كل مقطع لاتيني/عربي في bdi عشان الأقواس والنقط تطلع في مكانها */
function bidiRuns(str) {
  /* بيلفّ كل مقطع لاتيني في span معزول LTR، وبس. العربي والأقواس والمسافات بتفضل في سياق RTL */
  var esc = App.esc(String(str)), out = '', run = '', inLat = false, i, ch;
  function flush() { if (run) { out += inLat ? '<span dir="ltr" style="unicode-bidi:isolate">' + run + '</span>' : run; run = ''; } }
  for (i = 0; i < esc.length; i++) {
    ch = esc.charAt(i);
    var lat = /[A-Za-z0-9@._:\/%-]/.test(ch);
    if (lat !== inLat) { flush(); inLat = lat; }
    run += ch;
  }
  flush();
  return out;
}

App.ruqyahAudio = function (it) {
  var src = String((it && it.src) || ''), t = String((it && it.t) || '');
  if (src.indexOf('الفاتحة') >= 0) return ['audio/quran/001.opus'];
  if (src.indexOf('الإخلاص والفلق والناس') >= 0 || src.indexOf('المعوذتين') >= 0) {
    if (t.indexOf('قُلْ هُوَ') >= 0) return ['audio/quran/112.opus'];
    if (t.indexOf('ٱلْفَلَقِ') >= 0) return ['audio/quran/113.opus'];
    if (t.indexOf('ٱلنَّاسِ') >= 0) return ['audio/quran/114.opus'];
  }
  return null;
};

App.screens.ruqyah = function (v) {
  App.title('الرقية الشرعية', 'من الكتاب والسنة');
  App.load('data/ruqyah.json', function (d) {
    var card = App.el('div', 'card');
    card.innerHTML = '<div class="muted" style="line-height:1.8">' + App.esc(d.intro) + '</div>';
    v.appendChild(card);
    for (var s = 0; s < d.sections.length; s++) {
      v.appendChild(App.el('div', 'section-title', d.sections[s].t));
      for (var i = 0; i < d.sections[s].items.length; i++) {
        (function (it) {
          var c = App.el('div', 'card');
          c.style.marginBottom = '9px';
          var ap = (it.au && it.au.length) ? it.au : App.ruqyahAudio(it);
          c.innerHTML = '<div class="qtext" style="font-size:var(--fs-l);line-height:1.95">' + App.esc(it.t) + '</div>' +
            '<div class="muted" style="margin-top:8px">' + App.esc(it.src) + '</div>' +
            '<div class="row" style="margin-top:8px">' +
            (ap ? '<button class="mini" data-play="1" style="margin-right:8px">▶ اسمع</button>' : '') +
            '<button class="mini" data-sh="1">↗</button></div>';
          c.querySelector('[data-sh]').onclick = function () { App.share(it.t + '\n\n(' + it.src + ')'); };
          if (ap) c.querySelector('[data-play]').onclick = function () { App.audio.play(ap, 0, it.src); };
          v.appendChild(c);
        })(d.sections[s].items[i]);
      }
    }
    v.appendChild(App.srcNote(d.source));
    v.appendChild(App.el('div', 'muted', 'الصوت لكل عنصر قرآني: السور كاملة بصوت المنشاوي، وآيات الرقية مسجّلة آية آية. الأدعية والأحاديث مكتوبة بالنص، وتقدر تسمع الأذكار من قسم الأذكار.'));
  });
};

App.screens.duas = function (v) {
  App.title('الأدعية المأثورة', 'بالهم والحاجة');
  App.load('data/duas.json', function (d) {
    var chips = App.el('div', 'chips');
    v.appendChild(chips);
    var wrap = App.el('div', '');
    v.appendChild(wrap);
    var cur = 0;
    function draw() {
      chips.innerHTML = '';
      for (var i = 0; i < d.cats.length; i++) {
        (function (i) {
          var c = App.el('div', 'chip' + (i === cur ? ' active' : ''), d.cats[i].t);
          c.onclick = function () { cur = i; draw(); };
          chips.appendChild(c);
        })(i);
      }
      wrap.innerHTML = '';
      var cat = d.cats[cur];
      for (var k = 0; k < cat.items.length; k++) {
        (function (it) {
          var c = App.el('div', 'card');
          c.style.marginBottom = '9px';
          c.innerHTML = '<div class="qtext" style="font-size:var(--fs-l);line-height:1.95">' + App.esc(it.t) + '</div>' +
            '<div class="muted" style="margin-top:8px">' + App.esc(it.src) + '</div>';
          wrap.appendChild(c);
        })(cat.items[k]);
      }
    }
    draw();
    v.appendChild(App.srcNote(d.source));
  });
};

App.screens.asma = function (v) {
  App.title('أسماء الله الحسنى', 'الأسماء الحسنى');
  App.load('data/asma.json', function (d) {
    App.title('أسماء الله الحسنى', 'من القرآن والسنة');
    var grid = App.el('div', 'grid name-grid');
    v.appendChild(grid);
    for (var i = 0; i < d.names.length; i++) {
      (function (n, i) {
        var t = App.el('div', 'tile');
        t.classList.add('name-tile');
        t.style.minHeight = '74px';
        t.style.position = 'relative';
        t.innerHTML = '<div style="position:relative;font-family:AmiriQuran,serif;font-size:var(--fs-l);color:var(--text);text-align:center;padding-top:6px">' +
          App.esc(n.n) + '</div><div class="name-num">' + App.num(String(i + 1)) + '</div>';
        t.onclick = function () {
          var sh = App.$('sheet');
          sh.querySelector('.sheet-inner').innerHTML =
            '<div class="center" style="font-family:AmiriQuran,serif;font-size:var(--fs-xl);color:var(--gold2);padding:14px 0">' + App.esc(n.n) + '</div>' +
            (n.m ? '<div class="name-mean">' + App.esc(n.m) + '</div>' : '') +
            (n.msrc ? '<div class="name-src">المصدر: ' + App.esc(n.msrc) +
              (n.mpage ? ' — ص ' + App.num(String(n.mpage)) : '') + '</div>' : '') +
            (n.ref ? '<div class="center" style="margin-top:12px;font-size:var(--fs-s);color:var(--muted)">' + App.esc(n.ref) + '</div>' : '');
          sh.classList.remove('hidden');
        };
        grid.appendChild(t);
      })(d.names[i], i);
    }
    v.appendChild(App.srcNote('كل اسم ومعه مصدره: موضع من القرآن، أو حديث تعداد الأسماء الحسنى — سنن الترمذي ٣٥٠٧ (sunnah.com). اضغط على أي اسم تشوف مصدره.'));
  });
};

/* ---------------- CALENDAR ---------------- */
App.OCCASIONS = {
  '1-1': 'رأس السنة الهجرية', '1-10': 'يوم عاشوراء', '1-9': 'تاسوعاء',
  '3-12': 'المولد النبوي (على قول من أثبته)', '7-27': 'الإسراء والمعراج',
  '8-15': 'ليلة النصف من شعبان', '9-1': 'أول رمضان', '9-27': 'ليلة القدر (المرجّحة)',
  '10-1': 'عيد الفطر', '12-9': 'يوم عرفة', '12-10': 'عيد الأضحى', '12-11': 'أيام التشريق'
};

App.screens.calendar = function (v) {
  App.title('التقويم الهجري', '');
  var today = App.hijriToday();
  var curY = today[0], curM = today[1];
  var head = App.el('div', 'card');
  v.appendChild(head);
  var gridWrap = App.el('div', 'card');
  gridWrap.style.marginTop = '10px';
  v.appendChild(gridWrap);
  var occ = App.el('div', '');
  v.appendChild(occ);

  function draw() {
    var row = App.hijriMonthSrc(curY, curM);
    head.innerHTML = '<div class="row"><button class="mini" id="nextM">‹</button>' +
      '<div class="grow center" style="font-size:var(--fs-m);color:var(--gold2);font-weight:600">' +
      App.HJ_MONTHS[curM - 1] + ' ' + App.num(String(curY)) + 'هـ</div>' +
      '<button class="mini" id="prevM">›</button></div>' +
      '<div class="center muted" style="margin-top:8px">' + App.hijriLabel() + ' — ' + App.gregLabel() + '</div>' +
      '<div class="center" style="margin-top:6px;font-size:var(--fs-xs);color:var(--gold2)">' +
      (row ? App.hijriSrcLabel({ src: row.s }) : App.HIJRI_SRC_LABEL.est) + '</div>';
    head.querySelector('#prevM').onclick = function () {
      curM--; if (curM < 1) { curM = 12; curY--; } draw();
    };
    head.querySelector('#nextM').onclick = function () {
      curM++; if (curM > 12) { curM = 1; curY++; } draw();
    };

    var first = App.hijriToGreg(curY, curM, 1);
    var d0 = row ? App.isoToDate(row.g) : new Date(first[0], first[1] - 1, first[2]);
    var startDow = d0.getDay();
    var nxRow = (curM === 12) ? App.hijriMonthSrc(curY + 1, 1) : App.hijriMonthSrc(curY, curM + 1);
    var nx = curM === 12 ? App.hijriToGreg(curY + 1, 1, 1) : App.hijriToGreg(curY, curM + 1, 1);
    var nxD = nxRow ? App.isoToDate(nxRow.g) : new Date(nx[0], nx[1] - 1, nx[2]);
    var len = Math.round((nxD - d0) / 86400000);
    if (!(len >= 29 && len <= 30)) len = 30;
    var html = '<div class="cal-grid">';
    var dows = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    for (var i = 0; i < 7; i++) html += '<div class="cal-cell dow">' + dows[i] + '</div>';
    for (var b = 0; b < startDow; b++) html += '<div class="cal-cell"></div>';
    for (var d = 1; d <= len; d++) {
      var cellIso = App.isoOf(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + d - 1));
      var isToday = (cellIso === App.isoOf(new Date()));
      var key = curM + '-' + d;
      var cls = 'cal-cell' + (isToday ? ' today' : '') + (App.OCCASIONS[key] ? ' evt' : '');
      html += '<div class="' + cls + '"><span>' + d + '</span></div>';
    }
    html += '</div>';
    gridWrap.innerHTML = html;

    var items = [];
    for (var k in App.OCCASIONS) {
      if (!App.OCCASIONS.hasOwnProperty(k)) continue;
      var parts = k.split('-');
      if (parseInt(parts[0], 10) === curM) items.push([parseInt(parts[1], 10), App.OCCASIONS[k]]);
    }
    items.sort(function (a, b) { return a[0] - b[0]; });
    var h = '<div class="section-title">مناسبات الشهر</div><div class="list">';
    if (!items.length) h += '<div class="empty">لا مناسبات مسجلة هذا الشهر</div>';
    for (var j = 0; j < items.length; j++) {
      h += '<div class="item"><div class="num">' + items[j][0] + '</div><div class="grow"><div class="t">' +
        App.esc(items[j][1]) + '</div><div class="s">' + items[j][0] + ' ' + App.HJ_MONTHS[curM - 1] + '</div></div></div>';
    }
    h += '</div>';
    occ.innerHTML = h;
  }
  draw();
  var refresh = App.el('button', 'btn sm ghost', 'حدّث التقويم والمواقيت من دار الإفتاء');
  refresh.style.marginTop = '10px';
  var refNote = App.el('div', 'muted', '');
  refNote.style.cssText = 'font-size:var(--fs-xs);line-height:1.8;margin-top:6px';
  refNote.textContent = 'بيدوس إنت، مفيش تحديث تلقائي ولا في الخلفية، ومفيش أي حاجة بتتبعت.';
  var isCairo = (function () {
    var cc = App.settings().city || {};
    return String(cc.n || '').indexOf('القاهرة') === 0;
  })();
  if (!isCairo) {
    refresh.disabled = true;
    refresh.style.opacity = '.55';
    refNote.textContent = 'المواقيت الرسمية من دار الإفتاء للقاهرة بس. غيّر المدينة للقاهرة لو عايز تحدّثها.';
  }
  refresh.onclick = function () {
    if (!isCairo) { App.toast('ده للقاهرة بس'); return; }
    refresh.disabled = true;
    refNote.textContent = 'بيجيب من دار الإفتاء…';
    App.hijriRefresh(function (r) {
      refresh.disabled = false;
      var bits = [];
      bits.push(r.times ? 'المواقيت اتظبطت على صفحة الدار' : 'المواقيت: مفيش تحديث');
      if (r.month) bits.push('غرة ' + App.HJ_MONTHS[r.month.m - 1] + ' نزلت من الإعلان');
      if (r.msg) bits.push(r.msg);
      refNote.textContent = bits.join(' · ');
      draw();
    });
  };
  v.appendChild(refresh);
  v.appendChild(refNote);
  var rowsAll = App.hijriRows();
  var annCount = 0, estCount = 0;
  for (var ri = 0; ri < rowsAll.length; ri++) { if (rowsAll[ri].s === 'iftar') annCount++; else estCount++; }
  v.appendChild(App.srcNote('غرر الشهور من إعلانات دار الإفتاء المصرية (دار الإفتاء المصرية — البيانات المنشورة على dar-alifta.org). المعلن دلوقتي ' +
    App.num(String(annCount)) + ' شهر، والباقي (' + App.num(String(estCount)) + ' شهر) تقديري بحساب جدولي لحد ما يُعلن، ومكتوب على كل شهر مصدره.'));
  App.fastingSection(v);
};

/* ---------------- ZAKAT ---------------- */

/* ---------------- WIRD ---------------- */
App.screens.wird = function (v) {
  App.title('وردي اليومي', '');
  var st = App.store.get('wird', { day: '', juz: [] });
  var todayKey = App.hijriToday().join('-');
  if (st.day !== todayKey) { st.day = todayKey; }
  var card = App.el('div', 'card');
  var pct = Math.round(st.juz.length / 30 * 100);
  card.innerHTML = '<div class="row"><div class="grow"><div style="font-size:var(--fs-m);color:var(--gold2);font-weight:600">ختمة القرآن</div>' +
    '<div class="muted">' + st.juz.length + ' من ٣٠ جزءًا</div></div><div class="gold" style="font-size:var(--fs-xl);font-weight:700">' + pct + '%</div></div>' +
    '<div class="progress" style="margin-top:12px"><i style="width:' + pct + '%"></i></div>';
  v.appendChild(card);
  v.appendChild(App.el('div', 'section-title', 'أجزاء الختمة'));
  var grid = App.el('div', 'grid');
  v.appendChild(grid);
  for (var j = 1; j <= 30; j++) {
    (function (j) {
      var done = st.juz.indexOf(j) >= 0;
      var t = App.el('div', 'tile');
      t.style.minHeight = '62px';
      t.style.padding = '10px';
      t.innerHTML = '<div style="font-size:var(--fs-s);color:' + (done ? 'var(--gold)' : 'var(--text)') + ';font-weight:' + (done ? '700' : '400') + '">الجزء ' + j + '</div>' +
        '<div class="ts">' + (done ? '✓ تم' : 'لم يُقرأ') + '</div>';
      t.onclick = function () {
        if (done) st.juz.splice(st.juz.indexOf(j), 1); else st.juz.push(j);
        App.store.set('wird', st);
        App.render();
      };
      grid.appendChild(t);
    })(j);
  }
  var b = App.el('button', 'btn ghost block', 'تصفير الختمة');
  b.style.marginTop = '14px';
  b.onclick = function () { st.juz = []; App.store.set('wird', st); App.render(); };
  v.appendChild(b);
};

/* ---------------- SEARCH ---------------- */
App.screens.search = function (v) {
  App.title('بحث شامل', '');
  var bar = App.el('div', 'searchbar', '<span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="gq" placeholder="ابحث في القرآن والأذكار والأدعية...">');
  v.appendChild(bar);
  var out = App.el('div', '');
  v.appendChild(out);
  out.innerHTML = '<div class="card"><div style="font-weight:700;font-size:var(--fs-m)">ابحث داخل التطبيق</div>' +
    '<div class="muted" style="margin-top:6px;line-height:1.9">اكتب حرفين على الأقل. البحث يشمل نص القرآن، الأذكار، والأدعية، ويعمل بدون إنترنت.</div></div>';
  var chips = App.el('div', 'row');
  chips.style.cssText = 'flex-wrap:wrap;gap:8px;margin:10px 0';
  var quick = [['القرآن', 'quran'], ['الأذكار', 'adhkar'], ['الأدعية', 'duas'], ['الحديث', 'hadith'], ['المكتبة', 'library']];
  for (var qi = 0; qi < quick.length; qi++) {
    (function (q) {
      var b = App.el('button', 'btn ghost', q[0]);
      b.style.cssText = 'flex:0 0 auto;padding:8px 14px;font-size:var(--fs-s)';
      b.onclick = function () { App.go(q[1]); };
      chips.appendChild(b);
    })(quick[qi]);
  }
  out.appendChild(App.el('div', 'section-title', 'أقسام سريعة'));
  out.appendChild(chips);
  App.$('gq').focus();
  App.$('gq').oninput = function () {
    var q = this.value.trim();
    if (q.length < 2) { out.innerHTML = '<div class="empty">اكتب حرفين على الأقل</div>'; return; }
    var qw = App.searchWords(q);
    if (!qw.length) { out.innerHTML = '<div class="empty">لا نتائج</div>'; return; }
    out.innerHTML = '<div class="empty">جارٍ البحث...</div>';
    var res = [];
    App.load('data/quran.json', function (qd) {
      for (var i = 0; i < qd.surahs.length; i++) {
        var s = qd.surahs[i];
        for (var a = 0; a < s.ayat.length; a++) {
          var ay = s.ayat[a];
          if (App.matchVerse(App.norm(ay), App.normNoMark(ay), App.normH(ay), qw)) {
            res.push({ t: 'القرآن', s: 'سورة ' + s.name + ' — آية ' + App.num(String(a + 1)),
              go: (function (sn, ay) { return function () { App.go('surah', { n: sn, ayah: ay }); }; })(s.n, a + 1) });
          }
        }
      }
      App.load('data/adhkar.json', function (ad) {
        for (var c = 0; c < ad.cats.length; c++) {
          for (var k = 0; k < ad.cats[c].items.length; k++) {
            var adt = ad.cats[c].items[k];
            if (App.matchVerse(App.norm(adt), App.normNoMark(adt), App.normH(adt), qw)) {
              res.push({ t: 'أذكار', s: ad.cats[c].t, go: (function (c) { return function () { App.go('adhkarCat', { i: c }); }; })(c) });
            }
          }
        }
        App.load('data/duas.json', function (dd) {
          for (var c2 = 0; c2 < dd.cats.length; c2++) {
            for (var k2 = 0; k2 < dd.cats[c2].items.length; k2++) {
              var dt = dd.cats[c2].items[k2].t;
              if (App.matchVerse(App.norm(dt), App.normNoMark(dt), App.normH(dt), qw)) {
                res.push({ t: 'أدعية', s: dd.cats[c2].t, go: function () { App.go('duas'); } });
              }
            }
          }
          var limit = 60;
          function paint() {
            var seen = {}, uniq = [];
            for (var r0 = 0; r0 < res.length; r0++) {
              var key0 = res[r0].t + res[r0].s;
              if (seen[key0]) continue;
              seen[key0] = 1; uniq.push(res[r0]);
            }
            out.innerHTML = '';
            if (!uniq.length) { out.innerHTML = '<div class="empty">لا نتائج</div>'; return; }
            out.appendChild(App.el('div', 'section-title', 'النتائج: ' + App.num(String(uniq.length))));
            var list = App.el('div', App.listClass());
            out.appendChild(list);
            var end = Math.min(uniq.length, limit);
            for (var r = 0; r < end; r++) {
              (function (rr) { list.appendChild(App.itemRow(rr.s, rr.t, rr.go)); })(uniq[r]);
            }
            if (uniq.length > end) {
              var more = App.el('button', 'btn block', 'عرض المزيد (' + App.num(String(uniq.length - end)) + ' كمان)');
              more.style.marginTop = '10px';
              more.onclick = function () { limit += 60; paint(); };
              out.appendChild(more);
            }
            out.appendChild(App.srcNote('البحث داخل: نص القرآن، الأذكار، الأدعية، كتب الحديث، وتفسير ابن كثير. البحث كله على الجهاز بدون إنترنت.'));
          }
          paint();
          App.searchBooks(res, qw, paint);
        });
      });
    });
  };
};

/* ---------------- SETTINGS ---------------- */
App.screens.settings = function (v) {
  App.title('الإعدادات', '');
  var s = App.settings();
  var list = App.el('div', App.listClass());
  v.appendChild(App.el('div', 'section-title', 'المظهر'));
  v.appendChild(list);
  list.appendChild(App.itemRow('المصادر والتراخيص', 'كل نص وصوت ومصدره', function () { App.go('licenses'); }, { icon: App.IC.book }));
  list.appendChild(App.itemRow('الوضع الليلي', s.mode === 'dark' ? 'مفعّل' : 'متوقف', function () {
    s.mode = s.mode === 'dark' ? 'light' : 'dark';
    App.saveSettings(); App.applyTheme(); App.render();
  }, { icon: App.IC.moon, badge: s.mode === 'dark' ? 'مفعّل' : 'متوقف', badgeOk: s.mode === 'dark' }));

  var fonts = ['صغير', 'عادي', 'كبير', 'كبير جدًا'];
  list.appendChild(App.itemRow('حجم خط القرآن', fonts[s.font - 1], function () {
    s.font = s.font >= 4 ? 1 : s.font + 1;
    App.saveSettings(); App.applyTheme(); App.render();
  }, { icon: App.IC.book, badge: fonts[s.font - 1] }));

  v.appendChild(App.el('div', 'section-title', 'الصلاة'));
  var l2 = App.el('div', App.listClass());
  v.appendChild(l2);
  l2.appendChild(App.itemRow('المدينة', s.city.n + (s.city.c ? ' — ' + s.city.c : ''), function () { App.cityPicker(); }, { icon: App.IC.compass }));
  l2.appendChild(App.itemRow('طريقة الحساب', App.METHODS[s.method].name, function () { App.methodPicker(); }, { icon: App.IC.clock }));
  l2.appendChild(App.itemRow('مذهب العصر', s.asr === 'hanafi' ? 'الحنفي' : 'الجمهور', function () {
    s.asr = s.asr === 'hanafi' ? 'shafi' : 'hanafi';
    App.saveSettings(); App.render();
  }, { icon: App.IC.mosque }));
  l2.appendChild(App.itemRow('التنبيه قبل الأذان', s.notifOn ? ('قبل ' + s.notif + ' دقيقة') : 'متوقف', function () {
    s.notifOn = !s.notifOn;
    App.saveSettings();
    App.pushAlarms();
    App.render();
    App.toast(s.notifOn ? 'تم تشغيل التنبيه' : 'تم إيقاف التنبيه');
  }, { icon: App.IC.clock, badge: s.notifOn ? 'مفعّل' : 'متوقف', badgeOk: s.notifOn }));
  l2.appendChild(App.itemRow('مدة التنبيه', 'قبل ' + s.notif + ' دقيقة', function () {
    var opts = [5, 10, 15, 20, 30];
    var i = opts.indexOf(s.notif);
    s.notif = opts[(i + 1) % opts.length];
    App.saveSettings(); App.pushAlarms(); App.render();
  }, { icon: App.IC.clock }));
  l2.appendChild(App.itemRow('صوت الأذان', App.adhanPref().label + (App.adhanPref().vibrate ? ' · اهتزاز فقط' : ''), function () {
    App.go('prayer');
  }, { icon: App.IC.mosque }));
  l2.appendChild(App.itemRow('تحسين البطارية والتنبيهات', 'استثناء من توفير البطارية', function () {
    App.go('welcome');
  }, { icon: App.IC.clock }));
  l2.appendChild(App.itemRow('استخدام موقعي', 'تحديد الموقع من الشبكة والجهاز', function () {
    App.getLocation(function (lat, lon) {
      s.city = { n: 'موقعي الحالي', la: lat, lo: lon, c: '' };
      App.saveSettings(); App.render(); App.toast('تم تحديث الموقع');
    }, function (m) { App.toast(m || 'تعذر تحديد الموقع'); });
  }, { icon: App.IC.compass }));

  v.appendChild(App.el('div', 'section-title', 'الاستماع الآلي (اختياري)'));
  var l4 = App.el('div', App.listClass());
  v.appendChild(l4);
  l4.appendChild(App.itemRow('قراءة الكتب بصوت آلي', s.tts ? 'مفعّل — صوت آلي' : 'متوقف (الافتراضي)', function () {
    s.tts = !s.tts; App.saveSettings(); App.render();
  }, { icon: App.IC.speaker, badge: s.tts ? 'مفعّل' : 'متوقف', badgeOk: !!s.tts }));
  l4.appendChild(App.itemRow('نوع الصوت', s.ttsVoice === 'female' ? 'صوت ست' : 'صوت راجل', function () {
    s.ttsVoice = s.ttsVoice === 'female' ? 'male' : 'female';
    App.saveSettings(); App.render();
  }, { icon: App.IC.mic }));
  var ttsNote = App.el('div', 'muted');
  ttsNote.style.margin = '8px 4px 0';
  ttsNote.style.lineHeight = '1.7';
  ttsNote.textContent = 'الصوت الآلي للكتب والفقه والسيرة والتفسير فقط، وممنوع على القرآن والحديث والأذكار (دي تسجيلات بشرية فقط). لو الجهاز مافيهوش محرك عربي هيظهر تنبيه.';
  v.appendChild(ttsNote);

  v.appendChild(App.el('div', 'section-title', 'عن التطبيق'));
  var l3 = App.el('div', App.listClass());
  v.appendChild(l3);
  l3.appendChild(App.itemRow('عن التطبيق والمصادر', 'النسخة ' + App.num(App.VERSION), function () { App.go('about'); }, { icon: App.IC.gear }));
  l3.appendChild(App.itemRow('مسح البيانات المحفوظة', 'بيمسح كل حاجة محفوظة على الجهاز', function () {
    App.confirm({
      title: 'مسح البيانات المحفوظة',
      msg: 'هيتم مسح كل حاجة محفوظة على الجهاز:\n• الثيم وحجم الخط\n• المدينة وطريقة حساب المواقيت وصوت الأذان وتنبيه ما قبل الأذان\n• الورد والختمة والعدّاد ومتابعة العبادات\n• موضع القراءة والوقفة المحفوظة والقارئ المختار\n• الكتب المحمّلة وإعداداتها\n\nده مش بيمسح الصوتيات اللي نزّلتها. مفيش رجوع بعد المسح.',
      ok: 'امسح',
      onOk: function () {
        try { window.localStorage.clear(); } catch (e) {}
        App.toast('تم مسح البيانات المحفوظة');
        App.render();
      }
    });
  }, { icon: App.IC.list }));
};

App.screens.about = function (v) {
  var ver = App.num(App.VERSION || '2.0');
  try { if (window.Android && Android.appVersion) ver = App.num(String(Android.appVersion())); } catch (e) {}
  App.title('عن التطبيق', 'النسخة ' + ver);
  var card = App.el('div', 'card');
  card.innerHTML =
    '<div style="font-size:var(--fs-l);color:var(--gold2);font-weight:700">مسلم</div>' +
    '<div class="muted" style="margin-top:4px">النسخة ' + ver + '</div>' +
    '<div style="margin-top:10px;font-size:var(--fs-s)">تطوير وتصميم: محمود شريف</div>' +
    '<div class="muted" style="margin-top:10px;line-height:1.9">صدقة جارية، ادعُ لنا وللمسلمين.</div>' +
    '<div class="muted" style="margin-top:12px;line-height:1.9">تطبيق إسلامي يعمل بدون إنترنت: القرآن الكريم نصًا وصوتًا، مواقيت الصلاة والقبلة، الأذكار والأذان، الحديث الشريف، السيرة، قصص الأنبياء، الرقية، الأدعية، التقويم الهجري، السبحة، الزكاة، والورد اليومي.</div>' +
    '<div class="muted" style="margin-top:12px;line-height:1.9"><b class="gold">هذا التطبيق لا يجمع أي بيانات ولا يعرض إعلانات ولا يتتبع المستخدم.</b> كل البيانات داخل التطبيق، والإنترنت يُستخدم فقط للبثّ أو تحميل تلاوة.</div>';
  v.appendChild(card);

  v.appendChild(App.el('div', 'section-title', 'المصادر'));
  var srcs = [
    ['نص القرآن الكريم', 'مشروع تنزيل — tanzil.net (المصحف العثماني)، ١١٤ سورة'],
    ['التلاوات', 'islamic.network و everyayah.com — تلاوات بجودات ٦٤ و١٢٨ ك.ب/ث، ومصدر إضافي mp3quran.net'],
    ['التفسير', 'تفسير الجلالين — مستودع spa5k/tafsir_api'],
    ['الحديث', 'صحيح البخاري وصحيح مسلم — مستودع hadith-json'],
    ['الأذكار', 'حصن المسلم — سعيد بن علي بن وهف القحطاني'],
    ['السيرة', 'السيرة النبوية لابن هشام — مكتبة OpenITI'],
    ['قصص الأنبياء', 'لابن كثير — ويكي مصدر العربي'],
    ['المكتبة', 'رياض الصالحين والأذكار للنووي، عمدة الفقه لابن قدامة — OpenITI'],
    ['الأذان', 'تسجيلات أذان بأصوات مؤذنيها، منها عبدالرحمن خاشقجي (المسجد النبوي). المصدر: أرشيف الإنترنت — منشورة تحت Public Domain Mark'],
    ['صورة شاشة الأذان', 'منارة المسجد النبوي — تصوير Faisal Ahammad، photos.wordpress.org — رخصة CC0 (إهداء للملك العام)، أُعيد ترميزها WebP'],
    ['أرشيف الإنترنت — أذان من مساجد العالم', 'https://archive.org/details/azaan-of-world-mosques_202608'],
    ['أرشيف الإنترنت — أذان من مصر (عبدالناصر حرك)', 'https://archive.org/details/adhan-from-egypt-abdulnasser-harak'],
    ['التجويد — تحفة الأطفال', 'تحفة الأطفال والغلمان في تجويد القرآن — سليمان الجمزوري (ت ١٢٠٨هـ)، النص من surahquran.com/Tajweed/tohfat-alatfal.html'],
    ['الفقه — عمدة الفقه', 'موفق الدين ابن قدامة المقدسي (ت ٦٢٠هـ) — الكتاب كامل في المكتبة'],
    ['التفسير — الجلالين', 'جلال الدين المحلي وجلال الدين السيوطي — api.alquran.cloud (ar.jalalayn)']
  ];
  var l = App.el('div', App.listClass());
  v.appendChild(l);
  for (var i = 0; i < srcs.length; i++) {
    (function (s) {
      var d = App.el('div', 'item');
      d.innerHTML = '<div class="grow"><div class="t">' + App.esc(s[0]) + '</div><div class="s" style="white-space:normal">' + App.esc(s[1]) + '</div></div>';
      l.appendChild(d);
    })(srcs[i]);
  }
  v.appendChild(App.srcNote('النصوص الدينية منقولة من مصادرها كما هي دون تعديل. راجع أهل العلم فيما يشكل عليك.'));

  v.appendChild(App.el('div', 'section-title', 'التطبيق'));
  var l3 = App.el('div', App.listClass());
  v.appendChild(l3);
  var nerr = 0;
  try { nerr = App.diag.length; } catch (e) {}
  l3.appendChild(App.itemRow('التشخيص', nerr ? (App.num(String(nerr)) + ' خطأ مسجّل') : 'لا أخطاء', function () { App.go('diag'); },
    { icon: App.IC.star, badge: nerr ? (App.num(String(nerr)) + ' خطأ') : 'سليم', badgeOk: !nerr }));
  l3.appendChild(App.itemRow('حالة البيانات', 'عرض الملفات المحمّلة', function () { App.go('diag'); }, { icon: App.IC.book }));
  l3.appendChild(App.itemRow('التخزين', 'الصوتيات المحمّلة وحذفها', function () { App.go('storage'); }, { icon: App.IC.list }));
  l3.appendChild(App.itemRow('شاشة التهيئة', 'البطارية والتنبيهات', function () { App.go('welcome'); }, { icon: App.IC.gear }));
};


/* ---------------- THEMES ---------------- */
App.THEMES = [
  ['ivory', 'نهاري', '#F7F2E8', '#8A5E12'],
  ['mint', 'زمردي فاتح', 'var(--g-100)', 'var(--g-700)'],
  ['sky', 'سماوي فاتح', '#EDF3FA', '#1E5A8A'],
  ['blush', 'وردي فاتح', '#FBF0F2', '#9B3B57'],
  ['stone', 'رمادي فاتح', '#F2F3F5', '#7A4B2A'],
  ['purple', 'بنفسجي ملكي', '#2E1A47', '#D4A24C'],
  ['emerald', 'زمردي', 'var(--g-900)', '#C9A96A'],
  ['navy', 'كحلي', '#12294A', '#C9A96A'],
  ['maroon', 'عنابي', '#3D1620', '#D9B47A'],
  ['charcoal', 'فحمي', '#22262C', '#C8B48A'],
  ['rose', 'وردي هادي', '#3E2030', '#D8A8B6'],
  ['teal', 'تركواز', 'var(--g-800)', '#CBB079'],
  ['manuscript', 'مخطوطة', '#EFE3C8', '#8A6229'],
  ['emerald-night', 'ليل أخضر', 'var(--g-950)', '#D8B25A']
];


App.screens.licenses = function (v) {
  App.title('المصادر والتراخيص', 'من أين جاء كل شيء');
  App.load('data/licenses.json', function (d) {
    var note = App.el('div', 'card');
    note.innerHTML = '<div style="line-height:1.9;font-size:var(--fs-s)">' + App.esc(d.note || '') + '</div>';
    v.appendChild(note);
    (d.sections || []).forEach(function (sec) {
      v.appendChild(App.el('div', 'section-title', sec.t));
      (sec.items || []).forEach(function (it) {
        var c = App.el('div', 'card');
        c.style.marginBottom = '8px';
        var h = App.el('div', '');
        h.style.cssText = 'font-weight:600;font-size:var(--fs-s)';
        h.textContent = it.name;
        c.appendChild(h);
        var l1 = App.el('div', 'muted');
        l1.style.cssText = 'font-size:var(--fs-xs);margin-top:4px;line-height:1.8;unicode-bidi:isolate;direction:rtl;text-align:right';
        l1.innerHTML = bidiRuns(it.src || '');
        c.appendChild(l1);
        var l2 = App.el('div', '');
        l2.style.cssText = 'font-size:var(--fs-xs);margin-top:4px;color:var(--gold2);unicode-bidi:isolate;direction:rtl;text-align:right';
        l2.innerHTML = 'الترخيص: ' + bidiRuns(it.lic || 'مصدر غير موثق');
        c.appendChild(l2);
        if (it.url) {
          var l3 = App.el('div', 'muted');
          l3.style.cssText = 'font-size:10px;margin-top:3px;direction:ltr;text-align:left;unicode-bidi:plaintext;opacity:.75;word-break:break-word';
          l3.textContent = it.url;
          c.appendChild(l3);
        }
        v.appendChild(c);
      });
    });
  }, function () { v.innerHTML = ''; App.contentMissing(v, 'المصادر والتراخيص', 'data/licenses.json'); });
};

App.screens.themes = function (v) {
  App.title('الوضع', App.settings().mode === 'dark' ? 'ليلي' : 'نهاري');
  var s = App.settings();
  var row = App.el('div', 'row');
  row.style.marginTop = '10px';
  var b1 = App.el('button', 'btn sm ' + (s.mode === 'dark' ? 'solid' : 'ghost'), 'وضع ليلي');
  var b2 = App.el('button', 'btn sm ' + (s.mode === 'light' ? 'solid' : 'ghost'), 'وضع نهاري');
  row.appendChild(b1); row.appendChild(b2);
  v.appendChild(row);
  b1.onclick = function () { s.mode = 'dark'; App.saveSettings(); App.applyTheme(); App.render(); };
  b2.onclick = function () { s.mode = 'light'; App.saveSettings(); App.applyTheme(); App.render(); };
  v.appendChild(App.srcNote('التطبيق له شكل واحد بوضعين: نهاري وليلي. الاختيار يُحفظ على جهازك.'));
};

/* ---------------- widget + alarms bridge ---------------- */
App.pushWidget = function () {
  try {
    if (window.Android && Android.setPrayerConfig) {
      var st0 = App.settings();
      Android.setPrayerConfig(JSON.stringify({
        lat: st0.city.la, lon: st0.city.lo, method: st0.method, asr: st0.asr,
        tz: st0.city.tz || ''
      }));
    }
  } catch (e) {}
  try {
    if (!window.Android || !Android.setWidgetData) return;
    var s = App.settings();
    var t = App.todayTimes();
    var np = App.nextPrayer();
    var parts = [];
    for (var i = 0; i < App.PRAYER_ORDER.length; i++) {
      var k = App.PRAYER_ORDER[i];
      parts.push(App.NAMES[k] + ' ' + App.num(App.fmtTime(t[k], k)));
    }
    Android.setWidgetData(JSON.stringify({
      next_name: np.name,
      next_time: App.num(App.fmtTime(np.hours, np.key)),
      hijri: App.num(App.hijriLabel()),
      other: parts.slice(1, 4).join(' · ')
    }));
  } catch (e) {}
};

App.pushAlarms = function () {
  try {
    if (!window.Android || !Android.scheduleAlarms) return;
    var s = App.settings();
    var now = new Date();
    var list = [];
    /* كل الأيام السبعة الجاية، وكل يوم بيتحسب بتوقيت المدينة في تاريخه */
    for (var dd = 0; dd < 7; dd++) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dd, 12, 0, 0, 0);
      var t = App.timesFor(day);
      for (var i = 0; i < App.PRAYER_ORDER.length; i++) {
        var k = App.PRAYER_ORDER[i];
        if (k === 'sunrise' || t[k] === null || t[k] === undefined) continue;
        var hh = Math.floor(t[k]);
        var mm = Math.round((t[k] - hh) * 60);
        var d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm, 0, 0);
        if (d.getTime() < now.getTime() + 5000) continue;
        list.push({ name: App.NAMES[k], time: App.num(App.fmtTime(t[k], k)), at: d.getTime() });
      }
    }
    Android.scheduleAlarms(JSON.stringify(list), s.notif, !!s.notifOn);
  } catch (e) {}
};
