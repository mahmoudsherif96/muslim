/* ===== مسلم — الخلفيات + الصلاة على النبي + مركز الإعدادات (s18) ===== */

/* ---------------- كتالوج الخلفيات ---------------- */
App.BG_IMAGES = [
  ['bg/p_fajr.webp', 'الفجر'],
  ['bg/p_dhuhr.webp', 'الظهر'],
  ['bg/p_asr.webp', 'العصر'],
  ['bg/p_maghrib.webp', 'المغرب'],
  ['bg/p_isha.webp', 'العشاء'],
  ['bg/p_adhkar_morning.webp', 'أذكار الصباح'],
  ['bg/p_adhkar_evening.webp', 'أذكار المساء'],
  ['bg/p_adhkar_wakeup.webp', 'أذكار الاستيقاظ'],
  ['bg/p_adhkar_sleep.webp', 'أذكار النوم'],
  ['bg/p_salawat.webp', 'الصلاة على النبي'],
  ['bg/n_preadhan.webp', 'تنبيه قبل الأذان'],
  ['bg/n_fasting.webp', 'تنبيه الصيام'],
  ['bg/n_adhkar.webp', 'تنبيه الأذكار'],
  ['a_hero.jpg', 'قبة حجرية'],
  ['b_hero.jpg', 'قبة زرقاء'],
  ['c_hero.jpg', 'قبة ليلية'],
  ['a_cov_a.jpg', 'أقواس'],
  ['b_cov_a.jpg', 'صحن المسجد'],
  ['c_cov_a.jpg', 'عقود داكنة'],
  ['a_cov_q.jpg', 'نقش حجري'],
  ['b_cov_q.jpg', 'قبة والسماء'],
  ['c_cov_q.jpg', 'زخرفة بلاط']
];
/* صورة ثابتة لكل صلاة — مش بتتغير لوحدها */
App.PRAYER_BG = { fajr: 'bg/p_fajr.webp', dhuhr: 'bg/p_dhuhr.webp', asr: 'bg/p_asr.webp', maghrib: 'bg/p_maghrib.webp', isha: 'bg/p_isha.webp' };
App.ADHKAR_BG = { sabah: 'bg/p_adhkar_morning.webp', masaa: 'bg/p_adhkar_evening.webp',
  istiqaz: 'bg/p_adhkar_wakeup.webp', nawm: 'bg/p_adhkar_sleep.webp' };
App.NOTIF_BG = { preadhan: 'bg/n_preadhan.webp', fasting: 'bg/n_fasting.webp', adhkar: 'bg/n_adhkar.webp' };
App.BG_DEFAULT = { adhan: 'bg/p_isha.webp', notif: 'bg/n_preadhan.webp', adhkar: 'bg/p_adhkar_morning.webp', salawat: 'bg/p_salawat.webp' };

App.bgSettings = function () {
  var s = App.settings();
  if (!s.bg || typeof s.bg !== 'object') s.bg = {};
  if (!s.bg.prayer) s.bg.prayer = {};
  if (!s.bg.sound) s.bg.sound = {};
  return s.bg;
};
App.bgOf = function (kind, key) {
  var b = App.bgSettings();
  if (kind === 'prayer') return b.prayer[key] || App.PRAYER_BG[key] || 'b_hero.jpg';
  if (kind === 'sound') return b.sound[key] || b.adhan || App.BG_DEFAULT.adhan;
  if (kind === 'adhkar' && key) {
    if (!b.adhkar || typeof b.adhkar !== 'object') b.adhkar = {};
    return b.adhkar[key] || App.ADHKAR_BG[key] || App.BG_DEFAULT.adhkar;
  }
  if (kind === 'notif' && key) {
    if (!b.notifk || typeof b.notifk !== 'object') b.notifk = {};
    return b.notifk[key] || App.NOTIF_BG[key] || App.BG_DEFAULT.notif;
  }
  return b[kind] || App.BG_DEFAULT[kind] || 'b_hero.jpg';
};
App.bgPath = function (name) { return 'img/' + name; };
/* مسار مطلق: url() جوه متغيّر CSS بيتحسب نسبةً لملف الستايل مش للصفحة */
App.bgAbs = function (name) {
  try { return new URL(App.bgPath(name), location.href).href; } catch (e) { return App.bgPath(name); }
};
App.bgLabel = function (name) {
  for (var i = 0; i < App.BG_IMAGES.length; i++) if (App.BG_IMAGES[i][0] === name) return App.BG_IMAGES[i][1];
  return 'صورة';
};
App.setBg = function (kind, key, name) {
  var b = App.bgSettings();
  if (kind === 'prayer') b.prayer[key] = name;
  else if (kind === 'sound') b.sound[key] = name;
  else if (kind === 'adhkar' && key) { if (!b.adhkar || typeof b.adhkar !== 'object') b.adhkar = {}; b.adhkar[key] = name; }
  else if (kind === 'notif' && key) { if (!b.notifk || typeof b.notifk !== 'object') b.notifk = {}; b.notifk[key] = name; }
  else b[kind] = name;
  App.saveSettings();
  App.pushAdhanBg();
};
/* الشاشة الأصلية للأذان بتقرأ الخلفية من التخزين — بنكتبها مع كل تغيير */
App.pushAdhanBg = function () {
  try {
    if (!window.Android || !Android.prefSet) return;
    Android.prefSet('adhanBg', App.bgOf('adhan'));
    /* خلفية كل مؤذن بتتكتب بس لو المستخدم اختارها بنفسه —
       غير كده شاشة الأذان بتاخد خلفية الصلاة اللي بتتأذن */
    var b = App.bgSettings();
    if (b.sound) for (var sk in b.sound) if (b.sound[sk]) Android.prefSet('adhanBg_' + sk, b.sound[sk]);
  } catch (e) {}
};

