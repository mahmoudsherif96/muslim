App.hadithNum = function (n) {
  if (n === null || n === undefined || n === '') return '';
  var str = String(n);
  if (str.indexOf('.') >= 0) {
    var parts = str.split('.');
    var letters = ['', 'أ', 'ب', 'ج', 'د', 'هـ'];
    var suf = letters[parseInt(parts[1], 10)] || parts[1];
    return App.num(parts[0]) + suf;
  }
  return App.num(str);
};
/* ===== مسلم — screens part 3: hadith, books, seerah, qisas, fiqh ===== */
App.screens.hadith = function (v) {
  App.title('الحديث الشريف', 'كتب السنة');
  var intro = App.el('div', 'card');
  intro.innerHTML = '<div style="font-size:var(--fs-s);line-height:1.8">أحاديث النبي ﷺ بنصوصها وترقيمها، مع اسم الكتاب والباب ورقم الحديث. ' +
    'المصدران: أحدهما كتب السنة، والآخر كتب السنن والمسانيد. فيها الصحيح والحسن والضعيف — راجع حكم الإسناد قبل الاحتجاج.</div>';
  v.appendChild(intro);
  App.load('data/books_index.json', function (d) {
    v.appendChild(App.el('div', 'section-title', 'الكتب'));
    var list = App.el('div', App.listClass());
    v.appendChild(list);
    var order = ['bukhari', 'muslim', 'malik', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'ahmed', 'darimi', 'arbain'];
    for (var o = 0; o < order.length; o++) {
      for (var i = 0; i < d.books.length; i++) {
        var b = d.books[i];
        if (b.slug !== order[o]) continue;
        (function (b) {
          list.appendChild(App.itemRow(b.title, b.author, function () {
            if (b.slug === 'arbain') { App.go('book', { slug: 'arbain' }); return; }
            App.go('hadithBook', { slug: b.slug });
          }, { icon: App.IC.book }));
        })(b);
      }
    }
    v.appendChild(App.srcNote('نصوص الكتب من مستودع hadith-json المفتوح (نص الكتاب كما هو بترقيمه).'));
  App.relatedSections(v, ['quran','prayer','adhkar','hadith','library','arkan']);
  });
};

App.screens.hadithBook = function (v, p) {
  App.title('الحديث', '');
  App.load('data/books/' + p.slug + '.json', function (d) {
    App.title(d.title, d.author);
    var bar = App.el('div', 'searchbar', '<span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="hq" placeholder="ابحث في الكتاب أو ابحث برقم الحديث">');
    v.appendChild(bar);
    var list = App.el('div', App.listClass());
    v.appendChild(list);
    var counts = {};
    for (var i = 0; i < d.hadiths.length; i++) {
      if ((d.hadiths[i][2] || '').trim()) counts[d.hadiths[i][1]] = (counts[d.hadiths[i][1]] || 0) + 1;
    }
    function draw() {
      var q = (App.$('hq').value || '').trim();
      list.innerHTML = '';
      if (!q) {
        for (var c = 0; c < d.chapters.length; c++) {
          var ch = d.chapters[c];
          (function (ch) {
            var cn = counts[ch.id] || 0;
            /* الباب اللي مفيش فيه أحاديث بيتشال من القايمة خالص (قرار المستخدم) */
            if (!cn) return;
            list.appendChild(App.itemRow(ch.t, '', function () {
              App.go('hadithList', { slug: p.slug, ch: ch.id });
            }, { icon: App.IC.list }));
          })(ch);
        }
        return;
      }
      var shown = 0;
      if (/^\d+$/.test(q)) {
        for (var h = 0; h < d.hadiths.length && shown < 40; h++) {
          if (String(d.hadiths[h][0]) === q) { add(d.hadiths[h]); shown++; }
        }
      } else {
        for (var k = 0; k < d.hadiths.length && shown < 40; k++) {
          if (d.hadiths[k][2].indexOf(q) >= 0) { add(d.hadiths[k]); shown++; }
        }
      }
      if (!shown) list.innerHTML = '<div class="empty">لا نتائج</div>';
    }
    function add(hd) {
      if (!(hd[2] || '').trim()) return;
      var card = App.el('div', 'card');
      card.style.marginBottom = '8px';
      var chName = '';
      for (var i = 0; i < d.chapters.length; i++) if (d.chapters[i].id === hd[1]) chName = d.chapters[i].t;
      var numN = App.hadithNum(hd[0]);
      var numTxt = numN ? 'حديث ' + numN : '';
      card.innerHTML = '<div class="muted">' + App.esc(chName) + (numTxt ? ' · ' + numTxt : '') + '</div>' +
        '<div class="book-body" style="margin-top:8px;font-size:var(--fs-m)">' + App.esc(hd[2]) + '</div>' +
        '<div class="row" style="margin-top:10px"><span class="badge">' + App.esc(d.title) + (numTxt ? ' — ' + numTxt : '') + '</span>' +
        '<button class="mini" style="margin-right:auto" data-share="1">↗</button></div>';
      card.querySelector('[data-share]').onclick = function () {
        App.share(hd[2] + '\n\n[' + d.title + (numTxt ? ' — ' + numTxt : '') + ']');
      };
      list.appendChild(card);
    }
    App.$('hq').oninput = draw;
    draw();
  });
};

