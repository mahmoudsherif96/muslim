/* ===== مسلم — قراءة المصحف صفحة صفحة (٦٠٤ صفحة، مصحف المدينة) ===== */
App.PAGES = null;
App.JUZ = null;

App.loadPages = function (cb) {
  if (App.PAGES) { if (cb) cb(); return; }
  App.load('data/pages.json', function (d) {
    App.PAGES = d.pages; App.JUZ = d.juz || [];
    if (cb) cb();
  });
};

/* أول صفحة تبدأ فيها السورة */
App.pageOfSurah = function (n) {
  if (!App.PAGES) return 1;
  /* الصفحة اللي فيها أول آية من السورة — السورة ممكن تبدأ في نص صفحة */
  var best = 1;
  for (var i = 0; i < App.PAGES.length; i++) {
    var st = App.PAGES[i];
    if (st[0] < n || (st[0] === n && st[1] <= 1)) best = i + 1; else break;
  }
  return best;
};

/* الجزء اللي فيه الصفحة */
App.juzOfPage = function (p) {
  if (!App.JUZ || !App.JUZ.length) return 1;
  var s = App.PAGES[p - 1], best = 1;
  for (var i = 0; i < App.JUZ.length; i++) {
    var j = App.JUZ[i];
    if (j[0] < s[0] || (j[0] === s[0] && j[1] <= s[1])) best = i + 1;
  }
  return best;
};

/* الصفحة اللي فيها آية معيّنة */
App.pageOfAyah = function (n, a) {
  if (!App.PAGES) return 1;
  var best = 1;
  for (var i = 0; i < App.PAGES.length; i++) {
    var st = App.PAGES[i];
    if (st[0] < n || (st[0] === n && st[1] <= a)) best = i + 1; else break;
  }
  return best;
};

App.getMark = function () { return App.store.get('mark', null); };
App.isMark = function (n, a) { var m = App.getMark(); return !!(m && m.n === n && m.a === a); };
App.setMark = function (n, a, name) {
  App.store.set('mark', { n: n, a: a, name: name, when: App.hijriLabel() });
};
App.clearMark = function () { App.store.set('mark', null); };

/* ---- العلامات المحفوظة: أكتر من وقفة واحدة ---- */
App.bookmarks = function () { var b = App.store.get('bookmarks', null); return (b && b.length) ? b : []; };
App.hasBookmark = function (n, a) {
  var b = App.bookmarks();
  for (var i = 0; i < b.length; i++) if (b[i].n === n && b[i].a === a) return i;
  return -1;
};
App.addBookmark = function (n, a, name) {
  if (App.hasBookmark(n, a) >= 0) return false;
  var b = App.bookmarks();
  b.unshift({ n: n, a: a, name: name || '', when: App.hijriLabel(), ts: Date.now() });
  if (b.length > 200) b = b.slice(0, 200);
  App.store.set('bookmarks', b);
  return true;
};
App.removeBookmark = function (n, a) {
  var i = App.hasBookmark(n, a);
  if (i < 0) return false;
  var b = App.bookmarks(); b.splice(i, 1);
  App.store.set('bookmarks', b);
  return true;
};

/* ---- بناء صفحة المصحف كنص HTML (يُستخدم في العرض وفي التحميل المسبق) ---- */
App.msCache = {};
App.msBuild = function (qd, pg) {
  if (App.msCache[pg]) return App.msCache[pg];
  var start = App.PAGES[pg - 1];
  var end = (pg < 604) ? App.PAGES[pg] : [115, 1];
  var surahName = qd.surahs[start[0] - 1].name;
  var juz = App.juzOfPage(pg);
  var h = '<div class="ms-top">الجزء ' + App.num(juz) + ' · سورة ' + App.esc(surahName) + '</div>';
  var spans = '', curS = start[0], curA = start[1], first = true, lastS = curS;
  while (curS < end[0] || (curS === end[0] && curA < end[1])) {
    var surah = qd.surahs[curS - 1];
    if (first && curS !== 1 && curS !== 9) {
      h += '<div class="ms-basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div><div class="ms-div"></div>';
    }
    if (!first && curA === 1) {
      spans += '<span class="ms-surahbar">سورة ' + App.esc(surah.name) + '</span>';
      if (curS !== 9) spans += '<span class="ms-basmala2">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>';
    }
    var txt = surah.ayat[curA - 1];
    if (!txt) { curS++; curA = 1; first = false; continue; }
    spans += '<span class="ayahspan" data-s="' + curS + '" data-a="' + curA + '">' + App.esc(txt) + '</span>' +
      '<span class="ayah-mark" data-s="' + curS + '" data-a="' + curA + '">' + App.num(String(curA)) + '</span> ';
    lastS = curS;
    first = false;
    curA++;
    if (curA > surah.ayat.length) { curS++; curA = 1; }
  }
  h += '<div class="ms-text" id="mstext">' + spans + '</div>';
  h += '<div class="ms-foot">صفحة ' + App.num(pg) + ' · سورة ' + App.esc(qd.surahs[lastS - 1].name) + '</div>';
  App.msCache[pg] = h;
  return h;
};