/* شيت اختيار خلفية — صور مصغّرة */
App.bgPicker = function (title, current, onPick) {
  var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
  var h = '<div class="section-title" style="margin-top:0">' + App.esc(title) + '</div><div class="bggrid">';
  for (var i = 0; i < App.BG_IMAGES.length; i++) {
    var im = App.BG_IMAGES[i];
    h += '<button class="bgcell' + (im[0] === current ? ' on' : '') + '" data-bg="' + App.esc(im[0]) + '">' +
      '<img src="' + App.bgPath(im[0]) + '" alt="">' +
      '<span>' + App.esc(im[1]) + '</span></button>';
  }
  h += '</div><button class="btn ghost block" id="bgClose" style="margin-top:12px">إغلاق</button>';
  inner.innerHTML = h;
  sh.classList.remove('hidden');
  var cells = inner.querySelectorAll('.bgcell');
  for (var k = 0; k < cells.length; k++) {
    (function (el) {
      el.onclick = function () { sh.classList.add('hidden'); onPick(el.getAttribute('data-bg')); };
    })(cells[k]);
  }
  inner.querySelector('#bgClose').onclick = function () { sh.classList.add('hidden'); };
};

/* شيت اختيار وقت */
App.timePicker = function (title, current, onPick) {
  var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
  inner.innerHTML = '<div class="section-title" style="margin-top:0">' + App.esc(title) + '</div>' +
    '<div class="row" style="justify-content:center;padding:14px 0">' +
    '<input type="time" id="tpIn" value="' + App.esc(current || '06:30') + '" style="background:var(--card2,rgba(255,255,255,.05));border:1px solid var(--line2,rgba(212,162,76,.34));border-radius:var(--r-m);padding:10px 14px;color:var(--text,#FAF6EE);font-family:inherit;font-size:var(--fs-l)"></div>' +
    '<button class="btn solid block" id="tpOk">حفظ</button>' +
    '<button class="btn ghost block" id="tpClose" style="margin-top:8px">إغلاق</button>';
  sh.classList.remove('hidden');
  inner.querySelector('#tpOk').onclick = function () {
    var val = inner.querySelector('#tpIn').value || current || '06:30';
    sh.classList.add('hidden');
    onPick(val);
  };
  inner.querySelector('#tpClose').onclick = function () { sh.classList.add('hidden'); };
};

