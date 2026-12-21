/* ===== مسلم — ركن الأسئلة الدينية ===== */
App.quizState = { cat: null, idx: 0, score: 0, answered: false, picked: -1 };

App.screens.quiz = function (v, p) {
  App.title('أسئلة دينية', 'اختبر معلوماتك');
  App.load('data/quiz.json', function (d) {
    var cats = d.categories || [];
    var qs = d.questions || [];
    var st = App.quizState;

    if (!st.cat) {
      var card = App.el('div', 'card');
      card.innerHTML = '<div style="font-size:var(--fs-m);color:var(--gold2);font-weight:600">اختبر معلوماتك</div>' +
        '<div class="muted" style="margin-top:6px;line-height:1.9">أسئلة بأربعة اختيارات، ومع كل إجابة مصدرها. ' +
        'الإجابة الصحيحة تُضاء بالأخضر، والخاطئة بالأحمر ثم تُضاء الصحيحة.</div>';
      v.appendChild(card);
      v.appendChild(App.el('div', 'section-title', 'اختر القسم'));
      var list = App.el('div', App.listClass());
      v.appendChild(list);
      for (var i = 0; i < cats.length; i++) {
        (function (c) {
          var n = 0;
          for (var k = 0; k < qs.length; k++) if (qs[k].cat === c.id) n++;
          list.appendChild(App.itemRow(c.title, App.num(String(n)) + ' سؤالًا', function () {
            App.quizState = { cat: c.id, idx: 0, score: 0, answered: false, picked: -1 };
            App.render();
          }, { icon: App.IC.star, img: App.coverURI ? App.coverURI(c.title, '', 'dua' + c.title, 'book', 'thumb') : null }));
        })(cats[i]);
      }
      if (!cats.length) v.appendChild(App.el('div', 'empty', 'لا توجد أسئلة بعد'));
      v.appendChild(App.srcNote((d.meta && d.meta.source) || 'الأسئلة والأجوبة من مصادر موثّقة، والمصدر مذكور مع كل إجابة.'));
      return;
    }

    var pool = [];
    for (var j = 0; j < qs.length; j++) if (qs[j].cat === st.cat) pool.push(qs[j]);
    var catTitle = '';
    for (var c2 = 0; c2 < cats.length; c2++) if (cats[c2].id === st.cat) catTitle = cats[c2].title;

    var head = App.el('div', 'card');
    head.innerHTML = '<div class="row"><div class="grow"><div class="gold" style="font-weight:700">' + App.esc(catTitle) + '</div>' +
      '<div class="muted" style="margin-top:4px">سؤال ' + App.num(String(Math.min(st.idx + 1, pool.length))) + ' من ' + App.num(String(pool.length)) + '</div></div>' +
      '<div class="gold" style="font-size:var(--fs-l);font-weight:700">' + App.num(String(st.score)) + '</div></div>';
    v.appendChild(head);

    var q = pool[st.idx];
    if (!q) {
      var done = App.el('div', 'card');
      done.innerHTML = '<div style="font-weight:700;font-size:var(--fs-m)">خلصت القسم ✓</div>' +
        '<div class="muted" style="margin-top:6px">نتيجتك: ' + App.num(String(st.score)) + ' من ' + App.num(String(pool.length)) + '</div>';
      v.appendChild(done);
      var again = App.el('button', 'btn solid', 'ابدأ من جديد');
      again.onclick = function () { App.quizState = { cat: null, idx: 0, score: 0, answered: false, picked: -1 }; App.render(); };
      v.appendChild(again);
      return;
    }

    var qc = App.el('div', 'card');
    var qt = App.el('div', '');
    qt.style.cssText = 'font-size:var(--fs-m);line-height:1.9;font-weight:600';
    qt.textContent = q.q;
    qc.appendChild(qt);
    v.appendChild(qc);

    var opts = App.el('div', App.listClass());
    v.appendChild(opts);
    for (var o = 0; o < q.options.length; o++) {
      (function (o) {
        var isRight = (o === q.answer);
        var picked = (st.picked === o);
        var row = App.el('div', 'item');
        var color = '';
        if (st.answered) {
          if (isRight) color = 'background:rgba(96,180,140,.22);border-color:rgba(96,180,140,.6)';
          else if (picked) color = 'background:rgba(200,80,80,.20);border-color:rgba(200,80,80,.6)';
        }
        row.style.cssText = color;
        row.innerHTML = '<div class="num">' + App.num(String(o + 1)) + '</div><div class="grow"><div class="t" style="white-space:normal">' +
          App.esc(q.options[o]) + '</div></div>';
        row.onclick = function () {
          if (App.quizState.answered) return;
          App.quizState.answered = true;
          App.quizState.picked = o;
          if (isRight) App.quizState.score++;
          App.render();
        };
        opts.appendChild(row);
      })(o);
    }

    if (st.answered) {
      var ex = App.el('div', 'card');
      ex.innerHTML = '<div class="gold" style="font-weight:700;font-size:var(--fs-s)">الإجابة الصحيحة: ' +
        App.esc(q.options[q.answer]) + '</div>' +
        (q.explain ? '<div class="muted" style="margin-top:8px;line-height:1.9">' + App.esc(q.explain) + '</div>' : '');
      v.appendChild(ex);
      if (q.source && q.source.name) {
        v.appendChild(App.srcNote(q.source.name + (q.source.section ? ' — ' + q.source.section : '')));
      }
      var nb = App.el('button', 'btn solid', 'السؤال اللي بعده');
      nb.style.marginTop = '10px';
      nb.onclick = function () {
        App.quizState.idx++;
        App.quizState.answered = false;
        App.quizState.picked = -1;
        App.render();
      };
      v.appendChild(nb);
    }

    var back = App.el('button', 'btn ghost', 'تغيير القسم');
    back.style.marginTop = '10px';
    back.onclick = function () { App.quizState = { cat: null, idx: 0, score: 0, answered: false, picked: -1 }; App.render(); };
    v.appendChild(back);
  }, function () { v.innerHTML = ''; App.contentMissing(v, 'ركن الأسئلة', 'data/quiz.json'); });
};