App.screens.hadithList = function (v, p) {
  App.title('الحديث', '');
  App.load('data/books/' + p.slug + '.json', function (d) {
    var chName = '';
    for (var i = 0; i < d.chapters.length; i++) if (d.chapters[i].id === p.ch) chName = d.chapters[i].t;
    App.title(d.title, chName);
    var rows = [];
    for (var h = 0; h < d.hadiths.length; h++) {
      if (d.hadiths[h][1] !== p.ch) continue;
      if (!(d.hadiths[h][2] || '').trim()) continue;
      rows.push(d.hadiths[h]);
    }
    if (!rows.length) {
      var em = App.el('div', 'card');
      em.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:600">' + App.esc(chName || 'الباب') + '</div>' +
        '<div class="muted" style="margin-top:8px;line-height:1.9">الباب ده مش متاح في النسخة دي من الكتاب — مفيش فيه أحاديث في المصدر الموجود عندنا. باقي أبواب الكتاب شغالة زي ما هي.</div>';
      v.appendChild(em);
      v.appendChild(App.srcNote((d.source || 'المصدر') + ' — ' + (d.author || '')));
      return;
    }
    App.lazyList(v, rows.length, function (i) {
      var hd = rows[i];
      var card = App.el('div', 'card');
      card.style.marginBottom = '9px';
      var numN = App.hadithNum(hd[0]);
      var numTxt = numN ? ('حديث ' + numN +
        (p.slug === 'muslim' ? ' (بترقيم الشاملة)' : '') +
        (/مختصر/.test(d.title || '') ? ' من المختصر' : '')) : '';
      var grade = App.gradeAr(hd[3], p.slug);
      if (!grade && (p.slug === 'bukhari' || p.slug === 'muslim')) {
        var isIntro = /مقدمة|المقدمة/.test(chName || '');
        if (!isIntro) grade = (p.slug === 'bukhari' ? 'رواه البخاري' : 'رواه مسلم');
      }
      card.innerHTML = '<div class="row">' + (numTxt ? '<span class="badge">' + numTxt + '</span>' : '') +
        (grade ? '<span class="badge ' + (/ضعيف|موقوف|منقطع|مرسل/.test(grade) ? 'warn' : 'ok') + '" style="margin-right:6px">' + App.esc(grade) + '</span>' : '') +
        '<button class="mini" style="margin-right:auto" data-share="1">↗</button></div>' +
        '<div class="book-body" style="margin-top:8px;font-size:var(--fs-m)">' + App.esc(hd[2]) + '</div>';
      card.querySelector('[data-share]').onclick = function () {
        App.share(hd[2] + '\n\n[' + d.title + (numTxt ? ' — ' + numTxt : '') + ']');
      };
      return card;
    }, 10);
    v.appendChild(App.srcNote(d.source));
  });
};

