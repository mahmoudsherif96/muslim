/* ===== مسلم — مكتبة الأصوات: كتالوج الحزمة + تنزيل ومعاينة وحذف (s19) ===== */

/* لينك تنزيل الحزمة — بيتغيّر من هنا بس (آخر جزء بدون /) */
App.PACK_URL = 'https://mahmoudsherif96.github.io/muslim-assets/';

App.pack = function () { return App.state.data['data/audio.json'] || null; };
App.packLoad = function (cb) {
  var d = App.pack();
  if (d) { if (cb) cb(d); return; }
  App.load('data/audio.json', function (x) { if (cb) cb(x); });
};
App.packItems = function (type) {
  var d = App.pack();
  if (!d || !d.items) return [];
  if (!type) return d.items;
  return d.items.filter(function (i) { return i.type === type; });
};
App.packById = function (id) {
  var it = App.packItems();
  for (var i = 0; i < it.length; i++) if (it[i].id === id) return it[i];
  return null;
};
App.packBase = function () {
  var d = App.pack();
  var b = App.PACK_URL || (d && d.base) || '';
  if (b && b.charAt(b.length - 1) === '/') b = b.slice(0, -1);
  return b;
};
/* الملفات المضمّنة في التطبيق بتتقرأ من الأصول مباشرة — مش محتاجة تنزيل ولا نت */
App.packLocal = function (item) {
  if (!item) return '';
  if (item.local || item.bundled) return item.file;
  return 'media/' + item.sub + '/' + item.fname;
};
App.packHas = function (item) {
  if (!item) return false;
  if (item.local || item.bundled) return true;
  try { return !!(window.Android && Android.hasFile && Android.hasFile(item.sub + '/' + item.fname)); } catch (e) { return false; }
};
App.packStream = function (item) {
  var b = App.packBase();
  return b ? (b + '/' + item.file) : '';
};
App.packDel = function (item) {
  try { if (window.Android && Android.deleteFile) { Android.deleteFile(item.sub + '/' + item.fname); return true; } } catch (e) {}
  return false;
};
App.packSize = function (bytes) {
  var mb = Number(bytes || 0) / (1024 * 1024);
  if (mb >= 1) return App.num(mb.toFixed(1).replace('.', '٫')) + ' م.ب';
  return App.num(String(Math.round(Number(bytes || 0) / 1024))) + ' ك.ب';
};
App.packDur = function (sec) {
  sec = Math.round(Number(sec || 0));
  return App.num(String(Math.floor(sec / 60))) + ':' + App.num(App.pad(sec % 60));
};
/* تنزيل ملف واحد: onState(status, pct) — status: progress/done/error/nobase */
App.packGet = function (item, onState) {
  if (App.packHas(item)) { if (onState) onState('done', 100); return; }
  var base = App.packBase();
  if (!base) { if (onState) onState('nobase', 0); return; }
  if (!(window.Android && Android.downloadTo)) { if (onState) onState('error', 0); return; }
  var tries = 0;
  var url = base + '/' + item.file;
  App.logEv('packGet', url);
  function run() {
    tries++;
    window.__pkcb = function (id, status, pct, done, total, why) {
      if (!item || id !== item.id) return;
      if (status === 'progress') { if (pct === 1 || pct === 0) App.logEv('بدأ التنزيل', item.id + ' ' + pct + '%'); if (onState) onState('progress', pct); return; }
      if (status === 'done') { App.logEv('خلص التنزيل', item.id); if (onState) onState('done', 100); return; }
      if (status === 'cancel') { if (onState) onState('cancel', 0); return; }
      /* فشل: بنجرّب مرة تانية لوحده، وبعدها بنقول السبب للمستخدم */
      if (tries < 2) { if (onState) onState('retry', 0); setTimeout(run, 1200); return; }
      App.logEv('فشل التنزيل', (why || status || '') + '');
      if (onState) onState('error', 0, why || status || '');
    };
    try {
      Android.downloadTo(url, item.sub, item.fname, item.id, '__pkcb');
      if (onState) onState('start', 0);
    } catch (e) {
      if (onState) onState('error', 0, e.message || 'استثناء');
    }
  }
  run();
};
/* تشغيل ملف: من الجهاز لو نزّل، وإلا بينزّله الأول ويشغّله */
App.packPlay = function (item, title) {
  if (!item) return;
  if (App.packHas(item)) {
    App.audio.play([App.packLocal(item)], 0, title || item.name);
    App.showPlayer(title || item.name, item.cat || '');
    return;
  }
  App.toast('بنزّل «' + (item.cat || item.name) + '» الأول…');
  App.packGet(item, function (st, pct) {
    if (st === 'done') {
      App.audio.play([App.packLocal(item)], 0, title || item.name);
      App.showPlayer(title || item.name, item.cat || '');
      App.render();
    } else if (st === 'nobase') {
      App.toast('لينك الحزمة مش متظبّط — مش هينفع التنزيل دلوقتي');
    } else if (st === 'error') {
      App.toast('التنزيل فشل — جرّب تاني');
    }
  });
};

