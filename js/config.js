/* Konfigurationssicht: Charakter vollständig einstellen und Profile verwalten. */
window.WizConfig = function (api) {
  'use strict';
  var h = api.h, modal = api.modal, toast = api.toast, PR = window.WizProfiles, D = window.WizDice;
  var SUBS = [['profile', 'Profile'], ['basis', 'Grundwerte'], ['uebung', 'Übungen'], ['magie', 'Magie und Ressourcen'], ['zauber', 'Zauber'], ['waffen', 'Waffen'], ['merkmale', 'Merkmale'], ['regeln', 'Regeln']];
  var STEPS = ['basis', 'uebung', 'magie', 'zauber', 'waffen', 'merkmale', 'regeln'];
  var sub = 'profile', spellQ = '';

  function P() { return api.profile(); }
  function done() { api.save(); api.render(); }
  function field(label, input) { input.setAttribute('aria-label', label); return h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), input]); }
  function text(label, obj, key, extra) {
    return field(label, h('input', Object.assign({ type: 'text', value: obj[key] === null || obj[key] === undefined ? '' : String(obj[key]), oninput: function (e) { obj[key] = e.target.value; api.save(); if (key === 'name' || key === 'race' || key === 'klass') api.head(); } }, extra || {})));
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
  function check(label, obj, key, rerender) {
    return h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: !!obj[key], onchange: function (e) { obj[key] = e.target.checked; api.save(); if (rerender) api.render(); } }), label]);
  }
  function panel(title, kids) { return h('section', { class: 'panel' }, [h('h2', { text: title })].concat(kids)); }
  function hint(t) { return h('p', { class: 'muted small', text: t }); }
  function abilOptions(first) { return (first ? [['', first]] : []).concat(window.WIZ_ABILITIES.map(function (a) { return [a.id, a.name]; })); }
  function confirmDo(title, message, label, fn) {
    var m = modal(title, h('div', {}, [h('p', { text: message }), h('div', { class: 'btnrow' }, [h('button', { class: 'btn danger', text: label, onclick: function () { m.close(); fn(); } }), h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })])]));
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
  function startButtons() {
    var fi = fileInput();
    return h('div', { class: 'btnrow' }, [
      h('button', { class: 'btn brass', text: 'Neuen Charakter anlegen', onclick: create }),
      h('button', { class: 'btn', text: 'Profildatei laden', onclick: function () { fi.click(); } }),
      h('button', { class: 'btn', text: 'Beispiel Wizbolt öffnen', onclick: function () { api.add(PR.example()); api.tab('held'); } }),
      fi
    ]);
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
      h('div', { style: 'margin-top:14px' }, [startButtons()])
    ]));
    root.appendChild(panel('Profildatei', [
      h('p', { class: 'muted', text: 'Die Datei enthält den ganzen Charakter mit Zaubern, Inventar, Notizen, Bildern und Spielstand. Damit sicherst du ihn oder bringst ihn auf ein anderes Gerät.' }),
      h('div', { class: 'btnrow' }, [
        h('button', { class: 'btn brass', text: 'Profil als Datei speichern', onclick: download }),
        h('button', { class: 'btn', text: 'Profil duplizieren', onclick: function () { api.add(PR.copy(cur)); } })
      ]),
      hint(cur.state.lastBackup ? 'Zuletzt gespeichert: ' + new Date(cur.state.lastBackup).toLocaleString('de-DE') : 'Noch keine Profildatei gespeichert.')
    ]));
  }

  /* ---------- Grundwerte ---------- */
  function imagePicker(label, key) {
    var B = P().char.bio;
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
  function basis(root) {
    var C = P().char, S = P().state;
    root.appendChild(panel('Grundwerte', [h('div', { class: 'bgrid' }, [
      text('Name', C, 'name'), text('Spieler', C, 'player'), text('Volk / Spezies', C, 'race'),
      text('Klasse (mit Unterklasse)', C, 'klass'), text('Hintergrund', C, 'background'), num('Stufe', C, 'level', 1, 20),
      num('Erfahrungspunkte', C, 'xp', 0, 1000000), num('TP-Maximum', C, 'hpMax', 1, 999, null, function (v) { S.hp = v; }), num('Rüstungsklasse', C, 'baseAC', 1, 40),
      text('Bewegungsrate', C, 'speed'), num('Zusätzlicher Initiativebonus', C, 'initBonus', -10, 20),
      select('Trefferwürfel', C.hitDie, [[6, 'W6'], [8, 'W8'], [10, 'W10'], [12, 'W12']], function (v) { C.hitDie = +v; done(); }),
      num('Anzahl Trefferwürfel', C, 'hitDiceMax', 0, 20, null, function (v) { S.hitDice = v; })
    ])]));
    root.appendChild(panel('Attribute', [h('div', { class: 'bgrid' }, window.WIZ_ABILITIES.map(function (a) { return num(a.name, C.abilities, a.id, 1, 30); }))]));
    root.appendChild(panel('Bilder', [h('div', { class: 'btnrow', style: 'align-items:flex-start;gap:24px' }, [imagePicker('Porträt', 'portrait'), imagePicker('Gruppenbild', 'groupImage')]), hint('Aussehen, Persönlichkeit, Geschichte, Verbündete und Sprachen trägst du im Tab „Charakter“ ein, Gegenstände im Tab „Inventar“.')]));
  }
  function uebung(root) {
    var C = P().char;
    root.appendChild(panel('Rettungswürfe mit Übung', [h('div', { class: 'bgrid' }, window.WIZ_ABILITIES.map(function (a) { return check(a.name, C.saveProf, a.id); }))]));
    root.appendChild(panel('Fertigkeiten', [h('div', { class: 'bgrid' }, window.WIZ_SKILLS.map(function (s) {
      var v = C.skillProf[s.id] === 2 ? '2' : C.skillProf[s.id] ? '1' : '0';
      return select(s.name, v, [['0', 'keine Übung'], ['1', 'geübt'], ['2', 'Expertise (doppelt)']], function (x) { C.skillProf[s.id] = x === '2' ? 2 : x === '1'; done(); });
    }))]));
  }
  function magie(root) {
    var C = P().char;
    root.appendChild(panel('Zauberwirken', [
      h('div', { class: 'bgrid' }, [
        select('Zauberattribut', C.spellAbility, abilOptions('Kein Zauberwirker'), function (v) { C.spellAbility = v; done(); }),
        num('Vorbereitbare Zauber', C, 'prepMax', 0, 99, 'leer = Modifikator + Stufe')
      ]),
      h('h3', { style: 'margin:16px 0 4px', text: 'Zauberplätze je Grad' }),
      h('div', { class: 'bgrid slotsgrid' }, PR.LV.map(function (l) { return num('Grad ' + l, C.slotsMax, l, 0, 20, null, function (v) { P().state.slotsUsed[l] = Math.min(P().state.slotsUsed[l] || 0, v); }); })),
      check('Zauberplätze kommen schon bei kurzer Rast zurück (Paktmagie)', C.traits, 'pactSlots')
    ]));
    var list = h('div', { class: 'listed' });
    C.resources.forEach(function (r, i) {
      list.appendChild(h('div', { class: 'bgrid resrow' }, [
        text('Name', r, 'name', { placeholder: 'z. B. Kampfrausch, Ki' }), num('Anzahl', r, 'max', 1, 99),
        select('Zurück nach', r.reset, [['lang', 'langer Rast'], ['kurz', 'kurzer Rast']], function (v) { r.reset = v; done(); }),
        h('button', { class: 'btn sm danger', text: 'Entfernen', onclick: function () { C.resources.splice(i, 1); delete P().state.resUsed[r.id]; done(); } })
      ]));
    });
    list.appendChild(h('button', { class: 'btn sm', text: 'Ressource hinzufügen', onclick: function () { C.resources.push({ id: PR.newId(), name: '', max: 1, reset: 'lang' }); done(); } }));
    root.appendChild(panel('Ressourcen mit begrenzter Nutzung', [hint('Alles, was du abzählst. Die Kästchen dazu erscheinen auf der Seite „Held“.'), list]));
  }

  /* ---------- Zauber ---------- */
  function rollsToForm(sp) {
    var f = { attack: false, save: '', half: false, dmg: '', type: '', up: '', bonus: true, heal: '', healUp: '' };
    (sp.roll || []).forEach(function (r) {
      if (r.kind === 'attack') f.attack = true;
      if (r.kind === 'save') { f.save = r.abil; f.half = !!r.half; }
      if (r.kind === 'dmg') { f.dmg = r.dice; f.type = r.type; f.up = r.up || ''; f.bonus = !!r.bonus; }
      if (r.kind === 'heal') { f.heal = r.dice; f.healUp = r.up || ''; }
    });
    return f;
  }
  /* Nur Zauber, deren Würfe das Formular vollständig abbilden kann, werden neu aufgebaut. */
  function simpleRolls(sp) {
    var seen = {};
    return (sp.roll || []).every(function (r) { if (['attack', 'save', 'dmg', 'heal'].indexOf(r.kind) < 0 || seen[r.kind] || r.later) return false; seen[r.kind] = 1; return true; });
  }
  function spellModal(sp) {
    var isNew = !sp;
    var d = sp ? PR.clone(sp) : { id: PR.newId(), name: '', level: 0, school: '', time: '1 Aktion', range: '', duration: 'Unmittelbar', comp: 'V, G', classes: '', conc: false, ritual: false, text: '', higher: '', house: '', source: '', verbal: '', gestisch: '', effect: '', roll: [] };
    var editable = simpleRolls(d), f = rollsToForm(d);
    function t(label, obj, key, ph) { return field(label, h('input', { type: 'text', value: obj[key] || '', placeholder: ph || '', oninput: function (e) { obj[key] = e.target.value; } })); }
    function a(label, key, rows) { return field(label, h('textarea', { rows: String(rows), value: d[key] || '', oninput: function (e) { d[key] = e.target.value; } })); }
    function c(label, obj, key) { return h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: !!obj[key], onchange: function (e) { obj[key] = e.target.checked; } }), label]); }
    var lvls = [[0, 'Zaubertrick']].concat(PR.LV.map(function (l) { return [l, 'Grad ' + l]; }));
    var rollBox = editable ? h('div', {}, [
      h('h3', { style: 'margin:14px 0 0', text: 'Würfe' }),
      c('Zauberangriff', f, 'attack'),
      h('div', { class: 'bgrid' }, [
        select('Rettungswurf der Ziele', f.save, abilOptions('keiner'), function (v) { f.save = v; }),
        t('Schadenswürfel', f, 'dmg', 'z. B. 8d6'), t('Schadensart', f, 'type', 'z. B. Feuer'),
        t('Schaden je höherem Grad', f, 'up', 'z. B. 1d6'), t('Heilwürfel', f, 'heal', 'z. B. 1d8'), t('Heilung je höherem Grad', f, 'healUp', 'z. B. 1d8')
      ]),
      c('Bei bestandenem Rettungswurf halber Schaden', f, 'half'),
      c('Zauberschaden-Hausregel gilt für diesen Zauber', f, 'bonus'),
      hint('Zaubertricks mit Schaden wachsen automatisch auf Stufe 5, 11 und 17.')
    ]) : hint('Dieser Zauber hat besondere Würfe (z. B. Folgeschaden oder mehrere Geschosse). Sie bleiben unverändert.');
    var m = modal(isNew ? 'Neuer Zauber' : 'Zauber bearbeiten', h('div', {}, [
      h('div', { class: 'bgrid' }, [t('Name', d, 'name'), select('Grad', d.level, lvls, function (v) { d.level = +v; }), t('Schule', d, 'school'), t('Zeitaufwand', d, 'time'), t('Reichweite', d, 'range', 'z. B. 18 m'), t('Wirkungsdauer', d, 'duration'), t('Komponenten', d, 'comp'), t('Klassen', d, 'classes'), t('Herkunft', d, 'source')]),
      c('Konzentration', d, 'conc'), c('Ritual', d, 'ritual'),
      a('Beschreibung', 'text', 6), a('Auf höheren Graden', 'higher', 2),
      h('div', { class: 'bgrid' }, [t('Wirkwort', d, 'verbal'), t('Geste', d, 'gestisch'), t('Hausregel oder Hinweis', d, 'house')]),
      rollBox,
      h('div', { class: 'btnrow', style: 'margin-top:14px' }, [
        h('button', { class: 'btn brass', text: 'Zauber speichern', onclick: function () {
          d.name = d.name.trim(); if (!d.name) { toast('Gib dem Zauber einen Namen.'); return; }
          if (editable) {
            var bad = [f.dmg, f.up, f.heal, f.healUp].filter(function (x) { if (!String(x).trim()) return false; try { D.parse(x); return false; } catch (e) { return true; } });
            if (bad.length) { toast('Würfel nicht lesbar: ' + bad[0] + '. Beispiel: 2d6'); return; }
            var r = [];
            if (f.attack) r.push({ kind: 'attack' });
            if (f.save) r.push({ kind: 'save', abil: f.save, half: f.half });
            if (f.dmg.trim()) r.push({ kind: 'dmg', label: 'Schaden', dice: f.dmg.trim(), type: f.type.trim(), cantrip: d.level === 0, up: d.level > 0 && f.up.trim() ? f.up.trim() : undefined, bonus: f.bonus });
            if (f.heal.trim()) r.push({ kind: 'heal', label: 'Heilung', dice: f.heal.trim(), up: f.healUp.trim() || undefined });
            d.roll = r;
          }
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
  function zauber(root) {
    var list = P().content.spells.slice().sort(function (a, b) { return a.level - b.level || a.name.localeCompare(b.name, 'de'); });
    var ul = h('ul', { class: 'rows' }, list.map(function (s) {
      var li = h('li', { 'data-n': s.name.toLowerCase() }, [h('button', { class: 'rowbtn', onclick: function () { spellModal(s); } }, [h('span', { class: 'nm', text: s.name }), h('span', { class: 'muted', text: s.level ? 'Grad ' + s.level : 'Zaubertrick' })])]);
      if (spellQ && s.name.toLowerCase().indexOf(spellQ) < 0) li.hidden = true;
      return li;
    }));
    root.appendChild(panel('Zauber (' + list.length + ')', [
      h('div', { class: 'btnrow', style: 'margin-bottom:10px' }, [
        h('button', { class: 'btn brass', text: 'Zauber anlegen', onclick: function () { spellModal(null); } }),
        h('input', { type: 'text', class: 'search', placeholder: 'Zauber suchen', 'aria-label': 'Zauber suchen', value: spellQ, oninput: function (e) { spellQ = e.target.value.toLowerCase(); Array.prototype.forEach.call(ul.children, function (li) { li.hidden = li.getAttribute('data-n').indexOf(spellQ) < 0; }); } })
      ]),
      list.length ? ul : h('div', { class: 'empty', text: 'Noch keine Zauber. Lege den ersten mit „Zauber anlegen“ an.' })
    ]));
  }

  /* ---------- Waffen und Merkmale ---------- */
  function waffen(root) {
    var list = P().content.weapons, box = h('div', { class: 'listed' });
    list.forEach(function (w, i) {
      box.appendChild(h('div', { class: 'bgrid editcard' }, [
        text('Name', w, 'name'),
        select('Attribut', w.abil, abilOptions(), function (v) { w.abil = v; done(); }),
        field('Schadenswürfel', h('input', { type: 'text', value: w.dice, onchange: function (e) { try { D.parse(e.target.value); w.dice = e.target.value; api.save(); } catch (x) { toast('Würfel nicht lesbar. Beispiel: 1d8'); e.target.value = w.dice; } } })),
        text('Schadensart', w, 'type'), text('Reichweite', w, 'range'), text('Notiz', w, 'note'),
        check('geübt', w, 'prof'),
        h('button', { class: 'btn sm danger', text: 'Waffe entfernen', onclick: function () { list.splice(i, 1); done(); } })
      ]));
    });
    box.appendChild(h('button', { class: 'btn brass', text: 'Waffe hinzufügen', onclick: function () { list.push({ id: PR.newId(), name: 'Neue Waffe', abil: 'STR', prof: true, dice: '1d6', type: 'Wucht', range: 'Nahkampf', note: '' }); done(); } }));
    root.appendChild(panel('Waffen', [box]));
  }
  function merkmale(root) {
    var groups = P().content.features, box = h('div', { class: 'listed' });
    groups.forEach(function (g, gi) {
      box.appendChild(h('div', { class: 'btnrow' }, [h('input', { type: 'text', value: g.group, 'aria-label': 'Gruppenname', class: 'grpname', oninput: function (e) { g.group = e.target.value; api.save(); } }), h('button', { class: 'btn sm danger', text: 'Gruppe entfernen', onclick: function () {
        confirmDo('Gruppe entfernen?', '„' + g.group + '“ mit ' + g.items.length + ' Merkmalen wird gelöscht.', 'Entfernen', function () { groups.splice(gi, 1); done(); });
      } })]));
      g.items.forEach(function (it, i) {
        box.appendChild(h('details', { class: 'feat' }, [h('summary', { text: it.name || 'Ohne Namen' }), h('div', { class: 'in' }, [text('Name', it, 'name'), area('Beschreibung', it, 'text', 5), text('Hausregel oder Hinweis', it, 'house'), h('button', { class: 'btn sm danger', text: 'Merkmal entfernen', onclick: function () { g.items.splice(i, 1); done(); } })])]));
      });
      box.appendChild(h('button', { class: 'btn sm', text: 'Merkmal hinzufügen', onclick: function () { g.items.push({ name: 'Neues Merkmal', text: '' }); done(); } }));
    });
    box.appendChild(h('button', { class: 'btn brass', text: 'Gruppe hinzufügen', onclick: function () { groups.push({ group: 'Neue Gruppe', items: [] }); done(); } }));
    root.appendChild(panel('Merkmale', [hint('Zum Beispiel je eine Gruppe für Klasse, Volk und Talente.'), box]));
  }

  /* ---------- Regeln ---------- */
  function regeln(root) {
    var C = P().char, set = P().state.settings;
    root.appendChild(panel('Besondere Fähigkeiten', [
      check('Arkane Erholung (Magier)', C.traits, 'arcaneRecovery'),
      check('Gnomische Gerissenheit: Vorteil auf Int-, Wei- und Cha-Rettungswürfe gegen Magie', C.traits, 'gnomeCunning'),
      check('Artefaktkunde (Felsgnom): doppelter Übungsbonus in Geschichte', C.traits, 'artificerLore'),
      check('Magierrüstung als Schalter an der Rüstungsklasse', C.traits, 'mageArmor'),
      C.traits.mageArmor ? h('div', { class: 'bgrid' }, [num('RK mit Magierrüstung (ohne Geschicklichkeit)', C, 'mageArmorAC', 1, 30)]) : null,
      check('Talent Eingeweihter der Magie', C.traits, 'magicInitiate')
    ]));
    root.appendChild(panel('Hausregeln und Regelstand', [
      check('Lange Rast gibt alle Trefferwürfel zurück (2024). Ohne Haken: die Hälfte (2014)', C.traits, 'allHitDice'),
      check('Fester Bonus auf Zauberschaden (Hausregel)', set, 'damageBonusOn', true),
      set.damageBonusOn ? h('div', { class: 'bgrid' }, [num('Bonus pro Schadenswurf', set, 'spellDamageBonus', 0, 30)]) : null,
      check('Würfelanimation in der Bildmitte', set, 'diceAnim')
    ]));
    var L = C.load;
    root.appendChild(panel('Traglast', [
      h('div', { class: 'bgrid' }, [select('Berechnung', L.mode, [['manuell', 'Grenzen selbst eintragen'], ['haus', 'Formel aus der Wizbolt-Runde']], function (v) { L.mode = v; done(); })]),
      L.mode === 'haus'
        ? h('div', {}, [hint('Belastet ab (Stärke × 15 + Konstitution × 10) / 2, Traglast Stärke × 15, Maximum Stärke × 30.'), h('div', { class: 'bgrid' }, [num('Stark belastet ab', C, 'heavyLoad', 0, 9999, 'leer = aus')])])
        : h('div', { class: 'bgrid' }, [num('Belastet ab', L, 'belastet', 0, 9999, 'leer = aus'), num('Stark belastet ab', C, 'heavyLoad', 0, 9999, 'leer = aus'), num('Traglast', L, 'traglast', 0, 9999, 'leer = aus'), num('Maximum', L, 'max', 0, 9999, 'leer = aus')])
    ]));
  }

  return {
    startScreen: function (root) {
      root.appendChild(panel('Willkommen', [h('p', { text: 'Lege deinen Charakter an, lade eine Profildatei oder sieh dir zuerst das Beispiel an.' }), startButtons()]));
    },
    render: function (root) {
      root.appendChild(h('div', { class: 'filters subnav', role: 'tablist' }, SUBS.map(function (x) {
        return h('button', { class: 'chip', role: 'tab', 'aria-pressed': String(sub === x[0]), 'aria-selected': String(sub === x[0]), text: x[1], onclick: function () { sub = x[0]; api.render(); window.scrollTo(0, 0); } });
      })));
      ({ profile: profiles, basis: basis, uebung: uebung, magie: magie, zauber: zauber, waffen: waffen, merkmale: merkmale, regeln: regeln })[sub](root);
      var i = STEPS.indexOf(sub);
      if (i >= 0) root.appendChild(h('div', { class: 'btnrow', style: 'justify-content:flex-end;margin-top:14px' }, [
        h('button', { class: 'btn brass', text: i < STEPS.length - 1 ? 'Weiter' : 'Fertig, losspielen', onclick: function () {
          if (i < STEPS.length - 1) { sub = STEPS[i + 1]; api.render(); window.scrollTo(0, 0); } else api.tab('held');
        } })
      ]));
    }
  };
};
