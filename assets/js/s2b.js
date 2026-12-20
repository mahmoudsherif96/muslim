/* ===== مسلم — كتالوج القراء وتحميل المصحف كامل ===== */
App.DLM = { queue: [], running: false, cur: null, rec: null, onProgress: null, onDone: null, cancelled: false };

App.hasIn = function (sub, name) {
  try { if (window.Android && Android.hasFile) return Android.hasFile(sub + '/' + name); } catch (e) {}
  return false;
};
App.countIn = function (sub) {
  try { if (window.Android && Android.countFiles) return Android.countFiles(sub); } catch (e) {}
  return 0;
};
App.sizeIn = function (sub) {
  try { if (window.Android && Android.totalSize) return Android.totalSize(sub); } catch (e) {}
  return 0;
};

window.__dlcb = function (id, status, pct, done, total) {
  var d = App.DLM;
  if (!d.cur || d.cur.id !== id) return;
  if (status === 'progress') {
    if (d.onProgress) d.onProgress(d.cur.index, pct, done, total, 'progress');
  } else if (status === 'done') {
    if (d.onProgress) d.onProgress(d.cur.index, 100, done, total, 'done');
    d.cur = null;
    setTimeout(App.DLM.next, 40);
  } else if (status === 'cancel') {
    d.running = false; d.queue = []; d.cur = null;
    if (d.onProgress) d.onProgress(-1, 0, 0, 0, 'cancel');
  } else {
    if (d.onProgress) d.onProgress(d.cur.index, 0, 0, 0, 'error');
    d.cur = null;
    setTimeout(App.DLM.next, 120);
  }
};

App.DLM.next = function () {
  var d = App.DLM;
  if (!d.running || d.cancelled) { d.running = false; return; }
  if (!d.queue.length) {
    d.running = false;
    if (d.onDone) d.onDone();
    return;
  }
  var item = d.queue.shift();
  d.cur = item;
  var started = false;
  try {
    if (window.Android && Android.downloadTo) {
      Android.downloadTo(item.url, item.sub, item.name, item.id, '__dlcb');
      started = true;
    }
  } catch (e) {
    try { App.diagAdd && App.diagAdd('download', e); } catch (e2) {}
  }
  if (started) return;
  /* مفيش جسر تحميل أو وقع: نقول للمستخدم الحقيقة فورًا بدل ما يفضل مستني */
  d.running = false;
  d.lastError = 'تعذر بدء التحميل على هذا الجهاز';
  if (d.onProgress) d.onProgress(item.index, 0, 0, 0, 'error');
};

App.DLM.start = function (rec, list, onProgress, onDone) {
  var d = App.DLM;
  d.rec = rec; d.queue = list; d.onProgress = onProgress; d.onDone = onDone;
  d.running = true; d.cancelled = false;
  d.next();
};
App.DLM.cancel = function () {
  var d = App.DLM;
  d.cancelled = true;
  d.queue = [];
  if (d.cur) {
    try { if (window.Android && Android.cancelDownload) Android.cancelDownload(d.cur.id); } catch (e) {}
    d.cur = null;
  }
  d.running = false;
};

App.recFolder = function (rec) { return 'q_' + rec.id; };

/* ---------------- البثّ المباشر ---------------- */
App.FEATURED_TOKENS = ['العفاسي', 'عبدالباسط|عبد الباسط', 'المنشاوي', 'الحصري', 'السديس', 'الشريم',
  'المعيقلي', 'ياسر الدوسري|الدوسري', 'سعد الغامدي|الغامدي', 'العجمي'];

App.featuredOf = function (list) {
  var out = [];
  for (var t = 0; t < App.FEATURED_TOKENS.length; t++) {
    for (var i = 0; i < list.length; i++) {
      var alts = App.FEATURED_TOKENS[t].split('|');
      var hit = false;
      for (var a = 0; a < alts.length && !hit; a++) if (list[i].name.indexOf(alts[a]) >= 0) hit = true;
      if (hit && !list[i]._feat) {
        list[i]._feat = true;
        list[i]._i = i;
        out.push(list[i]);
        break;
      }
    }
  }
  return out;
};

