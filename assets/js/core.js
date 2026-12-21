window.onerror = function (msg, src, line) {
  try {
    var b = document.getElementById('errbar');
    if (!b) {
      b = document.createElement('div');
      b.id = 'errbar';
      b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:80px;z-index:99;background:#3a1030;color:#ffd7d7;font:12px Cairo,sans-serif;padding:10px 12px;border-radius:var(--r-m);border:1px solid #a33;direction:rtl;max-height:120px;overflow:auto';
      document.body.appendChild(b);
    }
    b.textContent = 'خطأ: ' + msg + ' (سطر ' + line + ')';
  } catch (e) {}
  return false;
};

/* ===== مسلم — core utilities (ES5, offline) ===== */
var App = window.App || {};
window.App = App;

App.state = {
  route: 'home',
  stack: [],
  data: {},
  city: null,
  settings: null
};

/* ---------- storage ---------- */
App.store = {
  get: function (k, def) {
    var key = 'muslim.' + k;
    try {
      if (window.Android && Android.prefGet) {
        var s = Android.prefGet(key);
        if (s !== null && s !== undefined && s !== '') return JSON.parse(s);
      }
    } catch (e) {}
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? def : JSON.parse(v);
    } catch (e) { return def; }
  },
  set: function (k, v) {
    var key = 'muslim.' + k, str = JSON.stringify(v);
    try { if (window.Android && Android.prefSet) Android.prefSet(key, str); } catch (e) {}
    try { window.localStorage.setItem(key, str); } catch (e) {}
  },
  del: function (k) {
    var key = 'muslim.' + k;
    try { if (window.Android && Android.prefDel) Android.prefDel(key); } catch (e) {}
    try { window.localStorage.removeItem(key); } catch (e) {}
  }
};

App.settings = function () {
  if (!App.state.settings) {
    var DEF = { theme: 'ivory', mode: 'light', font: 2, city: { n: 'القاهرة', la: 30.0444, lo: 31.2357, c: 'مصر' },
      method: 'egypt', asr: 'shafi', reciter: '92', notif: 10, notifOn: false,
      tsbDailyOn: false, tsbDailyTime: '21:00', tsbGoalOn: false, dndOn: false,
      salawatDaily: false, salawatDailyTime: '20:00', bg: {} };
    var d = App.store.get('settings', null);
    if (!d || typeof d !== 'object') d = DEF;
    /* كل مفتاح ناقص في الإعدادات المحفوظة (نسخة قديمة من التطبيق) بياخد قيمته الافتراضية */
    for (var k in DEF) { if (d[k] === undefined || d[k] === null) d[k] = DEF[k]; }
    if (!d.city || d.city.la === undefined || d.city.lo === undefined) d.city = DEF.city;
    if (!d.bg || typeof d.bg !== 'object') d.bg = {};
    if (!d.theme || d.theme === 'dark' || d.theme === 'light') { d.theme = 'ivory'; }
    /* ترقية مرة واحدة: التطبيق يفتح على الثيم النهاري الجديد بدل القديم الغامق */
    var LIGHT = ['ivory', 'mint', 'sky', 'blush', 'stone'];
    if (!d.themeV2) {
      if (LIGHT.indexOf(d.theme) < 0) { d.theme = 'ivory'; d.mode = 'light'; }
      d.themeV2 = 1;
    }
    if (!d.mode) d.mode = (LIGHT.indexOf(d.theme) >= 0 ? 'light' : 'dark');
    App.state.settings = d;
  }
  return App.state.settings;
};
App.saveSettings = function () {
  App.store.set('settings', App.state.settings);
};

/* ---------- dom ---------- */
App.el = function (tag, cls, html) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined && html !== null) e.innerHTML = html;
  return e;
};
App.$ = function (id) { return document.getElementById(id); };
App.esc = function (s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};
/* نص كتاب: يحوّل فاصل الشطرين (U+2028) لسطر جديد بدل ما يطلع علامة */
App.txt = function (s) { return App.esc(s).replace(/\u2028/g, '<br>'); };
App.ar = function (n) { return String(n); };

App.VERSION = '0.0'; /* يُستبدل وقت البناء من versionName في المانيفست — متكتبهاش بإيدك */
/* لينك التطبيق — مكانه هنا وبس. يتغيّر هنا لما اللينك النهائي ييجي من APKPure. */
App.SHARE_URL = '';
App.shareApp = function () {
  var url = App.SHARE_URL || '';
  if (!url) { App.toast('لينك التطبيق هيتحط أول ما ننشر'); return; }
  var msg = 'تطبيق مسلم — القرآن والسنة والأذكار، بيعمل بدون إنترنت: ' + url;
  try { if (window.Android && Android.shareText) { Android.shareText(msg); return; } } catch (e) {}
  App.toast(msg);
};
App.countWord = function (n, one, few, many) {
  var d = n % 100, t = n % 10;
  if (d >= 11 && d <= 99) return many;
  if (t === 1) return one;
  if (t >= 2 && t <= 10) return few;
  return many;
};
App.ayahWord = function (n) { return App.countWord(n, 'آية', 'آيات', 'آية'); };
App.dhikrWord = function (n) { return App.countWord(n, 'ذكر', 'أذكار', 'ذكرًا'); };
App.mawdiWord = function (n) {
  if (n === 1) return 'موضع واحد';
  if (n === 2) return 'موضعان';
  if (n >= 3 && n <= 10) return 'مواضع';
  return 'موضعًا';
};

App.AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
App.num = function (s) {
  return String(s === undefined || s === null ? '' : s).replace(/[0-9]/g, function (d) {
    return App.AR_DIGITS[+d];
  });
};
/* أرقام عربية-هندية أو لاتينية → رقم صحيح */
App.unum = function (s) {
  var m = { '\u0660': '0', '\u0661': '1', '\u0662': '2', '\u0663': '3', '\u0664': '4',
            '\u0665': '5', '\u0666': '6', '\u0667': '7', '\u0668': '8', '\u0669': '9',
            '\u06F0': '0', '\u06F1': '1', '\u06F2': '2', '\u06F3': '3', '\u06F4': '4',
            '\u06F5': '5', '\u06F6': '6', '\u06F7': '7', '\u06F8': '8', '\u06F9': '9' };
  return String(s === undefined || s === null ? '' : s)
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) { return m[c]; })
    .replace(/[^0-9]/g, '');
};

App.localize = function (root) {
  if (!root) return;
  try {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    for (var i = 0; i < nodes.length; i++) {
      var v = nodes[i].nodeValue;
      if (v && /[0-9]/.test(v) && !/[A-Za-z]/.test(v)) nodes[i].nodeValue = App.num(v);
    }
  } catch (e) {}
};

App.toast = function (msg) {
  var t = App.$('toast');
  t.textContent = App.num(msg);
  t.classList.remove('hidden');
  clearTimeout(App._tt);
  App._tt = setTimeout(function () { t.classList.add('hidden'); }, 1900);
};

App.confirm = function (opts) {
  try {
    var old = document.getElementById('dlg');
    if (old) old.parentNode.removeChild(old);
    var wrap = document.createElement('div');
    wrap.id = 'dlg';
    wrap.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:0;background:rgba(0,0,0,.55);z-index:130;display:flex;align-items:flex-end;padding:16px;direction:rtl';
    var card = document.createElement('div');
    card.className = 'card';
    card.style.cssText = 'width:100%;margin:0';
    var t = document.createElement('div');
    t.style.cssText = 'font-weight:700;font-size:var(--fs-m)';
    t.textContent = opts.title || '';
    var m = document.createElement('div');
    m.className = 'muted';
    m.style.cssText = 'margin-top:8px;line-height:1.9;white-space:pre-line';
    m.textContent = opts.msg || '';
    var row = document.createElement('div');
    row.className = 'row';
    row.style.marginTop = '14px';
    var ok = document.createElement('button');
    ok.className = 'btn solid';
    ok.textContent = opts.ok || 'موافق';
    var no = document.createElement('button');
    no.className = 'btn ghost';
    no.textContent = opts.cancel || 'إلغاء';
    function close() { try { wrap.parentNode.removeChild(wrap); } catch (e) {} }
    ok.onclick = function () { close(); if (opts.onOk) opts.onOk(); };
    no.onclick = function () { close(); if (opts.onCancel) opts.onCancel(); };
    row.appendChild(ok); row.appendChild(no);
    card.appendChild(t); card.appendChild(m); card.appendChild(row);
    wrap.appendChild(card);
    document.body.appendChild(wrap);
    App.localize(card);
  } catch (e) { App.diagAdd('confirm', e); }
};

App.vibrate = function (ms) {
  try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
};

/* ---------- Arabic search normalisation (للمطابقة فقط، النص المعروض لا يتغير) ---------- */
App.normCore = function (str, dropMark) {
  if (!str) return '';
  var t = String(str);
  try {
    /* مفتاح بحث موحّد بين الرسم العثماني والكتابة الحديثة.
       dropMark = false: الألف الخنجرية تتحوّل ألف (إبرٰهيم = ابراهيم)
       dropMark = true : الألف الخنجرية تتشال (الرحمٰن = الرحمن)
       بنفهرس الشكلين مع بعض، فالكلمة تتلاقى مهما كتبها المستخدم */
    /* في الرسم العثماني «الصلاة» مكتوبة «الصلوٰة»: واو بعدها ألف خنجرية.
       بنحوّلها ألف قبل أي حاجة، عشان «الصلاة» تتلاقى من غير ما نلمس «المروة» */
    t = t.replace(/\u0648\u0670/g, '\u0627');
    t = dropMark ? t.replace(/\u0670/g, '') : t.replace(/\u0670/g, '\u0627');
    /* الۧ الصغيرة في الرسم العثماني بتقوم مقام ياء (إبرٰهۧم = إبراهيم) */
    t = t.replace(/\u06E7/g, '\u064A');
    t = t.replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, '');
    t = t.replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627');
    t = t.replace(/\u0621/g, '');
    t = t.replace(/\u0649/g, '\u064A');
    t = t.replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A');
    /* الطي القديم «وة → اة» اتشال: كان بيخلّي «المروة» تطابق «المرأة» */
    /* التاء المربوطة (ة) بس هي اللي بتتحوّل ه — التاء المفتوحة (ت) تفضل زي ما هي،
       عشان «اللات» و«الصلوات» و«المؤمنات» ما تتلخبطش */
    t = t.replace(/\u0629/g, '\u0647');
    t = t.replace(/\s+/g, ' ').trim();
  } catch (e) {}
  return t;
};
App.norm = function (str) { return App.normCore(str, false); };/* شكل بيحافظ على الفرق بين الألف العادية (ا) والهمزة (أ إ آ ٱ).
   بنستخدمه عشان نسمح بألف زيادة قبل المفتاح بس لما تكون ألف عادية في النص،
   فـ«امرأة» تتلاقى مع «المرأة»، و«وأنهار» ما تتلاقاش مع «النهار». */
