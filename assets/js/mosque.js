/* ===== مسلم — أقرب مسجد: طلب يدوي فقط من OpenStreetMap ===== */
App.OVERPASS = 'https://overpass-api.de/api/interpreter?data=';

App.haversine = function (la1, lo1, la2, lo2) {
  var R = 6371000, toRad = Math.PI / 180;
  var dLa = (la2 - la1) * toRad, dLo = (lo2 - lo1) * toRad;
  var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
          Math.cos(la1 * toRad) * Math.cos(la2 * toRad) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.sqrt(a));
};
App.bearing = function (la1, lo1, la2, lo2) {
  var toRad = Math.PI / 180, toDeg = 180 / Math.PI;
  var dLo = (lo2 - lo1) * toRad;
  var y = Math.sin(dLo) * Math.cos(la2 * toRad);
  var x = Math.cos(la1 * toRad) * Math.sin(la2 * toRad) - Math.sin(la1 * toRad) * Math.cos(la2 * toRad) * Math.cos(dLo);
  return (Math.atan2(y, x) * toDeg + 360) % 360;
};
App.compass8 = function (b) {
  var names = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
  return names[Math.round(b / 45) % 8];
};

App.screens.mosque = function (v) {
  App.title('أقرب مسجد', 'من خريطة OpenStreetMap');
  var st = App.store.get('mosqueLast') || null;

  var intro = App.el('div', 'card');
  intro.innerHTML = '<div style="line-height:1.9;font-size:var(--fs-s)">بندوّر على المساجد حوالي موقعك من خريطة OpenStreetMap — موقعك بيتبعت لهم وقت الطلب بس. مفيش أي طلب في الخلفية، ومفيش أي حاجة بتتبعت غير لما تدوس.</div>';
  v.appendChild(intro);

  var btn = App.el('button', 'btn solid', 'دوّر على المساجد حواليّ');
  btn.style.marginTop = '10px';
  v.appendChild(btn);

  var status = App.el('div', 'muted', '');
  status.style.cssText = 'margin-top:8px;font-size:var(--fs-xs);line-height:1.8';
  v.appendChild(status);

  var listWrap = App.el('div', '');
  v.appendChild(listWrap);

  function drawMap(rows, la, lo) {
    if (!window.L || la === undefined || lo === undefined) return;
    var box = App.el('div', 'card');
    box.style.cssText = 'padding:0;overflow:hidden;margin-bottom:10px';
    var md = App.el('div', '');
    md.style.cssText = 'height:250px;width:100%;direction:ltr';
    box.appendChild(md);
    var cap = App.el('div', 'muted', 'الخريطة من OpenStreetMap — محتاجة نت. القايمة تحت بتشتغل من غيره.');
    cap.style.cssText = 'font-size:10.5px;padding:6px 10px';
    box.appendChild(cap);
    listWrap.appendChild(box);
    try {
      var map = L.map(md, { zoomControl: true, attributionControl: true }).setView([la, lo], 14);
      try { map.attributionControl.setPrefix(''); } catch (e) {}
      var errs = 0;
      var tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' });
      tiles.on('tileerror', function () {
        errs++;
        if (errs >= 3) { box.style.display = 'none'; }
      });
      tiles.addTo(map);
      L.circleMarker([la, lo], { radius: 7, color: '#2f9e7a', fillColor: '#2f9e7a', fillOpacity: 0.9 }).addTo(map).bindPopup('موقعك');
      var pts = [[la, lo]];
      for (var i = 0; i < rows.length; i++) {
        pts.push([rows[i].lat, rows[i].lon]);
        L.marker([rows[i].lat, rows[i].lon]).addTo(map).bindPopup(rows[i].name);
      }
      try { map.fitBounds(pts, { padding: [24, 24], maxZoom: 15 }); } catch (e) {}
      setTimeout(function () { try { map.invalidateSize(); } catch (e) {} }, 250);
    } catch (e) {}
  }

  function render(rows, note, la, lo) {
    listWrap.innerHTML = '';
    if (rows && rows.length) drawMap(rows, la, lo);
    if (note) {
      var n = App.el('div', 'card');
      n.innerHTML = '<div class="muted" style="line-height:1.9;font-size:var(--fs-s)">' + App.esc(note) + '</div>';
      listWrap.appendChild(n);
    }
    if (!rows || !rows.length) return;
    var l = App.el('div', App.listClass());
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var d = r.d < 1000 ? App.num(String(Math.round(r.d))) + ' متر' : App.num(String((r.d / 1000).toFixed(1))) + ' كم';
      l.appendChild(App.itemRow(r.name, d + ' · ' + App.compass8(r.b), function () {
        var map = 'geo:' + r.lat + ',' + r.lon + '?q=' + encodeURIComponent(r.name);
        try { if (window.Android && Android.shareText) { Android.shareText(map); return; } } catch (e) {}
        App.toast(map);
      }, { icon: App.IC.mosque }));
    }
    listWrap.appendChild(l);
    listWrap.appendChild(App.srcNote('المساجد من OpenStreetMap (قاعدة بيانات مفتوحة، ODbL). الترتيب بالمسافة الهوائية من موقعك.'));
  }

  if (st && st.rows && st.rows.length) {
    render(st.rows, 'آخر نتيجة محفوظة من ' + st.when + '.', st.la, st.lo);
  }

  btn.onclick = function () {
    btn.disabled = true;
    status.textContent = 'بنجيب موقعك…';
    if (!navigator.geolocation) { status.textContent = 'الجهاز مش بيدعم تحديد الموقع.'; btn.disabled = false; return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude, lo = pos.coords.longitude;
      status.textContent = 'بندوّر على المساجد على الخريطة…';
      var q = '[out:json][timeout:25];node["amenity"="place_of_worship"]["religion"="muslim"](around:3000,' +
              la.toFixed(5) + ',' + lo.toFixed(5) + ');out center 40;';
      App.netGet(App.OVERPASS + encodeURIComponent(q), function (txt) {
        btn.disabled = false;
        var data = null;
        try { data = JSON.parse(txt); } catch (e) { data = null; }
        if (!data || !data.elements) {
          status.textContent = 'مفيش نت أو الخريطة مش بترد دلوقتي. جرّب تاني بعد شوية.';
          if (st && st.rows && st.rows.length) render(st.rows, 'دي آخر نتيجة كانت محفوظة من ' + st.when + '.', st.la, st.lo);
          return;
        }
        var rows = [];
        for (var i = 0; i < data.elements.length; i++) {
          var e = data.elements[i];
          var lat = e.lat !== undefined ? e.lat : (e.center && e.center.lat);
          var lon = e.lon !== undefined ? e.lon : (e.center && e.center.lon);
          if (lat === undefined || lon === undefined) continue;
          var nm = (e.tags && (e.tags.name || e.tags['name:ar'] || e.tags['name:en'])) || 'مسجد';
          rows.push({ name: nm, lat: lat, lon: lon, d: App.haversine(la, lo, lat, lon), b: App.bearing(la, lo, lat, lon) });
        }
        rows.sort(function (a, b) { return a.d - b.d; });
        rows = rows.slice(0, 15);
        if (!rows.length) {
          status.textContent = 'مفيش مساجد مسجّلة على الخريطة في ٣ كم حوالي موقعك.';
          return;
        }
        status.textContent = 'لقيت ' + App.num(String(rows.length)) + ' مسجد في ٣ كم حوالي موقعك.';
        var now = new Date();
        App.store.set('mosqueLast', { rows: rows, la: la, lo: lo, when: App.gregLabelOf(now) + ' ' + App.fmtTime(now.getHours() + now.getMinutes() / 60) });
        render(rows, '', la, lo);
      });
    }, function () {
      btn.disabled = false;
      var denied = false;
      try { denied = !!(window.Android && Android.hasLocation && !Android.hasLocation()); } catch (e) {}
      if (denied) {
        status.innerHTML = 'إذن الموقع مقفول للتطبيق. فعّله من إعدادات الهاتف ← التطبيقات ← مسلم ← الصلاحيات ← الموقع. ' +
          '<a href="#" id="mPerm" style="color:var(--gold2);text-decoration:underline">افتح الإعدادات</a>';
        var mp = document.getElementById('mPerm');
        if (mp) mp.onclick = function (e) { e.preventDefault(); try { Android.openAppSettings(); } catch (er) {} };
      } else {
        status.innerHTML = 'محتاج إذن الموقع عشان أدوّر على المساجد حواليّك. الصفحة شغالة من غيره، بس مفيش نتايج. ' +
          '<a href="#" id="mPerm" style="color:var(--gold2);text-decoration:underline">جرّب تاني</a>';
        var mp2 = document.getElementById('mPerm');
        if (mp2) mp2.onclick = function (e) { e.preventDefault(); btn.click(); };
      }
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };
};
