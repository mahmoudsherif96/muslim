/* ===== مسلم — مصحف مقسّم لصفحات + اختيار القارئ قبل السورة ===== */
App.defReciter = function () {
  var s = App.settings();
  if (!s.reciterObj) s.reciterObj = { id: 'maher', name: 'ماهر المعيقلي', rewaya: 'حفص عن عاصم', server: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/' };
  return s.reciterObj;
};

/* شريط القارئ أعلى قائمة السور */
App.reciterStrip = function (parent) {
  var r = App.defReciter();
  var d = App.el('div', 'card');
  d.style.padding = '10px 12px';
  d.innerHTML = '<div class="row"><div class="grow"><div class="muted" style="font-size:var(--fs-xs)">القارئ المختار</div>' +
    '<div style="font-size:var(--fs-s);color:var(--gold2);font-weight:600">' + App.esc(r.name) + '</div></div>' +
    '<button class="btn sm">تغيير</button></div>';
  d.onclick = function () { App.go('reciters', {}); };
  d.querySelector('button').onclick = function (e) { if (e && e.stopPropagation) e.stopPropagation(); App.go('reciters', {}); };
  parent.appendChild(d);
  return d;
};

App.screens.quran = function (v) {
  App.setTab('quran');
  App.title('القرآن الكريم', '');
  App.load('data/quran.json', function (d) {
    App.title('القرآن الكريم', App.num(String(App.countSurahs())) + ' سورة');
    App.reciterStrip(v);
    var bar = App.el('div', 'searchbar', '<span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="qsearch" placeholder="ابحث عن سورة أو رقم">');
    bar.style.marginTop = '10px';
    v.appendChild(bar);
    var list = App.el('div', App.listClass());
    v.appendChild(list);
    function draw() {
      var q = (App.$('qsearch').value || '').trim();
      list.innerHTML = '';
      var shown = 0;
      for (var i = 0; i < d.surahs.length; i++) {
        var s = d.surahs[i];
        if (q && s.name.indexOf(q) < 0 && String(s.n) !== q && App.num(String(s.n)) !== q) continue;
        if (shown++ > 130) break;
        (function (s) {
          list.appendChild(App.itemRow('سورة ' + s.name,
            (s.makkia ? 'مكية' : 'مدنية') + ' · ' + App.num(String(s.ayat.length)) + ' ' + App.ayahWord(s.ayat.length),
            function () { App.loadPages(function () { App.go('mushafPage', { p: App.pageOfSurah(s.n) }); }); }, { num: s.n }));
        })(s);
      }
      if (!shown) list.innerHTML = '<div class="empty">لا نتائج</div>';
    }
    App.$('qsearch').oninput = draw;
    draw();
    v.appendChild(App.srcNote('نص القرآن — مشروع تنزيل (tanzil.net) — المصحف العثماني. القارئ المختار يُستخدم في التلاوة.'));
  });
};

/* ---------------- صفحة المصحف ---------------- */
App.screens.surah = function (v, p) {
  App.setTab('quran');
  var s = App.settings();
  App.load('data/quran.json', function (d) {
    var surah = d.surahs[p.n - 1];
    App.title('سورة ' + surah.name, (surah.makkia ? 'مكية' : 'مدنية') + ' · ' + App.num(String(surah.ayat.length)) + ' ' + App.ayahWord(surah.ayat.length));
    var mode = s.readerMode || 'mushaf';

    /* تقسيم لصفحات حسب طول النص */
    var pages = [], cur = [], len = 0, budget = mode === 'mushaf' ? 420 : 640;
    for (var i = 0; i < surah.ayat.length; i++) {
      cur.push(i + 1); len += surah.ayat[i].length;
      if (len >= budget) { pages.push(cur); cur = []; len = 0; }
    }
    if (cur.length) pages.push(cur);
    if (!pages.length) pages = [[1]];

    var pageIdx = 0;
    if (p.ayah) {
      for (var k = 0; k < pages.length; k++) if (pages[k].indexOf(p.ayah) >= 0) { pageIdx = k; break; }
    }

    var scroller = App.el('div', 'ms-scroll');
    var holder = App.el('div', '');
    scroller.appendChild(holder);
    v.appendChild(scroller);

    function renderPage() {
      var nums = pages[pageIdx];
      var html = '<div class="ms-orn"><span>سورة ' + App.esc(surah.name) + '</span></div>';
      if (pageIdx === 0 && surah.basmala && surah.n !== 1) {
        html += '<div class="ms-basmala">' + App.esc(surah.basmala) + '</div><div class="ms-div"></div>';
      }
      html += '<div class="ms-text">';
      for (var i = 0; i < nums.length; i++) {
        var a = nums[i];
        html += '<span class="ayahspan" data-a="' + a + '">' + App.esc(surah.ayat[a - 1]) + '</span>' +
          '<span class="ayah-mark" data-a="' + a + '">' + App.num(a) + '</span> ';
      }
      html += '</div><div class="ms-foot">' + App.num(pageIdx + 1) + ' / ' + App.num(pages.length) +
        ' · سورة ' + App.esc(surah.name) + '</div>';
      holder.innerHTML = (mode === 'mushaf' ? '<div class="mushaf">' : '<div class="readpage">') + html + '</div>';
      App.localize(holder);
      var tx = holder.querySelector('.ms-text');
      if (tx) tx.onclick = onTap;
    }

    var selAyah = null;
    function onTap(e) {
      var t = e.target;
      while (t && t !== holder && !t.getAttribute('data-a')) t = t.parentNode;
      if (!t || !t.getAttribute('data-a')) return;
      var a = parseInt(t.getAttribute('data-a'), 10);
      var spans = holder.querySelectorAll('.ayahspan');
      for (var i = 0; i < spans.length; i++) spans[i].className = 'ayahspan';
      t.className = 'ayahspan hl';
      selAyah = a;
      openSheet(a);
    }

    function openSheet(a) {
      var sh = App.$('sheet');
      var inner = sh.querySelector('.sheet-inner');
      function paint(taf) {
        inner.innerHTML = '<div class="muted">سورة ' + App.esc(surah.name) + ' · آية ' + App.num(a) + '</div>' +
          '<div class="sheet-ayah" style="margin-top:10px">' + App.esc(surah.ayat[a - 1]) + '</div>' +
          '<div class="section-title" style="margin:12px 2px 6px">التفسير (الجلالين)</div>' +
          '<div class="sheet-taf">' + App.esc(taf || 'لا يوجد تفسير لهذه الآية في المصدر.') + '</div>' +
          '<div class="row" style="margin-top:14px"><button class="btn sm" id="shCopy">مشاركة</button>' +
          '<button class="btn sm ghost" id="shSave">حفظ الموضع</button>' +
          '<button class="btn sm ghost" id="shClose">إغلاق</button></div>';
        sh.classList.remove('hidden');
        App.localize(inner);
        inner.querySelector('#shCopy').onclick = function () { App.share(surah.ayat[a - 1] + '\n\n(سورة ' + surah.name + ': ' + a + ')'); };
        inner.querySelector('#shSave').onclick = function () {
          App.store.set('lastRead', { n: surah.n, name: surah.name, ayah: a, when: App.hijriLabel() });
          App.toast('تم حفظ موضع القراءة');
          sh.classList.add('hidden');
        };
        inner.querySelector('#shClose').onclick = function () { sh.classList.add('hidden'); };
      }
      paint('...');
      App.load('data/tafsir.json', function (t) {
        paint(App.tafsirOf(t, surah.n, a));
      });
    }

    /* شريط التحكم */
    /* شريط المشغل جوه الصفحة نفسها تحت الآيات */
    var bar = App.el('div', 'card');
    bar.id = 'ms-bar-inline';
    bar.style.cssText = 'margin-top:12px';
    var rec = App.defReciter();
    var rate = App.store.get('rate', 1) || 1;
    var loop = !!App.store.get('loop', false);
    bar.innerHTML =
      '<div class="row" style="justify-content:space-between;align-items:center">' +
        '<button class="pbtn main" id="msPlay">▶</button>' +
        '<button class="who" id="msWho" style="flex:1;margin:0 8px;display:flex;align-items:center;gap:6px;background:none;border:0;color:inherit;font:inherit;text-align:right;padding:4px;border-radius:var(--r-m);min-width:0">' +
          '<span style="font-size:var(--fs-m);opacity:.85">🎙</span>' +
          '<span style="flex:1;min-width:0">' +
            '<span style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + App.esc(rec.name) + '</span>' +
            '<small style="display:block;font-size:var(--fs-xs);opacity:.7;white-space:nowrap">اضغط للتغيير</small>' +
          '</span>' +
          '<span style="font-size:var(--fs-m);opacity:.8">⌄</span>' +
        '</button>' +
        '<button class="btn sm ghost" id="msPrev" style="padding:0 12px">‹</button>' +
        '<button class="btn sm ghost" id="msNext" style="padding:0 12px">›</button>' +
      '</div>' +
      '<div class="row" style="margin-top:10px;justify-content:space-between;align-items:center">' +
        '<button class="btn sm ghost" id="msRate">السرعة ' + App.num(String(rate)) + '×</button>' +
        '<button class="btn sm ' + (loop ? 'solid' : 'ghost') + '" id="msLoop">تكرار</button>' +
        '<button class="btn sm ghost" id="msTaf">التفسير</button>' +
        '<button class="mini" id="msMode">Aa</button>' +
      '</div>';
    v.appendChild(bar);
    function paintPlay() {
      var el = App.audio.el;
      bar.querySelector('#msPlay').textContent = (el && !el.paused && !el.ended) ? '❚❚' : '▶';
    }
    bar.querySelector('#msPlay').onclick = function () {
      var el = App.audio.el;
      if (el && el.src && !el.paused) { el.pause(); paintPlay(); return; }
      if (el && el.src && el.paused && App.audio.queue.length) { el.play(); paintPlay(); return; }
      App.playSurah(surah.n, surah.name);
      setTimeout(paintPlay, 600);
    };
    bar.querySelector('#msPrev').onclick = function () { if (surah.n > 1) App.go('surah', { n: surah.n - 1 }, true); };
    bar.querySelector('#msNext').onclick = function () { if (surah.n < 114) App.go('surah', { n: surah.n + 1 }, true); };
    bar.querySelector('#msRate').onclick = function () {
      var seq = [1, 1.25, 1.5, 0.75], i = seq.indexOf(rate);
      rate = seq[(i + 1) % seq.length];
      App.store.set('rate', rate);
      try { if (App.audio.el) App.audio.el.playbackRate = rate; } catch (e) {}
      this.textContent = 'السرعة ' + App.num(String(rate)) + '×';
    };
    bar.querySelector('#msLoop').onclick = function () {
      loop = !loop;
      App.store.set('loop', loop);
      try { if (App.audio.el) App.audio.el.loop = loop; } catch (e) {}
      this.className = 'btn sm ' + (loop ? 'solid' : 'ghost');
      App.toast(loop ? 'تكرار السورة مفعّل' : 'تكرار السورة متوقف');
    };
    try { if (App.audio.el) { App.audio.el.playbackRate = rate; App.audio.el.loop = loop; } } catch (e1) {}
    App.audio.onchange = function () { paintPlay(); };

    bar.querySelector('#msWho').onclick = function () { App.go('reciters', { n: surah.n }); };
    bar.querySelector('#msTaf').onclick = function () { openSheet(selAyah || pages[pageIdx][0]); };
    bar.querySelector('#msMode').onclick = function () {
      s.readerMode = (s.readerMode === 'mushaf' ? 'read' : 'mushaf');
      App.saveSettings();
      App.go('surah', { n: surah.n, ayah: pages[pageIdx][0] }, true);
    };

    /* تقليب الصفحات */
    var startX = 0, startY = 0;
    holder.addEventListener('touchstart', function (e) {
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, false);
    holder.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) < 55 || Math.abs(dy) > 60) return;
      if (dx > 0 && pageIdx > 0) { pageIdx--; renderPage(); }
      else if (dx < 0 && pageIdx < pages.length - 1) { pageIdx++; renderPage(); }
      App.$('view').scrollTop = 0;
    }, false);

    renderPage();
    v.appendChild(App.srcNote('نص القرآن — مشروع تنزيل (tanzil.net) — المصحف العثماني. اضغط على أي آية لعرض تفسيرها.'));
    App.pushWidget();
  });
};