App.HAMZA = '\u0672';
App.normH = function (str) {
  if (!str) return '';
  var t = String(str);
  try {
    t = t.replace(/\u0670/g, '');
    t = t.replace(/\u0648\u0670/g, '\u0627');
    t = t.replace(/\u06E7/g, '\u064A');
    t = t.replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, '');
    t = t.replace(/[\u0622\u0623]/g, App.HAMZA);
    t = t.replace(/\u0621/g, '');
    t = t.replace(/\u0649/g, '\u064A');
    t = t.replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A');
    /* مفيش طي «وة → اة» هنا كمان */
    t = t.replace(/\u0629/g, '\u0647');
    t = t.replace(/\s+/g, ' ').trim();
  } catch (e) {}
  return t;
};


App.normNoMark = function (str) { return App.normCore(str, true); };
App.normNoAl = function (str) {
  return App.norm(str).replace(/(^|\s)\u0627\u0644/g, '$1');
};

/* مفاتيح كلمة من الاستعلام: الشكل بالألف والشكل من غيرها، وكل واحد من غير «ال» */
App.searchKeys = function (word) {
  var out = [], seen = {};
  var forms = [App.norm(word), App.normNoMark(word), App.normH(word)];
  for (var i = 0; i < forms.length; i++) {
    var f = forms[i];
    if (!f) continue;
    if (!seen[f]) { seen[f] = 1; out.push(f); }
    /* «ال» تتشال بس لو فضل ٣ حروف على الأقل، ومش خالص في «الله» و«اللهم»
       لأن الـ«ال» هناك جزء من الكلمة مش أداة تعريف («اللات» بتتشال عادي) */
    /* «الله» و«اللهم» و«اللات» أسماء، الـ«ال» فيها من الكلمة نفسها مش أداة تعريف */
    var isAllah = f.indexOf('\u0627\u0644\u0644\u0647') === 0 || f.indexOf('\u0627\u0644\u0644\u0627\u062A') === 0;
    if (!isAllah && f.length >= 5 && f.slice(0, 2) === '\u0627\u0644') {
      var g = f.slice(2);
      if (g && g.length >= 3 && !seen[g]) { seen[g] = 1; out.push(g); }
    }
  }
  return out;
};

