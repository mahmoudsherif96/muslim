/* ===== مسلم — العلوم الشرعية: التفسير، الفقه، الأحكام، التجويد ===== */

App.screens.ulum = function (v) {
  App.title('العلوم الشرعية', 'تفسير وفقه وأحكام وتجويد');
  var l = App.el('div', App.listClass());
  v.appendChild(l);
  l.appendChild(App.itemRow('التفسير', 'تفسير الجلالين كاملًا، سورة سورة', function () { App.go('tafsir'); }, { icon: App.IC.book }));
  l.appendChild(App.itemRow('الفقه', 'عمدة الفقه — الأبواب الستة', function () { App.go('fiqh'); }, { icon: App.IC.book }));
  l.appendChild(App.itemRow('الأحكام', 'أحكام بأبوابها من كتب التطبيق', function () { App.go('ahkam'); }, { icon: App.IC.list }));
  l.appendChild(App.itemRow('التجويد', 'متن تحفة الأطفال (بدون شرح)', function () { App.go('tajweed'); }, { icon: App.IC.star }));
  v.appendChild(App.srcNote('كل باب هنا محوّل إلى كتابه الأصلي الموجود داخل التطبيق — مفيش نص ديني مكتوب من عندنا.'));
};

/* ---------------- التفسير ---------------- */
App.screens.tafsir = function (v) {
  App.setTab('quran');
  App.load('data/quran.json', function (qd) {
    App.title('التفسير', 'تفسير الجلالين');
    var bar = App.el('div', 'searchbar', '<input id="tsearch" placeholder="ابحث عن سورة">');
    v.appendChild(bar);
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    function paint(q) {
      l.innerHTML = '';
      for (var i = 0; i < qd.surahs.length; i++) {
        var s = qd.surahs[i];
        if (q && s.name.indexOf(q) < 0 && String(s.n) !== q) continue;
        (function (sn, nm) {
          l.appendChild(App.itemRow('سورة ' + nm, '', function () { App.go('tafsirSurah', { n: sn }); }, { num: sn }));
        })(s.n, s.name);
      }
    }
    paint('');
    bar.querySelector('#tsearch').oninput = function () { paint(this.value.trim()); };
    v.appendChild(App.srcNote('التفسير: تفسير الجلالين — جلال الدين المحلي وجلال الدين السيوطي. المصدر: api.alquran.cloud (ar.jalalayn).'));
  });
};

App.screens.tafsirSurah = function (v, p) {
  var n = (p && p.n) ? p.n : 1;
  App.load('data/quran.json', function (qd) {
    App.load('data/tafsir.json', function (td) {
      var surah = qd.surahs[n - 1];
      var arr = td.tafsir[n - 1] || [];
      App.title('تفسير سورة ' + surah.name, td.title);
      App.lazyList(v, surah.ayat.length, function (i) {
        var ay = surah.ayat[i];
        var tf = null;
        for (var k = 0; k < arr.length; k++) {
          var e = arr[k];
          if (e && Number(e.a) === i + 1) { tf = e.t; break; }
        }
        var card = App.el('div', 'card');
        card.style.marginBottom = '10px';
        card.innerHTML = '<div style="font-family:var(--quran);font-size:var(--fs-l);line-height:2;direction:rtl">' + App.esc(ay) + '</div>' +
          '<div class="muted" style="margin-top:6px;font-size:var(--fs-xs)">سورة ' + App.esc(surah.name) + ' — الآية ' + App.num(i + 1) + '</div>' +
          '<div style="margin-top:10px;line-height:1.9;font-size:var(--fs-s)">' + App.esc(tf || 'لا يوجد تفسير لهذه الآية في المصدر.') + '</div>';
        card.onclick = function () { App.go('mushafPage', { p: App.pageOfAyah(n, i + 1) }); };
        return card;
      }, 6);
      v.appendChild(App.srcNote('التفسير: تفسير الجلالين — جلال الدين المحلي وجلال الدين السيوطي. المصدر: api.alquran.cloud (ar.jalalayn). نص القرآن من مشروع تنزيل.'));
    });
  });
};

