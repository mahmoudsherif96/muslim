/* ===== مسلم — screens part 2: prayer, qibla, adhkar, adhan, tasbih, reciters ===== */
App.PRAYER_ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

App.screens.prayer = function (v) {
  App.setTab('prayer');
  var s = App.settings();
  App.title('مواقيت الصلاة', s.city.n + ' · ' + App.METHODS[s.method].name);
  var t = App.todayTimes();
  var nowH = new Date().getHours() + new Date().getMinutes() / 60;

  var head = App.el('div', 'hero');
  var np = App.nextPrayer();
  head.innerHTML = '<div class="hero-top"><div><div class="hero-label">الصلاة القادمة</div>' +
    '<div class="hero-prayer">' + np.name + '</div><div class="hero-time">' + App.fmtTime(np.hours, np.key) + '</div></div>' +
    '<div class="hero-count">بعد<b>' + App.durAr(np.mins) + '</b></div></div>' +
    '<div class="hero-dates"><span>' + App.hijriLabel() + '</span><span>' + App.gregLabel() + '</span></div>';
  try { head.style.setProperty('--hero-img', 'url("' + App.bgAbs(App.bgOf('prayer', np.key)) + '")'); } catch (e0) {}
  v.appendChild(head);
  App.heroTick(head);
  App.prayerAyahCard(np.key, v);

  var iqMin = App.iqamaMinutes();
  var table = App.el('div', 'ptable');
  table.style.marginTop = '14px';
  for (var i = 0; i < App.PRAYER_ORDER.length; i++) {
    var k = App.PRAYER_ORDER[i];
    var row = App.el('div', 'prow' + (np.key === k ? ' now' : ''));
    /* الشروق مش صلاة ومفيش له إقامة */
    var isPrayer = (k !== 'sunrise');
    var iq = (isPrayer && t[k] !== null && iqMin[k] !== undefined) ? (t[k] + iqMin[k] / 60) : null;
    row.innerHTML = '<div class="nm">' + App.NAMES[k] +
      (iq !== null ? '<span class="muted" style="font-size:var(--fs-xs);display:block">الإقامة ' + App.fmtTime(iq, k) + '</span>' : '') +
      '</div><div class="tm">' + App.fmtTime(t[k], k) + '</div>';
    table.appendChild(row);
  }
  v.appendChild(table);

  /* ---- الشمس: الشروق والغروب وطول النهار ---- */
  var sunCard = App.el('div', 'card');
  var dayLen = (t.maghrib !== null && t.sunrise !== null) ? (t.maghrib - t.sunrise) : null;
  sunCard.innerHTML = '<div class="section-title" style="margin:0 2px 8px">الشمس</div>' +
    '<div class="row" style="justify-content:space-between"><span class="muted">الشروق</span><b class="gold">' + App.fmtTime(t.sunrise, 'sunrise') + '</b></div>' +
    '<div class="row" style="justify-content:space-between;margin-top:6px"><span class="muted">الغروب</span><b class="gold">' + App.fmtTime(t.maghrib, 'maghrib') + '</b></div>' +
    '<div class="row" style="justify-content:space-between;margin-top:6px"><span class="muted">طول النهار</span><b>' +
      (dayLen === null ? '—' : App.num(String(Math.floor(dayLen))) + ' س ' + App.num(App.pad(Math.round((dayLen % 1) * 60))) + ' د') + '</b></div>';
  v.appendChild(sunCard);

  /* ---- الليل والضحى: الثلث الأخير ووقت الضحى ---- */
  var lt = App.lastThirdStart(t);
  var du = App.duhaWindow(t);
  var nightCard = App.el('div', 'card');
  nightCard.innerHTML = '<div class="section-title" style="margin:0 2px 8px">الليل والضحى</div>' +
    '<div class="row" style="justify-content:space-between"><span class="muted">بداية الثلث الأخير من الليل</span><b class="gold">' +
      (lt === null ? '—' : App.fmtTime(lt, 'fajr')) + '</b></div>' +
    '<div class="row" style="justify-content:space-between;margin-top:6px"><span class="muted">الضحى</span><b>' +
      (du === null ? '—' : App.fmtTime(du.from, 'sunrise') + ' — ' + App.fmtTime(du.to, 'dhuhr')) + '</b></div>' +
    '<div class="muted" style="font-size:var(--fs-xs);margin-top:8px;line-height:1.8">الثلث الأخير محسوب من المغرب لفجر الغد، والضحى من بعد الشروق بربع ساعة لحد قبل الظهر بعشر دقايق.</div>';
  v.appendChild(nightCard);

  /* لو النظام مانع شاشة الأذان فوق القفل، بنعرض سطر واحد يفتح الإعداد */
  try {
    if (window.Android && Android.canFullScreen && !Android.canFullScreen()) {
      v.appendChild(App.itemRow('شاشة الأذان فوق شاشة القفل', 'مسموحش لسه — اضغط للسماح',
        function () { try { Android.openFullScreenSettings(); } catch (e) {} }, { icon: App.IC.bell, compact: true }));
    }
  } catch (e) {}

  var rowT = App.el('div', 'row');
  rowT.style.marginTop = '10px';
  var bMonth = App.el('button', 'btn sm ghost', 'مواقيت الشهر');
  var bAdj = App.el('button', 'btn sm ghost', 'تعديل الدقائق');
  rowT.appendChild(bMonth); rowT.appendChild(bAdj);
  v.appendChild(rowT);
  var bIq = App.el('button', 'btn sm ghost', 'دقائق الإقامة');
  rowT.appendChild(bIq);
  bMonth.onclick = function () { App.go('timetable'); };
  bAdj.onclick = openAdj;
  bIq.onclick = openIqama;

  
/* ---- تعديل دقائق الإقامة لكل صلاة ---- */
function openIqama() {
  var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
  var cur = App.iqamaMinutes();
  var keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var h = '<div class="section-title" style="margin-top:0">دقائق الإقامة بعد الأذان</div>' +
    '<div class="muted" style="margin:0 4px 10px;font-size:var(--fs-xs)">بتحسب إقامة مسجدك بعد الأذان بكام دقيقة. بتظهر تحت كل صلاة في شاشة المواقيت.</div>';
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    h += '<div class="row" style="justify-content:space-between;margin-top:8px">' +
      '<span>' + App.NAMES[k] + '</span>' +
      '<span class="row" style="gap:8px"><button class="btn sm ghost" data-k="' + k + '" data-d="-1">−</button>' +
      '<b id="iqv-' + k + '" style="min-width:44px;text-align:center">' + App.num(String(cur[k])) + '</b>' +
      '<button class="btn sm ghost" data-k="' + k + '" data-d="1">+</button></span></div>';
  }
  h += '<div class="row" style="margin-top:14px"><button class="btn" id="iqDone">تم</button></div>';
  inner.innerHTML = h;
  sh.classList.remove('hidden');
  var bs = inner.querySelectorAll('button[data-k]');
  for (var j = 0; j < bs.length; j++) {
    bs[j].onclick = function () {
      var k2 = this.getAttribute('data-k'), d2 = Number(this.getAttribute('data-d'));
      var st = App.settings();
      var iq = App.iqamaMinutes();
      iq[k2] = Math.max(0, Math.min(60, iq[k2] + d2));
      st.iqama = iq;
      App.saveSettings();
      inner.querySelector('#iqv-' + k2).textContent = App.num(String(iq[k2]));
    };
  }
  inner.querySelector('#iqDone').onclick = function () {
    sh.classList.add('hidden');
    App.render();
  };
}

