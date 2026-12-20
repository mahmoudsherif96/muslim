/* ===== مسلم — صوت الأذان + الاستماع الآلي للكتب ===== */
App.adhanPref = function () {
  var s = App.settings();
  var NEW_SET = ['adhan_01_alafasy.mp3','adhan_02_alhamathani.mp3','adhan_03_alimadi.mp3','adhan_04_alqatami.mp3',
    'adhan_05_hadjslimane.mp3','adhan_06_alsuraihi.mp3','adhan_07_harak.mp3','adhan_08_sabahfakhry.mp3',
    'adhan_09_aaqib.mp3','adhan_10_beautiful.mp3'];
  var DEFAULT = 'adhan_01_alafasy.mp3';   /* مشاري راشد العفاسي */
  if (!s.adhan || !s.adhan.sound || NEW_SET.indexOf(s.adhan.sound) < 0) {
    /* ترقية: أي صوت قديم أو مش موجود في الطقم الحالي يرجع للافتراضي */
    var keepPer = (s.adhan && s.adhan.per) ? s.adhan.per : {};
    var per2 = {};
    for (var k in keepPer) { if (keepPer.hasOwnProperty(k) && NEW_SET.indexOf(keepPer[k]) >= 0) per2[k] = keepPer[k]; }
    s.adhan = { sound: DEFAULT, vibrate: !!(s.adhan && s.adhan.vibrate), label: 'مشاري راشد العفاسي', per: per2 };
    try { App.saveSettings(); } catch (e) {}
  }
  if (!s.adhan.per) s.adhan.per = {};
  /* أي صلاة بتشاور على ملف اتشال ترجع للافتراضي بدل ما تسكت */
  for (var kk in s.adhan.per) {
    if (s.adhan.per.hasOwnProperty(kk) && NEW_SET.indexOf(s.adhan.per[kk]) < 0) delete s.adhan.per[kk];
  }
  return s.adhan;
};

/* صوت الصلاة: لو له صوت مخصص نستخدمه، وإلا الافتراضي */
App.adhanFor = function (key) {
  var ap = App.adhanPref();
  return (ap.per && ap.per[key]) ? ap.per[key] : ap.sound;
};

App.pushAdhan = function () {
  try {
    if (!window.Android || !Android.scheduleAdhan) return;
    var s = App.settings();
    var ap = App.adhanPref();
    var keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    var list = [], seen = {}, now = Date.now();
    for (var d = 0; d < 7; d++) {
      var day = new Date();
      day.setDate(day.getDate() + d);
      var t = App.timesFor(day);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (t[k] === null || t[k] === undefined) continue;
        var hh = Math.floor(t[k]);
        var mm = Math.round((t[k] - hh) * 60);
        if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
        var at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm, 0, 0).getTime();
        if (!(at > now + 30000)) continue;
        if (seen[at]) continue;
        seen[at] = 1;
        /* الوقت بالصيغة اللي التطبيق بيعرض بيها (١٢ ساعة + أرقام عربية) — بيروح مع المنبّه
           عشان إشعار الوضع الصامت يقول «حان وقت أذان الفجر — ٥:١٤ ص» */
        var ttxt = App.num(App.fmtTime(t[k], k));
        list.push({ name: App.NAMES[k], key: k, at: at, time: ttxt,
          sound: 'adhan/' + App.adhanFor(k), bg: App.bgOf('prayer', k) });
      }
    }
    list.sort(function (a, b) { return a.at - b.at; });
    Android.scheduleAdhan(JSON.stringify(list), 'adhan/' + ap.sound, !!ap.vibrate);
  } catch (e) {}
};