/* الاستعلام يتقسّم كلمات، وكل كلمة ليها مفاتيحها — عبارة من كذا كلمة بتحتاج كلهم */
App.searchWords = function (q) {
  var parts = String(q || '').split(/[\s\u00A0\u060C\u061B.,!?؟«»()\[\]"'\u2013\u2014:\/\\]+/);
  var out = [];
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    var keys = App.searchKeys(parts[i]);
    if (keys.length) out.push(keys);
  }
  return out;
};

/* مطابقة على حدود الكلمة: المفتاح يبدأ كلمة، أو ييجي بعد حرفين على الأكثر
   من الحروف اللي بتتلزق في أول الكلمة (و ب ل ف ك) أو ألف بأي شكل (ا).
   كده «مراه» تلاقي «امراه»، لكن «الثمراه» لأ (الثاء مش من المجموعة)،
   و«لات» متلاقيش «صلاتهم» (الصاد مش من المجموعة). واللاحقة مسموحة دايمًا:
   «محمد» تلاقي «محمدا». */
/* الحروف اللي بتتعلّق بأول الكلمة: و ب ل ف ك ي ت ن س — حرفين بحد أقصى.
   والألف مسموحة بس جوّه «ال» التعريف، مش لوحدها: كده «وأنهار» ما تطابقش «النهار»،
   و«أولات» ما تطابقش «اللات»، و«العالمين» لسه بتتلاقى بـ«علم». */
App.PREFIX_CHARS = '\u0648\u0628\u0644\u0641\u0643\u064A\u062A\u0646\u0633';
App.PREFIX_RE = '(?:[' + App.PREFIX_CHARS + ']?\u0627\u0644|[' + App.PREFIX_CHARS + ']{0,2})';
App.escapeRe = function (t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
App.matchVerse = function (nA, nB, nC, words) {
  if (words && !words.length) return false;
  if (nC && Object.prototype.toString.call(nC) === '[object Array]') { words = nC; nC = null; }
  if (!words || !words.length) return false;
  var A = ' ' + (nA || ''), B = ' ' + (nB || ''), C = nC ? ' ' + nC : null;
  for (var w = 0; w < words.length; w++) {
    var keys = words[w], hit = false;
    for (var k = 0; k < keys.length && !hit; k++) {
      /* المفتاح يبدأ كلمة، ويقبل لواحق عربية محدودة (جمع وملكية وتأنيث)،
         ومفتاح أقل من أربعة حروف يقبل حرفًا واحدًا قبله بس —
         كده «النبين» و«كتابه» بيتلاقوا، و«ولاتم» و«أولات» مبيتلاقوش */
      var kk = keys[k];
      var SUF = '(ين|ون|ان|ات|وا|تم|تن|ها|هم|هن|كم|كن|نا|ت|ه|ي)?(?= |$)';
      if (kk.indexOf(App.HAMZA) >= 0) {
        /* مفتاح فيه همزة: بنقارنه بالشكل اللي بيحافظ على الهمزة، وألف عادية زيادة مسموحة قبله */
        if (C) {
          var reH = new RegExp('(^| )[' + App.PREFIX_CHARS + ']?[\u0627\u0671\u0625]' + App.PREFIX_RE + App.escapeRe(kk) + SUF);
          if (reH.test(C)) hit = true;
        }
        if (!hit) {
          var reH0 = new RegExp('(^| )' + App.PREFIX_RE + App.escapeRe(kk) + SUF);
          if (C && reH0.test(C)) hit = true;
        }
      } else {
        var re = new RegExp('(^| )' + App.PREFIX_RE + App.escapeRe(kk) + SUF);
        if (re.test(A) || re.test(B)) hit = true;
        /* كمان ألف عادية واحدة قبل المفتاح، بشرط إنها ألف مش همزة في النص */
        if (!hit && C) {
          var reA = new RegExp('(^| )[' + App.PREFIX_CHARS + ']?[\u0627\u0671\u0625]' + App.PREFIX_RE + App.escapeRe(kk) + SUF);
          if (reA.test(C)) hit = true;
        }
      }
    }
    if (!hit) return false;
  }
  return true;
};

/* مطابقة قديمة: الصيغة زي ما هي، أو بعد شيل «ال» من الطرفين */
App.matchNorm = function (textNorm, textNoAl, qNorm, qNoAl) {
  return textNorm.indexOf(qNorm) >= 0 || textNoAl.indexOf(qNoAl) >= 0;
};

/* ---------- diagnostics ---------- */
App.diag = [];
App.diagAdd = function (what, err) {
  try {
    var msg = err && err.message ? err.message : String(err || 'خطأ');
    App.diag.push({ t: new Date().toISOString(), what: String(what || ''), msg: msg });
    if (App.diag.length > 80) App.diag.shift();
    App.diagBanner();
  } catch (e) {}
};
App.diagBanner = function () {
  try {
    var b = document.getElementById('diag-strip');
    if (!b) return;
    if (!App.diag.length) { b.className = 'hidden'; return; }
    b.className = '';
    b.innerHTML = '';
    var s1 = document.createElement('span');
    s1.textContent = 'تعذر تحميل ' + App.num(String(App.diag.length)) + ' ملف بيانات';
    var btn = document.createElement('button');
    btn.textContent = 'عرض التفاصيل';
    btn.onclick = function () { App.go('diag'); };
    b.appendChild(s1); b.appendChild(btn);
  } catch (e) {}
};
App.fail = function (what, err, route0) {
  try {
    if (route0 && App.state.route !== route0) return;   /* لا نلوّث شاشة أخرى */
    var v = App.$('view');
    if (!v) return;
    var box = document.createElement('div');
    box.className = 'card';
    var h = document.createElement('div');
    h.className = 'gold';
    h.style.cssText = 'font-weight:700;font-size:var(--fs-m)';
    h.textContent = 'تعذر تحميل البيانات';
    var sub = document.createElement('div');
    sub.className = 'muted';
    sub.style.cssText = 'margin-top:6px;word-break:break-all';
    sub.textContent = 'المصدر: ' + what + ' — ' + (err && err.message ? err.message : String(err || 'خطأ غير معروف'));
    var btn = document.createElement('button');
    btn.className = 'btn';
    btn.style.marginTop = '10px';
    btn.textContent = 'إعادة المحاولة';
    btn.onclick = function () {
      try { delete App.state.data[what]; } catch (e) {}
      App.diag = App.diag.filter(function (x) { return x.what !== what; });
      App.diagBanner();
      App.render();
    };
    box.appendChild(h); box.appendChild(sub); box.appendChild(btn);
    v.appendChild(box);
  } catch (e) {}
};

/* ---------- data loading ---------- */
/* فك ضغط gzip: DecompressionStream لو موجودة، وإلا pako */
App.gunzip = function (buf, cb) {
  try {
    if (typeof DecompressionStream !== 'undefined' && typeof Response !== 'undefined') {
      var ds = new DecompressionStream('gzip');
      var st = new Blob([buf]).stream().pipeThrough(ds);
      new Response(st).arrayBuffer().then(function (ab) {
        cb(new TextDecoder('utf-8').decode(ab));
      }).catch(function () { pakoPath(); });
      return;
    }
  } catch (e) {}
  pakoPath();
  function pakoPath() {
    try {
      if (window.pako && window.pako.ungzip) {
        cb(window.pako.ungzip(new Uint8Array(buf), { to: 'string' }));
        return;
      }
    } catch (e) {}
    cb(null);
  }
};


/* كتب المكتبة مضغوطة brotli — بندور على المفكّك لو لسه بيتحمّل */
App.withBrotli = function (cb, tries) {
  tries = tries || 0;
  if (window.BrotliDec) { cb(window.BrotliDec); return; }
  if (tries > 50) { cb(null); return; }
  setTimeout(function () { App.withBrotli(cb, tries + 1); }, 100);
};

App.loadBr = function (path, cb, err, boom, okcb) {
  var x = new XMLHttpRequest();
  try { x.open('GET', path + '.br', true); x.responseType = 'arraybuffer'; } catch (e) { boom(e); return; }
  x.onreadystatechange = function () {
    if (x.readyState !== 4) return;
    var buf = null;
    try { buf = x.response; } catch (e) {}
    if (x.status !== 200 || !buf || !buf.byteLength) { boom('HTTP ' + x.status); return; }
    App.withBrotli(function (dec) {
      if (!dec) { boom('مفكّك الضغط غير متاح على الجهاز'); return; }
      var txt = null;
      try { txt = new TextDecoder('utf-8').decode(dec(new Uint8Array(buf))); } catch (e) { boom(e); return; }
      var d = null, perr = null;
      try { d = JSON.parse(txt); } catch (e) { perr = e; }
      if (d === null) { boom(perr); return; }
      App.state.data[path] = d;
      okcb(d);
    });
  };
  x.onerror = function () { boom('انقطاع في القراءة'); };
  try { x.send(); } catch (e) { boom(e); }
};

/* عرض بالتدريج: بترسم أول دفعة بس، والباقي بينزل وانت بتنزل —
   عشان الصفحات الطويلة (قصة نبي، تفسير سورة، أحاديث باب) ما تجمّدش الجهاز */
App.lazyList = function (v, count, makeItem, step) {
  step = step || 12;
  var host = App.el('div', '');
  v.appendChild(host);
  var i = 0;
  function more() {
    var end = Math.min(count, i + step);
    for (; i < end; i++) {
      var el = makeItem(i);
      if (el) host.appendChild(el);
    }
  }
  more();
  var view = App.$('view') || document.scrollingElement || document.documentElement;
  function onScroll() {
    if (i >= count) return;
    var bottom = host.offsetTop + host.offsetHeight;
    if (view.scrollTop + (view.clientHeight || 800) > bottom - 900) more();
  }
  view.addEventListener('scroll', onScroll, { passive: true });
  return { host: host, more: more };
};

App.countSurahs = function () {
  var d = App.state.data['data/quran.json'];
  return d && d.surahs ? d.surahs.length : 114;
};

App.load = function (path, cb, err, plain) {
  var route0 = App.state.route;
  var gen0 = App.state.gen || 0;
  var cbRaw = cb;
  /* لو المستخدم اتنقل لشاشة تانية قبل ما البيانات توصل، الردّ القديم ما بيرسمش
     (ده اللي كان بيخلي محتوى الشاشة القديمة يظهر تحت الجديدة) */
  cb = function (d) {
    if ((App.state.gen || 0) !== gen0) return;
    cbRaw(d);
  };
  function boom(e) {
    App.diagAdd(path, e);
    try { if (err) err(e); else App.fail(path, e, route0); } catch (e2) { App.diagAdd(path, e2); }
  }
  function okcb(d) {
    try { cb(d); } catch (e) { boom(e); }
  }
  if (App.state.data[path]) { okcb(App.state.data[path]); return; }
  var wantBr = !plain && /^data\/.+\.json$/.test(path);
  var wantGz = !plain && !wantBr && /^data\/.+\.json$/.test(path);
  if (wantBr) { App.loadBr(path, cb, err, boom, okcb); return; }
  var x = new XMLHttpRequest();
  try { x.open('GET', wantGz ? (path + '.gz') : path, true); } catch (e) { boom(e); return; }
  if (wantGz) { try { x.responseType = 'arraybuffer'; } catch (e) {} }
  x.onreadystatechange = function () {
    if (x.readyState !== 4) return;
    if (wantGz) {
      var buf = null;
      try { buf = x.response; } catch (e) {}
      if (x.status === 200 && buf && buf.byteLength) {
        App.gunzip(buf, function (txt) {
          if (txt === null) { boom('فك الضغط فشل'); return; }
          var d = null, perr = null;
          try { d = JSON.parse(txt); } catch (e) { perr = e; }
          if (d === null) { boom(perr); return; }
          App.state.data[path] = d;
          okcb(d);
        });
        return;
      }
      App.load(path, cb, err, true);   /* مفيش نسخة مضغوطة — نقرأ العادي */
      return;
    }
    var txt = '';
    try { txt = x.responseText || ''; } catch (e) {}
    var d = null, perr = null;
    if ((x.status === 200 || x.status === 0) && txt) {
      try { d = JSON.parse(txt); } catch (e) { perr = e; }
    }
    if (d === null) { boom(perr || ('HTTP ' + x.status)); return; }
    App.state.data[path] = d;
    okcb(d);
  };
  x.onerror = function () { boom('انقطاع في القراءة'); };
  try { x.send(); } catch (e) { boom(e); }
};

/* ---------- dates ---------- */
App.pad = function (n) { return n < 10 ? '0' + n : '' + n; };
/* أرقام السور في ملفات الصوت دايمًا ٣ خانات: 001.mp3 */
App.pad3 = function (n) { n = Number(n) || 0; return (n < 10 ? '00' : (n < 100 ? '0' : '')) + n; };

App.julian = function (y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  var A = Math.floor(y / 100);
  var B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
};

App.gregToHijri = function (y, m, d) {
  /* تصحيح مطابقة التقويم الهجري (أم القرى): ٢٠ ديسمبر ٢٠٢٦ = ١١ رجب ١٤٤٨هـ */
  var jd = App.julian(y, m, d) + 2;
  var l = Math.floor(jd) - 1948440 + 10632;
  var n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  var j = (Math.floor((10985 - l) / 5316)) * (Math.floor((50 * l) / 17719)) +
          (Math.floor(l / 5670)) * (Math.floor((43 * l) / 15238));
  l = l - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) -
      (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
  var mo = Math.floor((24 * l) / 709);
  var dd = l - Math.floor((709 * mo) / 24);
  var yy = 30 * n + j - 30;
  return [yy, mo, dd];
};

App.hijriToGreg = function (hy, hm, hd) {
  var jd = Math.floor((11 * hy + 3) / 30) + 354 * hy + 30 * hm -
    Math.floor((hm - 1) / 2) + hd + 1948440 - 386;
  var l = jd + 68569;
  var n = Math.floor(4 * l / 146097);
  l = l - Math.floor((146097 * n + 3) / 4);
  var i = Math.floor(4000 * (l + 1) / 1461001);
  l = l - Math.floor(1461 * i / 4) + 31;
  var j = Math.floor(80 * l / 2447);
  var day = l - Math.floor(2447 * j / 80);
  l = Math.floor(j / 11);
  var month = j + 2 - 12 * l;
  var year = 100 * (n - 49) + i + l;
  return [year, month, day];
};

/* HIJRI-TABLE-START */
App.HIJRI_MONTHS = [{"h":[1448,1],"g":"2026-06-16","s":"iftar","a":"2026-06-15"},{"h":[1448,2],"g":"2026-07-15","s":"iftar","a":"2026-07-14"},{"h":[1448,3],"g":"2026-08-14","s":"iftar","a":"2026-08-13"},{"h":[1448,4],"g":"2026-09-13","s":"iftar","a":"2026-09-12"},{"h":[1448,5],"g":"2026-10-12","s":"iftar","a":"2026-10-11"},{"h":[1448,6],"g":"2026-11-11","s":"iftar","a":"2026-11-09"},{"h":[1448,7],"g":"2026-12-10","s":"iftar","a":"2026-12-09"},{"h":[1448,8],"g":"2027-01-09","s":"est","a":""},{"h":[1448,9],"g":"2027-02-07","s":"est","a":""},{"h":[1448,10],"g":"2027-03-09","s":"est","a":""},{"h":[1448,11],"g":"2027-04-07","s":"est","a":""},{"h":[1448,12],"g":"2027-05-07","s":"est","a":""},{"h":[1449,1],"g":"2027-06-05","s":"est","a":""},{"h":[1449,2],"g":"2027-07-05","s":"est","a":""},{"h":[1449,3],"g":"2027-08-03","s":"est","a":""},{"h":[1449,4],"g":"2027-09-02","s":"est","a":""},{"h":[1449,5],"g":"2027-10-01","s":"est","a":""},{"h":[1449,6],"g":"2027-10-31","s":"est","a":""},{"h":[1449,7],"g":"2027-11-29","s":"est","a":""},{"h":[1449,8],"g":"2027-12-29","s":"est","a":""},{"h":[1449,9],"g":"2028-01-27","s":"est","a":""},{"h":[1449,10],"g":"2028-02-26","s":"est","a":""},{"h":[1449,11],"g":"2028-03-26","s":"est","a":""},{"h":[1449,12],"g":"2028-04-25","s":"est","a":""},{"h":[1450,1],"g":"2028-05-24","s":"est","a":""},{"h":[1450,2],"g":"2028-06-23","s":"est","a":""},{"h":[1450,3],"g":"2028-07-22","s":"est","a":""},{"h":[1450,4],"g":"2028-08-21","s":"est","a":""},{"h":[1450,5],"g":"2028-09-19","s":"est","a":""},{"h":[1450,6],"g":"2028-10-19","s":"est","a":""},{"h":[1450,7],"g":"2028-11-17","s":"est","a":""},{"h":[1450,8],"g":"2028-12-17","s":"est","a":""},{"h":[1450,9],"g":"2029-01-15","s":"est","a":""},{"h":[1450,10],"g":"2029-02-14","s":"est","a":""},{"h":[1450,11],"g":"2029-03-15","s":"est","a":""},{"h":[1450,12],"g":"2029-04-14","s":"est","a":""}];
/* HIJRI-TABLE-END */

App.HJ_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
App.G_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس',
  'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
App.DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/* ---------- التقويم الهجري: غرر الشهور من إعلان دار الإفتاء ---------- */
App.HIJRI_SRC_LABEL = { iftar: 'حسب إعلان دار الإفتاء المصرية', est: 'تقديري لحد ما يُعلن' };

/* الجدول الأساسي + أي غرة نزلت بالتحديث اليدوي (بتتحفظ على الجهاز) */
/* نداء شبكة يدوي فقط: المستخدم بيدوس، مفيش أي حاجة في الخلفية ومفيش أي بيانات بتتبعت */
App._netCb = {};
App._netSeq = 0;
App.netGet = function (url, cb) {
  var name = '__net' + (++App._netSeq);
  App._netCb[name] = function (txt) { try { delete App._netCb[name]; } catch (e) {} cb(txt || ''); };
  try {
    if (window.Android && window.Android.httpGet) { window.Android.httpGet(url, name); return; }
  } catch (e) {}
  try {
    if (window.fetch) {
      fetch(url, { cache: 'no-store' }).then(function (r) { return r.text(); })
        .then(function (t) { cb(t || ''); }).catch(function () { cb(''); });
      return;
    }
  } catch (e2) {}
  cb('');
};
window.__netCb = function (name, txt) {
  var f = App._netCb[name];
  if (f) f(txt);
};

App.hijriRows = function () {
  var rows = (App.HIJRI_MONTHS || []).slice();
  var ovr = App.store.get('hijriOvr') || [];
  if (ovr && ovr.length) {
    var seen = {};
    for (var i = 0; i < rows.length; i++) seen[rows[i].h.join('-')] = 1;
    for (var k = 0; k < ovr.length; k++) {
      var o = ovr[k];
      if (o && o.h && o.g && !seen[o.h.join('-')]) rows.push(o);
    }
  }
  rows.sort(function (a, b) { return a.g < b.g ? -1 : (a.g > b.g ? 1 : 0); });
  return rows;
};

App.isoOf = function (d) {
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
};
App.isoToDate = function (s) {
  var p = String(s).split('-');
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
};
App.daysBetween = function (a, b) {
  var A = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  var B = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((B - A) / 86400000);
};

/* تفاصيل اليوم الهجري: التاريخ + مصدر الغرة */
App.hijriInfo = function (date) {
  var d = date || new Date();
  var iso = App.isoOf(d);
  var rows = App.hijriRows();
  var best = null;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].g <= iso) best = rows[i]; else break;
  }
  if (best) {
    var day = App.daysBetween(App.isoToDate(best.g), d) + 1;
    if (day >= 1 && day <= 30) {
      return { y: best.h[0], m: best.h[1], d: day, src: best.s || 'est', g: best.g, ann: best.a || '' };
    }
  }
  var h = App.gregToHijri(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return { y: h[0], m: h[1], d: h[2], src: 'est', g: '', ann: '' };
};
App.hijriToday = function () {
  var i = App.hijriInfo(new Date());
  return [i.y, i.m, i.d];
};
App.hijriSrcLabel = function (info) {
  var i = info || App.hijriInfo(new Date());
  return App.HIJRI_SRC_LABEL[i.src] || App.HIJRI_SRC_LABEL.est;
};
App.hijriMonthSrc = function (hy, hm) {
  var rows = App.hijriRows();
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].h[0] === hy && rows[i].h[1] === hm) return rows[i];
  }
  return null;
};
App.hijriLabel = function () {
  var i = App.hijriInfo(new Date());
  return i.d + ' ' + App.HJ_MONTHS[i.m - 1] + ' ' + i.y + 'هـ';
};
App.gregLabelOf = function (d) {
  return App.DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + App.G_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
};
App.gregLabel = function () {
  var d = new Date();
  return App.DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + App.G_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
};

