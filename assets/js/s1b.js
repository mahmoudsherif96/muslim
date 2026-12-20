/* ===== مسلم — شاشة القراءة بشكل صفحة مصحف ===== */

/* إزالة شريط القراءة عند مغادرة الشاشة */
(function () {
  var origRender = App.render;
  App.render = function () {
    var b = document.getElementById('ms-bar-old');
    if (b && App.state.route !== 'surah') b.parentNode.removeChild(b);
    origRender.apply(App, arguments);
  };
})();
