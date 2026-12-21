/* ===== مسلم — المعجزات: آية بنصها + شرح من الجلالين + الحديث بكتابه وبابه ===== */
(function () {
  App.screens.miracles = function (v) {
    App.load('data/miracles2.json', function (d) {
      App.title('المعجزات', App.num(String((d.items || []).length)) + ' معجزة — آيات وأحاديث بالنص والمصدر');
      var l = App.el('div', App.listClass());
      v.appendChild(l);
      for (var i = 0; i < d.items.length; i++) {
        (function (m, idx) {
          var sub = '';
          if (m.ayat && m.ayat.length) sub = 'سورة ' + m.ayat[0].sura + ' · آية ' + App.num(String(m.ayat[0].an));
          else if (m.hadith && m.hadith.length) sub = m.hadith[0].book + ' · حديث ' + App.num(String(m.hadith[0].no));
          l.appendChild(App.itemRow(m.title, sub, function () { App.go('miracle', { i: idx }); },
            { icon: App.IC.star }));
        })(d.items[i], i);
      }
      v.appendChild(App.srcNote(d.src));
    });
  };

  App.screens.miracle = function (v, p) {
    App.load('data/miracles2.json', function (d) {
      var i = (p && typeof p.i === 'number') ? p.i : 0;
      var m = d.items[i] || d.items[0];
      var sub2 = (m.ayat && m.ayat.length) ? ('سورة ' + m.ayat[0].sura + ' · آية ' + App.num(String(m.ayat[0].an)))
        : (m.hadith && m.hadith.length ? (m.hadith[0].book + ' · حديث ' + App.num(String(m.hadith[0].no))) : '');
      App.title(m.title, sub2);

      if (m.expl) {
        var ec = App.el('div', 'card');
        ec.style.marginBottom = '10px';
        ec.innerHTML = '<div style="font-size:var(--fs-15);line-height:1.95">' + App.esc(m.expl) + '</div>';
        v.appendChild(ec);
      }

      var k;
      for (k = 0; k < (m.ayat || []).length; k++) {
        (function (a) {
          var c = App.el('div', 'card');
          c.style.marginBottom = '10px';
          var h = '<div style="font-family:var(--quran);font-size:var(--fs-l);line-height:2.1">' + App.esc(a.txt) + '</div>' +
            '<div class="muted" style="margin-top:6px;font-size:var(--fs-xs)">سورة ' + App.esc(a.sura) +
            ' — الآية ' + App.num(String(a.an)) + '</div>';
          if (a.tafsir) {
            h += '<div style="margin:14px 2px 6px;font-size:var(--fs-18);font-weight:700;color:var(--text)">الشرح — تفسير الجلالين</div>' +
              '<div style="font-size:var(--fs-15);line-height:1.95">' + App.esc(a.tafsir) + '</div>';
          }
          c.innerHTML = h;
          var row = App.el('div', 'row');
          row.style.marginTop = '10px';
          var b = App.el('button', 'btn sm ghost', 'التفسير كامل');
          b.onclick = function () { App.go('tafsirSurah', { n: a.sn }); };
          row.appendChild(b);
          c.appendChild(row);
          v.appendChild(c);
        })(m.ayat[k]);
      }

      for (k = 0; k < (m.hadith || []).length; k++) {
        (function (h2) {
          var c = App.el('div', 'card');
          c.style.marginBottom = '10px';
          c.innerHTML = '<div style="font-size:var(--fs-13);font-weight:700;color:var(--gold2)">' +
            App.esc(h2.book) + (h2.ch ? ' · ' + App.esc(h2.ch) : '') + ' · حديث ' + App.num(String(h2.no)) + '</div>' +
            '<div style="font-family:var(--quran);font-size:var(--fs-15);line-height:2.05;margin-top:8px">' + App.esc(h2.text) + '</div>';
          var row = App.el('div', 'row');
          row.style.marginTop = '10px';
          var b = App.el('button', 'btn sm ghost', 'افتح الحديث');
          b.onclick = function () { App.go('hadithList', { slug: h2.slug, ch: h2.ch_id || h2.ch }); };
          row.appendChild(b);
          c.appendChild(row);
          v.appendChild(c);
        })(m.hadith[k]);
      }

      v.appendChild(App.srcNote(d.src + '. الشرح منقول من تفسير الجلالين الموجود في التطبيق، والحديث من نسخة الكتاب داخل التطبيق بترقيمه.'));

      var nav = App.el('div', 'row');
      nav.style.marginTop = '10px';
      var nx = App.el('button', 'btn sm ghost', 'اللي بعدها ›');
      var pv = App.el('button', 'btn sm ghost', '‹ اللي قبلها');
      if (i <= 0) pv.disabled = true;
      if (i >= d.items.length - 1) nx.disabled = true;
      pv.onclick = function () { if (i > 0) App.go('miracle', { i: i - 1 }, true); };
      nx.onclick = function () { if (i < d.items.length - 1) App.go('miracle', { i: i + 1 }, true); };
      nav.appendChild(nx); nav.appendChild(pv);
      v.appendChild(nav);
    });
  };
})();
