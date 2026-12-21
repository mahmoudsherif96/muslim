/* ===== مسلم — الحج والعمرة، الصيام، قصص الأنبياء (تقرأ ملفات المحتوى الموثّقة) ===== */

App.contentMissing = function (v, title, file) {
  var c = App.el('div', 'card');
  c.innerHTML = '<div class="gold" style="font-weight:700;font-size:var(--fs-m)">' + App.esc(title) + ' قيد الإعداد</div>' +
    '<div class="muted" style="margin-top:8px;line-height:1.9">يُراجع المحتوى من مصدره قبل النشر، ولا نكتب نصًا دينيًا من عندنا. ' +
    'هيظهر هنا أول ما المراجعة تخلص.</div>' +
    '<div class="muted" style="margin-top:6px;font-size:var(--fs-xs)">الملف: ' + App.esc(file) + '</div>';
  v.appendChild(c);
};

/* ---------------- الحج والعمرة ---------------- */
App.screens.hajj = function (v, p) {
  App.title('الحج والعمرة', 'المناسك خطوة بخطوة');
  App.load('data/hajj.json', function (d) {
    var tab = (p && p.tab) || 'hajj';
    var seg = App.el('div', 'row');
    seg.style.cssText = 'margin:10px 0;gap:8px';
    [['hajj', 'الحج'], ['umrah', 'العمرة'], ['errors', 'أخطاء شائعة']].forEach(function (t) {
      var b = App.el('button', 'btn sm ' + (tab === t[0] ? 'solid' : 'ghost'), t[1]);
      b.onclick = function () { App.go('hajj', { tab: t[0] }, true); };
      seg.appendChild(b);
    });
    v.appendChild(seg);

    if (tab === 'errors') {
      v.appendChild(App.el('div', 'section-title', 'أخطاء شائعة'));
      var le = App.el('div', App.listClass());
      v.appendChild(le);
      (d.errors || []).forEach(function (e, i) {
        var row = App.el('div', 'item');
        row.innerHTML = '<div class="num">' + App.num(String(i + 1)) + '</div><div class="grow">' +
          '<div class="t" style="white-space:normal">' + App.esc(e.text) + '</div>' +
          '<div class="s" style="white-space:normal">' + App.esc(e.why || '') + '</div></div>';
        le.appendChild(row);
      });
      if (!(d.errors || []).length) v.appendChild(App.el('div', 'empty', 'لا يوجد محتوى بعد'));
    } else {
      var steps = d[tab] || [];
      v.appendChild(App.el('div', 'section-title', tab === 'hajj' ? 'مناسك الحج' : 'مناسك العمرة'));
      var list = App.el('div', App.listClass());
      v.appendChild(list);
      steps.forEach(function (st) {
        list.appendChild(App.itemRow(st.title, '', function () { App.go('hajjStep', { tab: tab, n: st.n }); },
          { img: App.coverURI ? App.coverURI(st.title, 'منسك ' + st.n, 'hajj' + st.n) : null, badge: st.hukm || '' }));
      });
      if (!steps.length) v.appendChild(App.el('div', 'empty', 'لا يوجد محتوى بعد'));
    }
    v.appendChild(App.srcNote((d.meta && d.meta.source ? d.meta.source : 'مصدر موثّق') + (d.meta && d.meta.url ? ' — ' + d.meta.url : '')));
  }, function () { v.innerHTML = ''; App.contentMissing(v, 'الحج والعمرة', 'data/hajj.json'); });
};