/* ---------- prayer times ---------- */
App.METHODS = {
  egypt:    { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
  mwl:      { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
  ummqura:  { name: 'أم القرى (مكة)', fajr: 18.5, isha: 0, ishaMinutes: 90 },
  isna:     { name: 'ISNA (أمريكا)', fajr: 15, isha: 15 },
  karachi:  { name: 'جامعة كراتشي', fajr: 18, isha: 18 },
  dubai:    { name: 'دبي', fajr: 18.2, isha: 18.2 },
  kuwait:   { name: 'الكويت', fajr: 18, isha: 17.5 },
  qatar:    { name: 'قطر', fajr: 18, isha: 18 },
  turkey:   { name: 'تركيا', fajr: 18, isha: 17 },
  singapore:{ name: 'سنغافورة', fajr: 20, isha: 18 }
};

App.prayerTimes = function (date, lat, lng, tzHours, method, asrMadhab) {
  var m = App.METHODS[method] || App.METHODS.egypt;
  var jd = App.julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  var D = jd - 2451545.0;
  var rad = Math.PI / 180;
  var g = (357.529 + 0.98560028 * D) % 360;
  var q = (280.459 + 0.98564736 * D) % 360;
  var L = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360;
  var e = 23.439 - 0.00000036 * D;
  var RA = Math.atan2(Math.cos(e * rad) * Math.sin(L * rad), Math.cos(L * rad)) / rad / 15;
  var decl = Math.asin(Math.sin(e * rad) * Math.sin(L * rad)) / rad;
  var eqt = q / 15 - ((RA % 24) + 24) % 24;
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;

  var dhuhr = 12 + tzHours - lng / 15 - eqt;
  var latR = lat * rad, decR = decl * rad;

  function T(angle) {
    var cosH = (-Math.sin(angle * rad) - Math.sin(latR) * Math.sin(decR)) /
      (Math.cos(latR) * Math.cos(decR));
    if (cosH > 1 || cosH < -1) return null;
    return Math.acos(cosH) / rad / 15;
  }
  function A(altDeg) {
    var cosH = (Math.sin(altDeg * rad) - Math.sin(latR) * Math.sin(decR)) /
      (Math.cos(latR) * Math.cos(decR));
    if (cosH > 1 || cosH < -1) return null;
    return Math.acos(cosH) / rad / 15;
  }
  function asrT(factor) {
    var alt = Math.atan(1 / (factor + Math.tan(Math.abs(latR - decR)))) / rad;
    return A(alt);
  }
  var fajrT = T(m.fajr);
  var ishaT = m.ishaMinutes ? null : T(m.isha);
  var sunT = T(0.833);
  var asrFactor = asrMadhab === 'hanafi' ? 2 : 1;

  var res = {
    fajr: fajrT === null ? null : dhuhr - fajrT,
    sunrise: sunT === null ? null : dhuhr - sunT,
    dhuhr: dhuhr,
    asr: (asrT(asrFactor) === null) ? null : dhuhr + asrT(asrFactor),
    maghrib: sunT === null ? null : dhuhr + sunT,
    isha: m.ishaMinutes ? (dhuhr + (sunT || 0) + m.ishaMinutes / 60) :
      (ishaT === null ? null : dhuhr + ishaT)
  };
  /* قاعدة خطوط العرض العالية: لو الزاوية ما تحققتش، الفجر والعشاء = سُبع الليل */
  var nightLen = 24 - ((res.maghrib || 0) - (res.sunrise || 0));
  if (res.sunrise !== null && res.maghrib !== null && nightLen > 0) {
    if (res.fajr === null) res.fajr = res.sunrise - nightLen / 7;
    if (res.isha === null && !m.ishaMinutes) res.isha = res.maghrib + nightLen / 7;
  }
  return res;
};

App.TIME_SUFFIX = { fajr: 'ص', sunrise: 'ص', dhuhr: 'ظ', asr: 'م', maghrib: 'م', isha: 'م' };
App.fmtTime = function (h, key) {
  if (h === null || h === undefined || isNaN(h)) return '—';
  h = ((h % 24) + 24) % 24;
  var hh = Math.floor(h);
  var mm = Math.round((h - hh) * 60);
  if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
  var suffix = (key && App.TIME_SUFFIX[key]) ? App.TIME_SUFFIX[key] : (hh < 12 ? 'ص' : 'م');
  var h12 = hh % 12; if (h12 === 0) h12 = 12;
  return h12 + ':' + App.pad(mm) + ' ' + suffix;
};

App.NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

/* تعديل دقائق لكل صلاة (موجب أو سالب) — بيتطبّق على العرض وعلى المنبهات */
App.adjMinutes = function () {
  var s = App.settings();
  return (s.adj && typeof s.adj === 'object') ? s.adj : {};
};
/* إزاحة توقيت المدينة (IANA) لتاريخ معيّن — بتحسب التوقيت الصيفي كمان */
App.cityTzOffset = function (city, date) {
  var tz = city && city.tz;
  if (tz) {
    try {
      var dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      var parts = dtf.formatToParts(date), o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      var asUTC = Date.UTC(Number(o.year), Number(o.month) - 1, Number(o.day),
        Number(o.hour) % 24, Number(o.minute), Number(o.second));
      return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 3600000 * 100) / 100;
    } catch (e) {}
  }
  return Math.round(((city && city.lo) || 0) / 15);
};

App.timesFor = function (date) {
  var s = App.settings();
  var off = App.store.get('timesOfficial');
  if (off && off.iso === App.isoOf(date) && off.t && off.city === s.city.n) {
    var o = {};
    for (var kk in off.t) if (off.t.hasOwnProperty(kk)) o[kk] = off.t[kk];
    return o;
  }
  var tz = App.cityTzOffset(s.city, date);
  var t = App.prayerTimes(date, s.city.la, s.city.lo, tz, s.method, s.asr);
  /* مكة: العشاء بعد المغرب بـ١٢٠ دقيقة في رمضان زي الجدول الرسمي */
  try {
    var isMakkah = Math.abs(s.city.la - 21.4225) < 0.35 && Math.abs(s.city.lo - 39.8262) < 0.35;
    if (isMakkah && t.maghrib !== null && App.hijriToday && App.hijriToday()[1] === 9) t.isha = t.maghrib + 2;
  } catch (e) {}
  var adj = App.adjMinutes();
  var keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i], a = Number(adj[k] || 0);
    if (!a) continue;
    if (t[k] === null || t[k] === undefined) continue;
    t[k] = Math.max(0, Math.min(23.999, t[k] + a / 60));
  }
  return t;
};
App.todayTimes = function () { return App.timesFor(new Date()); };
/* رقم اليوم من بداية السنة الميلادية — ثابت طول اليوم وبيتغيّر كل يوم */
App.dayIndex = function () {
  var d = new Date();
  var start = new Date(d.getFullYear(), 0, 1);
  return Math.floor((d - start) / 86400000);
};