/* ---------------- شاشة الخلفيات ---------------- */
App.screens.backgrounds = function (v) {
  App.title('الخلفيات', 'صورة لكل موضع');
  var s = App.settings();

  v.appendChild(App.el('div', 'section-title', 'خلفية كل صلاة'));
  try { var nb0 = App.notifBanner && App.notifBanner(); if (nb0) v.appendChild(nb0); } catch (e0) {}
  var l1 = App.el('div', App.listClass());
  v.appendChild(l1);
  var pk = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (var i = 0; i < pk.length; i++) {
    (function (k) {
      var cur = App.bgOf('prayer', k);
      l1.appendChild(App.itemRow(App.NAMES[k], App.bgLabel(cur), function () {
        App.bgPicker('خلفية ' + App.NAMES[k], cur, function (name) {
          App.setBg('prayer', k, name);
          App.render();
          App.toast('خلفية ' + App.NAMES[k] + ': ' + App.bgLabel(name));
        });
      }, { img: App.bgPath(cur), badge: App.bgLabel(cur) }));
    })(pk[i]);
  }
  var note1 = App.el('div', 'muted');
  note1.style.margin = '8px 4px 0';
  note1.style.lineHeight = '1.7';
  note1.textContent = 'كل صلاة ليها صورة ثابتة، وبتظهر في بطاقة الصلاة القادمة. الصورة مش بتتغير لوحدها مع الوقت.';
  v.appendChild(note1);

  v.appendChild(App.el('div', 'section-title', 'خلفية شاشة الأذان'));
  var l2 = App.el('div', App.listClass());
  v.appendChild(l2);
  var curA = App.bgOf('adhan');
  l2.appendChild(App.itemRow('الأذان — الصورة الافتراضية', App.bgLabel(curA), function () {
    App.bgPicker('خلفية شاشة الأذان', curA, function (name) {
      App.setBg('adhan', null, name);
      App.render();
      App.toast('خلفية الأذان: ' + App.bgLabel(name));
    });
  }, { img: App.bgPath(curA), badge: App.bgLabel(curA) }));

  v.appendChild(App.el('div', 'section-title', 'خلفية لكل مؤذن'));
  var l3 = App.el('div', App.listClass());
  v.appendChild(l3);
  App.load('data/adhan.json', function (d) {
    var sounds = (d && d.adhan) || [];
    for (var j = 0; j < sounds.length; j++) {
      (function (a) {
        var cur = App.bgOf('sound', a.file);
        l3.appendChild(App.itemRow(a.name, App.bgLabel(cur), function () {
          App.bgPicker('خلفية أذان ' + a.name, cur, function (name) {
            App.setBg('sound', a.file, name);
            App.render();
            App.toast(a.name + ': ' + App.bgLabel(name));
          });
        }, { img: App.bgPath(cur), badge: App.bgLabel(cur) }));
      })(sounds[j]);
    }
    var note2 = App.el('div', 'muted');
    note2.style.margin = '8px 4px 0';
    note2.style.lineHeight = '1.7';
    note2.textContent = 'لما ييجي وقت الصلاة، شاشة الأذان بتفتح بصورة المؤذن اللي بيأذّن. الصور من تصميم التطبيق ومضمّنة، شغالة بدون إنترنت.';
    if (l3.parentNode) l3.parentNode.insertBefore(note2, l3.nextSibling);
  });

  v.appendChild(App.el('div', 'section-title', 'خلفيات الأذكار'));
  var l4 = App.el('div', App.listClass());
  v.appendChild(l4);
  var ak = [['sabah', 'أذكار الصباح'], ['masaa', 'أذكار المساء'], ['istiqaz', 'أذكار الاستيقاظ'], ['nawm', 'أذكار النوم']];
  for (var i4 = 0; i4 < ak.length; i4++) {
    (function (k, lbl) {
      var cur = App.bgOf('adhkar', k);
      l4.appendChild(App.itemRow(lbl, App.bgLabel(cur), function () {
        App.bgPicker('خلفية ' + lbl, cur, function (name) {
          App.setBg('adhkar', k, name);
          App.render();
          App.toast(lbl + ': ' + App.bgLabel(name));
        });
      }, { img: App.bgPath(cur), badge: App.bgLabel(cur) }));
    })(ak[i4][0], ak[i4][1]);
  }

  v.appendChild(App.el('div', 'section-title', 'الصلاة على النبي'));
  var l5 = App.el('div', App.listClass());
  v.appendChild(l5);
  var curS = App.bgOf('salawat');
  l5.appendChild(App.itemRow('خلفية شاشة الصلاة على النبي', App.bgLabel(curS), function () {
    App.bgPicker('خلفية الصلاة على النبي', curS, function (name) {
      App.setBg('salawat', null, name);
      App.render();
      App.toast('خلفية الصلاة على النبي: ' + App.bgLabel(name));
    });
  }, { img: App.bgPath(curS), badge: App.bgLabel(curS) }));

  v.appendChild(App.el('div', 'section-title', 'خلفيات التنبيهات'));
  var l6 = App.el('div', App.listClass());
  v.appendChild(l6);
  var nk = [['preadhan', 'تنبيه قبل الأذان'], ['fasting', 'تنبيه الصيام'], ['adhkar', 'تنبيه الأذكار']];
  for (var i6 = 0; i6 < nk.length; i6++) {
    (function (k, lbl) {
      var cur = App.bgOf('notif', k);
      l6.appendChild(App.itemRow(lbl, App.bgLabel(cur), function () {
        App.bgPicker('خلفية ' + lbl, cur, function (name) {
          App.setBg('notif', k, name);
          App.render();
          App.toast(lbl + ': ' + App.bgLabel(name));
        });
      }, { img: App.bgPath(cur), badge: App.bgLabel(cur) }));
    })(nk[i6][0], nk[i6][1]);
  }
  v.appendChild(App.srcNote('كل الصور مضمّنة جوه التطبيق وشغالة بدون إنترنت.'));
};