/* ---- تنبيهات الصيام والأذكار ---- */
App.DAYNAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
App.pushReminders = function () {
  try {
    if (!window.Android || !Android.scheduleReminders) return;
    var s = App.settings();
    var list = [], now = Date.now();
    if (s.fastOn) {
      for (var d = 0; d < 15; d++) {
        var day = new Date();
        day.setDate(day.getDate() + d);
        var dow = day.getDay();
        if (dow !== 1 && dow !== 4) continue;              /* الاثنين والخميس */
        var eve = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 21, 0, 0, 0);
        if (eve.getTime() < now + 60000) continue;
        list.push({
          at: eve.getTime(),
          title: 'صيام الغد',
          body: 'غدًا ' + App.DAYNAMES[dow] + ' — من أيام الصيام المستحبة',
          kind: 'fasting', bg: App.bgOf('notif', 'fasting')
        });
      }
    }
    /* تذكيرات الأذكار: كل واحد بمفتاحه ووقته (كلهم مقفولين افتراضيًا) */
    var at = s.adhkarTimes || { morning: '06:30', evening: '18:30', sleep: '22:00' };
    var SETS = [['adhkarM', 'morning', 'أذكار الصباح', 28, 'sabah'],
                ['adhkarE', 'evening', 'أذكار المساء', 28, 'masaa'],
                ['adhkarS', 'sleep', 'أذكار النوم', 29, 'nawm']];
    for (var si = 0; si < SETS.length; si++) {
      if (!s[SETS[si][0]]) continue;
      var hm = String(at[SETS[si][1]] || '06:30').split(':');
      var hh2 = parseInt(hm[0], 10), mm2 = parseInt(hm[1], 10);
      if (!isFinite(hh2) || !isFinite(mm2)) continue;
      for (var k = 0; k < 7; k++) {
        var m2 = new Date();
        m2.setDate(m2.getDate() + k);
        var tt2 = new Date(m2.getFullYear(), m2.getMonth(), m2.getDate(), hh2, mm2, 0, 0);
        if (tt2.getTime() > now + 60000) {
          list.push({ at: tt2.getTime(), title: SETS[si][2], body: 'وقت ' + SETS[si][2] + ' — من حصن المسلم',
            kind: 'adhkar', bg: App.bgOf('notif', 'adhkar') });
        }
      }
    }
    /* الصلاة على النبي كل كام ساعة */
    var every = Number(s.salawatEvery || 0);
    if (every > 0) {
      for (var k2 = 0; k2 < 6; k2++) {
        list.push({ at: now + every * 3600000 * (k2 + 1), title: 'الصلاة على النبي',
          body: 'صلّ على النبي ﷺ — ' + App.num(String(every)) + ' ساعة عدّت' });
      }
    }
    /* الصلاة على النبي: منبّه صوتي في الوقت اليومي اللي حدده المستخدم */
    if (s.salawatDaily && s.salawatDailyTime) {
      var sp2 = String(s.salawatDailyTime).split(':');
      var sh2 = parseInt(sp2[0], 10), sm2 = parseInt(sp2[1], 10);
      var sal = [];
      /* التذكير اليومي: بيشغّل صوت التذكير المختار (٠٧ افتراضي، أو نغمة «صلي على محمد»).
         لو المختار مش منزّل، بنشغّل صوت الصلاة على النبي الكامل عشان المنبّه ما يبقاش ساكت. */
      var rId = App.remindSoundId ? App.remindSoundId(s) : 'prompt_ring_01';
      var rItem = App.packById ? App.packById(rId) : null;
      var vId = (App.salatSoundId ? App.salatSoundId(s) : 'salawat_07_repeat100');
      var vItem = App.packById ? App.packById(vId) : null;
      var first = '';
      if (rItem && App.packHas && App.packHas(rItem)) first = rItem.file;
      else if (vItem && App.packHas && App.packHas(vItem)) first = vItem.file;
      var second = '';
      if (isFinite(sh2) && isFinite(sm2)) {
        for (var k3 = 0; k3 < 7; k3++) {
          var d3 = new Date();
          d3.setDate(d3.getDate() + k3);
          var t3 = new Date(d3.getFullYear(), d3.getMonth(), d3.getDate(), sh2, sm2, 0, 0);
          if (t3.getTime() > now + 60000) {
            sal.push({ at: t3.getTime(), sound: first, sound2: second,
              label: 'الصلاة على النبي', kind: 'salawat', bg: App.bgOf('salawat') });
          }
        }
      }
      try {
        if (sal.length && window.Android && Android.scheduleSoundAlarm) {
          Android.scheduleSoundAlarm(JSON.stringify(sal));
        }
      } catch (e) {}
    }
    if (s.tsbDailyOn && s.tsbDailyTime) {
      var parts = String(s.tsbDailyTime).split(':');
      var hh = parseInt(parts[0], 10), mi = parseInt(parts[1], 10);
      if (isFinite(hh) && isFinite(mi)) {
        for (var k2 = 0; k2 < 7; k2++) {
          var dd = new Date();
          dd.setDate(dd.getDate() + k2);
          var tt = new Date(dd.getFullYear(), dd.getMonth(), dd.getDate(), hh, mi, 0, 0);
          if (tt.getTime() > now + 60000) {
            list.push({ at: tt.getTime(), title: 'السبحة', body: 'وقت التسبيح — افتح السبحة وكمّل وردك' });
          }
        }
      }
    }
    list.sort(function (a, b) { return a.at - b.at; });
    Android.scheduleReminders(JSON.stringify(list.slice(0, 40)));
  } catch (e) {}
};