App.streamUrl = function (rec, n) { return rec.server + App.pad3(n) + '.mp3'; };

App.stream = function (rec, n) {
  var qd = App.state.data['data/quran.json'];
  var nm = qd && qd.surahs[n - 1] ? qd.surahs[n - 1].name : String(n);
  var st = App.settings();
  st.lastSurah = n;
  App.saveSettings();
  var urls = App.surahUrls(rec, n);
  var q = App.quality();
  App.audio.play(urls, 0, 'سورة ' + nm + ' — ' + rec.name);
  App.showPlayer('سورة ' + nm + ' — ' + rec.name, 'بثّ مباشر · ' + App.num(String(q)) + ' ك.بت/ث');
  App.toast('جارٍ البثّ: سورة ' + nm);
};

/* الحجم الحقيقي قبل التحميل */
App.remoteSize = function (url, cb) {
  try {
    if (window.Android && Android.sizeOf) {
      App._szq = App._szq || {};
      App._szq[url] = cb;
      Android.sizeOf(url, '__szcb');
      setTimeout(function () {
        if (App._szq && App._szq[url]) { var f = App._szq[url]; delete App._szq[url]; f(-1); }
      }, 12000);
      return;
    }
  } catch (e) {}
  cb(-1);
};
window.__szcb = function (url, bytes) {
  var f = App._szq && App._szq[url];
  if (f) { delete App._szq[url]; f(bytes); }
};

App.mb = function (bytes) {
  if (bytes === 0) return '٠ م.ب';
  if (!bytes || bytes < 0) return '—';
  var mb = bytes / 1048576;
  return App.num(mb >= 10 ? String(Math.round(mb)) : mb.toFixed(1)) + ' م.ب';
};