/* generic chaptered book reader (seerah, qisas, riyad, arbain, adhkar, fiqh) */
App.screens.book = function (v, p) {
  if (!p || !p.slug) { App.go('library', {}, true); return; }
  App.load('data/books/' + p.slug + '.json', function (d) {
    /* كتب الحديث نصها في مصفوفة hadiths مش في الفصول: بتتقرأ من شاشة الحديث */
    if ((d.hadiths || []).length) { App.go('hadithBook', { slug: p.slug }, true); return; }
    /* مفيش قراءة بالفصل الواحد تاني: أي رابط قديم يروح للقارئ المتصل */
    if (p.ch !== undefined && p.ch !== null) { App.go('bookRead', { slug: p.slug, ch: p.ch }, true); return; }
    App.title(d.title, d.author);
    {
      /* غلاف الكتاب فوق البطاقة */
      try {
        var bi = null, idx = App.state.data['data/books_index.json'];
        if (idx) for (var q = 0; q < idx.books.length; q++) if (idx.books[q].slug === p.slug) bi = idx.books[q];
        if (!bi) bi = { slug: p.slug, title: d.title, author: d.author, kind: d.kind || '' };
        var cw = document.createElement('div');
        cw.className = 'cv-big';
        cw.innerHTML = '<img class="cv-img" src="' + App.cover2(bi.kind === 'hadith' ? 'hadith' : 'book', bi.title || bi.name, bi.author || '', bi.id || bi.title) + '" alt="">';
        v.appendChild(cw);
      } catch (e) {}
      var card = App.el('div', 'card');
      card.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:600">' + App.esc(d.title) + '</div>' +
        '<div class="muted" style="margin-top:4px">' + App.esc(d.author) + '</div>' +
        (d.cls ? '<div class="badge ok" style="margin-top:8px;display:inline-block">' + App.esc(d.cls) + '</div>' : '') +
        (d.note ? '<div class="muted" style="margin-top:8px;line-height:1.7">' + App.esc(d.note) + '</div>' : '') +
        (d.clsNote ? '<div class="muted" style="margin-top:6px;line-height:1.7;font-size:var(--fs-xs)">' + App.esc(d.clsNote) + '</div>' : '') +
        (d.source ? '<div class="src" style="margin-top:10px"><b>الطبعة:</b> ' + App.esc(d.source) + '</div>' : '');
      v.appendChild(card);
      var untitled = 0;
      for (var u = 0; u < d.chapters.length; u++) {
        var tt = (d.chapters[u].t || '').trim();
        if (!tt || tt === 'بدون عنوان') untitled++;
      }
      var paged = d.chapters.length > 500 || (d.chapters.length > 0 && (untitled / d.chapters.length) > 0.3);
      if (paged) {
        var rb = App.el('button', 'btn solid', 'ابدأ القراءة');
        rb.style.marginTop = '12px';
        var sv = App.store.get('bookPos.' + p.slug, null);
        rb.textContent = (sv && sv.ch) ? 'كمّل القراءة' : 'ابدأ القراءة';
        rb.onclick = function () { App.go('bookRead', { slug: p.slug }); };
        v.appendChild(rb);
        var hint = App.el('div', 'muted');
        hint.style.cssText = 'margin-top:8px;font-size:var(--fs-xs);line-height:1.8';
        hint.textContent = 'الكتاب كله كنص واحد متصل — تنزل فيه على طول من غير تقليب صفحات، والشريط اللي فوق بيقولك انت فين. تحت تقدر تختار باب وتنط له.';
        v.appendChild(hint);
      }
      var bar = App.el('div', 'searchbar', '<span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="bq" placeholder="ابحث في الكتاب">');
      bar.style.marginTop = '12px';
      v.appendChild(bar);
      var list = App.el('div', App.listClass());
      v.appendChild(list);
      var saved = App.store.get('bookPos.' + p.slug, null);
      function savedCh() { return (saved && typeof saved.ch === 'number') ? saved.ch : null; }
      function continueRow() {
        var ch = savedCh();
        if (ch === null) return null;
        return App.itemRow('متابعة من حيث توقفت', 'الفصل ' + App.num(String(ch + 1)), function () {
          App.go('bookRead', { slug: p.slug, ch: ch, off: (saved && saved.off) || 0 });
        }, { icon: App.IC.book, badge: 'متابعة' });
      }
      var cr = continueRow();
      if (cr) list.appendChild(cr);
      function draw() {
        var q = (App.$('bq').value || '').trim();
        list.innerHTML = '';
        var cr2 = continueRow();
        if (cr2) list.appendChild(cr2);
        var shown = 0;
        for (var i = 0; i < d.chapters.length; i++) {
          var c = d.chapters[i];
          if (q && c.t.indexOf(q) < 0 && (c.ps.join(' ').indexOf(q) < 0)) continue;
          if (shown++ > 200) break;
          (function (c, i) {
            list.appendChild(App.itemRow(c.t || ('فصل ' + (i + 1)), '', function () {
              App.go('bookRead', { slug: p.slug, ch: i });
            }, { num: i + 1 }));
          })(c, i);
        }
        if (!shown) list.innerHTML = '<div class="empty">لا نتائج</div>';
      }
      App.$('bq').oninput = draw;
      draw();
      v.appendChild(App.srcNote(d.source + ' — ' + d.author));
      return;
    }

  });
};

