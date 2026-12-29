/* Verbindung zum Spielleiter: schickt TP und Kampfwerte an den Kriegsrat (Battlemap). Freiwillig, nur nach Eingabe des Codes.
   Gesendet wird direkt von Gerät zu Gerät (PeerJS/WebRTC); der Vermittlungsdienst stellt nur den Kontakt her. */
(function (root) {
  'use strict';
  var A = null, KEY = 'wiz-link', L = null, peer = null, conn = null, state = 'aus', figs = null, you = null, timer = 0, sendT = 0, lastSent = '', heard = 0, tries = 0, dlg = null, wanted = false, loading = null;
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
  function close() { var c = conn, p = peer; conn = null; peer = null; lastSent = ''; figs = null; you = null; if (c) c.close(); if (p) p.destroy(); }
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
          if (m.t === 'liste' && Array.isArray(m.figs)) { figs = m.figs.slice(0, 40); you = m.you || null; var fg = L.figs[pid()]; if (!you && fg && figs.some(function (f) { return f.id === fg.id && f.by; })) { delete L.figs[pid()]; write(); push(true); } if (you) { L.figs[pid()] = { id: String(you.id), name: String(you.name) }; write(); lastSent = lastSent && JSON.stringify({ t: 'held', dev: L.dev, fig: L.figs[pid()], d: A.data() }); } A.head(); if (dlg) dlg(); }
          else if (m.t === 'ini' && (m.v === null || (isFinite(m.v) && Math.abs(m.v) < 100))) { A.initiative(m.v === null ? null : Math.round(m.v)); push(true); /* Empfang bestätigen */ }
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
        add(h('p', { text: 'Dein Spielleiter sieht im Kriegsrat dann deine Trefferpunkte, Rüstungsklasse, Zustände und weitere Kampfwerte. Ändern kann er nur die Initiative: Sie wird in beide Richtungen übernommen.' }));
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
  root.WizLink = { init: init, button: button, show: show, changed: function () { if (wanted && !sendT) sendT = setTimeout(push, 120); }, get state() { return state; }, get you() { return you; } };
})(window);