/* ---------------- قائمة القراء ---------------- */
App.screens.reciters = function (v, p) {
  App.title('القرّاء', 'بثّ وتحميل');
  var surahN = p.n || null;
  function retryCard() {
    v.innerHTML = '';
    var c = App.el('div', 'card');
    c.innerHTML = '<div style="font-size:var(--fs-s);line-height:1.9">تعذر تحميل قائمة القرّاء الآن.</div>' +
      '<div class="muted" style="margin-top:6px;line-height:1.8">اتأكد من الاتصال وحاول تاني — التطبيق نفسه شغال بدون إنترنت، الناقص هو قائمة القرّاء بس.</div>';
    var b = App.el('button', 'btn solid', 'إعادة المحاولة');
    b.style.marginTop = '10px';
    b.onclick = function () { App.state.data['data/reciters.json'] = null; App.render(); };
    c.appendChild(b);
    v.appendChild(c);
    v.appendChild(App.srcNote('قائمة القرّاء من mp3quran.net.'));
  }
  App.load('data/reciters.json', function (rd) {
    var qd = App.state.data['data/quran.json'];
    function draw() {
      try { drawInner(); } catch (e) { try { App.diagAdd && App.diagAdd('reciters', e); } catch (e2) {} retryCard(); }
    }
    function drawInner() {
      v.innerHTML = '';
      var feat = App.featuredOf(rd.reciters);

      if (surahN && qd) {
        var head = App.el('div', 'card');
        head.innerHTML = '<div class="muted">السورة المختارة للتلاوة</div>' +
          '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:600;margin-top:2px">سورة ' +
          App.esc(qd.surahs[surahN - 1].name) + '</div>';
        v.appendChild(head);
      }

      /* البثّ المباشر */
      v.appendChild(App.el('div', 'section-title', 'بثّ مباشر — بدون تحميل'));
      var note = App.el('div', 'card');
      note.innerHTML = '<div class="muted" style="line-height:1.9">' + App.num(String(feat.length)) +
        ' قارئًا يُشغَّلون فورًا بالبث عند توفر اتصال بالإنترنت، دون استخدام مساحة على الجهاز. التحميل اختياري.</div>';
      v.appendChild(note);
      var flist = App.el('div', App.listClass());
      v.appendChild(flist);
      for (var f = 0; f < feat.length; f++) {
        (function (r) {
          var cnt = 0;
          try { cnt = App.countIn(App.recFolder(r)); } catch (e) { cnt = 0; }
          var row = App.el('div', 'item');
          row.innerHTML = '<div class="num">' + App.IC.quran + '</div>' +
            '<div class="grow"><div class="t ellipsis">' + App.esc(r.name) + '</div>' +
            '<div class="s ellipsis">' + App.esc(r.rewaya) + (cnt > 0 ? ' · محمّل' : '') + '</div></div>' +
            '<button class="badge ok" data-play="1" style="border:0;background:rgba(96,180,140,.18)">▶ بثّ</button>' +
            '<button class="badge" data-open="1" style="margin-inline-start:6px">تحميل</button>';
          var btn = row.querySelector('[data-play]');
          btn.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            var n = surahN || App.settings().lastSurah || 1;
            App.stream(r, n);
          };
          var ob = row.querySelector('[data-open]');
          ob.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            App.go('reciter', { i: r._i, n: surahN });
          };
          /* اختيار القارئ بالضغط على اسمه */
          row.onclick = function () {
            var st = App.settings();
            st.reciterObj = { id: r.id, name: r.name, rewaya: r.rewaya, server: r.server };
            App.saveSettings();
            App.toast('القارئ: ' + r.name);
            if (surahN) { App.go('surah', { n: surahN }, true); return; }
            App.go('quran', {}, true);
          };
          flist.appendChild(row);
        })(feat[f]);
      }

      /* كل القراء */
      v.appendChild(App.el('div', 'section-title', 'كل القرّاء — تحميل عند الطلب'));
      var bar = App.el('div', 'searchbar', '<span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="recq" placeholder="ابحث باسم القارئ">');
      v.appendChild(bar);
      var info = App.el('div', 'muted', '');
      info.style.margin = '0 4px 10px';
      info.textContent = App.num(String(rd.reciters.length)) + ' قارئًا — لا يوجد تحميل تلقائي، ولا تُستخدم أي مساحة إلا عند طلب سورة.';
      v.appendChild(info);
      var list = App.el('div', App.listClass());
      v.appendChild(list);

      for (var i = 0; i < rd.reciters.length; i++) {
        (function (r, idx) {
          var cnt = App.countSurahs(r);
          var state = cnt >= 114 ? 'محمّل' : (cnt > 0 ? 'محمّل ' + App.num(String(cnt)) + '/١١٤' : 'حمّل');
          var row = App.el('div', 'item');
          row.innerHTML = '<div class="num">' + App.IC.quran + '</div>' +
            '<div class="grow"><div class="t ellipsis">' + App.esc(r.name) + '</div>' +
            '<div class="s ellipsis">' + App.esc(r.rewaya) + ' · حوالي ' + App.num(String(r.mb)) + ' م.ب كامل</div></div>' +
            '<button class="badge ok" data-play="1" style="border:0;background:rgba(96,180,140,.18)">▶ بثّ</button>' +
            '<button class="badge" data-open="1" style="margin-inline-start:6px">تحميل</button>' +
            '<div class="badge' + (cnt > 0 ? ' ok' : '') + '" style="margin-inline-start:6px">' + state + '</div>';
          var btn = row.querySelector('[data-play]');
          btn.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            App.stream(r, surahN || App.settings().lastSurah || 1);
          };
          var openBtn = row.querySelector('[data-open]');
          openBtn.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            App.go('reciter', { i: idx, n: surahN });
          };
          /* الضغط على القارئ نفسه = اختياره، ويرجع لشاشة القرآن بالاسم الجديد */
          row.onclick = function () {
            var st = App.settings();
            st.reciterObj = { id: r.id, name: r.name, rewaya: r.rewaya, server: r.server };
            App.saveSettings();
            App.toast('القارئ: ' + r.name);
            if (surahN) { App.go('surah', { n: surahN }, true); return; }
            App.go('quran', {}, true);
          };
          list.appendChild(row);
        })(rd.reciters[i], i);
      }

      App.$('recq').oninput = function () {
        var q = this.value.trim();
        var items = list.querySelectorAll('.item');
        for (var k = 0; k < items.length; k++) {
          var t = items[k].querySelector('.t').textContent;
          items[k].style.display = (!q || t.indexOf(q) >= 0) ? '' : 'none';
        }
      };
      v.appendChild(App.srcNote('التلاوات من mp3quran.net (رواية حفص عن عاصم). البثّ يحتاج إنترنت، والتحميل يعمل بعده بدون إنترنت.'));
    }
    if (!qd) App.load('data/quran.json', function () { draw(); }, function () { draw(); });
    else draw();
  }, retryCard);
};