/* ---------------- الصلاة على النبي ﷺ ---------------- */
App.SALAT_KEY = 'salawat';
App.salatState = function () {
  var d = App.store.get(App.SALAT_KEY, null) || {};
  var n2 = new Date();
  var today = n2.getFullYear() + '-' + ('0' + (n2.getMonth() + 1)).slice(-2) + '-' + ('0' + n2.getDate()).slice(-2);
  if (d.day !== today) { d.day = today; d.n = 0; }
  d.total = Number(d.total || 0);
  d.n = Number(d.n || 0);
  return d;
};
App.salatAdd = function (n) {
  var d = App.salatState();
  d.n += n; d.total += n;
  App.store.set(App.SALAT_KEY, d);
  return d;
};
App.salatTotalLine = function (t) {
  t = Number(t || 0);
  /* صفر بالعربي «٠» بيتقري كنقطة على الخط الصغير، فبنكتبها كلام واضح */
  if (!t) return 'الإجمالي من أول مرة: ولا مرة';
  return 'الإجمالي من أول مرة: <b class="gold">' + App.num(String(t)) + '</b> مرة';
};
/* أصوات الصلاة على النبي في الشاشة: ٠٧ الافتراضي، وبعده ٠١ و٠٢ */
App.SALAT_SOUNDS = ['salawat_07_repeat100', 'salawat_eg03_hanirifai', 'salawat_01', 'salawat_02'];
App.SALAT_DEFAULT_SOUND = 'salawat_07_repeat100';
/* أصوات التذكير اليومي: ٠٧ افتراضي، ونغمة «صلي على محمد» اختيار تاني */
App.REMIND_SOUNDS = ['prompt_ring_01', 'prompt_ring_02'];
App.remindSoundId = function (s) {
  var v = String((s && s.salawatReminderSound) || '');
  return v || 'prompt_ring_01';
};
App.salatSoundId = function (s) {
  var v = String((s && s.salawatSound) || '').replace(/\.mp3$/, '');
  return v || App.SALAT_DEFAULT_SOUND;
};
App.salatSoundLabel = function (id) {
  var it = App.packById ? App.packById(id) : null;
  return it ? (it.disp || it.name) : id;
};
App.remindSoundPicker = function () {
  var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
  var s = App.settings();
  var cur = App.remindSoundId(s);
  inner.innerHTML = '<div class="section-title" style="margin-top:0">صوت التذكير اليومي</div><div id="rsList"></div>' +
    '<button class="btn ghost block" id="rsClose" style="margin-top:12px">إغلاق</button>';
  sh.classList.remove('hidden');
  var box = inner.querySelector('#rsList');
  for (var i = 0; i < App.REMIND_SOUNDS.length; i++) {
    (function (id) {
      var it = App.packById ? App.packById(id) : null;
      if (!it) return;
      var has = App.packHas && App.packHas(it);
      box.appendChild(App.itemRow(it.disp || it.name, 'مدة ' + App.packDur(it.dur) + ' · ' + App.packSize(it.size),
        function () {
          s.salawatReminderSound = id;
          App.saveSettings(); App.pushReminders(); App.render();
          sh.classList.add('hidden');
          if (!has) App.toast('نزّل الصوت من المكتبة عشان يشتغل في المنبّه');
          else App.toast('صوت التذكير: ' + (it.disp || it.name));
        }, { icon: App.IC.bell, badge: (id === cur) ? 'المختار' : (has ? 'على جهازك' : 'تنزيل'), badgeOk: id === cur }));
    })(App.REMIND_SOUNDS[i]);
  }
  inner.querySelector('#rsClose').onclick = function () { sh.classList.add('hidden'); };
};

