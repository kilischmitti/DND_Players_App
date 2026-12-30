/* Druckversion: baut den Charakterbogen als PDF (A4). Die Werte liefert printData() in js/app.js, gezeichnet wird mit jsPDF.
   Kein window.print(): Das bleibt in der vom iPad-Home-Bildschirm gestarteten App je nach iPadOS-Version ohne Wirkung. */
(function (root) {
  'use strict';
  var W = 210, H = 297, M = 12, INK = [28, 28, 34], GREY = [105, 105, 112], GOLD = [150, 108, 38], PALE = [246, 243, 236], LINE = [196, 190, 178];
  var opt = { feats: true, list: true, texts: 'alle', inv: true, bio: true, notes: false, now: false };
  var loading = null;
  function lib() {
    if (root.jspdf) return Promise.resolve();
    return loading || (loading = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'js/vendor/jspdf.umd.min.js'; s.onload = ok; s.onerror = function () { loading = null; s.remove(); no(new Error('Baustein nicht geladen')); }; document.head.appendChild(s); }));
  }
  /* Die eingebauten PDF-Schriften kennen nur westeuropäische Zeichen */
  var EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  function T(s) {
    return String(s === null || s === undefined ? '' : s).replace(/\r/g, '').replace(/\u2212/g, '\u2013').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[≥]/g, 'ab ').replace(/≤/g, 'bis ').replace(/→/g, '>').replace(/(\dW\d+)-(\d)/g, '$1\u2013$2').replace(/\t/g, ' ')
      .replace(/[^\n\x20-\x7e\xa1-\xff]/g, function (c) { if (EXTRA.indexOf(c) >= 0) return c; var b = c.normalize('NFD').charAt(0); return /[\x20-\x7e]/.test(b) ? b : ''; });
  }
  /* Bild verkleinern und als JPEG einbetten; ohne Bild geht es einfach weiter */
  function image(src) {
    return new Promise(function (ok) {
      if (!src) { ok(null); return; }
      var im = new Image(), t = setTimeout(function () { ok(null); }, 6000);
      im.onload = function () {
        clearTimeout(t);
        try { var k = Math.min(1, 700 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); ok({ d: c.toDataURL('image/jpeg', 0.85), w: c.width, h: c.height }); } catch (e) { ok(null); }
      };
      im.onerror = function () { clearTimeout(t); ok(null); }; im.src = src;
    });
  }

  function draw(d, o, pics) {
    var doc = new root.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), F;
    doc.setProperties({ title: T(d.name) + ', Charakterbogen', creator: 'Heldenschmiede' });
    function font(size, style, col, fam) { doc.setFont(fam || 'helvetica', style || 'normal'); doc.setFontSize(size); doc.setTextColor.apply(doc, col || INK); }
    function lh(size) { return size * 0.3528 * 1.22; }
    function put(s, x, y, a) { s = T(s); if (s) doc.text(s, x, y, a ? { align: a } : undefined); }
    function wrap(s, w) { return doc.splitTextToSize(T(s), w); }
    /* Schrift so weit verkleinern, bis der Text in die Breite passt */
    function fit(s, x, y, w, size, style, col, a, fam) { s = T(s); font(size, style, col, fam); while (size > 5.5 && doc.getTextWidth(s) > w) { size -= 0.25; doc.setFontSize(size); } put(s, x, y, a); }
    function box(x, y, w, h, fill) { doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.25); if (fill) { doc.setFillColor.apply(doc, PALE); doc.roundedRect(x, y, w, h, 1.4, 1.4, 'FD'); } else doc.roundedRect(x, y, w, h, 1.4, 1.4, 'S'); }
    function rule(x, y, w, col) { doc.setDrawColor.apply(doc, col || LINE); doc.setLineWidth(col ? 0.4 : 0.2); doc.line(x, y, x + w, y); }
    function tick(x, y, s, on) { doc.setDrawColor.apply(doc, INK); doc.setLineWidth(0.25); doc.rect(x, y, s, s, 'S'); if (on) { doc.line(x, y, x + s, y + s); doc.line(x + s, y, x, y + s); } }
    function dot(x, y, n) { doc.setDrawColor.apply(doc, INK); doc.setFillColor.apply(doc, INK); doc.setLineWidth(0.25); doc.circle(x, y, 1, n ? 'FD' : 'S'); if (n === 2) doc.circle(x, y, 1.7, 'S'); }

    /* Textfluss über Spalten und Seiten */
    function flow(cols, y, rest) { F = { cols: cols, rest: rest || cols, i: 0, y: y, top: y, end: H - 15 }; at(); }
    function at() { F.x = F.cols[F.i][0]; F.w = F.cols[F.i][1]; }
    function next() { if (++F.i >= F.cols.length) { doc.addPage(); F.cols = F.rest; F.i = 0; F.top = M + 2; } F.y = F.top; at(); }
    function need(h) { if (F.y + h > F.end && F.y > F.top) next(); }
    function head(s, more) { if (F.y > F.top) F.y += 3; need(9 + (more || 6)); font(12.5, 'bold', GOLD, 'times'); put(s, F.x, F.y + 4); rule(F.x, F.y + 5.6, F.w, GOLD); F.y += 8.6; }
    function sub(s, more) { if (F.y > F.top) F.y += 1.6; need(5 + (more || 5)); font(9.5, 'bold'); var l = wrap(s, F.w); l.forEach(function (t) { put(t, F.x, F.y + 3.2); F.y += 4.2; }); F.y += 0.4; }
    function text(s, size, style, col, ind) {
      size = size || 8.6; ind = ind || 0;
      T(s).split('\n').forEach(function (p) {
        if (!p.trim()) { F.y += 1.4; return; }
        font(size, style, col); var bul = /^\s*[•\-–]\s+/.test(p), i2 = bul ? 2.6 : 0; if (bul) p = p.replace(/^\s*[•\-–]\s+/, '');
        wrap(p, F.w - ind - i2).forEach(function (t, i) { need(lh(size)); font(size, style, col); if (bul && !i) put('•', F.x + ind, F.y + size * 0.3); put(t, F.x + ind + i2, F.y + size * 0.3); F.y += lh(size); });
      });
    }
    function pair(l, v) { if (v === '' || v === null || v === undefined) return; font(8.6, 'bold'); var lw = doc.getTextWidth(T(l) + '  '); font(8.6); var ls = wrap(v, F.w - lw); need(lh(8.6) * Math.min(3, ls.length)); ls.forEach(function (t, i) { need(lh(8.6)); if (!i) { font(8.6, 'bold'); put(l, F.x, F.y + 2.7); } font(8.6); put(t, F.x + lw, F.y + 2.7); F.y += lh(8.6); }); F.y += 0.5; }
    /* Tabelle: cols [Titel, Anteil], Zellen Text oder {tick:bool}; Kopfzeile wiederholt sich nach dem Umbruch */
    function table(cols, rows, size) {
      size = size || 8.4; var sum = cols.reduce(function (n, c) { return n + c[1]; }, 0);
      function top() { var x = F.x; font(6.8, 'normal', GREY); cols.forEach(function (c) { put(c[0], x + 0.6, F.y + 2.4); x += c[1] / sum * F.w; }); rule(F.x, F.y + 3.6, F.w); F.y += 4; }
      need(12); top();
      rows.forEach(function (r) {
        var cells = r.map(function (c, i) { font(size, i === (r.bold || 0) ? 'bold' : 'normal'); return typeof c === 'object' ? c : wrap(c, cols[i][1] / sum * F.w - 1.6); });
        var n = Math.max.apply(null, cells.map(function (c) { return c.length || 1; })), hh = n * lh(size) + 1.5;
        if (F.y + hh > F.end) { next(); top(); }
        var x = F.x; cells.forEach(function (c, i) { if (c.tick !== undefined) tick(x + 0.8, F.y + 0.9, 2.5, c.tick); else { font(size, i === (r.bold || 0) ? 'bold' : 'normal'); c.forEach(function (t, k) { put(t, x + 0.6, F.y + size * 0.36 + k * lh(size)); }); } x += cols[i][1] / sum * F.w; });
        F.y += hh; rule(F.x, F.y - 0.3, F.w);
      });
      F.y += 1.5;
    }
    /* Kästchen zum Abstreichen; große Vorräte als Schreiblinie */
    function boxes(name, max, used, note) {
      var s = 3.2, per = s + 1.1, room = F.w * 0.5, n = Math.floor(room / per), rows = max > 20 ? 1 : Math.ceil(max / n), hh = Math.max(5, rows * per + 0.6);
      need(hh); fit(name, F.x, F.y + 3, F.w * 0.48, 8.6, 'normal');
      var x0 = F.x + F.w * 0.5;
      if (max > 20) { rule(x0, F.y + 3.6, 16); if (used) { font(8.6); put(String(max - used), x0 + 2, F.y + 3); } font(8.6); put('von ' + max, x0 + 18, F.y + 3); }
      else for (var i = 0; i < max; i++) tick(x0 + (i % n) * per, F.y + 0.4 + Math.floor(i / n) * per, s, i < used);
      F.y += hh; if (note) { font(6.6, 'normal', GREY); put(note, F.x, F.y + 1.2); F.y += 2.8; }
    }
    function page(title) { doc.addPage(); font(17, 'bold', INK, 'times'); put(title, M, M + 5); rule(M, M + 8, W - 2 * M, GOLD); return M + 12; }
    var two = [[M, 90], [108, 90]], one = [[M, W - 2 * M]];

    /* ---------- Seite 1: Werte ---------- */
    var y = M, tw = W - 2 * M;
    if (pics.portrait) { var p = pics.portrait, ph = 27, pw = Math.min(27, ph * p.w / p.h); ph = pw * p.h / p.w; doc.addImage(p.d, 'JPEG', W - M - pw, y, pw, ph); doc.setDrawColor.apply(doc, LINE); doc.rect(W - M - pw, y, pw, ph, 'S'); tw -= pw + 5; }
    fit(d.name, M, y + 8, tw, 25, 'bold', INK, null, 'times');
    fit(d.line, M, y + 15, tw, 11.5, 'normal', INK);
    fit(d.line2, M, y + 20.5, tw, 9, 'normal', GREY);
    rule(M, y + 24, tw, GOLD); y += 30;
    var n = d.vitals.length, gw = 2, bw = (W - 2 * M - gw * (n - 1)) / n;
    d.vitals.forEach(function (v, i) { var x = M + i * (bw + gw); box(x, y, bw, 16, true); fit(v[1], x + bw / 2, y + 8.2, bw - 2, 16, 'bold', INK, 'center', 'times'); fit(v[0], x + bw / 2, y + 12.8, bw - 2, 7, 'normal', GREY, 'center'); });
    y += 18;
    if (d.acNote) { fit(d.acNote, M, y + 2, W - 2 * M, 7.6, 'normal', GREY); y += 4.5; }
    var hw = [30, 52, 30, 34, 32], x = M, now = o.now;
    [['TP Maximum', String(d.hpMax)], ['TP aktuell', now ? String(d.hp) : ''], ['Temporäre TP', now && d.temp ? String(d.temp) : ''], ['Trefferwürfel (' + d.hdMax + 'W' + d.hitDie + ')', now ? String(d.hd) : ''], ['Todesrettungswürfe', null]].forEach(function (b, i) {
      box(x, y, hw[i], 17); fit(b[0], x + 2, y + 3.4, hw[i] - 4, 7, 'normal', GREY);
      if (b[1] === null) { ['Erfolge', 'Fehlschläge'].forEach(function (t, k) { font(7); put(t, x + 2, y + 9 + k * 5); for (var q = 0; q < 3; q++) tick(x + 17.5 + q * 4.4, y + 6.4 + k * 5, 3, now && q < d.death[k]); }); }
      else fit(b[1], x + hw[i] / 2, y + 12.6, hw[i] - 4, 19, 'bold', INK, 'center', 'times');
      x += hw[i] + 2;
    });
    y += 21; var y1 = y, lw = 66;
    d.abil.forEach(function (a) {
      var hh = Math.max(15, 2.6 + a.rows.length * 4.15 + 0.8); box(M, y, lw, hh); doc.setFillColor.apply(doc, PALE); doc.roundedRect(M, y, 17, hh, 1.4, 1.4, 'FD');
      fit(a.name, M + 8.5, y + 3.6, 15.5, 7, 'bold', GOLD, 'center'); fit(a.mod, M + 8.5, y + 10, 15, 16, 'bold', INK, 'center', 'times'); font(7.5, 'normal', GREY); put(String(a.val), M + 8.5, y + 13.4, 'center');
      a.rows.forEach(function (r, i) { var ry = y + 5 + i * 4.15; if (r.on !== null) dot(M + 20, ry - 1.1, r.on); fit(r.name, M + 23, ry, lw - 33, r.small ? 7 : 8.2, r.save ? 'bold' : 'normal', r.small ? GREY : INK); font(8.2, 'bold'); put(r.v, M + lw - 2, ry, 'right'); });
      y += hh + 1.6;
    });
    font(6.6, 'normal', GREY); put('Gefüllter Punkt: geübt, mit Ring: Expertise. Fett: Rettungswurf.', M, y + 1.6);
    flow([[M + lw + 5, W - 2 * M - lw - 5]], y1, two);
    if (d.weapons.length) { head('Angriffe'); table([['Name', 33], ['Angriff', 12], ['Schaden', 27], ['Reichweite, Hinweis', 40]], d.weapons, 8.2); }
    if (d.slots.length) { head('Zauberplätze'); d.slots.forEach(function (s) { boxes(s.pact ? 'Paktplätze Grad ' + s.l : 'Grad ' + s.l, s.max, now ? s.used : 0); }); }
    if (d.res.length) { head('Aufladungen'); d.res.forEach(function (r) { boxes(r.name + (r.reset ? ' (' + r.reset + ')' : ''), r.max, now ? r.used : 0); }); }
    if (now && d.conds.length) { head('Zustände'); text(d.conds.join(', ')); }
    if (d.prof.length) head('Übung und Sprachen'); d.prof.forEach(function (q) { pair(q[0], q[1]); });
    d.comps.forEach(function (c) {
      head('Begleiter: ' + c.name, 30); if (c.kind) text(c.kind, 8.6, 'normal', GREY);
      need(12); var bx = F.x, w4 = (F.w - 6) / 4; [['TP (max. ' + c.hpMax + ')', now ? String(c.hp) : ''], ['Rüstungsklasse', c.ac], ['Bewegung', c.speed], ['Passive Wahrn.', c.pp]].forEach(function (b, i) { box(bx + i * (w4 + 2), F.y, w4, 11, i > 0); fit(b[0], bx + i * (w4 + 2) + w4 / 2, F.y + 3, w4 - 1.5, 6.4, 'normal', GREY, 'center'); fit(b[1] || (i ? '–' : ''), bx + i * (w4 + 2) + w4 / 2, F.y + 8.6, w4 - 2, 11, 'bold', INK, 'center'); }); F.y += 13;
      text(c.mods, 8.4); F.y += 0.6; if (c.facts.length) text(c.facts.map(function (q) { return q[0] + ': ' + q[1]; }).join('. ') + '.', 8.4); F.y += 0.6;
      if (c.rolls.length) table([['Wurf', 40], ['Bonus', 14], ['Schaden', 40]], c.rolls, 8.2);
      if (c.note) text(c.note, 8);
    });

    if (F.end - F.y > 26) { head('Notizen'); F.y -= 1; while (F.y + 7 < F.end) { F.y += 7; rule(F.x, F.y, F.w); } }

    /* ---------- Merkmale ---------- */
    if (o.feats && d.feats.length) {
      flow(two, page('Merkmale'));
      d.feats.forEach(function (g) { head(g.group, 12); g.items.forEach(function (it) { sub(it.name, 8); if (it.info) text(it.info, 7.4, 'italic', GREY); if (it.text) text(it.text, 8.4); if (it.opts) text(it.opts, 8); F.y += 0.8; }); });
    }
    /* ---------- Zauber ---------- */
    var texts = d.spells.filter(function (s) { return o.texts === 'alle' || (o.texts === 'vor' && s.prep); });
    if (d.spells.length && (o.list || (texts.length && o.texts !== 'keine'))) {
      flow(one, page('Zauber')); if (d.magic) { text(d.magic, 10); F.y += 2; }
      if (o.list) {
        d.spells.reduce(function (a, s) { if (!a.length || a[a.length - 1].l !== s.l) a.push({ l: s.l, s: [] }); a[a.length - 1].s.push(s); return a; }, []).forEach(function (g) {
          head(g.l ? 'Grad ' + g.l : 'Zaubertricks', 12);
          table([[g.l ? 'Vorb.' : '', 9], ['Zauber', 47], ['Zeitaufwand', 27], ['Reichweite', 28], ['Wirkungsdauer', 32], ['Wurf', 43]], g.s.map(function (s) { var r = [g.l ? { tick: s.prep } : '', s.name + (s.conc ? ' (K)' : '') + (s.rit ? ' (R)' : ''), s.time, s.range, s.dur, s.roll]; r.bold = 1; return r; }), 8.2);
        });
        font(7, 'normal', GREY); need(4); put('K: Konzentration, R: Ritual. Würfel gelten für den niedrigsten Grad.', F.x, F.y + 2);
      }
      if (o.texts !== 'keine' && texts.length) {
        flow(two, o.list ? page('Zauberbeschreibungen') : F.y);
        texts.forEach(function (s) { sub(s.name, 14); text(s.facts, 7.4, 'italic', GREY); text(s.text, 8.3); if (s.higher) text((s.l ? 'Auf höheren Graden: ' : 'Skalierung: ') + s.higher, 8.3); if (s.house) text('Hausregel oder Hinweis: ' + s.house, 8.3, 'bold'); F.y += 1.4; });
      }
    }
    /* ---------- Inventar ---------- */
    if (o.inv) {
      y = page('Inventar'); var cw = (W - 2 * M - 8) / 5;
      d.coins.forEach(function (c, i) { var cx = M + i * (cw + 2); box(cx, y, cw, 12); fit(c[0], cx + 2, y + 3.2, cw - 4, 7, 'normal', GREY); fit(String(c[1]), cx + cw / 2, y + 9.6, cw - 4, 13, 'bold', INK, 'center', 'times'); });
      flow(one, y + 15); text(d.load, 8.6); flow(two, F.y + 2);
      d.inv.forEach(function (g) {
        head(g.name); g.items.forEach(function (it) {
          var ind = it.sub ? 4 : 0; font(8.6); var ls = wrap(it.name, F.w - ind - 9 - 15); need(ls.length * lh(8.6) + 1);
          font(8.6, 'bold'); put(it.qty, F.x + ind + 7.6, F.y + 2.8, 'right'); font(8.6); ls.forEach(function (t, i) { put(t, F.x + ind + 9, F.y + 2.8 + i * lh(8.6)); });
          font(7.6, 'normal', GREY); put(it.kg, F.x + F.w, F.y + 2.8, 'right'); F.y += ls.length * lh(8.6) + 0.5; if (it.note) { text(it.note, 7.2, 'normal', GREY, ind + 9); F.y += 0.5; }
        });
      });
      F.y += 3; for (var e = 0; e < 8 && F.y + 7 < F.end; e++) { F.y += 7; rule(F.x, F.y, F.w); }
    }
    /* ---------- Charakter ---------- */
    if (o.bio && d.hasBio) {
      flow(two, page('Charakter')); if (d.facts.length) { head('Persönliches'); d.facts.forEach(function (q) { pair(q[0], q[1]); }); }
      if (pics.group) { var gp = pics.group, gh = Math.min(70, F.w * gp.h / gp.w), g2 = gh * gp.w / gp.h; F.y += 2; need(gh + 3); doc.addImage(gp.d, 'JPEG', F.x, F.y, g2, gh); F.y += gh + 3; }
      d.story.forEach(function (q) { head(q[0]); text(q[1], 8.8); });
    }
    /* ---------- Notizen ---------- */
    if (o.notes) {
      flow(one, page('Notizen')); d.notes.forEach(function (q) { sub(q.title); text(q.body, 9); F.y += 2; });
      F.y += 4; while (F.y + 8 < F.end) { F.y += 8; rule(F.x, F.y, F.w); }
    }
    var total = doc.getNumberOfPages();
    for (var i = 1; i <= total; i++) { doc.setPage(i); font(7, 'normal', GREY); put(d.name + ', Stufe ' + d.level + ', Stand ' + new Date().toLocaleDateString('de-DE'), M, H - 7); put('Seite ' + i + ' von ' + total, W - M, H - 7, 'right'); }
    return doc;
  }

  function make(data, o) {
    var d = data(o.now);
    return lib().then(function () { return Promise.all([image(d.portrait), image(o.bio ? d.group : '')]); }).then(function (p) { return { doc: draw(d, o, { portrait: p[0], group: p[1] }), name: (d.name || 'Held').replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, '-').replace(/^-+|-+$/g, '') + '-Charakterbogen.pdf' }; });
  }

  function show(A) {
    var h = A.h, box = h('div', { class: 'druck' }), m = A.modal('Charakterbogen drucken', box), touch = /iPad|iPhone|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), url = '';
    function chk(key, label, note) { return h('label', { class: 'sw druckrow' }, [h('input', { type: 'checkbox', checked: opt[key], onchange: function (e) { opt[key] = e.target.checked; } }), h('span', {}, [label, note ? h('small', { class: 'muted', text: note }) : null])]); }
    function form() {
      box.textContent = '';
      [h('p', { class: 'muted small', text: 'Erstellt ein PDF in A4 mit hellem Hintergrund. Die erste Seite mit allen Werten ist immer dabei.' }),
        chk('feats', 'Merkmale'), A.spells ? chk('list', 'Zauberliste') : null,
        A.spells ? h('label', { class: 'bf druckrow' }, [h('span', { class: 'muted small', text: 'Zauberbeschreibungen' }), h('select', { 'aria-label': 'Zauberbeschreibungen', onchange: function (e) { opt.texts = e.target.value; } }, [['alle', 'Alle Zauber'], ['vor', 'Nur Zaubertricks und vorbereitete Zauber'], ['keine', 'Weglassen']].map(function (x) { return h('option', { value: x[0], selected: opt.texts === x[0], text: x[1] }); }))]) : null,
        chk('inv', 'Inventar'), chk('bio', 'Charakter und Geschichte'), chk('notes', 'Notizen', 'mit linierter Seite zum Mitschreiben'),
        chk('now', 'Aktuellen Spielstand eintragen', 'TP, verbrauchte Zauberplätze und Aufladungen. Sonst bleiben die Felder zum Ausfüllen leer.'),
        h('div', { class: 'btnrow', style: 'margin-top:14px' }, [h('button', { class: 'btn brass', id: 'druckGo', text: 'PDF erstellen', onclick: go }), h('button', { class: 'btn ghost', text: 'Schließen', onclick: function () { m.close(); } })])
      ].forEach(function (x) { if (x) box.appendChild(x); });
    }
    function go() {
      box.textContent = ''; box.appendChild(h('p', { role: 'status', text: 'PDF wird erstellt …' }));
      make(A.data, opt).then(function (r) {
        var blob = r.doc.output('blob'), file = null, n = r.doc.getNumberOfPages(); try { file = new File([blob], r.name, { type: 'application/pdf' }); } catch (e) { /* ältere Browser */ }
        if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
        var can = file && navigator.canShare && navigator.canShare({ files: [file] });
        /* Teilen braucht einen eigenen Fingertipp, deshalb erst jetzt die Knöpfe */
        var share = can ? h('button', { class: 'btn' + (touch ? ' brass' : ''), id: 'druckShare', text: touch ? 'Drucken oder teilen' : 'Teilen', onclick: function () { navigator.share({ files: [file], title: r.name }).catch(function (e) { if (e.name !== 'AbortError') A.toast('Teilen hat nicht geklappt. Nimm „Speichern“.'); }); } }) : null;
        var keep = h('a', { class: 'btn' + (touch && can ? '' : ' brass'), id: 'druckSave', href: url, download: r.name, text: 'Speichern' });
        var open = touch ? null : h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener', text: 'Öffnen und drucken' });
        box.textContent = '';
        [h('p', {}, [h('b', { text: r.name }), ', ' + n + (n === 1 ? ' Seite' : ' Seiten')]), h('div', { class: 'btnrow' }, touch ? [share, keep] : [open, keep, share]),
          touch && can ? h('p', { class: 'muted small', text: 'Im Teilen-Menü nach unten blättern und „Drucken“ wählen. Mit „In Dateien sichern“ behältst du das PDF.' }) : null,
          h('div', { class: 'btnrow', style: 'margin-top:14px' }, [h('button', { class: 'btn ghost', text: 'Auswahl ändern', onclick: form }), h('button', { class: 'btn ghost', text: 'Schließen', onclick: function () { m.close(); } })])].forEach(function (x) { if (x) box.appendChild(x); });
      }).catch(function (e) { form(); A.toast('Das PDF konnte nicht erstellt werden: ' + e.message); });
    }
    form();
  }
  root.WizDruck = { show: show, make: make };
})(window);
