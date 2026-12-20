/* ===== مسلم — screens part 5: متتبع العبادات ===== */
App.screens.habits = function (v) {
  App.title('متتبع العبادات', '');
  var today = new Date();
  var key = function (d) {
    return d.getFullYear() + '-' + App.pad(d.getMonth() + 1) + '-' + App.pad(d.getDate());
  };
  var log = App.store.get('habits', {});
  var tkey = key(today);
  if (!log[tkey]) log[tkey] = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, wird: 0, fast: 0 };

  var head = App.el('div', 'card');
  v.appendChild(head);
  var grid = App.el('div', 'grid');
  v.appendChild(grid);
  v.appendChild(App.el('div', 'section-title', 'آخر ٧ أيام'));
  var week = App.el('div', 'card');
  v.appendChild(week);

  var prayers = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];

  function save() { App.store.set('habits', log); }
  function paint() {
    var d = log[tkey];
    var done = 0;
    for (var i = 0; i < prayers.length; i++) if (d[prayers[i][0]]) done++;
    var pct = Math.round((done + (d.wird ? 1 : 0) + (d.fast ? 1 : 0)) / 7 * 100);
    head.innerHTML = '<div class="row"><div class="grow"><div style="font-size:var(--fs-m);color:var(--gold2);font-weight:600">اليوم: ' +
      App.hijriLabel() + '</div><div class="muted">' + done + ' من ٥ صلوات · ' + (d.wird ? 'الورد ✓' : 'الورد —') +
      ' · ' + (d.fast ? 'صيام ✓' : 'صيام —') + '</div></div>' +
      '<div class="gold" style="font-size:var(--fs-xl);font-weight:700">' + pct + '٪</div></div>' +
      '<div class="progress" style="margin-top:12px"><i style="width:' + pct + '%"></i></div>';

    grid.innerHTML = '';
    for (var k = 0; k < prayers.length; k++) {
      (function (p) {
        var on = !!log[tkey][p[0]];
        var t = App.el('div', 'tile');
        t.style.minHeight = '70px';
        t.style.borderColor = on ? 'rgba(96,180,140,.45)' : '';
        t.innerHTML = '<div style="font-size:var(--fs-s);color:' + (on ? 'var(--gold)' : 'var(--text)') + '">' + p[1] + '</div>' +
          '<div class="ts">' + (on ? '✓ تم' : 'اضغط للتسجيل') + '</div>';
        t.onclick = function () {
          log[tkey][p[0]] = on ? 0 : 1;
          save(); paint(); App.vibrate(10);
        };
        grid.appendChild(t);
      })(prayers[k]);
    }
    [['wird', 'الورد اليومي'], ['fast', 'صيام الاثنين والخميس']].forEach(function (x) {
      var on = !!log[tkey][x[0]];
      var t = App.el('div', 'tile');
      t.style.minHeight = '70px';
      t.style.width = 'calc(50% - 5px)';
      t.style.borderColor = on ? 'rgba(96,180,140,.45)' : '';
      t.innerHTML = '<div style="font-size:var(--fs-s);color:' + (on ? 'var(--gold)' : 'var(--text)') + '">' + x[1] + '</div>' +
        '<div class="ts">' + (on ? '✓ تم' : 'اضغط للتسجيل') + '</div>';
      t.onclick = function () {
        log[tkey][x[0]] = on ? 0 : 1;
        save(); paint(); App.vibrate(10);
      };
      grid.appendChild(t);
    });

    var h = '';
    var total = 0, days = 0;
    for (var i = 6; i >= 0; i--) {
      var dd = new Date(today.getTime() - i * 86400000);
      var k2 = key(dd);
      var e = log[k2] || {};
      var n = 0;
      for (var j = 0; j < prayers.length; j++) if (e[prayers[j][0]]) n++;
      if (e.wird) n++;
      if (e.fast) n++;
      total += n; days++;
      var pctD = Math.round(n / 7 * 100);
      h += '<div class="row" style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05)">' +
        '<div style="width:64px;font-size:var(--fs-xs);color:var(--muted)">' + App.DAYS[dd.getDay()] + '</div>' +
        '<div class="progress" style="flex:1"><i style="width:' + pctD + '%"></i></div>' +
        '<div style="width:42px;text-align:left;font-size:var(--fs-xs);color:var(--gold)">' + n + '/7</div></div>';
    }
    h += '<div class="muted" style="margin-top:10px">متوسط الأسبوع: ' + Math.round(total / days) + ' من ٧ يوميًا</div>';
    week.innerHTML = h;
  }
  paint();
  v.appendChild(App.srcNote('البيانات محفوظة على جهازك فقط، ولا تُرسل لأي مكان.'));
};