/* ---------- الإقامة والثلث الأخير والضحى ---------- */
App.iqamaMinutes = function () {
  var s = App.settings();
  var d = { fajr: 20, dhuhr: 12, asr: 12, maghrib: 5, isha: 12 };
  if (s.iqama && typeof s.iqama === 'object') {
    for (var k in d) if (s.iqama.hasOwnProperty(k) && s.iqama[k] !== undefined) d[k] = Number(s.iqama[k]) || 0;
  }
  return d;
};
/* الثلث الأخير من الليل: من المغرب لفجر الغد */
App.lastThirdStart = function (t) {
  if (!t || t.maghrib === null || t.fajr === null) return null;
  var m = t.maghrib, f = t.fajr + 24;
  if (f <= m) f = t.fajr + 24;
  var span = f - m;
  return (m + span * 2 / 3) % 24;
};
/* الضحى: من بعد الشروق بربع ساعة لحد قبل الظهر بعشر دقايق */
App.duhaWindow = function (t) {
  if (!t || t.sunrise === null || t.dhuhr === null) return null;
  return { from: t.sunrise + 0.25, to: t.dhuhr - 10 / 60 };
};

App.nextPrayer = function () {
  var t = App.todayTimes();
  var now = new Date();
  var nowH = now.getHours() + now.getMinutes() / 60;
  var order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];  // الشروق ليس صلاة
  for (var i = 0; i < order.length; i++) {
    var k = order[i];
    if (t[k] !== null && t[k] > nowH) {
      return { key: k, name: App.NAMES[k], hours: t[k], mins: Math.round((t[k] - nowH) * 60) };
    }
  }
  var f = t.fajr === null ? 5 : t.fajr;
  return { key: 'fajr', name: 'الفجر', hours: f, mins: Math.round((24 - nowH + f) * 60), tomorrow: true };
};

App.dirName = function (b) {
  var d = ((b % 360) + 360) % 360;
  var names = ['شمال', 'شمال-شرق', 'شرق', 'جنوب-شرق', 'جنوب', 'جنوب-غرب', 'غرب', 'شمال-غرب'];
  return names[Math.round(d / 45) % 8];
};

App.qiblaBearing = function (lat, lng) {
  var kLat = 21.4225 * Math.PI / 180, kLng = 39.8262 * Math.PI / 180;
  var la = lat * Math.PI / 180, lo = lng * Math.PI / 180;
  var dL = kLng - lo;
  var b = Math.atan2(Math.sin(dL), Math.cos(la) * Math.tan(kLat) - Math.sin(la) * Math.cos(dL));
  return (b * 180 / Math.PI + 360) % 360;
};

/* ---------- audio ---------- */
App.audio = {
  el: null,
  queue: [],
  idx: 0,
  title: '',
  onchange: null,
  init: function () {
    if (App.audio.el) return App.audio.el;
    var a = new Audio();
    a.preload = 'metadata';
    a.addEventListener('ended', function () {
      if (App.audio.idx < App.audio.queue.length - 1) {
        App.audio.idx++;
        App.audio.playIndex();
      } else {
        App.audio.setKeepScreen(false);
        if (App.audio.onchange) App.audio.onchange('ended');
      }
    });
    a.addEventListener('play', function () {
      App.audio.setKeepScreen(true);
      if (App.audio.onchange) App.audio.onchange('play');
    });
    a.addEventListener('pause', function () {
      App.audio.setKeepScreen(false);
      if (App.audio.onchange) App.audio.onchange('pause');
    });
    a.addEventListener('error', function () {
      if (App.audio.onchange) App.audio.onchange('error');
    });
    App.audio.el = a;
    return a;
  },
  setKeepScreen: function (on) {
    try { if (window.Android && Android.keepScreenOn) Android.keepScreenOn(!!on); } catch (e) {}
  },
  play: function (list, index, title) {
    App.audio.queue = list || [];
    App.audio.idx = index || 0;
    App.audio.title = title || '';
    App.audio.playIndex();
  },
  playIndex: function () {
    var a = App.audio.init();
    var src = App.audio.queue[App.audio.idx];
    if (!src) return;
    a.src = src;
    a.play().then(null, function () { App.toast('تعذر تشغيل الصوت'); });
    if (App.audio.onchange) App.audio.onchange('loading');
  },
  toggle: function () {
    var a = App.audio.init();
    if (!a.src) return;
    if (a.paused) a.play(); else a.pause();
  },
  stop: function () {
    var a = App.audio.init();
    a.pause();
    a.removeAttribute('src');
    App.audio.queue = [];
  },
  next: function () {
    if (App.audio.idx < App.audio.queue.length - 1) {
      App.audio.idx++;
      App.audio.playIndex();
    }
  },
  prev: function () {
    if (App.audio.idx > 0) {
      App.audio.idx--;
      App.audio.playIndex();
    }
  }
};

/* ---------- router ---------- */
App.go = function (route, params, replace) {
  if (!replace && App.state.route) App.state.stack.push({ r: App.state.route, p: App.state.params });
  App.state.route = route;
  App.state.params = params || {};
  App.render();
};
App.back = function () {
  var prev = App.state.stack.pop();
  if (prev) {
    App.state.route = prev.r;
    App.state.params = prev.p;
    App.render();
    return true;
  }
  return false;
};
window.appHandleBack = function () {
  var sh = App.$('sheet');
  if (sh && !sh.classList.contains('hidden')) { sh.classList.add('hidden'); return true; }
  if (App.back()) return true;
  return false;
};

/* ---- مؤقتات الشاشة: بتتمسح مع كل رسم جديد ---- */
App.ticks = [];
App.clearTicks = function () {
  for (var i = 0; i < App.ticks.length; i++) { try { clearInterval(App.ticks[i]); } catch (e) {} }
  App.ticks = [];
};
App.tick = function (fn, ms) {
  var id = setInterval(fn, ms || 1000);
  App.ticks.push(id);
  try { fn(); } catch (e) {}
  return id;
};

/* عدّاد الصلاة القادمة: بيتحرك لوحده، وبيبدّل الصلاة نفسها لو الوقت عدّاها */
/* مدة بالكلام: «٥ ساعات و١٤ دقيقة» — مش بصيغة ساعة، عشان ما تتقريش وقت */
App.durAr = function (mins) {
  mins = Math.max(0, Math.round(Number(mins) || 0));
  if (mins < 1) return 'أقل من دقيقة';
  var h = Math.floor(mins / 60), m = mins % 60;
  var out = '';
  if (h > 0) out += App.num(String(h)) + (h === 1 ? ' ساعة' : (h === 2 ? ' ساعتين' : (h <= 10 ? ' ساعات' : ' ساعة')));
  if (m > 0) out += (out ? ' و' : '') + App.num(String(m)) + (m === 1 ? ' دقيقة' : (m === 2 ? ' دقيقتين' : (m <= 10 ? ' دقايق' : ' دقيقة')));
  return out;
};

/* الرقم الكبير والوحدة الصغيرة — العقد بيفصل «بعد» عن الرقم */
App.durParts = function (mins) {
  mins = Math.max(0, Math.round(Number(mins) || 0));
  if (mins < 1) return { num: App.num('0'), unit: 'دقيقة' };
  var h = Math.floor(mins / 60), m = mins % 60;
  if (h > 0) return { num: App.num(String(h)) + ':' + App.num((m < 10 ? '0' : '') + m), unit: 'ساعة ودقيقة' };
  return { num: App.num(String(m)), unit: m === 1 ? 'دقيقة' : (m === 2 ? 'دقيقتين' : (m <= 10 ? 'دقايق' : 'دقيقة')) };
};

App.heroTick = function (head) {
  if (!head) return;
  App.tick(function () {
    if (!head.parentNode) { App.clearTicks(); return; }
    var np = App.nextPrayer();
    var b = head.querySelector('.hero-count b');
    if (b) b.textContent = App.durParts(np.mins).num;
    var u = head.querySelector('.hero-count .hc-u');
    if (u) u.textContent = App.durParts(np.mins).unit;
    var nm = head.querySelector('.hero-prayer');
    if (nm && nm.textContent !== np.name) {
      nm.textContent = np.name;
      var tm = head.querySelector('.hero-time');
      if (tm) tm.textContent = App.fmtTime(np.hours, np.key);
    }
  }, 1000);
};

App.perf = App.perf || [];
App.render = function () {
  var __t0 = (window.performance && performance.now) ? performance.now() : 0;
  App.state.gen = (App.state.gen || 0) + 1;   /* جيل الرسم: أي ردّ قديم بيتلغى */
  App.clearTicks();
  /* أزرار الصوت للسبحة بتتفعّل بس وهي مفتوحة */
  if (App.state.route !== 'tasbih') {
    window.__tasbihKey = null;
    try { if (window.Android && Android.tasbihKeys) Android.tasbihKeys(false); } catch (e0) {}
  }
  var v = App.$('view');
  try { if (App.state.route !== 'qibla' && App.qiblaStop) App.qiblaStop(); } catch (e) {}
  v.innerHTML = '';
  v.scrollTop = 0;
  var sh = App.$('sheet');
  if (sh) sh.classList.add('hidden');
  var oldBar = document.getElementById('ms-bar-old');
  if (oldBar && App.state.route !== 'surah') oldBar.parentNode.removeChild(oldBar);
  var __route = App.state.route;
  setTimeout(function () {
    try {
      if (!__t0) return;
      var dt = performance.now() - __t0;
      App.perf.push({ r: __route, ms: Math.round(dt) });
      if (App.perf.length > 12) App.perf.shift();
    } catch (e) {}
  }, 0);
  var s = App.screens[App.state.route];
  var bar = App.$('btn-back');
  if (App.state.stack.length > 0) bar.classList.remove('hidden');
  else bar.classList.add('hidden');
  if (!s) { v.innerHTML = '<div class="empty">الصفحة غير موجودة</div>'; return; }
  var TAB_OF = {
    home: 'home', welcome: 'home',
    quran: 'quran', surah: 'quran', reciters: 'quran', reciter: 'quran',
    prayer: 'prayer', qibla: 'prayer', adhan: 'prayer',
    adhkar: 'adhkar', adhkarCat: 'adhkar', more: 'more'
  };
  if (TAB_OF[App.state.route]) App.setTab(TAB_OF[App.state.route]);
  else App.setTab('');
  try {
    s(v, App.state.params || {});
    App.localize(v);
  } catch (e) {
    App.diagAdd('شاشة: ' + App.state.route, e);
    var box = document.createElement('div');
    box.className = 'empty';
    box.textContent = 'تعذر فتح هذه الشاشة: ' + (e && e.message ? e.message : 'خطأ غير معروف');
    v.appendChild(box);
  }
  try { App.afterRender(v); } catch (e3) {}
};

