/* ===== تحديث التقويم والمواقيت من دار الإفتاء — بالضغط اليدوي فقط =====
   مفيش أي تحديث تلقائي، ومفيش أي حاجة بتتبعت. الطلب بيروح لصفحات دار الإفتاء
   وبس، واللي بيرجع بيتحفظ على الجهاز. */

App.IFTA_URLS = {
  times: 'https://dar-alifta.org/ar/Partial/_TimePrayer',
  news: 'https://dar-alifta.org/ar/articles?page=1'
};

App.G_MONTH_NUM = {
  'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'مايو': 5, 'يونيو': 6,
  'يوليو': 7, 'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10,
  'نوفمبر': 11, 'ديسمبر': 12
};

/* مواقيت القاهرة من صفحة الدار: «الفجر 5 :13» — الصفحة بتعرض ١٢ ساعة بدون ص/م */
App.parseIftaTimes = function (html) {
  if (!html) return null;
  var keys = [['fajr', 'الفجر', 0], ['sunrise', 'الشروق', 0], ['dhuhr', 'الظهر', 11],
              ['asr', 'العصر', 12], ['maghrib', 'المغرب', 12], ['isha', 'العشاء', 12]];
  var out = {};
  for (var i = 0; i < keys.length; i++) {
    var re = new RegExp(keys[i][1] + '\\s*([0-9]{1,2})\\s*[:\u066B]\\s*([0-9]{1,2})');
    var m = html.match(re);
    if (!m) return null;
    var h = Number(m[1]), mi = Number(m[2]);
    var pmFrom = keys[i][2];
    if (pmFrom === 0) {
      /* الفجر والشروق صباحًا: لو جاي ١٢ أو أكتر يبقى خطأ */
      if (h >= 12) h -= 12;
    } else if (h < pmFrom) {
      h += 12;
    }
    if (h >= 24 || mi > 59) return null;
    out[keys[i][0]] = h + mi / 60;
  }
  return out;
};

/* تاريخ اليوم اللي الصفحة بتتكلم عنه: «القاهرة · 20 ديسمبر 2026 م» */
App.parsePageDate = function (html) {
  if (!html) return null;
  var m = html.match(/([0-9]{1,2})\s+([\u0600-\u06FF]{4,10})\s+([0-9]{4})\s*م/);
  if (!m) return null;
  var mon = App.G_MONTH_NUM[m[2]];
  if (!mon) return null;
  return new Date(Number(m[3]), mon - 1, Number(m[1]));
};

/* تاريخ النشر من صفحة الخبر: «09 نوفمبر 2026 م» */
App.parsePubDate = function (html) {
  if (!html) return null;
  var m = html.match(/([0-9]{1,2})\s+([\u0600-\u06FF]{4,10})\s+([0-9]{4})\s*م/);
  if (!m) return null;
  var mon = App.G_MONTH_NUM[m[2]];
  if (!mon) return null;
  return new Date(Number(m[3]), mon - 1, Number(m[1]));
};

/* «… أن يومَ الخميس الموافق الثالث عشر من شهر أغسطس لعام … هو أول أيام شهر ربيع الأول»
   بيرجّع {day, mon} من غير سنة، لأن السنة مكتوبة بالحروف */
App.parseAnnouncementDay = function (html) {
  if (!html) return null;
  var t = html.replace(/[\u064B-\u0652\u0670]/g, '').replace(/\s+/g, ' ');
  var re = /الموافق\s+([\u0600-\u06FF ]{3,20}?)\s+من\s+شهر\s+([\u0600-\u06FF]{3,12})\s+لعام/g, m, pick = null;
  while ((m = re.exec(t)) !== null) {
    var after = t.slice(m.index + m[0].length, m.index + m[0].length + 280);
    if (after.indexOf('أول أيام') >= 0) { pick = m; break; }
  }
  if (!pick) return null;
  var mon = App.G_MONTH_NUM[pick[2]];
  var day = App.AR_WORD_NUM[pick[1].trim()];
  if (!mon || !day) return null;
  return { day: day, mon: mon, monthName: '' };
};

