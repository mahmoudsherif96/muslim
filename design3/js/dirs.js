/* ===== طبقة الاتجاهات: تغطي الشاشة بصورة + عنوان، وتضيف كلاس الصفحة ===== */
(function () {
  var qs = (location.search || '').replace('?', '').split('&');
  var route = 'home';
  for (var i = 0; i < qs.length; i++) {
    var kv = qs[i].split('=');
    if (kv[0] === 's') route = decodeURIComponent(kv[1] || 'home');
  }
  document.body.classList.add('route-' + route);

  var covers = window.DIR_COVERS || {};
  var img = covers[route];
  if (!img) return;

  function build() {
    var view = document.getElementById('view');
    if (!view || view.querySelector('.cover')) return;
    var t = document.getElementById('tb-title');
    var s = document.getElementById('tb-sub');
    var el = document.createElement('div');
    el.className = 'cover';
    var im = document.createElement('div');
    im.className = 'cv-img';
    im.style.backgroundImage = 'url(' + img + ')';
    var tx = document.createElement('div');
    tx.className = 'cv-txt';
    var k = document.createElement('div');
    k.className = 'cv-k';
    k.textContent = s ? s.textContent : '';
    var tt = document.createElement('div');
    tt.className = 'cv-t';
    tt.textContent = t ? t.textContent : '';
    tx.appendChild(k);
    tx.appendChild(tt);
    el.appendChild(im);
    el.appendChild(tx);
    view.insertBefore(el, view.firstChild);
    document.body.classList.add('has-cover');
  }
  setTimeout(build, 1100);
})();