App.setTab = function (name) {
  var tabs = document.querySelectorAll('#tabbar .tab');
  for (var i = 0; i < tabs.length; i++) {
    if (tabs[i].getAttribute('data-nav') === name) tabs[i].className = 'tab active';
    else tabs[i].className = 'tab';
  }
};
App.title = function (t, sub) {
  App.$('tb-title').textContent = App.num(t);
  App.$('tb-sub').textContent = App.num(sub || '');
};

/* التفسير: البحث برقم الآية الصريح، وليس بترتيب المصفوفة */
App.tafsirOf = function (taf, surahN, ayahN) {
  try {
    var arr = taf && taf.tafsir && taf.tafsir[surahN - 1];
    if (!arr) return null;
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      if (e && typeof e === 'object' && Number(e.a) === Number(ayahN)) return e.t || null;
      if (typeof e === 'string' && i + 1 === Number(ayahN)) return e; /* توافق مع الصيغة القديمة */
    }
  } catch (e) {}
  return null;
};

/* تصنيف صحة الحديث: منسوب لصاحبه، والكتب الصحيحة تُذكر بالاتفاق */
App.DAILY_CH = {"صحيح البخاري": {"8": "كتاب الإيمان", "19": "كتاب الإيمان", "23": "كتاب الإيمان", "35": "كتاب الإيمان", "38": "كتاب الإيمان", "42": "كتاب الإيمان", "61": "كتاب العلم", "80": "كتاب العلم", "99": "كتاب العلم", "135": "كتاب الوضوء", "144": "كتاب الوضوء", "153": "كتاب الوضوء", "159": "كتاب الوضوء", "254": "كتاب الغسل", "328": "كتاب الحيض", "391": "كتاب الصلاة", "392": "كتاب الصلاة", "425": "كتاب الصلاة", "480": "كتاب الصلاة", "510": "كتاب الصلاة"}, "صحيح مسلم": {"4": "المقدمة", "15": "المقدمة", "106": "كتاب الإيمان", "113": "كتاب الإيمان", "129": "كتاب الإيمان", "134": "كتاب الإيمان", "135": "كتاب الإيمان", "136": "كتاب الإيمان", "140": "كتاب الإيمان", "145": "كتاب الإيمان", "153": "كتاب الإيمان", "166": "كتاب الإيمان", "167": "كتاب الإيمان", "168": "كتاب الإيمان", "169": "كتاب الإيمان", "174": "كتاب الإيمان", "175": "كتاب الإيمان", "182": "كتاب الإيمان", "184": "كتاب الإيمان", "190": "كتاب الإيمان"}};

/* توثيق حديث اليوم: اسم الكتاب (الفصل) ورقم الحديث في مكانهم الصح */
App.dailyRef = function (hd) {
  if (!hd) return '';
  var chap = hd.chap || '';
  if (!chap) {
    var m = App.DAILY_CH && App.DAILY_CH[hd.src];
    chap = (m && m[String(hd.b)]) || '';
  }
  /* الرقم بالترقيم القياسي، وحرف الرواية لو موجود (٤٤أ / ٥٢ج) */
  var num = (hd.b === null || hd.b === undefined) ? ''
    : (' · حديث ' + App.num(String(hd.b)) + (hd.suf || ''));
  return (chap || hd.src) + num;
};

App.GRADE_AR = {
  'isnaad sahih': 'إسناده صحيح', 'isnaad hasan': 'إسناده حسن', 'isnaad daif': 'إسناده ضعيف',
  'mauquf sahih': 'موقوف صحيح',
  'daif isnaad': 'إسناده ضعيف',
  'sahih lighairihi': 'صحيح لغيره',
  'maqtu sahih': 'مقطوع صحيح',
  'mauquf daif': 'موقوف ضعيف',
  'very daif': 'ضعيف جدًا',
  'shadh': 'شاذ',
  'hasan isnaad': 'إسناده حسن',
  'maqtu daif': 'مقطوع ضعيف',
  'sahih maqtu': 'صحيح مقطوع',
  'mawdu': 'موضوع',
  'sahih muquf': 'صحيح موقوف',
  'sahih isnaad maqtu': 'إسناده صحيح مقطوع',
  'sahih hadith': 'حديث صحيح',
  'sahih isnaad mauquf': 'إسناده صحيح موقوف',
  'mauquf hasan': 'موقوف حسن',
  'hasan sahih isnaad': 'حسن صحيح الإسناد',
  'hasan lighairihi': 'حسن لغيره',
  'daif isnaad maqtu': 'إسناده ضعيف مقطوع',
  'sahih mutawatir': 'صحيح متواتر',
  'very daif isnaad': 'إسناده ضعيف جدًا',
  'daif maqtu': 'ضعيف مقطوع',
  'maqtu': 'مقطوع',
  'mauquf sahih lighairihi': 'موقوف صحيح لغيره',
  'daif muquf': 'ضعيف موقوف',
  'maqtu hasan': 'مقطوع حسن',
  'hasan maqtu': 'حسن مقطوع',
  'daif munkar': 'ضعيف منكر',
  'sahih matn': 'صحيح المتن',
  'sahih isnaad mursal': 'إسناده صحيح مرسل',
  'munkar daif': 'منكر ضعيف',
  'maqtu sahih lighairihi': 'مقطوع صحيح لغيره',
  'mauquf hasan lighairihi': 'موقوف حسن لغيره',
  'sahih muslim': 'صحيح — رواه مسلم',
  'sahih bukhari': 'صحيح — رواه البخاري',
  'mursal sahih isnaad': 'مرسل إسناده صحيح',
  'mauquf munkar': 'موقوف منكر',
  'shadh, sahih': 'شاذ، صحيح',
  'isnaad daif': 'إسناده ضعيف',
  'mursal': 'مرسل',
  'sanad daif': 'سنده ضعيف',
  'batil': 'باطل',
  'isnaad malool': 'إسناده معلول',
  'sahih': 'صحيح', 'sahih hadith': 'صحيح', 'sahih matn': 'صحيح المتن',
  'sahih mutawatir': 'صحيح متواتر', 'sahih lighairihi': 'صحيح لغيره',
  'sahih - agreed upon': 'صحيح متفق عليه', 'sahih bukhari': 'صحيح البخاري',
  'sahih muslim': 'صحيح مسلم', 'sahih isnaad': 'إسناده صحيح',
  'sahih isnaad maqtu': 'إسناده صحيح موقوف', 'sahih isnaad mauquf': 'إسناده صحيح موقوف',
  'sahih isnaad mursal': 'إسناده صحيح مرسل', 'sahih maqtu': 'صحيح موقوف',
  'sahih muquf': 'صحيح موقوف',
  'hasan': 'حسن', 'hasan sahih': 'حسن صحيح', 'hasan isnaad': 'إسناده حسن',
  'hasan lighairihi': 'حسن لغيره', 'hasan maqtu': 'حسن موقوف',
  'hasan sahih isnaad': 'حسن صحيح الإسناد',
  'daif': 'ضعيف', "da'if": 'ضعيف', 'very daif': 'ضعيف جدًا',
  'daif isnaad': 'إسناده ضعيف', 'very daif isnaad': 'إسناده ضعيف جدًا',
  'isnaad daif': 'إسناده ضعيف', 'sanad daif': 'سنده ضعيف',
  'isnaad malool': 'إسناده معلول', 'daif maqtu': 'ضعيف موقوف',
  'daif muquf': 'ضعيف موقوف', 'daif isnaad maqtu': 'إسناده ضعيف موقوف',
  'daif munkar': 'ضعيف منكر',
  'munkar': 'منكر', 'munkar daif': 'منكر ضعيف', 'mawdu': 'موضوع', 'batil': 'باطل',
  'shadh': 'شاذ', 'shadh, sahih': 'شاذ، صحيح',
  'maqtu': 'موقوف', 'maqtu daif': 'موقوف ضعيف', 'maqtu hasan': 'موقوف حسن',
  'maqtu sahih': 'موقوف صحيح', 'maqtu sahih lighairihi': 'موقوف صحيح لغيره',
  'mauquf daif': 'موقوف ضعيف', 'mauquf hasan': 'موقوف حسن',
  'mauquf hasan lighairihi': 'موقوف حسن لغيره', 'mauquf munkar': 'موقوف منكر',
  'mauquf sahih': 'موقوف صحيح', 'mauquf sahih lighairihi': 'موقوف صحيح لغيره',
  'mursal': 'مرسل', 'mursal sahih isnaad': 'مرسل صحيح الإسناد',
  '-': ''
};
App.SCHOLAR_AR = {
  'abu ghuddah': 'أبو غدة',
  'salim al-hilali': 'سليم الهلالي',
  'muhammad muhyi al-din abdul hamid': 'محمد محيي الدين عبد الحميد',
  'muhammad fouad abd al-baqi': 'محمد فؤاد عبد الباقي',
  'al-albani': 'الألباني', 'ahmad muhammad shakir': 'أحمد محمد شاكر',
  'bashar awad maarouf': 'بشار عواد معروف', 'zubair ali zai': 'زبير علي زئي',
  "shu'ayb al-arna'ut": 'شعيب الأرناؤوط', 'shuaib al arnaut': 'شعيب الأرناؤوط',
  'darussalam': 'دار السلام', 'salim al-hilali': 'سليم الهلالي',
  'abu ghuddah': 'أبو غدة', 'muhammad fouad abd al-baqi': 'محمد فؤاد عبد الباقي',
  'muhammad muhyi al-din abdul hamid': 'محمد محيي الدين عبد الحميد'
};
App.arGrade = function (v) {
  if (!v) return '';
  var k = String(v).trim().toLowerCase().replace(/\s+/g, ' ');
  return App.GRADE_AR[k] || '';
};
App.arScholar = function (v) {
  if (!v) return '';
  var k = String(v).trim().toLowerCase().replace(/\s+/g, ' ');
  return App.SCHOLAR_AR[k] || '';
};
App.gradeAr = function (grades, slug) {
  try {
    if (!grades || !grades.length) return '';
    var parts = [];
    for (var i = 0; i < grades.length && i < 2; i++) {
      var g = grades[i] || {};
      var gr = App.arGrade(g.grade) || '';
      if (!gr) continue;
      var who = App.arScholar(g.name);
      parts.push(gr + (who ? ' — ' + who : ''));
    }
    return parts.join(' · ');
  } catch (e) { return ''; }
};