/* ---------------- الفقه ---------------- */
App.FIQH_BABS = [
  { n: 'الطهارة', from: 0, to: 13 },
  { n: 'الصلاة', from: 14, to: 30 },
  { n: 'الزكاة', from: 31, to: 41 },
  { n: 'الصيام', from: 42, to: 48 },
  { n: 'الحج والعمرة', from: 49, to: 60 },
  { n: 'المعاملات', from: 61, to: 122 }
];

App.screens.fiqh = function (v) {
  App.title('الفقه', 'عمدة الفقه — ابن قدامة المقدسي');
  var l = App.el('div', App.listClass());
  v.appendChild(l);
  for (var i = 0; i < App.FIQH_BABS.length; i++) {
    (function (b, i) {
      l.appendChild(App.itemRow(b.n, 'أبواب ' + b.n, function () { App.go('fiqhBab', { i: i }); }, { num: i + 1 }));
    })(App.FIQH_BABS[i], i);
  }
  l.appendChild(App.itemRow('كل أبواب الكتاب', 'عمدة الفقه كامل', function () { App.go('book', { slug: 'fiqh' }); }, { icon: App.IC.book }));
  v.appendChild(App.srcNote('النص: عمدة الفقه — موفق الدين ابن قدامة المقدسي (ت ٦٢٠هـ). الكتاب موجود كامل في المكتبة.'));
};

App.screens.fiqhBab = function (v, p) {
  var i = (p && typeof p.i === 'number') ? p.i : 0;
  var b = App.FIQH_BABS[i] || App.FIQH_BABS[0];
  App.load('data/books/fiqh.json', function (d) {
    App.title(b.n, d.title);
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    var shown = 0;
    for (var k = b.from; k <= Math.min(b.to, d.chapters.length - 1); k++) {
      (function (ch, idx) {
        var t = (ch.t || '').trim();
        if (!t || t === 'مدخل') return;
        shown++;
        l.appendChild(App.itemRow(t, '', function () { App.go('bookRead', { slug: 'fiqh', ch: idx }); }, { icon: App.IC.list }));
      })(d.chapters[k], k);
    }
    if (!shown) l.appendChild(App.el('div', 'empty', 'لا توجد أبواب في هذا القسم.'));
    v.appendChild(App.srcNote('عمدة الفقه — ابن قدامة المقدسي (ت ٦٢٠هـ).'));
  });
};



/* ---------------- الأحكام ---------------- */
App.AHKAM_TOPICS = [
  { n: 'أحكام الطهارة', k: ['الطهارة', 'الوضوء', 'الغسل', 'التيمم'] },
  { n: 'أحكام الصلاة', k: ['الصلاة', 'الأذان', 'الإمامة', 'الجمعة', 'السهو'] },
  { n: 'أحكام الصيام', k: ['الصوم', 'الصيام', 'رمضان', 'الاعتكاف'] },
  { n: 'أحكام الزكاة', k: ['الزكاة', 'الصدقة', 'الفطر'] },
  { n: 'أحكام الحج', k: ['الحج', 'العمرة', 'الهدي', 'الإحرام'] },
  { n: 'أحكام البيوع والمعاملات', k: ['البيع', 'البيوع', 'الربا', 'الإجارة', 'الرهن'] },
  { n: 'أحكام النكاح والطلاق', k: ['النكاح', 'الطلاق', 'الصداق', 'العدة'] },
  { n: 'أحكام الأطعمة والصيد', k: ['الأطعمة', 'الذبائح', 'الصيد', 'الأشربة'] },
  { n: 'الأيمان والنذور', k: ['الأيمان', 'النذور', 'اليمين'] },
  { n: 'الحدود والجنايات', k: ['الحدود', 'الجنايات', 'الديات', 'القصاص'] },
  { n: 'الفرائض والمواريث', k: ['الفرائض', 'المواريث', 'الميراث'] },
  { n: 'الجنائز', k: ['الجنائز', 'الجنازة', 'الدعاء للميت'] }
];