/* ---------------- صفحة قارئ ---------------- */
App.screens.reciter = function (v, p) {
  App.load('data/reciters.json', function (rd) {
    var rec = (rd && rd.reciters) ? rd.reciters[p.i] : null;
    if (!rec) {
      v.innerHTML = '';
      var c = App.el('div', 'card');
      c.innerHTML = '<div style="font-size:var(--fs-s);line-height:1.9">تعذر فتح بيانات القارئ.</div>' +
        '<div class="muted" style="margin-top:6px">حاول تاني، أو ارجع لقائمة القرّاء.</div>';
      var b = App.el('button', 'btn solid', 'إعادة المحاولة');
      b.style.marginTop = '10px';
      b.onclick = function () { App.state.data['data/reciters.json'] = null; App.render(); };
      c.appendChild(b);
      v.appendChild(c);
      return;
    }
    App.title(rec.name, rec.rewaya);
    var sub = App.recFolder(rec);
    var featured = !!rec._feat || App.FEATURED_TOKENS.some(function (t) {
      return t.split('|').some(function (a) { return rec.name.indexOf(a) >= 0; });
    });
    var qd = App.state.data['data/quran.json'];
    var mode = 'stream';
    if (!qd) { App.load('data/quran.json', function () { qd = App.state.data['data/quran.json']; refresh(); }); }

    var head = App.el('div', 'card');
    v.appendChild(head);
    var bar = App.el('div', 'progress');
    bar.style.marginTop = '10px';
    bar.innerHTML = '<i id="rcBar" style="width:0%"></i>';
    var st = App.el('div', 'muted');
    st.style.marginTop = '6px';

    /* اختيار الجودة (٦٤ افتراضي / ١٢٨) — متاح للقراء اللي عندهم نسخة على islamic.network */
    var qRow = App.el('div', 'row');
    qRow.style.cssText = 'margin-top:10px;gap:8px;align-items:center';
    App.loadEditions(function () {
      if (App.editionOf(rec)) {
        [64, 128].forEach(function (qv) {
          var b = App.el('button', 'btn sm ' + (App.quality() === qv ? 'solid' : 'ghost'), App.num(String(qv)) + ' ك.بت/ث');
          b.onclick = function () { App.setQuality(qv); refresh(); };
          qRow.appendChild(b);
        });
        var note = App.el('div', 'muted');
        note.style.cssText = 'font-size:var(--fs-xs);margin-inline-start:6px';
        note.textContent = 'الحجم أقل من نص نسخة المصدر';
        qRow.appendChild(note);
      } else {
        var n2 = App.el('div', 'muted');
        n2.style.cssText = 'font-size:var(--fs-xs)';
        n2.textContent = 'جودة المصدر (لا تتوفر نسخة ٦٤ ك.بت/ث لهذا القارئ على islamic.network)';
        qRow.appendChild(n2);
      }
    });
    head.appendChild(qRow);

    var modeRow = App.el('div', 'row');
    modeRow.style.marginTop = '10px';
    var bStream = App.el('button', 'btn sm solid', '▶ بثّ مباشر');
    var bDl = App.el('button', 'btn sm ghost', 'تحميل');
    modeRow.appendChild(bStream); modeRow.appendChild(bDl);
    head.appendChild(modeRow);

    var row = App.el('div', 'row');
    row.style.marginTop = '10px';
    var bAll = App.el('button', 'btn sm ghost', 'تحميل المصحف كامل');
    var bCancel = App.el('button', 'btn sm ghost hidden', 'إلغاء');
    var bDel = App.el('button', 'btn sm ghost', 'حذف المحمّل');
    row.appendChild(bAll); row.appendChild(bCancel); row.appendChild(bDel);
    head.appendChild(row);
    head.appendChild(bar);
    head.appendChild(st);

    var list = App.el('div', App.listClass());
    v.appendChild(list);

    function paintMode() {
      bStream.className = 'btn sm ' + (mode === 'stream' ? 'solid' : 'ghost');
      bDl.className = 'btn sm ' + (mode === 'dl' ? 'solid' : 'ghost');
    }

    function refresh() {
      var cnt = App.countIn(sub);
      var sz = App.sizeIn(sub);
      st.innerHTML = 'تم تحميل: <b class="gold">' + App.num(String(cnt)) + '</b> من ١١٤ سورة' +
        (sz > 0 ? ' · ' + App.mb(sz) + ' على الجهاز' : ' · لم تُستخدم أي مساحة') +
        ' · الحجم التقديري للمصدر حوالي ' + App.num(String(rec.mb)) + ' م.ب';
      App.localize(head);
      bAll.className = 'btn sm ' + (cnt >= 114 ? 'ghost' : 'solid');
      bAll.textContent = cnt >= 114 ? 'محمّل بالكامل ✓' : 'تحميل المصحف كامل';
      paintMode();
      if (!qd) return;
      list.innerHTML = '';
      for (var n = 1; n <= 114; n++) {
        (function (n) {
          var has = false;
          try { has = App.surahComplete(rec, n); } catch (e) { has = false; }
          var known = App.state.sizes && App.state.sizes[rec.server + App.pad3(n)] > 0;
          var subTxt;
          if (has) subTxt = 'محمّلة · اضغط للتشغيل';
          else if (mode === 'stream') subTxt = 'اضغط للبثّ المباشر';
          else subTxt = known ? App.mb(App.state.sizes[rec.server + App.pad3(n)]) + ' · اضغط للتحميل' : 'اضغط لمعرفة الحجم والتحميل';
          var badge = has ? 'جاهزة' : (mode === 'stream' ? 'بثّ' : 'حمّل');
          var rowEl = App.itemRow('سورة ' + qd.surahs[n - 1].name, subTxt, function () {
            if (has) {
              var local = App.surahLocal(rec, n);
              App.audio.play(local, 0, 'سورة ' + qd.surahs[n - 1].name + ' — ' + rec.name);
              App.showPlayer('سورة ' + qd.surahs[n - 1].name, rec.name);
              return;
            }
            if (mode === 'stream') {
              /* الضغطة بتحاول فعلًا؛ لو فشلت البثّ نفسه بيقول السبب ويعرض إعادة المحاولة */
              App.stream(rec, n);
              return;
            }
            var url = rec.server + App.pad3(n) + '.mp3';
            App.toast('جارٍ معرفة الحجم...');
            App.remoteSize(url, function (bytes) {
              App.state.sizes = App.state.sizes || {};
              if (bytes > 0) App.state.sizes[rec.server + App.pad3(n)] = bytes;
              App.confirm({
                title: 'تحميل سورة ' + qd.surahs[n - 1].name,
                msg: 'القارئ: ' + rec.name + '\nالحجم: ' + (bytes > 0 ? App.mb(bytes) : 'غير معروف الآن') +
                     '\nهيتحفظ على الجهاز ويعمل بعد كده بدون إنترنت.',
                ok: 'تحميل',
                onOk: function () { startDl(n); }
              });
            });
          }, { num: n, badge: badge, badgeOk: has });
          list.appendChild(rowEl);
        })(n);
      }
    }

    function startDl(n) {
      var nm = qd.surahs[n - 1].name;
      var list = App.surahDownloadList(rec, n);
      if (!list.length) { refresh(); return; }
      App.toast('جارٍ التحميل...');
      App.DLM.start(rec, list,
        function (idx, pct, done, total, state) {
          if (state === 'done') {
            App.toast('تم التحميل');
            refresh();
            App.audio.play(['media/' + sub + '/' + fname], 0, 'سورة ' + nm + ' — ' + rec.name);
            App.showPlayer('سورة ' + nm, rec.name);
          } else if (state === 'error') {
            App.confirm({
              title: 'تعذر التحميل',
              msg: 'التحميل ما بدأش على الجهاز. اتأكد من الاتصال ومن مساحة التخزين، وحاول تاني.',
              ok: 'إعادة المحاولة',
              onOk: function () { startDl(n); }
            });
          }
        }, function () {});
    }

    bStream.onclick = function () { mode = 'stream'; refresh(); };
    bDl.onclick = function () { mode = 'dl'; refresh(); };

    bAll.onclick = function () {
      var missing = [];
      for (var n = 1; n <= 114; n++) {
        if (App.surahComplete(rec, n)) continue;
        var part = App.surahDownloadList(rec, n);
        for (var k = 0; k < part.length; k++) { part[k].id = 'all' + n + '_' + k; missing.push(part[k]); }
      }
      if (!missing.length) { App.toast('المصحف محمّل بالكامل'); return; }
      App.confirm({
        title: 'تحميل المصحف كامل',
        msg: 'القارئ: ' + rec.name + '\nالمتبقي: ' + App.num(String(missing.length)) + ' سورة' +
             '\nالحجم التقديري للمصدر حوالي ' + App.num(String(rec.mb)) + ' م.ب (الحجم الحقيقي يظهر أثناء التحميل).\nيمكنك الإلغاء في أي وقت.',
        ok: 'ابدأ التحميل',
        onOk: function () { runAll(missing); }
      });
    };

    function runAll(missing) {
      bCancel.classList.remove('hidden');
      bAll.classList.add('hidden');
      var total = missing.length, ok = 0;
      App.DLM.start(rec, missing, function (idx, pct, done, bytes, state) {
        if (state === 'progress') {
          var overall = Math.round((ok + (pct > 0 ? pct / 100 : 0)) / total * 100);
          var pb = document.getElementById('rcBar');
          if (pb) pb.style.width = overall + '%';
          st.innerHTML = 'جارٍ التحميل: سورة ' + App.num(String(idx)) + ' · ' + App.num(String(overall)) + '٪ · ' +
            App.num(String(ok)) + '/' + App.num(String(total)) + ' تم';
        } else if (state === 'done' || state === 'error') {
          ok++;
          var pb2 = document.getElementById('rcBar');
          if (pb2) pb2.style.width = Math.round(ok / total * 100) + '%';
        } else if (state === 'cancel') {
          App.toast('تم إلغاء التحميل');
          bCancel.classList.add('hidden');
          bAll.classList.remove('hidden');
          refresh();
        }
      }, function () {
        bCancel.classList.add('hidden');
        bAll.classList.remove('hidden');
        App.toast('تم تحميل المصحف كاملًا');
        refresh();
      });
    }

    bCancel.onclick = function () { App.DLM.cancel(); };
    bDel.onclick = function () {
      App.confirm({
        title: 'حذف التحميلات',
        msg: 'هيتحذف كل صوت محمّل للقارئ ' + rec.name + ' (' + App.mb(App.sizeIn(sub)) + ') من الجهاز.',
        ok: 'حذف',
        onOk: function () {
          try { if (window.Android && Android.deleteFolder) Android.deleteFolder(sub); } catch (e) {}
          App.toast('تم حذف التحميلات');
          refresh();
        }
      });
    };

    refresh();
    v.appendChild(App.srcNote('التلاوات من mp3quran.net. البثّ يحتاج إنترنت، والملفات المحمّلة تعمل بدونه.'));
  }, function () {
    v.innerHTML = '';
    var c = App.el('div', 'card');
    c.innerHTML = '<div style="font-size:var(--fs-s);line-height:1.9">تعذر تحميل بيانات القارئ الآن.</div>' +
      '<div class="muted" style="margin-top:6px">حاول تاني — التطبيق شغال، الناقص هو القائمة بس.</div>';
    var b = App.el('button', 'btn solid', 'إعادة المحاولة');
    b.style.marginTop = '10px';
    b.onclick = function () { App.state.data['data/reciters.json'] = null; App.render(); };
    c.appendChild(b);
    v.appendChild(c);
  });
};

