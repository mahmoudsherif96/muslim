/* ===== مسلم — شاشة التشخيص ===== */
App.screens.diag = function (v) {
  App.title('التشخيص', 'حالة تحميل البيانات');
  var loaded = 0;
  try { for (var k in App.state.data) if (App.state.data.hasOwnProperty(k)) loaded++; } catch (e) {}

  var head = App.el('div', 'card');
  head.innerHTML = '<div class="row"><div class="grow">' +
    '<div style="font-weight:700;font-size:var(--fs-m)">حالة التطبيق</div>' +
    '<div class="muted" style="margin-top:4px">الشاشة الحالية: ' + App.esc((App.screens[App.state.route] ? (App.state.route === 'home' ? 'الرئيسية' : (document.getElementById('tb-title') || {}).textContent || '-') : '-')) + '</div>' +
    '<div class="muted">ملفات بيانات محمّلة: ' + App.num(String(loaded)) + '</div>' +
    '<div class="muted">أخطاء مسجّلة: ' + App.num(String(App.diag.length)) + '</div>' +
    '</div></div>';
  v.appendChild(head);

  var acts = App.el('div', 'row');
  acts.style.margin = '10px 0';
  var b1 = App.el('button', 'btn', 'إعادة فتح الرئيسية');
  b1.onclick = function () { App.state.stack = []; App.state.route = 'home'; App.state.params = {}; App.render(); };
  var b2 = App.el('button', 'btn ghost', 'مسح السجل');
  b2.onclick = function () { App.diag = []; App.diagBanner(); App.render(); };
  acts.appendChild(b1); acts.appendChild(b2);
  /* اختبار التنزيل: بيقول بالظبط إيه اللي بيحصل */
  var b3 = App.el('button', 'btn', 'اختبار التنزيل');
  var dlOut = App.el('div', 'muted');
  dlOut.style.cssText = 'margin:8px 2px;line-height:1.7;white-space:pre-wrap';
  b3.onclick = function () {
    var it = App.packById ? App.packById('prompt_ring_02') : null;
    if (!it) { dlOut.textContent = 'الكتالوج مش محمّل'; return; }
    dlOut.textContent = 'بيجرّب تنزيل «' + (it.disp || it.name) + '» (' + App.packSize(it.size) + ')…';
    var base = App.packBase();
    dlOut.textContent += '\nاللينك: ' + (base ? (base + '/' + it.file) : 'مش متظبّط');
    App.packGet(it, function (st, pct, why) {
      dlOut.textContent += '\n' + st + (pct ? ' ' + pct + '%' : '') + (why ? ' — ' + why : '');
    });
  };
  acts.appendChild(b3);
  v.appendChild(acts);
  v.appendChild(dlOut);
  /* آخر ١٠ أحداث ضغط/تنزيل */
  var evc = App.el('div', 'card');
  var evs = (App.evLog && App.evLog.length) ? App.evLog : (App.store.get('evlog', []) || []);
  var lines = evs.length ? evs.slice().reverse().join('<br>') : 'مفيش أحداث مسجّلة لسه.';
  evc.innerHTML = '<div class="section-title" style="margin:0 2px 8px">آخر أحداث الضغط والتنزيل</div>' +
    '<div class="muted" style="line-height:1.9;font-size:var(--fs-xs)">' + lines + '</div>';
  v.appendChild(evc);
  try {
    if (App.perf && App.perf.length) {
      var pf = App.el('div', 'card');
      var rows = App.perf.slice().reverse().map(function (x) { return App.esc(x.r) + ' — ' + App.num(String(x.ms)) + ' مللي'; }).join('<br>');
      pf.innerHTML = '<div class="section-title" style="margin:0 2px 8px">زمن رسم آخر الشاشات</div>' +
        '<div class="muted" style="line-height:1.9;font-size:var(--fs-xs)">' + rows + '</div>';
      v.appendChild(pf);
    }
  } catch (e) {}
  try {
    if (window.Android && Android.bootLog) {
      var bl = Android.bootLog();
      if (bl) {
        var bc = App.el('div', 'card');
        bc.innerHTML = '<div class="section-title" style="margin:0 2px 8px">سجل الإقلاع</div>' +
          '<div class="muted" style="line-height:1.9;font-size:var(--fs-xs)">' + App.esc(bl).split('\n').join('<br>') + '</div>';
        v.appendChild(bc);
      }
    }
  } catch (e) {}
  try {
    if (window.Android && Android.lastDownloadError) {
      var le = Android.lastDownloadError();
      if (le) { var lc = App.el('div', 'card'); lc.innerHTML = '<div class="muted" style="line-height:1.7">آخر خطأ تنزيل:<br>' + App.esc(le) + '</div>'; v.appendChild(lc); }
    }
  } catch (e) {}

  if (!App.diag.length) {
    v.appendChild(App.el('div', 'card muted', 'لا توجد أخطاء. كل ملفات البيانات تُقرأ بنجاح.'));
  } else {
    var list = App.el('div', App.listClass());
    v.appendChild(App.el('div', 'section-title', 'الأخطاء'));
    v.appendChild(list);
    for (var i = App.diag.length - 1; i >= 0; i--) {
      (function (d) {
        var row = App.el('div', 'list-row');
        row.innerHTML = '<div class="grow"><div style="font-size:var(--fs-s);word-break:break-all">' +
          App.esc(d.what) + '</div><div class="muted" style="font-size:var(--fs-xs);word-break:break-all">' +
          App.esc(d.msg) + '</div></div>';
        list.appendChild(row);
      })(App.diag[i]);
    }
  }
  v.appendChild(App.el('div', 'section-title', 'ملفات البيانات'));
  var dl = App.el('div', App.listClass());
  v.appendChild(dl);
  var files = [['data/quran.json', 'نص القرآن الكريم'], ['data/tafsir.json', 'التفسير'],
    ['data/adhkar.json', 'الأذكار'], ['data/duas.json', 'الأدعية'],
    ['data/ruqyah.json', 'الرقية الشرعية'], ['data/asma.json', 'أسماء الله الحسنى'],
    ['data/reciters.json', 'القرّاء'], ['data/adhan.json', 'الأذان'],
    ['data/cities.json', 'المدن والمواقيت'], ['data/books_index.json', 'فهرس المكتبة']];
  for (var f = 0; f < files.length; f++) {
    (function (fp) {
      var path = fp[0], label = fp[1];
      var ok = false;
      try { ok = !!App.state.data[path]; } catch (e) {}
      var row = App.el('div', 'list-row');
      row.innerHTML = '<div class="grow" style="font-size:var(--fs-s)">' + App.esc(label) + '</div>' +
        '<div class="' + (ok ? 'gold' : 'muted') + '" style="font-size:var(--fs-xs)">' +
        (ok ? 'محمّل' : 'غير محمّل بعد') + '</div>';
      dl.appendChild(row);
    })(files[f]);
  }
};