/* ---- إعدادات الأذان (مدمجة في شاشة المواقيت) ---- */
  var ap = App.adhanPref();
  v.appendChild(App.el('div', 'section-title', 'إعدادات الأذان'));
  var acard = App.el('div', 'card');
  var notifTxt = s.notifOn ? ('قبل ' + App.num(String(s.notif)) + ' دقيقة') : 'متوقف';
  acard.innerHTML = '<div class="row" id="notifRow" style="cursor:pointer"><div class="grow"><div style="font-size:var(--fs-s)">التنبيه قبل الأذان</div>' +
    '<div class="muted" style="font-size:var(--fs-xs)">' + notifTxt + '</div></div>' +
    '<button class="btn sm ghost" id="notifBtn">تغيير</button></div>' +
    '<div class="row" style="margin-top:10px"><div class="grow"><div style="font-size:var(--fs-s)">وضع صامت (اهتزاز فقط)</div></div>' +
    '<button class="btn sm ' + (ap.vibrate ? 'solid' : 'ghost') + '" id="vibBtn">' + (ap.vibrate ? 'مفعّل' : 'متوقف') + '</button></div>' +
    '<div class="row" style="margin-top:10px"><div class="grow"><div style="font-size:var(--fs-s)">صوت الأذان</div>' +
    '<div class="muted" style="font-size:var(--fs-xs)">' + App.esc(ap.label || 'أذان افتراضي') + '</div></div>' +
    '</div>' +
    '<div class="row" style="margin-top:12px">' +
    '<button class="btn sm solid" id="testBtn">جرّب الأذان</button>' +
    '<button class="btn sm ghost" id="stopBtn">إيقاف</button></div>';
  v.appendChild(acard);
  acard.querySelector('#vibBtn').onclick = function () {
    ap.vibrate = !ap.vibrate;
    App.saveSettings(); App.pushAdhan(); App.render();
  };
  /* قائمة اختيار صوت الأذان — ظاهرة كاملة هنا، بمعاينة لكل صوت */
  var sndTitle = App.el('div', 'section-title', 'اختيار صوت الأذان');
  v.appendChild(sndTitle);
  var sndList = App.el('div', App.listClass());
  v.appendChild(sndList);
  App.load('data/adhan.json', function (d) {
    for (var i = 0; i < d.adhan.length; i++) {
      (function (a) {
        var on = ap.sound === a.file;
        var el = App.itemRow(a.name, 'المدة ' + a.dur, function () {
          ap.sound = a.file; ap.label = a.name;
          App.saveSettings(); App.pushAdhan(); App.render();
          App.toast('تم اختيار ' + a.name);
        }, { num: i + 1, badge: on ? 'مختار' : '', badgeOk: on });
        var play = App.el('button', 'mini', '▶');
        play.style.marginRight = '4px';
        play.onclick = function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          var itA = App.packById(a.id);
          if (itA) { App.packPlay(itA, a.name); }
          else if (App.packStream({ file: 'adhan/' + a.file })) { App.audio.play([App.packStream({ file: 'adhan/' + a.file })], 0, a.name); }
          else App.toast('لينك الحزمة مش متظبّط');
          App.showPlayer(a.name, 'معاينة الأذان');
        };
        el.insertBefore(play, el.querySelector('.arrow'));
        sndList.appendChild(el);
      })(d.adhan[i]);
    }
    App.localize(sndList);
  });
  var notifTap = function () {
    var opts = [0, 5, 10, 15, 20, 30];
    var i = opts.indexOf(s.notif || 0);
    var next = opts[(i + 1) % opts.length];
    s.notif = next; s.notifOn = next > 0;
    App.saveSettings(); App.pushAdhan(); App.render();
    App.toast(next > 0 ? ('التنبيه قبل الأذان ' + next + ' دقيقة') : 'التنبيه قبل الأذان متوقف');
  };
  acard.querySelector('#notifBtn').onclick = function (e) { if (e && e.stopPropagation) e.stopPropagation(); notifTap(); };
  acard.querySelector('#notifRow').onclick = notifTap;
  acard.querySelector('#testBtn').onclick = function () {
    try {
      if (window.Android && Android.testAdhan) { Android.testAdhan('adhan/' + ap.sound); return; }
    } catch (e) {}
    var itT = App.packById((ap.sound || '').replace('.mp3',''));
    if (itT) App.packPlay(itT, ap.label);
    else if (App.packStream({ file: 'adhan/' + ap.sound })) App.audio.play([App.packStream({ file: 'adhan/' + ap.sound })], 0, ap.label);
    else App.toast('نزّل صوت الأذان الأول من مكتبة الأصوات');
    App.showPlayer(ap.label, 'تجربة الأذان');
  };
  acard.querySelector('#stopBtn').onclick = function () {
    try { if (window.Android && Android.stopAdhan) Android.stopAdhan(); } catch (e) {}
    App.audio.stop();
    App.toast('تم الإيقاف');
  };

  var row2 = App.el('div', 'row');
  row2.style.marginTop = '12px';
  var bCity = App.el('button', 'btn sm', 'تغيير المدينة');
  var bMethod = App.el('button', 'btn sm ghost', 'طريقة الحساب');
  var bQibla = App.el('button', 'btn sm ghost', 'القبلة');
  row2.appendChild(bCity); row2.appendChild(bMethod); row2.appendChild(bQibla);
  v.appendChild(row2);

  bCity.onclick = function () { App.cityPicker(); };
  bMethod.onclick = function () { App.methodPicker(); };
  bQibla.onclick = function () { App.go('qibla'); };

  App.pushWidget();
  v.appendChild(App.srcNote('الحساب فلكي محلي داخل التطبيق (لا يحتاج إنترنت): زوايا الفجر والعشاء حسب الطريقة المختارة، والظهر بالزوال. قد يختلف دقيقة أو دقيقتين عن تقويم مسجدك.'));
  App.relatedSections(v, ['quran','prayer','adhkar','hadith','library','arkan']);
};

App.cityPicker = function () {
  var sh = App.$('sheet');
  var inner = sh.querySelector('.sheet-inner');
  inner.innerHTML = '<div class="section-title" style="margin-top:0">اختر المدينة</div>' +
    '<div class="searchbar"><span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="cityq" placeholder="ابحث عن مدينة..."></div>' +
    '<div id="citylist" class="list"></div>';
  sh.classList.remove('hidden');
  var s = App.settings();
  App.load('data/cities.json', function (d) {
    var list = inner.querySelector('#citylist');
    function draw() {
      var q = (inner.querySelector('#cityq').value || '').trim();
      list.innerHTML = '';
      var shown = 0;
      var rows = [];
      var qn = App.norm(q);
      for (var i = 0; i < d.cities.length; i++) {
        var c = d.cities[i];
        if (q) {
          var nm = App.norm(c.ar || c.n);
          var lat = (c.n || '').toLowerCase();
          if (nm.indexOf(qn) < 0 && lat.indexOf(q.toLowerCase()) < 0 && (c.c || '').indexOf(q) < 0) continue;
        }
        rows.push(c);
      }
      rows.sort(function (a, b) {
        var ea = (a.c === 'مصر') ? 0 : 1, eb = (b.c === 'مصر') ? 0 : 1;
        if (ea !== eb) return ea - eb;
        return (b.p || 0) - (a.p || 0);
      });
      for (var j = 0; j < rows.length && shown < 60; j++, shown++) {
        (function (c) {
          var arName = c.ar || c.n;
          var paren = /\)\s*$/.test(arName);
          var sub = paren ? '' : (c.c + (c.ar && c.ar !== c.n ? ' · ' + c.n : ''));
          list.appendChild(App.itemRow(arName, sub, function () {
            s.city = c; App.saveSettings();
            sh.classList.add('hidden');
            App.render();
            App.toast('تم اختيار ' + c.n);
          }, { icon: App.IC.compass }));
        })(rows[j]);
      }
      if (!shown) list.innerHTML = '<div class="empty">لا نتائج</div>';
    }
    inner.querySelector('#cityq').oninput = draw;
    draw();
    App.localize(inner);
  });
};