App.screens.ahkam = function (v) {
  App.title('الأحكام', 'أبواب بأدلتها من كتب التطبيق');
  var l = App.el('div', App.listClass());
  v.appendChild(l);
  for (var i = 0; i < App.AHKAM_TOPICS.length; i++) {
    (function (t, i) {
      l.appendChild(App.itemRow(t.n, '', function () { App.go('ahkamTopic', { i: i }); }, { num: i + 1 }));
    })(App.AHKAM_TOPICS[i], i);
  }
  v.appendChild(App.srcNote('كل حكم هنا محوّل إلى بابه في كتابه داخل التطبيق: عمدة الفقه لابن قدامة، ورياض الصالحين والأربعون النووية للنووي. مفيش نص مكتوب من عندنا.'));
};

App.screens.ahkamTopic = function (v, p) {
  var i = (p && typeof p.i === 'number') ? p.i : 0;
  var t = App.AHKAM_TOPICS[i] || App.AHKAM_TOPICS[0];
  App.title(t.n, 'أبواب من كتب التطبيق');
  var l = App.el('div', App.listClass());
  v.appendChild(l);
  var books = [['fiqh', 'عمدة الفقه'], ['riyad', 'رياض الصالحين'], ['arbain', 'الأربعون النووية']];
  var pending = books.length, found = 0;
  books.forEach(function (bk) {
    App.load('data/books/' + bk[0] + '.json', function (d) {
      var chs = d.chapters || [];
      for (var k = 0; k < chs.length; k++) {
        var title = (chs[k].t || '').trim();
        if (!title) continue;
        var hit = false;
        for (var j = 0; j < t.k.length; j++) if (title.indexOf(t.k[j]) >= 0) { hit = true; break; }
        if (!hit) continue;
        found++;
        (function (slug, name, idx, title) {
          l.appendChild(App.itemRow(title, name + ' — ' + (d.author || ''), function () {
            if (slug === 'fiqh') App.go('bookRead', { slug: 'fiqh', ch: idx });
            else App.go('bookRead', { slug: slug, ch: idx });
          }, { icon: App.IC.list }));
        })(bk[0], bk[1], k, title);
      }
      pending--;
      if (pending === 0 && !found) l.appendChild(App.el('div', 'empty', 'لا توجد أبواب مطابقة.'));
    });
  });
  v.appendChild(App.srcNote('المصادر: عمدة الفقه — ابن قدامة (ت ٦٢٠هـ) · رياض الصالحين والأربعون النووية — النووي (ت ٦٧٦هـ).'));
};

/* ---------------- التجويد: تحفة الأطفال ---------------- */
App.screens.tajweed = function (v) {
  App.load('data/tajweed.json', function (d) {
    App.title('التجويد', d.title);
    var intro = App.el('div', 'card');
    intro.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:700">' + App.esc(d.title) + '</div>' +
      '<div class="muted" style="margin-top:6px;line-height:1.9">' + App.esc(d.author) + ' — المنظومة كاملة، الأبيات زي ما هي بالترقيم، مقسّمة على أبوابها.</div>' +
      '<div class="muted" style="margin-top:8px;line-height:1.9">هذا هو المتن فقط بدون شرح.</div>';
    v.appendChild(intro);
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    for (var i = 0; i < d.sections.length; i++) {
      (function (s, i) {
        l.appendChild(App.itemRow(s.t, 'الأبيات ' + App.num(String(s.from)) + ' — ' + App.num(String(s.to)), function () {
          App.go('tajweedBab', { i: i });
        }, { num: i + 1 }));
      })(d.sections[i], i);
    }
    v.appendChild(App.srcNote('المتن: ' + d.title + ' — ' + d.author + '. النص منقول كما هو من: ' + d.source + '. هذا هو المتن فقط بدون شرح.'));
  });
};