App.screens.hajjStep = function (v, p) {
  p = p || {};
  if (!p.tab) p.tab = 'hajj';
  if (!p.n) p.n = 1;
  if (!App.state.data['data/quran.json']) {
    App.load('data/quran.json', function () { App.screens.hajjStep(v, p); }, function () { App.screens.hajjStep(v, p); });
    return;
  }
  App.load('data/hajj.json', function (d) {
    var arr = d[p.tab] || [];
    var st = null;
    for (var i = 0; i < arr.length; i++) if (String(arr[i].n) === String(p.n)) st = arr[i];
    if (!st) { v.appendChild(App.el('div', 'empty', 'الخطوة غير موجودة')); return; }
    App.title(st.title, st.hukm || '');
    var c = App.el('div', 'card');
    var body = App.el('div', '');
    body.style.cssText = 'line-height:2;font-size:var(--fs-m)';
    App.inlineQuran(body, st.body || '');
    c.appendChild(body);
    v.appendChild(c);
    if (st.dua && st.dua.text) {
      var dc = App.el('div', 'card');
      dc.innerHTML = '<div class="muted" style="font-size:var(--fs-xs)">الدعاء</div>';
      var dt = App.el('div', '');
      dt.style.cssText = 'margin-top:6px;font-family:var(--quran);font-size:var(--fs-l);line-height:2.1';
      dt.textContent = st.dua.text;
      dc.appendChild(dt);
      if (st.dua.ref) { var r = App.el('div', 'muted'); r.style.fontSize = '11.5px'; r.textContent = st.dua.ref; dc.appendChild(r); }
      v.appendChild(dc);
    }
    if (st.src && st.src.text) {
      var sc = App.el('div', 'card');
      var sl = App.el('div', 'muted', 'نص المصدر');
      sl.style.fontSize = 'var(--fs-xs)';
      sc.appendChild(sl);
      var sq = App.el('div', '');
      sq.style.cssText = 'margin-top:6px;line-height:2;font-size:var(--fs-s)';
      sq.textContent = '«' + st.src.text + '»';
      sc.appendChild(sq);
      var sn = App.el('div', 'muted');
      sn.style.cssText = 'font-size:11.5px;margin-top:6px';
      sn.textContent = st.src.name;
      sc.appendChild(sn);
      var su = App.el('div', 'muted');
      su.style.cssText = 'font-size:10.5px;margin-top:2px;direction:ltr;text-align:left;unicode-bidi:plaintext;opacity:.8;word-break:break-word';
      su.textContent = st.src.url;
      sc.appendChild(su);
      v.appendChild(sc);
    }
    App.ayatBlock(v, st.ayat || [], null);
    v.appendChild(App.srcNote((st.source && st.source.name ? st.source.name : '') + (st.source && st.source.section ? ' — ' + st.source.section : '')));
  });
};

/* ---------------- قصص الأنبياء ---------------- */
App.screens.prophets = function (v) {
  App.title('قصص الأنبياء', 'قصص الأنبياء');
  App.load('data/prophets.json', function (d) {
    var list = App.el('div', App.listClass());
    v.appendChild(list);
    (d.prophets || []).forEach(function (pr) {
      var cnt = (pr.ayat || []).length;
      var cntTxt = cnt ? 'القصة كاملة' : '';
      list.appendChild(App.itemRow(pr.name, cntTxt,
        function () { App.go('prophet', { n: pr.n }); }, { num: pr.n }));
    });
    if (!(d.prophets || []).length) v.appendChild(App.el('div', 'empty', 'لا يوجد محتوى بعد'));
    v.appendChild(App.srcNote((d.meta && d.meta.source) || 'البداية والنهاية — ابن كثير'));
  }, function () { v.innerHTML = ''; App.contentMissing(v, 'قصص الأنبياء', 'data/prophets.json'); });
};


App.screens.prophetBab = function (v, p) {
  App.load('data/books/qisas.json', function (bk) {
    var ch = (bk.chapters || [])[p.c] || { ps: [] };
    App.title(ch.t || 'باب', 'قصص الأنبياء — ابن كثير');
    var card = App.el('div', 'card');
    var paras = ch.ps || [];
    for (var k = 0; k < paras.length; k++) {
      var pp = App.el('p');
      pp.style.cssText = 'margin:0 0 10px;line-height:2;font-size:var(--fs-m)';
      pp.innerHTML = App.txt(paras[k]);
      card.appendChild(pp);
    }
    v.appendChild(card);
    v.appendChild(App.srcNote('قصص الأنبياء — ابن كثير (المكتبة الشاملة). الباب منقول كما هو.'));
  });
};

