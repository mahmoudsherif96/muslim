/* ===== مسلم — إمساكية رمضان وعدّاد السحور والإفطار ===== */
App.RAMADAN_DAYS = 30;

App.ramadanStart = function () {
  var info = App.hijriInfo(new Date());
  var rows = App.hijriRows();
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (r.h[1] !== 9) continue;
    if (r.h[0] > info.y || (r.h[0] === info.y && r.h[1] >= info.m)) return r;
  }
  return null;
};

App.ramadanNextStart = function (row) {
  var rows = App.hijriRows();
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].g > row.g) return rows[i];
  }
  return null;
};

/* عدّاد السحور والإفطار لليوم */
App.ramadanCountdown = function () {
  var t = App.todayTimes();
  var now = new Date();
  var nowH = now.getHours() + now.getMinutes() / 60;
  if (t.maghrib !== null && nowH < t.maghrib) {
    return { kind: 'iftar', left: t.maghrib - nowH, at: t.maghrib, name: 'الإفطار' };
  }
  return { kind: 'suhoor', left: (24 - nowH) + t.fajr, at: t.fajr, name: 'السحور' };
};

App.screens.ramadan = function (v) {
  App.title('رمضان', 'الإمساكية وعدّاد السحور والإفطار');
  var row = App.ramadanStart();
  if (!row) {
    v.appendChild(App.el('div', 'empty', 'مفيش بيانات لرمضان في الجدول.'));
    return;
  }
  var nxt = App.ramadanNextStart(row);
  var start = App.isoToDate(row.g);
  var end = nxt ? App.isoToDate(nxt.g) : new Date(start.getFullYear(), start.getMonth(), start.getDate() + 30);
  var days = Math.round((end - start) / 86400000);
  if (days < 29 || days > 30) days = 30;
  var info = App.hijriInfo(new Date());
  var todayIso = App.isoOf(new Date());
  var inRamadan = (todayIso >= row.g && todayIso < App.isoOf(end));

  /* العدّاد */
  var cd = App.ramadanCountdown();
  var card = App.el('div', 'hero');
  var hh = Math.floor(cd.left), mm = Math.round((cd.left - hh) * 60);
  if (mm === 60) { mm = 0; hh++; }
  card.innerHTML = '<div class="hero-top"><div><div class="hero-label">باقي على ' + cd.name + '</div>' +
    '<div class="hero-prayer">' + cd.name + '</div>' +
    '<div class="hero-time">' + App.fmtTime(cd.at, cd.kind === 'iftar' ? 'maghrib' : 'fajr') + '</div></div>' +
    '<div class="hero-count">باقي<b>' + App.durAr(Math.round(cd.left * 60)) + '</b></div></div>' +
    '<div class="hero-dates"><span>' + App.hijriLabel() + '</span><span>' + App.gregLabel() + '</span></div>';
  v.appendChild(card);
  App.heroTick(card);

  if (!inRamadan) {
    var left = Math.round((start - new Date()) / 86400000);
    var note = App.el('div', 'card');
    note.innerHTML = '<div style="line-height:1.9">' + (left > 0
      ? 'فاضل <b>' + App.num(String(left)) + '</b> يوم على أول رمضان — ' + App.gregLabelOf(start) + '، حسب ' + App.hijriSrcLabel({ src: row.s }) + '.'
      : 'رمضان اللي فات.') + '</div>';
    v.appendChild(note);
  }

  /* الإمساكية */
  v.appendChild(App.el('div', 'section-title', 'إمساكية رمضان ' + App.num(String(row.h[0])) + 'هـ'));
  var list = App.el('div', App.listClass());
  v.appendChild(list);
  for (var d = 0; d < days; d++) {
    var dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d);
    var t = App.timesFor(dt);
    var iso = App.isoOf(dt);
    var isToday = (iso === todayIso);
    var item = App.el('div', 'item' + (isToday ? ' now' : ''));
    item.innerHTML = '<div class="num">' + App.num(String(d + 1)) + '</div>' +
      '<div class="grow"><div class="t">' + App.gregLabelOf(dt) + '</div>' +
      '<div class="s">السحور ' + App.fmtTime(t.fajr, 'fajr') + ' · الإفطار ' + App.fmtTime(t.maghrib, 'maghrib') + '</div></div>';
    list.appendChild(item);
  }
  v.appendChild(App.srcNote('أول رمضان ' + App.gregLabelOf(start) + ' حسب ' + App.hijriSrcLabel({ src: row.s }) +
    '. المواقيت محسوبة على الجهاز بطريقة ' + App.METHODS[App.settings().method].name + ' لموقع ' + App.settings().city.n + '.'));

  /* زر متتبع الصيام */
  var b = App.el('button', 'btn ghost', 'متتبع الصيام والعبادات');
  b.style.marginTop = '10px';
  b.onclick = function () { App.go('habits'); };
  v.appendChild(b);
};