App.screens.tajweedBab = function (v, p) {
  App.load('data/tajweed.json', function (d) {
    var s = d.sections[(p && p.i) || 0] || d.sections[0];
    App.title(s.t, 'تحفة الأطفال');
    var card = App.el('div', 'card');
    var h = '';
    for (var i = 0; i < s.v.length; i++) {
      h += '<div style="font-family:var(--quran);font-size:var(--fs-l);line-height:2.15;margin-bottom:10px">' +
        '<span class="gold" style="font-size:var(--fs-xs);vertical-align:super">' + App.num(String(s.v[i].n)) + '</span> ' +
        App.esc(s.v[i].t) + '</div>';
    }
    card.innerHTML = h;
    v.appendChild(card);
    v.appendChild(App.srcNote('المتن: ' + d.title + ' — ' + d.author + '. النص منقول كما هو من: ' + d.source + '. هذا هو المتن فقط بدون شرح.'));
  });
};


/* ---------------- الغزوات: من السيرة النبوية كما هي ---------------- */
App.screens.ghazawat = function (v) {
  App.title('الغزوات', 'من السيرة النبوية — ابن هشام');
  App.load('data/ghazawat.json', function (d) {
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    for (var i = 0; i < d.battles.length; i++) {
      (function (b, idx) {
        l.appendChild(App.itemRow(b.name, (b.title || '').slice(0, 60), function () {
          App.go('ghazwa', { i: idx });
        }, { icon: App.IC.shield }));
      })(d.battles[i], i);
    }
    v.appendChild(App.srcNote(d.src + ' — النص منقول كما هو من الكتاب الموجود في التطبيق، من غير أي إعادة صياغة.'));
  });
};

App.screens.tree = function (v) {
  App.title('شجرة الأنبياء', 'من آدم إلى محمد');
  App.load('data/tree.json', function (d) {
    var jump = App.el('div', 'row');
    jump.style.margin = '0 0 10px';
    var bTop = App.el('button', 'btn sm ghost', 'إلى آدم');
    var bEnd = App.el('button', 'btn sm ghost', 'إلى محمد');
    jump.appendChild(bEnd); jump.appendChild(bTop);
    v.appendChild(jump);

    var wrap = App.el('div', 'card');
    wrap.style.padding = '14px 8px 6px';
    var inner = document.createElement('div');
    inner.style.display = 'flex';
    inner.style.flexDirection = 'column';
    inner.style.alignItems = 'center';
    var h = '';
    for (var i = 0; i < d.trunk.length; i++) {
      var t = d.trunk[i];
      var isProphet = !!t.prophet;
      var col = isProphet ? 'var(--gold2)' : 'var(--gold)';
      if (i > 0) h += '<div style="width:2px;height:11px;background:' + (isProphet ? 'var(--gold2)' : 'var(--line2)') + '"></div>';
      h += '<div style="text-align:center;border:1.5px solid ' + col + ';border-radius:var(--r-m);padding:5px 18px;' +
           'background:' + (isProphet ? 'var(--tint)' : 'transparent') + '">' +
           '<div style="font-family:var(--quran);font-size:var(--fs-l);line-height:1.5;' +
           (isProphet ? 'color:var(--gold2);font-weight:700' : '') + '">' + App.esc(t.name) + '</div>' +
           (t.prophet ? '<div style="font-size:var(--fs-xs);color:var(--gold2);margin-top:1px">نبي</div>' : '') +
           (t.alias ? '<div class="muted" style="font-size:var(--fs-xs);margin-top:1px">' + App.esc(t.alias) + '</div>' : '') +
           '</div>';
    }
    inner.innerHTML = h;
    wrap.appendChild(inner);
    v.appendChild(wrap);
    var rows = inner.children;
    if (rows.length) {
      bTop.onclick = function () { rows[0].scrollIntoView({ block: 'center' }); };
      bEnd.onclick = function () { rows[rows.length - 1].scrollIntoView({ block: 'center' }); };
    }

    v.appendChild(App.el('div', 'section-title', 'أنبياء نسبهم مش موصول في النص'));
    var note = App.el('div', 'card');
    note.style.padding = '12px 14px';
    note.innerHTML = '<div class="muted" style="font-size:var(--fs-s);line-height:1.9">' + App.esc(d.bandNote) + '</div>';
    v.appendChild(note);
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    for (var k = 0; k < d.band.length; k++) {
      (function (b) {
        l.appendChild(App.itemRow(b.name, 'افتح قصته', function () {
          if (b.i !== null && b.i >= 0) App.go('prophet', { i: b.i });
          else App.toast('القصة مش موجودة');
        }, { icon: App.IC.scroll, img: App.coverURI ? App.coverURI(b.name, 'نبي', 'prophet' + b.name, 'prophet') : null }));
      })(d.band[k]);
    }
    v.appendChild(App.srcNote(d.src + ' — ' + d.ch + '، ' + d.ref + '. العمود منسوخ من النص زي ما هو، والأنبياء اللي نسبهم مش موصول في النص مش مرسوم لهم خط.'));
  });
};

