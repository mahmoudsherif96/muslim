/* أغلفة المحتوى — مولّد واحد لكل أنواع العناصر.
   خلفية أرابيسك متكررة + رمز معناه واضح + العنوان بطل الغلاف. */
App.covers2 = (function () {
  function esc(x) {
    return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* لوحة كل قسم: خلفية + ذهب + رمز */
  var PAL = {
    quran:   { bg: '#0b3d33', bg2: '#06251f', gold: '#d9ad5e' },
    adhkar:  { bg: '#123a34', bg2: '#0a241f', gold: '#e0c78e' },
    ghazwa:  { bg: '#4a2320', bg2: '#2c1312', gold: '#d9a15a' },
    prophet: { bg: '#241f45', bg2: '#14112a', gold: '#cbb06a' },
    hadith:  { bg: '#2b2118', bg2: '#17110c', gold: '#d4a24c' },
    dua:     { bg: '#14333d', bg2: '#0a1e25', gold: '#cfe0d8' },
    asma:    { bg: '#0e3a33', bg2: '#07211d', gold: '#d9ad5e' },
    hajj:    { bg: '#3c3323', bg2: '#211b12', gold: '#d9c08a' },
    ruqyah:  { bg: '#1f3a2c', bg2: '#0f2018', gold: '#cfe0c8' },
    book:    { bg: '#2b2118', bg2: '#17110c', gold: '#d4a24c' },
    default: { bg: '#123a34', bg2: '#0a241f', gold: '#e0c78e' }
  };

  /* زخرفة الخلفية: شبكة نجوم ثمانية متداخلة */
  function pattern(id, gold, ang) {
    return '<defs><pattern id="' + id + '" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(' + (ang || 0) + ')">' +
      '<g fill="none" stroke="' + gold + '" stroke-width="0.7" opacity="0.38">' +
      '<path d="M24 4L30 18L44 24L30 30L24 44L18 30L4 24L18 18Z"/>' +
      '<rect x="12" y="12" width="24" height="24"/>' +
      '<path d="M0 24h8M40 24h8M24 0v8M24 40v8"/>' +
      '</g></pattern></defs>';
  }

  /* الرموز — كل نوع برمزه */
  function icon(kind, g) {
    var S = 'fill="none" stroke="' + g + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
    if (kind === 'quran') {          /* مصحف مفتوح */
      return '<g ' + S + '><path d="M8 22c8-4 16-4 24 0v34c-8-4-16-4-24 0Z"/>' +
        '<path d="M56 22c-8-4-16-4-24 0v34c8-4 16-4 24 0Z"/>' +
        '<path d="M32 22v34"/><path d="M32 12l2.6 6.4L41 21l-6.4 2.6L32 30l-2.6-6.4L23 21l6.4-2.6Z" stroke-width="1.6"/></g>';
    }
    if (kind === 'adhkar') {         /* سبحة */
      var s = '<g ' + S + '>';
      for (var i = 0; i < 12; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 6;
        s += '<circle cx="' + (32 + 21 * Math.cos(a)).toFixed(1) + '" cy="' + (30 + 21 * Math.sin(a)).toFixed(1) + '" r="3.4"/>';
      }
      return s + '<path d="M32 51v9"/><circle cx="32" cy="64" r="4.5"/></g>';
    }
    if (kind === 'ghazwa') {         /* راية على رمح */
      return '<g fill="none" stroke="' + g + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">' +
        '<path d="M22 64V12"/><path d="M22 12l6 6-6 6"/>' +
        '<path d="M28 18c8-3 14 1 20-2v16c-6 3-12-1-20 2Z"/>' +
        '<path d="M18 64h8" stroke-width="1.8"/></g>';
    }
    if (kind === 'prophet') {        /* نجمة ثمانية وهلال */
      return '<g ' + S + '><path d="M32 10l6 16 16 6-16 6-6 16-6-16-16-6 16-6Z"/>' +
        '<path d="M46 40a12 12 0 1 1-9-19 9 9 0 0 0 9 19Z" stroke-width="1.7"/></g>';
    }
    if (kind === 'hadith') {         /* مخطوطة */
      return '<g ' + S + '><path d="M14 16h30a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6H14Z"/>' +
        '<path d="M14 16a6 6 0 0 0 0 12h6"/>' +
        '<path d="M26 34h16M26 42h16M26 50h10" stroke-width="1.8"/></g>';
    }
    if (kind === 'dua') {            /* سجادة ومحراب */
      return '<g fill="none" stroke="' + g + '" stroke-width="2.2" stroke-linejoin="round">' +
        '<path d="M16 16h32v38H16Z"/>' +
        '<path d="M23 48V34q0-9 9-9t9 9v14" stroke-width="1.9"/>' +
        '<path d="M19 20v6M27 20v6M37 20v6M45 20v6" stroke-width="1.5"/>' +
        '<path d="M19 50v5M27 50v5M37 50v5M45 50v5" stroke-width="1.5"/></g>';
    }
    if (kind === 'asma') {           /* اسم: دائرة ونجمة صغيرة */
      return '<g fill="none" stroke="' + g + '" stroke-width="2.2">' +
        '<circle cx="32" cy="32" r="18"/><circle cx="32" cy="32" r="6"/>' +
        '<circle cx="32" cy="10" r="1.6" fill="' + g + '"/><circle cx="32" cy="54" r="1.6" fill="' + g + '"/>' +
        '<circle cx="10" cy="32" r="1.6" fill="' + g + '"/><circle cx="54" cy="32" r="1.6" fill="' + g + '"/></g>';
    }
    if (kind === 'hajj') {           /* الكعبة */
      return '<g ' + S + '><path d="M16 22l16-8 16 8v34l-16 8-16-8Z"/><path d="M16 30h32" stroke-width="1.6"/>' +
        '<path d="M24 22v6M40 22v6" stroke-width="1.6"/></g>';
    }
    if (kind === 'ruqyah') {         /* درع وهلال */
      return '<g fill="none" stroke="' + g + '" stroke-width="2.3" stroke-linejoin="round">' +
        '<path d="M32 10l17 6v16c0 12-7 20-17 25-10-5-17-13-17-25V16Z"/>' +
        '<path d="M37 30a8 8 0 1 0 0 14 9.5 9.5 0 0 1 0-14Z" stroke-width="1.8"/></g>';
    }
    /* كتاب */
    return '<g ' + S + '><path d="M14 14h34a4 4 0 0 1 4 4v36H18a4 4 0 0 1-4-4Z"/>' +
      '<path d="M18 54a4 4 0 0 0 4 4h30" /><path d="M24 26h20M24 34h20M24 42h12" stroke-width="1.8"/></g>';
  }

  function shade(hex, amt) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(c) { return Math.max(0, Math.min(255, Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt)))); }
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  var KA = { prophets: 'prophet', duas: 'dua', ghazawat: 'ghazwa', miracles: 'prophet', sahaba: 'prophet',
    seerah: 'book', calendar: 'hajj', zakat: 'hajj', faraid: 'book', habits: 'asma', wird: 'quran',
    search: 'book', quiz: 'book', ramadan: 'hajj', mosque: 'hajj', tree: 'prophet', library: 'book',
    books: 'book', hadithBooks: 'hadith' };

  var LABEL = { quran: 'القرآن', adhkar: 'أذكار', ghazwa: 'غزوة', prophet: 'نبي', hadith: 'حديث',
    dua: 'دعاء', asma: 'أسماء الله', hajj: 'مناسك', ruqyah: 'رقية', book: 'كتاب' };

  function splitAt(t, max) {
    var out = [], guard = 0;
    while (t.length > max && guard++ < 5) {
      var cut = t.lastIndexOf(' ', max);
      if (cut < 3) cut = max;
      out.push(t.slice(0, cut).trim());
      t = t.slice(cut).trim();
    }
    if (t) out.push(t);
    return out;
  }
  /* نختار أوسع سطر ممكن من غير كلمة يتيمة ومن غير أكثر من ٣ سطور */
  function wrap(t, _ignored, maxLines) {
    var best = null;
    for (var m = 15; m >= 7; m--) {
      var L = splitAt(String(t || '').trim(), m);
      if (L.length > maxLines) continue;
      var orphan = L.some(function (x) { return x.length < 4; }) ? 40 : 0;
      var spread = 0, i;
      for (i = 1; i < L.length; i++) spread += Math.abs(L[i].length - L[0].length);
      var score = orphan + spread * 0.5 - m * 0.6;
      if (!best || score < best.score) best = { score: score, lines: L };
      if (!orphan && L.length <= maxLines && m <= 12) break;
    }
    return best ? best.lines : [String(t || '')];
  }

  /* الغلاف: ٢٤٠×٣٤٠ */
  App.cover2 = function (kind, title, sub, seed, mode) {
    kind = KA[kind] || kind;
    var p = PAL[kind] || PAL['default'];
    var str = String(seed || title || 'x'), h = 0, i;
    for (i = 0; i < str.length; i++) h = (h * 37 + str.charCodeAt(i)) % 99991;
    var rot = (h % 4) * 15;
    var pid = 'pt' + (h % 997);
    /* تنويع بالـseed: درجة الذهب وزاوية الزاوية الزخرفية — عشان كتب الحديث ما يبقوش نسخة واحدة */
    var gd = shade(p.gold, ((h % 9) - 4) * 0.05);
    var bgv = shade(p.bg, ((h % 11) - 5) * 0.075);
    var corner = (h % 4) * 90;
    if (mode === 'thumb') {
      /* نسخة مصغّرة: الزخرفة والرمز بس، بلا نص — مقروءة في ٤٤×٦٠ */
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 140" width="96" height="140">' +
        '<rect width="96" height="140" fill="' + p.bg + '"/>' +
        '<g transform="translate(16 38) scale(1)">' + icon(kind, p.gold) + '</g>' +
        '<rect x="4" y="4" width="88" height="132" fill="none" stroke="' + p.gold + '" stroke-width="1.4" opacity="0.8"/>' +
        '</svg>');
    }
    var lines = wrap(title, lines3(title), 3);
    var widest = 0;
    for (i = 0; i < lines.length; i++) widest = Math.max(widest, lines[i].length);
    var cap = 200 / (widest * 0.54);
    var big = Math.min(lines.length === 1 ? 40 : (lines.length === 2 ? 34 : 29), cap);
    var tt = '';
    for (i = 0; i < lines.length; i++) {
      tt += '<text x="120" y="' + (198 + i * (big + 6)) + '" text-anchor="middle" font-family="Amiri, serif" font-weight="700" font-size="' + big.toFixed(1) +
        '" fill="#fdf8ec">' + esc(lines[i]) + '</text>';
    }
    var y0 = 198 - big - 12;
    /* سطر المؤلف اتشال من الغلاف: مش مقروء في ١١٢px، ومكتوب أصلًا تحت الغلاف */
    var sb = '';
    var label = LABEL[kind] || '';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 340" width="240" height="340">' +
      pattern(pid, gd, (h % 6) * 15) +
      '<rect width="240" height="340" fill="' + bgv + '"/>' +
      '<rect width="240" height="340" fill="url(#' + pid + ')" transform="rotate(' + rot + ' 120 170)"/>' +
      '<rect width="240" height="340" fill="url(#g' + pid + ')"/>' +
      '<defs><radialGradient id="g' + pid + '" cx="50%" cy="38%" r="72%">' +
      '<stop offset="0%" stop-color="' + p.bg + '" stop-opacity="0.15"/><stop offset="100%" stop-color="' + p.bg2 + '" stop-opacity="0.92"/></radialGradient></defs>' +
      '<rect x="7" y="7" width="226" height="326" fill="none" stroke="' + gd + '" stroke-width="1.6" opacity="0.85"/>' +
      '<rect x="12" y="12" width="216" height="316" fill="none" stroke="' + gd + '" stroke-width="0.7" opacity="0.55"/>' +
      '<g transform="rotate(' + corner + ' 120 170)"><path d="M20 20h26M20 20v26" fill="none" stroke="' + gd + '" stroke-width="2" opacity="0.75"/>' +
      '<path d="M220 320h-26M220 320v-26" fill="none" stroke="' + gd + '" stroke-width="2" opacity="0.75"/>' +
      '<circle cx="120" cy="20" r="2.4" fill="' + gd + '" opacity="0.8"/><circle cx="120" cy="320" r="2.4" fill="' + gd + '" opacity="0.8"/></g>' +
      '<g transform="translate(78 40) scale(1.3)">' + icon(kind, p.gold) + '</g>' +
      '<line x1="84" y1="' + y0 + '" x2="156" y2="' + y0 + '" stroke="' + gd + '" stroke-width="1" opacity="0.75"/>' +
      tt +
      (label ? '<text x="120" y="322" text-anchor="middle" font-family="Cairo, sans-serif" font-size="10.5" letter-spacing="2.5" fill="' + gd + '">' + esc(label) + '</text>' : '') +
      sb +
      '</svg>');
  };

  function lines3(t) {
    t = String(t || '');
    if (t.length <= 9) return 9;
    if (t.length <= 20) return 11;
    return 13;
  }

  return { cover: App.cover2, icon: icon, PAL: PAL };
})();
