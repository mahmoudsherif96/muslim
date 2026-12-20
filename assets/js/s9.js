/* ===== مسلم — أركان الإسلام وأركان الإيمان (روابط لمحتوى موثّق داخل التطبيق) ===== */
App.ARKAN = [
  {
    k: 'shahada', ayat: [[47, 19], [3, 18]], t: 'الشهادتان', s: 'أول أركان الإسلام',
    d: 'شهادة أن لا إله إلا الله وأن محمدًا رسول الله. وأدلتها وشروطها وكلام أهل العلم عليها في كتب العقيدة والتوحيد.',
    keys: ['الطهارة', 'الصلاة'], links: [['hadith', 'hadith', 'البخاري ومسلم'], ['book', 'arbain', 'الأربعون النووية']]
  },
  {
    k: 'salah', ayat: [[2, 238], [4, 103]], t: 'الصلاة', s: 'الركن الثاني',
    d: 'أركان الصلاة وواجباتها وسننها وأحكامها مفصّلة في كتب الفقه، مع مواقيت الصلاة والقبلة داخل التطبيق.',
    keys: ['الصلاة', 'الطهارة', 'الأذان', 'الجمعة'], links: [['prayer', 'مواقيت الصلاة'], ['qibla', 'اتجاه القبلة'], ['adhkar', 'أذكار الصلاة']]
  },
  {
    k: 'zakat', ayat: [[9, 103], [2, 110]], t: 'الزكاة', s: 'الركن الثالث',
    d: 'الزكاة حق في المال، ولها أنصبة وحول وأصناف مستحقة. أبوابها في كتب الفقه، ومعها حاسبة داخل التطبيق.',
    keys: ['الزكاة', 'الصدقة'], links: [['zakat', 'حاسبة الزكاة']]
  },
  {
    k: 'sawm', ayat: [[2, 183], [2, 185]], t: 'الصوم', s: 'الركن الرابع',
    d: 'صوم رمضان وأحكام الصيام وما يفسده وما يبيح الفطر، وأبواب صيام التطوع.',
    keys: ['الصيام', 'الصوم', 'رمضان', 'الاعتكاف'], links: [['calendar', 'التقويم الهجري'], ['habits', 'متتبع العبادات']]
  },
  {
    k: 'hajj', ayat: [[3, 97], [2, 196]], t: 'الحج', s: 'الركن الخامس',
    d: 'مناسك الحج والعمرة خطوة بخطوة وأحكامها في أبواب الفقه.',
    keys: ['الحج', 'العمرة', 'الهدي', 'الإحرام'], links: [['book', 'fiqh', 'عمدة الفقه']]
  }
];

App.ARKAN_IMAN = [
  { t: 'الإيمان بالله', d: 'توحيد الله وإفراده بالعبادة، وإثبات أسمائه وصفاته كما جاءت في الوحي، والإيمان بربوبيته ووحدانيته وألوهيته.',
    ayat: [[2, 255], [112, 1]], links: [['book', 'arbain', 'الأربعون النووية'], ['hadith', 'hadith', 'الصحيحان']] },
  { t: 'الإيمان بالملائكة', d: 'الإيمان بوجودهم، وأنهم عباد مكرمون لا يعصون الله ما أمرهم ويفعلون ما يُؤمرون.',
    ayat: [[2, 285], [66, 6]], links: [['book', 'arbain', 'الأربعون النووية']] },
  { t: 'الإيمان بالكتب', d: 'الإيمان بأن الله أنزل كتبًا على رسله، وأن القرآن خاتمها ومهيمن عليها، وهو المحفوظ إلى قيام الساعة.',
    ayat: [[4, 136], [2, 2]], links: [['quran', 'المصحف']] },
  { t: 'الإيمان بالرسل', d: 'الإيمان بجميع أنبياء الله ورسله، وأن محمدًا خاتمهم، وأن رسالتهم كلها دعوة إلى توحيد الله.',
    ayat: [[4, 164], [2, 285]], links: [['book', 'seerah', 'السيرة النبوية']] },
  { t: 'الإيمان باليوم الآخر', d: 'الإيمان بالبعث والحساب والجزاء والجنة والنار، وأن ذلك واقع لا محالة.',
    ayat: [[3, 185], [2, 281]], links: [['book', 'riyad', 'رياض الصالحين']] },
  { t: 'الإيمان بالقدر', d: 'الإيمان بأن كل ما يجري في الكون بعلم الله ومشيئته، خيره وشره، مع الأخذ بالأسباب.',
    ayat: [[54, 49], [25, 2]], links: [['book', 'arbain', 'الأربعون النووية']] }
];


/* كتلة الأدلة من القرآن — النص يُقرأ من ملف القرآن المتحقّق، لا يُكتب يدويًا */
App.ayatBlock = function (v, refs, onDone) {
  App.load('data/quran.json', function (qd) {
    v.appendChild(App.el('div', 'section-title', 'من القرآن'));
    /* آية آية بالتدريج: الصفحات اللي فيها عشرات المواضع ما تترسمش كلها مرة واحدة */
    App.lazyList(v, refs.length, function (i) {
      var sn = refs[i][0], an = refs[i][1];
      var surah = qd.surahs[sn - 1];
      if (!surah || !surah.ayat[an - 1]) return null;
      var card = App.el('div', 'card');
      var txt = App.el('div', '');
      txt.style.cssText = 'font-family:var(--quran);font-size:var(--fs-l);line-height:2.1;direction:rtl';
      txt.textContent = surah.ayat[an - 1];
      var ref = App.el('div', 'muted');
      ref.style.cssText = 'margin-top:8px;font-size:var(--fs-xs)';
      ref.textContent = 'سورة ' + surah.name + ' — الآية ' + (an);
      card.appendChild(txt); card.appendChild(ref);
      card.onclick = function () { App.go('surah', { n: sn, ayah: an }); };
      return card;
    }, 6);
    App.localize(v);
    v.appendChild(App.srcNote('نص القرآن منقول حرفيًا من مصحف تنزيل (tanzil.net) — نفس الملف المستخدم في المصحف داخل التطبيق.'));
  App.relatedSections(v, ['quran','prayer','adhkar','hadith','library','arkan']);
    if (onDone) onDone();
  });
};