App.screens.sahaba = function (v) {
  App.title('الصحابة', 'من كتب الحديث — بالنص والرقم');
  App.load('data/sahaba.json', function (d) {
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    for (var i = 0; i < d.items.length; i++) {
      (function (m, idx) {
        l.appendChild(App.itemRow(m.title, m.book + ' · حديث ' + App.num(String(m.no)), function () {
          App.go('sahabi', { i: idx });
        }, { icon: App.IC.star }));
      })(d.items[i], i);
    }
    v.appendChild(App.srcNote(d.src + ' — النصوص منقولة حرفيًا من الكتب الموجودة في التطبيق، ورقم الحديث مذكور مع كل واحد.'));
  });
};

App.screens.sahabi = function (v, p) {
  App.load('data/sahaba.json', function (d) {
    var i = (p && typeof p.i === 'number') ? p.i : 0;
    var m = d.items[i] || d.items[0];
    App.title(m.title, m.book);
    var card = App.el('div', 'card');
    card.innerHTML = '<p style="font-family:var(--quran);font-size:var(--fs-m);line-height:2.05;margin:0">' + App.esc(m.text) + '</p>';
    v.appendChild(card);
    v.appendChild(App.srcNote(m.book + ' — ' + m.author + ' — ' + m.ch + ' — حديث ' + App.num(String(m.no)) + '. النص منقول كما هو من غير إعادة صياغة.'));
    var row = App.el('div', 'row');
    row.style.marginTop = '10px';
    var bNext = App.el('button', 'btn sm ghost', 'اللي بعده ›');
    var bPrev = App.el('button', 'btn sm ghost', '‹ اللي قبله');
    if (i <= 0) bPrev.disabled = true;
    if (i >= d.items.length - 1) bNext.disabled = true;
    bPrev.onclick = function () { if (i > 0) App.go('sahabi', { i: i - 1 }, true); };
    bNext.onclick = function () { if (i < d.items.length - 1) App.go('sahabi', { i: i + 1 }, true); };
    row.appendChild(bNext); row.appendChild(bPrev);
    v.appendChild(row);
  });
};

App.screens.miracles = function (v) {
  App.title('المعجزات', 'من كتب الحديث — بالنص والرقم');
  App.load('data/miracles.json', function (d) {
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    for (var i = 0; i < d.items.length; i++) {
      (function (m, idx) {
        l.appendChild(App.itemRow(m.title, m.book + ' · حديث ' + App.num(String(m.no)), function () {
          App.go('miracle', { i: idx });
        }, { icon: App.IC.star }));
      })(d.items[i], i);
    }
    v.appendChild(App.srcNote(d.src + ' — النصوص منقولة حرفيًا من الكتب الموجودة في التطبيق، ورقم الحديث مذكور مع كل واحد.'));
  });
};