App.packPlayById = function (id, title) {
  var it = App.packById(id);
  if (!it) { App.toast('الصوت مش موجود في الحزمة'); return; }
  App.packPlay(it, title || it.cat || it.name);
};

/* ---------------- سجل أحداث (آخر ١٠) ---------------- */
App.evLog = (function () { try { return App.store.get('evlog', []) || []; } catch (e) { return []; } })();
App.logEv = function (kind, detail) {
  try {
    var t = new Date();
    var hh = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2) + ':' + ('0' + t.getSeconds()).slice(-2);
    App.evLog.push(hh + ' — ' + kind + (detail ? (': ' + String(detail).slice(0, 90)) : ''));
    if (App.evLog.length > 10) App.evLog.shift();
    try { App.store.set('evlog', App.evLog); } catch (e2) {}
  } catch (e) {}
};

/* ---------------- مكتبة الأصوات ---------------- */
App.PACK_SECTIONS = [
  ['adhan', 'الأذان', 'يتنزّل ويشتغل بدون إنترنت'],
  ['dua', 'دعاء بعد الأذان', ''],
  ['adhkar_morning', 'أذكار الصباح', ''],
  ['adhkar_full', 'أذكار المساء', ''],
  ['adhkar_sleep', 'أذكار النوم', ''],
  ['adhkar_wakeup', 'أذكار الاستيقاظ', ''],
  ['salawat', 'الصلاة على النبي', ''],
  ['salawat_prompt', 'نغمات التذكير', 'بتتسمع في المنبّه اليومي']
];

App.packRow = function (item) {
  var has = App.packHas(item);
  var sub = App.packDur(item.dur) + ' · ' + App.packSize(item.size) + (item.local ? ' · جوه التطبيق' : (has ? ' · على جهازك' : ''));
  var can = has || !!App.packBase();
  var row = App.itemRow(item.disp || item.name, sub, function () {
    App.packSheet(item);
  }, { icon: App.IC.speaker, badge: item.local ? 'مضمّن' : (has ? 'منزّل' : (can ? 'التفاصيل ›' : 'غير متاح')), badgeOk: has });
  /* مفتاح ثابت للعنصر: الضغط بيتم بالتفويض من الحاوية، مش bind لكل صف */
  try { row.setAttribute('data-dl', item.id); } catch (e) {}
  return row;
};