App.screens.seerah = function (v) {
  App.go('book', { slug: 'seerah' }, true);
};
App.screens.qisas = function (v) {
  App.go('book', { slug: 'qisas' }, true);
};

App.screens.library = function (v) {
  App.title('المكتبة', 'كتب إسلامية');
  App.load('data/books_index.json', function (d) {
    var groups = { hadith: 'كتب الحديث', tafsir: 'التفسير', seerah: 'السيرة', qisas: 'قصص الأنبياء',
      fiqh: 'الفقه', raqaiq: 'الرقائق والأذكار', adhkar: 'الأذكار', history: 'التاريخ والتراجم' };
    var order = ['hadith', 'tafsir', 'fiqh', 'seerah', 'qisas', 'history', 'raqaiq', 'adhkar'];
    var bar = App.el('div', 'searchbar', '<span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="libq" placeholder="ابحث عن كتاب أو مؤلف">');
    v.appendChild(bar);
    var wrap = App.el('div', '');
    v.appendChild(wrap);
    function draw() {
      var q = (App.$('libq').value || '').trim();
      wrap.innerHTML = '';
      var shown = 0;
      for (var o = 0; o < order.length; o++) {
        var kind = order[o];
        var books = [];
        for (var i = 0; i < d.books.length; i++) {
          if (d.books[i].kind !== kind) continue;
          var b = d.books[i];
          if (q && b.title.indexOf(q) < 0 && b.author.indexOf(q) < 0) continue;
          books.push(b);
        }
        if (!books.length) continue;
        wrap.appendChild(App.el('div', 'section-title', groups[kind] || kind));
        var list = App.el('div', App.listClass());
        wrap.appendChild(list);
        for (var k = 0; k < books.length; k++) {
          (function (b) {
            shown++;
            var row = App.itemRow(b.title, b.author, function () {
              if (b.kind === 'hadith' && b.slug !== 'arbain') App.go('hadithBook', { slug: b.slug });
              else App.go('book', { slug: b.slug });
            }, {});
            var th = document.createElement('div');
            th.className = 'cv-thumb';
            try { th.innerHTML = '<img class="cv-img" src="' + App.cover2(b.kind === 'hadith' ? 'hadith' : 'book', b.title, b.author || '', b.slug || b.title, 'thumb') + '" alt="">'; } catch (e) {}
            row.insertBefore(th, row.firstChild);
            list.appendChild(row);
          })(books[k]);
        }
      }
      if (!shown) wrap.innerHTML = '<div class="empty">لا نتائج</div>';
    }
    App.$('libq').oninput = draw;
    draw();
    v.appendChild(App.srcNote('كل الكتب بنصوصها من مكتبات رقمية مفتوحة (OpenITI، ويكي مصدر، مستودع hadith-json). اسم المؤلف والمصدر مذكور داخل كل كتاب، وكتب السنن فيها تنبيه بوجود أحاديث ضعيفة فيها.'));
  App.relatedSections(v, ['quran','prayer','adhkar','hadith','library','arkan']);
  });
};

/* ---------------- قراءة كتاب كنص متصل بصفحات ---------------- */
App.BOOK_PAGE_CHARS = 6500;
/* باب واحد أطول من صفحة: يتقسم عند حدود الفقرات، مش عند نص الآية أو الجملة */

/* ---- قراءة الكتاب كنص واحد متصل (مش صفحات) ---- */
App.bookText = function (c) {
  var head = (c.t && c.t !== 'بدون عنوان') ? c.t : null;
  return (head ? head + '\n' : '') + (c.ps || []).join('\n');
};

App.bookIndex = function (d) {
  if (d._bidx) return d._bidx;
  var offs = [], acc = 0;
  for (var i = 0; i < d.chapters.length; i++) { offs.push(acc); acc += App.bookText(d.chapters[i]).length; }
  d._bidx = { offs: offs, total: acc || 1 };
  return d._bidx;
};