App.screens.prophet = function (v, p) {
  if (!App.state.data['data/quran.json']) {
    App.load('data/quran.json', function () { App.screens.prophet(v, p); }, function () { App.screens.prophet(v, p); });
    return;
  }
  App.load('data/prophets.json', function (d) {
    var pr = null;
    (d.prophets || []).forEach(function (x) { if (String(x.n) === String(p.n)) pr = x; });
    if (!pr) { v.appendChild(App.el('div', 'empty', 'القصة غير موجودة')); return; }
    App.title(pr.name, 'قصة كاملة');
    var srcTop = (pr.source && pr.source.name ? pr.source.name : '');
    if (pr.source && pr.source.section) srcTop += ' — ' + pr.source.section;
    if (srcTop) v.appendChild(App.srcNote(srcTop));
    if (pr.name === 'إلياس' || pr.name === 'اليسع') {
      var nt2 = App.el('div', 'card');
      nt2.innerHTML = '<div class="muted" style="line-height:1.9;font-size:var(--fs-s)">ما ورد عند ابن كثير في هذا النبي قليل، وما زاد عليه من الإسرائيليات لم يُنقل.</div>';
      v.appendChild(nt2);
    }
    if (pr.name === 'يعقوب') {
      var nt = App.el('div', 'card');
      nt.innerHTML = '<div class="muted" style="line-height:1.9;font-size:var(--fs-s)">فصل يعقوب في المصدر يشمل قصة يوسف كاملة — تجدها أيضًا في قسم يوسف.</div>';
      v.appendChild(nt);
    }
    var parts = pr.story || [];
    App.lazyList(v, parts.length, function (idx) {
      var part = parts[idx];
      var c = App.el('div', 'card');
      if (part.h) {
        var h = App.el('div', 'gold');
        h.style.cssText = 'font-weight:700;font-size:var(--fs-m);margin-bottom:8px';
        h.textContent = part.h;
        c.appendChild(h);
      }
      if (part.summary) {
        var badge = App.el('div', 'badge');
        badge.style.cssText = 'margin-bottom:6px;font-size:var(--fs-xs)';
        badge.textContent = 'تلخيص أمين من المصدر';
        c.appendChild(badge);
      }
      var t = App.el('div', '');
      t.style.cssText = 'line-height:2;font-size:var(--fs-m)';
      App.inlineQuran(t, part.t || '');
      c.appendChild(t);
      if (part.p) {
        var pg = App.el('div', 'muted');
        pg.style.cssText = 'font-size:var(--fs-xs);margin-top:8px;opacity:.8';
        pg.textContent = part.p;
        c.appendChild(pg);
      }
      return c;
    }, 2);
    /* ---- قصص الأنبياء: أبواب الكتاب لكل نبي، بعنوان كل باب من الكتاب نفسه ---- */
    var bab = (App.PROPHET_BAB && App.PROPHET_BAB[pr.n]) || [];
    var babTotal = 0;
    for (var bi = 0; bi < bab.length; bi++) babTotal += bab[bi][2];
    if (bab.length) {
      var st = App.el('div', 'section-title', 'من كتاب قصص الأنبياء — ابن كثير');
      v.appendChild(st);
      if (babTotal > 40000) {
        var bl = App.el('div', App.listClass());
        v.appendChild(bl);
        for (var bj = 0; bj < bab.length; bj++) {
          (function (row) {
            bl.appendChild(App.itemRow(row[1], 'افتح الباب', function () {
              App.go('prophetBab', { n: pr.n, c: row[0] });
            }, { num: bj + 1 }));
          })(bab[bj]);
        }
        v.appendChild(App.srcNote('أبواب الكتاب كاملة كما هي، وكل باب بعنوانه. المصدر: قصص الأنبياء — ابن كثير (المكتبة الشاملة).'));
      } else {
        var bookWrap = App.el('div', '');
        v.appendChild(bookWrap);
        App.load('data/books/qisas.json', function (bk) {
          for (var bj2 = 0; bj2 < bab.length; bj2++) {
            var ch = (bk.chapters || [])[bab[bj2][0]] || { ps: [] };
            var card = App.el('div', 'card');
            var hh = '<div class="gold" style="font-weight:700;font-size:var(--fs-m);margin-bottom:8px">' + App.esc(ch.t || '') + '</div>';
            card.innerHTML = hh;
            var body = App.el('div', '');
            body.style.cssText = 'line-height:2;font-size:var(--fs-m)';
            var paras = ch.ps || [];
            for (var pk = 0; pk < paras.length; pk++) {
              var pp = App.el('p');
              pp.style.cssText = 'margin:0 0 10px';
              pp.innerHTML = App.txt(paras[pk]);
              body.appendChild(pp);
            }
            card.appendChild(body);
            bookWrap.appendChild(card);
          }
          bookWrap.appendChild(App.srcNote('المصدر: قصص الأنبياء — ابن كثير، الأبواب منقولة كما هي.'));
        });
      }
    }
    if (pr.name === 'هارون') {
      var hn = App.el('div', 'card');
      hn.innerHTML = '<div class="muted" style="line-height:1.9;font-size:var(--fs-s)">قصة هارون عليه السلام في كتاب قصص الأنبياء موجودة داخل باب موسى عليه السلام.</div>';
      v.appendChild(hn);
    }
    if (pr.name === 'محمد') {
      var mb = App.el('button', 'btn ghost', 'اقرا سيرته');
      mb.style.marginTop = '8px';
      mb.onclick = function () { App.go('seerah'); };
      v.appendChild(mb);
    }
    App.ayatBlock(v, pr.ayat || [], function () {
      if ((pr.lessons || []).length) {
        v.appendChild(App.el('div', 'section-title', 'العبرة'));
        var l = App.el('div', 'card');
        var ul = App.el('div', '');
        ul.style.cssText = 'line-height:2;font-size:var(--fs-m)';
        for (var li = 0; li < pr.lessons.length; li++) {
          var liEl = App.el('div', '');
          liEl.style.cssText = 'margin-bottom:10px';
          App.inlineQuran(liEl, '• ' + pr.lessons[li]);
          ul.appendChild(liEl);
        }
        l.appendChild(ul);
        var lnote = App.el('div', 'src', 'الدروس دي من إعداد التطبيق، مش من نص ابن كثير. النص الأصلي فوق منسوب لمصدره.');
        lnote.style.marginTop = '10px';
        l.appendChild(lnote);
        v.appendChild(l);
      }
      if ((pr.rejected || []).length) {
        v.appendChild(App.el('div', 'section-title', 'ما ردّه المصنف وضعّفه'));
        (pr.rejected || []).forEach(function (r) {
          var rc = App.el('div', 'card');
          var hh = '<div style="font-weight:700;font-size:var(--fs-s);line-height:1.9">' + App.esc(r.desc || '') + '</div>';
          if (r.grading) hh += '<div class="gold" style="margin-top:6px;font-size:var(--fs-s)">' + App.esc(r.grading) + '</div>';

          if (r.page) hh += '<div class="muted" style="margin-top:6px;font-size:var(--fs-xs);opacity:.8">' + App.esc(r.page) + '</div>';
          rc.innerHTML = hh;
          if (r.reason) {
            var rs = App.el('div', 'muted');
            rs.style.cssText = 'margin-top:6px;line-height:1.9;font-size:var(--fs-s)';
            App.inlineQuran(rs, r.reason);
            rc.appendChild(rs);
          }
          v.appendChild(rc);
        });
      }
      var srcTxt = (pr.source && pr.source.name ? pr.source.name : '');
      if (pr.source && pr.source.section) srcTxt += ' — ' + pr.source.section;
      if (pr.source && pr.source.edition) srcTxt += ' · ' + pr.source.edition;
      v.appendChild(App.srcNote(srcTxt));
      if (pr.source && pr.source.url) {
        var link = App.el('button', 'btn ghost', 'فتح المصدر');
        link.style.marginTop = '8px';
        link.onclick = function () {
          try { if (window.Android && Android.shareText) { Android.shareText(pr.source.url); return; } } catch (e) {}
          App.toast(pr.source.url);
        };
        v.appendChild(link);
      }
    });
  });
};