/* ---------- المراجع القرآنية داخل النصوص: تُستبدل بنص الآية من ملف المصحف ---------- */
App.normalizeSurahName = function (name) {
  var s = String(name || '');
  s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  s = s.replace(/[أإآٱ]/g, 'ا');
  s = s.replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  s = s.replace(/\s+/g, '');
  s = s.replace(/^سوره/, '');
  return s;
};
App.surahByName = function (name) {
  var qd = App.state.data['data/quran.json'];
  if (!qd) return null;
  var key = App.normalizeSurahName(name);
  if (!key) return null;
  for (var i = 0; i < qd.surahs.length; i++) {
    if (App.normalizeSurahName(qd.surahs[i].name) === key) return qd.surahs[i];
  }
  return null;
};

App.inlineQuran = function (host, text) {
  host.innerHTML = '';
  var qd = App.state.data['data/quran.json'];
  var re = /\[([^\]\[]+)\]/g, last = 0, m;
  function plain(t) {
    if (!t) return;
    var d = document.createElement('div');
    d.style.cssText = 'white-space:pre-line';
    d.textContent = t;
    host.appendChild(d);
  }
  function en(s) { return s.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }
  function resolve(name) {
    if (/^[0-9٠-٩]+$/.test(name)) {
      var idx = parseInt(en(name), 10), list = qd.surahs || [];
      return (idx >= 1 && idx <= list.length) ? list[idx - 1] : null;
    }
    return App.surahByName(name);
  }
  while ((m = re.exec(text)) !== null) {
    if (!qd) continue;
    var raw = m[1].trim();
    var segs;
    if (/^[0-9٠-٩]+\s*[,،]/.test(raw) && raw.indexOf(':') < 0 && raw.indexOf('：') < 0) {
      segs = [raw];                       // [2, 196] = سورة ٢، الآية ١٩٦
    } else if (/[؛;]/.test(raw)) {
      segs = raw.split(/[؛;]/);
    } else {
      var parts = raw.split(/[،,]/).map(function (x) { return x.trim(); });
      segs = (parts.length > 1 && parts.every(function (x) { return /[:：]/.test(x); })) ? parts : [raw];
    }
    segs = segs.map(function (x) { return x.trim(); }).filter(function (x) { return x; });
    var parsed = [], ok = segs.length > 0;
    for (var si = 0; si < segs.length; si++) {
      var mm = segs[si].match(/^([^:：]+)[:：]\s*([0-9٠-٩\-–\s,،]+)$/) ||
               segs[si].match(/^([0-9٠-٩]+)\s*[,،]\s*([0-9٠-٩\-–\s]+)$/);
      if (!mm) { ok = false; break; }
      var surah = resolve(mm[1].trim());
      if (!surah) { ok = false; break; }
      var ns = en(mm[2]).split(/[-–\s,،]+/).filter(function (x) { return x; })
        .map(function (x) { return parseInt(x, 10); });
      var from = ns[0], to = ns[1] || ns[0];
      if (!from || from > surah.ayat.length) { ok = false; break; }
      if (to > surah.ayat.length) to = surah.ayat.length;
      parsed.push({ surah: surah, from: from, to: to });
    }
    if (!ok || !parsed.length) continue;
    plain(text.slice(last, m.index));
    for (var pi = 0; pi < parsed.length; pi++) {
      var sp = parsed[pi], box = document.createElement('div');
      box.style.cssText = 'margin:8px 0;padding:10px 12px;border-radius:var(--r-m);background:rgba(212,162,76,.10);border:1px solid rgba(212,162,76,.28);cursor:pointer';
      for (var a = sp.from; a <= sp.to; a++) {
        var line = document.createElement('div');
        line.style.cssText = 'font-family:var(--quran);font-size:var(--fs-l);line-height:2.05';
        line.textContent = sp.surah.ayat[a - 1] + ' ﴿' + a + '﴾';
        box.appendChild(line);
      }
      var ref = document.createElement('div');
      ref.className = 'muted';
      ref.style.cssText = 'font-size:var(--fs-xs);margin-top:4px';
      ref.textContent = 'سورة ' + sp.surah.name + (sp.from === sp.to ? (' — الآية ' + sp.from) : (' — الآيات ' + sp.from + '–' + sp.to));
      box.appendChild(ref);
      (function (sn, an) {
        box.onclick = function () { App.go('surah', { n: sn, ayah: an }); };
      })(sp.surah.n, sp.from);
      host.appendChild(box);
    }
    last = m.index + m[0].length;
  }
  plain(text.slice(last));
  App.localize(host);
};

/* آية ثابتة لكل صلاة — النص بيتسحب من quran.json بالمرجع، مش مكتوب هنا */
App.PRAYER_AYAH = { fajr: [17, 78], dhuhr: [30, 18], asr: [2, 238], maghrib: [11, 114], isha: [50, 40] };
App.PRAYER_AYAH_TONE = { fajr: 'dawn', dhuhr: 'noon', asr: 'afternoon', maghrib: 'dusk', isha: 'night' };
App.prayerAyahCard = function (key, container) {
  var ref = App.PRAYER_AYAH[key];
  if (!ref || !container) return;
  App.load('data/quran.json', function (q) {
    try {
      var surah = q.surahs[ref[0] - 1];
      var text = surah && surah.ayat ? surah.ayat[ref[1] - 1] : '';
      if (!text) return;
      var card = App.el('div', 'card pa-card pa-' + (App.PRAYER_AYAH_TONE[key] || 'dawn'));
      card.innerHTML = '<div class="pa-ayah">' + App.esc(text) + '</div>' +
        '<div class="pa-ref">سورة ' + App.esc(surah.name) + ' · آية ' + App.num(String(ref[1])) + '</div>' +
        '<div class="src" style="margin-top:8px"><b>المصدر:</b> نص القرآن منقول حرفيًا من نص تنزيل (tanzil.net).</div>';
      if (container.children.length > 1) container.insertBefore(card, container.children[1]); else container.appendChild(card);
    } catch (e) {}
  });
};

/* ===== بلّغني عن خطأ في نص ديني =====
   البلاغ بيروح لمحمود على واتساب برسالة جاهزة، من غير سيرفر ولا حساب ولا صلاحيات زيادة. */
App.REPORT_WA = '201127275912';
App.REPORT_ROUTES = {
  mushafPage: 1, surah: 1, tafsir: 1, tafsirSurah: 1, hadith: 1, hadithBook: 1, hadithList: 1,
  qisas: 1, ghazawat: 1, ghazwa: 1, prophet: 1, prophetBab: 1, prophets: 1, seerah: 1,
  sahaba: 1, sahabi: 1, adhkar: 1, adhkarCat: 1, duas: 1, ruqyah: 1, wird: 1, asma: 1,
  faraid: 1, fiqh: 1, fiqhBab: 1, ahkam: 1, ahkamTopic: 1, arkanIman: 1, arkanImanList: 1,
  arkanIslam: 1, arkanItem: 1, hajj: 1, hajjStep: 1, zakat: 1, tajweed: 1, tajweedBab: 1,
  ulum: 1, miracles: 1, miracle: 1, book: 1, bookRead: 1
};
App.openUrl = function (u) {
  try { if (window.Android && Android.openUrl) { Android.openUrl(u); return true; } } catch (e) {}
  try { window.open(u, '_blank'); return true; } catch (e2) {}
  return false;
};
App.reportOpen = function (screen, text) {
  var sh = App.$('sheet');
  if (!sh) return;
  var inner = sh.querySelector('.sheet-inner');
  var body = String(text || '').replace(/\s+/g, ' ').trim();
  if (body.length > 1200) body = body.slice(0, 1200) + '…';
  var ta = 'width:100%;box-sizing:border-box;background:rgba(255,255,255,.04);border:1px solid var(--line2,rgba(212,162,76,.34));' +
           'border-radius:var(--r-m);padding:10px 12px;color:var(--text,#FAF6EE);font-family:inherit;font-size:var(--fs-s);line-height:1.8;resize:vertical';
  inner.innerHTML =
    '<div class="section-title" style="margin:2px 2px 8px">بلّغني عن خطأ</div>' +
    '<div class="muted" style="font-size:var(--fs-s);line-height:1.9">الشاشة: ' + App.esc(screen) + '</div>' +
    '<div class="muted" style="font-size:var(--fs-xs);margin:10px 2px 4px">النص اللي فيه مشكلة</div>' +
    '<textarea id="rpText" rows="4" style="' + ta + '">' + App.esc(body) + '</textarea>' +
    '<div class="muted" style="font-size:var(--fs-xs);margin:10px 2px 4px">وصف قصير (اختياري)</div>' +
    '<textarea id="rpNote" rows="2" style="' + ta + '" placeholder="مثال: الآية مكتوبة ناقصة"></textarea>' +
    '<div class="row" style="margin-top:14px">' +
    '<button class="btn sm solid" id="rpSend">إرسال على واتساب</button>' +
    '<button class="btn sm ghost" id="rpShare">مشاركة</button>' +
    '<button class="btn sm ghost" id="rpCancel">إلغاء</button></div>' +
    '<div class="src" style="margin-top:12px">البلاغ بيروح لمحمود على واتساب برسالة جاهزة. مفيش سيرفر ولا حساب، ومفيش أي حاجة بتتبعت لوحدها.</div>';
  sh.classList.remove('hidden');
  function msg() {
    var t = (document.getElementById('rpText').value || '').trim();
    var n = (document.getElementById('rpNote').value || '').trim();
    return 'بلاغ عن خطأ في تطبيق مسلم\n\nالشاشة: ' + screen + '\nالنص: ' + t +
           (n ? '\nالوصف: ' + n : '') + '\n\n(النسخة ' + (App.BUILD || '') + ')';
  }
  document.getElementById('rpCancel').onclick = function () { sh.classList.add('hidden'); };
  document.getElementById('rpShare').onclick = function () { App.share(msg()); };
  document.getElementById('rpSend').onclick = function () {
    var m = msg();
    App.openUrl('https://wa.me/' + App.REPORT_WA + '?text=' + encodeURIComponent(m));
  };
};

