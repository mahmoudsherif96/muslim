/* ===== مسلم — boot ===== */
App.applyTheme = function () {
  var s = App.settings();
  /* كلاس الاتجاه: «صفاء» هو الأساس دايمًا، ومخطوطة/ليل أخضر اتجاهين بديلين */
  var dir = 'dirB';
  if (s.theme === 'manuscript') dir = 'dirA';
  else if (s.theme === 'emerald-night') dir = 'dirC';
  document.body.className = 't-' + (s.theme || 'purple') + (s.mode === 'light' ? ' light' : '') + ' fs-' + s.font + ' ' + dir;
};
App.applyTheme();
try { if (App.pushAdhanBg) App.pushAdhanBg(); } catch (e) {}
try { if (App.packLoad) App.packLoad(); } catch (e) {}

App.tabRoutes = { home: 'home', quran: 'quran', prayer: 'prayer', adhkar: 'adhkar', more: 'more' };

(function () {
  var tabs = document.querySelectorAll('#tabbar .tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].onclick = function () {
      var r = this.getAttribute('data-nav');
      App.state.stack = [];
      App.state.route = r;
      App.state.params = {};
      App.render();
    };
  }
  App.$('btn-back').onclick = function () { App.back(); };
  App.$('btn-search').onclick = function () { App.go('search'); };
  App.$('sheet').onclick = function (e) {
    if (e.target === App.$('sheet')) App.$('sheet').classList.add('hidden');
  };
})();

window.addEventListener('load', function () {
  setTimeout(function () {
    try { App.loadEditions(function () {}); } catch (e) {}
    try { if (App.UPDATE_URL) App.checkUpdate(function () {}); } catch (e) {}
    App.$('splash').classList.add('hidden');
    App.$('app').classList.remove('hidden');
    var qs = (location.search || '').replace('?', '').split('&');
    var route = 'home', params = {};
    for (var i = 0; i < qs.length; i++) {
      var kv = qs[i].split('=');
      if (kv[0] === 's') route = decodeURIComponent(kv[1] || 'home');
      if (kv[0] === 'n') params.n = parseInt(kv[1], 10);
      if (kv[0] === 'i') params.i = parseInt(kv[1], 10);
      if (kv[0] === 'ayah') params.ayah = parseInt(kv[1], 10);
      if (kv[0] === 'ch') params.ch = parseInt(kv[1], 10);
      if (kv[0] === 'slug') params.slug = decodeURIComponent(kv[1]);
      if (kv[0] === 'id') params.id = decodeURIComponent(kv[1] || '');
      if (kv[0] === 'q') params.q = decodeURIComponent(kv[1] || '');
      if (kv[0] === 'tab') params.tab = decodeURIComponent(kv[1] || '');
      if (kv[0] === 'p') params.p = parseInt(kv[1], 10);
      if (kv[0] === 'page') params.page = parseInt(kv[1], 10);
      if (kv[0] === 'keep') params.keep = 1;
    }
    if (!App.store.get('onboarded') && route === 'home') route = 'welcome';
    var navp = null;
    for (var j = 0; j < qs.length; j++) if (qs[j].indexOf('nav=') === 0) navp = decodeURIComponent(qs[j].substring(4));
    if (navp) {
      var steps = navp.split(',');
      for (var k = 0; k < steps.length; k++) { App.state.route = steps[k]; App.state.params = {}; App.render(); }
      return;
    }
    App.state.route = route;
    App.state.params = params;
    App.render();
    if (params.q) {
      var gq = document.getElementById('gq');
      if (gq) { gq.value = params.q; try { gq.dispatchEvent(new Event('input')); } catch (e) {} }
      if (qs.join('&').indexOf('tap=1') >= 0) {
        setTimeout(function () {
          var row = document.querySelector('#view .list .item, #view .list .list-row, #view .list-row');
          if (row) row.click();
        }, 1800);
      }
    }
    try {
      if (window.MutationObserver && !App._locObs) {
        App._locObs = new MutationObserver(function (ms) {
          for (var i = 0; i < ms.length; i++) {
            var an = ms[i].addedNodes;
            for (var j = 0; j < an.length; j++) if (an[j].nodeType === 1) App.localize(an[j]);
          }
        });
        App._locObs.observe(App.$('view'), { childList: true, subtree: true });
      }
    } catch (e) {}
    /* التنزيل التلقائي اتشال: مفيش تحميل صوت من غير ما المستخدم يطلبه */
    App.pushWidget();
    App.pushAlarms();
    try { App.pushReminders(); } catch (e2) {}
    App.pushAdhan();
  }, 700);
});

/* ---------- تبديل اليوم عند منتصف الليل: المواقيت والتاريخ الهجري والصلاة القادمة مع بعض ---------- */
(function () {
  var day = App.isoOf(new Date());
  function check() {
    var now = App.isoOf(new Date());
    if (now !== day) { day = now; try { App.render(); } catch (e) {} }
  }
  setInterval(check, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('focus', check);
})();