/* ---------------- التخزين ---------------- */
/* ---- النسخة الاحتياطية: تصدير كل بيانات المستخدم واستعادتها ---- */
App.backupDump = function () {
  var o = { app: 'muslim', v: 1, when: new Date().toISOString(), data: {} };
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (!k || k.indexOf('muslim.') !== 0) continue;
      var raw = localStorage.getItem(k);
      try { o.data[k.slice(7)] = JSON.parse(raw); } catch (e) { o.data[k.slice(7)] = raw; }
    }
  } catch (e) {}
  return o;
};
App.backupRestore = function (txt) {
  var o = null;
  try { o = JSON.parse(txt); } catch (e) { return { ok: false, msg: 'النص مش نسخة صحيحة.' }; }
  if (!o || typeof o !== 'object') return { ok: false, msg: 'النص مش نسخة صحيحة.' };
  var d = (o.data && typeof o.data === 'object') ? o.data : o;
  if (!d || typeof d !== 'object') return { ok: false, msg: 'النص مش نسخة صحيحة.' };
  var n = 0;
  for (var k in d) {
    if (!d.hasOwnProperty(k)) continue;
    try { App.store.set(k, d[k]); n++; } catch (e) {}
  }
  return { ok: n > 0, n: n, msg: n ? '' : 'مفيش بيانات في النسخة.' };
};

