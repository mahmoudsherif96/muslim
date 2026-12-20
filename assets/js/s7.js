/* ===== مسلم — شاشة التهيئة (البطارية والتنبيهات) ===== */
App.BUNDLED_SURAHS = [1, 103, 108, 112, 113, 114];

App.bundled = function (n) {
  return App.BUNDLED_SURAHS.indexOf(n) >= 0;
};

App.screens.welcome = function (v) {
  App.setTab('home');
  App.title('تهيئة التطبيق', '٤ أذونات مرة واحدة');
  var s = App.settings();

  var head = App.el('div', 'card');
  head.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:700">عشان الأذان يوصل في وقته</div>' +
    '<div class="muted" style="margin-top:8px;line-height:1.9">محتاجين ٤ أذونات من الجهاز. كل واحد ليه سبب، وكلهم بيتطلبوا مرة واحدة دلوقتي. ' +
    'لو رفضت أي واحد، التطبيق يشتغل عادي بالبديل (مدينة يدوية للمواقيت والقبلة)، وتقدر تفعّله بعدين من الإعدادات.</div>';
  v.appendChild(head);

  var list = App.el('div', App.listClass());
  list.style.marginTop = '12px';
  v.appendChild(list);

  function row(title, why, statusText, ok, action, actionText) {
    var d = App.el('div', 'item');
    d.innerHTML = '<div class="grow"><div class="t ellipsis">' + App.esc(title) + '</div>' +
      '<div class="s" style="line-height:1.7">' + App.esc(why) + '</div></div>' +
      '<div class="badge ' + (ok ? 'ok' : '') + '">' + App.esc(statusText) + '</div>';
    d.onclick = action;
    list.appendChild(d);
    return d;
  }

  function state() {
    var notif = true, loc = false, exact = true, ign = false;
    try { if (window.Android && Android.canNotify) notif = Android.canNotify(); } catch (e) {}
    try { if (window.Android && Android.hasLocation) loc = Android.hasLocation(); } catch (e) {}
    try { if (window.Android && Android.canScheduleExact) exact = Android.canScheduleExact(); } catch (e) {}
    try { if (window.Android && Android.isIgnoringBattery) ign = Android.isIgnoringBattery(); } catch (e) {}
    return { notif: notif, loc: loc, exact: exact, ign: ign };
  }

  var go = App.el('button', 'btn block solid', 'متابعة إلى التطبيق');
  go.style.marginTop = '14px';

  function refresh() {
    list.innerHTML = '';
    var st = state();
    row('١) الإشعارات', 'عشان تنبيهات الأذان والصيام والأذكار توصلك وإنت مش فاتح التطبيق.',
      st.notif ? 'مسموح' : 'مطلوب', st.notif, function () {
        try {
          if (window.Android && Android.canNotify && Android.canNotify()) { Android.openNotificationSettings(); return; }
          if (window.Android && Android.requestNotifPermission) Android.requestNotifPermission();
        } catch (e) {}
        setTimeout(refresh, 1500);
      });
    row('٢) الموقع', 'عشان المواقيت والقبلة يبقوا من مكانك بالظبط. لو رفضت، بتختار مدينتك بإيدك.',
      st.loc ? 'مسموح' : 'اختياري', st.loc, function () {
        try {
          if (window.Android && Android.hasLocation && !Android.hasLocation()) {
            if (Android.requestLocation) { Android.requestLocation('__locWelcome'); }
            else Android.openAppSettings();
          } else if (window.Android && Android.openAppSettings) Android.openAppSettings();
        } catch (e) {}
        setTimeout(refresh, 1500);
      });
    row('٣) التنبيهات الدقيقة', 'أندرويد ١٢+ بيأخّر التنبيهات العادية. ده الإذن بيخلي الأذان في ثانيته.',
      st.exact ? 'مسموح' : 'مطلوب', st.exact, function () {
        try { if (window.Android && Android.openExactAlarmSettings) Android.openExactAlarmSettings(); } catch (e) {}
        setTimeout(refresh, 1500);
      });
    row('٤) استثناء من توفير البطارية', 'بعض الأجهزة بتوقف التطبيقات غير المستخدمة، وساعتها المنبّه ممكن ما يوصلش.',
      st.ign ? 'مستثنى' : 'مستحسن', st.ign, function () {
        try { if (window.Android && Android.requestIgnoreBattery) Android.requestIgnoreBattery(); } catch (e) {}
        setTimeout(refresh, 1500);
      });
    list.appendChild(go);
  }
  window.__locWelcome = function (ok, lat, lon) { setTimeout(refresh, 500); };

  go.onclick = function () {
    try {
      if (window.Android && Android.requestNotifPermission) {
        var st = state();
        if (!st.notif) Android.requestNotifPermission();
      }
    } catch (e) {}
    App.store.set('onboarded', true);
    App.state.stack = [];
    App.go('home', {}, true);
  };
  refresh();
  var note = App.el('div', 'src');
  note.innerHTML = '<b>ملاحظة:</b> يعمل التطبيق بدون إنترنت تمامًا. ولا يُستخدم الإنترنت إلا عند تحميل تلاوة لقارئ غير مضمّن. ' +
    'لا إعلانات ولا تتبع ولا حساب.';
  v.appendChild(note);
};