/* ---------------- الصيام (يُعرض داخل شاشة التقويم) ---------------- */
App.evidenceRow = function (ev) {
  var box = App.el('div', 'card');
  box.style.marginTop = '8px';
  var label = ev.type === 'quran' ? 'قرآن' : (ev.type === 'fiqh' ? 'نص فقهي' : 'حديث');
  var head = App.el('div', 'gold');
  head.style.cssText = 'font-size:var(--fs-xs);font-weight:700';
  head.textContent = label;
  box.appendChild(head);
  var body = App.el('div', '');
  body.style.cssText = 'margin-top:6px;line-height:1.95;font-size:var(--fs-s);white-space:pre-line';
  if (ev.type === 'quran' && ev.ref) {
    var qd = App.state.data['data/quran.json'];
    var ay = qd && qd.surahs[ev.ref[0] - 1] && qd.surahs[ev.ref[0] - 1].ayat[ev.ref[1] - 1];
    body.style.cssText += ';font-family:var(--quran);font-size:var(--fs-l);line-height:2.05';
    body.textContent = ay ? (ay + ' ﴿' + ev.ref[1] + '﴾') : '';
    box.style.cursor = 'pointer';
    (function (sn, an) { box.onclick = function () { App.go('surah', { n: sn, ayah: an }); }; })(ev.ref[0], ev.ref[1]);
  } else {
    body.textContent = ev.text || '';
  }
  box.appendChild(body);
  var qd2 = App.state.data['data/quran.json'];
  var sname = (ev.type === 'quran' && ev.ref && qd2 && qd2.surahs[ev.ref[0] - 1]) ? qd2.surahs[ev.ref[0] - 1].name : (ev.ref ? ev.ref[0] : '');
  var src = ev.type === 'quran'
    ? ('سورة ' + sname + ' — الآية ' + (ev.ref ? ev.ref[1] : ''))
    : [ev.book, ev.number ? ('حديث ' + ev.number) : '', ev.name || ''].filter(Boolean).join(' · ');
  if (src) {
    var s = App.el('div', 'muted');
    s.style.cssText = 'margin-top:6px;font-size:var(--fs-xs)';
    s.textContent = src;
    box.appendChild(s);
  }
  return box;
};