App.screens.miracle = function (v, p) {
  App.load('data/miracles.json', function (d) {
    var i = (p && typeof p.i === 'number') ? p.i : 0;
    var m = d.items[i] || d.items[0];
    App.title(m.title, m.book);
    var card = App.el('div', 'card');
    card.innerHTML = '<p style="font-family:var(--quran);font-size:var(--fs-m);line-height:2.05;margin:0">' + App.esc(m.text) + '</p>';
    v.appendChild(card);
    v.appendChild(App.srcNote(m.book + ' — ' + m.author + ' — ' + m.ch + ' — حديث ' + App.num(String(m.no)) + '. النص منقول كما هو من غير إعادة صياغة.'));
    var row = App.el('div', 'row');
    row.style.marginTop = '10px';
    var bNext = App.el('button', 'btn sm ghost', 'اللي بعدها ›');
    var bPrev = App.el('button', 'btn sm ghost', '‹ اللي قبلها');
    if (i <= 0) bPrev.disabled = true;
    if (i >= d.items.length - 1) bNext.disabled = true;
    bPrev.onclick = function () { if (i > 0) App.go('miracle', { i: i - 1 }, true); };
    bNext.onclick = function () { if (i < d.items.length - 1) App.go('miracle', { i: i + 1 }, true); };
    row.appendChild(bNext); row.appendChild(bPrev);
    v.appendChild(row);
  });
};

App.screens.ghazwa = function (v, p) {
  App.load('data/ghazawat.json', function (d) {
    var i = (p && typeof p.i === 'number') ? p.i : 0;
    var b = d.battles[i] || d.battles[0];
    App.title(b.name, 'السيرة النبوية');
    /* الغزوة ممكن تكون على أكتر من باب (زي أحد: ١٣١+١٣٢+١٣٣) */
    var ranges = (b.ranges && b.ranges.length) ? b.ranges : [[b.ch, b.from || 0, b.to]];
    App.load('data/books/seerah.json', function (bk) {
      var c = bk.chapters[ranges[0][0]] || { ps: [] };
      var ps = [];
      for (var r = 0; r < ranges.length; r++) {
        var rc = bk.chapters[ranges[r][0]] || { ps: [] };
        var rp = rc.ps || [];
        var rf = ranges[r][1] || 0;
        var rt = (ranges[r][2] === undefined || ranges[r][2] === null) ? rp.length : ranges[r][2];
        ps = ps.concat(rp.slice(rf, rt));
      }
      var card = App.el('div', 'card');
      var h = '';
      /* عنوان الباب بيتعرض بس لو هو فعلاً وصف الغزوة */
      if (c.t && (b.title || '').trim()) h += '<div class="bk-h" style="font-size:var(--fs-m);color:var(--gold2);margin-bottom:8px">' + App.esc(c.t) + '</div>';
      for (var k = 0; k < ps.length; k++) {
        h += '<p style="font-family:var(--quran);font-size:var(--fs-m);line-height:2.05;margin:0 0 12px">' + App.txt(ps[k]) + '</p>';
      }
      card.innerHTML = h || '<div class="muted">لا يوجد نص لهذا الباب في المصدر.</div>';
      v.appendChild(card);
      v.appendChild(App.srcNote(d.src + ' — «' + (((b.title || '').trim()) ? c.t : b.name) + '». النص منقول كما هو.'));
      var row = App.el('div', 'row');
      row.style.marginTop = '10px';
      var bNext = App.el('button', 'btn sm ghost', 'الغزوة اللي بعدها ›');
      var bPrev = App.el('button', 'btn sm ghost', '‹ اللي قبلها');
      if (i <= 0) bPrev.disabled = true;
      if (i >= d.battles.length - 1) bNext.disabled = true;
      bPrev.onclick = function () { if (i > 0) App.go('ghazwa', { i: i - 1 }, true); };
      bNext.onclick = function () { if (i < d.battles.length - 1) App.go('ghazwa', { i: i + 1 }, true); };
      row.appendChild(bNext); row.appendChild(bPrev);
      v.appendChild(row);
    });
  });
};