/* الأعداد المكتوبة بالحروف اللي بتستخدمها الدار */
App.AR_WORD_NUM = {
  'الأول': 1, 'الحادي': 1, 'الثاني': 2, 'الثالث': 3, 'الرابع': 4, 'الخامس': 5, 'السادس': 6,
  'السابع': 7, 'الثامن': 8, 'التاسع': 9, 'العاشر': 10, 'الحادى': 1, 'الحادي': 1,
  'الحادي عشر': 11, 'الثاني عشر': 12, 'الثالث عشر': 13, 'الرابع عشر': 14, 'الخامس عشر': 15,
  'السادس عشر': 16, 'السابع عشر': 17, 'الثامن عشر': 18, 'التاسع عشر': 19, 'العشرون': 20,
  'الحادي والعشرون': 21, 'الثاني والعشرون': 22, 'الثالث والعشرون': 23, 'الرابع والعشرون': 24,
  'الخامس والعشرون': 25, 'السادس والعشرون': 26, 'السابع والعشرون': 27, 'الثامن والعشرون': 28,
  'التاسع والعشرون': 29, 'الثلاثون': 30
};

/* بيدور في صفحة الأخبار على بيان غرة شهر لسه ما اتعملش */
App.findAnnouncement = function (html, needY, needM) {
  if (!html) return null;
  var monthName = App.HJ_MONTHS[needM - 1];
  var re = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]{0,300}?)<\/a>/g, m;
  while ((m = re.exec(html)) !== null) {
    var txt = m[2].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    if (txt.indexOf('هلال') >= 0 && txt.indexOf(monthName) >= 0 && m[1].indexOf('/articles/details/') >= 0) {
      return { url: m[1].charAt(0) === '/' ? 'https://www.dar-alifta.org' + m[1] : m[1], title: txt };
    }
  }
  return null;
};

/* التحديث اليدوي: المواقيت + الغرة الجديدة لو نزلت */
App.hijriRefresh = function (cb) {
  var out = { times: false, month: null, msg: '' };
  App.netGet(App.IFTA_URLS.times, function (html) {
    var pd = App.parsePageDate(html);
    var todayIso = App.isoOf(new Date());
    if (pd && App.isoOf(pd) !== todayIso) {
      out.msg = 'صفحة دار الإفتاء راجعة بتاريخ ' + App.isoOf(pd) + ' مش النهارده، مش هحدّث';
      cb(out); return;
    }
    var t = App.parseIftaTimes(html);
    if (t) {
      var s = App.settings();
      App.store.set('timesOfficial', { iso: App.isoOf(new Date()), city: s.city.n, t: t });
      out.times = true;
    }
    var today = App.hijriToday();
    var rows = App.hijriRows();
    var needY = today[0], needM = today[1] + 1;
    if (needM > 12) { needM = 1; needY++; }
    /* لو الشهر الجاي معلن رسميًا خلاص مفيش حاجة نعملها — غير كده بنستبدل التقديري */
    var cur = null;
    for (var ri2 = 0; ri2 < rows.length; ri2++) {
      if (rows[ri2].h[0] === needY && rows[ri2].h[1] === needM) cur = rows[ri2];
    }
    if (cur && cur.s === 'iftar') {
      out.msg = 'الشهر الجاي معلن بالفعل من الدار';
      cb(out); return;
    }
    App.netGet(App.IFTA_URLS.news, function (news) {
      var found = App.findAnnouncement(news, needY, needM);
      if (!found) { out.msg = 'مفيش إعلان جديد للشهر الجاي'; cb(out); return; }
      App.netGet(found.url, function (art) {
        var pub = App.parsePubDate(art);
        var ann = App.parseAnnouncementDay(art);
        if (!pub || !ann) { out.msg = 'الإعلان موجود بس مش قادر أقرا التاريخ منه'; cb(out); return; }
        /* التحقق: الغرة بعد البيان بيوم أو يومين، وإلا منحفظش حاجة */
        var cands = [];
        for (var yy = pub.getFullYear() - 1; yy <= pub.getFullYear() + 1; yy++) {
          var c = new Date(yy, ann.mon - 1, ann.day);
          var gap = Math.round((c - pub) / 86400000);
          if (gap >= 1 && gap <= 2) cands.push(c);
        }
        if (!cands.length) { out.msg = 'تاريخ البيان مش متسق، مش هحفظه'; cb(out); return; }
        var g = App.isoOf(cands[0]);
        var ovr = App.store.get('hijriOvr') || [];
        ovr = ovr.filter(function (x) { return !(x.h[0] === needY && x.h[1] === needM); });
        ovr.push({ h: [needY, needM], g: g, s: 'iftar', a: App.isoOf(pub) });
        App.store.set('hijriOvr', ovr);
        out.month = { y: needY, m: needM, g: g };
        out.msg = 'نزلت غرة ' + App.HJ_MONTHS[needM - 1] + ' من إعلان دار الإفتاء';
        cb(out);
      });
    });
  });
};
