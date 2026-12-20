/* ===== مسلم — محرك الصوت: جودات ٦٤/١٢٨ من islamic.network ===== */
App.EDITION = {};          /* reciter id -> edition id */
App.AYAH_OFFSET = null;    /* surah -> أول رقم آية عالمي */

App.quality = function () {
  var s = App.settings();
  return s.q === 128 ? 128 : 64;
};
App.setQuality = function (q) {
  var s = App.settings();
  s.q = (q === 128) ? 128 : 64;
  App.saveSettings();
};

App.editionOf = function (rec) {
  return App.EDITION[rec.id] || null;
};

App.buildAyahOffsets = function (qd) {
  if (App.AYAH_OFFSET) return App.AYAH_OFFSET;
  var off = {}, g = 1;
  for (var i = 0; i < qd.surahs.length; i++) {
    off[qd.surahs[i].n] = g;
    g += qd.surahs[i].ayat.length;
  }
  App.AYAH_OFFSET = off;
  return off;
};

/* قائمة روابط سورة كاملة: آية-آية لو القارئ متاح على islamic.network، وإلا ملف واحد من mp3quran */
App.surahUrls = function (rec, n, br) {
  var qd = App.state.data['data/quran.json'];
  var ed = App.editionOf(rec);
  if (ed && qd) {
    var off = App.buildAyahOffsets(qd);
    var count = qd.surahs[n - 1].ayat.length;
    var first = off[n];
    var urls = [];
    for (var a = 0; a < count; a++) {
      urls.push('https://cdn.islamic.network/quran/audio/' + (br || App.quality()) + '/' + ed + '/' + (first + a) + '.mp3');
    }
    return urls;
  }
  return [rec.server + App.pad3(n) + '.mp3'];
};

/* عدد ملفات السورة (للتقدم في التحميل) */
App.surahFileCount = function (rec, n) {
  var qd = App.state.data['data/quran.json'];
  if (App.editionOf(rec) && qd) return qd.surahs[n - 1].ayat.length;
  return 1;
};

App.loadEditions = function (cb) {
  if (App.EDITION_READY) { cb(); return; }
  App.load('data/editions.json', function (d) {
    App.EDITION = {};
    for (var k in d) if (d.hasOwnProperty(k)) App.EDITION[k] = d[k].ed;
    App.EDITION_READY = true;
    cb();
  }, function () { App.EDITION_READY = true; cb(); });
};

/* ---------- تحميل سورة كاملة (آية-آية للقراء اللي عندهم ٦٤، وإلا ملف واحد) ---------- */
App.surahFolder = function (rec, n) { return App.recFolder(rec) + '/' + App.pad3(n); };

App.surahLocal = function (rec, n) {
  var qd = App.state.data['data/quran.json'];
  if (!qd) return [];
  var count = qd.surahs[n - 1].ayat.length;
  if (!App.editionOf(rec)) {
    return App.hasIn(App.recFolder(rec), App.pad3(n) + '.mp3') ? ['media/' + App.recFolder(rec) + '/' + App.pad3(n) + '.mp3'] : [];
  }
  var folder = App.surahFolder(rec, n);
  var list = [], ok = 0;
  for (var a = 1; a <= count; a++) {
    var f = App.pad3(a) + '.mp3';
    if (App.hasIn(folder, f)) { ok++; list.push('media/' + folder + '/' + f); }
  }
  return ok === count ? list : [];
};

App.pad3 = function (n) {
  var s = String(n);
  while (s.length < 3) s = '0' + s;
  return s;
};

App.surahComplete = function (rec, n) { return App.surahLocal(rec, n).length > 0; };

/* يبني قائمة التحميل لسورة: [{url, sub, name, id, index}] */
App.surahDownloadList = function (rec, n) {
  var qd = App.state.data['data/quran.json'];
  var count = qd.surahs[n - 1].ayat.length;
  var out = [];
  if (!App.editionOf(rec)) {
    out.push({ url: rec.server + App.pad3(n) + '.mp3', sub: App.recFolder(rec), name: App.pad3(n) + '.mp3', id: 's' + n, index: n });
    return out;
  }
  var urls = App.surahUrls(rec, n);
  var folder = App.surahFolder(rec, n);
  for (var a = 0; a < urls.length; a++) {
    var f = App.pad3(a + 1) + '.mp3';
    if (App.hasIn(folder, f)) continue;
    out.push({ url: urls[a], sub: folder, name: f, id: 'a' + n + '_' + (a + 1), index: a + 1 });
  }
  return out;
};

/* بلا وسيط: عدد سور المصحف من بيانات quran.json (عنوان شاشة القرآن)
   بوسيط قارئ: عدد السور المكتملة على الجهاز لهذا القارئ (شاشات التنزيل) */
App.countSurahs = function (rec) {
  var qd = App.state.data['data/quran.json'];
  if (!rec) {
    if (qd && qd.surahs) return qd.surahs.length;
    rec = App.defReciter ? App.defReciter() : null;
    if (!rec) return 0;
  }
  if (!qd) return App.countIn(App.recFolder(rec));
  var n = 0;
  for (var i = 1; i <= 114; i++) if (App.surahLocal(rec, i).length) n++;
  return n;
};
