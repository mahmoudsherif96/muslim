/* ===== مسلم — شجرة الأنبياء: عقد ووصلات، كل وصلة بمصدرها ===== */
(function () {
  var W = 88, H = 36, WW = 70, ROW = 58, CGAP = 14, SPG = 8;

  function wrap2(s) {
    s = String(s || '');
    if (s.length <= 11) return [s];
    var mid = Math.floor(s.length / 2), i = s.lastIndexOf(' ', mid + 3);
    if (i < 4) i = s.indexOf(' ', mid - 3);
    if (i < 4) return [s];
    return [s.slice(0, i), s.slice(i + 1)];
  }

  function build(d, rootIds) {
    var map = {}, all = [], i, n;
    for (i = 0; i < d.nodes.length; i++) {
      /* نسخة جديدة لكل لوحة: ممنوع أي تعديل على بيانات المصدر المشتركة */
      var o = d.nodes[i], c = {};
      for (var kk in o) if (o.hasOwnProperty(kk)) c[kk] = o[kk];
      c._hide = 0; c.grp = null;
      map[c.id] = c; all.push(c);
    }
    /* اختصار سلاسل الأجيال اللي مش أنبياء في عمود النسب (٥٠ جيل ورا بعضهم بيزنقوا الشجرة على الموبايل) */
    var trunk = [], gi = 0;
    for (i = 1; i <= 50; i++) if (map['t' + i]) trunk.push(map['t' + i]);
    var run = [];
    function flushRun() {
      if (run.length < 2) { run = []; return; }
      var first = run[0], last = run[run.length - 1];
      var g = { id: 'g' + (++gi), name: App.num(String(run.length)) + ' أجيال', grp: run.slice(),
                f: first.f, m: first.m, pr: 0, _group: 1, solid: first.solid };
      var nm = run.map(function (z) { return z.name; });
      g.sub = nm.length > 3 ? (nm.slice(0, 3).join(' · ') + ' …') : nm.join(' · ');
      all.push(g);
      map[g.id] = g;
      for (var k = 0; k < run.length; k++) run[k]._hide = 1;
      /* اللي بعد السلسلة يتعلّق بالمجموعة */
      for (var j = 0; j < all.length; j++) {
        if (all[j].f === last.id) all[j].f = g.id;
        if (all[j].m === last.id) all[j].m = g.id;
      }
      run = [];
    }
    for (i = 0; i < trunk.length; i++) {
      var t = trunk[i];
      var filler = !t.pr && !t.sp && !t.note && t.id !== 't1' && t.id !== 't50' &&
                   (trunk[i + 1] ? trunk[i + 1].f === t.id : false);
      if (filler) run.push(t);
      else flushRun();
    }
    flushRun();

    var kids = {}, wifeOf = {};
    for (i = 0; i < all.length; i++) {
      n = all[i];
      if (n._hide) continue;
      if (n.f && map[n.f]) { (kids[n.f] = kids[n.f] || []).push(n); }
      else if (n.m && map[n.m]) { (kids[n.m] = kids[n.m] || []).push(n); }
      if (n.g === 'f' && n.sp) for (var k2 = 0; k2 < n.sp.length; k2++) wifeOf[n.id] = n.sp[k2];
    }
    var roots = [];
    for (i = 0; i < all.length; i++) {
      n = all[i];
      if (n._hide || wifeOf[n.id]) continue;
      if (n.f || n.m) continue;
      if (rootIds && rootIds.indexOf(n.id) < 0) continue;
      roots.push(n);
    }
    function dep(n, guard) {
      if (n._d !== undefined) return n._d;
      guard = guard || 0;
      if (guard > 90) return 0;
      var p = (n.f && map[n.f]) || (n.m && map[n.m]) || null;
      n._d = p ? dep(p, guard + 1) + 1 : 0;
      return n._d;
    }
    for (i = 0; i < all.length; i++) dep(all[i]);
    function wivesOf(n) {
      var out = [];
      if (n.sp) for (var k = 0; k < n.sp.length; k++) {
        var w = map[n.sp[k]];
        if (w && w.g === 'f') out.push(w);
      }
      return out;
    }
    function nodeW(n) { return n._group ? 168 : (n.g === 'f' ? WW : W); }
    function unitW(n) { return nodeW(n) + wivesOf(n).length * (WW + SPG); }
    function width(n) {
      if (n._w !== undefined) return n._w;
      var uw = unitW(n), ch = kids[n.id] || [], s = 0;
      for (var k = 0; k < ch.length; k++) s += width(ch[k]) + (k ? CGAP : 0);
      n._w = Math.max(uw, s);
      return n._w;
    }
    function layout(n, x0) {
      var w = width(n), uw = unitW(n), ch = kids[n.id] || [], k;
      n._y = n._d * ROW;
      if (ch.length) {
        var cx = x0;
        for (k = 0; k < ch.length; k++) { layout(ch[k], cx); cx += width(ch[k]) + CGAP; }
        var c0 = ch[0]._x + (nodeW(ch[0]) - nodeW(n)) / 2;
        n._x = Math.max(x0, Math.min(c0, x0 + w - uw));
      } else {
        n._x = x0 + (w - uw) / 2;
      }
      var wx = n._x + nodeW(n) + SPG, ws = wivesOf(n);
      for (k = 0; k < ws.length; k++) { ws[k]._x = wx; ws[k]._y = n._y; wx += WW + SPG; }
    }
    var total = 0, x = 0;
    for (i = 0; i < roots.length; i++) {
      layout(roots[i], x);
      x += width(roots[i]) + CGAP * 2;
      total = x;
    }
    var PAD = 16;
    var TW = total - CGAP * 2 + 34 + PAD * 2, TH = 0;
    for (i = 0; i < all.length; i++) {
      n = all[i];
      if (n._hide || n._x === undefined) continue;
      n._mx = n._x + PAD;
      if (n._y + H > TH) TH = n._y + H;
    }
    return { map: map, kids: kids, roots: roots, all: all, TW: TW, TH: TH + 20, nodeW: nodeW };
  }
  App._treeBuild = build;

/* ---------- الشاشة ---------- */
function mkCanvas(d, rootIds, vh) {
  var G = App._treeBuild(d, rootIds);
  var scale = 1;
  var box = App.el('div', 'card');
  box.style.cssText = 'padding:0;overflow:auto;max-height:' + vh + ';-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;direction:ltr';
  var inner = App.el('div');
  inner.style.cssText = 'position:relative;direction:ltr';
  box.appendChild(inner);
  var wrap = App.el('div');
  wrap.style.cssText = 'position:relative';
  wrap.appendChild(box);
  var edge = App.el('div');
  edge.style.cssText = 'position:absolute;top:0;bottom:0;right:0;width:38px;pointer-events:none;' +
    'display:flex;align-items:center;justify-content:flex-end;padding-left:6px;transition:opacity .15s;' +
    'background:linear-gradient(to left,var(--card),rgba(0,0,0,0));border-radius:0 var(--r-m) var(--r-m) 0';
  edge.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" style="opacity:.55"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  wrap.appendChild(edge);
  function updEdge() {
    var more = box.scrollLeft + box.clientWidth < box.scrollWidth - 6;
    edge.style.opacity = more ? '1' : '0';
  }
  box.addEventListener('scroll', updEdge);

  function nodeSVG(n) {
    var w = G.nodeW(n), x = n._mx, y = n._y;
    var pr = !!n.pr, grp = !!n._group;
    var fill = grp ? 'transparent' : (pr ? 'var(--tint)' : 'var(--card)');
    var stroke = grp ? 'var(--line2)' : (pr ? 'var(--gold2)' : 'var(--line2)');
    var col = pr ? 'var(--gold2)' : 'var(--text)';
    var fs = n.dim ? 10 : (n.g === 'f' ? 10.5 : 12);
    var op = n.dim ? 0.62 : 1;
    var s = '<g class="tn" data-id="' + n.id + '" style="cursor:pointer;opacity:' + op + '">' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + H + '" rx="10" ' +
      'style="fill:' + fill + ';stroke:' + stroke + ';stroke-width:' + (pr ? 1.8 : 1.2) + ';' +
      (grp ? 'stroke-dasharray:3 3;' : '') + '"/>';
    if (pr) s += '<circle cx="' + (x + 8) + '" cy="' + (y + 8) + '" r="2.2" style="fill:var(--gold2)"/>';
    if (grp) {
      s += '<text x="' + (x + w / 2) + '" y="' + (y + 15) + '" text-anchor="middle" ' +
        'style="font-family:var(--font);font-size:11px;fill:var(--text)">' + App.esc(n.name) + '</text>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + 28) + '" text-anchor="middle" ' +
        'style="font-family:var(--font);font-size:8.5px;fill:var(--muted)">' +
        App.esc(String(n.sub || '').slice(0, 30)) + '</text>';
      return s + '</g>';
    }
    var lines = wrap2(n.name);
    var ty = y + (lines.length > 1 ? 15 : 22);
    for (var i = 0; i < lines.length; i++) {
      s += '<text x="' + (x + w / 2) + '" y="' + (ty + i * 13) + '" text-anchor="middle" ' +
        'style="font-family:var(--font);font-size:' + fs + 'px;fill:' + col + ';font-weight:' + (pr ? 700 : 400) + '">' +
        App.esc(lines[i]) + '</text>';
    }
    return s + '</g>';
  }

  function draw() {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(G.TW * scale) + '" height="' +
      Math.round(G.TH * scale) + '" viewBox="0 0 ' + G.TW + ' ' + G.TH + '" style="display:block">';
    var i, n, p, x1, y1, x2, y2, my, arr = G.all;
    for (i = 0; i < arr.length; i++) {
      n = arr[i];
      if (n._hide || n._mx === undefined) continue;
      p = (n.f && G.map[n.f]) || (n.m && G.map[n.m]);
      if (!p || p._mx === undefined) continue;
      x1 = p._mx + G.nodeW(p) / 2; y1 = p._y + H;
      x2 = n._mx + G.nodeW(n) / 2; y2 = n._y;
      my = y1 + Math.max(10, (y2 - y1) / 2);
      s += '<path d="M' + x1 + ' ' + y1 + ' V' + my + ' H' + x2 + ' V' + y2 + '" fill="none" ' +
        'style="stroke:var(--line2);stroke-width:1.4;' + (n.solid ? '' : 'stroke-dasharray:4 4;') + '"/>';
    }
    for (i = 0; i < arr.length; i++) {
      n = arr[i];
      if (n._hide || !n.sp || n.g === 'f' || n._mx === undefined) continue;
      for (var k = 0; k < n.sp.length; k++) {
        var w2 = G.map[n.sp[k]];
        if (!w2 || w2._mx === undefined) continue;
        var ax = n._mx, bx = w2._mx + WW;
        if (bx > ax) { var t = ax; ax = bx; bx = t; }
        s += '<line x1="' + ax + '" y1="' + (n._y + H / 2) + '" x2="' + bx + '" y2="' + (n._y + H / 2) +
          '" style="stroke:var(--gold2);stroke-width:1.2;stroke-dasharray:2 3;opacity:.75"/>';
      }
    }
    for (i = 0; i < arr.length; i++) {
      n = arr[i];
      if (n._hide || n._mx === undefined) continue;
      s += nodeSVG(n);
    }
    s += '</svg>';
    inner.innerHTML = s;
    inner.style.width = Math.round(G.TW * scale) + 'px';
    var gs = inner.querySelectorAll('g.tn');
    for (var j = 0; j < gs.length; j++) {
      gs[j].onclick = function () { tap(this.getAttribute('data-id')); };
    }
  }
  function tap(id) {
    var n = G.map[id];
    if (!n) return;
    if (n.grp) {
      var sh = App.$('sheet'), inn = sh.querySelector('.sheet-inner'), h = '';
      for (var k = 0; k < n.grp.length; k++) {
        h += '<div class="item" data-i="' + n.grp[k].id + '"><div class="grow"><div class="t">' +
          App.esc(n.grp[k].name) + '</div></div></div>';
      }
      inn.innerHTML = '<div class="section-title" style="margin-top:0">' + App.esc(n.name) +
        ' — من آدم لجدّ النبي ﷺ</div>' + h;
      sh.classList.remove('hidden');
      var it = inn.querySelectorAll('.item');
      for (var j = 0; j < it.length; j++) {
        it[j].onclick = function () {
          sh.classList.add('hidden');
          App.go('treePerson', { id: this.getAttribute('data-i') });
        };
      }
      return;
    }
    App.go('treePerson', { id: id });
  }
  function center(id) {
    var n = G.map[id];
    if (!n || n._mx === undefined) return;
    box.scrollTop = Math.max(0, (n._y - 40) * scale);
    box.scrollLeft = Math.max(0, (n._mx - box.clientWidth / 2) * scale);
  }
  draw();
  function toLeft() { box.scrollLeft = 0; }
  if (window.requestAnimationFrame) requestAnimationFrame(toLeft);
  setTimeout(toLeft, 300);
  /* للتصوير الآلي بس: ?ty=1200 يحدد موضع التمرير الرأسي */
  setTimeout(updEdge, 120);
  setTimeout(updEdge, 500);
  if (/[?&]fit=1/.test(location.search)) setTimeout(function () { fit(); updEdge(); }, 150);
  var mty = /[?&]ty=(\d+)/.exec(location.search);
  if (mty) setTimeout(function () { box.scrollTop = +mty[1]; }, 120);
  function fit() { scale = Math.max(0.25, Math.min(1, (box.clientWidth - 6) / G.TW)); draw(); box.scrollLeft = 0; updEdge(); }
  function setScale(v, ax, ay) {
    v = Math.max(0.25, Math.min(2.2, v));
    var cx = (box.scrollLeft + (ax === undefined ? box.clientWidth / 2 : ax)) / scale;
    var cy = (box.scrollTop + (ay === undefined ? box.clientHeight / 2 : ay)) / scale;
    scale = v; draw();
    box.scrollLeft = Math.max(0, cx * scale - (ax === undefined ? box.clientWidth / 2 : ax));
    box.scrollTop = Math.max(0, cy * scale - (ay === undefined ? box.clientHeight / 2 : ay));
    updEdge();
  }
  /* زوم بإصبعين على الموبايل */
  var pt = null, tmr = 0;
  box.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      var dx = e.touches[0].clientX - e.touches[1].clientX, dy = e.touches[0].clientY - e.touches[1].clientY;
      pt = { d: Math.sqrt(dx * dx + dy * dy), s: scale };
    }
  }, { passive: true });
  box.addEventListener('touchmove', function (e) {
    if (!pt || e.touches.length !== 2) return;
    var dx = e.touches[0].clientX - e.touches[1].clientX, dy = e.touches[0].clientY - e.touches[1].clientY;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (Date.now() - tmr < 110) return;
    tmr = Date.now();
    setScale(pt.s * (d / (pt.d || 1)));
  }, { passive: true });
  box.addEventListener('touchend', function () { pt = null; }, { passive: true });
  return {
    box: box, wrap: wrap, G: G, fit: fit, setScale: setScale, center: center, root: function () { return rootIds ? rootIds[0] : null; },
    zoom: function (d2) { scale = Math.max(0.3, Math.min(2.2, scale + d2)); draw(); },
    fit: fit
  };
}