App.screens.arkanIman = function (v, p) {
  var a = App.ARKAN_IMAN[p.i || 0] || App.ARKAN_IMAN[0];
  App.title(a.t, 'أركان الإيمان');
  var card = App.el('div', 'card');
  card.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:700">' + App.esc(a.t) + '</div>' +
    '<div class="muted" style="margin-top:8px;line-height:1.9">' + App.esc(a.d) + '</div>';
  v.appendChild(card);
  App.ayatBlock(v, a.ayat || [], function () {
    if (!a.links || !a.links.length) return;
    v.appendChild(App.el('div', 'section-title', 'أقسام مرتبطة'));
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    for (var x = 0; x < a.links.length; x++) {
      (function (ln) {
        var lbl2 = ln[2] || ln[1];
        l.appendChild(App.itemRow(lbl2, '', function () {
          if (ln[0] === 'book') App.go('book', { slug: ln[1] });
          else if (ln[0] === 'hadith') App.go('hadith');
          else if (ln[0] === 'quran') App.go('quran');
          else App.go(ln[0]);
        }, { icon: App.IC.list }));
      })(a.links[x]);
    }
  });
};

App.screens.arkanIslam = function (v) {
  App.title('أركان الإسلام', 'أركان الإسلام');
  var l1 = App.el('div', App.listClass());
  v.appendChild(l1);
  for (var i = 0; i < App.ARKAN.length; i++) {
    (function (a, i) {
      l1.appendChild(App.itemRow(a.t, a.s, function () { App.go('arkanItem', { i: i }); }, { num: i + 1 }));
    })(App.ARKAN[i], i);
  }
  v.appendChild(App.srcNote('الشرح التفصيلي والأدلة في كتب المكتبة (عمدة الفقه، رياض الصالحين، الصحيحان). لا يوجد نص ديني مكتوب هنا من عندنا — كل التفاصيل محوّلة إلى مصادرها داخل التطبيق.'));
};

App.screens.arkanImanList = function (v) {
  App.title('أركان الإيمان', 'أركان الإيمان');
  var l2 = App.el('div', App.listClass());
  v.appendChild(l2);
  for (var j = 0; j < App.ARKAN_IMAN.length; j++) {
    (function (a, j) {
      var d = App.el('div', 'item');
      d.innerHTML = '<div class="num">' + App.num(String(j + 1)) + '</div><div class="grow"><div class="t">' + App.esc(a.t) +
        '</div><div class="s" style="white-space:normal">' + App.esc(a.d) + '</div></div><div class="arrow">‹</div>';
      d.onclick = function () { App.go('arkanIman', { i: j }); };
      l2.appendChild(d);
    })(App.ARKAN_IMAN[j], j);
  }
  v.appendChild(App.srcNote('الشرح التفصيلي والأدلة في كتب المكتبة (عمدة الفقه، رياض الصالحين، الصحيحان). لا يوجد نص ديني مكتوب هنا من عندنا — كل التفاصيل محوّلة إلى مصادرها داخل التطبيق.'));
};

App.screens.arkanItem = function (v, p) {
  var a = App.ARKAN[p.i];
  App.title(a.t, a.s);
  var card = App.el('div', 'card');
  card.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:700">' + App.esc(a.t) + '</div>' +
    '<div class="muted" style="margin-top:8px;line-height:1.9">' + App.esc(a.d) + '</div>';
  v.appendChild(card);

  var after = App.el('div', '');
  App.ayatBlock(after, a.ayat || [], null);
  v.appendChild(after);

  v.appendChild(App.el('div', 'section-title', 'أبواب من كتب الفقه'));
  var list = App.el('div', App.listClass());
  v.appendChild(list);
  App.load('data/books/fiqh.json', function (d) {
    var shown = 0;
    for (var i = 0; i < d.chapters.length; i++) {
      var t = d.chapters[i].t || '';
      var hit = false;
      for (var k = 0; k < a.keys.length; k++) if (t.indexOf(a.keys[k]) >= 0) { hit = true; break; }
      if (!hit) continue;
      if (shown++ > 24) break;
      (function (i, t) {
        list.appendChild(App.itemRow(t, 'عمدة الفقه — ابن قدامة', function () {
          App.go('book', { slug: 'fiqh', ch: i });
        }, { icon: App.IC.book }));
      })(i, t);
    }
    if (!shown) list.innerHTML = '<div class="empty">لا أبواب مطابقة</div>';

    v.appendChild(App.el('div', 'section-title', 'أقسام مرتبطة'));
    var l2 = App.el('div', App.listClass());
    v.appendChild(l2);
    for (var x = 0; x < a.links.length; x++) {
      (function (ln) {
        var lbl = ln[2] || ln[1];
        l2.appendChild(App.itemRow(lbl, '', function () {
          if (ln[0] === 'book') App.go('book', { slug: ln[1] });
          else if (ln[0] === 'hadith') App.go('hadith');
          else if (ln[0] === 'quran') App.go('quran');
          else App.go(ln[0]);
        }, { icon: App.IC.list }));
      })(a.links[x]);
    }
    v.appendChild(App.srcNote('كل المحتوى أعلاه منقول من كتبه المذكورة داخل التطبيق.'));
  });
};