/* تحميل الصفحتين اللي حوالي الحالية في الخلفية — عشان التقليب ما يستناش */
App.msPreload = function (qd, pg) {
  var jobs = [pg + 1, pg - 1, pg + 2];
  setTimeout(function () {
    for (var i = 0; i < jobs.length; i++) {
      var n = jobs[i];
      if (n >= 1 && n <= 604) { try { App.msBuild(qd, n); } catch (e) {} }
    }
  }, 60);
};

/* ---- صورة الآية: بنرسمها على canvas ونشاركها كـ PNG ---- */
App.ayahImage = function (surahName, ayahNo, text, cb) {
  var W = 1080, H = 1350;
  var cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  var c = cv.getContext('2d');
  function wrap(t, maxW) {
    var words = String(t).split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t2 = cur ? cur + ' ' + words[i] : words[i];
      if (c.measureText(t2).width > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = t2;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function paint() {
    c.fillStyle = '#FAF6EE'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#C9A227'; c.lineWidth = 6; c.strokeRect(46, 46, W - 92, H - 92);
    c.globalAlpha = 0.5; c.lineWidth = 2; c.strokeRect(68, 68, W - 136, H - 136); c.globalAlpha = 1;
    c.textAlign = 'center';
    c.direction = 'rtl';
    var fs = 84, lines = [], maxW = W - 240;
    do {
      c.font = fs + 'px AmiriQuran, serif';
      lines = wrap(text, maxW);
      if (lines.length * fs * 1.9 <= H - 620) break;
      fs -= 4;
    } while (fs > 32);
    var lh = fs * 1.9, total = lines.length * lh;
    var groupH = total + 150;
    var top = (H - 190 - groupH) / 2 + 70;
    c.fillStyle = 'var(--g-900)';
    for (var i = 0; i < lines.length; i++) c.fillText(lines[i], W / 2, top + i * lh + fs);
    var base = top + total + 46;
    c.strokeStyle = '#C9A227'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(W / 2 - 90, base); c.lineTo(W / 2 + 90, base); c.stroke();
    c.fillStyle = '#8A6A2F';
    c.font = '36px Cairo, sans-serif';
    c.fillText('سورة ' + surahName + ' · آية ' + App.num(String(ayahNo)), W / 2, base + 66);
    /* اسم التطبيق: سطر صغير أنيق تحت الآية */
    c.fillStyle = '#C9A227';
    c.font = '600 30px Cairo, sans-serif';
    c.fillText('تطبيق مسلم', W / 2, H - 104);
    c.fillStyle = 'rgba(201,162,39,.45)';
    c.fillRect(W / 2 - 34, H - 84, 68, 2);
  }
  function go() {
    try { paint(); } catch (e) { if (cb) cb(null); return; }
    var url = '';
    try { url = cv.toDataURL('image/png'); } catch (e2) { url = ''; }
    if (cb) cb(url || null);
  }
  try {
    if (document.fonts && document.fonts.load) {
      document.fonts.load('64px AmiriQuran').then(function () { go(); }, function () { go(); });
      setTimeout(function () { if (!cv._done) { cv._done = 1; } }, 1200);
      return;
    }
  } catch (e3) {}
  go();
};

App.screens.bookmarks = function (v) {
  App.title('العلامات المحفوظة', 'آيات محفوظة للرجوع السريع');
  var b = App.bookmarks();
  if (!b.length) {
    v.appendChild(App.el('div', 'empty', 'مفيش علامات محفوظة. اضغط على آية في المصحف واختار «حفظ علامة».'));
    return;
  }
  var l = App.el('div', App.listClass());
  v.appendChild(l);
  for (var i = 0; i < b.length; i++) {
    (function (m, i) {
      var row = App.itemRow('سورة ' + (m.name || App.num(String(m.n))) + ' — آية ' + App.num(String(m.a)), m.when || '',
        function () {
          App.loadPages(function () { App.go('mushafPage', { p: App.pageOfAyah(m.n, m.a) }); });
        }, { icon: App.IC.bookmark });
      var del = document.createElement('button');
      del.className = 'btn sm ghost';
      del.textContent = 'حذف';
      del.style.marginRight = '6px';
      del.onclick = function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        App.removeBookmark(m.n, m.a);
        App.toast('اتشالت العلامة');
        App.render();
      };
      row.insertBefore(del, row.querySelector('.arrow'));
      l.appendChild(row);
    })(b[i], i);
  }
  v.appendChild(App.srcNote('العلامات محفوظة على الجهاز فقط، وآخر ٢٠٠ علامة.'));
};

App.screens.mushafPage = function (v, p) {
  App.setTab('quran');
  var pg = Math.max(1, Math.min(604, p && p.p ? p.p : 1));
  App.load('data/quran.json', function (qd) {
    App.loadPages(function () {
      var view = App.$('view') || document.body;
      App.title('المصحف', 'صفحة ' + App.num(String(pg)) + ' من ٦٠٤');
      App.store.set('lastPage', pg);

      var wrap = App.el('div', 'ms-wrap');
      var page = App.el('div', 'mushaf' + (memoOn ? ' memo' : ''));
      page.innerHTML = App.msBuild(qd, pg);
      wrap.appendChild(page);
      v.appendChild(wrap);

      var nav = App.el('div', 'row');
      nav.style.marginTop = '14px';
      var bPrev = App.el('button', 'btn sm' + (pg > 1 ? '' : ' ghost'), '‹ السابقة');
      var bNext = App.el('button', 'btn sm' + (pg < 604 ? '' : ' ghost'), 'التالية ›');
      var bJump = App.el('button', 'btn sm ghost', 'انتقال');
      var MODE_LBL = ['حفظ', 'آية آية', 'كلمة كلمة'];
      var mode = Number(App.store.get('memoMode', App.store.get('memo', false) ? 1 : 0)) || 0;
      if (mode < 0 || mode > 2) mode = 0;
      var memoOn = mode > 0;
      var bMemo = App.el('button', 'btn sm ' + (memoOn ? 'solid' : 'ghost'), MODE_LBL[mode]);
      bPrev.disabled = pg <= 1; bNext.disabled = pg >= 604;
      bJump.onclick = openJump;
      nav.appendChild(bNext); nav.appendChild(bJump); nav.appendChild(bMemo); nav.appendChild(bPrev);
      function applyMode() {
        memoOn = mode > 0;
        App.store.set('memoMode', mode);
        App.store.set('memo', memoOn);
        bMemo.className = 'btn sm ' + (memoOn ? 'solid' : 'ghost');
        bMemo.textContent = MODE_LBL[mode];
        var cur = wrap.querySelector('.mushaf');
        if (cur) {
          cur.className = 'mushaf' + (memoOn ? ' memo' : '') + (mode === 2 ? ' memo-w' : '');
          if (mode === 2) splitWords(cur);
        }
        if (tasmiBar) tasmiBar.style.display = memoOn ? '' : 'none';
        if (mode === 0) App.toast('وضع الحفظ متوقف');
        else if (mode === 1) App.toast('آية آية: اضغط على الآية عشان تظهر');
        else App.toast('كلمة كلمة: اضغط على الكلمة عشان تظهر');
      }
      function splitWords(pageEl) {
        var ayahs = pageEl.querySelectorAll('.ayahspan');
        for (var i = 0; i < ayahs.length; i++) {
          var a = ayahs[i];
          if (a.getAttribute('data-split') === '1') continue;
          var words = (a.textContent || '').split(/\s+/).filter(function (w) { return w; });
          var h2 = '';
          for (var j = 0; j < words.length; j++) h2 += '<span class="w">' + App.esc(words[j]) + '</span> ';
          a.innerHTML = h2;
          a.setAttribute('data-split', '1');
        }
      }
      bMemo.onclick = function () {
        mode = (mode + 1) % 3;
        applyMode();
      };

      v.appendChild(nav);

      /* ---- شريط التسميع: عدد اللي سمّعته والأخطاء، ومحفوظ لكل صفحة ---- */
      var tasmiAll = App.store.get('tasmi', {}) || {};
      var tKey = 'p' + pg;
      if (!tasmiAll[tKey]) tasmiAll[tKey] = { ok: 0, bad: 0 };
      var tasmiBar = App.el('div', 'card');
      tasmiBar.style.cssText = 'margin-top:10px;display:' + (memoOn ? '' : 'none');
      var tInfo = App.el('div', 'muted', '');
      tInfo.style.cssText = 'font-size:var(--fs-s);line-height:1.9';
      var tRow = App.el('div', 'row');
      tRow.style.marginTop = '8px';
      var bOk = App.el('button', 'btn sm solid', 'سمّعت');
      var bBad = App.el('button', 'btn sm ghost', 'غلطت');
      var bReset2 = App.el('button', 'btn sm ghost', 'تصفير');
      tRow.appendChild(bOk); tRow.appendChild(bBad); tRow.appendChild(bReset2);
      tasmiBar.appendChild(tInfo); tasmiBar.appendChild(tRow);
      v.appendChild(tasmiBar);
      function paintTasmi() {
        var t = tasmiAll[tKey];
        tInfo.innerHTML = 'في الصفحة دي: سمّعت <b class="gold">' + App.num(String(t.ok)) + '</b> · أخطاء <b class="gold">' + App.num(String(t.bad)) + '</b>';
        App.store.set('tasmi', tasmiAll);
      }
      bOk.onclick = function () {
        var ayahs = wrap.querySelectorAll('.ayahspan');
        for (var i = 0; i < ayahs.length; i++) {
          if (ayahs[i].className.indexOf('rv') < 0) {
            ayahs[i].className += ' rv';
            var ws = ayahs[i].querySelectorAll('.w');
            for (var j = 0; j < ws.length; j++) if (ws[j].className.indexOf('rv') < 0) ws[j].className += ' rv';
            break;
          }
        }
        tasmiAll[tKey].ok++;
        paintTasmi();
        App.vibrate(10);
      };
      bBad.onclick = function () { tasmiAll[tKey].bad++; paintTasmi(); App.vibrate(18); };
      bReset2.onclick = function () { tasmiAll[tKey] = { ok: 0, bad: 0 }; paintTasmi(); };
      paintTasmi();
      /* نطبّق وضع الحفظ المحفوظ على الصفحة أول ما تفتح */
      if (mode > 0) applyMode();

      v.appendChild(App.srcNote('نص القرآن منقول حرفيًا من مصحف تنزيل (tanzil.net) — المصحف العثماني. تقسيم الصفحات (٦٠٤) هو تقسيم مصحف المدينة، والنص نفسه زي ما هو من غير أي تغيير.'));

      /* ---- الانتقال إلى صفحة / جزء / سورة ---- */
      function openJump() {
        var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
        var juzOpts = '', surOpts = '', i;
        for (i = 0; i < (App.JUZ || []).length; i++) {
          juzOpts += '<option value="' + App.pageOfAyah(App.JUZ[i][0], App.JUZ[i][1]) + '">الجزء ' + App.num(String(i + 1)) + '</option>';
        }
        for (i = 0; i < qd.surahs.length; i++) {
          surOpts += '<option value="' + App.pageOfSurah(i + 1) + '">' + App.num(String(i + 1)) + ' · ' + App.esc(qd.surahs[i].name) + '</option>';
        }
        inner.innerHTML = '<div class="section-title" style="margin-top:0">الانتقال إلى</div>' +
          '<div class="muted" style="margin:0 4px 10px;font-size:var(--fs-xs)">أنت في صفحة ' + App.num(String(pg)) + ' من ٦٠٤</div>' +
          '<div class="muted" style="margin:2px 4px 6px">رقم الصفحة (١ – ٦٠٤)</div>' +
          '<input id="jmpPg" class="jmp-in" inputmode="numeric" placeholder="">' +
          '<div class="row" style="margin-top:10px"><button class="btn sm" id="jmpGo">اذهب للصفحة</button></div>' +
          '<div class="muted" style="margin:14px 4px 6px">أو بالجزء</div>' +
          '<select id="jmpJuz" class="sel"><option value="">اختر الجزء</option>' + juzOpts + '</select>' +
          '<div class="muted" style="margin:14px 4px 6px">أو بالسورة</div>' +
          '<select id="jmpSur" class="sel"><option value="">اختر السورة</option>' + surOpts + '</select>' +
          '<div class="row" style="margin-top:14px"><button class="btn ghost" id="jmpX">إغلاق</button></div>' +
          '<div class="src" style="margin-top:12px"><b>المصدر:</b> تقسيم ٦٠٤ صفحة و٣٠ جزءًا هو تقسيم مصحف المدينة، والنص من تنزيل (tanzil.net).</div>';
        sh.classList.remove('hidden');
        App.localize(inner);
        function jumpTo(p2) {
          p2 = Math.max(1, Math.min(604, p2 | 0));
          sh.classList.add('hidden');
          if (p2 !== pg) App.go('mushafPage', { p: p2 }, true);
        }
        inner.querySelector('#jmpGo').onclick = function () {
          var want = parseInt(App.unum(inner.querySelector('#jmpPg').value), 10);
          if (!want || want < 1) { App.toast('اكتب رقم صفحة من ١ إلى ٦٠٤'); return; }
          jumpTo(want);
        };
        inner.querySelector('#jmpJuz').onchange = function () { if (this.value) jumpTo(parseInt(this.value, 10)); };
        inner.querySelector('#jmpSur').onchange = function () { if (this.value) jumpTo(parseInt(this.value, 10)); };
        inner.querySelector('#jmpX').onclick = function () { sh.classList.add('hidden'); };
      }

      /* ---- التقليب: الصفحة الجديدة تدخل من ناحية اتجاه التقليب والقديمة تخرج ---- */
      var animating = false, lastTurn = 0, pending = 0, pendingDir = 0;

      function setButtons(n) {
        bPrev.disabled = n <= 1; bNext.disabled = n >= 604;
        bPrev.className = 'btn sm' + (n > 1 ? '' : ' ghost');
        bNext.className = 'btn sm' + (n < 604 ? '' : ' ghost');
      }

      function turn(dir) {
        var now = Date.now();
        /* دبل تاتش حقيقي (أقل من ١٢٠ مللي) = تقليبة واحدة؛ غير كده كل ضغطة بتتحسب */
        if (now - lastTurn < 120) return;
        if (animating) { if (pending < 6) { pending++; pendingDir = dir; } return; }
        var target = pg + dir;
        if (target < 1 || target > 604) return;
        lastTurn = now;
        animating = true;

        /* العنوان ورقم الصفحة بيتحدثوا في نفس لحظة بداية الحركة، والصفحة بتبدأ من فوق */
        App.title('المصحف', 'صفحة ' + App.num(String(target)) + ' من ٦٠٤');
        try { view.scrollTop = 0; } catch (e) {}
        try { window.scrollTo(0, 0); } catch (e2) {}

        var incoming = App.el('div', 'mushaf ms-in' + (memoOn ? ' memo' : ''));
        incoming.innerHTML = App.msBuild(qd, target);
        incoming.style.transform = 'translateX(' + (dir > 0 ? '-100%' : '100%') + ')';
        wrap.appendChild(incoming);
        var outgoing = page;

        void incoming.offsetWidth;
        incoming.style.transition = 'transform .26s cubic-bezier(.22,.61,.36,1)';
        outgoing.style.transition = 'transform .26s cubic-bezier(.22,.61,.36,1)';
        incoming.style.transform = 'translateX(0)';
        outgoing.style.transform = 'translateX(' + (dir > 0 ? '100%' : '-100%') + '%)';

        function settle() {
          incoming.style.transition = ''; incoming.style.transform = ''; incoming.className = 'mushaf' + (memoOn ? ' memo' : '');
          if (outgoing.parentNode) outgoing.parentNode.removeChild(outgoing);
          page = incoming;
          pg = target;
          App.store.set('lastPage', pg);
          setButtons(pg);
          bindAyah(page);
          animating = false;
          App.msPreload(qd, pg);
          if (pending > 0) { pending--; lastTurn = 0; turn(pendingDir); }
        }
        setTimeout(settle, 280);
      }

      bPrev.onclick = function () { turn(-1); };
      bNext.onclick = function () { turn(1); };

      /* سحب بالإصبع: لليسار = الصفحة اللي بعدها (اتجاه المصحف) */
      var tx = 0, ty = 0, tracking = false;
      wrap.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches.length) return;
        tx = e.touches[0].clientX; ty = e.touches[0].clientY; tracking = true;
      }, { passive: true });
      wrap.addEventListener('touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var t = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : null;
        if (!t) return;
        var dx = t.clientX - tx, dy = t.clientY - ty;
        if (Math.abs(dx) < 45 || Math.abs(dy) > Math.abs(dx)) return;
        turn(dx < 0 ? 1 : -1);
      }, { passive: true });

      /* الضغط على آية يفتح تفسيرها */
      function bindAyah(pageEl) {
        var textEl = pageEl.querySelector('#mstext');
        if (!textEl) return;
        textEl.onclick = function (e) {
          /* وضع «كلمة كلمة»: الضغط على كلمة مخفية يظهرها هي بس، ما يفتحش التفسير */
          var raw = e.target;
          if (memoOn && raw && raw.className && /(^|\s)w(\s|$)/.test(raw.className) && raw.className.indexOf('rv') < 0) {
            raw.className += ' rv';
            return;
          }
          var t = e.target;
          while (t && t !== textEl && !t.getAttribute('data-a')) t = t.parentNode;
          if (!t || t === textEl) return;
          if (memoOn && t.className && t.className.indexOf('w') >= 0 && t.className.indexOf('rv') < 0) { t.className += ' rv'; return; }
          if (memoOn && t.className.indexOf('rv') < 0) {
            t.className += ' rv';
            var ws2 = t.querySelectorAll ? t.querySelectorAll('.w') : [];
            for (var wi = 0; wi < ws2.length; wi++) if (ws2[wi].className.indexOf('rv') < 0) ws2[wi].className += ' rv';
            return;
          }
          var sn = parseInt(t.getAttribute('data-s'), 10), an = parseInt(t.getAttribute('data-a'), 10);
          var surah = qd.surahs[sn - 1], ay = surah.ayat[an - 1];
          var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
          function paint(taf) {
            inner.innerHTML = '<div class="muted">سورة ' + App.esc(surah.name) + ' · آية ' + App.num(an) + '</div>' +
              '<div class="sheet-ayah" style="margin-top:10px">' + App.esc(ay) + '</div>' +
              '<div class="section-title" style="margin:10px 2px 6px">التفسير (الجلالين)</div>' +
              '<div class="sheet-taf">' + App.esc(taf || 'لا يوجد تفسير لهذه الآية في المصدر.') + '</div>' +
              '<div class="row" style="margin-top:14px">' +
              '<button class="btn sm" id="shPlay">▶ تلاوة الآية</button>' +
              '<button class="btn sm ghost" id="shCopy">مشاركة</button>' +
              '<button class="btn sm ghost" id="shMark">' + (App.isMark(sn, an) ? 'إزالة الوقفة' : 'أوقف هنا') + '</button>' +
              '<button class="btn sm ghost" id="shBm">' + (App.hasBookmark(sn, an) >= 0 ? 'محفوظة ✓' : 'حفظ علامة') + '</button>' +
              '<button class="btn sm ghost" id="shImg">مشاركة كصورة</button></div>' +
              '<div class="src" style="margin-top:12px"><b>المصدر:</b> نص القرآن (تنزيل) — التفسير: الجلالين.</div>';
            sh.classList.remove('hidden');
            App.localize(inner);
            inner.querySelector('#shCopy').onclick = function () { App.share(ay + '\n\n(سورة ' + surah.name + ' — آية ' + an + ')'); };
            inner.querySelector('#shMark').onclick = function () {
              if (App.isMark(sn, an)) { App.clearMark(); App.toast('تمت إزالة الوقفة'); }
              else { App.setMark(sn, an, surah.name); App.toast('تم تحديد الوقفة: ' + surah.name + ' — آية ' + App.num(String(an))); }
              sh.classList.add('hidden');
              App.render();
            };
            inner.querySelector('#shPlay').onclick = function () { sh.classList.add('hidden'); App.go('reciters', { n: sn }); };
            inner.querySelector('#shImg').onclick = function () {
              App.ayahImage(surah.name, an, ay, function (url) {
                if (!url) { App.toast('تعذر تجهيز الصورة'); return; }
                try { if (window.Android && Android.shareImage) { Android.shareImage(url); return; } } catch (e) {}
                App.share(ay + '\n\n(سورة ' + surah.name + ' — آية ' + an + ')');
              });
            };
            inner.querySelector('#shBm').onclick = function () {
              if (App.hasBookmark(sn, an) >= 0) { App.removeBookmark(sn, an); App.toast('اتشالت العلامة'); }
              else { App.addBookmark(sn, an, surah.name); App.toast('اتحفظت العلامة: ' + surah.name + ' — آية ' + App.num(String(an))); }
              sh.classList.add('hidden');
              App.render();
            };
          }
          paint('...');
          App.load('data/tafsir.json', function (t) {
            var tf = t.tafsir;
            paint(App.tafsirOf(t, sn, an));
          });
        };
      }

      bindAyah(page);
      App.msPreload(qd, pg);
    });
  });
};