/* تنبيه تجريبي بعد دقيقتين — للتأكد إن التنبيهات بتوصل فعلًا */
App.testReminder = function () {
  try {
    if (!window.Android || !Android.scheduleReminders) { App.toast('التنبيهات متاحة على الجهاز بس'); return; }
    if (Android.testReminder) { Android.testReminder(); App.toast('هيوصل تنبيه بعد دقيقتين'); return; }
    var at = Date.now() + 2 * 60 * 1000;
    Android.scheduleReminders(JSON.stringify([{ at: at, title: 'تنبيه تجريبي', body: 'لو شفت التنبيه ده، التنبيهات شغالة.' }]));
    App.toast('هيوصل تنبيه بعد دقيقتين');
  } catch (e) { App.toast('تعذر جدولة التنبيه'); }
};

/* ---------- الاستماع الآلي للكتب (اختياري، مقفول افتراضيًا) ---------- */
App.ttsOn = function () {
  var s = App.settings();
  return !!s.tts;
};

window.__tts = function (status) {
  if (status === 'noarabic') App.toast('الجهاز مافيهوش محرك صوت عربي — ثبّت محرك Arabic TTS من الإعدادات');
  else if (status === 'error') App.toast('تعذر تشغيل الصوت الآلي على هذا الجهاز');
};

App.ttsSpeak = function (text) {
  var s = App.settings();
  try {
    if (window.Android && Android.setVoice) {
      Android.setVoice(s.ttsVoice === 'female' ? 1.18 : 0.88, 0.92);
      Android.speak(text);
      return true;
    }
  } catch (e) {}
  App.toast('الصوت الآلي غير متاح');
  return false;
};
App.ttsStop = function () {
  try { if (window.Android && Android.stopSpeak) Android.stopSpeak(); } catch (e) {}
};

App.ttsBar = function (getText) {
  if (!App.ttsOn()) return null;
  var bar = App.el('div', 'card');
  bar.style.marginTop = '10px';
  bar.innerHTML = '<div class="row"><div class="grow"><div style="font-size:var(--fs-s)">اسمع النص</div>' +
    '<div class="muted" style="font-size:var(--fs-xs)">صوت آلي من محرك الجهاز، وليس تسجيلًا بشريًا</div></div>' +
    '<button class="btn sm" id="ttsPlay">▶ اسمع</button>' +
    '<button class="btn sm ghost" id="ttsStop">■</button></div>';
  bar.querySelector('#ttsPlay').onclick = function () { App.ttsSpeak(getText()); };
  bar.querySelector('#ttsStop').onclick = function () { App.ttsStop(); };
  return bar;
};

/* شريط الاستماع في قارئ الكتب المتصل (مش القرآن ولا الحديث ولا الأذكار) */
(function () {
  var orig = App.screens.bookRead;
  if (!orig) return;
  App.screens.bookRead = function (v, p) {
    orig(v, p);
    var tries = 0;
    (function attach() {
      var body = v.querySelector('.bk-body');
      if (!body) { if (tries++ < 20) setTimeout(attach, 120); return; }
      if (v.querySelector('.tts-bar')) return;
      var bar = App.ttsBar(function () {
        var b = v.querySelector('.bk-body');
        return b ? b.textContent : '';
      });
      if (!bar) return;
      bar.classList.add('tts-bar');
      v.insertBefore(bar, body);
    })();
  };
})();

/* نتيجة طلب الصلاحية من النظام: لو المستخدم رفض، بنقول له إيه اللي مش هيشتغل وإزاي يفعّلها */
window.__perm = function (code, granted) {
  if (granted) { try { App.pushReminders(); App.pushAdhan(); } catch (e) {} return; }
  var msg = 'الإشعارات مقفولة للتطبيق — التنبيهات مش هتوصل. فعّلها من إعدادات الجهاز ← التطبيقات ← مسلم ← الإشعارات.';
  try { App.toast(msg); } catch (e) {}
  try { App.notice && App.notice(msg); } catch (e) {}
};

/* بانر: الإشعارات مرفوضة — بيظهر على الرئيسية وفي الإعدادات */
App.notifBanner = function () {
  try {
    if (!window.Android || !Android.canNotify) return null;
    if (Android.canNotify()) return null;
  } catch (e) { return null; }
  var c = App.el('div', 'card');
  c.style.cssText = 'border-color:#d9534f;margin-top:12px';
  c.innerHTML = '<div style="font-size:var(--fs-s);font-weight:600;color:#d9534f">الإشعارات متوقفة</div>' +
    '<div class="muted" style="margin-top:6px;line-height:1.8">الأذان والتنبيهات مش هيوصلوك وإنت مش فاتح التطبيق. فعّلها من إعدادات الهاتف.</div>' +
    '<button class="btn solid" id="nfOpen" style="margin-top:10px">افتح إعدادات الإشعارات</button>';
  c.querySelector('#nfOpen').onclick = function () {
    try { Android.openNotificationSettings(); } catch (e) {}
  };
  return c;
};
