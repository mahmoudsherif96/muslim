/* ===== مسلم — screens part 1: home, more, quran ===== */
App.screens = {};

App.IC = {
  check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M20 6L9 17l-5-5"/></svg>',
  quran: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 6.6C10.3 5 7.9 4.5 4.6 4.7v13.1c3.3-.2 5.7.3 7.4 1.9 1.7-1.6 4.1-2.1 7.4-1.9V4.7c-3.3-.2-5.7.3-7.4 1.9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 6.6v13.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pen: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4.4 19.6l1-4.3L16.1 4.6a2 2 0 0 1 2.9 0l.4.4a2 2 0 0 1 0 2.9L8.7 18.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.6 6.1l3.3 3.3M5.4 15.3l3.3 3.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="9.2" y="3.2" width="5.6" height="10.4" rx="2.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.8 11.4a6.2 6.2 0 0 0 12.4 0M12 17.6v2.8M9.4 20.4h5.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4.5 9.4h3.2L12.4 6v12L7.7 14.6H4.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.8 9.3a4 4 0 0 1 0 5.4M18.4 6.9a7.4 7.4 0 0 1 0 10.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  book: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 20h2V7h-2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  books: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="4.6" y="5" width="14.8" height="4" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="4.6" y="9.8" width="14.8" height="4" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="4.6" y="14.6" width="9.4" height="4" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  beads: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="6" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17.5" cy="9" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18.5" cy="15" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13.5" cy="18.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.5" cy="17" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5.5" cy="11" r="1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  counter: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M20 12a8 8 0 1 1-2.4-5.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 4v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3l2.4 5.6 6 .5-4.6 4 1.4 5.9L12 15.8 6.8 19l1.4-5.9-4.6-4 6-.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  compass: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 9l-2 4-4 2 2-4z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.7-7 9-7 9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M16 4a8 8 0 1 0 0 16 7 7 0 1 1 0-16z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  calc: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="3" width="14" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 7h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  list: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 6h12M8 12h12M8 18h12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mosque: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 20v-7a6 6 0 0 1 12 0v7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 20v-4.5a2 2 0 0 1 4 0V20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  palette: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 20.5a8.5 8.5 0 1 1 8.5-8.5c0 2.1-1.7 3-3.3 3h-1.4a1.7 1.7 0 0 0-1.2 2.9c.5.5.3 1.4-.4 1.8-.6.5-1.4.8-2.2.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.6" cy="9.4" r="1.1" fill="currentColor"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor"/><circle cx="15.4" cy="9.4" r="1.1" fill="currentColor"/></svg>',
  type: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 7.5V5h14v2.5M12 5v14M9 19h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 19.6a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  download: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 4v10M8.2 10.6L12 14.4l3.8-3.8M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pulse: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M3 12.5h3.4l2.1-5.5 3.1 10 2.4-7 1.6 2.5H21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 11.2v5.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="7.9" r=".95" fill="currentColor"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.7 2.4c-.7.4-1.2 1-1.2 1.8v.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="16.7" r=".95" fill="currentColor"/></svg>',
  kaaba: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3l7.6 3.4v11.2L12 21l-7.6-3.4V6.4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.4 6.4L12 9.8l7.6-3.4M12 9.8V21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.3 8.1v6.9M16.7 8.1v6.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/></svg>',
  scroll: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H9a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 8h7M9 12h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lantern: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3.2v1.9M9.2 5.1h5.6M8 8h8l1 8H7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.4 16v2.4h5.2V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 10v4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity="0.6"/></svg>',
  shield: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3.2l7 2.6v5.8c0 4-3 7.2-7 8.5-4-1.3-7-4.5-7-8.5V5.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.3 11.7l2 2 3.5-3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hands: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4.4 11.6h15.2c0 4.1-3.4 7.2-7.6 7.2s-7.6-3.1-7.6-7.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.6 11.6V8.4M12 11.6V7.6M15.4 11.6V8.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M11 3.4l1.7 4.6 4.6 1.7-4.6 1.7L11 16l-1.7-4.6L4.7 9.7l4.6-1.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 15.4l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="4" y="5.5" width="16" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 10.2h16M8.6 3.4v3.6M15.4 3.4v3.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.6" cy="14.4" r=".95" fill="currentColor"/><circle cx="12" cy="14.4" r=".95" fill="currentColor"/></svg>',
  coins: '<svg viewBox="0 0 24 24" width="18" height="18"><ellipse cx="12" cy="7" rx="6.4" ry="2.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.6 7v4c0 1.5 2.9 2.7 6.4 2.7s6.4-1.2 6.4-2.7V7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.6 11v4c0 1.5 2.9 2.7 6.4 2.7s6.4-1.2 6.4-2.7v-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tree: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="4.7" r="2.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 6.8v3.5M6.4 10.3h11.2M6.4 10.3v3.1M17.6 10.3v3.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.4" cy="15.5" r="2.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17.6" cy="15.5" r="2.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chart: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 19.8h16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="6" y="12" width="3.4" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="10.3" y="8.4" width="3.4" height="9.6" rx="1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><rect x="14.6" y="5" width="3.4" height="13" rx="1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 4.2h10v15.6l-5-3.6-5 3.6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="11" cy="11" r="6.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.8 15.8L20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 4v9.6M8.4 7.6L12 4l3.6 3.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.2 13.4v5.2a1.6 1.6 0 0 0 1.6 1.6h8.4a1.6 1.6 0 0 0 1.6-1.6v-5.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

App.itemRow = function (title, sub, onclick, opts) {
  opts = opts || {};
  var d = App.el('div', 'item' + (opts.compact ? ' compact' : ''));
  var h = '';
  if (opts.num !== undefined) h += '<div class="num">' + App.esc(opts.num) + '</div>';
  else if (opts.img) h += '<div class="num thumb"><img src="' + App.esc(opts.img) + '" alt=""></div>';
  else if (opts.icon) h += '<div class="num">' + opts.icon + '</div>';
  h += '<div class="grow"><div class="t ellipsis">' + App.esc(title) + '</div>';
  if (sub && !(opts.badge && String(sub).trim() === String(opts.badge).trim()))
    h += '<div class="s ellipsis">' + App.esc(sub) + '</div>';
  h += '</div>';
  if (opts.badge) h += '<div class="badge ' + (opts.badgeOk ? 'ok' : '') + '">' + App.esc(opts.badge) + '</div>';
  h += '<div class="arrow"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
  d.innerHTML = h;
  d.onclick = onclick;
  return d;
};

App.srcNote = function (txt) {
  var d = App.el('div', 'src', '<b>المصدر:</b> ' + App.esc(txt));
  return d;
};

/* ---------------- HOME ---------------- */
App.screens.home = function (v) {
  App.setTab('home');
  App.title('مسلم', 'القرآن الكريم والسنة والأذكار');
  var np = App.nextPrayer();
  var hero = App.el('div', 'hero');
  var h = '<div class="hero-top"><div><div class="hero-label">القادمة</div>' +
    '<div class="hero-prayer">' + np.name + '</div>' +
    '<div class="hero-time">' + App.fmtTime(np.hours, np.key) + '</div></div>' +
    '<div class="hero-count"><span class="hc-l">بعد</span><b>' + App.durParts(np.mins).num + '</b><span class="hc-u">' + App.durParts(np.mins).unit + '</span></div></div>';
  h += '<div class="hero-dates"><span>' + App.hijriLabel() + '</span><span>' + App.gregLabel() + '</span></div>';
  h += '<div class="hero-hsrc" style="font-size:var(--fs-xs);opacity:.75;margin-top:4px">' + App.hijriSrcLabel() + '</div>';
  hero.innerHTML = h;
  try { hero.style.setProperty('--hero-img', 'url("' + App.bgAbs(App.bgOf('prayer', np.key)) + '")'); } catch (e0) {}
  hero.onclick = function () { App.go('prayer'); };
  v.appendChild(hero);
  App.heroTick(hero);
  try { var nb = App.notifBanner && App.notifBanner(); if (nb) v.appendChild(nb); } catch (e0) {}

  /* ---- آية اليوم وحديث اليوم: من ملف صغير مستقل، والنص منقول حرفيًا ---- */
  var daily = App.el('div', 'card daily');
  daily.innerHTML = '<div class="muted" style="font-size:var(--fs-xs)">جارٍ التحميل…</div>';
  v.appendChild(daily);
  App.load('data/daily.json', function (dd) {
    if (!dd || !dd.ayahs || !dd.ayahs.length) { daily.parentNode && daily.parentNode.removeChild(daily); return; }
    var day = App.dayIndex();
    var ay = dd.ayahs[day % dd.ayahs.length];
    var hd = (dd.hadiths && dd.hadiths.length) ? dd.hadiths[day % dd.hadiths.length] : null;
    daily.innerHTML = '<div class="section-title" style="margin:0 2px 8px">آية اليوم</div>' +
      '<div class="daily-ayah">' + App.esc(ay.t) + '</div>' +
      '<div class="daily-ref">سورة ' + App.esc(ay.n) + ' · آية ' + App.num(String(ay.a)) + '</div>' +
      (hd ? '<div class="daily-div"></div><div class="section-title" style="margin:0 2px 6px">حديث اليوم</div>' +
        '<div class="daily-had">' + App.esc((function (mt) { return mt.length > 170 ? mt.slice(0, 170) + '…' : mt; })(hd.m || hd.t)) + '</div>' +
        '<div class="daily-ref">' + App.esc(hd.src) + ' · ' + App.num(App.dailyRef(hd)) + '</div>' : '') +
      '<div class="src" style="margin-top:10px"><b>المصدر:</b> الآية منقولة حرفيًا من نص تنزيل (tanzil.net)، والحديث من ' +
        (hd ? App.esc(hd.src) + ' كما هو في التطبيق.' : 'الصحيحين.') + '</div>';
    daily.onclick = function () {
      if (!hd) return;
      var sh = App.$('sheet'), inner = sh.querySelector('.sheet-inner');
      inner.innerHTML = '<div class="section-title" style="margin-top:0">' + App.esc(hd.src) + ' · ' + App.num(App.dailyRef(hd)) + '</div>' +
        '<div class="sheet-ayah" style="font-family:var(--quran);font-size:var(--fs-m);line-height:2">' + App.esc(hd.t) + '</div>' +
        '<div class="row" style="margin-top:12px"><button class="btn ghost" id="dClose">إغلاق</button></div>' +
        '<div class="src" style="margin-top:10px"><b>المصدر:</b> ' + App.esc(hd.src) + ' — النص منقول كما هو من نسخة التطبيق، بدون أي تغيير.</div>';
      sh.classList.remove('hidden');
      inner.querySelector('#dClose').onclick = function () { sh.classList.add('hidden'); };
    };
    App.localize(daily);
  });

  v.appendChild(App.el('div', 'section-title', 'أقسام التطبيق'));
  var grid = App.el('div', 'grid');
  var tiles = [
    ['quran', App.IC.quran, 'القرآن الكريم', '١١٤ سورة · قراء متعددون'],
    ['prayer', App.IC.mosque, 'مواقيت الصلاة', 'الأذان والإقامة'],
    ['qibla', App.IC.compass, 'اتجاه القبلة', 'بوصلة حسب موقعك'],
    ['adhkar', App.IC.beads, 'الأذكار', 'حصن المسلم'],
    ['tasbih', App.IC.counter, 'السبحة', 'عدّاد محفوظ'],
    ['hadith', App.IC.book, 'الحديث الشريف', 'البخاري ومسلم'],
    ['library', App.IC.books, 'المكتبة', 'كتب وعلوم'],
    ['ulum', App.IC.pen, 'العلوم الشرعية', 'تفسير وفقه وأحكام وتجويد'],
    ['arkanIslam', App.IC.star, 'أركان الإسلام', 'أعمال الإسلام'],
    ['arkanImanList', App.IC.heart, 'أركان الإيمان', 'أصول الإيمان']
  ];

  for (var i = 0; i < tiles.length; i++) {
    (function (t) {
      var d = App.el('div', 'tile');
      d.innerHTML = '<div class="ic">' + t[1] + '</div><div><div class="tt">' + t[2] + '</div><div class="ts">' + t[3] + '</div></div>';
      d.onclick = function () { App.go(t[0]); };
      grid.appendChild(d);
    })(tiles[i]);
  }
  v.appendChild(grid);
  App.relatedSections(v, ['quran','prayer','adhkar','hadith','library','arkan']);

  var last = App.store.get('lastRead', null);
  var mark = App.store.get('mark', null);
  if (mark || last) {
    v.appendChild(App.el('div', 'section-title', 'متابعة القراءة'));
    if (mark) {
      v.appendChild(App.itemRow(mark.name + ' — آية ' + App.num(String(mark.a)), 'الوقفة المحفوظة · ' + (mark.when || ''),
        function () {
          App.loadPages(function () { App.go('mushafPage', { p: App.pageOfAyah(mark.n, mark.a) }); });
        }, { icon: App.IC.quran }));
      v.appendChild(App.itemRow('إزالة الوقفة', 'مسح علامة الوقوف', function () {
        App.clearMark(); App.toast('تمت إزالة الوقفة'); App.render();
      }, { icon: App.IC.list }));
    } else if (last) {
      v.appendChild(App.itemRow('سورة ' + last.name, 'آية ' + last.ayah + ' · ' + last.when,
        function () {
          var lp = App.store.get('lastPage', 0);
          if (lp) App.go('mushafPage', { p: lp });
          else App.loadPages(function () { App.go('mushafPage', { p: App.pageOfSurah(last.n) }); });
        }, { icon: App.IC.quran }));
    }
  }
};

/* ---------------- MORE (الضبط والإعدادات فقط) ---------------- */
App.RELATED_SECTIONS = [
  ['quiz', 'أسئلة دينية', 'اختبر معلوماتك', 'quiz'],
  ['hajj', 'الحج والعمرة', 'المناسك خطوة بخطوة', 'kaaba'],
  ['prophets', 'قصص الأنبياء', 'من القرآن والسنة', 'scroll'],
  ['ramadan', 'رمضان', 'إمساكية وعدّاد السحور والإفطار', 'moon'],
  ['__shareapp', 'شارك التطبيق', 'ابعت اللينك لأصحابك', 'share'],
  ['mosque', 'أقرب مسجد', 'من خريطة OpenStreetMap', 'mosque'],
  ['ghazawat', 'الغزوات', 'من السيرة النبوية', 'shield'],
  ['miracles', 'المعجزات', 'من كتب الحديث بالنص', 'star'],
  ['sahaba', 'الصحابة', 'من كتب الحديث بالنص', 'star'],
  ['tree', 'شجرة الأنبياء', 'من آدم إلى محمد', 'tree'],
  ['seerah', 'السيرة النبوية', 'ابن هشام', 'lantern'],
  ['ruqyah', 'الرقية الشرعية', 'من الكتاب والسنة', 'shield'],
  ['duas', 'الأدعية المأثورة', '', 'hands'],
  ['asma', 'أسماء الله الحسنى', 'من القرآن والسنة', 'sparkle'],
  ['calendar', 'التقويم الهجري', 'المناسبات', 'calendar'],
  ['zakat', 'حاسبة الزكاة', '', 'coins'],
  ['faraid', 'حاسبة المواريث', '', 'tree'],
  ['habits', 'متتبع العبادات', 'صلوات وورد وصيام', 'chart'],
  ['wird', 'وردي اليومي', 'متابعة الختمة', 'bookmark'],
  ['search', 'بحث شامل', 'في كل المحتوى', 'search']
];

/* تُضاف في آخر الأقسام الرئيسية بدل ما تتكدس في «المزيد» */
App.relatedSections = function (v, exclude) {
  var rows = [];
  for (var i = 0; i < App.RELATED_SECTIONS.length; i++) {
    var it = App.RELATED_SECTIONS[i];
    if (exclude && exclude.indexOf(it[0]) >= 0) continue;
    rows.push(it);
  }
  if (!rows.length) return;
  v.appendChild(App.el('div', 'section-title', 'أقسام مرتبطة'));
  var list = App.el('div', App.listClass());
  v.appendChild(list);
  for (var j = 0; j < rows.length; j++) {
    (function (it) {
      list.appendChild(App.itemRow(it[1], it[2], function () {
        if (it[0] === '__shareapp') { App.shareApp(); return; }
        App.go(it[0]);
      }, { icon: App.IC[it[3]], compact: true, img: App.coverURI ? App.coverURI(it[1], 'قسم', 'home' + it[0], it[0], 'thumb') : null }));
    })(rows[j]);
  }
};

/* ---------------- QURAN LIST ---------------- */

/* ---------------- SURAH READER ---------------- */

App.share = function (text) {
  try {
    if (window.Android && Android.shareText) { Android.shareText(text); return; }
  } catch (e) {}
  if (navigator.share) { navigator.share({ text: text }); return; }
  App.toast('المشاركة غير متاحة');
};