App.methodPicker = function () {
  var sh = App.$('sheet');
  var inner = sh.querySelector('.sheet-inner');
  var s = App.settings();
  var h = '<div class="section-title" style="margin-top:0">طريقة حساب المواقيت</div><div class="list">';
  var keys = ['egypt', 'mwl', 'ummqura', 'isna', 'karachi', 'dubai', 'kuwait', 'qatar', 'turkey', 'singapore'];
  inner.innerHTML = h + '</div>';
  var list = inner.querySelector('.list');
  for (var i = 0; i < keys.length; i++) {
    (function (k) {
      list.appendChild(App.itemRow(App.METHODS[k].name, (s.method === k ? 'مختارة حاليًا' : ''), function () {
        s.method = k; App.saveSettings(); sh.classList.add('hidden'); App.render();
      }, { icon: App.IC.clock }));
    })(keys[i]);
  }
  var sub = App.el('div', 'section-title', 'مذهب العصر');
  inner.appendChild(sub);
  var l2 = App.el('div', App.listClass());
  inner.appendChild(l2);
  l2.appendChild(App.itemRow('الجمهور (شافعي ومالكي وحنبلي)', s.asr === 'shafi' ? 'مختار' : '', function () {
    s.asr = 'shafi'; App.saveSettings(); sh.classList.add('hidden'); App.render();
  }, { icon: App.IC.mosque }));
  l2.appendChild(App.itemRow('الحنفي', s.asr === 'hanafi' ? 'مختار' : '', function () {
    s.asr = 'hanafi'; App.saveSettings(); sh.classList.add('hidden'); App.render();
  }, { icon: App.IC.mosque }));
  sh.classList.remove('hidden');
  App.localize(inner);
};

/* ---------------- QIBLA ---------------- */
/* ===== القبلة: بوصلة حقيقية بموقع الجهاز واتجاهه ===== */
App.QIBLA_FRESH_MS = 10 * 60 * 1000;

App.qiblaStop = function () {
  try { if (window.Android && Android.stopHeading) Android.stopHeading(); } catch (e) {}
  if (App._qiblaOrient) {
    try { window.removeEventListener('deviceorientationabsolute', App._qiblaOrient, true); } catch (e) {}
    try { window.removeEventListener('deviceorientation', App._qiblaOrient, true); } catch (e) {}
    App._qiblaOrient = null;
  }
};

