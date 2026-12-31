/* Konfigurationssicht: Charakter vollständig einstellen und Profile verwalten. */
window.WizConfig = function (api) {
  'use strict';
  var h = api.h, modal = api.modal, toast = api.toast, PR = window.WizProfiles, D = window.WizDice;
  var SUBS = [['profile', 'Meine Charaktere'], ['basis', 'Grundwerte'], ['uebung', 'Übungen'], ['magie', 'Magie und Ressourcen'], ['zauber', 'Zauber'], ['waffen', 'Waffen'], ['merkmale', 'Merkmale'], ['begleiter', 'Begleiter'], ['regeln', 'Regeln']];
  var STEPS = ['basis', 'uebung', 'magie', 'zauber', 'waffen', 'merkmale', 'begleiter', 'regeln'];
  var sub = 'profile', spellQ = '', lib = { q: '', level: '', klass: '', ed: '', school: '', sort: 'level' };
  var ACT = [['aktion', 'Aktion'], ['bonus', 'Bonusaktion'], ['reaktion', 'Reaktion'], ['', 'keine']];
  var RESET = [['lang', 'langer Rast'], ['kurz', 'kurzer Rast'], ['kurz1', 'kurzer Rast 1, langer alle'], ['nie', 'nur von Hand']];

  function P() { return api.profile(); }
  var hook = null; /* gesetzt, solange der Wirkungs-Editor in einem Dialog (Gegenstand) steckt */
  function done() { if (hook) { hook(); return; } api.save(); api.render(); }
  function field(label, input) { input.setAttribute('aria-label', label); return h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), input]); }
  function text(label, obj, key, extra) {
    return field(label, h('input', Object.assign({ type: 'text', value: obj[key] === null || obj[key] === undefined ? '' : String(obj[key]), oninput: function (e) { obj[key] = e.target.value; api.save(); if (key === 'name' || key === 'race' || key === 'klass' || key === 'subclass') api.head(); } }, extra || {})));
  }
  function num(label, obj, key, min, max, empty, after) {
    return field(label, h('input', { type: 'number', inputmode: 'numeric', value: obj[key] === null || obj[key] === undefined ? '' : String(obj[key]), placeholder: empty || '', onchange: function (e) {
      var v = e.target.value === '' ? null : Math.round(+e.target.value);
      if (v === null) v = empty ? null : min; else v = Math.max(min, Math.min(max, v));
      obj[key] = v; if (after) after(v); done();
    } }));
  }
  function area(label, obj, key, rows) { return field(label, h('textarea', { rows: String(rows || 4), value: obj[key] || '', oninput: function (e) { obj[key] = e.target.value; api.save(); } })); }
  function select(label, value, options, onchange) {
    return field(label, h('select', { 'aria-label': label, onchange: function (e) { onchange(e.target.value); } }, options.map(function (o) { return h('option', { value: o[0], selected: String(o[0]) === String(value), text: o[1] }); })));
  }
  /* Auswahlliste mit „Eigene …“ für ein Textfeld */
  function combo(label, obj, key, opts, after) {
    var v = String(obj[key] || ''), own = !!v && opts.indexOf(v) < 0;
    var inp = h('input', { type: 'text', value: own ? v : '', placeholder: 'Eigene Eingabe', 'aria-label': label + ', eigene Eingabe', oninput: function (e) { obj[key] = e.target.value; api.save(); } }); inp.hidden = !own;
    return h('div', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), h('select', { 'aria-label': label, onchange: function (e) { var s = e.target.value; inp.hidden = s !== '*'; obj[key] = s === '*' ? inp.value : s; api.save(); if (s === '*') inp.focus(); } },
      [['', '–']].concat(opts.map(function (o) { return [o, o]; }), [['*', 'Eigene …']]).map(function (o) { return h('option', { value: o[0], selected: o[0] === (own ? '*' : v), text: o[1] }); })), inp]);
  }
  /* Mehrere Einträge in einem Textfeld, mit Komma getrennt: antippen entfernt, Liste oder eigene Eingabe ergänzt */
  function multi(label, obj, key, opts) {
    var box = h('div', { class: 'bf multi' });
    function parts() { return String(obj[key] || '').split(/\s*,\s*/).filter(Boolean); }
    function set(l) { obj[key] = l.join(', '); api.save(); draw(); }
    function add(v) { v = v.trim(); var l = parts(); if (v && l.indexOf(v) < 0) set(l.concat(v)); }
    function draw(own) {
      var l = parts(); box.textContent = ''; box.appendChild(h('span', { class: 'muted small', text: label }));
      if (l.length) box.appendChild(h('div', { class: 'btnrow' }, l.map(function (x, i) { return h('button', { type: 'button', class: 'btn sm', text: x + ' ✕', 'aria-label': x + ' entfernen', onclick: function () { l.splice(i, 1); set(l); } }); })));
      box.appendChild(h('select', { 'aria-label': label + ' ergänzen', onchange: function (e) { var v = e.target.value; if (v === '*') draw(true); else if (v) add(v); } }, [['', l.length ? 'Weitere …' : 'Auswählen …']].concat(opts.filter(function (o) { return l.indexOf(o) < 0; }).map(function (o) { return [o, o]; }), [['*', 'Eigene …']]).map(function (o) { return h('option', { value: o[0], text: o[1], selected: own ? o[0] === '*' : !o[0] }); })));
      if (own) { var inp = h('input', { type: 'text', placeholder: 'Eigene Eingabe', 'aria-label': label + ', eigene Eingabe', onkeydown: function (e) { if (e.key === 'Enter') add(inp.value); } }); box.appendChild(h('div', { class: 'subrow' }, [inp, h('button', { type: 'button', class: 'btn sm brass', text: 'Dazu', onclick: function () { add(inp.value); } })])); inp.focus(); }
    }
    draw(); return box;
  }
  function check(label, obj, key, rerender) {
    return h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: !!obj[key], onchange: function (e) { obj[key] = e.target.checked; api.save(); if (rerender) api.render(); } }), label]);
  }
  function panel(title, kids) { return h('section', { class: 'panel' }, [h('h2', { text: title })].concat(kids)); }
  function hint(t) { return h('p', { class: 'muted small', text: t }); }
  function abilOptions(first) { return (first ? [['', first]] : []).concat(window.WIZ_ABILITIES.map(function (a) { return [a.id, a.name]; })); }
  function confirmDo(title, message, label, fn) {
    var m = modal(title, h('div', {}, [h('p', { text: message }), h('div', { class: 'btnrow' }, [h('button', { class: 'btn danger', text: label, onclick: function () { m.close(); fn(); } }), h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })])]));
  }

  /* ---------- Würfel zusammenklicken ---------- */
  function diceBuilder(label, obj, key, changed) {
    var box = h('div', { class: 'dicebuild' });
    function get() { try { return D.parse(obj[key]); } catch (e) { return { dice: [], mod: 0 }; } }
    function set(p) { p.dice = p.dice.filter(function (d) { return d.n > 0; }); obj[key] = p.dice.length || p.mod ? D.format(p) : ''; if (changed) changed(); draw(); }
    function add(sides, by) { var p = get(), d = p.dice.filter(function (x) { return x.sides === sides && x.sign > 0; })[0]; if (d) d.n = Math.min(40, d.n + by); else if (by > 0) p.dice.push({ n: by, sides: sides, sign: 1 }); set(p); }
    function draw() {
      var p = get(); box.innerHTML = '';
      box.appendChild(h('div', { class: 'muted small', text: label }));
      box.appendChild(h('div', { class: 'btnrow' }, [4, 6, 8, 10, 12, 20].map(function (n) { return h('button', { type: 'button', class: 'btn sm', text: '+W' + n, 'aria-label': label + ': W' + n + ' dazu', onclick: function () { add(n, 1); } }); })));
      box.appendChild(h('div', { class: 'btnrow chosen' }, [
        h('b', { class: 'num', text: obj[key] ? String(obj[key]).replace(/d/g, 'W') : '–' })
      ].concat(p.dice.map(function (d) { return h('button', { type: 'button', class: 'tag', text: '− W' + d.sides, 'aria-label': label + ': W' + d.sides + ' entfernen', onclick: function () { add(d.sides, -1); } }); }), [
        h('span', { class: 'muted small', text: 'Modifikation' }),
        h('button', { type: 'button', class: 'btn sm', text: '−', 'aria-label': label + ': Modifikation verringern', onclick: function () { var q = get(); q.mod--; set(q); } }),
        h('b', { class: 'num', text: D.signed(p.mod) }),
        h('button', { type: 'button', class: 'btn sm', text: '+', 'aria-label': label + ': Modifikation erhöhen', onclick: function () { var q = get(); q.mod++; set(q); } }),
        h('button', { type: 'button', class: 'btn sm ghost', text: 'Leeren', onclick: function () { set({ dice: [], mod: 0 }); } })
      ])));
    }
    draw(); return box;
  }
  function typeSelect(label, obj, key, changed) {
    var T = window.WIZ_DMG_TYPES, custom = !!obj[key] && T.indexOf(obj[key]) < 0;
    var input = h('input', { type: 'text', value: custom ? obj[key] : '', placeholder: 'eigene Schadensart', 'aria-label': label + ', eigene', oninput: function (e) { obj[key] = e.target.value; if (changed) changed(); } });
    input.hidden = !custom;
    var sel = h('select', { 'aria-label': label, onchange: function (e) {
      var v = e.target.value; input.hidden = v !== '*'; obj[key] = v === '*' ? input.value : v; if (changed) changed();
    } }, [['', 'keine']].concat(T.map(function (t) { return [t, t]; }), [['*', 'Eigene …']]).map(function (o) { return h('option', { value: o[0], selected: o[0] === (custom ? '*' : obj[key] || ''), text: o[1] }); }));
    return h('div', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), sel, input]);
  }

  /* ---------- Profile ---------- */
  function fileInput() {
    return h('input', { type: 'file', accept: 'application/json,.json', class: 'sr', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var p = PR.parseFile(rd.result);
          var same = PR.list().filter(function (x) { return x.id === p.id; })[0];
          if (!same) { api.add(p); toast('Profil „' + p.char.name + '“ geladen.'); return; }
          var m = modal('Profil schon vorhanden', h('div', {}, [h('p', { text: '„' + same.name + '“ gibt es auf diesem Gerät schon.' }), h('div', { class: 'btnrow' }, [
            h('button', { class: 'btn brass', text: 'Als zweites Profil behalten', onclick: function () { m.close(); p.id = PR.newId(); api.add(p); } }),
            h('button', { class: 'btn danger', text: 'Vorhandenes ersetzen', onclick: function () { m.close(); api.add(p); toast('Profil ersetzt.'); } })
          ])]));
        } catch (err) { toast('Laden fehlgeschlagen: ' + err.message); }
      };
      rd.readAsText(f); e.target.value = '';
    } });
  }
  function download() {
    var p = P(); p.state.lastBackup = new Date().toISOString(); api.save();
    var blob = new Blob([PR.fileText(p)], { type: 'application/json' }), a = document.createElement('a');
    var name = (p.char.name || 'Profil').replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, '-').replace(/^-+|-+$/g, '') || 'Profil';
    a.href = URL.createObjectURL(blob); a.download = name + '-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    api.render();
  }
  function create() { api.add(PR.blank()); sub = 'basis'; api.tab('profil'); }
  /* Auswahlkarten: fertige Helden aus js/heroes.js und ein neuer Charakter */
  function heroCards(list, withNew) {
    return h('div', { class: 'heroes' }, list.map(function (x) {
      return h('button', { class: 'hero', onclick: function () { api.add(PR.example(x.id)); api.tab('held'); } }, [x.img ? h('img', { src: x.img, alt: '' }) : h('i', { text: x.name.charAt(0), 'aria-hidden': 'true' }), h('b', { text: x.name }), h('span', { text: x.sub })]);
    }).concat(withNew ? [h('button', { class: 'hero new', onclick: create }, [h('i', { text: '+', 'aria-hidden': 'true' }), h('b', { text: 'Neuer Charakter' }), h('span', { text: 'Schritt für Schritt anlegen' })])] : []));
  }
  /* Fertige Helden, die auf diesem Gerät noch fehlen */
  function heroesLeft() { var have = PR.list().map(function (x) { return x.id; }); return window.WIZ_HEROES.filter(function (x) { return have.indexOf(x.id) < 0; }); }
  function backup() {
    var cur = P(), fi = fileInput(), m;
    fi.addEventListener('change', function () { m.close(); });
    m = modal('Sichern, Laden und Drucken', h('div', {}, [
      h('div', { class: 'iobox save' }, [h('h3', { text: '⬇ Sichern' }), h('p', { class: 'muted small', text: '„' + cur.char.name + '“ mit Zaubern, Inventar, Notizen, Bildern und Spielstand als Datei speichern.' }),
        h('button', { class: 'btn brass', text: 'Profil als Datei speichern', onclick: function () { m.close(); download(); } }),
        hint(cur.state.lastBackup ? 'Zuletzt gespeichert: ' + new Date(cur.state.lastBackup).toLocaleString('de-DE') : 'Noch keine Profildatei gespeichert.')]),
      h('div', { class: 'iobox load' }, [h('h3', { text: '⬆ Laden' }), h('p', { class: 'muted small', text: 'Einen Charakter aus einer gespeicherten Datei holen.' }),
        h('button', { class: 'btn', text: 'Profildatei auswählen', onclick: function () { fi.click(); } }), fi]),
      h('div', { class: 'iobox' }, [h('h3', { text: 'Drucken' }), h('p', { class: 'muted small', text: 'Charakterbogen als PDF in A4, zum Ausdrucken oder Weitergeben.' }),
        h('button', { class: 'btn', id: 'druckBtn', text: 'Als PDF drucken', onclick: function () { m.close(); api.print(); } })]),
      h('div', { class: 'btnrow', style: 'margin-top:14px' }, [h('button', { class: 'btn ghost', text: 'Schließen', onclick: function () { m.close(); } })])
    ]));
  }
  function profiles(root) {
    var cur = P();
    root.appendChild(panel('Charaktere auf diesem Gerät', [
      h('ul', { class: 'rows' }, PR.list().map(function (x) {
        var on = cur && x.id === cur.id;
        return h('li', { class: 'prow' }, [
          h('b', { text: x.name }),
          on ? h('span', { class: 'badge p', text: 'aktiv' }) : h('button', { class: 'btn sm', text: 'Öffnen', onclick: function () { api.open(x.id); } }),
          h('button', { class: 'btn sm danger', text: 'Löschen', onclick: function () {
            confirmDo('Profil löschen?', '„' + x.name + '“ wird mit Spielstand, Inventar und Notizen von diesem Gerät gelöscht. Speichere vorher die Profildatei, wenn du es behalten willst.', 'Löschen', function () { api.remove(x.id); });
          } })
        ]);
      })),
      h('div', { class: 'btnrow', style: 'margin-top:14px' }, [
        h('button', { class: 'btn brass', text: 'Neuen Charakter anlegen', onclick: create }),
        h('button', { class: 'btn', text: 'Profil duplizieren', onclick: function () { api.add(PR.copy(cur)); } })
      ]),
      heroesLeft().length ? h('h3', { style: 'margin:18px 0 8px', text: 'Aus eurer Runde' }) : null,
      heroesLeft().length ? heroCards(heroesLeft()) : null,
      hint('Speichern und Laden von Dateien findest du oben rechts über das Disketten-Symbol.')
    ]));
    root.appendChild(panel('Stufenaufstieg', [hint('„' + cur.char.name + '“ ist Stufe ' + cur.char.level + '. Der Aufstieg geht TP, Trefferwürfel, Zauberplätze und neue Merkmale mit dir durch.'), levelButtons()]));
  }

  /* ---------- Grundwerte ---------- */
  function imagePicker(label, key, obj) {
    var B = obj || P().char.bio;
    var input = h('input', { type: 'file', accept: 'image/*', class: 'sr', onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 560 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        B[key] = cv.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url); done();
      };
      img.onerror = function () { URL.revokeObjectURL(url); toast('Dieses Bild kann die App nicht lesen.'); };
      img.src = url;
    } });
    return h('div', { class: 'imgpick' }, [
      B[key] ? h('img', { src: B[key], alt: label }) : h('div', { class: 'imgempty', text: 'Kein Bild' }),
      h('div', { class: 'btnrow' }, [h('button', { class: 'btn sm', text: label + ' wählen', onclick: function () { input.click(); } }), B[key] ? h('button', { class: 'btn sm ghost', text: 'Entfernen', onclick: function () { B[key] = ''; done(); } }) : null]),
      input
    ]);
  }
  /* ---------- Vorauswahl aus dem SRD ---------- */
  var SLOTS = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
  function slotsFor(caster, level) {
    var out = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    if (caster === 'pact') { out[Math.min(5, Math.ceil(level / 2)) - 1] = level >= 17 ? 4 : level >= 11 ? 3 : level >= 2 ? 2 : 1; return out; }
    if (!caster) return out;
    SLOTS[(caster === 'half' ? Math.ceil(level / 2) : level) - 1].forEach(function (n, i) { out[i] = n; });
    return out;
  }
  function skillsIn(text) { return window.WIZ_SKILLS.filter(function (s) { return text.indexOf(s.name) >= 0; }); }
  function abilName(id) { return window.WIZ_ABILITIES.filter(function (a) { return a.id === id; })[0].name; }
  function featureGroup(name) {
    var groups = P().content.features, g = groups.filter(function (x) { return x.group === name; })[0];
    if (!g) groups.push(g = { group: name, items: [] });
    return g;
  }
  function addFeature(group, name, text, extra) {
    var g = featureGroup(group);
    if (!g.items.some(function (x) { return x.name === name; })) g.items.push(Object.assign({ id: PR.newId(), name: name, text: text, act: '', options: [] }, extra ? JSON.parse(JSON.stringify(extra)) : {}));
  }
  function addOnce(arr, v) { if (v && arr.indexOf(v) < 0) arr.push(v); }
  function findFeat(name) { return window.WIZ_SRDDATA.feats.filter(function (f) { return name.indexOf(f.name) === 0; })[0]; }
  function picker(title, items, describe, apply, note) {
    var box = h('ul', { class: 'rows' }), m;
    items.forEach(function (it) {
      var info = h('div', { class: 'libinfo' }, describe(it)); info.hidden = true;
      var head = h('button', { type: 'button', class: 'libname', 'aria-expanded': 'false', onclick: function () { info.hidden = !info.hidden; head.setAttribute('aria-expanded', String(!info.hidden)); } }, [h('b', { text: it.name })]);
      box.appendChild(h('li', { class: 'libitem' }, [h('div', { class: 'prow' }, [head, h('button', { class: 'btn sm brass', text: 'Wählen', onclick: function () { var msg = apply(it); api.save(); m.close(); api.render(); if (msg) toast(msg); } })]), info]));
    });
    m = modal(title, h('div', {}, [hint('Tippe auf einen Namen für die Einzelheiten.'), box,
      h('div', { class: 'libfoot' }, [h('p', { class: 'muted small', text: note || 'Regelstand 2024, SRD 5.2.1 von Wizards of the Coast LLC, CC BY 4.0. Weitere Einträge trägst du selbst ein.' }), h('button', { class: 'btn', text: 'Abbrechen', onclick: function () { m.close(); } })])]), true);
  }
  function para(label, t) { return h('p', {}, [h('b', { text: label + ': ' }), t]); }
  function subParts(C) { return String(C.subclass || '').split(' + ').map(function (x) { return x.trim(); }).filter(Boolean); }
  /* Automatisch angelegte Kurzbeschreibungen nicht mehr gewählter Unterklassen entfernen; eigene oder geänderte Merkmale bleiben */
  function syncNotes(C, klass) {
    var parts = subParts(C), groups = P().content.features;
    groups.forEach(function (g) { g.items = g.items.filter(function (x) {
      return !window.WIZ_SUBCLASSES.some(function (t) { return x.name === 'Unterklasse: ' + t.name && x.text === t.text && parts.indexOf(t.name) < 0 && (!klass || t.klass === klass); });
    }); });
    P().content.features = groups.filter(function (g) { return g.group !== 'Unterklasse' || g.items.length; });
  }
  /* Bei Mehrfachklassen je Klasse eine Unterklasse, sonst ersetzt die neue die alte */
  function setSubclass(C, t) {
    var multi = window.WIZ_klassenIn(C.klass).length > 1;
    var keep = multi ? subParts(C).filter(function (n) { return n !== t.name && !window.WIZ_SUBCLASSES.some(function (x) { return x.name === n && x.klass === t.klass; }); }) : [];
    C.subclass = keep.concat(t.name).join(' + ');
    syncNotes(C, multi ? t.klass : '');
    var name = 'Unterklasse: ' + t.name;
    if (!P().content.features.some(function (g) { return g.items.some(function (x) { return x.name === name; }); })) addFeature('Unterklasse', name, t.text);
  }
  function classModal() {
    picker('Klasse wählen', window.WIZ_SRDDATA.classes, function (k) {
      return [para('Trefferwürfel', 'W' + k.die), para('Rettungswürfe', k.saves), para('Fertigkeiten', k.skills), para('Waffen', k.weapons), para('Rüstung', k.armor), k.spell ? para('Zauberattribut', abilName(k.spell)) : null, k.book ? para('Quelle', k.book + ', nur die Eckwerte. Die Merkmale trägst du aus deinem Buch ein.') : null];
    }, function (k) {
      var C = P().char, S = P().state, con = Math.floor((C.abilities.CON - 10) / 2);
      if (String(C.klass).indexOf(k.name) < 0) { C.subclass = ''; syncNotes(C); }
      C.klass = k.name; C.hitDie = k.die; C.hitDiceMax = C.level; S.hitDice = C.level;
      C.saveProf = {}; window.WIZ_ABILITIES.forEach(function (a) { if (k.saves.indexOf(a.name) >= 0) C.saveProf[a.id] = true; });
      C.armorProf = { light: /Leichte/.test(k.armor), medium: /mittelschwere/.test(k.armor), heavy: /und schwere/.test(k.armor), shield: /Schild/.test(k.armor) };
      C.bio.weapons = [k.weapons];
      C.spellAbility = k.spell; C.slotsMax = slotsFor(k.caster, C.level).reduce(function (o, n, i) { o[i + 1] = n; return o; }, {}); C.traits.pactSlots = k.caster === 'pact';
      S.slotsUsed = {};
      C.hpMax = Math.max(1, k.die + con + (C.level - 1) * Math.max(1, k.die / 2 + 1 + con)); S.hp = C.hpMax;
      return k.name + ' übernommen. TP-Maximum ' + C.hpMax + ' (Durchschnitt). Fertigkeiten wählst du unter „Übungen“.';
    });
  }
  function speciesModal() {
    picker('Spezies wählen', window.WIZ_SRDDATA.species.concat(window.WIZ_SPECIES14).slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); }), function (s) {
      return [s.intro ? h('p', { text: s.intro }) : null, para('Größe', s.size), para('Bewegungsrate', s.speed), s.book ? para('Grundlage', s.book) : null].concat(s.traits.map(function (t) { return para(t[0], t[1]); }));
    }, function (s) {
      var C = P().char, dark = s.traits.filter(function (t) { return /Dunkelsicht$/.test(t[0]); })[0], sv = window.WIZ_speciesSaves(s.name, s.traits);
      C.race = s.name; C.speed = s.speed; C.bio.groessenkat = s.size.split(' ')[0];
      var m = dark && /(\d+) Meter/.exec(dark[1]); C.darkvision = m ? m[1] + ' m' : '';
      P().content.features = P().content.features.filter(function (g) { return g.group.indexOf('Spezies: ') !== 0; });
      s.traits.forEach(function (t) { addFeature('Spezies: ' + s.name, t[0], t[1], t[2]); });
      C.saveVs = sv.vs; C.noSleep = sv.sleep; if (sv.vs.some(function (v) { return v.abil === 'INT'; })) C.saveAdv = {};
      C.traits.lucky = s.traits.some(function (t) { return t[0] === 'Halblingsglück'; });
      return s.name + ' übernommen. Die Merkmale stehen im Tab „Merkmale“.';
    }, 'Ohne Zusatz: Regeln 2024 (SRD 5.2.1). „(2014)“: SRD 5.1. Beide von Wizards of the Coast LLC, CC BY 4.0. Bei den übrigen steht das Buch als Grundlage dabei, die Merkmale sind in eigenen Worten zusammengefasst.');
  }
  function backgroundModal() {
    picker('Hintergrund wählen', window.WIZ_SRDDATA.backgrounds, function (b) {
      return [para('Fertigkeiten', b.skills), para('Talent', b.feat), para('Werkzeug', b.tool), para('Attributswerte', b.abil + ' (einen um 2 und einen um 1 erhöhen, oder alle um 1)'), para('Ausrüstung', b.equip)];
    }, function (b) {
      var C = P().char, f = findFeat(b.feat);
      C.background = b.name;
      skillsIn(b.skills).forEach(function (s) { if (!C.skillProf[s.id]) C.skillProf[s.id] = true; });
      if (b.tool.indexOf('Wähle') !== 0) addOnce(C.bio.tools, b.tool);
      if (f) addFeature('Talente', b.feat, f.text);
      return b.name + ' übernommen. Attributswerte (' + b.abil + ') erhöhst du selbst.';
    });
  }
  function featModal() {
    picker('Talent wählen', window.WIZ_SRDDATA.feats, function (f) { return [para('Art', f.cat), h('p', { text: f.text })]; },
      function (f) { addFeature('Talente', f.name, f.text); return f.name + ' hinzugefügt.'; });
  }
  function toggleList(arr, all) {
    var extra = arr.filter(function (v) { return v && all.indexOf(v) < 0; });
    var own = h('input', { type: 'text', placeholder: 'eigener Eintrag', 'aria-label': 'Eigener Eintrag' });
    return h('div', {}, [h('div', { class: 'condchips' }, all.concat(extra).map(function (v) {
      var on = arr.indexOf(v) >= 0;
      return h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), text: v, onclick: function () { if (on) arr.splice(arr.indexOf(v), 1); else arr.push(v); done(); } });
    })), h('div', { class: 'btnrow', style: 'margin-top:8px' }, [own, h('button', { type: 'button', class: 'btn sm', text: 'Dazu', onclick: function () { var v = own.value.trim(); if (v) { addOnce(arr, v); done(); } } })])]);
  }
  function subField(C) {
    var inp = h('input', { type: 'text', value: C.subclass || '', 'aria-label': 'Unterklasse', placeholder: 'noch keine gewählt', oninput: function (e) { C.subclass = e.target.value; api.save(); api.head(); }, onchange: function () { if (window.WIZ_klassenIn(C.klass).length < 2) { syncNotes(C); api.save(); } } });
    return h('div', { class: 'bf subf' }, [h('span', { class: 'muted small', text: 'Unterklasse' }), h('div', { class: 'subrow' }, [inp, h('button', { type: 'button', class: 'btn sm brass', text: 'Auswählen', 'aria-label': 'Unterklasse auswählen', onclick: subclasses })])]);
  }
  function basis(root) {
    var C = P().char, S = P().state;
    root.appendChild(panel('Vorauswahl aus den Grundregeln', [
      h('div', { class: 'btnrow' }, [h('button', { class: 'btn brass', text: 'Klasse wählen', onclick: classModal }), h('button', { class: 'btn brass', text: 'Spezies wählen', onclick: speciesModal }), h('button', { class: 'btn brass', text: 'Hintergrund wählen', onclick: backgroundModal })]),
      hint('Füllt die passenden Felder aus. Alles lässt sich danach ändern.')
    ]));
    root.appendChild(panel('Grundwerte', [h('div', { class: 'bgrid' }, [
      text('Name', C, 'name'), text('Spieler', C, 'player'), text('Volk / Spezies', C, 'race'),
      text('Klasse', C, 'klass'), subField(C), text('Hintergrund', C, 'background'), num('Stufe', C, 'level', 1, 20),
      num('Erfahrungspunkte', C, 'xp', 0, 1000000), num('TP-Maximum', C, 'hpMax', 1, 999, null, (function (old) { return function (v) { S.hp = S.hp >= old ? v : Math.min(S.hp, v); }; })(C.hpMax)),
      text('Bewegungsrate', C, 'speed'), num('Zusätzlicher Initiativebonus', C, 'initBonus', -10, 20), text('Dunkelsicht', C, 'darkvision', { placeholder: 'z. B. 18 m' }),
      select('Trefferwürfel', C.hitDie, [[6, 'W6'], [8, 'W8'], [10, 'W10'], [12, 'W12']], function (v) { C.hitDie = +v; done(); }),
      num('Anzahl Trefferwürfel', C, 'hitDiceMax', 0, 20, null, (function (old) { return function (v) { S.hitDice = S.hitDice >= old ? v : Math.min(S.hitDice, v); }; })(C.hitDiceMax))
    ]), levelButtons(), hint('Änderst du die Stufe von Hand, passt du den Rest selbst an.')]));
    var plus = [[0, 'nicht magisch'], [1, '+1'], [2, '+2'], [3, '+3']];
    root.appendChild(panel('Rüstung und Schild', [h('div', { class: 'bgrid' }, [
      select('Rüstung', C.armorType, [['manual', 'RK selbst eintragen']].concat(window.WIZ_ARMOR.map(function (a) { return [a.id, a.name]; })), function (v) { C.armorType = v; done(); }),
      C.armorType === 'manual' ? num('Rüstungsklasse ohne Schild', C, 'baseAC', 1, 40) : null,
      select('Magische Rüstung', C.armorMagic, plus, function (v) { C.armorMagic = +v; done(); }),
      select('Schild', C.shield ? 1 : 0, [[0, 'kein Schild'], [1, 'Schild (+2)']], function (v) { C.shield = v === '1'; done(); }),
      C.shield ? select('Magischer Schild', C.shieldMagic, plus, function (v) { C.shieldMagic = +v; done(); }) : null
    ]), hint('Bei einer Rüstung aus der Liste rechnet die App die RK selbst aus. Auf der Seite „Held“ änderst du das durch Tippen auf die Rüstungsklasse.')]));
    root.appendChild(panel('Attribute', [h('div', { class: 'bgrid' }, window.WIZ_ABILITIES.map(function (a) { return num(a.name, C.abilities, a.id, 1, 30); }))]));
    root.appendChild(panel('Bilder', [h('div', { class: 'btnrow', style: 'align-items:flex-start;gap:24px' }, [imagePicker('Porträt', 'portrait'), imagePicker('Gruppenbild', 'groupImage')]), hint('Aussehen, Persönlichkeit, Geschichte, Verbündete und Sprachen trägst du im Tab „Charakter“ ein, Gegenstände im Tab „Inventar“.')]));
  }
  function uebung(root) {
    var C = P().char;
    root.appendChild(panel('Rettungswürfe und Fertigkeiten', [h('div', { class: 'groups' }, window.WIZ_ABILITIES.map(function (a) {
      return h('div', { class: 'abil grp' }, [h('div', { class: 'head' }, [h('b', { text: a.name })]), check('Rettungswurf geübt', C.saveProf, a.id)].concat(window.WIZ_SKILLS.filter(function (s) { return s.abil === a.id; }).map(function (s) {
        var v = C.skillProf[s.id] === 2 ? '2' : C.skillProf[s.id] ? '1' : '0';
        return select(s.name, v, [['0', 'keine Übung'], ['1', 'geübt'], ['2', 'Expertise (doppelt)']], function (x) { C.skillProf[s.id] = x === '2' ? 2 : x === '1'; done(); });
      })));
    }))]));
    root.appendChild(panel('Rüstungsvertrautheit', [h('div', { class: 'bgrid' }, window.WIZ_ARMOR_CATS.map(function (c) { return check(c[1], C.armorProf, c[0]); }))]));
    root.appendChild(panel('Sprachen', [hint('Üblich sind Gemeinsprache und zwei weitere.'), toggleList(C.bio.languages, window.WIZ_SRDDATA.languages)]));
    root.appendChild(panel('Werkzeuge', [toggleList(C.bio.tools, window.WIZ_ITEMDB.filter(function (i) { return i.cat === 'Werkzeug'; }).map(function (i) { return i.n; }))]));
  }
  function magie(root) {
    var C = P().char;
    root.appendChild(panel('Zauberwirken', [
      h('div', { class: 'bgrid' }, [
        select('Zauberattribut', C.spellAbility, abilOptions('Kein Zauberwirker'), function (v) { C.spellAbility = v; done(); }),
        num('Vorbereitbare Zauber', C, 'prepMax', 0, 99, 'leer = Modifikator + Stufe'),
        num('Bonus durch Gegenstand', C, 'spellItemBonus', 0, 5, 'auf Zauberangriff und Zauber-SG'),
        text('Name des Gegenstands', C, 'spellItemName')
      ]),
      h('h3', { style: 'margin:16px 0 4px', text: 'Zauberplätze je Grad' }),
      h('div', { class: 'bgrid slotsgrid' }, PR.LV.map(function (l) { return num('Grad ' + l, C.slotsMax, l, 0, 20, null, function (v) { P().state.slotsUsed[l] = Math.min(P().state.slotsUsed[l] || 0, v); }); })),
      check('Zauberplätze kommen schon bei kurzer Rast zurück (Paktmagie)', C.traits, 'pactSlots')
    ]));
    var list = h('div', { class: 'listed' });
    C.resources.forEach(function (r, i) {
      list.appendChild(h('div', { class: 'bgrid resrow' }, [
        text('Name', r, 'name', { placeholder: 'z. B. Kampfrausch, Ki' }), num('Anzahl', r, 'max', 1, 99),
        select('Zurück nach', r.reset, RESET, function (v) { r.reset = v; done(); }),
        h('button', { class: 'btn sm danger', text: 'Entfernen', onclick: function () { C.resources.splice(i, 1); delete P().state.resUsed[r.id]; done(); } })
      ]));
    });
    list.appendChild(h('button', { class: 'btn sm', text: 'Ressource hinzufügen', onclick: function () { C.resources.push({ id: PR.newId(), name: '', max: 1, reset: 'lang' }); done(); } }));
    root.appendChild(panel('Ressourcen mit begrenzter Nutzung', [hint('Alles, was du abzählst. Die Kästchen dazu erscheinen auf der Seite „Held“.'), list]));
  }

  /* ---------- Zauber ---------- */
  /* Bekannte Zauber aus beiden Bibliotheken, 2024 zuerst */
  function known(name) {
    var n = String(name || '').trim().toLowerCase();
    return window.WIZ_SRD.concat(window.WIZ_SRD14).filter(function (s) { return s.name.toLowerCase() === n; });
  }
  function edition(s) { return s.id.indexOf('srd14-') === 0 ? '2014' : '2024'; }
  function fillFrom(d, k) {
    ['name', 'level', 'school', 'time', 'range', 'duration', 'comp', 'classes', 'conc', 'ritual', 'text', 'higher', 'source'].forEach(function (key) { d[key] = k[key]; });
    d.roll = PR.clone(k.roll); d.effect = k.effect || '';
  }
  /* Alle Würfe eines Zaubers, einzeln einstellbar */
  function rollEditor(d) {
    var box = h('div', {}), set = P().state.settings;
    var house = 'Hausregel: Modifikator ' + (set.damageBonusOn ? '+' + (+set.spellDamageBonus || 0) + ' ' : '') + 'zum Schaden addieren' + (set.damageBonusOn ? '' : ' (Bonus unter „Regeln“ einschalten)');
    var KIND = { dmg: 'Schaden', heal: 'Heilung', sum: 'Summenwurf', darts: 'Geschosse' };
    function find(kind) { return d.roll.filter(function (r) { return r.kind === kind; })[0]; }
    function c(label, checked, fn) { return h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: checked, onchange: function (e) { fn(e.target.checked); } }), label]); }
    function draw() {
      box.innerHTML = '';
      var save = find('save');
      box.appendChild(h('h3', { style: 'margin:14px 0 0', text: 'Würfe' }));
      box.appendChild(c('Zauberangriff', !!find('attack'), function (on) { if (on) d.roll.unshift({ kind: 'attack' }); else d.roll = d.roll.filter(function (r) { return r.kind !== 'attack'; }); }));
      box.appendChild(select('Rettungswurf der Ziele', save ? save.abil : '', abilOptions('keiner'), function (v) {
        var cur = find('save');
        if (!v) d.roll = d.roll.filter(function (r) { return r.kind !== 'save'; });
        else if (cur) cur.abil = v; else d.roll.push({ kind: 'save', abil: v, half: false });
        draw();
      }));
      if (save) box.appendChild(c('Bei bestandenem Rettungswurf halber Schaden', !!save.half, function (on) { save.half = on; }));
      d.roll.filter(function (r) { return KIND[r.kind]; }).forEach(function (r, i) {
        var title = r.label && r.label !== KIND[r.kind] ? r.label : KIND[r.kind], nr = title + (i ? ' ' + (i + 1) : '');
        var kids = [diceBuilder(nr, r, r.kind === 'darts' ? 'per' : 'dice')];
        if (r.kind === 'dmg' || r.kind === 'darts') kids.push(typeSelect('Schadensart' + (i ? ' ' + (i + 1) : ''), r, 'type'));
        if (r.kind !== 'darts' && +d.level > 0) kids.push(diceBuilder(nr + ' je höherem Grad', r, 'up'));
        if (r.kind === 'dmg' && +d.level > 0) kids.push(select('Steigerung alle', r.upStep || 1, [[1, 'Grad'], [2, 'zwei Grade']], function (v) { r.upStep = +v > 1 ? +v : undefined; }));
        if (r.kind === 'dmg' || r.kind === 'darts') kids.push(c(house, !!r.bonus, function (on) { r.bonus = on; }));
        if (r.kind === 'dmg' || r.kind === 'heal') kids.push(c('Zauberwirken-Modifikator addieren', r.kind === 'heal' ? r.mod !== false : !!r.mod, function (on) { r.mod = on; }));
        kids.push(h('button', { type: 'button', class: 'btn sm danger', text: 'Wurf entfernen', onclick: function () { d.roll.splice(d.roll.indexOf(r), 1); draw(); } }));
        box.appendChild(h('div', { class: 'editcard' }, kids));
      });
      box.appendChild(h('div', { class: 'btnrow' }, [['dmg', '+ Schaden'], ['heal', '+ Heilung']].map(function (k) {
        return h('button', { type: 'button', class: 'btn sm', text: k[1], onclick: function () { d.roll.push({ kind: k[0], label: KIND[k[0]], dice: '', type: '', bonus: k[0] === 'dmg' }); draw(); } });
      })));
      box.appendChild(hint('Zaubertricks mit Schaden wachsen automatisch auf Stufe 5, 11 und 17.'));
    }
    draw(); return box;
  }
  function spellModal(sp) {
    var isNew = !sp;
    var d = sp ? PR.clone(sp) : { id: PR.newId(), name: '', level: 0, school: '', time: '1 Aktion', range: '', duration: 'Unmittelbar', comp: 'V, G', classes: '', conc: false, ritual: false, text: '', higher: '', house: '', source: '', verbal: '', gestisch: '', effect: '', roll: [] };
    function t(label, obj, key, ph) { return field(label, h('input', { type: 'text', value: obj[key] || '', placeholder: ph || '', oninput: function (e) { obj[key] = e.target.value; } })); }
    function a(label, key, rows) { return field(label, h('textarea', { rows: String(rows), value: d[key] || '', oninput: function (e) { d[key] = e.target.value; } })); }
    function c(label, obj, key) { return h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: !!obj[key], onchange: function (e) { obj[key] = e.target.checked; } }), label]); }
    var lvls = [[0, 'Zaubertrick']].concat(PR.LV.map(function (l) { return [l, 'Grad ' + l]; }));
    function timeSelect() {
      var std = ['Aktion', 'Bonusaktion', 'Reaktion'], cur = String(d.time).replace(/^1 /, ''), custom = std.indexOf(cur) < 0;
      var input = h('input', { type: 'text', value: custom ? d.time : '', placeholder: 'z. B. 10 Minuten', 'aria-label': 'Eigener Zeitaufwand', oninput: function (e) { d.time = e.target.value; } });
      input.hidden = !custom;
      return h('div', { class: 'bf' }, [h('span', { class: 'muted small', text: 'Zeitaufwand' }), h('select', { 'aria-label': 'Zeitaufwand', onchange: function (e) { var v = e.target.value; input.hidden = v !== '*'; d.time = v === '*' ? input.value : v; } },
        std.concat(['*']).map(function (o) { return h('option', { value: o, selected: o === (custom ? '*' : cur), text: o === '*' ? 'Eigener …' : o }); })), input]);
    }
    d.roll = d.roll || [];
    if (isNew) d.roll = [{ kind: 'dmg', label: 'Schaden', dice: '', type: '', bonus: true }];
    if (!isNew && !d.roll.length) {
      var hit = known(d.name), pref = /2014|5\.1(?!\d)/.test(d.source || '') ? '2014' : '2024';
      var best = hit.filter(function (k) { return edition(k) === pref; })[0] || hit[0];
      if (best) d.roll = PR.clone(best.roll);
    }
    var form = h('div', {});
    function draw() {
      form.innerHTML = '';
      var hit = known(d.name);
      var name = h('input', { type: 'text', value: d.name || '', list: 'spellnames', autocomplete: 'off', oninput: function (e) { d.name = e.target.value; }, onchange: function () {
        var k = known(d.name); if (isNew && k.length) fillFrom(d, k[0]); else if (!k.length && !hit.length) return; draw();
      } });
      var names = {}; window.WIZ_SRD.concat(window.WIZ_SRD14).forEach(function (k) { names[k.name] = true; });
      [
        h('datalist', { id: 'spellnames' }, Object.keys(names).sort().map(function (n) { return h('option', { value: n }); })),
        h('div', { class: 'bgrid' }, [field('Name', name), select('Grad', d.level, lvls, function (v) { d.level = +v; draw(); }), t('Schule', d, 'school'), timeSelect(), t('Reichweite', d, 'range', 'z. B. 18 m'), t('Wirkungsdauer', d, 'duration'), t('Komponenten', d, 'comp'), t('Klassen', d, 'classes'), t('Herkunft', d, 'source')]),
        hit.length ? h('div', { class: 'btnrow' }, [h('span', { class: 'muted small', text: 'Bekannter Zauber, Werte übernehmen:' })].concat(hit.map(function (k) {
          return h('button', { type: 'button', class: 'btn sm', text: 'Regelstand ' + edition(k), onclick: function () { fillFrom(d, k); draw(); toast('Werte nach ' + edition(k) + ' eingetragen.'); } });
        }))) : null,
        c('Konzentration', d, 'conc'), c('Ritual', d, 'ritual'),
        a('Beschreibung', 'text', 6), a('Auf höheren Graden', 'higher', 2),
        h('div', { class: 'bgrid' }, [t('Wirkwort', d, 'verbal'), t('Geste', d, 'gestisch'), t('Hausregel oder Hinweis', d, 'house')]),
        rollEditor(d)
      ].forEach(function (el) { if (el) form.appendChild(el); });
    }
    draw();
    var m = modal(isNew ? 'Neuer Zauber' : 'Zauber bearbeiten', h('div', {}, [
      form,
      h('div', { class: 'btnrow', style: 'margin-top:14px' }, [
        h('button', { class: 'btn brass', text: 'Zauber speichern', onclick: function () {
          d.name = d.name.trim(); if (!d.name) { toast('Gib dem Zauber einen Namen.'); return; }
          d.roll = d.roll.filter(function (r) { return r.kind === 'darts' ? r.per : (r.kind === 'dmg' || r.kind === 'heal' || r.kind === 'sum') ? r.dice : true; });
          d.roll.forEach(function (r) { if (r.kind === 'dmg') { r.cantrip = d.level === 0 || undefined; if (d.level === 0) delete r.up; } });
          var list = P().content.spells;
          if (isNew) list.push(d); else list[list.indexOf(sp)] = d;
          m.close(); done();
        } }),
        h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } }),
        isNew ? null : h('button', { class: 'btn danger', text: 'Zauber löschen', onclick: function () {
          var list = P().content.spells; list.splice(list.indexOf(sp), 1); delete P().state.prepared[sp.id]; m.close(); done(); toast('„' + sp.name + '“ gelöscht.');
        } })
      ])
    ]), true);
  }
  function library() {
    var have = {}; P().content.spells.forEach(function (s) { have[s.name.toLowerCase()] = true; });
    function all() { return (lib.ed === '2014' ? [] : window.WIZ_SRD).concat(lib.ed === '2024' ? [] : window.WIZ_SRD14).sort(function (a, b) { return a.level - b.level || a.name.localeCompare(b.name, 'de') || b.source.localeCompare(a.source); }); }
    var classes = []; window.WIZ_SRD.concat(window.WIZ_SRD14).forEach(function (s) { s.classes.split(', ').forEach(function (k) { if (classes.indexOf(k) < 0) classes.push(k); }); }); classes.sort();
    var schools = []; window.WIZ_SRD.concat(window.WIZ_SRD14).forEach(function (s) { if (schools.indexOf(s.school) < 0) schools.push(s.school); }); schools.sort(function (a, b) { return a.localeCompare(b, 'de'); });
    var list = h('ul', { class: 'rows' }), count = h('p', { class: 'muted small' }), m, open = {};
    function order(a, b) {
      var name = a.name.localeCompare(b.name, 'de');
      if (lib.sort === 'school') return a.school.localeCompare(b.school, 'de') || a.level - b.level || name;
      if (lib.sort === 'name') return name;
      return a.level - b.level || name;
    }
    function draw() {
      list.innerHTML = '';
      var q = lib.q.toLowerCase();
      var hits = all().filter(function (s) { return (lib.level === '' || s.level === +lib.level) && (!lib.klass || s.classes.split(', ').indexOf(lib.klass) >= 0) && (!lib.school || s.school === lib.school) && (!q || s.name.toLowerCase().indexOf(q) >= 0); }).sort(order);
      count.textContent = hits.length + ' Zauber' + (hits.length > 60 ? ', die ersten 60 werden gezeigt. Grenze die Auswahl ein.' : '');
      hits.slice(0, 60).forEach(function (s) {
        var got = have[s.name.toLowerCase()];
        var info = h('div', { class: 'libinfo' }, [
          h('dl', {}, [['Zeitaufwand', s.time], ['Reichweite', s.range], ['Komponenten', s.comp], ['Wirkungsdauer', s.duration], ['Klassen', s.classes]].reduce(function (all, x) {
            return x[1] ? all.concat([h('dt', { text: x[0] }), h('dd', { text: x[1] })]) : all;
          }, [])),
          h('p', { text: s.text }),
          s.higher ? h('p', {}, [h('b', { text: 'Auf höheren Graden: ' }), s.higher]) : null
        ]);
        info.hidden = !open[s.id];
        var head = h('button', { type: 'button', class: 'libname', 'aria-expanded': String(!info.hidden), onclick: function () {
          info.hidden = !info.hidden; open[s.id] = !info.hidden; head.setAttribute('aria-expanded', String(!info.hidden));
        } }, [h('b', { text: s.name }), h('span', { class: 'muted small', text: (s.level ? 'Grad ' + s.level : 'Zaubertrick') + ', ' + s.school + ', ' + edition(s) })]);
        list.appendChild(h('li', { class: 'libitem' }, [h('div', { class: 'prow' }, [head,
          h('button', { class: 'btn sm' + (got ? ' ghost' : ' brass'), disabled: got, text: got ? 'vorhanden' : 'Hinzufügen', onclick: function (e) {
            P().content.spells.push(PR.clone(s)); have[s.name.toLowerCase()] = true; api.save(); e.target.disabled = true; e.target.textContent = 'vorhanden';
          } })]), info]));
      });
    }
    m = modal('Zauberbibliothek', h('div', {}, [
      h('div', { class: 'bgrid' }, [
        select('Regelstand', lib.ed, [['', '2014 und 2024'], ['2014', '2014'], ['2024', '2024']], function (v) { lib.ed = v; draw(); }),
        field('Suche', h('input', { type: 'text', value: lib.q, oninput: function (e) { lib.q = e.target.value; draw(); } })),
        select('Grad', lib.level, [['', 'alle'], [0, 'Zaubertrick'], [1, 'Grad 1'], [2, 'Grad 2'], [3, 'Grad 3'], [4, 'Grad 4']], function (v) { lib.level = v; draw(); }),
        select('Klasse', lib.klass, [['', 'alle']].concat(classes.map(function (k) { return [k, k]; })), function (v) { lib.klass = v; draw(); }),
        select('Schule', lib.school, [['', 'alle']].concat(schools.map(function (k) { return [k, k]; })), function (v) { lib.school = v; draw(); }),
        select('Sortieren nach', lib.sort, [['level', 'Grad'], ['school', 'Schule'], ['name', 'Name']], function (v) { lib.sort = v; draw(); })
      ]), count, h('p', { class: 'muted small', text: 'Tippe auf einen Zauber, um die Beschreibung zu lesen.' }), list,
      h('div', { class: 'libfoot' }, [h('p', { class: 'muted small', text: 'Enthält Material aus den Systemreferenzdokumenten 5.1 und 5.2.1 von Wizards of the Coast LLC (dndbeyond.com/srd), lizenziert unter CC BY 4.0. Die SRD enthalten nicht alle Zauber der Spielerhandbücher.' }),
        h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); api.render(); } })])
    ]), true);
    draw();
  }
  function zauber(root) {
    var list = P().content.spells.slice().sort(function (a, b) { return a.level - b.level || a.name.localeCompare(b.name, 'de'); });
    var ul = h('ul', { class: 'rows' }, list.map(function (s) {
      var li = h('li', { 'data-n': s.name.toLowerCase() }, [h('button', { class: 'rowbtn', onclick: function () { spellModal(s); } }, [h('span', { class: 'nm', text: s.name }), h('span', { class: 'muted', text: s.level ? 'Grad ' + s.level : 'Zaubertrick' })])]);
      if (spellQ && s.name.toLowerCase().indexOf(spellQ) < 0) li.hidden = true;
      return li;
    }));
    root.appendChild(panel('Zauber (' + list.length + ')', [
      h('div', { class: 'btnrow', style: 'margin-bottom:10px' }, [
        h('button', { class: 'btn brass', text: 'Aus Bibliothek hinzufügen', onclick: library }),
        h('button', { class: 'btn', text: 'Zauber selbst anlegen', onclick: function () { spellModal(null); } }),
        h('input', { type: 'text', class: 'search', placeholder: 'Zauber suchen', 'aria-label': 'Zauber suchen', value: spellQ, oninput: function (e) { spellQ = e.target.value.toLowerCase(); Array.prototype.forEach.call(ul.children, function (li) { li.hidden = li.getAttribute('data-n').indexOf(spellQ) < 0; }); } })
      ]),
      list.length ? ul : h('div', { class: 'empty', text: 'Noch keine Zauber. Lege den ersten mit „Zauber anlegen“ an.' })
    ]));
  }

  /* ---------- Waffen und Merkmale ---------- */
  function chargeFields(x) {
    return [num('Aufladungen', x, 'uses', 0, 99, '', function () { delete x.usesPb; }), +x.uses > 0 ? select('Zurück nach', x.reset || 'lang', RESET, function (v) { x.reset = v; done(); }) : null];
  }
  function rangeOf(w) {
    var thrown = /Wurfwaffe \(Reichweite ([^)]+)\)/.exec(w.props), shot = /Geschosse \(Reichweite ([^,)]+)/.exec(w.props);
    if (w.ranged && shot) return shot[1] + ' m';
    var reach = /Weitreichend/.test(w.props) ? '3 m' : '1,5 m';
    return thrown ? reach + ', Wurf ' + thrown[1] + ' m' : reach;
  }
  /* Reichweite aus Nahkampf und Fernkampf/Wurf zusammensetzen. Schreibweise wie bisher („1,5 m, Wurf 6 / 18 m“), die Battlemap liest sie aus. */
  var NEAR = ['1,5', '3', '4,5', '6', '9'], FAR = ['3 / 9', '6 / 18', '7,5 / 30', '9 / 27', '9 / 36', '12 / 36', '12 / 48', '15 / 45', '18 / 54', '24 / 96', '30 / 120', '36 / 108', '45 / 180', '60 / 240', '90 / 360'];
  function rangeParse(r) { var m = /^(?:(\d+(?:,\d+)?) m)?(?:(?:, Wurf |^)(\d+(?:,\d+)?) ?\/ ?(\d+(?:,\d+)?) m)?$/.exec(String(r || '').trim()); return m ? { near: m[1] || '', far: m[2] ? m[2] + ' / ' + m[3] : '' } : null; }
  function rangeText(p) { return p.near && p.far ? p.near + ' m, Wurf ' + p.far + ' m' : p.near ? p.near + ' m' : p.far ? p.far + ' m' : ''; }
  function rangeSelect(w) {
    var box = h('div', { class: 'bf wide rangebox' });
    function draw(own) {
      var p = rangeParse(w.range), free = own || !p; box.textContent = ''; box.appendChild(h('span', { class: 'muted small', text: 'Reichweite' + (w.range ? ': ' + w.range : '') }));
      function sel(label, key, list) { var l = list.slice(); if (p && p[key] && l.indexOf(p[key]) < 0) l.push(p[key]); return h('label', {}, [h('span', { class: 'muted small', text: label }), h('select', { 'aria-label': label, onchange: function (e) { var q = rangeParse(w.range) || { near: '', far: '' }; q[key] = e.target.value; w.range = rangeText(q); api.save(); draw(); } }, [''].concat(l).map(function (o) { return h('option', { value: o, selected: p ? o === p[key] : !o, text: o ? o + ' m' : 'keine' }); }))]); }
      if (free) { box.appendChild(h('div', { class: 'subrow' }, [h('input', { type: 'text', value: w.range || '', placeholder: 'z. B. 18 m', 'aria-label': 'Eigene Reichweite', oninput: function (e) { w.range = e.target.value; api.save(); } }), h('button', { type: 'button', class: 'btn sm', text: 'Zur Auswahl', onclick: function () { if (!rangeParse(w.range)) w.range = ''; api.save(); draw(); } })])); return; }
      var add = h('input', { type: 'number', step: '0.5', value: '1.5', inputmode: 'decimal', 'aria-label': 'Meter dazu' });
      function plus(sign) { return function () { var n = parseFloat(String(add.value).replace(',', '.')) * sign; if (!n) return; w.range = String(w.range || '').replace(/\d+(?:,\d+)?/g, function (x) { return String(Math.max(0.5, Math.round((parseFloat(x.replace(',', '.')) + n) * 10) / 10)).replace('.', ','); }); api.save(); draw(); }; }
      box.appendChild(h('div', { class: 'rangegrid' }, [sel('Nahkampf', 'near', NEAR), sel('Fernkampf oder Wurf (normal / maximal)', 'far', FAR)]));
      box.appendChild(h('div', { class: 'btnrow rangeadd' }, [add, h('span', { class: 'small', text: 'm' }), h('button', { type: 'button', class: 'btn sm', disabled: !w.range, text: 'Dazurechnen', onclick: plus(1) }), h('button', { type: 'button', class: 'btn sm', disabled: !w.range, text: 'Abziehen', onclick: plus(-1) }), h('button', { type: 'button', class: 'btn sm ghost', text: 'Eigene …', onclick: function () { draw(true); } })]));
    }
    draw(); return box;
  }
  function fromDb(d) {
    var a = P().char.abilities, finesse = /Finesse/.test(d.props);
    var note = [d.props.replace(/ \(Reichweite [^)]*\)/g, ''), d.mastery ? 'Meisterschaft: ' + d.mastery : ''].filter(Boolean).join(', ');
    return { id: PR.newId(), name: d.name, abil: finesse ? (a.DEX >= a.STR ? 'DEX' : 'STR') : d.ranged ? 'DEX' : 'STR', prof: true, addMod: true, act: 'aktion', dice: d.dice, atkBonus: 0, type: d.type, magic: false, uses: 0, reset: 'lang', range: rangeOf(d), note: note };
  }
  function weaponLibrary() {
    var f = { q: '', cat: '', ed: '' }, open = h('ul', { class: 'rows' }), m;
    var all = window.WIZ_merge(window.WIZ_WEAPONDB, window.WIZ_WEAPONDB14, function (d) { return [d.name, d.dice, d.kg, d.props.replace(/, (Pfeil|Bolzen|Kugel|Blasrohrpfeil)\)/, ')')].join('|'); });
    all.sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
    function draw() {
      open.innerHTML = '';
      all.filter(function (d) { return (!f.ed || d.ed === f.ed || d.ed === 'beide') && (!f.q || d.name.toLowerCase().indexOf(f.q) >= 0) && (!f.cat || f.cat === (d.war ? 'k' : 'e') + (d.ranged ? 'f' : 'n')); }).forEach(function (d) {
        open.appendChild(h('li', { class: 'prow' }, [h('span', { class: 'libname' }, [h('b', { text: d.name }), h('span', { class: 'muted small', text: [d.dice.replace('d', 'W') + ' ' + d.type, d.props, d.mastery ? 'Meisterschaft: ' + d.mastery : '', d.kg ? String(d.kg).replace('.', ',') + ' kg' : '', d.ed === 'beide' ? 'Regeln 2014 und 2024' : 'Regeln ' + d.ed].filter(Boolean).join(', ') })]),
          h('button', { class: 'btn sm brass', text: 'Hinzufügen', onclick: function (e) { P().content.weapons.push(fromDb(d)); api.save(); e.target.textContent = 'Noch eine'; toast(d.name + ' hinzugefügt.'); } })]));
      });
    }
    m = modal('Waffenliste', h('div', {}, [
      h('div', { class: 'bgrid' }, [
        field('Suche', h('input', { type: 'text', oninput: function (e) { f.q = e.target.value.toLowerCase(); draw(); } })),
        select('Art', '', [['', 'alle'], ['en', 'Einfach, Nahkampf'], ['ef', 'Einfach, Fernkampf'], ['kn', 'Kriegswaffe, Nahkampf'], ['kf', 'Kriegswaffe, Fernkampf']], function (v) { f.cat = v; draw(); }),
        select('Regelstand', '', [['', 'beide'], ['2024', '2024'], ['2014', '2014']], function (v) { f.ed = v; draw(); })
      ]),
      hint('„Geübt“ ist vorausgewählt. Prüfe das passend zu deiner Klasse.'), open,
      h('div', { class: 'libfoot' }, [h('p', { class: 'muted small', text: 'SRD 5.1 (2014) und 5.2.1 (2024) von Wizards of the Coast LLC, CC BY 4.0.' }), h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); api.render(); } })])
    ]), true);
    draw();
  }
  function waffen(root) {
    var list = P().content.weapons, box = h('div', { class: 'listed' });
    list.forEach(function (w, i) {
      box.appendChild(h('div', { class: 'editcard' }, [
        h('div', { class: 'bgrid' }, [
          text('Name', w, 'name'),
          select('Aktionsart', w.act || '', ACT, function (v) { w.act = v; done(); }),
          select('Attribut', w.abil, abilOptions(), function (v) { w.abil = v; done(); }),
          num('Zusätzlicher Angriffsbonus', w, 'atkBonus', -10, 20),
          typeSelect('Schadensart', w, 'type', api.save),
          rangeSelect(w), text('Notiz', w, 'note')
        ].concat(chargeFields(w))),
        diceBuilder('Schadenswürfel', w, 'dice', api.save),
        h('div', { class: 'btnrow' }, [check('geübt', w, 'prof'), check('Attributsmodifikator zum Schaden', w, 'addMod'), check('magisch', w, 'magic'),
          h('button', { class: 'btn sm danger', text: 'Entfernen', onclick: function () { list.splice(i, 1); done(); } })])
      ]));
    });
    box.appendChild(h('button', { class: 'btn brass', text: 'Waffe aus Liste wählen', style: 'margin-right:8px', onclick: weaponLibrary }));
    box.appendChild(h('button', { class: 'btn', text: 'Eigene Waffe oder Angriff', onclick: function () { list.push({ id: PR.newId(), name: 'Neue Waffe', abil: 'STR', prof: true, addMod: true, act: 'aktion', dice: '1d6', atkBonus: 0, type: 'Wucht', magic: false, uses: 0, reset: 'lang', range: '1,5 m', note: '' }); done(); } }));
    root.appendChild(panel('Waffen und Angriffe', [hint('Auch magische Gegenstände mit Aufladungen passen hierher.'), box]));
  }
  function begleiter(root) {
    var C = P().char, list = C.companions, DEF = window.WIZ_DMG_TYPES.concat(['Nichtmagische Angriffe']);
    /* Vorlagen: Angriff mit Attribut und Übungsbonus 2 oder eine Fertigkeit. Alles bleibt danach änderbar. */
    function addRoll(c, v) {
      var i = +v.slice(1), a, s;
      if (v[0] === 'a') { a = window.WIZ_COMP_ATK[i]; var m = +c.mods[a[3]] || 0; c.rolls.push({ name: a[0], bonus: m + 2, dice: a[1] + (m ? (m > 0 ? '+' : '') + m : ''), type: a[2], magic: false }); }
      else if (v[0] === 's') { s = window.WIZ_SKILLS[i]; c.rolls.push({ name: s.name, bonus: (+c.mods[s.abil] || 0) + 2, dice: '', type: '', magic: false }); }
      else c.rolls.push({ name: 'Eigener Wurf', bonus: 0, dice: '', type: '', magic: false });
      done();
    }
    function optgroup(label, items) { return h('optgroup', { label: label }, items.map(function (o) { return h('option', { value: o[0], text: o[1] }); })); }
    list.forEach(function (c, i) {
      root.appendChild(panel(c.name || 'Begleiter', [
        h('div', { class: 'bgrid' }, [text('Name', c, 'name'), combo('Art', c, 'kind', window.WIZ_VOR.wesen), num('Rüstungsklasse', c, 'ac', 1, 40), num('Maximale TP', c, 'hpMax', 1, 999), combo('Bewegungsrate', c, 'speed', window.WIZ_VOR.tempo), num('Passive Wahrnehmung', c, 'pp', 1, 40)]),
        check('Magisches Wesen', c, 'magic'),
        h('div', { class: 'bgrid', style: 'margin-top:10px' }, [multi('Empfindlich gegen', c, 'vuln', DEF), multi('Resistent gegen', c, 'resist', DEF), multi('Immun gegen', c, 'immun', DEF.concat(window.WIZ_SRDDATA.conditions.map(function (x) { return x.name; }))), multi('Sprachen', c, 'langs', window.WIZ_SRDDATA.languages.concat(['Versteht, spricht aber nicht', 'Telepathie']))]),
        h('h3', { style: 'margin:16px 0 6px', text: 'Modifikatoren' }),
        h('div', { class: 'bgrid' }, window.WIZ_ABILITIES.map(function (a) { return num(a.name, c.mods, a.id, -5, 15); })),
        h('h3', { style: 'margin:16px 0 6px', text: 'Angriffe und weitere Würfe' }),
        hint('Ein Wurf ohne Schadenswürfel ist zum Beispiel eine Fertigkeit oder ein geübter Rettungswurf.'),
        h('div', { class: 'listed' }, c.rolls.map(function (r, n) {
          return h('div', { class: 'editcard' }, [h('div', { class: 'bgrid' }, [text('Name', r, 'name'), num('Bonus auf den Wurf', r, 'bonus', -10, 30), typeSelect('Schadensart', r, 'type', api.save)]), diceBuilder('Schadenswürfel', r, 'dice', api.save), check('Magischer Angriff', r, 'magic'), h('button', { class: 'btn sm danger', text: 'Entfernen', onclick: function () { c.rolls.splice(n, 1); done(); } })]);
        })),
        h('select', { class: 'addsel', 'aria-label': 'Angriff oder Fähigkeit hinzufügen', onchange: function (e) { if (e.target.value) addRoll(c, e.target.value); } }, [h('option', { value: '', text: 'Angriff oder Fähigkeit hinzufügen …' }), h('option', { value: 'e', text: 'Eigener Wurf' }),
          optgroup('Angriffe', window.WIZ_COMP_ATK.map(function (a, k) { return ['a' + k, a[0] + ' (' + a[1].replace('d', 'W') + ' ' + a[2] + ')']; })), optgroup('Fertigkeiten', window.WIZ_SKILLS.map(function (s, k) { return ['s' + k, s.name]; }))]),
        h('h3', { style: 'margin:16px 0 6px', text: 'Zähler' }),
        h('div', { class: 'listed' }, c.marks.map(function (k, n) { return h('div', { class: 'markedit' }, [text('Bezeichnung', k, 'name'), num('Stand', k, 'n', 0, 999), h('button', { class: 'btn ghost', text: '✕', 'aria-label': 'Zähler entfernen', onclick: function () { c.marks.splice(n, 1); done(); } })]); })),
        h('button', { class: 'btn sm', text: 'Zähler hinzufügen', onclick: function () { c.marks.push({ name: 'Punkte', n: 0 }); done(); } }),
        h('div', { style: 'margin-top:16px' }, [area('Notiz', c, 'note', 3)]),
        h('div', { style: 'margin-top:12px' }, [imagePicker('Bild', 'img', c)]),
        h('div', { class: 'btnrow', style: 'margin-top:16px' }, [h('button', { class: 'btn sm danger', text: 'Begleiter entfernen', onclick: function () { confirmDo('Begleiter entfernen', (c.name || 'Der Begleiter') + ' wird mit allen Werten gelöscht.', 'Entfernen', function () { list.splice(i, 1); delete P().state.compHp[c.id]; done(); }); } })])
      ]));
    });
    root.appendChild(panel(list.length ? 'Weiterer Begleiter' : 'Begleiter', [hint('Reittier, Vertrauter oder ein magischer Busch: Jeder Begleiter bekommt auf der Seite „Held“ eine eigene Karte mit TP und Würfen.'), h('select', { class: 'addsel', id: 'beastSel', 'aria-label': 'Tier aus Vorlage', onchange: function (e) { var b = window.WIZ_BEASTS[+e.target.value]; if (e.target.value === '' || !b) return; list.push(Object.assign(JSON.parse(JSON.stringify(b)), { id: PR.newId(), vuln: '', resist: '', immun: '', magic: false, langs: '', img: '', marks: [] })); done(); } }, [h('option', { value: '', text: 'Tier aus Vorlage …' })].concat(window.WIZ_BEASTS.map(function (b, k) { return h('option', { value: String(k), text: b.name + ' (RK ' + b.ac + ', TP ' + b.hpMax + ')' }); }))), h('button', { class: 'btn brass', text: 'Eigener Begleiter', onclick: function () { list.push({ id: PR.newId(), name: 'Neuer Begleiter', kind: '', ac: 10, hpMax: 10, speed: '9 m', pp: 10, vuln: '', resist: '', immun: '', magic: false, langs: '', note: '', img: '', mods: { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 }, rolls: [], marks: [] }); done(); } })]));
  }
  var openFeat = null;
  /* Klassenmerkmal übernehmen, mit Voreinstellungen (Würfel, Aufladungen, Auswahl) aus den handgepflegten Vorlagen */
  function addTemplate(t) {
    var groups = P().content.features, x = window.WIZ_TEMPLATES.filter(function (y) { return y.klass === t.klass && y.name === t.name; })[0] || {}, g = featureGroup('Klassenmerkmale');
    var it = { id: PR.newId(), name: t.name, text: t.text, act: x.act || t.act || '', options: x.options ? x.options.slice() : [], range: x.range || window.WIZ_rangeGuess(t.text) };
    ['scale', 'uses', 'reset', 'dice', 'dtype', 'heal', 'addLevel', 'magic', 'slot', 'upDice', 'upMax', 'fxSwitch'].forEach(function (k) { if (x[k] !== undefined) it[k] = x[k]; });
    if (x.fx) it.fx = x.fx.map(function (e) { return { on: [].concat(e.on), how: e.how, val: +e.val || 0, from: e.from || '', vs: e.vs || '' }; });
    g.items.push(it); if (x.trait) P().char.traits[x.trait] = true;
  }

  /* ---------- Stufenaufstieg ---------- */
  var levelBack = null;
  function levelModal() {
    var C = P().char, S = P().state, from = C.level, to = from + 1, m;
    if (from >= 20) { toast('Stufe 20 ist das Maximum.'); return; }
    var hits = window.WIZ_SRDDATA.classes.filter(function (k) { return String(C.klass).indexOf(k.name) >= 0; }), K = hits.length === 1 ? hits[0] : null;
    var asi = [4, 8, 12, 16, 19].concat(K && K.name === 'Kämpfer' ? [6, 14] : K && K.name === 'Schurke' ? [10] : []).indexOf(to) >= 0;
    var up = {}, d = { base: C.hitDie / 2 + 1, how: 'Durchschnitt', ed: '2024', prep: C.prepMax, pick: {} }, body = h('div', { class: 'levelform' });
    var a = K ? slotsFor(K.caster, from) : null, b = K ? slotsFor(K.caster, to) : null, slots = {};
    PR.LV.forEach(function (l, i) { slots[l] = Math.max(0, (+C.slotsMax[l] || 0) + (K ? b[i] - a[i] : 0)); });
    var subname = (/\(([^)]+)\)/.exec(C.klass) || [])[1] || '';
    d.sub = C.subclass || '';
    P().content.features.forEach(function (g) { g.items.forEach(function (x) { if (/^Unterklasse: /.test(x.name)) subname += ' ' + x.name.slice(13); }); });
    var noted = subname;
    function stems() { return (d.sub || noted).toLowerCase().split(/[^a-zäöüß]+/).filter(function (w) { return w.length > 4 && !/^(schule|zirkel|pfad|domäne|kreis|kolleg|unterklasse|tradition|krieger|schwur|zauberei|magie)$/.test(w); }).map(function (w) { return w.slice(0, 7); }); }
    function have(n) { return P().content.features.some(function (g) { return g.items.some(function (x) { return x.name === n; }); }); }
    function known2(t) { var n = t.name.toLowerCase(); return P().content.features.some(function (g) { return g.items.some(function (x) { return (x.name + ' ' + x.text).toLowerCase().indexOf(n) >= 0; }); }); }
    /* In den Grundregeln steht je Klasse genau eine Unterklasse (srd) */
    function mySub(t) {
      var e = window.WIZ_SUBCLASSES.filter(function (x) { return x.klass === K.name && x.name === d.sub; })[0];
      return e ? !!e.srd : stems().some(function (w) { return t.sub.toLowerCase().indexOf(w) >= 0; });
    }
    function mine(t) { return !known2(t) && (!t.sub || mySub(t)); }
    function found() { return K ? window.WIZ_CLASSFEATURES.filter(function (t) { return t.klass === K.name && t.ed === d.ed && t.level === to && t.name !== 'Attributswerterhöhung' && !have(t.name); }) : []; }
    function modOf(id, add) { return D.abilityMod(C.abilities[id] + (add ? up[id] || 0 : 0)); }
    function gain() { return Math.max(1, d.base + modOf('CON', true)) + (modOf('CON', true) - modOf('CON')) * from; }
    function row(title, kids) { return h('section', { class: 'lvsec' }, [h('h3', { text: title })].concat(kids)); }
    function draw() {
      body.innerHTML = '';
      var spent = Object.keys(up).reduce(function (n, k) { return n + up[k]; }, 0);
      body.appendChild(row('Trefferpunkte', [
        h('p', {}, ['TP-Maximum ' + C.hpMax + ' → ', h('b', { class: 'num', text: String(C.hpMax + gain()) }), h('span', { class: 'muted small', text: '  (' + d.how + ' ' + d.base + ', Konstitution ' + D.signed(modOf('CON', true)) + (modOf('CON', true) !== modOf('CON') ? ', dazu ' + (modOf('CON', true) - modOf('CON')) * from + ' für die bisherigen Stufen' : '') + ')' })]),
        h('div', { class: 'btnrow' }, [
          h('button', { class: 'btn sm' + (d.how === 'Durchschnitt' ? ' brass' : ''), text: 'Durchschnitt (' + (C.hitDie / 2 + 1) + ')', onclick: function () { d.base = C.hitDie / 2 + 1; d.how = 'Durchschnitt'; draw(); } }),
          h('button', { class: 'btn sm' + (d.how === 'Gewürfelt' ? ' brass' : ''), text: 'W' + C.hitDie + ' würfeln', onclick: function () { d.base = D.randInt(C.hitDie); d.how = 'Gewürfelt'; draw(); } }),
          h('label', { class: 'sw' }, ['eigener Wurf ', h('input', { type: 'number', inputmode: 'numeric', class: 'tiny', min: '1', max: String(C.hitDie), value: String(d.base), 'aria-label': 'Eigener Wurf', onchange: function (e) { d.base = Math.max(1, Math.min(C.hitDie, Math.round(+e.target.value) || 1)); d.how = 'Eigener Wurf'; draw(); } })])
        ]),
        h('p', { class: 'muted small', text: 'Trefferwürfel ' + C.hitDiceMax + ' → ' + (C.hitDiceMax + 1) + (D.profBonus(to) !== D.profBonus(from) ? '. Übungsbonus ' + D.signed(D.profBonus(from)) + ' → ' + D.signed(D.profBonus(to)) : '') + '.' })
      ]));
      if (asi) body.appendChild(row('Attributswerte (' + spent + ' von 2 Punkten)', [
        h('div', { class: 'btnrow' }, window.WIZ_ABILITIES.map(function (x) { var v = C.abilities[x.id], u = up[x.id] || 0; return h('button', { class: 'btn sm' + (u ? ' brass' : ''), text: x.short + ' ' + (v + u) + (u ? ' (+' + u + ')' : ''), 'aria-label': x.name + ' erhöhen', onclick: function () { if (spent < 2 && v + u < 20) up[x.id] = u + 1; else if (u) up[x.id] = 0; else return; draw(); } }); })),
        hint('Tippen erhöht um 1, noch mal tippen um 2, dann zurück. Nimmst du ein Talent, lass die Punkte frei und wähle es danach unter „Merkmale“.')
      ]));
      if (!K) body.appendChild(row('Zauberplätze und Merkmale', [hint(hits.length ? 'Bei mehreren Klassen rechnet die App nichts vor. Trage Zauberplätze und Merkmale danach selbst ein.' : 'Deine Klasse steht nicht in den Grundregeln. Trage Zauberplätze und Merkmale danach selbst ein.')]));
      else {
        if (K.caster) body.appendChild(row('Zauberplätze', [
          h('div', { class: 'btnrow lvslots' }, PR.LV.filter(function (l) { return slots[l] || +C.slotsMax[l]; }).map(function (l) { var o = +C.slotsMax[l] || 0; return h('span', { class: 'badge' + (slots[l] !== o ? ' p' : ''), text: 'Grad ' + l + ': ' + (slots[l] !== o ? o + ' → ' : '') + slots[l] }); })),
          d.prep !== null && d.prep !== undefined ? h('label', { class: 'sw' }, ['Vorbereitbare Zauber ', h('input', { type: 'number', inputmode: 'numeric', class: 'tiny', min: '0', value: String(d.prep), 'aria-label': 'Vorbereitbare Zauber', onchange: function (e) { d.prep = Math.max(0, Math.round(+e.target.value) || 0); } }), h('span', { class: 'muted small', text: ' (dein eigener Wert, bitte prüfen)' })]) : null,
          K.name === 'Magier' ? hint('Als Magier trägst du zwei neue Zauber ins Zauberbuch ein, unter „Zauber“.') : null
        ]));
        if (to >= window.WIZ_subLevel(K.name, d.ed) && !C.subclass) body.appendChild(row('Unterklasse', [
          select('Unterklasse wählen', d.sub, [['', 'später wählen']].concat(window.WIZ_SUBCLASSES.filter(function (x) { return x.klass === K.name && (x.ed === 'beide' || x.ed === d.ed); }).map(function (x) { return [x.name, x.name]; })), function (v) { d.sub = v; d.pick = {}; draw(); }),
          d.sub ? h('p', { class: 'small', text: window.WIZ_SUBCLASSES.filter(function (x) { return x.klass === K.name && x.name === d.sub; })[0].text }) : hint('Ab Stufe ' + window.WIZ_subLevel(K.name, d.ed) + ' gehört eine Unterklasse dazu, bei dir ist noch keine eingetragen. Eine eigene trägst du unter „Grundwerte“ ein.')
        ]));
        var F = found();
        body.appendChild(row('Neue Merkmale auf Stufe ' + to, [
          h('div', { class: 'btnrow' }, ['2024', '2014'].map(function (e) { return h('button', { class: 'btn sm' + (d.ed === e ? ' brass' : ''), text: 'Regeln ' + e, onclick: function () { d.ed = e; if (!C.subclass && !window.WIZ_SUBCLASSES.some(function (x) { return x.name === d.sub && x.klass === K.name && (x.ed === 'beide' || x.ed === e); })) d.sub = ''; draw(); } }); })),
          F.length ? h('ul', { class: 'rows' }, F.map(function (t) { var key = t.ed + t.name; if (d.pick[key] === undefined) d.pick[key] = mine(t); return h('li', {}, [h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: d.pick[key], onchange: function (e) { d.pick[key] = e.target.checked; } }), h('b', { text: t.name }), t.sub ? h('span', { class: 'muted small', text: ' ' + t.sub }) : null, known2(t) ? h('span', { class: 'muted small', text: ' (steht schon in deinen Merkmalen)' }) : null]), h('details', { class: 'cond' }, [h('summary', { text: 'Beschreibung' }), h('p', { text: t.text })])]); })) : hint('In den Grundregeln steht für diese Stufe nichts Neues. Merkmale deiner Unterklasse stehen in deinem Buch.')
        ]));
      }
      body.appendChild(h('div', { class: 'btnrow', style: 'margin-top:16px' }, [h('button', { class: 'btn brass', text: 'Auf Stufe ' + to + ' aufsteigen', onclick: apply }), h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })]));
    }
    function apply() {
      levelBack = { id: P().id, to: to, json: JSON.stringify({ char: C, content: P().content, hp: S.hp, hitDice: S.hitDice }) };
      var g = gain(), list = found().filter(function (t) { return d.pick[t.ed + t.name]; });
      Object.keys(up).forEach(function (k) { C.abilities[k] += up[k]; });
      C.level = to; C.hpMax += g; if (S.hp > 0) S.hp += g; C.hitDiceMax = Math.min(20, C.hitDiceMax + 1); S.hitDice = Math.min(C.hitDiceMax, S.hitDice + 1);
      if (K && K.caster) PR.LV.forEach(function (l) { C.slotsMax[l] = slots[l]; S.slotsUsed[l] = Math.min(S.slotsUsed[l] || 0, slots[l]); });
      C.prepMax = d.prep; list.forEach(addTemplate);
      if (K && !C.subclass && d.sub) setSubclass(C, window.WIZ_SUBCLASSES.filter(function (x) { return x.klass === K.name && x.name === d.sub; })[0]);
      m.close(); api.save(); api.levelFx(from, to, '+' + g + ' TP' + (list.length ? ', ' + list.length + (list.length === 1 ? ' neues Merkmal' : ' neue Merkmale') : ''));
    }
    m = modal('Aufstieg auf Stufe ' + to, body, true); draw();
  }
  function levelButtons() {
    var cur = P(), can = levelBack && levelBack.id === cur.id && levelBack.to === cur.char.level;
    return h('div', { class: 'btnrow', style: 'margin-top:12px' }, [
      h('button', { class: 'btn brass', disabled: cur.char.level >= 20, text: '⚒ Auf Stufe ' + Math.min(20, cur.char.level + 1) + ' aufsteigen', onclick: levelModal }),
      can ? h('button', { class: 'btn', text: 'Aufstieg zurücknehmen', onclick: function () { var o = JSON.parse(levelBack.json), p = PR.clone(P()); p.char = o.char; p.content = o.content; p.state.hp = Math.min(p.state.hp, o.hp); p.state.hitDice = o.hitDice; levelBack = null; api.add(p); toast('Wieder Stufe ' + o.char.level + '.'); } }) : null
    ]);
  }
  function templates() {
    var groups = P().content.features, m, list = h('ul', { class: 'rows cflist' }), count = h('p', { class: 'muted small' });
    var own = String(P().char.klass || ''), level = +P().char.level || 1;
    var classes = [];
    window.WIZ_CLASSFEATURES.forEach(function (t) { if (classes.indexOf(t.klass) < 0) classes.push(t.klass); });
    var f = { q: '', ed: '2024', upTo: true, klass: classes.filter(function (k) { return own.indexOf(k) >= 0; })[0] || '' };
    var all = window.WIZ_CLASSFEATURES.concat(window.WIZ_TEMPLATES.filter(function (t) { return !window.WIZ_CLASSFEATURES.some(function (c) { return c.klass === t.klass && c.name === t.name; }); }));
    function has(name) { return groups.some(function (g) { return g.items.some(function (x) { return x.name === name; }); }); }
    function add(t) { addTemplate(t); api.save(); }
    function draw() {
      list.innerHTML = '';
      var found = all.filter(function (t) {
        return (!f.klass || t.klass === f.klass) && (!t.ed || t.ed === f.ed) && (!f.upTo || !t.level || t.level <= level) && (!f.q || (t.name + ' ' + (t.sub || '')).toLowerCase().indexOf(f.q) >= 0);
      }).sort(function (a, b) { return a.klass.localeCompare(b.klass, 'de') || (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name, 'de'); });
      count.textContent = found.length + ' Merkmale. Tippe auf einen Namen für die Beschreibung.';
      found.forEach(function (t) {
        var body = h('div', { class: 'preview', text: t.text }); body.hidden = true;
        var done = has(t.name);
        list.appendChild(h('li', {}, [h('div', { class: 'prow' }, [
          h('button', { class: 'libname rowbtn', onclick: function () { body.hidden = !body.hidden; } }, [h('b', { text: t.name }), h('span', { class: 'muted small', text: [t.level ? 'Stufe ' + t.level : '', t.klass, t.sub ? 'Unterklasse ' + t.sub : ''].filter(Boolean).join(', ') })]),
          h('button', { class: 'btn sm brass', disabled: done, text: done ? 'hinzugefügt' : 'Hinzufügen', onclick: function (e) { add(t); e.target.disabled = true; e.target.textContent = 'hinzugefügt'; } })
        ]), body]));
      });
    }
    var upTo = h('input', { type: 'checkbox', checked: true, onchange: function (e) { f.upTo = e.target.checked; draw(); } });
    m = modal('Klassenmerkmale aus den Grundregeln', h('div', {}, [
      h('div', { class: 'bgrid' }, [
        field('Suche', h('input', { type: 'text', 'aria-label': 'Suche', oninput: function (e) { f.q = e.target.value.toLowerCase(); draw(); } })),
        select('Klasse', f.klass, [['', 'alle']].concat(classes.map(function (k) { return [k, k]; })), function (v) { f.klass = v; draw(); }),
        select('Regelstand', f.ed, [['2024', '2024'], ['2014', '2014']], function (v) { f.ed = v; draw(); })
      ]),
      h('label', { class: 'check' }, [upTo, ' nur bis Stufe ' + level]),
      count, list,
      h('div', { class: 'libfoot' }, [h('p', { class: 'muted small', text: 'SRD 5.2.1 (2024) und 5.1 (2014) von Wizards of the Coast LLC, CC BY 4.0.' }), h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); api.render(); } })])
    ]), true);
    draw();
  }
  function subclasses() {
    var C = P().char, m, list = h('ul', { class: 'rows cflist' }), own = String(C.klass || '');
    var classes = [];
    window.WIZ_SUBCLASSES.forEach(function (t) { if (classes.indexOf(t.klass) < 0) classes.push(t.klass); });
    var f = { ed: '', klass: classes.filter(function (k) { return own.indexOf(k) >= 0; })[0] || '' };
    function draw() {
      list.innerHTML = '';
      window.WIZ_SUBCLASSES.forEach(function (t) {
        if ((f.klass && t.klass !== f.klass) || (f.ed && t.ed !== 'beide' && t.ed !== f.ed)) return;
        var done = subParts(C).indexOf(t.name) >= 0;
        list.appendChild(h('li', {}, [h('div', { class: 'prow' }, [
          h('div', { class: 'libname' }, [h('b', { text: t.name }), h('span', { class: 'muted small', text: t.klass + ', engl. ' + t.en + (t.book ? ', ' + t.book : t.ed === '2024' ? ', Handbuch 2024' : t.ed === '2014' ? ', Handbuch 2014' : '') + (t.srd ? ', Merkmale als Vorlage vorhanden' : '') }), h('span', { class: 'small', text: t.text })]),
          h('button', { class: 'btn sm brass', disabled: done, text: done ? 'gewählt' : 'Wählen', onclick: function () { setSubclass(C, t); api.save(); m.close(); api.render(); toast(t.name + ' gewählt.'); } })
        ])]));
      });
    }
    m = modal('Unterklasse wählen', h('div', {}, [
      h('div', { class: 'bgrid' }, [
        select('Klasse', f.klass, [['', 'alle']].concat(classes.map(function (k) { return [k, k]; })), function (v) { f.klass = v; draw(); }),
        select('Regelstand', f.ed, [['', 'alle'], ['2024', '2024'], ['2014', '2014']], function (v) { f.ed = v; draw(); })
      ]),
      hint('Nichts Passendes dabei? Schreib den Namen unter „Grundwerte“ einfach selbst ins Feld. Kurzbeschreibungen in eigenen Worten. Deutsche Namen können vom Buch abweichen. Die Merkmale aus deinem Buch trägst du in der Gruppe „Unterklasse“ über „Merkmal hinzufügen“ ein.'),
      list,
      h('div', { class: 'libfoot' }, [h('span'), h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); api.render(); } })])
    ]), true);
    draw();
  }
  /* Eigenen Text an Überschriften in einzelne Merkmale zerlegen */
  function splitFeatures(src) {
    var lines = String(src).replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); });
    var out = [], cur = null, prev = '', gap = true;
    lines.forEach(function (l, i) {
      if (!l) { gap = true; return; }
      var next = lines.slice(i + 1).filter(Boolean)[0] || '';
      var head = l.length <= 48 && /^[0-9A-ZÄÖÜ]/.test(l) && !/[.,:;!?\-]$/.test(l) && next.length > l.length && (!prev || /[.!?:]$/.test(prev));
      if (head) { out.push(cur = { name: l, text: '' }); }
      else if (cur) {
        if (!cur.text) cur.text = l;
        else if (/-$/.test(cur.text) && /^[a-zäöüß]/.test(l)) cur.text = cur.text.slice(0, -1) + l;
        else cur.text += (gap || (/[.!?:]$/.test(prev) && prev.length < 40) ? '\n' : ' ') + l;
      }
      prev = l; gap = false;
    });
    return out.filter(function (x) { return x.text; });
  }
  function pasteFeatures() {
    var groups = P().content.features, m, found = [], gname = 'Unterklasse';
    var info = h('p', { class: 'muted small' }), add = h('button', { class: 'btn brass', text: 'Hinzufügen', disabled: true, onclick: function () {
      var g = groups.filter(function (y) { return y.group === gname; })[0];
      if (!g) groups.push(g = { group: gname, items: [] });
      found.forEach(function (x) {
        g.items.push({ id: PR.newId(), name: x.name, text: x.text, act: /als (eine )?Bonusaktion/i.test(x.text) ? 'bonus' : /als (eine )?Reaktion/i.test(x.text) ? 'reaktion' : /als (eine )?Aktion/i.test(x.text) ? 'aktion' : '', options: [], range: window.WIZ_rangeGuess(x.text) });
      });
      m.close(); done();
    } });
    m = modal('Merkmale aus Text einfügen', h('div', {}, [
      hint('Füge Text aus deinem eigenen Buch ein, jede Überschrift in einer eigenen Zeile. Er bleibt nur auf diesem Gerät.'),
      field('Gruppe', h('input', { type: 'text', value: gname, 'aria-label': 'Gruppe', oninput: function (e) { gname = e.target.value.trim() || 'Unterklasse'; } })),
      field('Text', h('textarea', { rows: 9, 'aria-label': 'Text', oninput: function (e) {
        found = splitFeatures(e.target.value); add.disabled = !found.length;
        info.textContent = found.length ? found.length + ' Merkmale erkannt: ' + found.map(function (x) { return x.name; }).join(', ') : 'Noch keine Überschrift erkannt.';
      } })),
      info,
      h('div', { class: 'libfoot' }, [h('button', { class: 'btn', text: 'Abbrechen', onclick: function () { m.close(); } }), add])
    ]), true);
  }
  /* [Hintergrund, Merkmal, Original, Text]; Tempeldiener aus SRD 5.1 (CC BY 4.0), alle anderen eigene Kurzfassungen */
  var BGF = [
    ['Tempeldiener', 'Zufluchtsort der Gläubigen', 'Shelter of the Faithful', 'Als Tempeldiener kannst du die Zeremonien deiner Gottheit ausführen und wirst von denen respektiert, die deinen Glauben teilen. Deine Abenteurergefährten und du könnt an jedem Tempel, Schrein und jeder anderen Stätte deiner Gottheit kostenlose Heilung und Fürsorge erhalten, wobei ihr die Komponenten für Zauber selbst bereitstellen müsst. Wer deine Religion teilt, wird dir und nur dir einen bescheidenen Lebensstil ermöglichen.\nDu könntest außerdem mit einem bestimmten Tempel deiner Gottheit oder einem Pantheon verbunden sein und dort auch deinen Wohnsitz haben. Vielleicht ist das der Tempel, in dem du einst gedient hast, sofern du ein gutes Verhältnis zu ihm pflegst, oder ein Tempel, in dem du eine neue Heimat gefunden hast. In der Nähe deines Tempels kannst du die Priester zur Hilfe rufen, sofern sie dadurch nicht in Gefahr geraten und du dem Tempel weiterhin im Guten verbunden bist.', true],
    ['Adliger', 'Privilegierte Stellung', 'Position of Privilege', 'Dein Rang öffnet dir Türen, auch in höheren Kreisen.'],
    ['Einsiedler', 'Entdeckung', 'Discovery', 'In der Abgeschiedenheit hast du ein bedeutendes Geheimnis erfahren.'],
    ['Fremdländer', 'Wanderer', 'Wanderer', 'Du findest dich in der Wildnis zurecht und kannst Nahrung und Wasser auftreiben.'],
    ['Gassenkind', 'Geheimnisse der Stadt', 'City Secrets', 'Du kennst Schleichwege und kommst in Städten schneller voran.'],
    ['Krimineller', 'Kontakt zur Unterwelt', 'Criminal Contact', 'Ein verlässlicher Mittelsmann verbindet dich mit dem kriminellen Netz.'],
    ['Scharlatan', 'Falsche Identität', 'False Identity', 'Du hast eine zweite Identität mit passenden Papieren und kannst Schriftstücke fälschen.'],
    ['Seemann', 'Schiffspassage', 'Ship’s Passage', 'Du kannst für dich und deine Gefährten eine freie Überfahrt bekommen und hilfst dafür an Bord.'],
    ['Soldat', 'Militärischer Rang', 'Military Rank', 'Soldaten deiner früheren Truppe erkennen deinen Rang an.'],
    ['Unterhaltungskünstler', 'Auf vielfachen Wunsch', 'By Popular Demand', 'Für Auftritte bekommst du Unterkunft und Verpflegung, und man erkennt dich wieder.'],
    ['Volksheld', 'Ländliche Gastfreundschaft', 'Rustic Hospitality', 'Einfache Leute gewähren dir Unterschlupf und Rast.'],
    ['Weiser', 'Forscher', 'Researcher', 'Weißt du etwas nicht, weißt du oft, wo oder bei wem man es erfahren kann.'],
    ['Zunfthandwerker', 'Zunftmitgliedschaft', 'Guild Membership', 'Deine Zunft unterstützt dich mit Unterkunft, Beziehungen und Fürsprache.']
  ];
  function backgrounds() {
    var groups = P().content.features, m, list = h('ul', { class: 'rows cflist' });
    BGF.forEach(function (b) {
      var name = b[1] + ' (Hintergrund: ' + b[0] + ')';
      var done = groups.some(function (g) { return g.items.some(function (x) { return x.name.indexOf('Hintergrund: ' + b[0] + ')') >= 0; }); });
      var long = b[3].length > 150;
      var body = long ? h('div', { class: 'preview', text: b[3] }) : null; if (body) body.hidden = true;
      list.appendChild(h('li', {}, [h('div', { class: 'prow' }, [
        h(long ? 'button' : 'div', { class: long ? 'libname rowbtn' : 'libname', onclick: long ? function () { body.hidden = !body.hidden; } : null }, [h('b', { text: b[0] + ': ' + b[1] }), h('span', { class: 'muted small', text: 'engl. ' + b[2] + (b[4] ? ', voller Text, antippen' : '') }), long ? null : h('span', { class: 'small', text: b[3] })].filter(Boolean)),
        h('button', { class: 'btn sm brass', disabled: done, text: done ? 'vorhanden' : 'Hinzufügen', onclick: function (e) {
          var g = groups.filter(function (y) { return y.group === 'Hintergrund und Talente'; })[0];
          if (!g) groups.push(g = { group: 'Hintergrund und Talente', items: [] });
          g.items.push({ id: PR.newId(), name: name, text: b[3], act: '', options: [] });
          api.save(); e.target.disabled = true; e.target.textContent = 'vorhanden';
        } })
      ]), body].filter(Boolean)));
    });
    m = modal('Hintergrund-Merkmale (2014)', h('div', {}, [
      hint('Außer beim Tempeldiener sind es Kurzfassungen in eigenen Worten, die genauen Regeln stehen in deinem Buch. In den Regeln von 2024 geben Hintergründe stattdessen ein Talent.'),
      list,
      h('div', { class: 'libfoot' }, [h('p', { class: 'muted small', text: 'Tempeldiener: SRD 5.1 von Wizards of the Coast LLC, CC BY 4.0.' }), h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); api.render(); } })])
    ]), true);
  }
  /* Mehrfachauswahl, worauf eine Wirkung zählt */
  function fxTargets(e) {
    var m, box = h('div'), G = [['Rettungswürfe', /^save:/], ['Attributswürfe mit allen passenden Fertigkeiten', /^check:/], ['Einzelne Fertigkeiten', /^skill:/], ['Weitere Werte', /^(init|atk|dmg|spell|ac)$/]];
    function draw() {
      box.innerHTML = '';
      G.forEach(function (g) {
        box.appendChild(h('h3', { style: 'margin:14px 0 8px', text: g[0] }));
        box.appendChild(h('div', { class: 'fxchips' }, window.WIZ_FXTARGETS.filter(function (t) { return g[1].test(t[0]); }).map(function (t) {
          var on = e.on.indexOf(t[0]) >= 0, label = t[1].replace(/^(Rettungswurf|Attributswürfe|Fertigkeit) /, '').replace(' (mit Fertigkeiten)', '').replace(/^Alle .*/, 'Alle');
          return h('button', { class: 'chip', 'aria-pressed': String(on), 'data-on': t[0], text: label, onclick: function () { if (on) e.on.splice(e.on.indexOf(t[0]), 1); else e.on.push(t[0]); api.save(); draw(); } });
        })));
      });
    }
    draw();
    m = modal('Worauf wirkt es?', h('div', {}, [hint('Du kannst mehrere auswählen. Nochmal tippen nimmt die Auswahl zurück.'), box, h('div', { class: 'btnrow', style: 'margin-top:16px' }, [h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); done(); } })])]), true);
  }
  /* Wirkungen eines Merkmals auf Würfe und Werte */
  function fxEditor(it, item) {
    var box = h('div', { class: 'fxedit' }, [h('h3', { text: 'Wirkung auf Würfe und Werte' })]), list = it.fx || [];
    list.forEach(function (e, n) {
      var plain = e.on.filter(function (o) { return /^(init|atk|dmg|spell|ac)$/.test(o); }), names = e.on.map(function (o) { return window.WIZ_FXTARGETS.filter(function (t) { return t[0] === o; })[0][1]; });
      box.appendChild(h('div', { class: 'fxrow' }, [h('div', { class: 'bgrid' }, [
        field('Worauf', h('button', { class: 'btn fxpick', text: names.length ? names.join(', ') : 'Bitte auswählen', onclick: function (ev) { ev.preventDefault(); fxTargets(e); } })),
        select('Wirkung', e.how, [['bonus', 'Bonus'], ['adv', 'Vorteil'], ['dis', 'Nachteil'], ['exp', 'Übungsbonus × 2']], function (v) { e.how = v; done(); }),
        e.how === 'bonus' ? select('Höhe', e.from || '', window.WIZ_FXFROM, function (v) { e.from = v; if (v === 'dice') { e.dn = e.dn || 1; e.ds = e.ds || 6; } done(); }) : null,
        e.how === 'bonus' && e.from === 'dice' ? num('Anzahl Würfel', e, 'dn', -20, 20, '', function (v) { if (!v) e.dn = 1; }) : null,
        e.how === 'bonus' && e.from === 'dice' ? select('Würfel', e.ds || 6, window.WIZ_FXDICE.map(function (d) { return [d, 'W' + d]; }), function (v) { e.ds = +v; done(); }) : null,
        e.how === 'bonus' && !e.from ? num('Zahl', e, 'val', -20, 20) : null,
        text('Nur in einem Fall', e, 'vs', { placeholder: 'z. B. gegen Gift' }),
        e.how === 'exp' ? h('p', { class: 'muted small fxnote', text: 'Die Fertigkeit oder der Rettungswurf bekommt den doppelten Übungsbonus, egal ob geübt oder nicht. Ein vorhandener Übungsbonus kommt nicht noch dazu. Proben ohne Fertigkeit bleiben unverändert.' }) : null,
        plain.length && (e.vs || e.how === 'exp') ? h('p', { class: 'muted small fxnote', text: 'Initiative, Angriffe, Waffenschaden und Rüstungsklasse zählen hier nicht mit.' }) : null,
        e.how === 'bonus' && e.from === 'dice' ? h('p', { class: 'muted small fxnote', text: 'Wird bei jedem passenden Wurf mitgewürfelt. Minus vor der Anzahl zieht ab.' + (e.on.indexOf('dmg') >= 0 ? ' Bei einem kritischen Treffer verdoppeln sich auch diese Würfel, wenn du die Würfel verdoppelst.' : '') }) : null,
        e.on.indexOf('dmg') >= 0 && e.how !== 'bonus' ? h('p', { class: 'muted small fxnote', text: 'Auf den Waffenschaden wirkt nur ein Bonus.' }) : null,
        e.on.indexOf('ac') >= 0 && (/^(adv|dis)$/.test(e.how) || e.from === 'dice') ? h('p', { class: 'muted small fxnote', text: 'Auf die Rüstungsklasse wirkt nur ein fester Bonus.' }) : null
      ].filter(Boolean)), h('button', { class: 'btn ghost', text: '✕', 'aria-label': 'Wirkung entfernen', onclick: function () { list.splice(n, 1); done(); } })]));
    });
    box.appendChild(h('button', { class: 'btn sm', text: 'Wirkung hinzufügen', onclick: function () { var e = { on: [], how: 'bonus', val: 1, from: '', vs: '' }; it.fx = list.concat([e]); done(); fxTargets(e); } }));
    if (item) { if (list.length) box.appendChild(hint('Wirkt nur, solange der Gegenstand angezogen oder in Benutzung ist. Bleibt „Nur in einem Fall“ leer, zählt die Wirkung bei jedem passenden Wurf.')); }
    else if (list.length) box.appendChild(h('div', {}, [h('label', { class: 'slotcheck' }, [h('input', { type: 'checkbox', checked: !!it.fxSwitch, onchange: function (e) { it.fxSwitch = e.target.checked; done(); } }), 'Mit Schalter an und aus auf der Seite „Held“']), hint('Bleibt „Nur in einem Fall“ leer, zählt die Wirkung bei jedem passenden Wurf. Ohne Haken wirkt das Merkmal immer. Mit Haken schaltest du es an und aus, zum Beispiel für Kampfrausch. Eine Rast schaltet es aus.')]));
    return box;
  }
  function featureForm(it, g, i) {
    var opts = { v: (it.options || []).join(', ') };
    var d = h('details', { class: 'feat' }, [h('summary', { text: it.name || 'Ohne Namen' }), h('div', { class: 'in' }, [
      h('div', { class: 'bgrid' }, [
        text('Name', it, 'name'),
        select('Aktionsart', it.act || '', ACT, function (v) { it.act = v; done(); }),
        field('Auswahlmöglichkeiten (mit Komma)', h('input', { type: 'text', value: opts.v, placeholder: 'z. B. Rückzug, Spurt', oninput: function (e) { it.options = e.target.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); api.save(); } })),
        typeSelect('Schadensart', it, 'dtype', api.save),
        field('Reichweite', h('input', { type: 'text', value: it.range || '', placeholder: 'z. B. 18 m', oninput: function (e) { it.range = e.target.value; api.save(); }, onchange: function () { done(); } })),
        text('Wirkungsdauer', it, 'duration', { placeholder: 'z. B. 1 Minute oder bis Zugende' })
      ].concat(chargeFields(it))),
      !it.range && window.WIZ_rangeGuess(it.text) ? h('button', { class: 'btn sm rangeguess', text: 'Reichweite aus dem Text übernehmen: ' + window.WIZ_rangeGuess(it.text), onclick: function () { it.range = window.WIZ_rangeGuess(it.text); done(); } }) : null,
      h('label', { class: 'slotcheck' }, [h('input', { type: 'checkbox', checked: !!it.slot, onchange: function (e) { it.slot = e.target.checked; if (it.slot) it.uses = 0; done(); } }), 'verbraucht einen Zauberplatz']),
      it.slot ? hint('Beim Antippen wählst du den Grad, die App zieht den Platz ab. Eigene Aufladungen hast du dann nur, wenn du oben welche einträgst.') : null,
      it.scale ? hint('Die Würfel wachsen automatisch mit der Stufe.') : diceBuilder('Würfel', it, 'dice', api.save),
      it.slot ? h('div', {}, [diceBuilder('Zusätzliche Würfel je höherem Grad', it, 'upDice', api.save), h('div', { class: 'bgrid' }, [num('Mehr Würfel höchstens bis Grad', it, 'upMax', 0, 9, '0 = ohne Grenze')])]) : null,
      h('div', { class: 'btnrow' }, [check('magisch', it, 'magic'), check('heilt Trefferpunkte', it, 'heal'), check('Stufe addieren', it, 'addLevel')]),
      fxEditor(it),
      area('Beschreibung', it, 'text', 4), text('Hausregel oder Hinweis', it, 'house'),
      h('button', { class: 'btn sm danger', text: 'Merkmal entfernen', onclick: function () { g.items.splice(i, 1); done(); } })
    ])]);
    d.open = openFeat === it.id;
    d.addEventListener('toggle', function () { if (d.open) openFeat = it.id; else if (openFeat === it.id) openFeat = null; });
    return d;
  }
  function merkmale(root) {
    var groups = P().content.features, box = h('div', { class: 'listed' });
    groups.forEach(function (g, gi) {
      box.appendChild(h('div', { class: 'btnrow' }, [h('input', { type: 'text', value: g.group, 'aria-label': 'Gruppenname', class: 'grpname', oninput: function (e) { g.group = e.target.value; api.save(); } }), h('button', { class: 'btn sm danger', text: 'Gruppe entfernen', onclick: function () {
        confirmDo('Gruppe entfernen?', '„' + g.group + '“ mit ' + g.items.length + ' Merkmalen wird gelöscht.', 'Entfernen', function () { groups.splice(gi, 1); done(); });
      } })]));
      g.items.forEach(function (it, i) { box.appendChild(featureForm(it, g, i)); });
      box.appendChild(h('button', { class: 'btn sm', text: 'Merkmal hinzufügen', onclick: function () { var n = { id: PR.newId(), name: 'Neues Merkmal', text: '', act: '', options: [] }; openFeat = n.id; g.items.push(n); done(); } }));
    });
    box.appendChild(h('div', { class: 'btnrow' }, [
      h('button', { class: 'btn brass', text: 'Klassenmerkmal aus Vorlage', onclick: templates }),
      h('button', { class: 'btn brass', text: 'Unterklasse wählen', title: 'Dieselbe Auswahl wie unter Grundwerte', onclick: subclasses }),
      h('button', { class: 'btn brass', text: 'Merkmale aus Text einfügen', onclick: pasteFeatures }),
      h('button', { class: 'btn brass', text: 'Hintergrund-Merkmal', onclick: backgrounds }),
      h('button', { class: 'btn brass', text: 'Talent aus Liste', onclick: featModal }),
      h('button', { class: 'btn', text: 'Leere Gruppe hinzufügen', onclick: function () { groups.push({ group: 'Neue Gruppe', items: [] }); done(); } })
    ]));
    root.appendChild(panel('Merkmale und Fähigkeiten', [box]));
  }

  /* ---------- Regeln ---------- */
  function regeln(root) {
    var C = P().char, set = P().state.settings;
    root.appendChild(panel('Besondere Fähigkeiten', [
      h('h3', { text: 'Würfe' }),
      h('div', { class: 'bgrid' }, [select('Waffenangriffe pro Aktion', C.attacks || 0, [[0, 'automatisch aus den Merkmalen'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], function (v) { C.attacks = +v; api.save(); })]),
      check('Verlässliches Talent: geübte Fertigkeiten mindestens 10 auf dem W20', C.traits, 'reliable'),
      check('Alleskönner: halber Übungsbonus ohne Übung', C.traits, 'jack'),
      check('Halblingsglück: eine 1 auf dem W20 wird neu gewürfelt', C.traits, 'lucky'),
      check('Kritischer Treffer mit Waffen schon ab 19', C.traits, 'crit19'),
      h('h3', { style: 'margin-top:12px', text: 'Vorteil auf Rettungswürfe gegen Magie' }),
      h('div', { class: 'btnrow' }, window.WIZ_ABILITIES.map(function (a) { return check(a.name, C.saveAdv, a.id); })),
      h('h3', { style: 'margin-top:12px', text: 'Vorteil auf bestimmte Rettungswürfe' }),
      hint('Zum Beispiel gegen Bezauberung bei Elfen oder gegen Gift bei Zwergen. Wählst du eine Spezies aus der Liste, trägt die App das selbst ein.'),
      h('div', {}, C.saveVs.map(function (v, i) {
        return h('div', { class: 'savevs' }, [select('Rettungswurf', v.abil, abilOptions(), function (x) { v.abil = x; done(); }), text('gegen', v, 'vs', { placeholder: 'leer = immer' }), h('button', { class: 'btn ghost', text: '✕', 'aria-label': 'Entfernen', onclick: function () { C.saveVs.splice(i, 1); done(); } })]);
      })),
      h('div', { class: 'btnrow' }, [h('button', { class: 'btn sm', text: 'Vorteil hinzufügen', onclick: function () { C.saveVs.push({ abil: 'WIS', vs: '' }); done(); } })]),
      check('Kann nicht magisch eingeschläfert werden', C, 'noSleep'),
      h('h3', { style: 'margin-top:12px', text: 'Doppelter Übungsbonus in Sonderfällen' }),
      h('div', { class: 'bgrid' }, [
        select('Fertigkeit', C.doubleSkill, [['', 'keine']].concat(window.WIZ_SKILLS.map(function (s) { return [s.id, s.name]; })), function (v) { C.doubleSkill = v; done(); }),
        C.doubleSkill ? text('Bezeichnung', C, 'doubleLabel', { placeholder: 'z. B. Artefakt' }) : null
      ]),
      h('h3', { style: 'margin-top:12px', text: 'Magie' }),
      check('Arkane Erholung (Magier)', C.traits, 'arcaneRecovery'),
      check('Magierrüstung als Auswahl an der Rüstungsklasse', C.traits, 'mageArmor', true),
      C.traits.mageArmor ? h('div', { class: 'bgrid' }, [num('RK mit Magierrüstung (ohne Geschicklichkeit)', C, 'mageArmorAC', 1, 30)]) : null,
      check('Talent Eingeweihter der Magie', C.traits, 'magicInitiate'),
      hint('Weitere Fähigkeiten wie Raffinierte Aktion, Kampfrausch oder Tatendrang fügst du unter „Merkmale“ über „Klassenmerkmal aus Vorlage“ hinzu.')
    ]));
    root.appendChild(panel('Hausregeln und Regelstand', [
      check('Lange Rast gibt alle Trefferwürfel zurück (2024). Ohne Haken: die Hälfte (2014)', C.traits, 'allHitDice'),
      select('Sprungweiten', C.jumpMode, [['haus', 'Formel eurer Runde (Stärke und Geschicklichkeit)'], ['standard', 'Grundregel (nur Stärke)']], function (v) { C.jumpMode = v; done(); }),
      check('Fester Bonus auf Zauberschaden (Hausregel)', set, 'damageBonusOn', true),
      set.damageBonusOn ? h('div', { class: 'bgrid' }, [num('Bonus pro Schadenswurf', set, 'spellDamageBonus', 0, 30)]) : null,
      select('Wer würfelt?', set.hand ? 'hand' : 'app', [['app', 'Die App würfelt'], ['hand', 'Ich würfle mit echten Würfeln und trage die Augen ein']], function (v) { set.hand = v === 'hand'; done(); }),
      check('3D-Würfelanimation in der Bildmitte', set, 'diceAnim'), check('Kampf-, Zauber- und Rasteffekte (Abfrage nach dem Wurf)', set, 'fx'), check('Animation bei Schaden, Heilung und Temp. TP', set, 'hpFx'), check('Ton bei Würfeln und Effekten', set, 'sound')
    ]));
    var L = C.load;
    root.appendChild(panel('Traglast', [
      h('div', { class: 'bgrid' }, [select('Berechnung', L.mode, [['manuell', 'Grenzen selbst eintragen'], ['haus', 'Formel aus der Wizbolt-Runde']], function (v) { L.mode = v; done(); })]),
      L.mode === 'haus'
        ? hint('Belastet ab (Stärke × 15 + Konstitution × 10) / 2, stark belastet ab Belastet × 1,05, Traglast Stärke × 15, Maximum Stärke × 30.')
        : h('div', { class: 'bgrid' }, [num('Belastet ab', L, 'belastet', 0, 9999, 'leer = aus'), num('Stark belastet ab', C, 'heavyLoad', 0, 9999, 'leer = aus'), num('Traglast', L, 'traglast', 0, 9999, 'leer = aus'), num('Maximum', L, 'max', 0, 9999, 'leer = aus')])
    ]));
  }

  return {
    itemFx: function (it, redraw) { hook = redraw; return fxEditor(it, true); },
    endItemFx: function () { hook = null; },
    startScreen: function (root) {
      var fi = fileInput();
      root.appendChild(h('section', { class: 'startpick' }, [h('h2', { text: 'Wen spielst du?' }), heroCards(window.WIZ_HEROES, true),
        h('p', { class: 'startload' }, [h('span', { class: 'muted', text: 'Schon einen Charakter gespeichert?' }), h('button', { class: 'btn', text: 'Profildatei laden', onclick: function () { fi.click(); } }), fi])]));
    },
    backup: backup,
    tabs: SUBS,
    current: function () { return sub; },
    show: function (x) { sub = x; },
    render: function (root) {
      ({ profile: profiles, basis: basis, uebung: uebung, magie: magie, zauber: zauber, waffen: waffen, merkmale: merkmale, begleiter: begleiter, regeln: regeln })[sub](root);
      var i = STEPS.indexOf(sub);
      if (i >= 0) root.appendChild(h('div', { class: 'btnrow', style: 'justify-content:flex-end;margin-top:14px' }, [
        h('button', { class: 'btn brass', text: i < STEPS.length - 1 ? 'Weiter' : 'Konfiguration abschließen', onclick: function () {
          if (i < STEPS.length - 1) { sub = STEPS[i + 1]; api.render(); window.scrollTo(0, 0); } else api.tab('held');
        } })
      ]));
    }
  };
};