App.screens.bookRead = function (v, p) {
  App.load('data/books/' + p.slug + '.json', function (d) {
    if ((d.hadiths || []).length) { App.go('hadithBook', { slug: p.slug }, true); return; }
    var n = d.chapters.length;
    if (!n) { v.appendChild(App.el('div', 'empty', 'الكتاب فاضي في المصدر.')); return; }
    var idx = App.bookIndex(d);
    /* الصفحة = مقدار ثابت من نص الكتاب (حوالي شاشة)، عشان رقمها يبقى ثابت
       والقفزة عليها تنزل على نفس المكان في كل مرة */
    var PAGE_CHARS = 900;
    /* حدود الصفحات بتقع على أول فقرة بعد كل ٩٠٠ حرف، عشان رقم الصفحة
       والقفزة عليها يتفقوا دايمًا — مفيش قفزة تنزّل على صفحة تانية */
    var pageStarts = (function () {
      var st = [0], next = PAGE_CHARS, i, k;
      for (i = 0; i < d.chapters.length; i++) {
        var c = d.chapters[i];
        var headLen = (c.t && c.t !== 'بدون عنوان') ? c.t.length + 1 : 0;
        var run = idx.offs[i] + headLen, ps = c.ps || [];
        for (k = 0; k < ps.length; k++) {
          if (run >= next) { st.push(run); next = run + PAGE_CHARS; }
          run += ps[k].length + 1;
        }
      }
      return st;
    })();
    var totalPages = pageStarts.length;
    var curPage = 1;
    function pageOf(off) {
      var lo2 = 0, hi2 = totalPages - 1;
      while (lo2 < hi2) { var mid = (lo2 + hi2 + 1) >> 1; if (pageStarts[mid] <= off) lo2 = mid; else hi2 = mid - 1; }
      return lo2 + 1;
    }
    var saved = App.store.get('bookPos.' + p.slug, null);
    var startCh = (p.ch !== undefined && p.ch !== null) ? p.ch : (saved && typeof saved.ch === 'number' ? saved.ch : 0);
    startCh = Math.max(0, Math.min(n - 1, startCh));
    var restoreOff = (p.ch === undefined && saved && saved.off) ? saved.off : 0;

    App.title(d.title, d.author);

    /* شريط ثابت: عنوان الفصل اللي هو فيه + موضعه في الكتاب */
    var bar = App.el('div', 'bk-bar');
    var barT = App.el('div', 'bk-bt'); barT.textContent = d.chapters[startCh].t || d.title;
    var barP = App.el('div', 'bk-bp'); barP.textContent = '';
    var idxBtn = App.el('button', 'bk-idx', 'الفهرس');
    idxBtn.onclick = function () { App.go('book', { slug: p.slug }, true); };
    var findBtn = App.el('button', 'bk-idx', 'بحث');
    bar.appendChild(barT); bar.appendChild(barP); bar.appendChild(findBtn); bar.appendChild(idxBtn);
    v.appendChild(bar);

    var srcLine = App.el('div', 'bk-src', 'المصدر: ' + (d.source || '') + ' — ' + (d.author || ''));
    v.appendChild(srcLine);

    var body = App.el('div', 'bk-body');
    v.appendChild(body);

    var els = {}, lo = n, hi = -1;
    var view = App.$('view') || document.scrollingElement || document.documentElement;

    function makeChapter(i) {
      var c = d.chapters[i];
      var el = App.el('div', 'bk-ch');
      el.setAttribute('data-ch', String(i));
      var head = (c.t && c.t !== 'بدون عنوان') ? c.t : null;
      var html = head ? '<div class="bk-h">' + App.esc(head) + '</div>' : '';
      var ps = c.ps || [];
      for (var k = 0; k < ps.length; k++) html += '<p>' + App.txt(ps[k]) + '</p>';
      el.innerHTML = html;
      return el;
    }
    function addAt(i, before) {
      if (els[i] || i < 0 || i >= n) return;
      var el = makeChapter(i);
      els[i] = el;
      if (before) body.insertBefore(el, before); else body.appendChild(el);
      if (i < lo) lo = i;
      if (i > hi) hi = i;
    }

    function currentChapter() {
      var best = startCh;
      for (var i = lo; i <= hi; i++) {
        var el = els[i];
        if (!el) continue;
        var r = el.getBoundingClientRect();
        if (r.bottom > 96) { best = i; break; }
      }
      return best;
    }

    /* إزاحة أول فقرة تحت الشريط — بتتفق مع حدود الصفحات اللي القفزة بتنزل عليها */
    function charAtTop() {
      var barBottom = bar.getBoundingClientRect().bottom, fallback = -1;
      function cl(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
      var ch = currentChapter();
      for (var c = ch; c <= hi; c++) {
        var el = els[c];
        if (!el) continue;
        var c0 = d.chapters[c];
        var headLen = (c0.t && c0.t !== 'بدون عنوان') ? c0.t.length + 1 : 0;
        var hd = el.querySelector('.bk-h');
        if (hd) {
          var hr = hd.getBoundingClientRect();
          if (hr.top >= barBottom - 1) return idx.offs[c];
          if (hr.bottom > barBottom) fallback = idx.offs[c] + headLen * cl((barBottom - hr.top) / (hr.height || 1));
        }
        var ps2 = el.querySelectorAll('p'), acc2 = idx.offs[c] + headLen;
        for (var i2 = 0; i2 < ps2.length; i2++) {
          var r2 = ps2[i2].getBoundingClientRect();
          var pl2 = (c0.ps && c0.ps[i2] !== undefined) ? c0.ps[i2].length : (ps2[i2].textContent || '').length;
          if (r2.top >= barBottom - 1) return acc2;
          if (r2.bottom > barBottom) fallback = acc2 + cl((barBottom - r2.top) / (r2.height || 1)) * pl2;
          acc2 += pl2 + 1;
        }
      }
      return fallback >= 0 ? fallback : 0;
    }

    function paint() {
      var ch = currentChapter();
      var el = els[ch], frac = 0;
      if (el) {
        var r = el.getBoundingClientRect();
        var h = r.height || 1;
        frac = Math.max(0, Math.min(1, (96 - r.top) / h));
      }
      var pos = (idx.offs[ch] + frac * App.bookText(d.chapters[ch]).length) / idx.total;
      /* الشريط: عنوان الباب اللي هو فيه بس — مفيش عدّاد أبواب ولا نسبة */
      var ct = (d.chapters[ch].t || '').trim();
      barT.textContent = (ct && ct !== 'بدون عنوان') ? ct : d.title;
      curPage = pageOf(charAtTop());
      barP.textContent = 'صفحة ' + App.num(String(curPage)) + ' من ' + App.num(String(totalPages));
      return ch;
    }

    function anchorFix(anchorEl, topBefore) {
      if (!anchorEl) return;
      var topAfter = anchorEl.getBoundingClientRect().top;
      var d = topAfter - topBefore;
      if (d) view.scrollTop += d;
    }

    function fillDown() {
      var vh = view.clientHeight || window.innerHeight || 800;
      var guard = 0;
      while (hi < n - 1 && guard++ < 8) {
        var last = els[hi];
        if (!last) break;
        if (last.getBoundingClientRect().bottom > vh + 1400) break;
        addAt(hi + 1, null);
      }
    }

    function extend() {
      var vh = view.clientHeight || window.innerHeight || 800;
      var guard = 0;
      while (hi < n - 1 && guard++ < 6) {
        var last = els[hi];
        if (!last) break;
        if (last.getBoundingClientRect().bottom > vh + 1400) break;
        addAt(hi + 1, null);
      }
      if (Date.now() < bootUntil) { trim(); return; }
      guard = 0;
      while (lo > 0 && guard++ < 6) {
        var first = els[lo];
        if (!first) break;
        if (first.getBoundingClientRect().top < -900) break;
        var ch0 = currentChapter();
        var anchor = els[ch0];
        var top0 = anchor ? anchor.getBoundingClientRect().top : 0;
        addAt(lo - 1, first);
        anchorFix(anchor, top0);
      }
      trim();
    }

    function trim() {
      var ch = currentChapter();
      var anchor = els[ch];
      var top0 = anchor ? anchor.getBoundingClientRect().top : 0;
      var i, removed = false;
      for (i = lo; i < ch - 2 && i <= hi; i++) {
        if (!els[i]) continue;
        body.removeChild(els[i]);
        delete els[i];
        lo = i + 1;
        removed = true;
      }
      for (i = hi; i > ch + 3 && i >= lo; i--) {
        if (!els[i]) continue;
        body.removeChild(els[i]);
        delete els[i];
        hi = i - 1;
      }
      if (removed) anchorFix(anchor, top0);
    }

    var saveT = 0;
    function savePos(ch) {
      var now = Date.now();
      if (now - saveT < 500) return;
      saveT = now;
      var el = els[ch], off = 0;
      if (el) off = Math.max(0, 96 - el.getBoundingClientRect().top);
      App.store.set('bookPos.' + p.slug, { ch: ch, off: off });
    }

    var tickT = 0;
    var bootUntil = Date.now() + 500;
    function onScroll() {
      if (tickT) return;
      tickT = setTimeout(function () {
        tickT = 0;
        try { extend(); var ch = paint(); savePos(ch); } catch (e) {}
      }, 16);
    }
    view.addEventListener('scroll', onScroll, { passive: true });
    try { window.addEventListener('scroll', onScroll, { passive: true }); } catch (e) {}
    try { document.addEventListener('scroll', onScroll, { passive: true, capture: true }); } catch (e) {}
    App._bookScrollOff = function () {
      try { view.removeEventListener('scroll', onScroll); } catch (e) {}
      try { window.removeEventListener('scroll', onScroll); } catch (e) {}
      try { document.removeEventListener('scroll', onScroll, true); } catch (e) {}
    };

    /* بحث داخل الكتاب — بيدوّر في نص الكتاب نفسه، وبيوصل للفقرة */
    var findCache = {};
    findBtn.onclick = function () {
      var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
      inner.innerHTML = '<div class="section-title" style="margin-top:0">بحث في ' + App.esc(d.title) + '</div>' +
        '<input id="bfq" class="jmp-in" placeholder="كلمة أو أكتر" style="text-align:right;font-size:var(--fs-m);letter-spacing:0">' +
        '<div id="bfc" class="muted" style="margin:8px 4px 0;font-size:var(--fs-xs)"></div>' +
        '<div id="bfr" class="list" style="margin-top:8px"></div>';
      sh.classList.remove('hidden');
      var inp = inner.querySelector('#bfq'), res = inner.querySelector('#bfr'), cnt = inner.querySelector('#bfc');
      function normOf(i) {
        if (findCache[i]) return findCache[i];
        var ps = d.chapters[i].ps || [], out = [];
        for (var k = 0; k < ps.length; k++) out.push(App.norm(ps[k]));
        findCache[i] = out;
        return out;
      }
      function run() {
        res.innerHTML = ''; cnt.textContent = '';
        var q = App.norm(inp.value);
        if (!q || q.length < 2) return;
        var words = q.split(' ').filter(function (w) { return w.length > 1; });
        if (!words.length) words = [q];
        var hits = [], total = 0;
        for (var i = 0; i < n; i++) {
          var ns = normOf(i);
          for (var k = 0; k < ns.length; k++) {
            var ok = true;
            for (var w = 0; w < words.length; w++) if (ns[k].indexOf(words[w]) < 0) { ok = false; break; }
            if (!ok) continue;
            total++;
            if (hits.length < 30) hits.push({ ch: i, i: k });
          }
        }
        cnt.textContent = total ? (App.num(String(total)) + ' نتيجة' + (total > 30 ? ' — أول ٣٠' : '')) : 'لا نتائج';
        for (var h = 0; h < hits.length; h++) {
          (function (hit) {
            var c0 = d.chapters[hit.ch];
            var tt = (c0.t || '').trim();
            var snip = String((c0.ps || [])[hit.i] || '').slice(0, 110);
            res.appendChild(App.itemRow((tt && tt !== 'بدون عنوان') ? tt : d.title, snip, function () {
              var headLen = (c0.t && c0.t !== 'بدون عنوان') ? c0.t.length + 1 : 0;
              var at = headLen;
              for (var z = 0; z < hit.i; z++) at += (c0.ps[z] || '').length + 1;
              sh.classList.add('hidden');
              App.go('bookRead', { slug: p.slug, ch: hit.ch, at: at + 1 }, true);
            }, { icon: App.IC.search, compact: true }));
          })(hits[h]);
        }
        App.localize(res); App.localize(cnt);
      }
      var deb = 0;
      inp.oninput = function () { clearTimeout(deb); deb = setTimeout(run, 160); };
      try { inp.focus(); } catch (e) {}
    };

    /* الانتقال إلى صفحة: الضغط على رقم الصفحة في الشريط */
    function openJump() {
      var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
      inner.innerHTML = '<div class="section-title" style="margin-top:0">الانتقال إلى صفحة</div>' +
        '<div class="muted" style="margin:0 4px 10px;font-size:var(--fs-xs)">الكتاب ' + App.num(String(totalPages)) +
        ' صفحة · أنت في صفحة ' + App.num(String(curPage)) + '</div>' +
        '<input id="jmpIn" class="jmp-in" inputmode="numeric" placeholder="' + App.num(String(curPage)) + '">' +
        '<div class="row" style="margin-top:12px"><button class="btn" id="jmpGo">انتقال</button>' +
        '<button class="btn ghost" id="jmpX">إلغاء</button></div>' +
        '<div class="src" style="margin-top:12px"><b>ملاحظة:</b> الكتاب مستمر في التمرير، والصفحة هنا مقدار ثابت من النص ' +
        '(' + App.num(String(PAGE_CHARS)) + ' حرف) عشان رقمها ما يتغيّرش.</div>';
      sh.classList.remove('hidden');
      App.localize(inner);
      var inp = inner.querySelector('#jmpIn');
      function go() {
        var want = parseInt(App.unum(inp.value), 10);
        if (!want || want < 1) { App.toast('اكتب رقم صفحة من ١ إلى ' + App.num(String(totalPages))); return; }
        want = Math.min(totalPages, want);
        var charOff = pageStarts[want - 1];
        var ch2 = 0;
        for (var i = 0; i < n; i++) { if (idx.offs[i] <= charOff) ch2 = i; else break; }
        var rem = charOff - idx.offs[ch2];
        sh.classList.add('hidden');
        App.go('bookRead', { slug: p.slug, ch: ch2, at: rem }, true);
      }
      inner.querySelector('#jmpGo').onclick = go;
      inner.querySelector('#jmpX').onclick = function () { sh.classList.add('hidden'); };
      inp.onkeydown = function (e) { if (e.keyCode === 13) { e.preventDefault(); go(); } };
      try { inp.focus(); } catch (e2) {}
    }
    barP.onclick = openJump;

    /* القفزة بتنزل على الفقرة اللي فيها أول حرف من الصفحة */
    function alignToAt() {
      if (typeof p.at !== 'number' || !(p.at > 0)) return false;
      var el = els[startCh];
      if (!el) return false;
      var c0 = d.chapters[startCh];
      var head0 = (c0.t && c0.t !== 'بدون عنوان') ? c0.t.length + 1 : 0;
      var ps = el.querySelectorAll('p'), acc = head0, target = ps[0] || el;
      if (p.at <= head0) target = el;
      if (target !== el) for (var i = 0; i < ps.length; i++) {
        acc += (ps[i].textContent || '').length + 1;
        if (acc > p.at) { target = ps[i]; break; }
      }
      var vr0 = view.getBoundingClientRect();
      var tr0 = target.getBoundingClientRect();
      var bb = bar.getBoundingClientRect().bottom - vr0.top;
      if (!(bb > 0)) bb = bar.offsetHeight || 0;
      view.scrollTop = Math.max(0, view.scrollTop + (tr0.top - vr0.top) - bb - 10);
      return true;
    }

    /* أول ما يفتح: نرسم الفصل المطلوب ونكمّل تحته بس — من غير أي فصول فوقه،
       عشان الوقوف على الفصل يبقى هو أول حاجة على الشاشة */
    addAt(startCh, null);
    fillDown();
    function alignToStart() {
      var el = els[startCh];
      if (!el) { view.scrollTop = 0; return; }
      var vr = view.getBoundingClientRect();
      var er = el.getBoundingClientRect();
      /* الشريط اللاصق بيغطي أول سطور — بنقيس قاعه الحقيقي مش ارتفاعه بس،
         لأن فوقه مسافة الحاوية، فالنص لازم ينزل تحت القاع ده */
      var barBottom = bar.getBoundingClientRect().bottom - vr.top;
      if (!(barBottom > 0)) barBottom = bar.offsetHeight || 0;
      var delta = (er.top - vr.top) - barBottom - 10 + (restoreOff || 0);
      if (Math.abs(delta) < 2) return;
      view.scrollTop = Math.max(0, view.scrollTop + delta);
    }
    function firstAlign() { if (!alignToAt()) alignToStart(); }
    view.scrollTop = 0;
    firstAlign();
    paint();
    /* التخطيط والخطوط ممكن تتأخر لحظة: نعيد الضبط بعد أول فريم وبعد ١٥٠ مللي */
    try { requestAnimationFrame(firstAlign); } catch (e) {}
    setTimeout(firstAlign, 150);
    /* الخطوط والبيانات بتوصل بعد كده فبتزحزح النص — نعيد الضبط بعد ما تستقر */
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { firstAlign(); }); } catch (e) {}
    setTimeout(firstAlign, 700);
    setTimeout(firstAlign, 1600);
    App.store.set('bookPos.' + p.slug, { ch: startCh, off: restoreOff || 0 });

    v.appendChild(App.srcNote('نص الكتاب كما هو من المصدر، بدون تصرف. ' + (d.source || '') + ' — ' + (d.author || '')));
  });
};