App.screens.qibla = function (v) {
  App.qiblaStop();
  App.title('اتجاه القبلة', '');
  var s = App.settings();
  var fix = App.store.get('qiblaFix', null);
  var now = Date.now();
  var fresh = !!(fix && fix.ts && (now - fix.ts) < App.QIBLA_FRESH_MS);
  var use = fresh ? fix : { la: s.city.la, lo: s.city.lo, src: 'city', n: s.city.n };
  var bearing = App.qiblaBearing(use.la, use.lo);

  var box = App.el('div', 'card');
  var head = App.el('div', 'center');
  head.innerHTML = '<div style="font-size:var(--fs-xl);color:var(--gold2);font-weight:700">' + Math.round(bearing) + '°</div>' +
    '<div class="muted" style="margin-top:2px">من الشمال باتجاه الكعبة (' + App.dirName(bearing) + ')</div>';
  box.appendChild(head);

  var comp = App.el('div', 'compass');
  comp.innerHTML = '<div class="rose" id="qrose">' +
    '<svg viewBox="0 0 128 128" width="204" height="204" font-family="Cairo, sans-serif">' +
    '<circle cx="64" cy="64" r="44" fill="none" stroke="rgba(216,178,106,.25)" stroke-width="1"/>' +
    '<text x="64" y="10" text-anchor="middle" font-size="9" fill="#C8A96A">شمال</text>' +
    '<text x="64" y="126" text-anchor="middle" font-size="9" fill="#7E8C86">جنوب</text>' +
    '<text x="121" y="67" text-anchor="start" font-size="9" fill="#7E8C86">شرق</text>' +
    '<text x="7" y="67" text-anchor="end" font-size="9" fill="#7E8C86">غرب</text>' +
    '<g id="qneedle" transform="rotate(0 64 64)">' +
    '<path d="M64 22 L71 64 L64 59 L57 64 Z" fill="#D8B26A"/>' +
    '<path d="M64 106 L57 64 L64 69 L71 64 Z" fill="rgba(255,255,255,.16)"/>' +
    '</g></svg></div>';
  box.appendChild(comp);
  v.appendChild(box);

  var rose = comp.querySelector('#qrose');
  var needle = comp.querySelector('#qneedle');
  needle.setAttribute('transform', 'rotate(' + bearing + ' 64 64)');

  /* سطور الحالة: مصدر الموقع ودقته وعمره */
  var info = App.el('div', 'card');
  info.style.marginTop = '10px';
  v.appendChild(info);
  function paintInfo(msg) {
    var h = '';
    if (use.src === 'device') {
      var ageMin = Math.max(0, Math.round((now - use.ts) / 60000));
      h += '<div style="font-size:var(--fs-s);line-height:1.9"><b class="gold">الموقع:</b> موقع جهازك الحالي</div>' +
        '<div class="muted" style="font-size:var(--fs-xs);margin-top:4px;line-height:1.8">دقة الموقع ±' + App.num(String(Math.round(use.acc || 0))) + ' متر' +
        (ageMin > 0 ? ' · آخر تحديث قبل ' + App.num(String(ageMin)) + ' دقيقة' : ' · آخر تحديث دلوقتي') + '</div>';
    } else {
      h += '<div style="font-size:var(--fs-s);line-height:1.9"><b class="gold">الموقع:</b> المدينة المختارة — ' + App.esc(s.city.n) + '</div>' +
        '<div class="muted" style="font-size:var(--fs-xs);margin-top:4px;line-height:1.8">دي مش إحداثيات جهازك. اضغط «استخدم موقعي» عشان تبقى من مكانك انت.</div>';
    }
    if (msg) h += '<div class="muted" style="font-size:var(--fs-xs);margin-top:6px;line-height:1.8">' + App.esc(msg) + '</div>';
    info.innerHTML = h;
  }
  paintInfo(fresh ? '' : (fix ? 'آخر موقع محفوظ قديم — بنعرض المدينة لحد ما نحدّث.' : ''));

  var btn = App.el('button', 'btn block', 'استخدم موقعي الحالي');
  btn.style.marginTop = '12px';
  v.appendChild(btn);

  var status = App.el('div', 'center muted');
  status.style.cssText = 'margin-top:10px;font-size:var(--fs-xs);line-height:1.9;min-height:18px';
  v.appendChild(status);

  function locate(auto) {
    btn.textContent = 'جارٍ تحديد الموقع...';
    if (auto) status.textContent = 'بنجيب موقعك...';
    App.getLocation(function (lat, lon, acc, ts) {
      App.store.set('qiblaFix', { la: lat, lo: lon, acc: acc || 0, ts: ts || Date.now(), src: 'device' });
      App.go('qibla', {}, true);
      App.toast('تم تحديد موقعك');
    }, function (msg) {
      btn.textContent = 'استخدم موقعي الحالي';
      /* مش بنقول «تعذر» — القبلة شغالة من المدينة المختارة، وبنقول للمستخدم إيه اللي ناقص */
      var denied = (msg && (msg.indexOf('لم يتم السماح') >= 0 || msg.indexOf('denied') >= 0));
      status.innerHTML = 'بنعرض اتجاه القبلة من مدينتك: <b class="gold">' + App.esc(s.city.n) + '</b>' +
        (denied ? ' — إذن الموقع مقفول.' : ' — مفيش إشارة موقع دلوقتي.') +
        ' <a href="#" id="qPerm" style="color:var(--gold2);text-decoration:underline">فعّل إذن الموقع</a>';
      var qp = document.getElementById('qPerm');
      if (qp) qp.onclick = function (e) {
        e.preventDefault();
        try {
          if (window.Android && Android.hasLocation && !Android.hasLocation()) { Android.openAppSettings(); return; }
          if (window.Android && Android.requestLocation) { locate(false); return; }
        } catch (er) {}
        locate(false);
      };
    });
  }
  btn.onclick = function () { locate(false); };
  /* مبنطلبش الموقع تلقائيًا — القبلة شغالة من المدينة، والمستخدم هو اللي يختار */

  /* ---- الاتجاه: بوصلة الجهاز ---- */
  var gotHeading = false, lowAcc = false, hdg = 0;
  var calib = App.el('div', 'muted');
  calib.style.cssText = 'margin-top:8px;font-size:var(--fs-xs);line-height:1.9;text-align:center;color:var(--gold2)';
  v.appendChild(calib);

  function applyHeading(deg, acc) {
    gotHeading = true;
    hdg = deg;
    rose.style.transform = 'rotate(' + (-deg) + 'deg)';
    rose.style.transition = 'transform .12s linear';
    lowAcc = (typeof acc === 'number' && acc <= 1);
    calib.textContent = lowAcc ? 'دقة البوصلة ضعيفة — حرّك الهاتف على شكل ٨ في الهوا كام مرة.' : '';
    if (status.textContent && status.textContent.indexOf('بوصلة') >= 0) status.textContent = '';
  }

  window.__hdg = applyHeading;

  var hasBridgeCompass = false;
  try { hasBridgeCompass = !!(window.Android && Android.watchHeading && (!Android.hasCompass || Android.hasCompass())); } catch (e) { hasBridgeCompass = false; }

  if (hasBridgeCompass) {
    try { Android.watchHeading(); } catch (e) {}
  } else if (window.DeviceOrientationEvent) {
    App._qiblaOrient = function (e) {
      var h = null, acc = 3;
      if (e.webkitCompassHeading !== undefined && e.webkitCompassHeading !== null) {
        h = e.webkitCompassHeading;
        if (e.webkitCompassAccuracy !== undefined && e.webkitCompassAccuracy !== null && e.webkitCompassAccuracy >= 0) {
          acc = e.webkitCompassAccuracy <= 15 ? 3 : (e.webkitCompassAccuracy <= 30 ? 2 : 1);
        }
      } else if (e.absolute && e.alpha !== null && e.alpha !== undefined) {
        h = 360 - e.alpha;
      } else if (e.alpha !== null && e.alpha !== undefined) {
        h = 360 - e.alpha;
      }
      if (h !== null) applyHeading((h + 360) % 360, acc);
    };
    try { window.addEventListener('deviceorientationabsolute', App._qiblaOrient, true); } catch (e) {}
    try { window.addEventListener('deviceorientation', App._qiblaOrient, true); } catch (e) {}
  }

  /* لو مفيش حساس خالص: نقولها صريحة ونسبت الرقم */
  setTimeout(function () {
    if (gotHeading) return;
    if (!hasBridgeCompass && !App._qiblaOrient) {
      status.textContent = 'جهازك مافيهوش حساس اتجاه (بوصلة) — الرقم فوق هو الزاوية من الشمال، استخدم بوصلة خارجية.';
      return;
    }
    /* الحساس موجود بس مفيش قراءة فعلية: بعد ٣ ثواني نقولها صريحة بدل ما نفضل مستنيين */
    status.textContent = 'مفيش قراءة اتجاه جاية من الجهاز — يعني مفيش بوصلة شغالة. الرقم فوق هو الزاوية من الشمال، استخدم بوصلة خارجية.';
  }, 3000);

  v.appendChild(App.srcNote('اتجاه القبلة محسوب من إحداثياتك إلى إحداثيات الكعبة (٢١٫٤٢٢٥ شمالًا، ٣٩٫٨٢٦٢ شرقًا) بمعادلة الدائرة العظمى. البوصلة بتقرأ حساس الجهاز، وممكن تحتاج تحريك الهاتف على شكل ٨ لو الدقة ضعيفة.'));
};

App.getLocation = function (ok, fail) {
  try {
    if (window.Android && Android.requestLocation) {
      window.__loc = function (status, lat, lon, acc, ts) {
        if (status === 'ok') ok(lat, lon, acc, ts);
        else fail(status === 'denied' ? 'لم يتم السماح بالوصول للموقع' : 'تعذر تحديد الموقع');
      };
      Android.requestLocation('__loc');
      return;
    }
  } catch (e) {}
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(function (p) {
      ok(p.coords.latitude, p.coords.longitude, p.coords.accuracy, p.timestamp);
    }, function () { fail('تعذر تحديد الموقع'); }, { timeout: 12000, enableHighAccuracy: true });
  } else fail('الجهاز لا يدعم تحديد الموقع');
};

/* ---------------- ADHKAR ---------------- */
App.screens.adhkar = function (v) {
  App.setTab('adhkar');
  App.title('الأذكار', 'حصن المسلم');
  var bar = App.el('div', 'searchbar', '<span class="gold"><svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-3px"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.4 16.4L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><input id="adhq" placeholder="ابحث في الأذكار">');
  v.appendChild(bar);
  var list = App.el('div', App.listClass());
  v.appendChild(list);
  App.load('data/adhkar.json', function (d) {
    function draw() {
      var q = (App.$('adhq').value || '').trim();
      list.innerHTML = '';
      var shown = 0;
      for (var i = 0; i < d.cats.length; i++) {
        var c = d.cats[i];
        var hit = !q || c.t.indexOf(q) >= 0;
        if (!hit) {
          for (var k = 0; k < c.items.length; k++) {
            if (c.items[k].indexOf(q) >= 0) { hit = true; break; }
          }
        }
        if (!hit) continue;
        shown++;
        (function (c, i) {
          list.appendChild(App.itemRow(c.t, App.num(String(c.items.length)) + ' ' + App.dhikrWord(c.items.length), function () {
            App.go('adhkarCat', { i: i });
          }, { icon: App.IC.beads, img: App.coverURI ? App.coverURI(c.t, 'أذكار', 'adhkar' + c.t, 'adhkar', 'thumb') : null }));
        })(c, i);
      }
      if (!shown) list.innerHTML = '<div class="empty">لا نتائج</div>';
    }
    App.$('adhq').oninput = draw;
    draw();
  });
};