App.screens.tree = function (v) {
  App.title('شجرة الأنبياء', 'من آدم إلى محمد ﷺ — عقد ووصلات');
  App.load('data/tree2.json', function (d) {
    var bar = App.el('div', 'row');
    bar.style.cssText = 'gap:8px;margin:0 0 8px;flex-wrap:wrap';
    var bIn = App.el('button', 'btn sm ghost', '+');
    var bOut = App.el('button', 'btn sm ghost', '−');
    var bFit = App.el('button', 'btn sm ghost', 'ملاءمة العرض');
    var bEnd = App.el('button', 'btn sm ghost', 'محمد ﷺ');
    var bAdam = App.el('button', 'btn sm ghost', 'آدم');
    var b100 = App.el('button', 'btn sm ghost', '١٠٠٪');
    bar.appendChild(bIn); bar.appendChild(bOut); bar.appendChild(bFit);
    bar.appendChild(bEnd); bar.appendChild(bAdam); bar.appendChild(b100);
    v.appendChild(bar);

    var lg = App.el('div', 'row');
    lg.style.cssText = 'gap:10px;flex-wrap:wrap;margin:0 0 8px;font-size:var(--fs-11);color:var(--muted)';
    lg.innerHTML =
      '<span><b style="display:inline-block;width:14px;height:2px;background:var(--line2);vertical-align:3px"></b> نسب في القرآن أو الصحيح</span>' +
      '<span><b style="display:inline-block;width:14px;height:0;border-top:2px dashed var(--line2);vertical-align:3px"></b> نسب من كتب السيرة</span>' +
      '<span><b style="display:inline-block;width:10px;height:10px;border:1.5px solid var(--gold2);border-radius:3px;background:var(--tint);vertical-align:-1px"></b> نبي</span>';
    v.appendChild(lg);

    var main = mkCanvas(d, ['t1'], '66vh');
    v.appendChild(main.wrap);
    bIn.onclick = function () { main.zoom(0.2); };
    bOut.onclick = function () { main.zoom(-0.2); };
    bFit.onclick = function () { main.fit(); };
    bAdam.onclick = function () { main.box.scrollTop = 0; main.box.scrollLeft = 0; };
    b100.onclick = function () { main.setScale(1); };
    bEnd.onclick = function () { main.center('t50'); };
    setTimeout(function () { main.box.scrollLeft = 0; main.box.scrollTop = 0; }, 60);

    var hint = App.el('div', 'muted');
    hint.style.cssText = 'font-size:var(--fs-11);margin:6px 2px 0;line-height:1.8';
    hint.innerHTML = 'اسحب لليسار عشان تشوف فروع باقي الأنبياء، ولتحت عشان تكمل النسب. دوس على أي اسم تفتح نسبه ومصادره.';
    v.appendChild(hint);

    v.appendChild(App.el('div', 'section-title', 'بيت عمران وبيت زكريا'));
    var side = mkCanvas(d, ['imran_mr', 'barakhya'], '34vh');
    v.appendChild(side.wrap);
    setTimeout(function () { side.box.scrollLeft = 0; }, 80);

    v.appendChild(App.el('div', 'section-title', 'أنبياء بدون نسب موصول'));
    var nt = App.el('div', 'card');
    nt.innerHTML = '<div class="muted" style="font-size:var(--fs-13);line-height:1.9">' +
      'دول أنبياء صحيحون، لكن المصادر المتاحة عندنا ما ذكرتش لهم نسب متصل. سِبناهم هنا بدل ما نشيلهم، ' +
      'وكل واحد مكتوب جنبه سبب عدم الوصل — ما اخترعناش وصلة ولا حطينا حد في غير مكانه.</div>';
    v.appendChild(nt);
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    for (var q = 0; q < d.detached.length; q++) {
      (function (b) {
        l.appendChild(App.itemRow(b.name, b.why, function () { App.go('treePerson', { id: b.id }); },
          { icon: App.IC.scroll }));
      })(d.detached[q]);
    }
    v.appendChild(App.srcNote(d.src + '. الوصلة المتقطّعة معناها أن النسب من كتب السيرة والأنساب، مش من القرآن أو الصحيح.'));
  });
};