App.screens.salawat = function (v) {
  App.title('الصلاة على النبي', 'عدّاد وتذكير يومي');
  var s = App.settings();
  var d = App.salatState();
  try {
    var hb = App.el('div', 'adh-banner');
    hb.style.backgroundImage = 'url("' + App.bgAbs(App.bgOf('salawat')) + '")';
    hb.innerHTML = '<b>ﷺ</b>';
    v.appendChild(hb);
  } catch (e0) {}

  var card = App.el('div', 'card salat-card');
  card.innerHTML = '<div class="salat-num" id="salNum">' + App.num(String(d.n)) + '</div>' +
    '<div class="muted" id="salSub">' + (d.n ? 'مرة النهاردة' : 'لسه ما صليتش النهاردة') + '</div>' +
    '<div class="row" style="justify-content:center;margin-top:14px">' +
    '<button class="btn solid" id="salInc" style="min-width:120px">صلّيت ﷺ</button>' +
    '<button class="btn ghost" id="salReset">تصفير اليوم</button></div>' +
    '<div class="muted" style="margin-top:12px;font-size:var(--fs-xs)" id="salTotal">' + App.salatTotalLine(d.total) + '</div>';
  v.appendChild(card);
  card.querySelector('#salInc').onclick = function () {
    var nd = App.salatAdd(1);
    if (s.salawatPlay !== false && App.packPlayById) App.packPlayById(App.salatSoundId(s), 'الصلاة على النبي');
    card.querySelector('#salNum').textContent = App.num(String(nd.n));
    card.querySelector('#salSub').textContent = 'مرة النهاردة';
    card.querySelector('#salTotal').innerHTML = App.salatTotalLine(nd.total);
    App.vibrate(12);
  };
  card.querySelector('#salReset').onclick = function () {
    var cur = App.salatState();
    App.store.set(App.SALAT_KEY, { day: cur.day, n: 0, total: cur.total });
    App.render();
    App.toast('اتصفّر عدّاد النهاردة');
  };

  /* التذكير اليومي */
  v.appendChild(App.el('div', 'section-title', 'التذكير'));
  var l1 = App.el('div', App.listClass());
  v.appendChild(l1);
  l1.appendChild(App.itemRow('تذكير يومي', s.salawatDaily ? ('كل يوم ' + App.num(s.salawatDailyTime || '20:00')) : 'متوقف',
    function () {
      s.salawatDaily = !s.salawatDaily;
      if (s.salawatDaily && !(rIt && App.packHas && App.packHas(rIt))) {
        App.toast('التذكير اتفعّل — نزّل صوته من «تنزيل صوت التذكير» عشان تسمعه');
      }
      App.saveSettings(); App.pushReminders(); App.render();
      App.toast(s.salawatDaily ? ('هيوصلك تذكير كل يوم ' + App.num(s.salawatDailyTime || '20:00')) : 'تذكير الصلاة على النبي اتوقف');
    }, { icon: App.IC.bell, badge: s.salawatDaily ? 'مفعّل' : 'متوقف', badgeOk: !!s.salawatDaily }));
  l1.appendChild(App.itemRow('وقت التذكير', App.num(s.salawatDailyTime || '20:00'), function () {
    App.timePicker('وقت تذكير الصلاة على النبي', s.salawatDailyTime || '20:00', function (val) {
      s.salawatDailyTime = val;
      App.saveSettings(); App.pushReminders(); App.render();
      App.toast('التذكير الساعة ' + App.num(val));
    });
  }, { icon: App.IC.clock }));

  l1.appendChild(App.itemRow('الصوت مع العدّاد', s.salawatPlay === false ? 'متوقف' : 'بيتشغّل مع كل مرة', function () {
    s.salawatPlay = (s.salawatPlay === false);
    App.saveSettings(); App.render();
    App.toast(s.salawatPlay === false ? 'الصوت مع العدّاد اتوقف' : 'الصوت مع العدّاد شغال');
  }, { icon: App.IC.speaker, badge: s.salawatPlay === false ? 'متوقف' : 'مفعّل', badgeOk: s.salawatPlay !== false }));
  /* صوت التذكير اليومي: ٠٧ افتراضي، ونغمة «صلي على محمد» اختيار */
  var rId = App.remindSoundId(s);
  var rIt = App.packById ? App.packById(rId) : null;
  var rReady = !!(rIt && App.packHas && App.packHas(rIt));
  l1.appendChild(App.itemRow('صوت التذكير', (rIt ? (rIt.disp || rIt.name) : rId) + (rReady ? '' : ' — لسه ما اتنزّلش'), function () {
    App.remindSoundPicker();
  }, { icon: App.IC.bell, badge: rReady ? 'جاهز' : 'تنزيل', badgeOk: rReady }));
  if (rIt && !rReady) {
    l1.appendChild(App.itemRow('تنزيل صوت التذكير', App.packDur(rIt.dur) + ' · ' + App.packSize(rIt.size), function () {
      App.packGet(rIt, function (st) {
        if (st === 'done') { App.pushReminders(); App.render(); App.toast('الصوت اتنزّل — هتسمعه في المنبّه'); }
        else if (st === 'nobase') App.toast('لينك الحزمة مش متظبّط — التنزيل مش متاح دلوقتي');
        else if (st === 'error') App.toast('التنزيل فشل — جرّب تاني');
      });
    }, { icon: App.IC.download }));
  }
  l1.appendChild(App.itemRow('الصيغة المكررة ٥ مرات', 'تشغيل نسخة مكررة', function () {
    if (App.packPlayById) App.packPlayById('salawat_repeat_5x', 'الصلاة الإبراهيمية ×٥');
    else App.toast('الصوت مش متاح');
  }, { icon: App.IC.speaker }));

  /* الأصوات: بتظهر لما تبقى الملفات موجودة على الجهاز */
  var voices = App.salatVoices ? App.salatVoices() : [];
  if (voices.length) {
    v.appendChild(App.el('div', 'section-title', 'الأصوات'));
    var l2 = App.el('div', App.listClass());
    v.appendChild(l2);
    for (var i = 0; i < voices.length; i++) {
      (function (a) {
        l2.appendChild(App.itemRow(a.name, a.dur ? ('مدة ' + a.dur) : '', function () {
          if (a.item && App.packPlay) { App.packPlay(a.item, a.name); return; }
          App.audio.play([a.path], 0, a.name);
          App.showPlayer(a.name, 'الصلاة على النبي');
        }, { num: i + 1, badge: (a.item && App.packHas(a.item)) ? 'على جهازك' : 'تنزيل' }));
      })(voices[i]);
    }
  }

  /* الصيغ: من نفس بيانات الأذكار (حصن المسلم) — مفيش نص مكتوب في الكود */
  App.load('data/adhkar.json', function (data) {
    var cat = data.cats[108];
    if (!cat) return;
    v.appendChild(App.el('div', 'section-title', cat.t));
    var l3 = App.el('div', App.listClass());
    v.appendChild(l3);
    for (var k = 0; k < cat.items.length; k++) {
      var row = App.el('div', 'card');
      row.style.marginBottom = '10px';
      var ref = (cat.ref && cat.ref[k]) ? String(cat.ref[k]) : '';
      row.innerHTML = '<div class="qtext" style="font-size:var(--fs-l);line-height:1.95">' + App.esc(cat.items[k]) + '</div>' +
        (ref && !/حرر في|حُرِّر/.test(ref) ? '<div class="muted" style="margin-top:8px">التخريج: ' + App.esc(ref) + '</div>' : '');
      v.appendChild(row);
    }
    v.appendChild(App.srcNote('حصن المسلم من أذكار الكتاب والسنة — سعيد بن علي بن وهف القحطاني.'));
  });
};