/* ===== الأذكار الناطقة: ملفات adhkar/<set>/<رقم>.mp3 (الترقيم من ١) ===== */
App.ADHKAR_SETS = {
  istiqaz: { cat: 2,   label: 'أذكار الاستيقاظ' },
  nawm:    { cat: 29,  label: 'أذكار النوم' },
  salat:   { cat: 108, label: 'الصلاة على النبي' },
  sabah:   { cat: 28,  label: 'أذكار الصباح' },
  masaa:   { cat: 28,  label: 'أذكار المساء' }
};

App.screens.adhkarCat = function (v, p) {
  App.title('الأذكار', '');
  try {
    var bn = App.el('div', 'adh-banner');
    bn.style.backgroundImage = 'url("' + App.bgAbs(App.bgOf('adhkar')) + '")';
    bn.innerHTML = '<b>الأذكار</b>';
    v.appendChild(bn);
  } catch (e1) {}
  App.load('data/adhkar.json', function (d) {
    var c = d.cats[p.i];
    App.title(c.t, App.num(String(c.items.length)) + ' ' + App.dhikrWord(c.items.length));
    var counters = App.store.get('adhkarCount', {});
    App._adhkarSet = null;
    for (var sk in App.ADHKAR_SETS) {
      var st0 = App.ADHKAR_SETS[sk];
      if (st0.cat !== p.i) continue;
      if (sk === 'sabah' || sk === 'masaa') { if (!App._adhkarSet) App._adhkarSet = (p.set || 'sabah'); }
      else App._adhkarSet = sk;
    }
    try { if (bn && App._adhkarSet) bn.style.backgroundImage = 'url("' + App.bgAbs(App.bgOf('adhkar', App._adhkarSet)) + '")'; } catch (e2) {}
    /* زرارَي الصباح/المساء بره شرط الصوت — التبديل لازم يشتغل دايمًا */
    var swBar = null;
    if (p.i === 28) {
      swBar = App.el('div', 'row');
      swBar.style.margin = '0 2px 10px';
      var bM0 = App.el('button', 'btn sm ' + (App._adhkarSet === 'sabah' ? 'solid' : 'ghost'), 'الصباح');
      var bE0 = App.el('button', 'btn sm ' + (App._adhkarSet === 'masaa' ? 'solid' : 'ghost'), 'المساء');
      bM0.onclick = function () { App.go('adhkarCat', { i: 28, set: 'sabah' }, true); };
      bE0.onclick = function () { App.go('adhkarCat', { i: 28, set: 'masaa' }, true); };
      swBar.appendChild(bM0); swBar.appendChild(bE0);
      v.appendChild(swBar);
    }
    if (App._adhkarSet && App.adhkarHasAudio(App._adhkarSet)) {
      var bar = App.el('div', 'row');
      bar.style.margin = '0 2px 12px';
      var bAll = App.el('button', 'btn sm solid', '▶ شغّل المجموعة');
      bAll.onclick = function () {
        var m = App.packMapFor(App._adhkarSet) || [];
        var list = [];
        for (var q = 0; q < m.length; q++) {
          var it0 = App.packById(m[q].id);
          if (!it0) continue;
          list.push(App.packHas(it0) ? App.packLocal(it0) : App.packStream(it0));
        }
        if (!list.length) { App.toast('مفيش صوت للمجموعة دي'); return; }
        App.audio.play(list, 0, c.t);
        App.showPlayer(c.t, 'أذكار');
      };
      bar.appendChild(bAll);
      v.appendChild(bar);
    } else if (App._adhkarSet) {
      var noA = App.el('div', 'muted', 'الصوت مش متوفر لـ«' + (App.ADHKAR_SETS[App._adhkarSet] || {}).label + '» لسه — النص كامل تحت');
      noA.style.cssText = 'font-size:var(--fs-xs);margin:0 2px 12px;line-height:1.8';
      v.appendChild(noA);
    }
    for (var i = 0; i < c.items.length; i++) {
      (function (txt, i) {
        var card = App.el('div', 'card');
        card.style.marginBottom = '10px';
        var ref = (c.ref && c.ref[i]) ? String(c.ref[i]) : '';
        var refLine = '';
        if (ref && !/حرر في|حُرِّر/.test(ref)) {
          refLine = /^المؤلف/.test(ref)
            ? '<div class="muted" style="margin-top:8px">' + App.esc(ref) + '</div>'
            : '<div class="muted" style="margin-top:8px">التخريج: ' + App.esc(ref) + '</div>';
        }
        var isIntro = /المقدمة/.test(c.t);
        var audioSet = App._adhkarSet || null;
        var playBtn = '';
        if (audioSet && App.adhkarItemFor(audioSet, i)) {   /* زرار الصوت بس لو الذكر له ملف جوّه الـAPK */
          playBtn = '<div class="row" style="margin-top:10px"><button class="btn sm ghost" data-play="' + i + '">▶ اسمع</button>' +
            '<button class="btn sm ghost" data-next="' + i + '">التالي</button></div>';
        }
        card.innerHTML = '<div class="qtext" style="font-size:var(--fs-l);line-height:1.95">' + App.esc(txt) + '</div>' +
          refLine + playBtn +
          (isIntro ? '' : '<div class="row" style="margin-top:10px"><div class="muted" id="cntlbl' + i + '">' +
          ((counters[c.t + '#' + i] || 0) > 0 ? ('سبّحت: <b class="gold" id="cnt' + i + '">' + counters[c.t + '#' + i] + '</b> مرة')
            : '<span id="cnt' + i + '" style="display:none">0</span>لسه ما سبّحتش') + '</div>' +
          '<button class="btn sm" data-inc="' + i + '" style="margin-right:auto">سبّح</button></div>');
        v.appendChild(card);
        var pb = card.querySelector('[data-play]');
        if (pb) pb.onclick = function () {
          var it2 = App.adhkarItemFor(audioSet, i);
          if (!it2) { App.toast('الذكر ده مالوش تسجيل'); return; }
          App.packPlay(it2, c.t);
        };
        var nb = card.querySelector('[data-next]');
        if (nb) nb.onclick = function () { App.audio.next(); };
        var incBtn = card.querySelector('[data-inc]');
        if (incBtn) incBtn.onclick = function () {
          var key = c.t + '#' + i;
          counters[key] = (counters[key] || 0) + 1;
          App.store.set('adhkarCount', counters);
          var cEl = card.querySelector('#cnt' + i);
          var lEl = card.querySelector('#cntlbl' + i);
          if (cEl) { cEl.textContent = counters[key]; cEl.style.display = ''; }
          if (lEl) lEl.innerHTML = 'سبّحت: <b class="gold">' + counters[key] + '</b> مرة';
          App.vibrate(10);
        };
      })(c.items[i], i);
    }
    v.appendChild(App.srcNote('حصن المسلم من أذكار الكتاب والسنة — سعيد بن علي بن وهف القحطاني.'));
  App.relatedSections(v, ['quran','prayer','adhkar','hadith','library','arkan']);
  });
};

