/* ===== لمسة أندرويد: ما تسيبش الضغطة تضيع لو الإصبع اتحرك شوية =====
   على أندرويد، لو الإصبع اتحرك أكتر من ~١٠ بكسل، المتصفح بيعتبر الحركة سكرول
   ومش بيبعت click خالص. المستخدم بيحس إن «الضغط مش شغال».
   الحل: على touchend، لو الحركة أقل من ١٢ بكسل والمدة أقل من ٦٠٠ مللي،
   بنبعت click مرة واحدة بنفسنا، وبنمنع الـclick الأصلي اللي بييجي بعدها
   عشان مايحصلش فتح مرتين. التمرير العادي مش بيتأثر. */
(function () {
  var sx = 0, sy = 0, st = 0, src = null, firedAt = 0, scrolled = false;
  var selfClick = false;
  function tappable(n) {
    while (n && n.nodeType === 1) {
      if (n.tagName === 'BUTTON' || n.tagName === 'A' || n.tagName === 'INPUT') return n;
      var c = ' ' + (n.className || '') + ' ';
      if (/ (item|card|tile|chip|tab|hero|row) /.test(c)) return n;
      if (typeof n.onclick === 'function') return n;
      n = n.parentNode;
    }
    return null;
  }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { src = null; return; }
    var t = e.touches[0];
    sx = t.clientX; sy = t.clientY; st = Date.now(); src = e.target; scrolled = false;
  }, { passive: true, capture: true });
  document.addEventListener('touchend', function (e) {
    var el = src; src = null;
    if (!el) { return; }
    if (scrolled) { return; }
    var t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    if (Date.now() - st > 600) { return; }
    if (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12) { return; }
    var node = tappable(el);
    if (!node) { return; }
    firedAt = Date.now();
    try {
      selfClick = true;
      node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      selfClick = false;
    } catch (err) { selfClick = false; }
  }, { passive: true, capture: true });
  /* الـclick الأصلي بعد اللمسة اللي عالجناها بنفسنا — يتلغي */
  document.addEventListener('click', function (e) {
    if (selfClick) return;                       /* ده الـclick اللي بعتناه بنفسنا */
    if (Date.now() - firedAt < 500) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  /* لو حصل تمرير فعلي أثناء اللمسة، يبقى دي مش ضغطة */
  document.addEventListener('scroll', function () { if (src) scrolled = true; }, { passive: true, capture: true });
})();
