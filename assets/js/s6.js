/* ===== مسلم — الزكاة الشاملة وحساب المواريث ===== */
App.money = function (x) {
  var n = Math.round(x * 100) / 100;
  return n.toLocaleString('en-US');
};

App.inputRow = function (label, id, val, hint) {
  return '<div style="margin-top:10px"><div class="muted">' + label + (hint ? ' <span style="opacity:.7">(' + hint + ')</span>' : '') + '</div>' +
    '<input id="' + id + '" class="zin" inputmode="decimal" value="' + App.esc(val) + '" placeholder="0" ' +
    'style="width:100%;background:var(--soft);border:1px solid var(--line);border-radius:var(--r-m);padding:11px 12px;' +
    'color:inherit;font-family:inherit;font-size:var(--fs-m);margin-top:6px;direction:ltr"></div>';
};

App.screens.zakat = function (v) {
  App.title('حاسبة الزكاة', 'حساب فقط — لا دفع');
  var st = App.store.get('zakat2', {
    cash: '', gold: '', goldPrice: '', silver: '', silverPrice: '', stocks: '', goods: '', debts: '', nisab: 'gold'
  });
  var card = App.el('div', 'card');
  card.innerHTML =
    '<div class="muted">أدخل المبالغ بالجنيه المصري. الحساب كله على جهازك بدون إنترنت.</div>' +
    App.inputRow('النقود والمدخرات', 'z1', st.cash) +
    App.inputRow('وزن الذهب', 'z2', st.gold, 'بالجرام') +
    App.inputRow('سعر جرام الذهب اليوم', 'z3', st.goldPrice, 'تدخله يدويًا') +
    App.inputRow('وزن الفضة', 'z4', st.silver, 'بالجرام') +
    App.inputRow('سعر جرام الفضة', 'z5', st.silverPrice) +
    App.inputRow('قيمة الأسهم والصناديق', 'z6', st.stocks) +
    App.inputRow('قيمة عروض التجارة', 'z7', st.goods) +
    App.inputRow('ديون عليك حالّة', 'z8', st.debts) +
    '<div class="row" style="margin-top:14px"><span class="muted">النصاب المعتمد</span>' +
    '<button class="btn sm" id="zNis" style="margin-right:auto">' + (st.nisab === 'gold' ? 'الذهب (٨٥ جرامًا)' : 'الفضة (٥٩٥ جرامًا)') + '</button></div>';
  v.appendChild(card);

  var res = App.el('div', 'card');
  res.style.marginTop = '12px';
  v.appendChild(res);

  function num(id) {
    var el = v.querySelector('#' + id);
    if (!el) return 0;
    var x = parseFloat((el.value || '').replace(/,/g, ''));
    return isNaN(x) ? 0 : x;
  }
  function calc() {
    ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8'].forEach(function (id, i) {
      var keys = ['cash', 'gold', 'goldPrice', 'silver', 'silverPrice', 'stocks', 'goods', 'debts'];
      var el = v.querySelector('#' + id);
      if (el) st[keys[i]] = el.value;
    });
    App.store.set('zakat2', st);
    var goldVal = num('z2') * num('z3');
    var silverVal = num('z4') * num('z5');
    var base = num('z1') + goldVal + silverVal + num('z6') + num('z7') - num('z8');
    if (base < 0) base = 0;
    var nisabVal = st.nisab === 'gold' ? 85 * num('z3') : 595 * num('z5');
    var reached = nisabVal > 0 && base >= nisabVal;
    var zakat = reached ? base * 0.025 : 0;
    res.innerHTML =
      '<div class="muted">الوعاء الزكوي (بعد خصم الديون)</div>' +
      '<div style="font-size:var(--fs-l);color:var(--gold2);font-weight:700;margin:4px 0">' + App.num(App.money(base)) + ' جنيه</div>' +
      '<div class="muted" style="margin-top:10px">قيمة النصاب</div>' +
      '<div style="font-size:var(--fs-m);margin-top:2px">' + (nisabVal > 0 ? App.num(App.money(nisabVal)) + ' جنيه' : 'أدخل سعر الجرام لحساب النصاب') + '</div>' +
      '<div class="muted" style="margin-top:10px">' + (reached ? 'بلغت النصاب — الزكاة المستحقة (٢٫٥٪)' : 'لم تبلغ النصاب — لا زكاة') + '</div>' +
      '<div style="font-size:var(--fs-xl);color:var(--gold2);font-weight:700;margin-top:4px">' + App.num(App.money(zakat)) + ' جنيه</div>' +
      '<div class="muted" style="margin-top:12px;line-height:1.8">زكاة الفطر: عن كل فرد صاع من طعام (نحو ٢٫٥–٣ كجم من غالب طعام البلد)، وتُخرج قبل صلاة العيد.</div>';
    App.localize(res);
  }
  var inputs = v.querySelectorAll('.zin');
  for (var i = 0; i < inputs.length; i++) inputs[i].oninput = calc;
  v.querySelector('#zNis').onclick = function () {
    st.nisab = st.nisab === 'gold' ? 'silver' : 'gold';
    this.textContent = st.nisab === 'gold' ? 'الذهب (٨٥ جرامًا)' : 'الفضة (٥٩٥ جرامًا)';
    calc();
  };
  calc();
  v.appendChild(App.srcNote('الحساب: ٢٫٥٪ من مجموع النقود والذهب والفضة والأسهم وعروض التجارة بعد خصم الديون، إذا بلغ النصاب وحال عليه الحول (سنة قمرية). النصاب ٨٥ جرامًا من الذهب أو ٥٩٥ جرامًا من الفضة. راجع أهل العلم في تفاصيل مالك.'));
};