/* ---------------- ADHAN SOUNDS ---------------- */
/* قائمة اختيار صوت في شيت */
App.adhanPicker = function (title, current, onPick) {
  var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
  App.load('data/adhan.json', function (d) {
    var h = '<div class="section-title" style="margin-top:0">' + App.esc(title) + '</div><div class="list">';
    for (var i = 0; i < d.adhan.length; i++) {
      var a = d.adhan[i];
      h += '<div class="item" data-f="' + App.esc(a.file) + '">' +
        '<div class="num">' + App.num(String(i + 1)) + '</div>' +
        '<div class="grow"><div class="t">' + App.esc(a.name) + '</div>' +
        '<div class="s">' + App.esc(a.note || ('مدة ' + a.dur)) + '</div></div>' +
        (a.file === current ? '<div class="badge ok">مختار</div>' : '') + '</div>';
    }
    h += '</div><button class="btn ghost block" id="apClose" style="margin-top:10px">إغلاق</button>';
    inner.innerHTML = h;
    sh.classList.remove('hidden');
    App.localize(inner);
    var items = inner.querySelectorAll('.item');
    for (var k = 0; k < items.length; k++) {
      (function (el) {
        el.onclick = function () { sh.classList.add('hidden'); onPick(el.getAttribute('data-f')); };
      })(items[k]);
    }
    inner.querySelector('#apClose').onclick = function () { sh.classList.add('hidden'); };
  });
};

App.screens.adhan = function (v) {
  App.title('أصوات الأذان', '');
  var d = App.state.data['data/adhan.json'];
  function draw(data) {
    var ap = App.adhanPref();
    /* العدد من البيانات نفسها، مش مكتوب في الكود */
    var n = (data.adhan || []).length;
    App.title('أصوات الأذان', App.num(String(n)) + ' ' + (n === 1 ? 'تسجيل' : 'تسجيلات'));
    function nameOf(file) {
      for (var i = 0; i < data.adhan.length; i++) if (data.adhan[i].file === file) return data.adhan[i].name;
      return file || '';
    }

    /* صوت لكل صلاة: الافتراضي فوق، وبعده خمس صلوات */
    v.appendChild(App.el('div', 'section-title', 'صوت لكل صلاة'));
    var per = ap.per || {};
    var perList = App.el('div', App.listClass());
    v.appendChild(perList);

    perList.appendChild(App.itemRow('الصوت الافتراضي', nameOf(ap.sound) + ' — بيمشي على أي صلاة مالهاش صوت مخصص',
      function () {
        App.adhanPicker('الصوت الافتراضي لكل الصلوات', ap.sound, function (f) {
          ap.sound = f; ap.label = nameOf(f);
          App.saveSettings(); App.pushAdhan(); App.render();
          App.toast('الصوت الافتراضي: ' + nameOf(f));
        });
      }, { icon: App.IC.star, badge: 'افتراضي' }));

    var keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (var i = 0; i < keys.length; i++) {
      (function (k) {
        var cur = per[k] || '';
        var sub = cur ? nameOf(cur) : String(nameOf(ap.sound)).split('—').pop().trim();
        perList.appendChild(App.itemRow(App.NAMES[k], sub, function () {
          App.adhanPicker('صوت أذان ' + App.NAMES[k], cur || ap.sound, function (f) {
            var p2 = App.adhanPref();
            if (!p2.per) p2.per = {};
            if (f === p2.sound) delete p2.per[k]; else p2.per[k] = f;
            App.saveSettings(); App.pushAdhan(); App.render();
            App.toast('أذان ' + App.NAMES[k] + ': ' + nameOf(f));
          });
        }, { icon: App.IC.moon, badge: cur ? 'مخصص' : 'افتراضي', badgeOk: !!cur }));
      })(keys[i]);
    }

    v.appendChild(App.el('div', 'section-title', 'الأصوات'));
    var list = App.el('div', App.listClass());
    v.appendChild(list);
    for (var i2 = 0; i2 < data.adhan.length; i2++) {
      (function (a, i2) {
        var shortName = String(a.name).replace(/^[^—]{2,14}—\s*/, '');
        if (shortName.length > 22) shortName = shortName.replace(/\s*\([^)]*\)\s*$/, '');
        var row = App.itemRow(shortName, a.note || ('مدة ' + a.dur), function () {
          var it3 = App.packById(a.id) || null;
          if (it3) { App.packPlay(it3, a.name); return; }
          if (App.packStream({ file: 'adhan/' + a.file })) {
            App.audio.play([App.packStream({ file: 'adhan/' + a.file })], 0, a.name);
            App.showPlayer(a.name, 'أذان — معاينة');
          } else App.toast('لينك الحزمة مش متظبّط');
        }, { num: i2 + 1, badge: App.packById(a.id) && App.packHas(App.packById(a.id)) ? 'على جهازك' : 'تنزيل' });
        list.appendChild(row);
      })(data.adhan[i2], i2);
    }
    var names = (data.adhan || []).map(function (a) { return a.name; });
    v.appendChild(App.srcNote('تسجيلات أذان بأصوات مؤذنيها — ' + names.join('، ') + ' — من أرشيف الإنترنت، مضمّنة وتعمل بدون إنترنت.'));
  }
  if (d) draw(d);
  else App.load('data/adhan.json', draw);
};

App.showPlayer = function (title, sub) {
  var old = App.$('player');
  if (old) old.parentNode.removeChild(old);
  var p = App.el('div', 'player');
  p.id = 'player';
  var rate = App.store.get('rate', 1) || 1;
  p.innerHTML = '<button class="pbtn" id="pPlay">❚❚</button>' +
    '<div class="pn"><div class="ellipsis">' + App.esc(title) + '</div><div class="ps">' + App.esc(sub || '') + '</div></div>' +
    '<button class="pbtn sm2" id="pRate">' + App.num(String(rate)) + '×</button>' +
    '<button class="pbtn sm2" id="pLoop">↻</button>' +
    '<button class="pbtn" id="pStop">■</button>';
  document.body.appendChild(p);
  p.querySelector('#pPlay').onclick = function () {
    App.audio.toggle();
    this.textContent = App.audio.el && !App.audio.el.paused ? '❚❚' : '▶';
  };
  try { if (App.audio.el) { App.audio.el.playbackRate = rate; App.audio.el.loop = !!App.store.get('loop', false); } } catch (e0) {}
  p.querySelector('#pRate').onclick = function () {
    var seq = [1, 1.25, 1.5, 0.75], cur = App.store.get('rate', 1), i = seq.indexOf(cur);
    var next = seq[(i + 1) % seq.length];
    App.store.set('rate', next);
    try { if (App.audio.el) App.audio.el.playbackRate = next; } catch (e) {}
    this.textContent = App.num(String(next)) + '×';
    App.toast('سرعة التلاوة ' + App.num(String(next)) + '×');
  };
  p.querySelector('#pLoop').onclick = function () {
    var on = !App.store.get('loop', false);
    App.store.set('loop', on);
    try { if (App.audio.el) App.audio.el.loop = on; } catch (e) {}
    this.style.color = on ? 'var(--gold2)' : '';
    App.toast(on ? 'تكرار السورة مفعّل' : 'تكرار السورة متوقف');
  };
  if (App.store.get('loop', false)) p.querySelector('#pLoop').style.color = 'var(--gold2)';
  p.querySelector('#pStop').onclick = function () {
    App.audio.stop();
    p.parentNode.removeChild(p);
  };
};