App.packSheet = function (item) {
  var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
  var has = App.packHas(item);
  inner.innerHTML = '<div class="section-title" style="margin-top:0">' + App.esc(item.name) + '</div>' +
    (item.text ? '<div class="card" style="margin-bottom:10px"><div class="qtext" style="font-size:var(--fs-l);line-height:1.95">' + App.esc(item.text) + '</div></div>' : '') +
    '<div class="muted" style="margin:0 4px 10px;line-height:1.8">المدة ' + App.packDur(item.dur) + ' · الحجم ' + App.packSize(item.size) +
    (item.repeat > 1 ? (' · يتكرر ' + App.num(String(item.repeat)) + ' مرات') : '') + '</div>' +
    '<div class="progress" id="pkBar" style="margin:0 4px 10px"><i style="width:0%"></i></div>' +
    '<div id="pkErr" class="muted" style="display:none;margin:0 4px 10px;line-height:1.7;color:#d9534f"></div>' +
    '<div class="row" style="gap:8px;margin:0 4px 10px">' +
    '<button class="btn solid" id="pkPlay">▶ معاينة</button>' +
    ((has && !item.local) ? '<button class="btn ghost" id="pkDel">حذف من الجهاز</button>' :
      (App.packBase() ? '<button class="btn solid" id="pkGet" data-get="' + App.esc(item.id) + '">تنزيل</button>' : '<button class="btn ghost" disabled>التنزيل مش متاح دلوقتي</button>')) +
    '</div>' +
    '<button class="btn ghost block" id="pkClose">إغلاق</button>' +
    '<div class="src" style="margin-top:10px"><b>المصدر:</b> ' + App.esc(item.credit || '') + ' — ' + App.esc(item.lic || '') + '</div>';
  sh.classList.remove('hidden');
  var bar = inner.querySelector('#pkBar i');
  function state(st, pct, why) {
    var errBox = inner.querySelector('#pkErr');
    function showErr(txt) {
      if (!errBox) return;
      errBox.textContent = txt;
      errBox.style.display = 'block';
    }
    if (st === 'progress') { if (bar) bar.style.width = (pct < 0 ? 30 : pct) + '%'; if (errBox) errBox.style.display = 'none'; }
    else if (st === 'done') { if (bar) bar.style.width = '100%'; App.toast('خلص التنزيل'); sh.classList.add('hidden'); App.render(); }
    else if (st === 'nobase') { showErr('التنزيل مش متاح دلوقتي — لينك الحزمة مش متظبّط.'); }
    else if (st === 'retry') { showErr('التنزيل ما بدأش — بحاول تاني…'); }
    else if (st === 'cancel') { showErr('التنزيل اتوقف.'); }
    else if (st === 'error') { showErr('التنزيل فشل' + (why ? (': ' + why) : '') + ' — جرّب تاني.'); }
    else if (st === 'start') { if (bar) bar.style.width = '2%'; }
  }
  inner.querySelector('#pkPlay').onclick = function () {
    try {
      if (App.packHas(item)) {
        App.logEv('معاينة من الجهاز', item.id + ' → ' + App.packLocal(item));
        App.audio.play([App.packLocal(item)], 0, item.name);
        App.showPlayer(item.name, item.cat || '');
      } else if (App.packStream(item)) {
        App.logEv('معاينة من الشبكة', item.id);
        App.audio.play([App.packStream(item)], 0, item.name);
        App.showPlayer(item.name, 'معاينة من الشبكة');
      } else {
        App.logEv('معاينة فشلت', 'مفيش مسار');
        App.toast('لينك الحزمة مش متظبّط');
      }
    } catch (e) {
      App.logEv('معاينة استثناء', (e && e.message) || '');
    }
  };
  /* تفويض على حاوية الشيت — عشان الربط ما يضيعش لو الشيت اترسم من جديد */
  inner.onclick = function (ev) {
    var el = ev.target;
    while (el && el !== inner && !el.getAttribute('data-get')) el = el.parentNode;
    if (!el || el === inner) return;
    var id = el.getAttribute('data-get');
    var it = App.packById(id) || item;
    /* أول سطر: إشعار ظاهر + سجل — لو ده مش ظهر يبقى الضغط مش واصل */
    App.logEv('ضغط تنزيل', id);
    try { App.toast('جارٍ التنزيل…'); } catch (e0) {}
    var eb = inner.querySelector('#pkErr');
    if (eb) { eb.style.display = 'block'; eb.style.color = 'var(--gold2)'; eb.textContent = 'جارٍ التنزيل…'; }
    try {
      App.packGet(it, state);
    } catch (e) {
      App.logEv('استثناء packGet', (e && e.message) || '');
      if (eb) { eb.style.color = '#d9534f'; eb.textContent = 'حصل خطأ: ' + ((e && e.message) || 'غير معروف'); }
    }
  };
  var dl = inner.querySelector('#pkDel');
  if (dl) dl.onclick = function () {
    if (App.packDel(item)) { App.toast('اتحذف من الجهاز'); sh.classList.add('hidden'); App.render(); }
    else App.toast('تعذر الحذف');
  };
  inner.querySelector('#pkClose').onclick = function () { sh.classList.add('hidden'); };
};