App.fastingSection = function (v) {
  if (!App.state.data['data/quran.json']) {
    App.load('data/quran.json', function () { App.fastingSection(v); }, function () { App.fastingSection(v); });
    return;
  }
  App.load('data/fasting.json', function (d) {
    v.appendChild(App.el('div', 'section-title', 'أيام الصيام'));
    var note = App.el('div', 'card');
    note.innerHTML = '<div class="muted" style="line-height:1.9;font-size:var(--fs-s)">التواريخ الهجرية المستقبلية تقديرية لحد ما يُعلن الشهر محليًا، ' +
      'وتُضبط التنبيهات بعد الإعلان. الأحكام من دار الإفتاء المصرية.</div>';
    v.appendChild(note);

    (d.items || []).forEach(function (it) {
      var c = App.el('div', 'card');
      var h = App.el('div', 'gold');
      h.style.cssText = 'font-weight:700;font-size:var(--fs-m)';
      h.textContent = it.title;
      c.appendChild(h);
      var r = App.el('div', '');
      r.style.cssText = 'margin-top:8px;line-height:1.95;font-size:var(--fs-s);white-space:pre-line';
      r.textContent = it.rule || '';
      c.appendChild(r);
      (it.evidence || []).forEach(function (ev) { c.appendChild(App.evidenceRow(ev)); });
      if ((it.exceptions || []).length) {
        var ex = App.el('div', 'muted');
        ex.style.cssText = 'margin-top:8px;font-size:var(--fs-xs)';
        ex.textContent = 'يُستثنى: ' + it.exceptions.join(' · ');
        c.appendChild(ex);
      }
      if (it.source && it.source.name) {
        var s = App.el('div', 'muted');
        s.style.cssText = 'margin-top:6px;font-size:var(--fs-xs)';
        s.textContent = 'المصدر: ' + it.source.name + (it.source.section ? ' — ' + it.source.section : '');
        c.appendChild(s);
      }
      v.appendChild(c);
    });

    if ((d.exceptions || []).length) {
      v.appendChild(App.el('div', 'section-title', 'أيام لا يُصام فيها'));
      var l = App.el('div', App.listClass());
      v.appendChild(l);
      d.exceptions.forEach(function (e) {
        l.appendChild(App.itemRow(e.title, e.rule || '', function () {}, { icon: App.IC.moon }));
      });
    }
  }, function () { /* لا شيء — التقويم يعمل عادي */ });
};
