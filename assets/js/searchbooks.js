/* ===== مسلم — البحث الشامل في كتب الحديث والتفسير (على الجهاز) ===== */
App.SEARCH_BOOKS = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik',
                    'ahmed', 'darimi', 'riyad', 'arbain', 'tafsir_ibnkathir'];

App.searchBooks = function (res, qw, done) {
  var idx = 0, total = 0, MAX = 120;
  function match(t) {
    return App.matchVerse(App.norm(t), App.normNoMark(t), App.normH(t), qw);
  }
  function next() {
    if (idx >= App.SEARCH_BOOKS.length || total >= MAX) { done(); return; }
    var slug = App.SEARCH_BOOKS[idx++];
    App.load('data/books/' + slug + '.json', function (b) {
      var hits = 0;
      if (b.hadiths) {
        for (var i = 0; i < b.hadiths.length && hits < 4 && total < MAX; i++) {
          var h = b.hadiths[i], txt = h[2] || '';
          if (match(txt)) {
            hits++; total++;
            (function (sl, num, book, snip) {
              res.push({
                t: 'حديث — ' + (b.title || sl),
                s: (book || '') + ' · حديث ' + App.num(String(num)) + ' · ' + snip,
                go: function () { App.go('book', { slug: sl }); }
              });
            })(slug, h[0], h[1], (txt || '').slice(0, 40));
          }
        }
      }
      if (b.chapters) {
        for (var c = 0; c < b.chapters.length && hits < 4 && total < MAX; c++) {
          var ps = b.chapters[c].ps || [];
          for (var p = 0; p < ps.length && hits < 4 && total < MAX; p++) {
            if (match(ps[p])) {
              hits++; total++;
              (function (sl, ci, ct, snip) {
                res.push({
                  t: (b.title || sl) + ' — ' + (ct || ''),
                  s: 'باب ' + App.num(String(ci + 1)) + ' · ' + snip,
                  go: function () { App.go('bookRead', { slug: sl, ch: ci }); }
                });
              })(slug, c, b.chapters[c].t, (ps[p] || '').slice(0, 40));
            }
          }
        }
      }
      next();
    }, function () { next(); });
  }
  next();
};