/* ---------------- مركز الإعدادات: كل التخصيص في مكان واحد ---------------- */
App.screens.more = function (v) {
  App.setTab('more');
  App.title('الإعدادات', 'الضبط والتخصيص');
  var s = App.settings();
  function tog(item, on, fn) { return { icon: item, badge: on ? 'مفعّل' : 'متوقف', badgeOk: !!on }; }

  /* ---- المظهر ---- */
  v.appendChild(App.el('div', 'section-title', 'المظهر'));
  var l1 = App.el('div', App.listClass());
  v.appendChild(l1);
  l1.appendChild(App.itemRow('الوضع الليلي', s.mode === 'dark' ? 'مفعّل' : 'متوقف', function () {
    s.mode = s.mode === 'dark' ? 'light' : 'dark';
    App.saveSettings(); App.applyTheme(); App.render();
  }, tog(App.IC.moon, s.mode === 'dark')));
  l1.appendChild(App.itemRow('الثيم', App.num(String(App.THEMES.length)) + ' ثيمًا جاهزة', function () { App.go('themes'); }, { icon: App.IC.palette }));
  var fonts = ['صغير', 'عادي', 'كبير', 'كبير جدًا'];
  l1.appendChild(App.itemRow('حجم خط القرآن', fonts[s.font - 1] || fonts[1], function () {
    s.font = s.font >= 4 ? 1 : s.font + 1;
    App.saveSettings(); App.applyTheme(); App.render();
  }, { icon: App.IC.type }));
  var gridOn = App.viewMode && App.viewMode() === 'grid';
  l1.appendChild(App.itemRow('شكل القوائم', gridOn ? 'شبكي' : 'قائمة', function () {
    App.store.set('viewMode', gridOn ? 'list' : 'grid');
    App.render();
    App.toast(gridOn ? 'القوائم بقت قائمة' : 'القوائم بقت شبكية');
  }, { icon: App.IC.list }));
  l1.appendChild(App.itemRow('الخلفيات', 'صورة لكل صلاة ومؤذن وأذكار', function () { App.go('backgrounds'); }, { icon: App.IC.palette }));

  /* ---- الصلاة والأذان ---- */
  v.appendChild(App.el('div', 'section-title', 'الصلاة والأذان'));
  var l2 = App.el('div', App.listClass());
  v.appendChild(l2);
  l2.appendChild(App.itemRow('المدينة', s.city.n + (s.city.c ? ' — ' + s.city.c : ''), function () { App.cityPicker(); }, { icon: App.IC.compass }));
  l2.appendChild(App.itemRow('طريقة الحساب', App.METHODS[s.method].name, function () { App.methodPicker(); }, { icon: App.IC.clock }));
  l2.appendChild(App.itemRow('مذهب العصر', s.asr === 'hanafi' ? 'الحنفي' : 'الجمهور', function () {
    s.asr = s.asr === 'hanafi' ? 'shafi' : 'hanafi';
    App.saveSettings(); App.render();
  }, { icon: App.IC.mosque }));
  l2.appendChild(App.itemRow('صوت الأذان والمؤذن', App.adhanPref().label, function () { App.go('adhan'); }, { icon: App.IC.speaker }));
  l2.appendChild(App.itemRow('مكتبة الأصوات', 'تنزيل الأذان والأذكار', function () { App.go('sounds'); }, { icon: App.IC.download }));
  l2.appendChild(App.itemRow('خلفية شاشة الأذان', App.bgLabel(App.bgOf('adhan')), function () { App.go('backgrounds'); }, { icon: App.IC.palette }));
  l2.appendChild(App.itemRow('التنبيه قبل الأذان', s.notifOn ? ('قبل ' + App.num(String(s.notif)) + ' دقيقة') : 'متوقف', function () {
    s.notifOn = !s.notifOn;
    App.saveSettings(); App.pushAlarms(); App.render();
    App.toast(s.notifOn ? 'تم تشغيل التنبيه' : 'تم إيقاف التنبيه');
  }, tog(App.IC.bell, s.notifOn)));
  l2.appendChild(App.itemRow('مدة التنبيه', 'قبل ' + App.num(String(s.notif)) + ' دقيقة', function () {
    var opts = [5, 10, 15, 20, 30];
    var i = opts.indexOf(s.notif);
    s.notif = opts[(i + 1) % opts.length];
    App.saveSettings(); App.pushAlarms(); App.render();
  }, { icon: App.IC.clock }));
  l2.appendChild(App.itemRow('دقائق الإقامة', 'من شاشة المواقيت', function () { App.go('prayer'); }, { icon: App.IC.mosque }));

  /* ---- الأذكار والذكر ---- */
  v.appendChild(App.el('div', 'section-title', 'الأذكار والذكر'));
  var l3 = App.el('div', App.listClass());
  v.appendChild(l3);
  var at = s.adhkarTimes || { morning: '06:30', evening: '18:30', sleep: '22:00' };
  var SETS = [['adhkarM', 'morning', 'أذكار الصباح'], ['adhkarE', 'evening', 'أذكار المساء'], ['adhkarS', 'sleep', 'أذكار النوم']];
  for (var i3 = 0; i3 < SETS.length; i3++) {
    (function (key, tk, label) {
      l3.appendChild(App.itemRow(label, s[key] ? ('كل يوم ' + App.num(at[tk] || '06:30')) : 'متوقف', function () {
        s[key] = !s[key];
        App.saveSettings(); App.pushReminders(); App.render();
        App.toast(s[key] ? (label + ' مفعّل') : (label + ' متوقف'));
      }, tog(App.IC.beads, s[key])));
      l3.appendChild(App.itemRow('وقت ' + label, App.num(at[tk] || '06:30'), function () {
        App.timePicker('وقت ' + label, at[tk] || '06:30', function (val) {
          if (!s.adhkarTimes) s.adhkarTimes = { morning: '06:30', evening: '18:30', sleep: '22:00' };
          s.adhkarTimes[tk] = val;
          App.saveSettings(); App.pushReminders(); App.render();
          App.toast('وقت ' + label + ': ' + App.num(val));
        });
      }, { icon: App.IC.clock }));
    })(SETS[i3][0], SETS[i3][1], SETS[i3][2]);
  }
  l3.appendChild(App.itemRow('خلفية الأذكار', App.bgLabel(App.bgOf('adhkar')), function () { App.go('backgrounds'); }, { icon: App.IC.palette }));
  l3.appendChild(App.itemRow('الصلاة على النبي', 'عدّاد وتذكير يومي', function () { App.go('salawat'); }, { icon: App.IC.sparkle || App.IC.star }));
  l3.appendChild(App.itemRow('السبحة', s.tsbDailyOn ? ('تذكير ' + App.num(s.tsbDailyTime || '21:00')) : 'من غير تذكير', function () { App.go('tasbih'); }, { icon: App.IC.beads }));

  /* ---- الإشعارات ---- */
  v.appendChild(App.el('div', 'section-title', 'الإشعارات'));
  var l4 = App.el('div', App.listClass());
  v.appendChild(l4);
  l4.appendChild(App.itemRow('تنبيه صيام الاثنين والخميس', s.fastOn ? 'مفعّل — تنبيه الساعة ٩ مساءً' : 'متوقف', function () {
    s.fastOn = !s.fastOn; App.saveSettings(); App.pushReminders(); App.render();
    App.toast(s.fastOn ? 'تنبيه الصيام مفعّل' : 'تنبيه الصيام متوقف');
  }, tog(App.IC.moon, s.fastOn)));
  l4.appendChild(App.itemRow('تنبيه النسخة الجديدة', s.updateNotify === false ? 'متوقف' : 'مفعّل — فحص مرة في اليوم', function () {
    s.updateNotify = (s.updateNotify === false);
    App.saveSettings(); App.render();
    App.toast(s.updateNotify ? 'تنبيه النسخة الجديدة مفعّل' : 'تنبيه النسخة الجديدة متوقف');
  }, tog(App.IC.bell, s.updateNotify !== false)));
  l4.appendChild(App.itemRow('خلفية الإشعار', App.bgLabel(App.bgOf('notif')), function () { App.go('backgrounds'); }, { icon: App.IC.palette }));
  l4.appendChild(App.itemRow('جرّب تنبيهًا بعد دقيقتين', 'للتأكد إن التنبيهات بتوصل', function () { App.testReminder(); }, { icon: App.IC.bell }));
  l4.appendChild(App.itemRow('تحسين البطارية والتنبيهات', 'استثناء من توفير البطارية', function () { App.go('welcome'); }, { icon: App.IC.gear }));

  /* ---- القراءة ---- */
  v.appendChild(App.el('div', 'section-title', 'القراءة'));
  var l5 = App.el('div', App.listClass());
  v.appendChild(l5);
  l5.appendChild(App.itemRow('قراءة الكتب بصوت آلي', s.tts ? 'مفعّل — صوت آلي' : 'متوقف (الافتراضي)', function () {
    s.tts = !s.tts; App.saveSettings(); App.render();
  }, tog(App.IC.speaker, s.tts)));
  l5.appendChild(App.itemRow('نوع الصوت', s.ttsVoice === 'female' ? 'صوت ست' : 'صوت راجل', function () {
    s.ttsVoice = s.ttsVoice === 'female' ? 'male' : 'female';
    App.saveSettings(); App.render();
  }, { icon: App.IC.mic }));

  /* ---- البيانات والجهاز ---- */
  v.appendChild(App.el('div', 'section-title', 'البيانات والجهاز'));
  var l6 = App.el('div', App.listClass());
  v.appendChild(l6);
  l6.appendChild(App.itemRow('العلامات المحفوظة', App.num(String(App.bookmarks().length)) + ' علامة', function () { App.go('bookmarks'); }, { icon: App.IC.bookmark }));
  l6.appendChild(App.itemRow('النسخة الاحتياطية', 'تصدير واستعادة بياناتك', function () { App.go('backup'); }, { icon: App.IC.share }));
  l6.appendChild(App.itemRow('التخزين', 'الصوتيات المحمّلة وحذفها', function () { App.go('storage'); }, { icon: App.IC.download }));
  var nerr = 0;
  try { nerr = App.diag.length; } catch (e) {}
  l6.appendChild(App.itemRow('التشخيص', nerr ? (App.num(String(nerr)) + ' خطأ مسجّل') : 'لا أخطاء', function () { App.go('diag'); },
    { icon: App.IC.pulse, badge: nerr ? (App.num(String(nerr)) + ' خطأ') : 'سليم', badgeOk: !nerr }));
  l6.appendChild(App.itemRow('شاشة التهيئة', 'البطارية والتنبيهات', function () { App.go('welcome'); }, { icon: App.IC.gear }));
  l6.appendChild(App.itemRow('عن التطبيق', 'الإصدار والمصادر', function () { App.go('about'); }, { icon: App.IC.info }));
  l6.appendChild(App.itemRow('مسح البيانات المحفوظة', 'بيمسح كل حاجة محفوظة على الجهاز', function () {
    App.confirm({
      title: 'مسح البيانات المحفوظة',
      msg: 'هيتم مسح كل حاجة محفوظة على الجهاز:\n• الثيم وحجم الخط والخلفيات\n• المدينة وطريقة حساب المواقيت وصوت الأذان وتنبيه ما قبل الأذان\n• الورد والختمة والعدّاد وعدّاد الصلاة على النبي ومتابعة العبادات\n• موضع القراءة والوقفة المحفوظة والقارئ المختار\n• الكتب المحمّلة وإعداداتها\n\nده مش بيمسح الصوتيات اللي نزّلتها. مفيش رجوع بعد المسح.',
      ok: 'امسح',
      onOk: function () {
        try { window.localStorage.clear(); } catch (e) {}
        App.toast('تم مسح البيانات المحفوظة');
        App.render();
      }
    });
  }, { icon: App.IC.list }));
};