/* تشغيل التلاوة: المضمّن أولًا ثم التحميل */
/* التلاوات المضمّنة جوّه الـAPK: ٣ قراء × ٣ سور (الفاتحة، الرحمن، الملك) بجودة ٩٦ كيلوبت.
   الكهف ويس بثّ من السيرفر زي باقي السور. */
App.LOCAL_QURAN = {
  afasy: { 1: 1, 55: 1, 67: 1, name: 'مشاري راشد العفاسي' },
  basit: { 1: 1, 55: 1, 67: 1, name: 'عبد الباسط عبد الصمد' },
  minshawi: { 1: 1, 55: 1, 67: 1, name: 'محمد صديق المنشاوي' }
};

App.playSurah = function (n, surahName) {
  var rec = App.defReciter();
  var lq = App.LOCAL_QURAN[rec.id];
  if (lq && lq[n]) {
    App.audio.play(['audio/quran/' + rec.id + '/' + App.pad3(n) + '.mp3'], 0, 'سورة ' + surahName + ' — ' + rec.name);
    App.showPlayer('سورة ' + surahName, rec.name);
    return;
  }
  if (rec.id === 'maher' && App.bundled(n)) {
    App.audio.play(['audio/quran/' + App.pad3(n) + '.opus'], 0, 'سورة ' + surahName + ' — ' + rec.name);
    App.showPlayer('سورة ' + surahName, rec.name);
    return;
  }
  var sub = 'q_' + rec.id;
  var fname = App.pad3(n) + '.mp3';
  if (App.hasIn(sub, fname)) {
    App.audio.play(['media/' + sub + '/' + fname], 0, 'سورة ' + surahName + ' — ' + rec.name);
    App.showPlayer('سورة ' + surahName, rec.name);
    return;
  }
  var server = rec.server || 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/';
  App.toast('جارٍ تحميل السورة...');
  App.DLM.start(rec, [{ url: server + App.pad3(n) + '.mp3', sub: sub, name: fname, id: 'p' + n, index: n }],
    function (idx, pct, done, total, state) {
      if (state === 'done') {
        App.audio.play(['media/' + sub + '/' + fname], 0, 'سورة ' + surahName + ' — ' + rec.name);
        App.showPlayer('سورة ' + surahName, rec.name);
        App.toast('تم التحميل — يعمل الآن بدون إنترنت');
      } else if (state === 'error') App.toast('تعذر التحميل — تحقق من الإنترنت');
    }, function () {});
};