/* ---------------- TASBIH ---------------- */
App.DHIKR = [
  ['سُبْحَانَ اللَّهِ', 33], ['الْحَمْدُ لِلَّهِ', 33], ['اللَّهُ أَكْبَرُ', 34],
  ['لَا إِلَهَ إِلَّا اللَّهُ', 100], ['أَسْتَغْفِرُ اللَّهَ', 100],
  ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 100], ['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 100]
];
App.screens.tasbih = function (v) {
  App.title('السبحة', '');
  var st = App.store.get('tasbih', { i: 0, count: 0, total: 0, target: 33 });
  var chips = App.el('div', 'chips');
  v.appendChild(chips);
  var ring = App.el('div', 'tasbih-ring');
  ring.innerHTML = '<div class="cnt" id="tcnt">' + st.count + '</div><div class="lbl" id="tlbl">من ' + st.target + '</div>';
  v.appendChild(ring);
  var info = App.el('div', 'center muted', '');
  v.appendChild(info);
  var row = App.el('div', 'row');
  row.style.marginTop = '14px';
  var bReset = App.el('button', 'btn sm ghost', 'تصفير');
  var bTarget = App.el('button', 'btn sm ghost', 'الهدف');
  row.appendChild(bReset); row.appendChild(bTarget);
  v.appendChild(row);
  v.appendChild(App.srcNote('العدّاد محفوظ على جهازك. الأذكار المختارة من أذكار التسبيح المشهورة.'));

  function drawChips() {
    chips.innerHTML = '';
    for (var i = 0; i < App.DHIKR.length; i++) {
      (function (i) {
        var c = App.el('div', 'chip' + (st.i === i ? ' active' : ''), App.DHIKR[i][0]);
        c.onclick = function () { st.i = i; st.target = App.DHIKR[i][1]; st.count = 0; save(); drawChips(); paint(); };
        chips.appendChild(c);
      })(i);
    }
  }
  function paint() {
    App.$('tcnt').textContent = st.count;
    App.$('tlbl').textContent = 'من ' + st.target;
    info.innerHTML = 'الذكر الحالي: <b class="gold">' + App.DHIKR[st.i][0] + '</b><br>إجمالي تسبيحاتك: ' + st.total;
  }
  function save() { App.store.set('tasbih', st); }
  function tap() {
    st.count++; st.total++;
    if (st.count > st.target) st.count = 1;
    App.vibrate(12);
    save(); paint();
    if (st.count === st.target) {
      App.toast('تم إتمام ' + st.target); App.vibrate([20, 60, 20]);
      var cfg0 = App.settings();
      if (cfg0.tsbGoalOn) {
        try { if (window.Android && Android.notifyNow) Android.notifyNow('السبحة', 'خلصت الهدف — ' + st.target + ' تسبيحة'); } catch (e) {}
      }
    }
  }
  ring.onclick = tap;
  /* أزرار الصوت بتعدّ برضه، والتفعيل بيقف أول ما تسيب الشاشة */
  window.__tasbihKey = tap;
  try { if (window.Android && Android.tasbihKeys) Android.tasbihKeys(true); } catch (e) {}
  v.appendChild(App.el('div', 'muted', 'بتقدر تعدّ بزر الصوت كمان — الضغطة بزوّد واحدة، والتفعيل بيقف أول ما تسيب الشاشة.'));

  /* ---- إعدادات السبحة: تنبيه يومي، تنبيه الهدف، والوضع الصامت (كلها مقفولة افتراضيًا) ---- */
  var cfg = App.settings();
  var setCard = App.el('div', 'card');
  setCard.style.marginTop = '14px';
  setCard.innerHTML =
    '<div class="section-title" style="margin:2px 2px 10px">تنبيهات السبحة</div>' +
    '<div class="row" style="justify-content:space-between;align-items:center">' +
      '<div><div style="font-weight:600;font-size:var(--fs-s)">تذكير يومي</div>' +
      '<div class="muted" style="font-size:var(--fs-xs);margin-top:2px">تنبيه واحد في اليوم بالوقت اللي تختاره</div></div>' +
      '<button class="btn sm ' + (cfg.tsbDailyOn ? 'solid' : 'ghost') + '" id="tsbDaily">' + (cfg.tsbDailyOn ? 'شغال' : 'مقفول') + '</button>' +
    '</div>' +
    '<div class="row" id="tsbTimeRow" style="margin-top:10px;display:' + (cfg.tsbDailyOn ? '' : 'none') + ';justify-content:space-between;align-items:center">' +
      '<div class="muted" style="font-size:var(--fs-s)">وقت التذكير</div>' +
      '<input type="time" id="tsbTime" value="' + (cfg.tsbDailyTime || '21:00') + '" style="background:rgba(255,255,255,.04);border:1px solid var(--line2,rgba(212,162,76,.34));border-radius:var(--r-s);padding:7px 10px;color:var(--text,#FAF6EE);font-family:inherit;font-size:var(--fs-s)">' +
    '</div>' +
    '<div class="row" style="margin-top:14px;justify-content:space-between;align-items:center">' +
      '<div><div style="font-weight:600;font-size:var(--fs-s)">تنبيه عند الهدف</div>' +
      '<div class="muted" style="font-size:var(--fs-xs);margin-top:2px">إشعار لما توصل لعدد التسبيح</div></div>' +
      '<button class="btn sm ' + (cfg.tsbGoalOn ? 'solid' : 'ghost') + '" id="tsbGoal">' + (cfg.tsbGoalOn ? 'شغال' : 'مقفول') + '</button>' +
    '</div>' +
    '<div class="row" style="margin-top:14px;justify-content:space-between;align-items:center">' +
      '<div><div style="font-weight:600;font-size:var(--fs-s)">الوضع الصامت وقت السبحة</div>' +
      '<div class="muted" style="font-size:var(--fs-xs);margin-top:2px">الموبايل يبقى «الأولويات بس» وانت بتسبّح</div></div>' +
      '<button class="btn sm ' + (cfg.dndOn ? 'solid' : 'ghost') + '" id="tsbDnd">' + (cfg.dndOn ? 'شغال' : 'مقفول') + '</button>' +
    '</div>';
  v.appendChild(setCard);

  function saveCfg() {
    var c = App.settings();
    c.tsbDailyOn = cfg.tsbDailyOn; c.tsbDailyTime = cfg.tsbDailyTime;
    c.tsbGoalOn = cfg.tsbGoalOn; c.dndOn = cfg.dndOn;
    App.saveSettings(c);
  }
  var bDaily = setCard.querySelector('#tsbDaily');
  var bGoal = setCard.querySelector('#tsbGoal');
  var bDnd = setCard.querySelector('#tsbDnd');
  var timeRow = setCard.querySelector('#tsbTimeRow');
  var timeInp = setCard.querySelector('#tsbTime');
  bDaily.onclick = function () {
    cfg.tsbDailyOn = !cfg.tsbDailyOn;
    bDaily.className = 'btn sm ' + (cfg.tsbDailyOn ? 'solid' : 'ghost');
    bDaily.textContent = cfg.tsbDailyOn ? 'شغال' : 'مقفول';
    timeRow.style.display = cfg.tsbDailyOn ? '' : 'none';
    saveCfg();
    try { App.pushReminders(); } catch (e) {}
    if (cfg.tsbDailyOn) App.toast('هيوصلك تذكير كل يوم الساعة ' + App.num(cfg.tsbDailyTime || '21:00'));
  };
  timeInp.onchange = function () {
    cfg.tsbDailyTime = timeInp.value || '21:00';
    saveCfg();
    try { App.pushReminders(); } catch (e) {}
    App.toast('وقت التذكير: ' + App.num(cfg.tsbDailyTime));
  };
  bGoal.onclick = function () {
    cfg.tsbGoalOn = !cfg.tsbGoalOn;
    bGoal.className = 'btn sm ' + (cfg.tsbGoalOn ? 'solid' : 'ghost');
    bGoal.textContent = cfg.tsbGoalOn ? 'شغال' : 'مقفول';
    saveCfg();
  };
  bDnd.onclick = function () {
    if (cfg.dndOn) {
      cfg.dndOn = false; bDnd.className = 'btn sm ghost'; bDnd.textContent = 'مقفول'; saveCfg();
      App.dndOff();
      return;
    }
    App.dndConsent(function (ok) {
      if (!ok) return;
      cfg.dndOn = true; bDnd.className = 'btn sm solid'; bDnd.textContent = 'شغال'; saveCfg();
      if (!App.dndCan()) { App.dndOpenSettings(); App.toast('فعّل إذن «عدم الإزعاج» من الإعدادات اللي فتحت، وبعدين ارجع'); return; }
      App.dndOn();
    });
  };
  bReset.onclick = function () { st.count = 0; save(); paint(); };
  bTarget.onclick = function () {
    var opts = [33, 99, 100];
    var next = opts[(opts.indexOf(st.target) + 1) % opts.length];
    st.target = next; st.count = 0; save(); paint();
  };
  drawChips(); paint();
};