App.screens.sounds = function (v) {
  App.title('مكتبة الأصوات', 'بتنزّل من جوه التطبيق');
  App.packLoad(function (d) {
    var items = d.items || [];
    var total = 0, have = 0;
    for (var t = 0; t < items.length; t++) { total++; if (App.packHas(items[t])) have++; }
    var head = App.el('div', 'card');
    head.innerHTML = '<div class="row" style="justify-content:space-between"><span class="muted">الملفات على جهازك</span><b class="gold">' +
      (have ? (App.num(String(have)) + ' من ' + App.num(String(total))) : 'ولا ملف لسه') + '</b></div>' +
      '<div class="muted" style="margin-top:8px;line-height:1.8;font-size:var(--fs-xs)">الأصوات مش مضمّنة في التطبيق — بتنزّل مرة واحدة وتفضل على جهازك وتشتغل بدون إنترنت.</div>';
    v.appendChild(head);
    if (!App.packBase()) {
      var warn = App.el('div', 'card');
      warn.style.cssText = 'margin-top:10px;border-color:rgba(201,162,39,.45)';
      warn.innerHTML = '<div style="font-size:var(--fs-s);line-height:1.9">التنزيل مش متاح دلوقتي — لينك الحزمة لسه ما اتظبطش. الملفات موجودة وجاهزة، وأول ما اللينك يوصل هينفع تنزّلها من هنا.</div>';
      v.appendChild(warn);
    }

    for (var s = 0; s < App.PACK_SECTIONS.length; s++) {
      var type = App.PACK_SECTIONS[s][0], label = App.PACK_SECTIONS[s][1], sub = App.PACK_SECTIONS[s][2];
      var list = items.filter(function (i) { return i.type === type; });
      if (!list.length) continue;
      v.appendChild(App.el('div', 'section-title', label + (sub ? ' — ' + sub : '')));
      var l = App.el('div', App.listClass());
      v.appendChild(l);
      for (var k = 0; k < list.length; k++) l.appendChild(App.packRow(list[k]));
      /* مستمع واحد على الحاوية: أي ضغطة على صف أو شارة توصل للعنصر الصح */
      l.setAttribute('data-list', type);
      l.addEventListener('click', function (ev) {
        var el = ev.target;
        while (el && el !== this && !el.getAttribute('data-dl')) el = el.parentNode;
        if (!el || el === this) return;
        var id = el.getAttribute('data-dl');
        var it = App.packById(id);
        if (!it) return;
        ev.preventDefault();
        App.logEv('ضغط صف', id);
        App.packSheet(it);
      }, false);
    }
    v.appendChild(App.srcNote('تسجيلات بأصوات أصحابها من أرشيف الإنترنت وويكيميديا كومنز، بتراخيص الملك العام (Public Domain Mark 1.0 وCC0).'));
  });
};

/* ---------------- ربط الأذكار بالحزمة ---------------- */
App.packMapFor = function (set) {
  var d = App.pack();
  if (!d || !d.map) return null;
  var m = d.map[set];
  return m && m.length ? m : null;
};
/* مسار ذكر معيّن: الملف المنزّل لو موجود، وإلا لينك الشبكة، وإلا فراغ */
App.adhkarAudioPath = function (set, i) {
  var m = App.packMapFor(set);
  if (!m) return '';
  var hit = null;
  for (var k = 0; k < m.length; k++) if (m[k].i === i) hit = m[k];
  if (!hit) return '';
  var item = App.packById(hit.id);
  if (!item) return '';
  return App.packHas(item) ? App.packLocal(item) : App.packStream(item);
};
App.adhkarItemFor = function (set, i) {
  var m = App.packMapFor(set);
  if (!m) return null;
  for (var k = 0; k < m.length; k++) if (m[k].i === i) return App.packById(m[k].id);
  return null;
};
App.adhkarHasAudio = function (set) {
  var m = App.packMapFor(set);
  return !!(m && m.length);
};

/* ---------------- أصوات الصلاة على النبي ---------------- */
App.salatVoices = function () {
  var d = App.pack();
  if (!d) return [];
  var order = App.SALAT_SOUNDS || [];
  return (d.items || []).filter(function (i) { return i.type === 'salawat'; }).sort(function (a, b) {
    var ia = order.indexOf(a.id), ib = order.indexOf(b.id);
    if (ia < 0) ia = 99; if (ib < 0) ib = 99;
    return ia - ib;
  }).map(function (i) {
    return { name: i.name, dur: App.packDur(i.dur), path: App.packHas(i) ? App.packLocal(i) : App.packStream(i), item: i };
  });
};
