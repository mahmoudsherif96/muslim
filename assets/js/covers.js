/* أغلفة الكتب — SVG مولّدة بنفس نظام التصميم: ورق دافئ، حبر غامق، ذهب هادي.
   كل كتاب له زخرفة مختلفة (نجمة بعدد أضلاع مختلف، وردة، عقد، محراب) عشان يتعرف
   من شكله مش من عنوانه، وكلها currentColor / متغيرات الثيم عشان تتلوّن مع الثيمات. */
App.covers = (function () {
  var G = 'var(--gold,#C9A96A)', TXT = 'var(--text,#2B2118)', MUT = 'var(--muted,#8A7B63)',
      PAPER = 'var(--cover,#F7F0E2)', LINE = 'var(--gold,#C9A96A)';

  function star(n, r1, r2, cx, cy, rot) {
    var pts = [], i, a, r;
    rot = rot || -Math.PI / 2;
    for (i = 0; i < n * 2; i++) {
      a = rot + i * Math.PI / n;
      r = i % 2 ? r2 : r1;
      pts.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2));
    }
    return '<polygon points="' + pts.join(' ') + '" fill="none" stroke="' + G + '" stroke-width="1.05" stroke-linejoin="round"/>';
  }
  function rosette(n, r, cx, cy) {
    var s = '', i, a, x, y;
    for (i = 0; i < n; i++) {
      a = i * 2 * Math.PI / n;
      x = cx + Math.cos(a) * r * 0.52; y = cy + Math.sin(a) * r * 0.52;
      s += '<ellipse cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" rx="' + (r * 0.5).toFixed(2) +
           '" ry="' + (r * 0.2).toFixed(2) + '" transform="rotate(' + (a * 180 / Math.PI).toFixed(1) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) +
           ')" fill="none" stroke="' + G + '" stroke-width="0.9"/>';
    }
    return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.17).toFixed(2) + '" fill="' + G + '" opacity="0.85"/>';
  }
  function arch(cx, cy, w, h) {
    var t = cy - h / 2, b = cy + h / 2, l = cx - w / 2, r = cx + w / 2;
    return '<path d="M' + l + ' ' + b + 'V' + (t + h * 0.42) + 'Q' + l + ' ' + t + ' ' + cx + ' ' + t +
      'Q' + r + ' ' + t + ' ' + r + ' ' + (t + h * 0.42) + 'V' + b + '" fill="none" stroke="' + G + '" stroke-width="1.1"/>' +
      '<path d="M' + (l + 3) + ' ' + (b - 1) + 'V' + (t + h * 0.46) + 'Q' + (l + 3) + ' ' + (t + 3.5) + ' ' + cx + ' ' + (t + 3.5) +
      'Q' + (r - 3) + ' ' + (t + 3.5) + ' ' + (r - 3) + ' ' + (t + h * 0.46) + 'V' + (b - 1) + '" fill="none" stroke="' + G + '" stroke-width="0.6" opacity="0.7"/>';
  }
  function knot(cx, cy, r) {
    return '<rect x="' + (cx - r * 0.72) + '" y="' + (cy - r * 0.72) + '" width="' + (r * 1.44) + '" height="' + (r * 1.44) +
      '" fill="none" stroke="' + G + '" stroke-width="1" transform="rotate(45 ' + cx + ' ' + cy + ')"/>' +
      '<rect x="' + (cx - r * 0.72) + '" y="' + (cy - r * 0.72) + '" width="' + (r * 1.44) + '" height="' + (r * 1.44) +
      '" fill="none" stroke="' + G + '" stroke-width="1"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.3) + '" fill="none" stroke="' + G + '" stroke-width="0.9"/>';
  }
  var MOTIF = {
    bukhari: function (c) { return star(8, 24, 15, c, 50) + star(8, 15, 15, c, 50, 0); },
    muslim: function (c) { return star(8, 25, 16, c, 50, -Math.PI / 2 + 0.39) + '<circle cx="' + c + '" cy="50" r="8.5" fill="none" stroke="' + G + '" stroke-width="0.9"/>'; },
    malik: function (c) { return rosette(6, 25, c, 50) + star(6, 21, 21, c, 50); },
    abudawud: function (c) { return star(7, 25, 14, c, 50); },
    tirmidhi: function (c) { return star(9, 25, 15, c, 50) + '<circle cx="' + c + '" cy="50" r="4.2" fill="' + G + '" opacity="0.75"/>'; },
    nasai: function (c) { return star(10, 25, 15, c, 50) + star(5, 20, 20, c, 50); },
    ibnmajah: function (c) { return star(11, 25, 15, c, 50); },
    ahmed: function (c) { return star(12, 25, 15, c, 50) + star(4, 19, 19, c, 50); },
    darimi: function (c) { return star(5, 25, 15, c, 50) + star(5, 15, 15, c, 50, -Math.PI / 2 + Math.PI / 5); },
    riyad: function (c) { return rosette(8, 25, c, 50) + star(8, 19, 19, c, 50); },
    arbain: function (c) { return star(4, 24, 12, c, 50, 0) + star(4, 17, 9, c, 50, Math.PI / 4); },
    adhkar_nawawi: function (c) { return rosette(10, 25, c, 50); },
    seerah: function (c) { return arch(c, 50, 40, 46) + '<circle cx="' + c + '" cy="46" r="3" fill="' + G + '" opacity="0.8"/>'; },
    qisas: function (c) { return rosette(5, 25, c, 50) + arch(c, 50, 26, 34); },
    fiqh: function (c) { return knot(c, 50, 22); },
    siyar: function (c) {
      var s = star(10, 25, 16, c, 50), i, a;
      for (i = 0; i < 10; i++) {
        a = i * Math.PI / 5;
        s += '<line x1="' + (c + Math.cos(a) * 17).toFixed(1) + '" y1="' + (50 + Math.sin(a) * 17).toFixed(1) +
             '" x2="' + (c + Math.cos(a) * 24).toFixed(1) + '" y2="' + (50 + Math.sin(a) * 24).toFixed(1) +
             '" stroke="' + G + '" stroke-width="0.55" opacity="0.75"/>';
      }
      return s;
    },
    tafsir_ibnkathir: function (c) { return star(6, 25, 16, c, 50) + star(6, 16, 16, c, 50, 0) + '<circle cx="' + c + '" cy="50" r="6.5" fill="none" stroke="' + G + '" stroke-width="0.8"/>'; }
  };
  var KIND = { hadith: 'حديث', tafsir: 'تفسير', seerah: 'سيرة', qisas: 'قصص', fiqh: 'فقه', raqaiq: 'رقائق', adhkar: 'أذكار', history: 'تراجم' };

  function esc(t) { return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function lines(title, max, maxLines) {
    var w = String(title || '').split(/\s+/), out = [], cur = '';
    for (var i = 0; i < w.length; i++) {
      var t = cur ? cur + ' ' + w[i] : w[i];
      if (t.length > max && cur) { out.push(cur); cur = w[i]; } else cur = t;
    }
    if (cur) out.push(cur);
    return out.slice(0, maxLines || 2);
  }
  /* غلاف واحد: بترجع نص SVG بحجم بيتحكم فيه العرض */
  App.cover = function (b, cls) {
    if (cls === 'thumb') {
      /* نسخة صغيرة: الزخرفة بس، مكبّرة، من غير نص — العنوان جنبها في السطر */
      var tm = (MOTIF[b.slug] || MOTIF.bukhari)(48);
      return '<svg class="cv" viewBox="0 0 96 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<rect x="0" y="0" width="96" height="140" rx="4" fill="' + PAPER + '"/>' +
        '<rect x="4" y="4" width="88" height="132" rx="3" fill="none" stroke="' + LINE + '" stroke-width="1.6" opacity="0.55"/>' +
        '<g transform="translate(48 60) scale(1.55) translate(-48 -50)">' + tm + '</g>' +
        '<line x1="30" y1="120" x2="66" y2="120" stroke="' + G + '" stroke-width="1.6" opacity="0.75"/>' +
        '</svg>';
    }
    var t = lines(b.title, 13, 3);
    var fs = t.length >= 3 ? 7.0 : (t.length > 1 ? 8.2 : 9.6);
    if (b.title.length > 18) fs -= 0.6;
    var m = (MOTIF[b.slug] || MOTIF.bukhari)(48);
    var ty = t.length >= 3 ? 76 : (t.length > 1 ? 84 : 90);
    var tt = '';
    for (var i = 0; i < t.length; i++) tt += '<text x="48" y="' + (ty + i * 10.4) + '" text-anchor="middle" font-family="Amiri, serif" font-size="' + fs + '" fill="' + TXT + '">' + esc(t[i]) + '</text>';
    var au = String(b.author || '').replace(/\s*\(ت[^)]*\)/, '').trim();
    if (au.length > 26) au = au.slice(0, 25) + '…';
    var kind = KIND[b.kind] || '';
    return '<svg class="cv ' + (cls || '') + '" viewBox="0 0 96 140" xmlns="http://www.w3.org/2000/svg" aria-label="' + esc(b.title) + '">' +
      '<rect x="0" y="0" width="96" height="140" rx="4" fill="' + PAPER + '"/>' +
      '<rect x="3.2" y="3.2" width="89.6" height="133.6" rx="3" fill="none" stroke="' + LINE + '" stroke-width="0.9" opacity="0.55"/>' +
      '<rect x="6.2" y="6.2" width="83.6" height="127.6" rx="2" fill="none" stroke="' + LINE + '" stroke-width="0.45" opacity="0.35"/>' +
      m + tt +
      '<text x="48" y="' + (ty + t.length * 10.4 + 5) + '" text-anchor="middle" font-family="Cairo, sans-serif" font-size="4.9" fill="' + MUT + '">' + esc(au) + '</text>' +
      (kind ? '<line x1="24" y1="127.6" x2="38" y2="127.6" stroke="' + G + '" stroke-width="0.5" opacity="0.6"/>' +
        '<text x="48" y="130" text-anchor="middle" font-family="Cairo, sans-serif" font-size="5.4" letter-spacing="1.2" fill="' + G + '">' + kind + '</text>' +
        '<line x1="58" y1="127.6" x2="72" y2="127.6" stroke="' + G + '" stroke-width="0.5" opacity="0.6"/>' : '') +
      '</svg>';
  };
  return { svg: App.cover };
})();

/* ---- غلاف موحّد لأي عنصر: باب أذكار، نبي، غزوة، اسم، منسك، قسم، سؤال ----
   الزخرفة واللون من بصمة النص، فكل عنصر بيطلع شكل مختلف وثابت. */
App._cesc = function (x) {
  return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};

App.coverURI = function (title, sub, seed, kind, mode) {
  return App.cover2(kind || 'book', title, sub, seed, mode);
};