App.screens.backup = function (v) {
  App.title('النسخة الاحتياطية', 'تصدير واستعادة بياناتك');
  var c1 = App.el('div', 'card');
  c1.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:700">تصدير</div>' +
    '<div class="muted" style="margin-top:6px;line-height:1.9">بيطلع ملف فيه كل حاجة: الإعدادات، العلامات، الوقفة، مواضع القراءة، السبحة، الورد، والمتتبع. بيتحفظ على جهازك أو تبعته لنفسك.</div>';
  v.appendChild(c1);
  var row1 = App.el('div', 'row');
  row1.style.marginTop = '10px';
  var b1 = App.el('button', 'btn', 'تصدير ملف النسخة');
  var b2 = App.el('button', 'btn ghost', 'نسخ النص');
  row1.appendChild(b1); row1.appendChild(b2);
  v.appendChild(row1);

  var c2 = App.el('div', 'card');
  c2.style.marginTop = '14px';
  c2.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:700">استعادة</div>' +
    '<div class="muted" style="margin-top:6px;line-height:1.9">الصق نص النسخة هنا. الاستعادة بتستبدل البيانات الحالية باللي في النسخة.</div>' +
    '<textarea id="bkIn" class="jmp-in" style="height:120px;text-align:right;font-size:var(--fs-s);letter-spacing:0;margin-top:10px"></textarea>';
  v.appendChild(c2);
  var row2 = App.el('div', 'row');
  row2.style.marginTop = '10px';
  var b3 = App.el('button', 'btn', 'استعادة');
  row2.appendChild(b3);
  v.appendChild(row2);
  v.appendChild(App.srcNote('النسخة بتتحفظ على جهازك أو في أي تطبيق تختاره أنت. مفيش أي حاجة بتترفع لأي مكان من عندنا.'));

  b1.onclick = function () {
    var json = JSON.stringify(App.backupDump(), null, 1);
    try { if (window.Android && Android.shareBackup) { Android.shareBackup(json); return; } } catch (e) {}
    App.share(json);
  };
  b2.onclick = function () {
    var json = JSON.stringify(App.backupDump(), null, 1);
    try {
      var ta = document.createElement('textarea');
      ta.value = json; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); document.body.removeChild(ta);
      App.toast('اتنسخ النص');
    } catch (e) { App.toast('مش قادر ينسخ'); }
  };
  b3.onclick = function () {
    var ta = v.querySelector('#bkIn');
    var txt = ta ? ta.value : '';
    if (!txt || txt.length < 10) { App.toast('الصق نص النسخة الأول'); return; }
    var ok = true;
    try { ok = window.confirm('هيتم استبدال البيانات الحالية باللي في النسخة. نكمل؟'); } catch (e) {}
    if (!ok) return;
    var r = App.backupRestore(txt);
    if (!r.ok) { App.toast(r.msg || 'فشلت الاستعادة'); return; }
    App.toast('اترجعت ' + App.num(String(r.n)) + ' عنصر');
    App.render();
  };
};