/* ---------------- RECITERS ---------------- */
App.BUNDLED = { id: 'maher', name: 'ماهر المعيقلي', rewaya: 'حفص عن عاصم — مرتل (مضمّن)' };


App.hasFile = function (name) {
  try { if (window.Android && Android.hasFile) return Android.hasFile(name); } catch (e) {}
  return false;
};
App.downloadFile = function (url, name, cb) {
  try {
    if (window.Android && Android.download) {
      window.__dl = function (status, pct, done, total) {
        if (status === 'done') cb(true);
        else if (status === 'error') cb(false);
      };
      Android.download(url, name, '__dl');
      return;
    }
  } catch (e) {}
  cb(false);
};


/* ---- تعديل دقائق كل صلاة ---- */
function openAdj() {
  var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
  var s = App.settings();
  var adj = App.adjMinutes();
  var keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var h = '<div class="section-title" style="margin-top:0">تعديل دقائق الصلاة</div>' +
    '<div class="muted" style="margin:0 4px 10px;font-size:var(--fs-xs)">لو مواقيت مسجدك بتفرق دقيقة أو دقيقتين عن الحساب، زوّد أو قلّل هنا. التعديل بيسري على المواقيت وعلى المنبهات.</div>';
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i], v = Number(adj[k] || 0);
    h += '<div class="row" style="justify-content:space-between;margin-top:8px">' +
      '<span>' + App.NAMES[k] + '</span>' +
      '<span class="row" style="gap:8px"><button class="btn sm ghost" data-k="' + k + '" data-d="-1">−</button>' +
      '<b id="adjv-' + k + '" style="min-width:44px;text-align:center">' + (v > 0 ? '+' : '') + App.num(String(v)) + '</b>' +
      '<button class="btn sm ghost" data-k="' + k + '" data-d="1">+</button></span></div>';
  }
  h += '<div class="row" style="margin-top:14px"><button class="btn" id="adjDone">تم</button>' +
       '<button class="btn ghost" id="adjZero">تصفير</button></div>';
  inner.innerHTML = h;
  sh.classList.remove('hidden');
  function paint(k) {
    var v2 = Number(App.adjMinutes()[k] || 0);
    var el = inner.querySelector('#adjv-' + k);
    if (el) el.textContent = (v2 > 0 ? '+' : '') + App.num(String(v2));
  }
  [].slice.call(inner.querySelectorAll('button[data-k]')).forEach(function (b) {
    b.onclick = function () {
      var k2 = b.getAttribute('data-k'), d2 = Number(b.getAttribute('data-d'));
      var cur = App.adjMinutes();
      var nv = Math.max(-30, Math.min(30, Number(cur[k2] || 0) + d2));
      cur[k2] = nv;
      var st = App.settings();
      st.adj = cur;
      App.saveSettings();
      paint(k2);
    };
  });
  inner.querySelector('#adjDone').onclick = function () {
    sh.classList.add('hidden');
    try { App.pushAlarms(); App.pushAdhan(); } catch (e) {}
    App.render();
  };
  inner.querySelector('#adjZero').onclick = function () {
    var st = App.settings();
    st.adj = {};
    App.saveSettings();
    for (var j = 0; j < keys.length; j++) paint(keys[j]);
  };
}

/* ---- مواقيت الشهر كامل ---- */
App.MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
App.screens.timetable = function (v, p) {
  var s = App.settings();
  var now = new Date();
  var y = (p && p.y) ? p.y : now.getFullYear();
  var m = (p && p.m !== undefined && p.m !== null) ? p.m : now.getMonth();
  App.title('مواقيت الشهر', App.MONTHS_AR[m] + ' ' + App.num(String(y)) + ' · ' + s.city.n);

  var nav = App.el('div', 'row');
  nav.style.marginBottom = '10px';
  var bPrev = App.el('button', 'btn sm ghost', '‹ الشهر السابق');
  var bNext = App.el('button', 'btn sm ghost', 'الشهر التالي ›');
  nav.appendChild(bNext); nav.appendChild(bPrev);
  v.appendChild(nav);
  bPrev.onclick = function () { var mm = m - 1, yy = y; if (mm < 0) { mm = 11; yy--; } App.go('timetable', { y: yy, m: mm }, true); };
  bNext.onclick = function () { var mm = m + 1, yy = y; if (mm > 11) { mm = 0; yy++; } App.go('timetable', { y: yy, m: mm }, true); };

  var days = new Date(y, m + 1, 0).getDate();
  var keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var heads = ['الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
  var html = '<table class="tt"><thead><tr><th>اليوم</th>';
  for (var i = 0; i < heads.length; i++) html += '<th>' + heads[i] + '</th>';
  html += '</tr></thead><tbody>';
  for (var d = 1; d <= days; d++) {
    var date = new Date(y, m, d);
    var t = App.timesFor(date);
    var isToday = (y === now.getFullYear() && m === now.getMonth() && d === now.getDate());
    var dow = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'][date.getDay()];
    html += '<tr' + (isToday ? ' class="now"' : '') + '><td class="d">' + App.num(String(d)) + '<span>' + dow + '</span></td>';
    for (var k = 0; k < keys.length; k++) html += '<td>' + App.fmtTime(t[keys[k]], keys[k]) + '</td>';
    html += '</tr>';
  }
  html += '</tbody></table>';
  var box = App.el('div', 'card tt-wrap');
  box.innerHTML = html;
  v.appendChild(box);
  v.appendChild(App.srcNote('المواقيت محسوبة على الجهاز بطريقة ' + App.METHODS[s.method].name + ' لموقع ' + s.city.n +
    (Object.keys(App.adjMinutes()).length ? '، مع تعديل الدقائق اللي انت ظبطته.' : '.')));
};
