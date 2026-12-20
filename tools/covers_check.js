/* بوابة: نص كل غلاف لازم يطابق عنوان الكتاب، ومفيش كلمة بتضيع في تقسيم السطور */
const fs = require('fs'), z = require('zlib');
const idx = JSON.parse(fs.readFileSync('assets/data/books_index.json', 'utf8'));
const src = fs.readFileSync('assets/js/covers.js', 'utf8');
const App = { cover: null };
eval(src.replace('App.covers = (function', 'var _c = (function').replace('return { svg: App.cover };', 'return { svg: App.cover };'));
const cov = (typeof _c !== 'undefined') ? _c : App.covers;

let bad = 0, ok = 0;
const rows = [];
for (const b of idx.books) {
  let svg = '';
  try { svg = cov.svg(b, 'full'); } catch (e) { rows.push([b.slug, 'THROW ' + e.message]); bad++; continue; }
  // نصوص الغلاف
  const texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
  const titleTexts = texts.join(' ');
  const norm = s => String(s).replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  const want = norm(b.title);
  const got = norm(titleTexts);
  const words = want.split(' ');
  const missing = words.filter(w => got.indexOf(w) < 0);
  if (missing.length) { rows.push([b.slug, 'MISSING: ' + missing.join(',')]); bad++; }
  else if (!svg.includes('aria-label="' + b.title.replace(/"/g, '&quot;') + '"') && !svg.includes('aria-label="')) { rows.push([b.slug, 'no aria-label']); bad++; }
  else ok++;
}
for (const r of rows) console.log('  ✗ ' + r[0] + ' — ' + r[1]);
console.log(ok + ' سليم · ' + bad + ' مشكلة · من ' + idx.books.length + ' غلاف');
process.exit(bad ? 1 : 0);