App.screens.storage = function (v) {
  App.title('التخزين', 'الصوتيات المحمّلة');
  App.load('data/reciters.json', function (rd) {
    v.innerHTML = '';
    var rows = [], total = 0;
    for (var i = 0; i < rd.reciters.length; i++) {
      var sz = App.sizeIn(App.recFolder(rd.reciters[i]));
      if (sz > 0) { rows.push({ r: rd.reciters[i], sz: sz }); total += sz; }
    }
    rows.sort(function (a, b) { return b.sz - a.sz; });

    var free = -1;
    try { if (window.Android && Android.freeBytes) free = Android.freeBytes(); } catch (e) {}

    var head = App.el('div', 'card');
    head.innerHTML = '<div class="row"><div class="grow"><div class="muted">المستخدم من الصوتيات</div>' +
      '<div class="gold" style="font-size:var(--fs-xl);font-weight:700;margin-top:4px">' + App.mb(total) + '</div>' +
      '<div class="muted" style="margin-top:4px">' + App.num(String(rows.length)) + ' قارئ محمّل' +
      (free > 0 ? ' · المساحة الفاضية على الجهاز ' + App.mb(free) : '') + '</div></div></div>';
    v.appendChild(head);

    if (!rows.length) {
      v.appendChild(App.el('div', 'card muted', 'لا توجد صوتيات محمّلة. لا يبدأ التحميل إلا عند طلب سورة من صفحة القارئ.'));
    } else {
      v.appendChild(App.el('div', 'section-title', 'تفصيل لكل قارئ'));
      var list = App.el('div', App.listClass());
      v.appendChild(list);
      for (var k = 0; k < rows.length; k++) {
        (function (item) {
          var cnt = App.countIn(App.recFolder(item.r));
          var rowEl = App.el('div', 'item');
          rowEl.innerHTML = '<div class="grow"><div class="t ellipsis">' + App.esc(item.r.name) + '</div>' +
            '<div class="s ellipsis">' + App.num(String(cnt)) + ' سورة · ' + App.mb(item.sz) + '</div></div>' +
            '<button class="badge" style="border:0">حذف</button>';
          var b = rowEl.querySelector('button');
          b.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            try { if (window.Android && Android.deleteFolder) Android.deleteFolder(App.recFolder(item.r)); } catch (e) {}
            App.toast('تم الحذف');
            App.screens.storage(v);
          };
          rowEl.onclick = function () { App.go('reciter', { i: rd.reciters.indexOf(item.r) }); };
          list.appendChild(rowEl);
        })(rows[k]);
      }
      var all = App.el('button', 'btn ghost', 'حذف كل التحميلات');
      all.style.marginTop = '12px';
      all.onclick = function () {
        App.confirm({
          title: 'حذف كل التحميلات',
          msg: 'هيتحذف كل الصوت المحمّل (' + App.mb(total) + ') من كل القراء.',
          ok: 'حذف الكل',
          onOk: function () {
            for (var z = 0; z < rows.length; z++) {
              try { if (window.Android && Android.deleteFolder) Android.deleteFolder(App.recFolder(rows[z].r)); } catch (e) {}
            }
            App.toast('تم حذف كل التحميلات');
            App.screens.storage(v);
          }
        });
      };
      v.appendChild(all);
    }
    v.appendChild(App.srcNote('الصوتيات محفوظة داخل التطبيق فقط، وتُحذف من هنا في أي وقت.'));
  });
};