/* ---------- صفحة الشخص ---------- */
App.screens.treePerson = function (v, p) {
  App.load('data/tree2.json', function (d) {
    var map = {}, kids = {}, i;
    for (i = 0; i < d.nodes.length; i++) map[d.nodes[i].id] = d.nodes[i];
    for (i = 0; i < d.nodes.length; i++) {
      var x = d.nodes[i];
      if (x.f) (kids[x.f] = kids[x.f] || []).push(x);
      else if (x.m) (kids[x.m] = kids[x.m] || []).push(x);
    }
    var n = map[(p && p.id) || 't1'];
    if (!n) { v.appendChild(App.el('div', 'empty', 'مش موجود')); return; }
    var isWife = n.g === 'f';
    App.title(n.name, n.pr ? 'نبي' : (isWife ? 'من أهل البيت والنسب' : 'من عمود النسب'));
    if (n.al) {
      var alc = App.el('div', 'muted');
      alc.style.cssText = 'font-size:var(--fs-13);margin:-4px 2px 8px';
      alc.textContent = 'يُعرف أيضًا بـ: ' + n.al;
      v.appendChild(alc);
    }

    /* سلسلة النسب لفوق */
    var chain = [], cur = n, guard = 0;
    while (cur && guard++ < 90) {
      chain.unshift(cur.name);
      cur = (cur.f && map[cur.f]) || (cur.m && map[cur.m]) || null;
    }
    if (chain.length > 1) {
      var cc = App.el('div', 'card');
      cc.style.padding = '10px 12px';
      cc.innerHTML = '<div class="muted" style="font-size:var(--fs-11);margin-bottom:4px">سلسلة النسب</div>' +
        '<div style="font-size:var(--fs-13);line-height:2">' + App.esc(chain.join(' ‹ ')) + '</div>';
      v.appendChild(cc);
    }

    if (n.note) {
      var nc = App.el('div', 'card');
      nc.style.padding = '10px 12px';
      nc.innerHTML = '<div style="font-size:var(--fs-13);line-height:1.9">' + App.esc(n.note) + '</div>';
      v.appendChild(nc);
    }

    /* علاقات */
    var l = App.el('div', App.listClass());
    v.appendChild(l);
    function rel(label, ids) {
      var arr = [];
      for (var k = 0; k < ids.length; k++) { var z = map[ids[k]]; if (z) arr.push(z); }
      if (!arr.length) return;
      var names = arr.map(function (z) { return z.name; }).join('، ');
      if (arr.length === 1) {
        l.appendChild(App.itemRow(label, names, function () { App.go('treePerson', { id: arr[0].id }); },
          { icon: App.IC.tree }));
      } else {
        l.appendChild(App.itemRow(label, names, function () {
          var sh = App.$('sheet'), inn = sh.querySelector('.sheet-inner'), h = '';
          for (var k = 0; k < arr.length; k++) {
            h += '<div class="item" data-i="' + arr[k].id + '"><div class="grow"><div class="t">' + App.esc(arr[k].name) + '</div></div></div>';
          }
          inn.innerHTML = '<div class="section-title" style="margin-top:0">' + App.esc(label) + '</div>' + h;
          sh.classList.remove('hidden');
          var it = inn.querySelectorAll('.item');
          for (var j = 0; j < it.length; j++) {
            it[j].onclick = function () {
              sh.classList.add('hidden');
              App.go('treePerson', { id: this.getAttribute('data-i') });
            };
          }
        }, { icon: App.IC.tree }));
      }
    }
    if (n.f) rel('الأب', [n.f]);
    if (n.m) rel('الأم', [n.m]);
    var wives = [];
    if (n.sp) for (var k2 = 0; k2 < n.sp.length; k2++) {
      var w = map[n.sp[k2]];
      if (w && w.g === 'f') wives.push(w.id);
    }
    rel(wives.length ? 'الزوجة' : 'الزوج', n.g === 'f' ? (n.sp || []) : wives);
    var ch = (kids[n.id] || []).map(function (z) { return z.id; });
    rel('الأبناء', ch);

    if (n.pr && n.pi) {
      var b = App.el('button', 'btn solid', 'افتح قصته كاملة');
      b.style.cssText = 'width:100%;margin:12px 0 4px';
      b.onclick = function () { App.go('prophet', { n: n.pi }); };
      v.appendChild(b);
    }
    var bt = App.el('button', 'btn ghost', 'شوفه في الشجرة');
    bt.style.cssText = 'width:100%;margin:6px 0 4px';
    bt.onclick = function () { App.go('tree'); };
    v.appendChild(bt);

    /* المصادر */
    v.appendChild(App.el('div', 'section-title', 'المصدر'));
    for (i = 0; i < n.src.length; i++) {
      (function (s) {
        var c = App.el('div', 'card');
        c.style.marginBottom = '8px';
        var h = '<div style="font-size:var(--fs-13);font-weight:700;color:var(--gold2)">' + App.esc(s.ref) + '</div>';
        if (s.t === 'q' && s.txt) {
          h += '<div style="font-family:var(--quran);font-size:var(--fs-15);line-height:2;margin-top:6px">' +
            App.esc(s.txt) + '</div>';
        }
        c.innerHTML = h;
        var row = App.el('div', 'row');
        row.style.marginTop = '8px';
        var bb = App.el('button', 'btn sm ghost', s.t === 'q' ? 'التفسير' : (s.t === 'h' ? 'افتح الحديث' : (s.t === 's' ? 'افتح السيرة' : 'القصة')));
        bb.onclick = function () {
          if (s.t === 'q') App.go('tafsirSurah', { n: s.sn });
          else if (s.t === 'h') App.go('hadithList', { slug: s.slug, ch: s.ch });
          else if (s.t === 's') App.go('bookRead', { slug: 'seerah', ch: s.ch });
          else App.go('prophet', { n: s.pn });
        };
        row.appendChild(bb);
        c.appendChild(row);
        v.appendChild(c);
      })(n.src[i]);
    }
    v.appendChild(App.srcNote('كل وصلة في الشجرة مربوطة بنص من داخل التطبيق. الوصلة المتقطّعة في الشجرة معناها أن النسب من كتب السيرة والأنساب، مش من القرآن أو الصحيح.'));
  });
};

  App._treeC = { W: W, H: H, WW: WW, ROW: ROW };
})();
