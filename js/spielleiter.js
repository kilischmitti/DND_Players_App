/* Verbindung zum Spielleiter: schickt TP und Kampfwerte an den Kriegsrat (Battlemap). Freiwillig, nur nach Eingabe des Codes.
   Gesendet wird direkt von Gerät zu Gerät (PeerJS/WebRTC); der Vermittlungsdienst stellt nur den Kontakt her. */
(function (root) {
  'use strict';
  var A = null, KEY = 'wiz-link', L = null, peer = null, conn = null, state = 'aus', figs = null, you = null, tisch = 0, wait = null, timer = 0, sendT = 0, lastSent = '', heard = 0, tries = 0, dlg = null, wanted = false, loading = null, pets = {}, zug = null, zugDone = false;
  function read() { try { L = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { L = {}; } if (!L.dev) { var a = new Uint32Array(4); crypto.getRandomValues(a); L.dev = Array.prototype.map.call(a, function (n) { return n.toString(36); }).join(''); } L.figs = L.figs || {}; }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { /* dann eben nur bis zum Schließen */ } }
  function set(s) { if (s === state) return; state = s; A.head(); if (dlg) dlg(); }
  function pid() { var p = A.profile(); return p ? p.id : ''; }
  /* PeerJS erst laden, wenn wirklich verbunden wird */
  function lib() { if (root.Peer) return Promise.resolve(); return loading = loading || new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'js/vendor/peerjs.min.js'; s.onload = ok; s.onerror = function () { loading = null; no(); }; document.head.appendChild(s); }); }
  function post(m) { try { if (conn && conn.open) conn.send(m); } catch (e) { again(); } }
  function push(force, pick) {
    clearTimeout(sendT); sendT = 0; if (!conn || !conn.open || !A.profile()) return;
    var m = { t: 'held', dev: L.dev, fig: L.figs[pid()] || null, d: A.data() }, s = JSON.stringify(m); if (s === lastSent && !force) return; lastSent = s; if (pick) m.pick = true; post(m);
  }
  /* ---------- Angriffe und Zauber: Das Ziel wird auf dem Spielergerät mit der Battlemap gewählt ---------- */
  function ready() { return !!(wanted && conn && conn.open && you && tisch > 0); }
  function result(m) { var w = wait; wait = null; w.done(m.res, +m.n || 0, +m.kd || 0); }
  /* a: Beschreibung des Angriffs, done(res, n, kd) mit res hit, miss, kill, ab (dort abgebrochen) oder kein (kein Spielergerät) */
  function attack(a, done) {
    if (!ready()) return false; var r = new Uint32Array(2); crypto.getRandomValues(r); a.id = r[0].toString(36) + r[1].toString(36) + 'a'; a.t = 'ang';
    wait = { id: a.id, done: done, comp: a.bg || '' }; var out = Object.assign({}, a); delete out.weapon; post(out); return true;
  }
  function pet(n) { return conn && conn.open && you ? pets[n] || '' : ''; }
  function petOrder(n, stay) { post({ t: 'beg', n: n, stay: !!stay }); }
  function endTurn() { zugDone = true; post({ t: 'zugEnde' }); }
  function damage(id, v, ty) { post({ t: 'scha', id: id, v: v, ty: ty }); }
  function cancel() { if (wait) { post({ t: 'angWeg', id: wait.id }); wait = null; } }
  var NUM = { ein: 1, eins: 1, einem: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, 'zwölf': 12 }, N = '(\\d+(?:[.,]\\d+)?|' + Object.keys(NUM).join('|') + ')';
  function val(s) { return NUM[s.toLowerCase()] || +s.replace(',', '.'); }
  /* Form und Größe eines Flächenzaubers aus Reichweite und Beschreibung lesen (SRD 5.1 und 5.2.1); null, wenn nichts Eindeutiges dasteht */
  function shape(range, text) {
    var parts = [String(range || '')].concat(String(text || '').split(/[.!?]\s|\n/)), out = null;
    function hit(f, re, s, w) { var m = new RegExp(re, 'i').exec(s); if (m && val(m[1]) >= 1) { out = { f: f, s: val(m[1]) }; if (w) out.w = val(m[2]); } return !!out; }
    var U = '(?:bis zu |maximal )?';
    var tests = [
      function (s) { return hit('sphere', 'Kreatur(?:en)? im (?:Abstand|Umkreis) von ' + U + N + '(?: m\\b| Metern?) um diese[mn] Punkt', s); },
      function (s) { return hit('cone', 'Kegel(?:s)? von ' + N, s) || hit('cone', N + '[- ]Meter[- ]Kegel', s); },
      function (s) { return hit('line', N + ' Meter langen? und ' + N + ' Metern? breiten? Linie', s, true) || hit('line', 'Linie mit ' + N + ' Metern? Länge und ' + N + ' Metern? Breite', s, true); },
      function (s) { return hit('line', 'Linie von ' + N, s); },
      function (s) { return hit('cube', '(?:Würfel|Quadrat)(?:s|es)? (?:mit|von) (?:einer (?:Kanten|Seiten)länge von )?' + U + N, s) || hit('cube', 'würfelförmigen Bereichs? (?:mit|von) ' + U + N, s) || hit('cube', N + ' Meter großen?,? würfelförmigen Bereich', s); },
      function (s) { return hit('emanation', 'Ausströmung von ' + N, s) || hit('emanation', '^Selbst \\(Radius von ' + N, s); },
      function (s) { return hit('cylinder', 'Zylinder.{0,60}?Radius von ' + U + N + ' Metern', s); },
      function (s) { return hit('sphere', '(?:Kugel|Sphäre).{0,60}?Radius von ' + U + N + ' Metern', s) || hit('sphere', 'im Radius von ' + N + ' Metern um diesen Punkt', s) || hit('sphere', 'In einem Radius von ' + N + ' Metern um einen Punkt', s) || hit('sphere', 'Radius von ' + N + ' Metern, der auf einen Punkt', s); }
    ];
    for (var i = 0; i < tests.length && !out; i++) for (var j = 0; j < parts.length && !out; j++) if (!/kann nicht größer/.test(parts[j]) && (i !== tests.length - 1 || !/Licht/.test(parts[j]))) tests[i](parts[j]); /* „helles Licht in einem Radius von …“ ist keine Fläche */
    if (out && !(out.s >= 1.5 && out.s <= 90)) return null;
    return out;
  }
  function close() { var c = conn, p = peer; conn = null; peer = null; lastSent = ''; figs = null; you = null; tisch = 0; if (zug) { zug = null; zugDone = false; setTimeout(function () { A.turn(null); }, 0); } if (wait) setTimeout(function () { if (wait && !(conn && conn.open)) result({ res: 'kein' }); }, 9000); if (c) c.close(); if (p) p.destroy(); }
  function again() { close(); if (!wanted) return; tries++; clearTimeout(timer); timer = setTimeout(open, document.hidden ? 15000 : Math.min(15000, 1500 + tries * 1500)); }
  function open() {
    clearTimeout(timer); if (!wanted) return; close(); if (state !== 'nicht gefunden' && state !== 'getrennt') set('verbindet');
    lib().then(function () {
      if (!wanted || peer) return; var p = peer = new root.Peer(root.RF_PEER || {});
      p.on('open', function () {
        if (p !== peer) return; var c = conn = p.connect('kriegsrat-' + L.code.toLowerCase(), { reliable: true, metadata: { k: 'held' } });
        c.on('open', function () { if (c !== conn) return; tries = 0; heard = Date.now(); set('verbunden'); push(true); });
        c.on('data', function (m) {
          if (c !== conn || !m) return; heard = Date.now(); if (!L.at || heard - L.at > 60000) { L.at = heard; write(); }
          if (m.t === 'liste' && Array.isArray(m.figs)) { figs = m.figs.slice(0, 40); you = m.you || null; tisch = +m.tisch || 0; var fg = L.figs[pid()]; if (!you && fg && figs.some(function (f) { return f.id === fg.id && f.by; })) { delete L.figs[pid()]; write(); push(true); } if (you) { L.figs[pid()] = { id: String(you.id), name: String(you.name) }; write(); lastSent = lastSent && JSON.stringify({ t: 'held', dev: L.dev, fig: L.figs[pid()], d: A.data() }); } A.head(); if (dlg) dlg(); }
          else if (m.t === 'ini' && (m.v === null || (isFinite(m.v) && Math.abs(m.v) < 100))) { A.initiative(m.v === null ? null : Math.round(m.v)); push(true); /* Empfang bestätigen */ }
          else if (m.t === 'zust') { var nm = function (l) { return Array.isArray(l) ? l.slice(0, 20).map(function (x) { return String(x).slice(0, 24); }) : []; }; A.conditions(nm(m.add), nm(m.weg), Number.isInteger(m.ex) && m.ex >= 0 && m.ex <= 6 ? m.ex : undefined); push(true); /* Empfang bestätigen */ }
          else if (m.t === 'begs' && Array.isArray(m.l)) { pets = {}; m.l.slice(0, 12).forEach(function (q) { if (Array.isArray(q)) pets[String(q[0]).slice(0, 40)] = String(q[1]).slice(0, 12); }); A.pets(); }
          else if (m.t === 'begl' && isFinite(m.hp)) { A.petHp(String(m.n).slice(0, 40), Math.round(m.hp)); push(true); }
          else if (m.t === 'zug' && Number.isInteger(m.r)) {
            var q = { r: Math.max(0, m.r), id: String(m.id || '').slice(0, 40), d: !!m.d, w: String(m.w || '').slice(0, 40), b: Array.isArray(m.b) && isFinite(m.b[0]) && isFinite(m.b[1]) ? [Math.round(m.b[0] * 10) / 10, Math.round(m.b[1] * 10) / 10] : null };
            if (!zug || zug.id !== q.id || !q.d) zugDone = false; zug = q; A.turn(q);
          }
          else if (m.t === 'tp' && m.id && isFinite(m.v)) { /* Schaden oder Heilung vom Spielleiter: jede Kennung nur einmal, danach immer bestätigen */
            var no = '', key = String(m.id).slice(0, 30), bk = m.back ? String(m.back).slice(0, 30) : ''; L.tp = Array.isArray(L.tp) ? L.tp : [];
            if (L.tp.indexOf(key) < 0) {
              if (!you || String(you.id) !== String(m.f)) no = 'figur'; else if (bk && L.tp.indexOf(bk) < 0) L.tp.push(bk); /* kam nie an: dann auch nicht mehr annehmen */
              else no = A.hitPoints(Math.max(-999, Math.min(999, Math.round(m.v))), String(m.ty || '').slice(0, 40), String(m.w || '').slice(0, 40), key, bk) || '';
              if (!no) { L.tp.push(key); L.tp = L.tp.slice(-40); write(); }
            }
            push(true); post({ t: 'tpOk', id: key, no: no });
          }
          else if (m.t === 'begt') A.toast(String(m.s || '').slice(0, 120));
          else if (m.t === 'tot') A.killed(String(m.n || 'Gegner').slice(0, 40));
          else if (m.t === 'erg') { if (wait && m.id === wait.id) { if (m.why === 'figur') A.toast('Auf der Karte steht keine Figur namens ' + (wait.comp || 'deines Begleiters') + '.'); result(m); } }
          else if (m.t === 'frei') { delete L.figs[pid()]; you = null; write(); push(true); A.head(); if (dlg) dlg(); }
        });
        var gone = function () { if (c === conn) { set('getrennt'); again(); } }; c.on('close', gone); c.on('error', gone);
        c.on('iceStateChanged', function (s) { if (s === 'failed' || s === 'closed') gone(); });
      });
      p.on('error', function (e) { if (p !== peer || (conn && conn.open)) return; set(e && e.type === 'peer-unavailable' ? 'nicht gefunden' : 'getrennt'); again(); });
      setTimeout(function () { if (p === peer && !(conn && conn.open)) { set('getrennt'); again(); } }, 8000);
    }, function () { set('getrennt'); again(); });
  }
  function join(code) { L.code = code; L.on = true; L.at = Date.now(); write(); wanted = true; tries = 0; state = 'aus'; open(); }
  function leave() { post({ t: 'weg' }); wanted = false; L.on = false; write(); clearTimeout(timer); setTimeout(function () { if (!wanted) close(); }, 150); state = 'verbunden'; set('aus'); }
  /* Nach dem Entsperren des Handys: Lebt die Verbindung noch? Sonst sofort neu verbinden. */
  function wake() { if (!wanted || document.hidden) return; if (!conn || !conn.open) { tries = 0; open(); return; } var t = Date.now(); post({ t: 'ping' }); setTimeout(function () { if (wanted && heard < t) { tries = 0; open(); } }, 3500); }
  var TEXT = { aus: '', verbindet: 'Verbindung wird aufgebaut …', verbunden: 'Verbunden.', getrennt: 'Keine Verbindung. Neuer Versuch läuft …', 'nicht gefunden': 'Kein Spiel mit diesem Code gefunden. Hat der Spielleiter das Spiel schon geöffnet? Neuer Versuch läuft …' };
  function show() {
    var h = A.h, body = h('div', { class: 'linkbox' }), m;
    function draw() {
      if (!body.isConnected && m) { dlg = null; return; }
      var typed = body.querySelector('input'); typed = typed && typed.value; body.innerHTML = '';
      function add(e) { if (e) body.appendChild(e); }
      if (!wanted) {
        var inp = h('input', { type: 'text', id: 'linkCode', maxlength: '8', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Code vom Spielleiter', value: typed || L.code || '' });
        add(h('p', { text: 'Dein Spielleiter sieht im Kriegsrat dann deine Trefferpunkte, Rüstungsklasse, Zustände und weitere Kampfwerte. Er kann dir auch Schaden, Heilung, Initiative und Zustände schicken; du bekommst dann eine Meldung.' }));
        add(h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: 'Code vom Spielleiter' }), inp]));
        add(h('div', { class: 'btnrow', style: 'margin-top:12px' }, [h('button', { class: 'btn brass', id: 'linkJoin', text: 'Verbinden', onclick: function () { var c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 5) { A.toast('Der Code hat 5 Zeichen.'); return; } join(c); draw(); } }), h('button', { class: 'btn ghost', text: 'Schließen', onclick: function () { m.close(); } })]));
        add(h('p', { class: 'muted small', text: 'Braucht Internet. Notizen und Inventar werden nicht übertragen.' })); return;
      }
      add(h('p', { class: 'linkstate ' + (state === 'verbunden' ? 'on' : ''), id: 'linkState', text: 'Code ' + L.code + ': ' + TEXT[state] }));
      if (state === 'verbunden' && figs) {
        add(h('h3', { text: you ? 'Deine Figur' : 'Welche Figur auf der Karte bist du?' }));
        if (!figs.length) add(h('p', { class: 'muted', text: 'Auf der Karte stehen noch keine Spielerfiguren.' }));
        add(h('div', { class: 'linkfigs' }, figs.map(function (f) { var me = you && you.id === f.id, col = /^#[0-9a-f]{3,8}$/i.test(f.color) ? f.color : '#888'; return h('button', { class: 'btn linkfig', 'data-fig': String(f.id), 'aria-pressed': String(!!me), onclick: function () { if (me) return; L.figs[pid()] = { id: String(f.id), name: String(f.name) }; write(); push(true, true); } }, [h('i', { style: 'background:' + col }), h('span', { text: String(f.name) }), h('small', { text: me ? '✓ du' : f.by ? 'vergeben: ' + f.by : '' })]); })));
      }
      add(h('div', { class: 'btnrow', style: 'margin-top:14px' }, [h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); } }), h('button', { class: 'btn ghost', id: 'linkOff', text: 'Verbindung trennen', onclick: function () { leave(); draw(); } })]));
    }
    draw(); m = A.modal('Mit dem Spielleiter verbinden', body); dlg = draw;
  }
  function button() {
    var on = wanted && state === 'verbunden' && you, b = A.h('button', { class: 'btn iobtn linkbtn' + (wanted ? on ? ' on' : ' wait' : ''), id: 'linkBtn', title: 'Mit dem Spielleiter verbinden', 'aria-label': 'Mit dem Spielleiter verbinden' + (!wanted ? '' : on ? ', verbunden' : state === 'verbunden' ? ', Figur noch wählen' : ', keine Verbindung'), onclick: show });
    b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L11.8 6.5"/><path d="M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.3-1.3"/></svg>'; return b;
  }
  function init(a) {
    A = a; read(); write();
    document.addEventListener('visibilitychange', wake); root.addEventListener('online', wake);
    setInterval(function () { if (!wanted || !conn || !conn.open) return; if (Date.now() - heard > 24000) { set('getrennt'); tries = 0; open(); return; } post({ t: 'ping' }); }, 8000);
    /* Am selben Spielabend verbindet sich die App nach einem Neustart von allein */
    if (L.on && L.code && Date.now() - (L.at || 0) < 12 * 3600e3) { wanted = true; open(); } else if (L.on) { L.on = false; write(); }
  }
  root.WizLink = { endTurn: endTurn, get zug() { return wanted && conn && conn.open && you ? zug : null; }, get zugDone() { return zugDone; }, pet: pet, petOrder: petOrder, attack: attack, damage: damage, cancel: cancel, shape: shape, get ready() { return ready(); }, get waiting() { return !!wait; }, init: init, button: button, show: show, changed: function () { if (wanted && !sendT) sendT = setTimeout(push, 120); }, get state() { return state; }, get you() { return you; } };
})(window);