/* ===== تنبيه النسخة الجديدة =====
   ملف صغير على لينك ثابت: {"versionCode": 71, "url": "https://…"}
   بيتقري عند الفتح بس، ولو فيه أحدث بيظهر تنبيه — والفتح بالضغط من المستخدم بس. */
App.UPDATE_URL = '';
App.BUILD = 71;
App.checkUpdate = function (cb) {
  if (!App.UPDATE_URL) { if (cb) cb(null); return; }
  /* فحص واحد في اليوم بالكتير */
  var last = Number(App.store.get('updateCheckedAt', 0)) || 0;
  if (Date.now() - last < 20 * 3600 * 1000) {
    var cached = App.store.get('updateInfo', null);
    if (cb) cb(cached);
    if (cached && Number(cached.versionCode) > Number(App.BUILD || 0)) App.updateNotify(cached);
    return;
  }
  App.store.set('updateCheckedAt', Date.now());
  App.netGet(App.UPDATE_URL, function (txt) {
    var o = null;
    try { o = JSON.parse(String(txt || '').trim()); } catch (e) { o = null; }
    if (!o || !Number(o.versionCode)) { if (cb) cb(null); return; }
    var info = { versionCode: Number(o.versionCode), url: String(o.url || ''), notes: String(o.notes || '') };
    if (info.url) App.store.set('updateInfo', info);
    App.updateNotify(info);
    if (cb) cb(info);
  });
};
/* إشعار محلي لما تكون فيه نسخة أحدث — مرة واحدة لكل نسخة، وبإذن المستخدم من الإعدادات */
App.updateNotify = function (info) {
  try {
    var s = App.settings();
    if (s.updateNotify === false) return;
    if (!info || !info.url || !Number(info.versionCode)) return;
    if (Number(info.versionCode) <= Number(App.BUILD || 0)) return;
    if (Number(App.store.get('updateNotified', 0)) >= Number(info.versionCode)) return;
    App.store.set('updateNotified', Number(info.versionCode));
    if (window.Android && Android.notifyNow) Android.notifyNow('فيه نسخة جديدة من التطبيق', 'اضغط عشان تفتح صفحة التحميل');
  } catch (e) {}
};

App.updateNewer = function () {
  var i = App.store.get('updateInfo', null);
  if (!i || !i.url || !Number(i.versionCode)) return null;
  if (Number(i.versionCode) <= Number(App.BUILD || 0)) return null;
  if (Number(App.store.get('updateSkip', 0)) >= Number(i.versionCode)) return null;
  return i;
};

/* ===== الوضع الصامت «الأولويات بس» — مقفول افتراضيًا، وبإذن صريح من المستخدم =====
   بيأثر على الموبايل كله، وبيشتغل وانت في السبحة بس، وبيرجع زي ما كان أول ما تسيبها. */
App._dndMine = false;
App.dndCan = function () {
  try { if (window.Android && Android.canDnd) return !!Android.canDnd(); } catch (e) {}
  return false;
};
App.dndOpenSettings = function () {
  try { if (window.Android && Android.openDndSettings) Android.openDndSettings(); } catch (e) {}
};
App.dndOn = function () {
  try {
    if (window.Android && Android.setDnd && Android.setDnd(true)) { App._dndMine = true; }
  } catch (e) {}
};
App.dndOff = function () {
  if (!App._dndMine) return;
  try { if (window.Android && Android.setDnd) Android.setDnd(false); } catch (e) {}
  App._dndMine = false;
};
App.dndConsent = function (cb) {
  var sh = App.$('sheet');
  if (!sh) { cb(false); return; }
  var inner = sh.querySelector('.sheet-inner');
  inner.innerHTML =
    '<div class="section-title" style="margin:2px 2px 8px">الوضع الصامت</div>' +
    '<div class="muted" style="font-size:var(--fs-s);line-height:2">لما تفتح السبحة، الموبايل يبقى «الأولويات بس» — يعني المكالمات والمنبّهات بس هي اللي تعدّي، وباقي الإشعارات تسكت. ده بيأثر على الموبايل كله مش على التطبيق لوحده.</div>' +
    '<div class="muted" style="font-size:var(--fs-s);line-height:2;margin-top:8px">وبيرجع زي ما كان أول ما تسيب شاشة السبحة. لو ما وافقتش، السبحة بتشتغل عادي من غير الحكاية دي.</div>' +
    '<div class="row" style="margin-top:14px"><button class="btn sm solid" id="dndYes">موافق</button>' +
    '<button class="btn sm ghost" id="dndNo">لا شكرًا</button></div>';
  sh.classList.remove('hidden');
  inner.querySelector('#dndYes').onclick = function () { sh.classList.add('hidden'); cb(true); };
  inner.querySelector('#dndNo').onclick = function () { sh.classList.add('hidden'); cb(false); };
};

/* بعد رسم أي شاشة: زرار البلاغ في شاشات النصوص الدينية، وتنبيه النسخة في الرئيسية */
App.listClass = function () { return App.viewMode() === 'grid' ? 'list grid' : 'list'; };
App.viewMode = function () { return App.store.get('viewMode', 'list') === 'grid' ? 'grid' : 'list'; };
App.VG_ROUTES = { library:1, hadith:1, qisas:1, ghazawat:1, prophets:1, sahaba:1, asma:1, duas:1,
  adhkar:1, quran:1, search:1, bookmarks:1, book:1, miracles:1, fiqh:1, ahkam:1, tajweed:1, ulum:1 };
App.applyViewMode = function (v) {
  if (!App.VG_ROUTES[App.state.route]) return;
  var lists = v.querySelectorAll('.list');
  if (!lists.length) return;
  var mode = App.viewMode();
  for (var i = 0; i < lists.length; i++) {
    if (lists[i].className.indexOf('vg-off') >= 0) continue;
    lists[i].className = (mode === 'grid' ? 'list grid' : 'list');
  }
  if (v.querySelector('#vg-bar')) return;
  var bar = App.el('div', 'vg-toggle');
  bar.id = 'vg-bar';
  var b = App.el('button', 'btn sm ghost', mode === 'grid' ? '☰ قائمة' : '▦ شبكي');
  b.style.fontSize = '11.5px';
  b.onclick = function () {
    App.store.set('viewMode', mode === 'grid' ? 'list' : 'grid');
    App.render();
  };
  bar.appendChild(b);
  v.insertBefore(bar, v.firstChild);
};
App.afterRender = function (v) {
  try {
    App.applyViewMode(v);
    /* الشاشات اللي بتبني نفسها بعد تحميل البيانات: نعيد التطبيق كام مرة */
    [250, 700, 1500, 2600].forEach(function (ms) {
      setTimeout(function () { try { App.applyViewMode(v); } catch (e) {} }, ms);
    });
    if (App.state.route !== 'tasbih' && App._dndMine) App.dndOff();
    if (App.REPORT_ROUTES[App.state.route]) {
      var row = App.el('div', 'row');
      row.style.cssText = 'margin:14px 2px 26px';
      var b = App.el('button', 'btn sm ghost', '⚑ بلّغني عن خطأ');
      b.style.fontSize = '12px';
      b.onclick = function () {
        var t = '', name = '';
        try {
          var t1 = App.$('tb-title').textContent, t2 = App.$('tb-sub').textContent;
          name = t1 + (t2 && t2 !== t1 ? ' — ' + t2 : '');
          /* بناخد النص الديني بس: نخفي سطر المصدر وزرار البلاغ نفسه وقت القراءة */
          var rm = v.querySelectorAll('.src'), disp = [];
          for (var i = 0; i < rm.length; i++) { disp.push(rm[i].style.display); rm[i].style.display = 'none'; }
          if (row.parentNode === v) v.removeChild(row);
          t = String(v.innerText || '').trim();
          for (var j = 0; j < rm.length; j++) rm[j].style.display = disp[j];
          v.appendChild(row);
          t = t.split('\n').filter(function (ln) {
            var x = ln.trim();
            return x && x.indexOf('المصدر') !== 0 && x.indexOf('⚑') < 0;
          }).join(' ').replace(/\s+/g, ' ').trim();
        } catch (e) {}
        App.reportOpen(name, t);
      };
      row.appendChild(b);
      v.appendChild(row);
      /* بعض الشاشات بتبني نفسها تاني بعد تحميل البيانات، فالزرار بيتحط تاني لو اتشال */
      try {
        if (App._repTimer) clearInterval(App._repTimer);
        var tries = 0;
        App._repTimer = setInterval(function () {
          if (++tries > 14) { clearInterval(App._repTimer); App._repTimer = null; return; }
          if (!row.parentNode && App.state.route === App._repRoute) v.appendChild(row);
        }, 250);
        App._repRoute = App.state.route;
      } catch (e4) {}
    }
    if (App.state.route === 'home') {
      var u = App.updateNewer();
      if (u) {
        var c = App.el('div', 'card');
        c.innerHTML = '<div style="font-weight:700">فيه نسخة جديدة من التطبيق</div>' +
          '<div class="muted" style="font-size:var(--fs-s);margin-top:4px;line-height:1.8">النسخة ' + App.num(String(u.versionCode)) +
          (u.notes ? ' — ' + App.esc(u.notes) : '') + '</div>' +
          '<div class="row" style="margin-top:10px"><button class="btn sm solid" id="upGo">افتح لينك التحميل</button>' +
          '<button class="btn sm ghost" id="upNo">لاحقًا</button></div>';
        v.insertBefore(c, v.firstChild);
        c.querySelector('#upGo').onclick = function () { App.openUrl(u.url); };
        c.querySelector('#upNo').onclick = function () { App.store.set('updateSkip', Number(u.versionCode)); c.parentNode.removeChild(c); };
      }
    }
  } catch (e) { try { App.diagAdd('afterRender', e); } catch (e2) {} }
};