/* ---------------- المواريث ---------------- */
App.HEIRS = [
  ['husband', 'الزوج', 1], ['wives', 'الزوجة', 4],
  ['father', 'الأب', 1], ['mother', 'الأم', 1],
  ['gfather', 'الجد (أب الأب)', 1], ['gmother', 'الجدة', 1],
  ['sons', 'الابن', 10], ['daughters', 'البنت', 10],
  ['grandsons', 'ابن الابن', 10], ['granddaughters', 'بنت الابن', 10],
  ['fbro', 'الأخ الشقيق', 10], ['fsis', 'الأخت الشقيقة', 10],
  ['pbro', 'الأخ لأب', 10], ['psis', 'الأخت لأب', 10],
  ['maternal', 'الأخ/الأخت لأم', 10]
];

App.screens.faraid = function (v) {
  App.title('حاسبة المواريث', 'الفرض والتعصيب');
  var st = App.store.get('faraidIn', { estate: '', h: {} });
  var card = App.el('div', 'card');
  card.innerHTML = App.inputRow('قيمة التركة', 'fEstate', st.estate, 'بعد سداد الديون والوصية') +
    '<div class="muted" style="margin-top:14px">عدد الورثة</div>';
  v.appendChild(card);

  var counts = {};
  for (var i = 0; i < App.HEIRS.length; i++) {
    (function (h) {
      counts[h[0]] = st.h[h[0]] || 0;
      var row = App.el('div', 'row');
      row.style.padding = '7px 0';
      row.style.borderBottom = '1px solid var(--line)';
      row.innerHTML = '<div class="grow" style="font-size:var(--fs-s)">' + h[1] + '</div>' +
        '<button class="mini" data-m="1">−</button>' +
        '<div style="width:34px;text-align:center;font-size:var(--fs-s)" class="cnt">' + App.num(counts[h[0]]) + '</div>' +
        '<button class="mini" data-p="1">+</button>';
      card.appendChild(row);
      row.querySelector('[data-p]').onclick = function () {
        if (counts[h[0]] < h[2]) counts[h[0]]++;
        row.querySelector('.cnt').textContent = App.num(counts[h[0]]);
        calc();
      };
      row.querySelector('[data-m]').onclick = function () {
        if (counts[h[0]] > 0) counts[h[0]]--;
        row.querySelector('.cnt').textContent = App.num(counts[h[0]]);
        calc();
      };
    })(App.HEIRS[i]);
  }

  var out = App.el('div', '');
  v.appendChild(out);

  function calc() {
    var estate = parseFloat((v.querySelector('#fEstate').value || '').replace(/,/g, ''));
    st.estate = v.querySelector('#fEstate').value;
    st.h = counts;
    App.store.set('faraidIn', st);
    var inp = { estate: isNaN(estate) ? 0 : estate };
    for (var k in counts) if (counts.hasOwnProperty(k)) inp[k] = counts[k];
    var r = App.faraid(inp);
    out.innerHTML = '';
    if (!r.items.length) {
      var w = App.el('div', 'card');
      w.innerHTML = '<div class="muted">' + (r.warns.length ? App.esc(r.warns.join(' ')) : 'أدخل الورثة لعرض الأنصبة.') + '</div>';
      out.appendChild(w);
      App.localize(out);
      return;
    }
    var card2 = App.el('div', 'card');
    card2.innerHTML = '<div class="muted">قيمة التركة</div><div style="font-size:var(--fs-l);color:var(--gold2);font-weight:700;margin-bottom:10px">' +
      App.num(App.money(inp.estate)) + ' جنيه</div>';
    for (var i = 0; i < r.items.length; i++) {
      var it = r.items[i];
      card2.innerHTML += '<div style="padding:9px 0;border-top:1px solid var(--line)">' +
        '<div class="row"><div class="grow" style="font-size:var(--fs-s)">' + App.esc(it.name) + '</div>' +
        '<div style="text-align:left"><div class="gold" style="font-size:var(--fs-s);font-weight:600">' + App.num(App.money(it.amount)) + ' جنيه</div>' +
        '<div class="muted">' + App.num(it.pct) + '٪' + (it.frac !== '—' ? ' · ' + App.num(it.frac) : '') + '</div></div></div>' +
        '<div class="muted" style="margin-top:3px">' + App.esc(it.reason) + '</div></div>';
    }
    out.appendChild(card2);
    if (r.warns.length) {
      var wc = App.el('div', 'card');
      wc.style.marginTop = '10px';
      wc.style.borderColor = 'rgba(212,162,76,.5)';
      wc.innerHTML = '<div class="gold" style="font-size:var(--fs-s);font-weight:600;margin-bottom:6px">تنبيه</div>' +
        r.warns.map(function (x) { return '<div class="muted" style="line-height:1.8">• ' + App.esc(x) + '</div>'; }).join('');
      out.appendChild(wc);
    }
    App.localize(out);
  }
  v.querySelector('#fEstate').oninput = calc;
  calc();
  v.appendChild(App.srcNote('الحساب على القواعد المشهورة للفرض والتعصيب والحجب الأساسي فقط. المسائل النادرة أو الخلافية (الجد مع الإخوة، الرد، ذوو الأرحام، المناسخة) لا تُحسب ويظهر تنبيه بمراجعة عالم.'));
};
