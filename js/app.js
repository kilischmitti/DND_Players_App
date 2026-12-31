/* Wizbolt, Spielerbegleiter. Reines JavaScript ohne Abhängigkeiten, speichert lokal im Browser. */
(function () {
  'use strict';
  var D = window.WizDice;
  var PR = window.WizProfiles, PROF = null, CHAR, ST, CONFIG;
  var LV = PR.LV;
  var ui = { tab: 'held', filter: 'all', q: '', open: null, castLvl: {}, mode: null, crit: false, history: [], drawer: false, concPrompt: null, last: null };

  /* ---------- Hilfsfunktionen ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(base, over) {
    if (!over || typeof over !== 'object') return base;
    Object.keys(over).forEach(function (k) {
      var v = over[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) merge(base[k], v);
      else base[k] = v;
    });
    return base;
  }
  function h(tag, props, kids) {
    var el = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'value' || k === 'disabled') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return el;
  }
  var sg = D.signed;
  function $(id) { return document.getElementById(id); }

  /* ---------- Rückgängig: merkt sich die Spielwerte vor jeder Änderung ---------- */
  var UNDO_KEYS = ['hp', 'temp', 'death', 'slotsUsed', 'resUsed', 'hitDice', 'concentration', 'mageArmor', 'shieldSpell', 'recoveryUsed', 'miUsed', 'turn', 'exhaustion', 'conditions', 'inspiration', 'bonusDice', 'fxOn', 'compHp', 'initiative', 'observe', 'spellItemOn'];
  function snap() { var o = {}; UNDO_KEYS.forEach(function (k) { o[k] = ST[k] === undefined ? null : ST[k]; }); return JSON.stringify(o); }
  function track() {
    if (!ST) return;
    var now = snap();
    if (ui.snap && now !== ui.snap) { ui.undo.push(ui.snap); if (ui.undo.length > 30) ui.undo.shift(); }
    ui.snap = now; var b = $('undo'); if (b) b.disabled = !ui.undo.length;
  }
  function undoText(a, b) {
    if (a.hp !== b.hp) return 'TP wieder ' + b.hp;
    if (JSON.stringify(a.compHp) !== JSON.stringify(b.compHp)) return 'TP des Begleiters wie vorher';
    if (a.temp !== b.temp) return 'Temporäre TP wieder ' + b.temp;
    if (JSON.stringify(a.slotsUsed) !== JSON.stringify(b.slotsUsed)) return 'Zauberplätze zurückgesetzt';
    if (JSON.stringify(a.resUsed) !== JSON.stringify(b.resUsed)) return 'Aufladungen zurückgesetzt';
    if (JSON.stringify(a.conditions) !== JSON.stringify(b.conditions) || a.exhaustion !== b.exhaustion) return 'Zustände wie vorher';
    return 'Letzte Änderung zurückgenommen';
  }
  function undo() {
    if (!ui.undo.length) return;
    var cur = JSON.parse(snap()), old = JSON.parse(ui.undo.pop());
    UNDO_KEYS.forEach(function (k) { ST[k] = old[k]; });
    ui.snap = snap(); ui.concPrompt = null; save(); render(); renderTray(); toast(undoText(cur, old));
  }

  /* ---------- Zugleiste ---------- */
  var TURN = [['aktion', 'Aktion'], ['bonus', 'Bonusaktion'], ['reaktion', 'Reaktion'], ['bewegung', 'Bewegung']];
  function turnBar() {
    var t = ST.turn;
    if (!t) return h('div', { class: 'turnbar off' }, [h('button', { class: 'btn sm', text: 'Zugleiste einschalten', onclick: function () { ST.turnOff = false; ST.turn = {}; save(); render(); } }), h('span', { class: 'muted small', text: 'Merkt sich, was in deinem Zug schon verbraucht ist.' })]);
    var z = window.WizLink.zug, mz = z && z.r ? z : null;
    return h('div', { class: 'turnbar' + (mz && mz.d ? ' mine' : '') }, [mz ? h('div', { class: 'zuginfo', id: 'zugInfo' }, [h('b', { text: mz.d ? 'Du bist dran' : 'Am Zug: ' + mz.w }), h('span', { text: 'Runde ' + mz.r }),
      mz.d ? h('button', { class: 'btn sm brass', id: 'zugEnde', disabled: window.WizLink.zugDone ? 'disabled' : null, text: window.WizLink.zugDone ? 'Spielleiter weiß Bescheid' : 'Zug beenden', onclick: function () { window.WizLink.endTurn(); render(); } }) : null]) : null].concat(TURN.map(function (x) {
      return h('button', { class: 'turn' + (!t[x[0]] ? '' : x[0] === 'aktion' && t.aktion === 'Angriff' && (t.atk || 1) < attacksPer() ? ' part' : ' used'), 'aria-pressed': String(!!t[x[0]]), onclick: function () { if (t[x[0]]) { delete t[x[0]]; if (x[0] === 'aktion') delete t.atk; } else t[x[0]] = 'abgehakt'; save(); render(); } }, [h('b', { text: x[1] }), h('span', { text: t[x[0]] ? '✓ ' + t[x[0]] + (x[0] === 'aktion' && t.aktion === 'Angriff' && attacksPer() > 1 ? ' ' + (t.atk || 1) + ' von ' + attacksPer() : '') : x[0] === 'bewegung' && mz && mz.b ? 'noch ' + String(mz.b[0]).replace('.', ',') + ' m' : 'frei' })]);
    })).concat([
      mz ? null : h('button', { class: 'btn brass', text: 'Neuer Zug', onclick: function () { ST.turn = {}; ui.shieldHint = !!ST.shieldSpell; save(); render(); } }),
      h('button', { class: 'btn sm ghost', text: 'Aus', title: 'Zugleiste ausschalten', onclick: function () { ST.turn = null; ST.turnOff = true; save(); render(); } }),
      ui.shieldHint && ST.shieldSpell ? h('div', { class: 'alert shieldhint' }, [h('span', { text: 'Der Zauber Schild (+5 RK) endet normalerweise zu Beginn deines Zugs.' }),
        h('button', { class: 'btn sm brass', text: 'Schild beenden', onclick: function () { ST.shieldSpell = false; ui.shieldHint = false; save(); render(); } }),
        h('button', { class: 'btn sm ghost', text: 'Läuft weiter', onclick: function () { ui.shieldHint = false; render(); } })]) : null
    ]));
  }
  /* Waffenangriffe je Angriffsaktion: eigene Zahl oder aus den Merkmalen (Zusätzlicher Angriff) */
  function attacksPer() {
    if (+CHAR.attacks > 0) return +CHAR.attacks;
    return features().reduce(function (n, f) { var s = String(f.name).toLowerCase(); return Math.max(n, /drei zusätzliche angriffe/.test(s) ? 4 : /zwei zusätzliche angriffe/.test(s) ? 3 : /zusätzlicher angriff|extra-?angriff|extra-?attacke/.test(s) ? 2 : 1); }, 1);
  }
  /* Bei eingeschalteter Zugleiste prüfen, ob die Aktion noch frei ist. Ist sie verbraucht, wird nicht gewürfelt.
     Der Zauberplatz pro Zug ist nur eine Warnung, weil die Regel je nach Regelstand verschieden ist. */
  function useTurn(act, what, slot, run) {
    if (watching()) return;
    var t = ST.turn, warn = [];
    if (!t) { run(); return; }
    var label = TURN.filter(function (x) { return x[0] === act; })[0];
    var hit = what === 'Angriff' && act === 'aktion', per = attacksPer();
    if (label && t[act] && !(hit && t.aktion === 'Angriff' && (t.atk || 1) < per)) {
      var full = hit && t.aktion === 'Angriff' && per > 1, b = modal(label[1] + ' ist schon verbraucht', h('div', {}, [
        h('p', { text: full ? 'Du hast in diesem Zug schon ' + per + ' Angriffe gemacht.' : 'In diesem Zug schon benutzt: ' + t[act] + '.' }), h('p', { class: 'muted small', text: 'Es wurde nicht gewürfelt. Bekommst du eine weitere ' + label[1] + ', tippe oben in der Zugleiste auf „' + label[1] + '“, dann ist sie wieder frei.' }),
        h('div', { class: 'btnrow' }, [h('button', { class: 'btn brass', text: 'Verstanden', onclick: function () { b.close(); } }), h('button', { class: 'btn', text: 'Neuer Zug', onclick: function () { b.close(); ST.turn = {}; ui.shieldHint = !!ST.shieldSpell; save(); render(); } })])]));
      return;
    }
    if (slot && act !== 'reaktion' && t.slot) warn.push('In diesem Zug hast du schon einen Zauberplatz verbraucht (Regel 2024: nur einer pro Zug).');
    function go() { var old = JSON.stringify(t); if (label) { t.atk = hit ? (t.aktion === 'Angriff' ? t.atk || 1 : 0) + 1 : act === 'aktion' ? 0 : t.atk || 0; t[act] = what; } if (slot && act !== 'reaktion') t.slot = true; ui.back = function () { ST.turn = JSON.parse(old); }; run(); ui.back = null; save(); render(); }
    if (!warn.length) { go(); return; }
    var m = modal('Zauberplatz schon benutzt', h('div', {}, warn.map(function (w) { return h('p', { text: w }); }).concat([h('div', { class: 'btnrow' }, [
      h('button', { class: 'btn brass', text: 'Abbrechen', onclick: function () { m.close(); } }),
      h('button', { class: 'btn ghost', text: 'Trotzdem ausführen', onclick: function () { m.close(); go(); } })
    ])])));
  }

  /* ---------- Kurzanzeige TP und RK im Kopf ---------- */
  function miniVitals() {
    return h('button', { class: 'mini', id: 'mini', title: 'Zu Trefferpunkten und Rüstungsklasse', onclick: function () {
      var only = $('miniHp').hidden && $('acTile'); /* es fehlt nur die RK: dorthin blättern */
      if (only) { only.scrollIntoView({ block: 'center' }); miniSync(); return; }
      ui.tab = 'held'; render(); renderTray(); window.scrollTo(0, 0);
    } }, [
      h('span', { id: 'miniHp' }, ['TP ', h('b', { text: ST.hp + (ST.temp ? '+' + ST.temp : '') }), ' / ' + CHAR.hpMax]),
      h('span', { id: 'miniAc' }, ['RK ', h('b', { text: String(armor()) })])
    ]);
  }
  /* In der Kopfzeile steht, was auf der Seite gerade nicht zu sehen ist: TP und RK jeweils für sich.
     Im Kampf rutscht die RK nach unten, deshalb zählt dann auch „noch weiter unten“ als nicht zu sehen. */
  function miniSync() {
    var m = $('mini'); if (!m) return;
    var held = ui.tab === 'held', top = $('top').offsetHeight, tray = $('tray'), low = tray ? Math.min(window.innerHeight, tray.getBoundingClientRect().top || window.innerHeight) : window.innerHeight, fight = !!ST.turn || hasInit();
    function gone(el, below) { if (!held || !el) return true; var r = el.getBoundingClientRect(); return r.bottom < top + 8 || (below && r.top > low - 24); }
    var hp = gone(document.querySelector('.hp-panel'), false), ac = gone($('acTile'), fight), show = hp || ac;
    $('miniHp').hidden = !hp; $('miniAc').hidden = !ac;
    m.classList.toggle('show', show); m.setAttribute('aria-hidden', String(!show)); m.tabIndex = show ? 0 : -1;
  }

  /* ---------- Speicher ---------- */
  var saveTimer = null, saveFailed = false;
  function write() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!PROF) return;
    try { PR.save(PROF); saveFailed = false; }
    catch (e) { if (!saveFailed) toast('Speichern nicht möglich. Sichere deinen Charakter über das Disketten-Symbol.'); saveFailed = true; }
  }
  function save() { if (PROF) PR.syncPb(PROF); if (ST) ST.changed = Date.now(); track(); clearTimeout(saveTimer); saveTimer = setTimeout(write, 150); window.WizLink.changed(); }
  function flush() { if (saveTimer) write(); }
  function use(p) {
    PROF = p; CHAR = p ? p.char : null; ST = p ? p.state : null;
    ui.undo = []; ui.snap = null; ui.history = []; ui.last = null; ui.drawer = false; ui.mode = null; ui.crit = false; ui.concPrompt = null;
    ui.open = null; ui.castLvl = {}; ui.filter = 'all'; ui.q = ''; ui.inv = null;
    freeCount = 1; freeMod = 0;
    ui.shieldHint = false; ui.deathHold = false;
    if (ST) { var fresh = !ST.firstUse; if (fresh) ST.firstUse = new Date().toISOString(); ui.snap = snap(); if (fresh) save(); }
    window.WizLink.changed();
  }
  function refresh() { render(); renderTray(); renderDrawer(); }

  /* ---------- Abgeleitete Werte ---------- */
  function pb() { return D.profBonus(CHAR.level); }
  function mod(a) { return D.abilityMod(CHAR.abilities[a]); }
  /* Wirkungen aktiver Merkmale. Mit „nur bei“ (vs) zählen sie nicht automatisch, sondern bekommen eine eigene Zeile. */
  function fxFeatures() {
    var items = ST.inv.items.filter(function (i) { return i.fx && i.fx.length && i.qty > 0; }).map(function (i) { return { id: i.id, name: i.name, fx: i.fx, fxSwitch: true, item: i }; });
    return features().filter(function (f) { return f.fx && f.fx.length; }).concat(items);
  }
  function fxIsOn(f) { if (f.item) return !!f.item.worn; return !f.fxSwitch || !!(ST.fxOn || {})[f.id]; }
  function fxList(keys, special) {
    var out = [];
    fxFeatures().filter(fxIsOn).forEach(function (f) { f.fx.forEach(function (e) { if (keys.some(function (k) { return e.on.indexOf(k) >= 0; }) && !!e.vs === !!special) out.push({ e: e, name: f.name }); }); });
    return out;
  }
  function fxVal(e) { return e.how !== 'bonus' || e.from === 'dice' ? 0 : e.from === 'pb' ? pb() : e.from ? mod(e.from) : +e.val || 0; }
  /* Würfel aus Wirkungen: Liste { e, name }; als Text „+1W6“; als Gruppen für die Würfel-Engine */
  function isDie(x) { return x.e.how === 'bonus' && x.e.from === 'dice'; }
  function fxDice(keys) { return fxList(keys).filter(isDie); }
  function fxDiceText(keys) { return fxDice(keys).map(function (x) { return ' ' + window.WIZ_fxDie(x.e); }).join(''); }
  function dieGroup(x) { var n = +x.e.dn || 1; return { n: Math.abs(n), sides: +x.e.ds || 6, sign: n < 0 ? -1 : 1 }; }
  function fxSum(keys) { return fxList(keys).reduce(function (n, x) { return n + fxVal(x.e); }, 0); }
  function fxMode(keys) {
    var l = fxList(keys), adv = l.some(function (x) { return x.e.how === 'adv'; }), dis = l.some(function (x) { return x.e.how === 'dis'; });
    return adv === dis ? '' : adv ? 'adv' : 'dis';
  }
  /* Doppelter Übungsbonus ersetzt den normalen, egal ob geübt oder nicht (Hausregel des Spielleiters) */
  function fxDouble(keys) { return fxList(keys).some(function (x) { return x.e.how === 'exp'; }); }
  function saveProfPart(a) { return CHAR.saveProf[a] ? pb() : 0; }
  function skillProfPart(s) { return CHAR.skillProf[s.id] === 2 ? 2 * pb() : CHAR.skillProf[s.id] ? pb() : CHAR.traits.jack ? Math.floor(pb() / 2) : 0; }
  function fxMark(keys, noDouble) {
    var t = [!noDouble && fxDouble(keys) ? 'doppelter Übungsbonus' : '', { adv: 'Vorteil', dis: 'Nachteil' }[fxMode(keys)] || '', fxDiceText(keys).trim()].filter(Boolean).join(', ');
    return t ? ' (' + t + ')' : '';
  }
  function saveKeys(a) { return ['save:' + a, 'save:all']; }
  function checkKeys(a) { return ['check:' + a, 'check:all']; }
  function skillKeys(s) { return ['skill:' + s.id].concat(checkKeys(s.abil)); }
  var INITKEYS = ['init', 'check:DEX', 'check:all'];
  function passive(s) { return 10 + skillBonus(s) + ({ adv: 5, dis: -5 }[fxMode(skillKeys(s))] || 0); }
  function toggleFx(f) { if (watching()) return; if (f.item) { wearItem(f.item); return; } ST.fxOn = ST.fxOn || {}; ST.fxOn[f.id] = !ST.fxOn[f.id]; save(); render(); }
  function saveBonus(a) { return mod(a) + (fxDouble(saveKeys(a)) ? 2 * pb() : saveProfPart(a)) + fxSum(saveKeys(a)); }
  function skillBonus(s) { return mod(s.abil) + fxSum(skillKeys(s)) + (fxDouble(skillKeys(s)) ? 2 * pb() : skillProfPart(s)); }
  function isCaster() { return !!CHAR.spellAbility; }
  function spellMod() { return isCaster() ? mod(CHAR.spellAbility) : 0; }
  function initBonus() { return mod('DEX') + (+CHAR.initBonus || 0) + fxSum(INITKEYS); }
  function spells() { return PROF.content.spells; }
  /* Bonus eines Gegenstands auf Zauberangriff und Zauber-SG, z. B. Mondsichel +2 */
  function spellItemMax() { return isCaster() ? +CHAR.spellItemBonus || 0 : 0; }
  function spellItemOn() { return ST.spellItemOn !== false; }
  function spellItem() { return spellItemOn() ? spellItemMax() : 0; }
  function spellItemName() { return CHAR.spellItemName || 'Zaubergegenstand'; }
  function toggleSpellItem() { ST.spellItemOn = !spellItemOn(); save(); render(); }
  function spellAtk() { return pb() + spellMod() + spellItem() + fxSum(['spell']); }
  function spellDC() { return 8 + pb() + spellMod() + spellItem(); }
  function armorDef() { return window.WIZ_ARMOR.filter(function (a) { return a.id === CHAR.armorType; })[0] || null; }
  function hasSpell(name) { return spells().some(function (s) { return s.name === name; }); }
  function mageOn() { return !!ST.mageArmor && (CHAR.traits.mageArmor || hasSpell('Magierrüstung')); }
  function armor() {
    var a = armorDef(), v;
    if (mageOn()) v = CHAR.mageArmorAC + mod('DEX');
    else if (!a) v = CHAR.baseAC + (+CHAR.armorMagic || 0);
    else v = a.ac + (a.cat === 'light' ? mod('DEX') : a.cat === 'medium' ? Math.min(2, mod('DEX')) : 0) + (+CHAR.armorMagic || 0);
    if (CHAR.shield) v += 2 + (+CHAR.shieldMagic || 0);
    if (ST.shieldSpell) v += 5;
    return v + fxSum(['ac']);
  }
  function armorText() {
    var t = [], a = armorDef();
    if (mageOn()) t.push('Magierrüstung'); else if (a) t.push(a.name + (+CHAR.armorMagic ? ' +' + CHAR.armorMagic : '')); else if (+CHAR.armorMagic) t.push('magisch +' + CHAR.armorMagic);
    if (CHAR.shield) t.push('Schild' + (+CHAR.shieldMagic ? ' +' + CHAR.shieldMagic : ''));
    if (ST.shieldSpell) t.push('Zauber Schild');
    return t.join(', ');
  }
  function armorModal() {
    var body = h('div'), m;
    function sel(label, value, opts, fn) { return h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), h('select', { 'aria-label': label, onchange: function (e) { fn(e.target.value); save(); render(); draw(); } }, opts.map(function (o) { return h('option', { value: o[0], selected: String(o[0]) === String(value), text: o[1] }); }))]); }
    function chk(label, obj, key) { return h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: !!obj[key], onchange: function (e) { obj[key] = e.target.checked; save(); render(); draw(); } }), label]); }
    var plus = [[0, 'nicht magisch'], [1, '+1'], [2, '+2'], [3, '+3']];
    function draw() {
      body.innerHTML = '';
      var a = armorDef(), warn = [];
      if (a && !CHAR.armorProf[a.cat]) warn.push('Mit dieser Rüstung bist du nicht vertraut: Nachteil auf Stärke- und Geschicklichkeitswürfe, kein Zauberwirken.');
      if (CHAR.shield && !CHAR.armorProf.shield) warn.push('Ohne Vertrautheit mit Schilden zählt der Bonus nach den Regeln nicht.');
      [h('p', {}, ['Rüstungsklasse ', h('b', { class: 'num', text: String(armor()) })]),
        sel('Rüstung', CHAR.armorType, [['manual', 'Eigener Grundwert (' + CHAR.baseAC + ')']].concat(window.WIZ_ARMOR.map(function (x) { return [x.id, x.name]; })), function (v) { CHAR.armorType = v; }),
        sel('Magische Rüstung', CHAR.armorMagic, plus, function (v) { CHAR.armorMagic = +v; }),
        chk('Schild (+2)', CHAR, 'shield'),
        CHAR.shield ? sel('Magischer Schild', CHAR.shieldMagic, plus, function (v) { CHAR.shieldMagic = +v; }) : null,
        CHAR.traits.mageArmor || hasSpell('Magierrüstung') ? chk('Zauber Magierrüstung (' + CHAR.mageArmorAC + ' + Ges, ersetzt die Rüstung)', ST, 'mageArmor') : null,
        hasSpell('Schild') ? chk('Zauber Schild (+5 bis zu deinem nächsten Zug)', ST, 'shieldSpell') : null
      ].concat(warn.map(function (w) { return h('div', { class: 'alert warn', text: w }); }), [h('div', { class: 'btnrow', style: 'margin-top:12px' }, [h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); } })])]).forEach(function (n) { if (n) body.appendChild(n); });
    }
    m = modal('Rüstungsklasse', body); draw();
  }
  function prepMax() { return CHAR.prepMax !== null && CHAR.prepMax !== undefined && CHAR.prepMax !== '' ? +CHAR.prepMax : Math.max(1, spellMod() + CHAR.level); }
  function prepCount() { return spells().filter(function (s) { return s.level > 0 && ST.prepared[s.id]; }).length; }
  function dmgBonus() { return ST.settings.damageBonusOn ? (+ST.settings.spellDamageBonus || 0) : 0; }
  function abilShort(id) { return window.WIZ_ABILITIES.filter(function (a) { return a.id === id; })[0].short; }
  function slotsLeft(l) { return Math.max(0, (CHAR.slotsMax[l] || 0) - (ST.slotsUsed[l] || 0)); }
  function maxSlotLevel() { return LV.slice().reverse().filter(function (l) { return CHAR.slotsMax[l] > 0; })[0] || 0; }

  /* Werte für den Spielleiter (js/spielleiter.js), ohne Notizen, Inventar und Zauberliste */
  function linkData() {
    function pas(id) { return passive(window.WIZ_SKILLS.filter(function (s) { return s.id === id; })[0]); }
    var sv = {}; ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].forEach(function (a) { sv[a] = saveBonus(a); });
    return { n: CHAR.name || '', kl: [CHAR.race, window.WIZ_klassText(CHAR), 'Stufe ' + CHAR.level].filter(Boolean).join(', '), hp: ST.hp, max: CHAR.hpMax, tmp: ST.temp || 0, ds: [ST.death.s, ST.death.f], ac: armor(), pw: pas('perception'),
      init: initBonus(), ini: hasInit() ? ST.initiative : null, spd: speedText(), dark: CHAR.darkvision || '', dc: isCaster() ? spellDC() : null, conc: ST.concentration || '', ex: +ST.exhaustion || 0, insp: !!ST.inspiration, obs: !!ST.observe, sv: sv, co: Object.keys(activeConds()),
      be: (CHAR.companions || []).slice(0, 12).map(function (c) { return { n: c.name || '', hp: compHp(c), max: c.hpMax, ac: c.ac, kd: c.kind || '' }; }),
      sl: LV.filter(function (l) { return CHAR.slotsMax[l] > 0; }).map(function (l) { return [+l, slotsLeft(l), CHAR.slotsMax[l]]; }),
      tu: ST.turn ? ['aktion', 'bonus', 'reaktion'].map(function (k) { return ST.turn[k] ? ST.turn[k] + (k === 'aktion' && ST.turn.aktion === 'Angriff' && attacksPer() > 1 ? ' ' + (ST.turn.atk || 1) + ' von ' + attacksPer() : '') : ''; }) : null };
  }

  /* ---------- Rückmeldung ---------- */
  var toastTimer;
  function toast(msg) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = h('div', { class: 'toast', role: 'status', text: msg }); document.body.appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 3200);
  }
  function modal(title, body, sticky) {
    var bg = h('div', { class: 'modal-bg', onclick: function (e) { if (e.target === bg && !sticky) bg.remove(); } });
    var m = h('div', { class: 'modal', role: 'dialog', 'aria-label': title }, [h('h2', { text: title }), body]);
    bg.appendChild(m); document.body.appendChild(bg);
    return { close: function () { bg.remove(); } };
  }

  /* ---------- Würfe ---------- */
  function d20text(r) {
    var inner = r.rolls.length === 2 ? r.rolls.join(', ') + ' → ' + r.kept : String(r.kept);
    return 'd20 (' + inner + ')' + (r.mod ? ' ' + sg(r.mod) : '');
  }
  function diceText(r) {
    var parts = r.groups.map(function (g) { return (g.sign < 0 ? '−' : '') + g.n + 'd' + g.sides + ' (' + g.values.join('+') + ')'; });
    return parts.join(' + ') + (r.mod ? ' ' + sg(r.mod) : '');
  }
  function d20Pill(label, bonus, forceMode, opt) {
    opt = opt || {};
    var mode = forceMode || ui.mode, fromFx = '';
    if (opt.keys && !forceMode) {
      var act = fxList(opt.keys).filter(function (x) { return x.e.how === 'adv' || x.e.how === 'dis'; }), more = act.concat(opt.more ? [opt.more] : [], ui.pre && ui.pre.insp && !opt.comp ? [{ e: { how: 'adv' }, name: 'Inspiration' }] : []);
      var adv = mode === 'adv' || more.some(function (x) { return x.e.how === 'adv'; }), dis = mode === 'dis' || more.some(function (x) { return x.e.how === 'dis'; });
      if (more.length) { fromFx = more.map(function (x) { return (x.e.how === 'adv' ? 'Vorteil' : 'Nachteil') + ': ' + x.name; }).join(', ') + (adv && dis ? ', hebt sich auf' : ''); mode = adv === dis ? null : adv ? 'adv' : 'dis'; }
    }
    var worn = opt.comp ? 0 : 2 * (+ST.exhaustion || 0);
    var r = D.d20(bonus - worn, mode);
    if (!forceMode) ui.mode = null;
    var note = fromFx ? ' · ' + fromFx : '';
    var lucky = CHAR.traits.lucky && !opt.comp; D.tag({ label: label, note: fromFx, lucky: lucky, kind: opt.comp ? '' : rollKind(opt.keys, opt.title) });
    if (lucky && !r.hand && r.kept === 1) { var n = D.randInt(20); r.rolls[r.rolls.indexOf(1)] = n; r.kept = r.rolls.length < 2 ? n : mode === 'dis' ? Math.min.apply(null, r.rolls) : Math.max.apply(null, r.rolls); note += ' · Glück: 1 neu gewürfelt'; }
    if (opt.min10 && r.kept < 10) { note += ' · Verlässliches Talent: ' + r.kept + ' zählt als 10'; }
    var used = opt.min10 ? Math.max(10, r.kept) : r.kept;
    if (worn) note += ' · Erschöpfung −' + worn;
    /* Würfel aus Wirkungen, z. B. +1W4: zählen zum Ergebnis, nicht zur natürlichen 20 */
    var plus = 0, extra = (opt.keys ? fxDice(opt.keys) : []).concat(opt.more && isDie(opt.more) ? [opt.more] : []), exd = [], pre = ui.pre && !opt.comp ? ui.pre.dice : [];
    extra = extra.concat(pre.map(function (b) { return { e: { how: 'bonus', from: 'dice', dn: 1, ds: +b.die.slice(1) }, name: 'Bonuswürfel' }; }));
    extra.forEach(function (x) { var q = D.roll({ dice: [dieGroup(x)], mod: 0 }); D.tag({ label: x.name }); plus += q.total; note += ' · ' + window.WIZ_fxDie(x.e) + ' (' + q.groups[0].values.join('+') + ') ' + x.name; if (!q.hand) q.groups[0].values.forEach(function (v) { exd.push({ sides: q.groups[0].sides, v: v }); }); });
    var total = used + r.mod + plus, crit = r.kept >= (opt.critFrom || 20), fumble = r.kept === 1;
    var tag = mode === 'adv' ? ' mit Vorteil' : mode === 'dis' ? ' mit Nachteil' : '';
    var dd = r.rolls.map(function (v) { return { sides: 20, v: v, drop: r.rolls.length === 2 && v !== r.kept }; });
    if (dd.length === 2 && dd[0].v === dd[1].v) dd[1].drop = true; dd = dd.concat(exd);
    return { label: label + tag, value: total, detail: d20text(r) + note, tone: crit ? 'crit' : fumble ? 'fumble' : '', nat: crit ? 'Natürliche ' + r.kept : fumble ? 'Natürliche 1' : '', dice: dd, nat20: r.kept === 20, nat1: fumble, hand: r.hand, pre: pre.map(function (b) { return b.id; }) };
  }
  function dicePill(label, formula, extra, critDouble) {
    var p = D.parse(formula);
    if (critDouble) p = { dice: p.dice.map(function (d) { return { n: d.n * 2, sides: d.sides, sign: d.sign }; }), mod: p.mod };
    var r = D.roll(p, extra); D.tag({ label: label, crit: !!critDouble });
    var dd = [];
    if (!r.hand) r.groups.forEach(function (g) { if (g.sign > 0) g.values.forEach(function (v) { dd.push({ sides: g.sides, v: v }); }); });
    return { label: label, value: r.total, detail: diceText(r), tone: critDouble ? 'crit' : '', dice: dd, hand: r.hand };
  }
  /* Wurf ausführen: build() erzeugt die Würfe, then(ergebnis) macht weiter. Wer mit echten Würfeln spielt, trägt vorher seine Augen ein. */
  function dice(title, build, then) {
    var mode = ui.mode, crit = ui.crit, back = ui.back; ui.pre = null; if (ST.observe) { then(build()); return; }
    var list = plan(), d = list.filter(function (q) { return q.d20 && q.kind; })[0], offer = d ? bonusOffers(d.kind) : [];
    function plan() { var l = D.record(build); ui.mode = mode; ui.crit = crit; return l; }
    function undo() { ui.pre = null; ui.mode = mode; if (back) { back(); save(); render(); } }
    /* eingesetzte Bonuswürfel und Inspiration sind mit dem Wurf verbraucht */
    function finish(res) { var p = ui.pre; ui.pre = null; if (p) { p.dice.forEach(function (b) { if (!b.keep) dropBonus(b); }); if (p.insp) ST.inspiration = false; } then(res); }
    function go(late) {
      if (!ST.settings.hand || !list.length) { finish(build()); if (late) { save(); render(); renderHead(); } return; }
      askDice(title, list, function (vals) { ui.mode = mode; ui.crit = crit; finish(D.feed(vals, build)); save(); render(); renderHead(); }, undo);
    }
    if (!offer.length) { go(false); return; }
    askBonus(title, offer, function (pre) { ui.mode = mode; ui.crit = crit; ui.pre = pre; list = plan(); go(true); }, undo);
  }
  /* Vor dem Wurf fragen, was dazukommt: Bonuswürfel, die für diese Art Wurf gelten, und Inspiration (Vorteil) */
  function rollKind(keys, title) { var k = (keys || []).join(' '); return /\b(atk|spell)\b/.test(k) ? 'atk' : /save:/.test(k) || /Rettung/.test(title || '') ? 'save' : k ? 'check' : ''; }
  function bonusOffers(kind) { var l = bonusDice().filter(function (b) { return !b.on || b.on.indexOf(kind) >= 0; }).map(function (b) { return { b: b, on: b.keep, label: '+ ' + deWuerfel(b.die), note: b.keep ? 'bleibt erhalten' : 'danach verbraucht' }; }); if (ST.inspiration) l.push({ insp: true, on: false, label: 'Inspiration: Vorteil', note: 'danach verbraucht' }); return l; }
  function askBonus(title, offer, ok, cancel) {
    var done = false, goBtn = h('button', { class: 'btn brass', id: 'preGo', onclick: function () { if (done) return; done = true; m.close(); ok({ dice: offer.filter(function (o) { return o.on && o.b; }).map(function (o) { return o.b; }), insp: offer.some(function (o) { return o.on && o.insp; }) }); } });
    function label() { var l = offer.filter(function (o) { return o.on; }).map(function (o) { return o.insp ? 'Inspiration' : o.label.slice(2); }); goBtn.textContent = l.length ? 'Mit ' + l.join(' und ') + ' würfeln' : 'Ohne Bonus würfeln'; }
    var rows = offer.map(function (o, i) { var b = h('button', { class: 'btn prebonus', 'data-pre': String(i), 'aria-pressed': String(!!o.on), onclick: function () { o.on = !o.on; b.setAttribute('aria-pressed', String(o.on)); label(); } }, [h('b', { text: o.label }), h('small', { text: o.note })]); return b; });
    label(); var m = modal(title + ': Bonus dazunehmen?', h('div', {}, [h('p', { class: 'muted', text: 'Antippen, was bei diesem Wurf zählen soll.' }), h('div', { class: 'prelist' }, rows), h('div', { class: 'btnrow', style: 'margin-top:16px' }, [goBtn, h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { if (done) return; done = true; m.close(); cancel(); } })])]), true);
  }
  function askDice(title, list, ok, cancel) {
    var ins = [], outs = [], err = h('p', { class: 'handerr', role: 'alert' });
    function val(i) { var v = ins[i].value.trim(); return v === '' ? null : /^\d+$/.test(v) ? +v : NaN; }
    function bad(i) { var v = val(i), q = list[i]; return v !== null && !(v >= q.n && v <= q.n * q.sides); }
    function show(i) {
      var v = val(i), q = list[i]; ins[i].classList.toggle('bad', bad(i));
      outs[i].textContent = v === null ? '= ?' : bad(i) ? q.n + ' bis ' + q.n * q.sides : '= ' + (q.sign * v + q.mod); outs[i].className = 'handsum' + (q.d20 && v === 20 ? ' good' : q.d20 && v === 1 ? ' low' : '');
    }
    var rows = list.map(function (q, i) {
      var w = (q.n === 1 ? '' : q.n) + 'W' + q.sides, two = q.mode === 'adv' || q.mode === 'dis', tip = [];
      if (two) tip.push((q.mode === 'adv' ? 'Vorteil' : 'Nachteil') + ': zweimal würfeln, ' + (q.mode === 'adv' ? 'höheren' : 'niedrigeren') + ' Wert eintragen');
      if (q.lucky) tip.push('Glück: Bei einer 1 noch einmal würfeln, der neue Wert zählt'); if (q.n > 1) tip.push('Alle Würfel zusammenzählen'); if (q.crit) tip.push('Kritisch: schon verdoppelt');
      ins[i] = h('input', { type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: '4', autocomplete: 'off', class: 'handin', 'aria-label': q.label + ', gewürfelte Augen ' + w, oninput: function () { err.textContent = ''; show(i); }, onkeydown: function (e) { if (e.key !== 'Enter') return; e.preventDefault(); if (ins[i + 1]) ins[i + 1].focus(); else go(); } });
      outs[i] = h('b', { class: 'handsum', text: '= ?' });
      return h('div', { class: 'handrow' }, [h('div', { class: 'handlab' }, [h('span', { text: q.label }), tip.length ? h('small', { class: 'muted', text: tip.join('. ') + '.' }) : null]),
        h('div', { class: 'handcalc' }, [h('b', { class: 'handdie', text: (q.sign < 0 ? '−' : '') + (two ? '2× W20' : w) }), ins[i], q.mod ? h('b', { class: 'handmod', text: (q.mod > 0 ? '+ ' : '− ') + Math.abs(q.mod) }) : null, outs[i]])]);
    });
    var done = false, m = modal(title + ': jetzt würfeln', h('div', { class: 'hand' }, [h('div', {}, rows), err, h('p', { class: 'muted small', text: 'Trage nur die Augen ein, der Bonus kommt von selbst dazu. Leeres Feld: Die App würfelt.' }),
      h('div', { class: 'btnrow' }, [h('button', { class: 'btn brass', id: 'handOk', text: 'Übernehmen', onclick: go }), h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { if (done) return; done = true; m.close(); if (cancel) cancel(); } })])]), true);
    function go() {
      if (done) return; for (var i = 0; i < list.length; i++) if (bad(i)) { err.textContent = 'Mit ' + list[i].n + 'W' + list[i].sides + ' geht nur ' + list[i].n + ' bis ' + list[i].n * list[i].sides + '.'; ins[i].focus(); return; }
      done = true; var v = list.map(function (q, k) { return val(k); }); m.close(); ok(v);
    }
    ins[0].focus();
  }
  function showRoll(title, sub, pills, after, meta) {
    if (ui.tab !== 'wuerfel' && watching()) return;
    closeOutcome();
    var entry = { title: title, sub: sub || '', pills: pills, ts: new Date(), after: after }; Object.assign(entry, meta || {});
    ui.last = entry; ui.history.unshift(entry); if (ui.history.length > 60) ui.history.pop();
    var done = function () { if (document.getElementById('formula')) render(); renderTray(true); renderHead(); if (ui.drawer) renderDrawer(); if (after) after(); };
    playDice(entry, done);
  }

  function aboutPanel() {
    return h('section', { class: 'panel about' }, [
      h('h2', { text: 'Über die Heldenschmiede' }),
      h('p', { class: 'about-version', text: 'Version ' + window.WIZ_VERSION + ' vom ' + window.WIZ_DATE })
    ].concat(window.WIZ_CREDITS.map(function (c) {
      return h('div', { class: 'about-one' }, [h('p', {}, [h('b', { text: c[0] }), h('span', { text: ' – ' + c[2] })]), h('small', { text: c[3] })]);
    })));
  }

  /* ---------- Würfelanimation ---------- */
  var anim = { finish: null };
  function reducedMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function playDice(entry, done) {
    if (anim.finish) anim.finish();
    var dice = [];
    entry.pills.forEach(function (p) { if (p.dice && !p.hand) dice = dice.concat(p.dice); });
    var nat20 = entry.pills.some(function (p) { return p.nat20; }), nat1 = !nat20 && entry.pills.some(function (p) { return p.nat1; });
    if (!dice.length || ST.settings.diceAnim === false || reducedMotion() || !document.body.animate || !window.WizDice3d) { done(); return; }
    var more = Math.max(0, dice.length - 8); dice = dice.slice(0, 8);
    var stage = h('div', { class: 'dice-stage' + (nat20 ? ' is-crit' : nat1 ? ' is-fumble' : ''), 'aria-hidden': 'true' });
    var canvas = h('canvas', { class: 'dice-canvas' });
    stage.appendChild(canvas);
    if (more) stage.appendChild(h('div', { class: 'dice-more', text: '+ ' + more + ' weitere Würfel' }));
    if (nat20 || nat1) {
      stage.appendChild(h('div', { class: 'fx-glow' }));
      if (nat20) { stage.appendChild(h('div', { class: 'fx-rays' })); stage.appendChild(h('div', { class: 'fx-ring' })); stage.appendChild(h('div', { class: 'fx-ring r2' })); }
      var parts = h('div', { class: 'fx-parts' });
      for (var i = 0; i < (nat20 ? 26 : 14); i++) {
        var a = Math.random() * Math.PI * 2, dist = (nat20 ? 150 : 90) + Math.random() * (nat20 ? 170 : 80);
        parts.appendChild(h('i', { style: '--dx:' + Math.round(Math.cos(a) * dist) + 'px;--dy:' + Math.round(Math.sin(a) * dist + (nat1 ? 60 : 0)) + 'px;--s:' + (4 + Math.round(Math.random() * 8)) + 'px;animation-delay:' + (1180 + Math.round(Math.random() * 160)) + 'ms' }));
      }
      stage.appendChild(parts);
      stage.appendChild(h('div', { class: 'fx-banner', text: nat20 ? 'Natürliche 20!' : 'Natürliche 1' }));
    }
    document.body.appendChild(stage);
    var sound = ST.settings.sound !== false && window.WizFx;
    var run = window.WizDice3d.run(canvas, dice, function () { if (sound) window.WizFx.sound('thud'); });
    var timers = [], finished = false;
    function finish() {
      if (finished) return; finished = true; run.stop(); timers.forEach(clearTimeout); anim.finish = null;
      stage.remove(); done();
    }
    anim.finish = finish;
    stage.addEventListener('pointerdown', function () { finish(); });
    timers.push(setTimeout(function () {
      var tr = $('tray').getBoundingClientRect(), rr = canvas.getBoundingClientRect();
      var dx = tr.left + 90 - (rr.left + rr.width / 2), dy = tr.top + tr.height / 2 - (rr.top + rr.height / 2);
      stage.classList.add('flying');
      var a = canvas.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.22)', opacity: .15 }], { duration: 480, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
      a.onfinish = finish;
      timers.push(setTimeout(finish, 700));
    }, run.landedAfter + ((nat20 || nat1) ? 1500 : 700)));
  }

  /* ---------- Kampf- und Zaubereffekte ---------- */
  function fxOn() { return ST.settings.fx !== false && !reducedMotion() && !!window.WizFx; }
  function playFx(kind, outcome, word, done) { window.WizFx.play(kind, outcome, { sound: ST.settings.sound !== false, word: word, done: done }); }
  /* Getroffen: Der Schaden wird gleich gewürfelt. Nur beim kritischen Treffer fragen wir, ob die Würfel verdoppelt werden (das entscheidet der Spielleiter). */
  function strike(o) { var w = o.weapon; if (!w || !w.dice) return; if (o.crit && !ui.crit) askDamage(w); else weaponDamageRoll(w); }
  function closeOutcome() { var o = document.querySelector('.outcome'); if (o) o.remove(); }
  /* Verbunden: Ziel und Ergebnis kommen vom Spielergerät mit der Battlemap, die Animation hier läuft erst danach. Sonst wird hier gefragt. */
  function aimOnMap(o, a) {
    return function () {
      var p = ui.last && ui.last.pills[0]; if (a.roll) a.roll = p && isFinite(p.value) ? +p.value : null; else a.roll = null;
      a.auto = o.auto === 'miss' ? 'miss' : ''; a.noMiss = !!o.noMiss; a.noKill = !!o.noKill;
      var sent = window.WizLink.attack(a, function (res, n, kd) {
        closeOutcome(); if (res === 'kein' || res === 'ab') { if (res === 'ab') toast('Zielwahl auf der Karte abgebrochen.'); askOutcome(o); return; }
        var word = res === 'kill' ? 'Getötet!' : res === 'miss' ? (o.save ? 'Ausgewichen!' : 'Daneben!') : (o.save ? 'Erwischt!' : 'Treffer!');
        if (a.sh) toast(n ? n + (n === 1 ? ' Ziel' : ' Ziele') + ' in der Fläche' + (kd ? ', ' + kd + ' besiegt' : '') : 'Niemand in der Fläche');
        ui.mapKind = o.kind; var w = a.weapon && res === 'hit' && a.weapon.dice ? a.weapon : null; ui.mapHit = w ? { w: w.id, id: a.id } : null;
        var play = function () { if (anim.finish) { setTimeout(play, 300); return; } var next = w ? function () { strike(o); } : null; if (fxOn()) playFx(o.kind, res, word, next); else if (next) next(); else if (!a.sh) toast(word); }; play();
      });
      if (!sent) { askOutcome(o); return; }
      closeOutcome();
      document.body.appendChild(h('div', { class: 'outcome waiting', role: 'status' }, [h('b', { text: o.title }), h('span', { text: a.sh ? 'Fläche auf der Karte ausrichten' : 'Ziel auf der Karte antippen' }),
        h('button', { class: 'btn', text: 'Ohne Karte', onclick: function () { window.WizLink.cancel(); closeOutcome(); askOutcome(o); } })]));
    };
  }
  /* Nur Zauber mit Angriff, Rettungswurf, Geschossen oder schädlicher Fläche gehen an die Karte */
  function spellAim(sp, pills) {
    var rolls = sp.roll.filter(function (r) { return !r.later; }), has = function (k) { return rolls.filter(function (r) { return r.kind === k; })[0]; };
    if (has('heal')) return null; var atk = has('attack'), sv = has('save'), sh = atk ? null : window.WizLink.shape(sp.range, sp.text), typed = rolls.filter(function (r) { return r.type; })[0];
    if (!atk && !sv && !has('darts') && !(sh && has('dmg'))) return null;
    return { sp: true, n: sp.name, ty: typed ? String(typed.type) : '', roll: !!atk, crit: !!atk && pills.some(function (p) { return p.nat20; }), dc: !atk && sv ? spellDC() : null, ab: sv ? abilShort(sv.abil) : '', sh: sh };
  }
  /* Frage nach dem Würfeln, ob der Angriff oder Zauber gewirkt hat */
  function askOutcome(o) {
    closeOutcome();
    if (!fxOn() && !(o.weapon && o.weapon.dice)) return;
    function playFx2(k, res, word, done) { if (fxOn()) playFx(k, res, word, done); else if (done) done(); else if (word) toast(word); }
    if (o.auto) { if (o.auto === 'miss') playFx2(o.kind, 'miss', 'Daneben!'); else playFx2(o.kind, 'hit', ''); return; }
    function pick(outcome, word) { return function () { closeOutcome(); playFx2(o.kind, outcome, word, outcome === 'hit' ? function () { strike(o); } : null); }; }
    var labels = o.save ? ['Rettung misslungen', 'Rettung geschafft'] : ['Getroffen', 'Daneben'];
    document.body.appendChild(h('div', { class: 'outcome', role: 'group', 'aria-label': 'Ergebnis' }, [
      h('b', { text: o.title }),
      h('button', { class: 'btn brass', text: labels[0], onclick: pick('hit', o.save ? 'Erwischt!' : 'Treffer!') }),
      o.noMiss ? null : h('button', { class: 'btn', text: labels[1], onclick: pick('miss', o.save ? 'Ausgewichen!' : 'Daneben!') }),
      o.noKill ? null : h('button', { class: 'btn danger-fill', text: 'Getötet', onclick: pick('kill', 'Getötet!') }),
      h('button', { class: 'btn ghost', text: '✕', 'aria-label': 'Schließen', onclick: closeOutcome })
    ]));
  }
  /* Welcher Effekt gehört zu einem Zauber? */
  function spellFx(sp, pills) {
    var rolls = sp.roll.filter(function (r) { return !r.later; }), kinds = rolls.map(function (r) { return r.kind; });
    var typed = sp.roll.filter(function (r) { return r.type; })[0], type = typed ? String(typed.type) : '';
    var body = { 'Wucht': 'stone', 'Stich': 'dart', 'Hieb': 'scimitar' }[type], own = window.WizFx.spellKind(sp.name), exact = window.WizFx.spellExact(sp.name);
    var known = window.WizFx.kinds.filter(function (k) { return type.indexOf(k) >= 0; })[0] || body;
    if (kinds.indexOf('heal') >= 0) return { kind: 'heal', auto: 'hit', title: sp.name };
    var damage = kinds.some(function (k) { return k === 'dmg' || k === 'darts'; });
    var offensive = damage || kinds.some(function (k) { return k === 'attack' || k === 'save'; });
    if (!offensive) return { kind: exact || own || 'arcane', auto: 'hit', title: sp.name };
    var attack = pills.filter(function (p) { return p.label.indexOf('Zauberangriff') === 0; })[0];
    return { kind: exact || (damage ? known || own : own) || 'arcane', title: sp.name, save: kinds.indexOf('save') >= 0, noKill: !damage, auto: attack && attack.nat1 ? 'miss' : null, noMiss: (attack && attack.nat20) || kinds.indexOf('darts') >= 0 };
  }

  function rollInitiative() {
    if (watching()) return;
    dice('Initiative', function () { return d20Pill('Initiative', initBonus(), null, { keys: INITKEYS }); }, function (pill) {
      ST.turn = ST.turn || {}; ST.initiative = pill.value; save();
      showRoll('Initiative', 'Kampfreihenfolge: ' + pill.value, [pill]);
      render();
    });
  }
  function initiativeModal() {
    var inp = h('input', { type: 'number', inputmode: 'numeric', value: ST.initiative === null || ST.initiative === undefined ? '' : String(ST.initiative), 'aria-label': 'Initiative', style: 'width:100%;font-size:28px;margin:8px 0 14px' });
    var m = modal('Initiative', h('div', {}, [
      h('p', { class: 'muted', text: 'Gesamtwert deines Wurfs (d20 ' + sg(initBonus()) + '). Du kannst auch einen echten Wurf von Hand eintragen.' }), inp,
      h('div', { class: 'btnrow' }, [
        h('button', { class: 'btn brass', text: 'Speichern', onclick: function () { var v = parseInt(inp.value, 10); ST.initiative = isNaN(v) ? null : v; save(); m.close(); render(); } }),
        h('button', { class: 'btn spark', text: 'Neu würfeln', onclick: function () { m.close(); rollInitiative(); } }),
        h('button', { class: 'btn ghost', text: 'Kampf beendet', onclick: function () { ST.initiative = null; ST.turn = null; save(); m.close(); render(); } })
      ])
    ]));
  }
  function rollCheck(title, bonus, sub, forceMode, opt) { dice(title, function () { return [d20Pill('Wurf', bonus, forceMode, Object.assign({ title: title }, opt || {}))]; }, function (p) { showRoll(title, sub || '', p); }); }
  /* Bonuswürfel (Barde, Segnen, Göttliche Führung …): zählen zum letzten W20-Wurf, jeder höchstens einmal pro Wurf */
  function bonusDice() { return ST.bonusDice || (ST.bonusDice = []); }
  function bonusTarget(b) {
    var e = ui.last; if (!e || e.comp || (b && e.bonusUsed && e.bonusUsed.indexOf(b.id) >= 0) || (b && (e.pills || []).some(function (q) { return q.pre && q.pre.indexOf(b.id) >= 0; }))) return null;
    var p = e.bonusUsed ? e.pills[0] : e.pills.filter(function (x) { return x.dice && x.dice.some(function (d) { return d.sides === 20; }); })[0];
    return p ? { title: e.baseTitle || e.title, entry: e, pill: p } : null;
  }
  function dropBonus(b) { ST.bonusDice = bonusDice().filter(function (x) { return x.id !== b.id; }); }
  function useBonus(b, alone) {
    if (watching()) return;
    var w = deWuerfel(b.die), t = alone ? null : bonusTarget(b), again = t && document.querySelector('.outcome') ? t.entry.after : null;
    dice('Bonuswürfel', function () { return dicePill(w, '1' + b.die); }, function (p) {
    if (!b.keep) dropBonus(b);
    if (t) {
      p = { label: 'Mit Bonuswürfel', value: t.pill.value + p.value, detail: (t.entry.bonusUsed ? t.pill.detail : 'Wurf ' + t.pill.value) + ' + ' + w + ' (' + p.value + ')', tone: '', dice: p.dice, hand: p.hand };
      if (t.title === 'Initiative') ST.initiative = p.value;
    }
    save(); showRoll(t ? t.title + ' + Bonuswürfel' : 'Bonuswürfel', b.keep ? 'Würfel bleibt erhalten' : 'Würfel verbraucht', [p], again, t ? { baseTitle: t.title, bonusUsed: (t.entry.bonusUsed || []).concat([b.id]) } : null);
    render();
    });
  }
  function bonusModal() {
    var box = h('div'), keep = false, on = ['atk', 'save', 'check'], NAMES = { atk: 'Angriffe', save: 'Rettungswürfe', check: 'Attributswürfe' }, m = modal('Bonuswürfel', box);
    function draw() {
      box.innerHTML = '';
      var list = bonusDice(), any = bonusTarget();
      if (list.length) {
        box.appendChild(any ? h('p', {}, ['Letzter Wurf: ', h('b', { text: any.title + ' ' + any.pill.value })]) : h('p', { class: 'muted', text: 'Noch kein W20-Wurf da, zu dem ein Würfel zählen könnte.' }));
        list.forEach(function (b) {
          var t = bonusTarget(b);
          box.appendChild(h('div', { class: 'bonusrow' }, [
            h('div', { class: 'bonusname' }, [h('b', { text: deWuerfel(b.die) }), h('span', { class: 'muted small', text: (b.keep ? 'bleibt erhalten' : 'einmalig') + (b.on ? ', nur ' + b.on.map(function (k) { return NAMES[k]; }).join(' und ') : '') })]),
            h('div', { class: 'btnrow' }, [
              t ? h('button', { class: 'btn brass', text: 'Zum letzten Wurf dazu', onclick: function () { m.close(); useBonus(b); } }) : null,
              h('button', { class: 'btn', text: 'Nur würfeln', onclick: function () { m.close(); useBonus(b, true); } }),
              h('button', { class: 'btn ghost', text: 'Entfernen', onclick: function () { dropBonus(b); save(); render(); renderTray(); draw(); } })
            ])
          ]));
        });
      }
      box.appendChild(h('h3', { style: 'margin-top:14px', text: list.length ? 'Weiteren Würfel hinzufügen' : 'Welchen Würfel hast du bekommen?' }));
      box.appendChild(h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: keep, onchange: function (e) { keep = e.target.checked; } }), 'bleibt nach dem Wurf erhalten']));
      box.appendChild(h('div', { class: 'fxchips', style: 'margin:4px 0 12px' }, [h('span', { class: 'muted', style: 'align-self:center', text: 'Gilt für' })].concat(Object.keys(NAMES).map(function (k) { return h('button', { class: 'chip', 'data-for': k, 'aria-pressed': String(on.indexOf(k) >= 0), text: NAMES[k], onclick: function () { var i = on.indexOf(k); if (i < 0) on.push(k); else if (on.length > 1) on.splice(i, 1); draw(); } }); }))));
      box.appendChild(h('div', { class: 'btnrow' }, ['d4', 'd6', 'd8', 'd10', 'd12'].map(function (d) {
        return h('button', { class: 'btn brass bonusadd', text: deWuerfel(d), onclick: function () { var nb = { id: PR.newId(), die: d, keep: keep }; if (on.length < 3) nb.on = on.slice(); bonusDice().push(nb); save(); m.close(); render(); renderTray(); } });
      })));
      box.appendChild(h('p', { class: 'muted small', text: 'Vor jedem passenden Wurf fragt die App, ob der Würfel dazukommen soll. Segnen: W4 mit Haken, für Angriffe und Rettungswürfe. Bardische Inspiration: ohne Haken, W6 ab Bardenstufe 1, W8 ab 5, W10 ab 10, W12 ab 15. Endet der Zauber, entfernst du den Würfel hier.' }));
      box.appendChild(h('div', { class: 'btnrow', style: 'margin-top:12px' }, [h('button', { class: 'btn ghost', text: 'Schließen', onclick: function () { m.close(); } })]));
    }
    draw();
  }
  function weaponAttackRoll(w, atk) {
    dice(w.name + ', Angriff', function () { return d20Pill('Wurf', atk, null, { critFrom: CHAR.traits.crit19 ? 19 : 20, keys: ['atk'] }); }, function (pill) {
    if (fxOn() && ST.settings.sound !== false) window.WizFx.unlock();
    var o = { kind: window.WizFx ? window.WizFx.weaponKind(w.name, w.type) : 'sword', title: w.name, auto: pill.nat1 ? 'miss' : null, noMiss: pill.tone === 'crit', weapon: w, crit: pill.tone === 'crit' };
    showRoll(w.name + ', Angriff', w.range || '', [pill], window.WizLink.ready ? aimOnMap(o, { weapon: w, n: w.name, r: w.range || '', ty: w.type || '', roll: true, crit: pill.tone === 'crit' }) : fxOn() || w.dice ? function () { askOutcome(o); } : null);
    });
  }

  /* Würfel eines Zauber-Eintrags */
  function spellDice(sp, r, castLvl) {
    var f = r.dice;
    if (r.cantrip) f = D.scaleCantrip(f, CHAR.level);
    else if (r.up) f = D.addDice(f, r.up, Math.floor(Math.max(0, castLvl - sp.level) / (r.upStep || 1)));
    return f;
  }
  /* Halber Schaden bei geschafftem Rettungswurf. Bei einigen SRD-Zaubern fehlt die Angabe in den Würfeldaten, dann gilt der Regeltext. */
  function halfSave(sp, r) { return !!r.half || (/^SRD/.test(sp.source || '') && (sp.roll || []).some(function (q) { return q.kind === 'dmg' && !q.later; }) && /erfolgreichen Rettungswurf[^.]*(?:halb so viel|die Hälfte)/.test(sp.text || '')); }
  function spellRollPills(sp, r, castLvl) {
    var out = [], crit = ui.crit;
    if (r.kind === 'attack') {
      out.push(d20Pill('Zauberangriff', spellAtk(), null, { keys: ['spell'] }));
    } else if (r.kind === 'dmg') {
      var f = spellDice(sp, r, castLvl), b = (r.bonus ? dmgBonus() : 0) + (r.mod ? spellMod() : 0);
      out.push(dicePill(r.label + ', ' + r.type, f, b, crit)); ui.crit = false;
    } else if (r.kind === 'heal') {
      out.push(dicePill(r.label, D.addDice(r.dice, r.up, Math.max(0, castLvl - sp.level)), r.mod === false ? 0 : spellMod(), false));
    } else if (r.kind === 'sum') {
      out.push(dicePill(r.label, D.addDice(r.dice, r.up, Math.max(0, castLvl - sp.level)), 0, false));
    } else if (r.kind === 'darts') {
      var n = 3 + Math.max(0, castLvl - 1), total = 0, bonus = r.bonus ? dmgBonus() : 0;
      for (var i = 1; i <= n; i++) { var p = dicePill('Pfeil ' + i, r.per, bonus, crit); total += p.value; out.push(p); }
      ui.crit = false;
      out.push({ label: 'Gesamt, ' + r.type, value: total, detail: n + ' Pfeile', tone: '' });
    } else if (r.kind === 'save') {
      out.push({ label: 'SG ' + spellDC() + ' ' + abilShort(r.abil), value: abilShort(r.abil), detail: halfSave(sp, r) ? 'Erfolg: halber Schaden' : 'Erfolg: kein Schaden oder Effekt', tone: 'info' });
    }
    return out;
  }

  /* Zauber wirken: Platz verbrauchen, Konzentration setzen, Würfe ausführen */
  function castSpell(sp, castLvl, ritual) {
    if (watching()) return;
    var slot = sp.level > 0 && !ritual;
    if (slot && slotsLeft(castLvl) < 1) { toast('Kein Zauberplatz Grad ' + castLvl + ' mehr übrig.'); return; }
    useTurn(ritual ? null : spellAct(sp), sp.name, slot, function () { doCast(sp, castLvl, ritual); });
  }
  function doCast(sp, castLvl, ritual) {
    if (sp.level > 0 && !ritual && slotsLeft(castLvl) < 1) { toast('Kein Zauberplatz Grad ' + castLvl + ' mehr übrig.'); return; }
    dice(sp.name, function () { return sp.roll.map(function (r) { return r.later ? null : spellRollPills(sp, r, castLvl); }); }, function (rolled) {
    var notes = [];
    if (sp.level > 0 && !ritual) {
      ST.slotsUsed[castLvl] = (ST.slotsUsed[castLvl] || 0) + 1;
      ui.flashLvl = castLvl;
      delete ui.castLvl[sp.id]; /* nächstes Mal wieder mit dem Grundgrad beginnen */
    }
    if (sp.name === 'Schild') ST.shieldSpell = true;
    if (sp.conc) {
      if (ST.concentration && ST.concentration !== sp.name) notes.push('Konzentration auf ' + ST.concentration + ' endet.');
      ST.concentration = sp.name;
    }
    if (sp.effect === 'mageArmor') ST.mageArmor = true;
    var pills = [];
    var dmg = { v: 0, ty: [] }; sp.roll.forEach(function (r, ri) { if (r.later) return; var add = rolled[ri], z = add[add.length - 1]; pills = pills.concat(add); if ((r.kind === 'dmg' || r.kind === 'darts') && z) { dmg.v += +z.value || 0; if (r.type && dmg.ty.indexOf(r.type) < 0) dmg.ty.push(r.type); } });
    if (!pills.length) pills.push({ label: ritual ? 'Als Ritual gewirkt' : 'Gewirkt', value: '✓', detail: ritual ? 'Dauert 10 Minuten länger' : '', tone: 'info' });
    var sub = (sp.level > 0 ? (ritual ? 'Ritual, kein Platz verbraucht' : 'Zauberplatz Grad ' + castLvl) : 'Zaubertrick');
    if (sp.level > 0 && !ritual && !ST.prepared[sp.id]) notes.push('Nicht als vorbereitet markiert.');
    if (fxOn() && ST.settings.sound !== false) window.WizFx.unlock();
    var aim = window.WizLink.ready && window.WizFx ? spellAim(sp, pills) : null;
    if (aim) { aim.dmg = dmg.v ? { v: dmg.v, ty: dmg.ty.join(', ') } : null; aim.half = sp.roll.some(function (r) { return r.kind === 'save' && halfSave(sp, r); }); }
    showRoll(sp.name, sub, pills, aim ? aimOnMap(spellFx(sp, pills), aim) : fxOn() ? function () { askOutcome(spellFx(sp, pills)); } : null);
    if (notes.length) toast(notes.join(' '));
    save(); render();
    });
  }

  /* ---------- Trefferpunkte ---------- */
  function scene(name, args) { var o = { sound: ST.settings.sound !== false }; window.WizScenes[name].apply(null, args.concat([o])); }
  function hpFx() { return fxOn() && ST.settings.hpFx !== false && !!window.WizScenes; }
  /* Beobachtungsmodus: zuschauen, ohne aus Versehen zu handeln */
  function watching() { if (!ST || !ST.observe) return false; toast('Du bist im Beobachtungsmodus. Beende ihn oben, um wieder mitzuspielen.'); return true; }
  function isDead() { return (ST.hp === 0 && ST.death.f >= 3) || +ST.exhaustion >= 6; }
  /* Todesbildschirm erst nach der laufenden Szene zeigen */
  function thenDeath(name, args) { ui.deathHold = true; window.WizScenes[name].apply(null, args.concat([{ sound: ST.settings.sound !== false, sub: args.sub, done: function () { ui.deathHold = false; render(); } }])); }
  /* dm: vom Spielleiter geschickt, Resistenzen hat er schon eingerechnet */
  function applyDamage(n, dm) {
    n = Math.max(0, Math.floor(+n || 0)); if (!n || (!dm && watching())) return;
    var msg = dm ? [dm] : [];
    if (!dm && resistsAll()) { msg.push('Resistenz: ' + n + ' Schaden wird zu ' + Math.floor(n / 2) + '.'); n = Math.floor(n / 2); }
    var t = Math.min(ST.temp, n); ST.temp -= t; var rest = n - t;
    var before = ST.hp, f0 = ST.death.f; ST.hp = Math.max(0, ST.hp - rest);
    ui.concPrompt = null;
    if (ST.hp === 0 && before > 0) {
      ST.death = { s: 0, f: 0 };
      if (rest - before >= CHAR.hpMax) msg.push('Der Restschaden erreicht dein TP-Maximum: Nach den Regeln wärst du sofort tot. Das entscheidet dein DM.');
    } else if (before === 0 && rest > 0) {
      ST.death = { s: ST.death.s >= 3 ? 0 : ST.death.s, f: Math.min(3, (ST.death.s >= 3 ? 0 : f0) + 1) };
      if (ST.death.f < 3) msg.push('Schaden bei 0 TP: ein Fehlschlag. Bei einem kritischen Treffer trägst du einen zweiten ein.');
    }
    if (ST.concentration) {
      if (ST.hp === 0) { msg.push('Konzentration auf ' + ST.concentration + ' endet.'); ST.concentration = null; }
      else ui.concPrompt = { dc: Math.max(10, Math.floor(n / 2)), name: ST.concentration };
    }
    if (hpFx()) {
      if (ST.hp === 0 && before > 0) thenDeath('down', []);
      else if (before === 0 && ST.death.f >= 3) thenDeath('candle', ['dead', f0, 3]);
      else scene('hurt', [n / CHAR.hpMax]);
    }
    if (dm && ui.concPrompt) msg.push('Konzentration: Rettungswurf gegen SG ' + ui.concPrompt.dc + '.');
    save(); if (dm) linkDraw(); else render(); if (msg.length) toast(msg.join(' '));
  }
  function healFx(before) { if (hpFx() && ST.hp > before) scene('heal', [(ST.hp - before) / CHAR.hpMax, ST.hp >= CHAR.hpMax]); }
  function applyHeal(n) {
    n = Math.max(0, Math.floor(+n || 0)); if (!n || watching()) return;
    var before = ST.hp; ST.hp = Math.min(CHAR.hpMax, ST.hp + n); ST.death = { s: 0, f: 0 }; save(); render(); healFx(before);
  }
  function useHitDie() {
    if (watching()) return;
    if (ST.hitDice < 1) { toast('Keine Trefferwürfel mehr übrig.'); return; }
    dice('Trefferwürfel', function () { var q = D.roll('1d' + CHAR.hitDie, mod('CON')); D.tag({ label: 'Heilung' }); return q; }, function (r) {
    ST.hitDice--;
    var before = ST.hp, gain = Math.max(0, r.total), real = Math.min(gain, CHAR.hpMax - ST.hp);
    ST.hp += real;
    showRoll('Trefferwürfel', real + ' TP geheilt', [{ label: '1W' + CHAR.hitDie + ' + Kon', value: gain, detail: diceText(r), tone: '' }], function () { healFx(before); });
    save(); render();
    });
  }
  function deathSave() {
    if (watching()) return;
    dice('Todesrettungswurf', function () { return d20Pill('Todesrettungswurf', fxSum(['save:all']), null, { keys: ['save:all'] }); }, function (p) {
    var f0 = ST.death.f, ok = p.value >= 10, kind;
    if (p.nat20) { ST.hp = 1; ST.death = { s: 0, f: 0 }; kind = 'up'; }
    else if (p.nat1) { ST.death.f = Math.min(3, f0 + 2); kind = 'fail'; ok = false; }
    else if (ok) { ST.death.s = Math.min(3, ST.death.s + 1); kind = ST.death.s >= 3 ? 'stable' : 'ok'; }
    else { ST.death.f = Math.min(3, f0 + 1); kind = 'fail'; }
    if (ST.death.f >= 3) kind = 'dead';
    var f1 = ST.death.f, sub = kind === 'ok' ? 'Erfolg ' + ST.death.s + ' von 3' : kind === 'fail' ? 'Fehlschlag ' + f1 + ' von 3' : '';
    ui.deathHold = true;
    showRoll('Todesrettungswurf', kind === 'up' ? 'Wieder bei 1 TP' : kind === 'stable' ? 'Stabil' : ok ? 'Erfolg' : p.nat1 ? 'Zwei Fehlschläge' : 'Fehlschlag', [p], function () {
      if (!fxOn()) { ui.deathHold = false; render(); return; }
      var a = [kind, f0, f1]; a.sub = sub; thenDeath('candle', a);
    });
    save(); render();
    });
  }
  function deathSync() {
    var old = document.querySelector('.death'), show = PROF && isDead() && !ST.observe && !ui.deathHold && ui.tab !== 'profil';
    if (!show) { if (old) old.remove(); return; }
    if (old) return;
    var cv = h('canvas', { width: '300', height: '340', 'aria-hidden': 'true' });
    function rise(hp, text) { return function () { ST.hp = hp; ST.death = { s: 0, f: 0 }; if (ST.exhaustion >= 6) ST.exhaustion = 5; save(); render(); toast(text); if (hp && fxOn()) scene('candle', ['up', 3, 0]); }; }
    document.body.appendChild(h('div', { class: 'death', role: 'dialog', 'aria-label': 'Dein Charakter ist gestorben' }, [cv,
      h('h1', { text: CHAR.name }), h('p', { class: 'fallen', text: ST.exhaustion >= 6 ? 'ist an Erschöpfung gestorben.' : 'ist gefallen.' }),
      h('div', { class: 'deathbtns' }, [
        h('button', { class: 'btn brass', onclick: rise(1, 'Wie durch ein Wunder: 1 TP.') }, [h('b', { text: 'Auf magische Weise aufstehen' }), h('small', { text: 'Du bist wieder da, mit 1 TP' })]),
        h('button', { class: 'btn', onclick: rise(0, 'Zurück auf 0 TP, die Todesrettung beginnt von vorn.') }, [h('b', { text: 'Zurück auf 0 TP' }), h('small', { text: 'Bewusstlos, Todesrettung beginnt neu' })]),
        h('button', { class: 'btn', onclick: function () { ST.observe = true; save(); render(); window.scrollTo(0, 0); } }, [h('b', { text: 'Weiter zuschauen' }), h('small', { text: 'Beobachtungsmodus, jederzeit umstellbar' })])
      ]),
      ui.undo.length ? h('button', { class: 'btn sm ghost', text: '↶ Letzten Schritt zurücknehmen', onclick: undo }) : null]));
    window.WizScenes.deadCandle(cv);
  }
  /* Erinnerung an die Profildatei: 4 Stunden nach der letzten Sicherung, wenn sich seitdem etwas geändert hat. Nie mitten im Kampf. */
  var REMIND_H = 4;
  function backupHint() {
    var last = +new Date(ST.lastBackup || ST.firstUse), hours = Math.floor((Date.now() - last) / 36e5);
    if (!(hours >= REMIND_H) || !(ST.changed > last + 6e4) || ST.turn || hasInit() || (ST.backupLater && Date.now() < ST.backupLater)) return null;
    var age = hours < 48 ? hours + ' Stunden' : Math.floor(hours / 24) + ' Tage';
    return h('div', { class: 'alert backuphint' }, [h('span', { text: ST.lastBackup ? 'Deine letzte Sicherung ist ' + age + ' alt.' : 'Du hast diesen Charakter noch nicht als Datei gesichert.' }),
      h('button', { class: 'btn sm brass', text: 'Jetzt sichern', onclick: function () { CONFIG.backup(); } }),
      h('button', { class: 'btn sm ghost', text: 'In ' + REMIND_H + ' Stunden erinnern', onclick: function () { ST.backupLater = Date.now() + REMIND_H * 36e5; save(); render(); } })]);
  }
  function typing() {
    var a = document.activeElement;
    return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox') || !!(($('hpamt') || {}).value) || [].some.call(document.querySelectorAll('.compamt'), function (x) { return !!x.value; });
  }
  /* Initiative vom Spielleiter übernehmen (gewürfelt oder geändert auf der Battlemap) */
  function linkInit(v) {
    if (!ST || ST.observe || (hasInit() ? ST.initiative : null) === v) return;
    ST.initiative = v; if (v === null) ST.turn = null; else ST.turn = ST.turn || {};
    /* Vorgabe des Spielleiters gehört nicht zu „Rückgängig“: auch in den gemerkten Ständen nachziehen */
    var now = snap();
    ui.undo = ui.undo.map(function (t) { var o = JSON.parse(t); o.initiative = v; o.turn = v === null ? null : o.turn || {}; return JSON.stringify(o); }).filter(function (t, i, all) { return t !== (i + 1 < all.length ? all[i + 1] : now); });
    ui.snap = now; save();
    /* Tippt gerade jemand, bleibt die Seite stehen, sonst wäre die Eingabe weg; der Kopf zeigt den Wert trotzdem */
    if (ui.tab !== 'profil') { if (typing()) renderHead(); else render(); }
    toast(v === null ? 'Initiative vom Spielleiter gelöscht.' : 'Initiative vom Spielleiter: ' + v);
  }
  /* Zugwechsel auf der Battlemap (Kriegsrat ab v78): z = {r Runde, id wechselt je Runde, d du bist dran, w wer dran ist, b [Restbewegung, Bewegung]} */
  function linkTurn(z) {
    if (!ST || ST.observe) return; var fresh = false;
    if (!z) { redrawTurn(); return; } /* Verbindung weg: Leiste arbeitet wieder für sich */
    if (!z.r) { if (ST.zugId || ST.turnOff) { ST.zugId = ''; ST.turnOff = false; save(); } redrawTurn(); return; }
    if (z.d && ST.zugId !== z.id) {
      fresh = true; ST.zugId = z.id;
      if (!ST.turnOff) {
        ui.shieldHint = !!ST.shieldSpell; ST.turn = {}; var now = snap(); /* wie bei der Initiative: gehört nicht zu „Rückgängig“ */
        ui.undo = ui.undo.map(function (t) { var o = JSON.parse(t); o.turn = {}; return JSON.stringify(o); }).filter(function (t, i, all) { return t !== (i + 1 < all.length ? all[i + 1] : now); }); ui.snap = now;
      }
      save();
    }
    redrawTurn(); if (fresh) toast('Du bist dran! Runde ' + z.r + '.');
  }
  function redrawTurn() { if (ui.tab !== 'profil' && !typing()) render(); }
  /* Zustände, die der Spielleiter auf der Karte setzt oder entfernt */
  /* ex: Erschöpfungsstufe 0 bis 6 vom Kriegsrat ab v76; ältere schicken nur „Erschöpft“ in add oder weg */
  function linkConds(add, weg, ex) {
    if (!ST || ST.observe) return; var lv = ex === undefined || ex === (+ST.exhaustion || 0) ? null : ex; if (ex !== undefined) { var ohne = function (n) { return n !== 'Erschöpft'; }; add = add.filter(ohne); weg = weg.filter(ohne); }
    var known = window.WIZ_SRDDATA.conditions.map(function (c) { return c.name; }), on = activeConds(), neu = [], alt = [];
    add.forEach(function (n) { if (n === 'Erschöpft' ? !+ST.exhaustion : known.indexOf(n) >= 0 && !on[n]) neu.push(n); });
    weg.forEach(function (n) { if (n === 'Erschöpft' ? +ST.exhaustion > 0 : (ST.conditions || []).indexOf(n) >= 0) alt.push(n); });
    if (!neu.length && !alt.length && lv === null) return;
    function put(o) {
      if (lv !== null) o.exhaustion = lv;
      var l = (o.conditions || []).filter(function (n) { return alt.indexOf(n) < 0; });
      neu.forEach(function (n) { if (n === 'Erschöpft') o.exhaustion = Math.max(1, +o.exhaustion || 0); else if (l.indexOf(n) < 0) l.push(n); });
      if (alt.indexOf('Erschöpft') >= 0) o.exhaustion = 0;
      if (alt.indexOf('Bewusstlos') >= 0 && (o.conditions || []).indexOf('Bewusstlos') >= 0 && l.indexOf('Liegend') < 0) l.push('Liegend'); /* wer zu sich kommt, liegt noch */
      o.conditions = l;
    }
    /* wie bei der Initiative: Vorgaben des Spielleiters macht „Rückgängig“ nicht ungeschehen */
    var before = snap(); put(ST); var conc = ''; if (ST.concentration && activeConds()['Kampfunfähig']) { conc = ' Konzentration auf ' + ST.concentration + ' beendet.'; ST.concentration = null; }
    var now = snap(); ui.undo = ui.undo.map(function (t) { var o = JSON.parse(t); put(o); if (conc) o.concentration = null; return JSON.stringify(o); }).filter(function (t, i, all) { return t !== (i + 1 < all.length ? all[i + 1] : now); });
    if (before !== now) ui.snap = now; save();
    if (ui.tab !== 'profil') { if (typing()) renderHead(); else render(); }
    toast('Spielleiter: ' + [neu.length ? 'Du bist jetzt ' + neu.join(', ') + '.' : '', alt.length ? 'Nicht mehr ' + alt.join(', ') + '.' : '', lv === null ? '' : lv ? 'Erschöpfung Stufe ' + lv + '.' : 'Keine Erschöpfung mehr.'].filter(Boolean).join(' ') + conc);
  }
  function linkDraw() { if (ui.tab !== 'profil') { if (typing()) renderHead(); else render(); } }
  /* Schaden (v unter 0) oder Heilung vom Spielleiter. Wie bei Zuständen macht „Rückgängig“ das nicht ungeschehen: Die gemerkten Stände werden mitgezogen.
     back: nimmt die Buchung mit dieser Kennung zurück. Gibt einen Grund zurück, wenn nichts gebucht wurde. */
  var lastHit = null;
  function linkHp(v, ty, who, id, back) {
    if (!ST || ST.observe) return 'schaut'; if (!v) return '';
    var KEYS = ['hp', 'temp', 'death', 'concentration'], q = back && lastHit && lastHit.id === back && lastHit.after === snap() ? lastHit : null, t0 = ST.hp;
    if (q) {
      var o = JSON.parse(q.before); KEYS.forEach(function (k) { ST[k] = o[k]; }); ui.undo = q.undo; ui.snap = null; ui.concPrompt = null; lastHit = null; save(); linkDraw();
      toast('Spielleiter: zurückgenommen, wieder ' + ST.hp + '/' + CHAR.hpMax + ' TP.'); return '';
    }
    /* inzwischen hat sich etwas geändert: nur zurückgeben, was wirklich verloren ging */
    var part = back && lastHit && lastHit.id === back ? lastHit : null; if (part) { v = part.hp; lastHit = null; }
    function put(o) {
      if (part) o.temp = (o.temp || 0) + part.temp;
      if (v > 0 || part) { o.hp = Math.min(CHAR.hpMax, o.hp + v); o.death = { s: 0, f: 0 }; return; }
      var t = Math.min(o.temp || 0, -v); o.temp = (o.temp || 0) - t; o.hp = Math.max(0, o.hp + v + t); if (!o.hp) o.concentration = null;
    }
    var before = snap(), old = ui.undo.slice(); ui.undo = ui.undo.map(function (t) { var o = JSON.parse(t); put(o); return JSON.stringify(o); }); ui.snap = null; /* save() legt so keinen eigenen Schritt an */
    if (v < 0) { applyDamage(-v, 'Spielleiter: ' + (-v) + ' Schaden' + (ty ? ' (' + ty + ')' : '') + (who ? ' von ' + who : '') + '.'); lastHit = { id: id, before: before, after: snap(), undo: old, hp: t0 - ST.hp, temp: JSON.parse(before).temp - ST.temp }; }
    else { put(ST); save(); linkDraw(); healFx(t0); toast('Spielleiter: ' + (back ? 'zurückgenommen, ' : '') + '+' + (ST.hp - t0) + ' TP (' + ST.hp + '/' + CHAR.hpMax + ')'); }
    return '';
  }
  function hasInit() { return ST.initiative !== null && ST.initiative !== undefined; }
  function features() { return PROF.content.features.reduce(function (a, g) { return a.concat(g.items); }, []); }
  /* Alles, was abgezählt wird: eigene Ressourcen, Merkmale und Waffen mit Aufladungen */
  function charges() {
    var out = CHAR.resources.map(function (r) { return { id: r.id, name: r.name, max: r.max, reset: r.reset }; });
    features().concat(PROF.content.weapons).forEach(function (x) { if (+x.uses > 0) out.push({ id: x.id, name: x.name, max: +x.uses, reset: x.reset || 'lang' }); });
    return out;
  }
  function usedOf(r) { return Math.min(r.max, ST.resUsed[r.id] || 0); }
  function resetResources(kind) {
    charges().forEach(function (r) {
      if (r.reset === 'nie') return;
      if (kind === 'lang' || r.reset === 'kurz') ST.resUsed[r.id] = 0;
      else if (r.reset === 'kurz1') ST.resUsed[r.id] = Math.max(0, usedOf(r) - 1);
    });
  }
  function emptySlots() { LV.forEach(function (l) { ST.slotsUsed[l] = 0; }); }
  function longRest() {
    if (watching()) return;
    (CHAR.companions || []).forEach(function (c) { if (compHp(c) > 0) delete ST.compHp[c.id]; });
    ST.hp = CHAR.hpMax; ST.temp = 0; emptySlots(); ST.bonusDice = []; ST.fxOn = {}; resetResources('lang');
    var back = CHAR.traits.allHitDice ? CHAR.hitDiceMax : Math.max(1, Math.floor(CHAR.hitDiceMax / 2));
    ST.hitDice = Math.min(CHAR.hitDiceMax, ST.hitDice + back);
    ST.recoveryUsed = false; ST.miUsed = false; ST.initiative = null; ST.turn = null; ST.mageArmor = false; ST.shieldSpell = false; ST.death = { s: 0, f: 0 }; ui.concPrompt = null;
    ST.concentration = null; if (ST.exhaustion > 0) ST.exhaustion--;
    save(); render(); toast('Lange Rast gemacht.'); if (fxOn()) scene('longRest', []);
  }
  function shortRest() {
    if (watching()) return;
    ST.bonusDice = []; ST.fxOn = {}; resetResources('kurz'); if (CHAR.traits.pactSlots) emptySlots();
    save(); render(); toast('Kurze Rast gemacht. Trefferwürfel nutzt du einzeln.'); if (fxOn()) scene('shortRest', []);
  }
  function recoveryModal() {
    if (ST.recoveryUsed) { toast('Arkane Erholung ist heute schon benutzt.'); return; }
    var budget = Math.ceil(CHAR.level / 2), picked = {}, used = 0;
    LV.forEach(function (l) { picked[l] = 0; });
    var body = h('div'), m;
    function draw() {
      body.innerHTML = '';
      body.appendChild(h('p', { class: 'muted', text: 'Du darfst Zauberplätze mit zusammen höchstens ' + budget + ' Graden zurückholen, keinen ab Grad 6. Bereits gewählt: ' + used + ' von ' + budget + '.' }));
      var any = false;
      [1, 2, 3, 4, 5].forEach(function (l) {
        var spent = (ST.slotsUsed[l] || 0) - picked[l];
        if (spent > 0 || picked[l] > 0) any = true; else return;
        body.appendChild(h('div', { class: 'btnrow', style: 'margin:8px 0' }, [
          h('span', { text: 'Grad ' + l + ': ' + spent + ' verbraucht', style: 'min-width:170px' }),
          h('button', { class: 'btn sm', disabled: spent < 1 || used + l > budget, text: 'Platz zurückholen', onclick: function () { picked[l]++; used += l; draw(); } }),
          picked[l] ? h('span', { class: 'muted', text: '+' + picked[l] }) : null
        ]));
      });
      if (!any) body.appendChild(h('p', { text: 'Du hast keine verbrauchten Zauberplätze.' }));
      body.appendChild(h('div', { class: 'btnrow', style: 'margin-top:14px' }, [
        h('button', { class: 'btn brass', disabled: !used, text: 'Übernehmen', onclick: function () {
          [1, 2, 3, 4, 5].forEach(function (l) { ST.slotsUsed[l] -= picked[l]; });
          ST.recoveryUsed = true; m.close(); save(); render(); toast('Arkane Erholung benutzt.');
        } }),
        h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })
      ]));
    }
    m = modal('Arkane Erholung', body); draw();
  }

  /* ---------- Kopfbereich und Wurf-Anzeige ---------- */
  var TABS = [['held', 'Held'], ['charakter', 'Charakter'], ['zauber', 'Zauber'], ['wuerfel', 'Würfel'], ['merkmale', 'Merkmale'], ['inventar', 'Inventar'], ['notizen', 'Notizen']];
  /* Einstieg in den Konfigurationsmodus: eigener Knopf statt Reiter, damit er auffällt */
  function editButton() {
    var b = h('button', { class: 'btn editbtn', onclick: function () { ui.tab = 'profil'; render(); renderTray(); window.scrollTo(0, 0); } });
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/></svg><span><i>Charakter </i>bearbeiten</span>'; b.setAttribute('aria-label', 'Charakter bearbeiten');
    return b;
  }
  /* Bedienungshilfe zum offenen Tab, Texte in js/help.js */
  function tabList() { return TABS.filter(function (t) { return t[0] !== 'zauber' || isCaster() || spells().length; }); }
  function helpModal() {
    var H = window.WIZ_HELP, cfg = PROF && ui.tab === 'profil';
    var topics = !PROF ? ['start'] : ['allgemein'].concat(cfg ? CONFIG.tabs.map(function (t) { return 'c-' + t[0]; }) : tabList().map(function (t) { return t[0]; }));
    var cur = !PROF ? 'start' : cfg ? 'c-' + CONFIG.current() : ui.tab;
    var body = h('div', { class: 'help' }), m;
    function draw() {
      body.innerHTML = '';
      if (topics.length > 1) body.appendChild(h('div', { class: 'filters helpnav' }, topics.map(function (k) { return h('button', { class: 'chip', 'aria-pressed': String(k === cur), text: H[k][0], onclick: function () { cur = k; draw(); body.parentNode.scrollTop = 0; } }); })));
      body.appendChild(h('dl', {}, H[cur][1].map(function (x) { return h('div', {}, [h('dt', { text: x[0] }), h('dd', { text: x[1] })]); })));
      body.appendChild(h('div', { class: 'helpfoot' }, [h('button', { class: 'btn brass', text: 'Schließen', onclick: function () { m.close(); } })]));
    }
    draw(); m = modal('So geht’s', body); body.parentNode.classList.add('helpmodal');
  }
  function helpButton() { return h('button', { class: 'helpbtn', 'aria-label': 'Hilfe zur Bedienung', title: 'Hilfe zur Bedienung', text: '?', onclick: helpModal }); }
  /* Kleine Versionsangabe unten rechts, auf jeder Seite sichtbar */
  document.body.appendChild(h('div', { class: 'vtag', text: 'v' + window.WIZ_VERSION }));
  function renderHead() {
    var el = $('top'); el.innerHTML = '';
    if (!PROF) { el.appendChild(h('div', { class: 'top-row' }, [h('div', { class: 'ident' }, [h('h1', { text: 'Heldenschmiede' }), h('p', { text: 'Wähle deinen Charakter' })]), helpButton()])); return; }
    el.classList.toggle('config', ui.tab === 'profil');
    var io = h('button', { class: 'btn iobtn', title: 'Sichern, Laden und Drucken', 'aria-label': 'Sichern, Laden und Drucken', onclick: function () { CONFIG.backup(); } });
    io.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h12l4 4v12H4z"/><path d="M8 4v5h7V4M7 20v-6h10v6"/></svg>';
    if (ui.tab === 'profil') {
      el.appendChild(h('div', { class: 'top-row' }, [
        h('div', { class: 'ident' }, [h('h1', { text: CHAR.name }), h('p', { class: 'cfgbadge', text: '⚙ Konfigurationsmodus' })]),
        io,
        h('button', { class: 'btn brass', text: 'Konfiguration abschließen', onclick: function () { ui.tab = 'held'; render(); renderTray(); window.scrollTo(0, 0); } })
      ]));
      el.appendChild(h('div', { class: 'tabrow' }, [h('div', { class: 'tabs', role: 'tablist' }, CONFIG.tabs.map(function (t) {
        return h('button', { role: 'tab', 'aria-selected': String(CONFIG.current() === t[0]), text: t[1], onclick: function () { CONFIG.show(t[0]); render(); window.scrollTo(0, 0); } });
      })), helpButton()]));
      return;
    }
    var modeBtns = [['dis', 'Nachteil'], ['', 'Normal'], ['adv', 'Vorteil']].map(function (m) {
      var warn = m[0] && reminders(m[0]).length;
      return h('button', { class: m[0] + (warn ? ' remind' : ''), 'aria-pressed': String((ui.mode || '') === m[0]), 'aria-label': warn ? m[1] + ', Hinweis durch Zustand' : null, text: m[1] + (warn ? ' ⚠' : ''), onclick: function () { ui.mode = m[0] || null; renderHead(); } });
    });
    var row = h('div', { class: 'top-row' }, [
      h('div', { class: 'ident' }, [
        h('h1', { text: CHAR.name }),
        h('p', { text: [CHAR.race, window.WIZ_klassText(CHAR), 'Stufe ' + CHAR.level].filter(Boolean).join(', ') })
      ]),
      ST.initiative !== null && ST.initiative !== undefined ? h('button', { class: 'init-badge', title: 'Initiative ändern', onclick: initiativeModal }, [h('span', { class: 'v', text: String(ST.initiative) }), h('span', { class: 'l', text: 'Initiative' })]) : null,
      miniVitals(),
      h('div', { class: 'acts' }, [
        h('div', { class: 'mode', role: 'group', 'aria-label': 'Nächster d20-Wurf' }, modeBtns),
        h('div', { class: 'acts-btns' }, [editButton(), io])
      ])
    ]);
    el.appendChild(row);
    [['dis', 'Denk an Nachteil'], ['adv', 'Denk an Vorteil']].forEach(function (x) {
      var list = reminders(x[0]);
      if (list.length) el.appendChild(h('p', { class: 'modehint ' + x[0], text: '⚠ ' + x[1] + ' – ' + list.join(' · ') }));
    });
    var states = Object.keys(activeConds()).concat(ST.exhaustion ? ['Erschöpfung ' + ST.exhaustion] : []);
    if (states.length) el.appendChild(h('button', { class: 'condbar', text: 'Zustände: ' + states.join(', '), onclick: function () { ui.tab = 'held'; render(); var p = document.querySelector('.condchips'); if (p) p.parentNode.scrollIntoView({ block: 'center' }); } }));
    if (ST.observe) el.appendChild(h('div', { class: 'conc watch' }, [h('span', {}, [h('b', { text: 'Beobachtungsmodus: ' }), 'Du schaust nur zu.']), h('button', { class: 'btn sm', text: 'Beenden', onclick: function () { ST.observe = false; save(); render(); } })]));
    if (ST.concentration) el.appendChild(h('div', { class: 'conc' }, [
      h('span', {}, ['Konzentration: ', h('b', { text: ST.concentration })]),
      h('button', { class: 'btn sm ghost', text: 'Beenden', onclick: function () { ST.concentration = null; ui.concPrompt = null; save(); render(); } })
    ]));
    var tabs = h('div', { class: 'tabs', role: 'tablist' }, tabList().map(function (t) {
      return h('button', { role: 'tab', 'aria-selected': String(ui.tab === t[0]), text: t[1], onclick: function () { ui.tab = t[0]; render(); renderTray(); window.scrollTo(0, 0); } });
    }));
    el.appendChild(h('div', { class: 'tabrow' }, [tabs, window.WizLink.button(), helpButton()]));
    miniSync();
  }
  function pillEl(p, fresh) {
    return h('div', { class: 'pill ' + (p.tone || '') + (fresh ? ' fresh' : ''), title: p.detail || '' }, [
      h('div', { class: 'pv', text: String(p.value) }),
      h('div', { class: 'pl', text: p.nat || p.label })
    ]);
  }
  function renderTray(fresh) {
    var el = $('tray'); el.innerHTML = ''; el.hidden = !PROF || ui.tab === 'profil'; if (el.hidden) return;
    var inner = h('div', { class: 'tray-in' });
    if (!ui.last) {
      inner.appendChild(h('div', { class: 'tray-empty', text: 'Tippe auf einen Wert, eine Fertigkeit oder einen Zauber, um zu würfeln.' }));
    } else {
      var e = ui.last;
      inner.appendChild(h('div', { class: 'tray-title' }, [h('b', { text: e.title }), h('span', { text: e.pills.length === 1 ? e.pills[0].detail : e.sub })]));
      inner.appendChild(h('div', { class: 'pills' }, e.pills.map(function (p) { return pillEl(p, fresh); })));
      var bd = bonusDice().filter(bonusTarget);
      if (bd.length) inner.appendChild(h('div', { class: 'bonusbar' }, bd.map(function (b) { return h('button', { class: 'btn brass bonusbtn', 'aria-label': 'Bonuswürfel ' + deWuerfel(b.die) + ' dazu', text: '+ ' + deWuerfel(b.die), onclick: function () { useBonus(b); } }); })));
    }
    inner.appendChild(h('button', { class: 'btn ghost', id: 'undo', 'aria-label': 'Rückgängig', disabled: !ui.undo.length, onclick: undo }, ['↶', h('span', { class: 'undo-l', text: ' Rückgängig' })]));
    inner.appendChild(h('button', { class: 'btn ghost', 'aria-expanded': String(ui.drawer), text: ui.drawer ? 'Verlauf zu' : 'Verlauf', onclick: function () { ui.drawer = !ui.drawer; renderDrawer(); renderTray(); } }));
    el.appendChild(inner);
  }
  function renderDrawer() {
    var el = $('drawer'); el.innerHTML = ''; el.hidden = !ui.drawer; if (!ui.drawer) return;
    var list = ui.history.length ? h('ul', { class: 'hist' }, ui.history.map(function (e) {
      return h('li', {}, [
        h('div', {}, [h('b', { text: e.title }), ' ', h('span', { class: 'muted', text: e.sub }), h('div', { class: 'small muted', text: e.pills.map(function (p) { return p.label + ' ' + p.value + (p.detail && p.tone !== 'info' ? ' [' + p.detail + ']' : ''); }).join('; ') })]),
        h('span', { class: 't', text: e.ts.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) })
      ]);
    })) : h('div', { class: 'empty', text: 'Noch keine Würfe.' });
    el.appendChild(h('div', { class: 'in' }, [h('div', { class: 'btnrow', style: 'justify-content:space-between;margin:6px 0' }, [h('h3', { text: 'Verlauf' }), h('button', { class: 'btn sm ghost', text: 'Leeren', onclick: function () { ui.history = []; renderDrawer(); if (document.getElementById('formula')) render(); } })]), list]));
  }

  /* ---------- Tab: Held ---------- */
  function statBtn(label, value, onclick, on) {
    return h(onclick ? 'button' : 'div', { class: 'stat' + (on ? ' on' : ''), onclick: onclick }, [h('span', { class: 'v', text: String(value) }), h('span', { class: 'l', text: label })]);
  }
  function pipRow(kind, n, set) {
    return h('span', { class: 'pips' }, [0, 1, 2].map(function (i) {
      return h('button', { class: 'pip ' + kind + (i < n ? ' on' : ''), 'aria-label': (kind === 's' ? 'Erfolg ' : 'Fehlschlag ') + (i + 1), 'aria-pressed': String(i < n), onclick: function () { set(i < n ? i : i + 1); } });
    }));
  }
  function renderHeld(root) {
    var pct = Math.max(0, Math.min(100, ST.hp / CHAR.hpMax * 100));
    var qty = h('input', { type: 'number', inputmode: 'numeric', min: '0', id: 'hpamt', placeholder: 'Menge', 'aria-label': 'Menge für Schaden oder Heilung' });
    var val = function () { return +qty.value || 0; };
    var hpPanel = h('section', { class: 'panel hp-panel', 'aria-label': 'Trefferpunkte' }, [
      h('div', { class: 'hp' }, [
        h('div', {}, [
          h('div', { class: 'hp-num' }, [String(ST.hp), h('small', { text: ' / ' + CHAR.hpMax })]),
          h('div', { class: 'bar' + (pct < 30 ? ' low' : '') }, [h('i', { style: 'width:' + pct + '%' })]),
          h('div', { class: 'muted small', text: 'Temporäre TP: ' + ST.temp }),
          resistsAll() ? h('div', { class: 'small', text: 'Resistent gegen alles: eingegebener Schaden wird halbiert.' }) : null
        ]),
        h('div', {}, [
          h('div', { class: 'hp-ctl' }, [
            h('button', { class: 'btn', text: '−5', onclick: function () { applyDamage(5); } }),
            h('button', { class: 'btn', text: '−1', onclick: function () { applyDamage(1); } }),
            h('button', { class: 'btn', text: '+1', onclick: function () { applyHeal(1); } }),
            h('button', { class: 'btn', text: '+5', onclick: function () { applyHeal(5); } }),
            h('div', { class: 'hp-amount', role: 'group', 'aria-label': 'Eigene Menge' }, [qty,
            h('button', { class: 'btn danger', text: 'Schaden', onclick: function () { applyDamage(val()); } }),
            h('button', { class: 'btn brass', text: 'Heilung', onclick: function () { applyHeal(val()); } }),
            h('button', { class: 'btn', text: 'Temp. TP', onclick: function () { if (watching()) return; var t0 = ST.temp; ST.temp = Math.max(ST.temp, val()); save(); render(); if (ST.temp > t0 && hpFx()) scene('temp', []); } })])
          ]),
          ui.concPrompt && ST.concentration ? h('div', { class: 'alert' }, [
            h('div', { text: 'Du bist auf ' + ui.concPrompt.name + ' konzentriert. Konstitutionsrettungswurf gegen SG ' + ui.concPrompt.dc + '.' }),
            h('div', { class: 'btnrow', style: 'margin-top:8px' }, [
              h('button', { class: 'btn spark sm', text: 'Wurf Kon ' + sg(saveBonus('CON')), onclick: function () {
                dice('Konzentration', function () { return d20Pill('Konzentration', saveBonus('CON'), null, { keys: saveKeys('CON') }); }, function (p) { p.detail += ' gegen SG ' + ui.concPrompt.dc + ': ' + (p.value >= ui.concPrompt.dc ? 'gehalten' : 'verloren');
                if (p.value < ui.concPrompt.dc) { ST.concentration = null; ui.concPrompt = null; save(); }
                showRoll('Konzentration', '', [p]); render(); });
              } }),
              h('button', { class: 'btn sm ghost', text: 'Ignorieren', onclick: function () { ui.concPrompt = null; render(); } })
            ])
          ]) : null,
          ST.hp === 0 ? h('div', { class: 'alert warn' }, [
            h('div', { text: isDead() ? 'Gefallen.' : ST.death.s >= 3 ? 'Stabil: Du bist bewusstlos, musst aber nicht mehr würfeln. Jede Heilung bringt dich zurück.' : 'Bewusstlos. Todesrettungswürfe (ab 10 Erfolg):' }),
            h('div', { class: 'btnrow', style: 'margin-top:8px' }, [
              h('span', { text: 'Erfolge ' }), pipRow('s', ST.death.s, function (n) { ST.death.s = n; save(); render(); }),
              h('span', { text: ' Fehlschläge ' }), pipRow('f', ST.death.f, function (n) { ST.death.f = n; save(); render(); }),
              ST.death.s >= 3 || isDead() ? null : h('button', { class: 'btn sm brass', text: 'Wurf', onclick: deathSave })
            ])
          ]) : null
        ])
      ]),
      h('div', { class: 'btnrow', style: 'margin-top:12px;border-top:1px solid var(--line);padding-top:12px' }, [
        h('span', { class: 'muted', text: 'Trefferwürfel ' + ST.hitDice + ' / ' + CHAR.hitDiceMax + ' (W' + CHAR.hitDie + ')' }),
        h('button', { class: 'btn sm', text: 'Trefferwürfel nutzen', onclick: useHitDie }),
        CHAR.traits.arcaneRecovery ? h('button', { class: 'btn sm', disabled: ST.recoveryUsed, text: ST.recoveryUsed ? 'Arkane Erholung benutzt' : 'Arkane Erholung', onclick: recoveryModal }) : null,
        h('button', { class: 'btn sm', text: 'Kurze Rast', onclick: shortRest }),
        h('button', { class: 'btn sm rest', text: 'Lange Rast', onclick: function () {
          var m = modal('Lange Rast', h('div', {}, [h('p', { text: 'Setzt TP, Zauberplätze und Ressourcen zurück und holt ' + (CHAR.traits.allHitDice ? 'alle' : 'die Hälfte deiner') + ' Trefferwürfel zurück.' }), h('div', { class: 'btnrow' }, [h('button', { class: 'btn brass', text: 'Lange Rast machen', onclick: function () { m.close(); longRest(); } }), h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })])]));
        } }),
        ST.observe ? null : h('button', { class: 'btn sm ghost', text: 'Nur zuschauen', title: 'Beobachtungsmodus: Würfe, Zauber und TP sind gesperrt, bis du ihn beendest', onclick: function () { ST.observe = true; save(); render(); } })
      ])
    ]);
    var bh = backupHint(); if (bh) root.appendChild(bh);
    root.appendChild(hpPanel);
    var fight = hasInit(); if (fight) root.appendChild(combatPanel());
    var res = charges(), lv = LV.filter(function (l) { return CHAR.slotsMax[l] > 0; });
    var slotRows = lv.map(function (l) { return h('div', { class: 'slot-row' }, [h('span', { class: 'nm', text: 'Zauber Grad ' + l }), gems(l), h('span', { class: 'cnt', text: slotsLeft(l) + '/' + CHAR.slotsMax[l] })]); });
    if (res.length || lv.length) root.appendChild(h('section', { class: 'panel charges', style: 'margin-top:16px' }, [h('h2', { text: lv.length ? 'Zauberplätze und Aufladungen' : 'Ressourcen und Aufladungen' }), h('div', { class: 'slots' }, slotRows.concat(res.map(function (r) {
      var used = Math.min(r.max, ST.resUsed[r.id] || 0), boxes = [];
      for (var i = 0; i < r.max; i++) (function (i) {
        var spent = i >= r.max - used;
        boxes.push(h('button', { class: 'gem' + (spent ? ' spent' : ''), 'aria-label': r.name + ', Nutzung ' + (i + 1) + (spent ? ' verbraucht' : ' verfügbar'), 'aria-pressed': String(!spent), onclick: function () { ST.resUsed[r.id] = spent ? used - 1 : used + 1; save(); render(); } }));
      })(i);
      /* Große Vorräte (z. B. Handauflegen) als Zähler statt als lange Edelsteinreihe */
      if (r.max > 10) return h('div', { class: 'slot-row pool' }, [h('span', { class: 'nm', text: r.name || 'Ressource' }), h('span', { class: 'cnt', text: (r.max - used) + '/' + r.max }), h('div', { class: 'poolbtns' }, [-5, -1, 1, 5].map(function (n) {
        return h('button', { class: 'btn sm', disabled: n < 0 ? used + -n > r.max : used < 1, 'aria-label': r.name + (n < 0 ? ', ' + -n + ' verbrauchen' : ', ' + n + ' zurückholen'), text: (n < 0 ? '−' : '+') + Math.abs(n), onclick: function () { ST.resUsed[r.id] = Math.max(0, used - n); save(); render(); } });
      }))]);
      return h('div', { class: 'slot-row' }, [h('span', { class: 'nm', text: r.name || 'Ressource' }), h('div', { class: 'gems' }, boxes), h('span', { class: 'cnt', text: (r.max - used) + '/' + r.max })]);
    })))]));

    root.appendChild(h('div', { class: 'grid vitals', style: 'margin-top:16px' }, [
      Object.assign(statBtn('Rüstungsklasse' + (armorText() ? ' (' + armorText() + ')' : ' (tippen: Rüstung)'), armor(), armorModal, mageOn() || ST.shieldSpell), { id: 'acTile' }),
      statBtn(ST.initiative !== null && ST.initiative !== undefined ? 'Initiative (tippen: ändern)' : 'Initiative würfeln', ST.initiative !== null && ST.initiative !== undefined ? ST.initiative : sg(initBonus()), function () { if (ST.initiative !== null && ST.initiative !== undefined) initiativeModal(); else rollInitiative(); }, ST.initiative !== null && ST.initiative !== undefined),
      statBtn(speedLabel(), speedText()),
      statBtn('Übungsbonus', sg(pb())),
      CHAR.darkvision ? statBtn('Dunkelsicht', CHAR.darkvision) : null,
      isCaster() ? statBtn('Zauber-SG' + (spellItem() ? ' (mit ' + spellItemName() + ' ' + sg(spellItem()) + ')' : ''), spellDC()) : null,
      isCaster() ? statBtn('Zauberangriff würfeln', sg(spellAtk()) + fxDiceText(['spell']), function () { rollCheck('Zauberangriff', spellAtk(), null, null, { keys: ['spell'] }); }) : null,
      spellItemMax() ? statBtn(spellItemName() + ' in der Hand (' + sg(spellItemMax()) + ' auf Zauber)', spellItemOn() ? 'Ja' : 'Nein', toggleSpellItem, spellItemOn()) : null,
      statBtn('Passive Wahrnehmung', passive(window.WIZ_SKILLS.filter(function (s) { return s.id === 'perception'; })[0])),
      statBtn('Inspiration', ST.inspiration ? 'Ja' : 'Nein', function () { ST.inspiration = !ST.inspiration; save(); render(); }, ST.inspiration),
      statBtn('Bonuswürfel (Barde, Segnen …)', bonusDice().map(function (b) { return deWuerfel(b.die); }).join(', ') || '–', bonusModal, bonusDice().length > 0)
    ].concat(fxFeatures().filter(function (f) { return f.fxSwitch; }).map(function (f) { return statBtn(f.name + (f.item ? ' (' + wearWord(f.item) + ')' : fxIsOn(f) ? ' (wirkt)' : ' (tippen: einschalten)'), fxIsOn(f) ? 'An' : 'Aus', function () { toggleFx(f); }, fxIsOn(f)); }))));

    var ab = h('div', { class: 'groups' }, window.WIZ_ABILITIES.map(function (a) {
      var m = mod(a.id), sv = saveBonus(a.id), cb = m + fxSum(checkKeys(a.id));
      /* part: enthaltener Übungsanteil, den „doppelter Übungsbonus“ ersetzt; ohne part (Probe) zählt er nicht */
      function special(keys, label, base, part, wide) {
        return fxList(keys, true).filter(function (x) { return x.e.how !== 'exp' || part !== undefined; }).concat(wide ? fxList(wide, true).filter(function (x) { return x.e.how === 'exp' && !keys.some(function (k) { return x.e.on.indexOf(k) >= 0; }); }) : []).map(function (x) {
          var b = x.e.how === 'exp' ? base - part + 2 * pb() : base + fxVal(x.e), how = { adv: ' (Vorteil)', dis: ' (Nachteil)', exp: ' (doppelter Übungsbonus)' }[x.e.how] || ' (' + (isDie(x) ? window.WIZ_fxDie(x.e) : sg(fxVal(x.e))) + ')';
          return row(null, label + ' ' + x.e.vs + how, sg(b), function () { rollCheck(a.name + ', ' + label + ' ' + x.e.vs, b, x.name, null, { keys: keys, more: /^(adv|dis)$/.test(x.e.how) || isDie(x) ? x : null }); }, 'gg');
        });
      }
      function row(on, name, value, fn, cls) { return h('button', { class: cls || null, onclick: fn }, [h('span', {}, [on === null ? null : h('i', { class: 'prof' + (on ? ' on' : '') }), name]), h('b', { class: 'num', text: value })]); }
      var acts = [
        row(null, 'Probe' + fxMark(checkKeys(a.id), true), sg(cb), function () { rollCheck(a.name + ', Probe', cb, null, null, { keys: checkKeys(a.id) }); }),
        row(!!CHAR.saveProf[a.id], 'Rettungswurf' + fxMark(saveKeys(a.id)), sg(sv), function () { rollCheck(a.name + ', Rettungswurf', sv, null, null, { keys: saveKeys(a.id) }); })
      ].concat(special(saveKeys(a.id), 'Rettungswurf', sv, fxDouble(saveKeys(a.id)) ? 2 * pb() : saveProfPart(a.id)), special(checkKeys(a.id), 'Probe', cb));
      if (CHAR.saveAdv[a.id]) acts.push(row(null, 'Rettung gegen Magie (Vorteil)', sg(sv), function () { rollCheck(a.name + ', Rettungswurf gegen Magie', sv, 'mit Vorteil', 'adv'); }, 'gg'));
      (CHAR.saveVs || []).filter(function (v) { return v.abil === a.id; }).forEach(function (v) {
        acts.push(row(null, (v.vs ? 'Rettung gegen ' + v.vs : 'Rettungswurf') + ' (Vorteil)', sg(sv), function () { rollCheck(a.name + ', Rettungswurf' + (v.vs ? ' gegen ' + v.vs : ''), sv, 'mit Vorteil', 'adv'); }, 'gg'));
      });
      if (a.id === 'WIS' && CHAR.noSleep) acts.push(h('div', { class: 'gg savenote', text: 'Kann nicht magisch eingeschläfert werden' }));
      window.WIZ_SKILLS.filter(function (x) { return x.abil === a.id; }).forEach(function (x) {
        var b = skillBonus(x), opt = { min10: CHAR.traits.reliable && !!CHAR.skillProf[x.id], keys: skillKeys(x) };
        acts.push(row(!!CHAR.skillProf[x.id], x.name + (CHAR.skillProf[x.id] === 2 ? ' (Expertise)' : '') + fxMark(skillKeys(x)), sg(b), function () { rollCheck(x.name, b, abilShort(x.abil), null, opt); }, 'skill'));
        special(['skill:' + x.id], x.name, b, fxDouble(skillKeys(x)) ? 2 * pb() : skillProfPart(x), checkKeys(x.abil)).forEach(function (r) { acts.push(r); });
        if (CHAR.doubleSkill === x.id) acts.push(row(null, (CHAR.doubleLabel || 'Besonders') + ' (doppelter Übungsbonus)', sg((fxDouble(skillKeys(x)) ? b : b + pb())), function () { rollCheck(x.name + ', ' + (CHAR.doubleLabel || 'doppelter Bonus'), (fxDouble(skillKeys(x)) ? b : b + pb()), 'doppelter Übungsbonus', null, opt); }, 'gg'));
      });
      return h('div', { class: 'abil' }, [
        h('div', { class: 'head' }, [h('b', { text: a.name })]),
        h('div', { class: 'big' }, [h('span', { class: 'm', text: sg(m) }), h('span', { class: 's', text: CHAR.abilities[a.id] })]),
        h('div', { class: 'acts' }, acts)
      ]);
    }));
    root.appendChild(conditionPanel());
    if (!fight) root.appendChild(combatPanel());
    if ((CHAR.companions || []).length) root.appendChild(companionPanel());
    root.appendChild(ab);
  }

  /* ---------- Aktionen, Bonusaktionen, Reaktionen ---------- */
  var ACTS = [['aktion', 'Aktion'], ['bonus', 'Bonusaktion'], ['reaktion', 'Reaktion'], ['', 'Ohne Aktion']];
  function spellAct(sp) { var t = String(sp.time).replace(/^1 /, ''); return /^Bonusaktion/.test(t) ? 'bonus' : /^Reaktion/.test(t) ? 'reaktion' : /^Aktion/.test(t) ? 'aktion' : null; }
  function featureDice(it) {
    if (it.scale === 'sneak') return Math.ceil(CHAR.level / 2) + 'd6';
    if (it.scale === 'bard') return '1d' + (CHAR.level >= 15 ? 12 : CHAR.level >= 10 ? 10 : CHAR.level >= 5 ? 8 : 6);
    return it.dice || '';
  }
  function deWuerfel(f) { return f.replace(/d/g, 'W'); }
  function spend(x) {
    if (!(+x.uses > 0)) return true;
    var used = Math.min(+x.uses, ST.resUsed[x.id] || 0);
    if (used >= +x.uses) { toast('Keine Aufladung mehr für ' + x.name + '.'); return false; }
    ST.resUsed[x.id] = used + 1; return true;
  }
  /* Merkmale, die einen Zauberplatz verbrauchen (z. B. Göttliches Niederstrecken 2014) */
  function slotLevels() { return LV.filter(function (l) { return slotsLeft(l) > 0; }); }
  function slotSum() { return LV.reduce(function (n, l) { return n + Math.max(0, slotsLeft(l)); }, 0); }
  function featureDiceAt(it, lvl) {
    var f = featureDice(it);
    return f && it.slot && it.upDice && lvl > 1 ? D.addDice(f, it.upDice, Math.min(lvl, +it.upMax || 9) - 1) : f;
  }
  /* Prüft Aufladungen, fragt bei Bedarf nach dem Grad und ruft run(Grad) auf; Grad = null ohne Zauberplatz */
  function withSlot(it, run) {
    if (watching()) return;
    if (+it.uses > 0 && (ST.resUsed[it.id] || 0) >= +it.uses) { spend(it); return; }
    if (!it.slot) { run(null); return; }
    /* Immer fragen, auch wenn nur ein Grad übrig ist; verbrauchte Grade bleiben sichtbar, aber gesperrt */
    var lv = LV.filter(function (l) { return CHAR.slotsMax[l] > 0; }), m;
    if (!slotLevels().length) { toast('Kein Zauberplatz mehr übrig für ' + it.name + '.'); return; }
    m = modal(it.name, h('div', {}, [h('p', { text: 'Welchen Zauberplatz verbrauchst du?' }), h('div', { class: 'btnrow' }, lv.map(function (l) {
      var f = featureDiceAt(it, l);
      return h('button', { class: 'btn brass slotpick', disabled: slotsLeft(l) < 1, onclick: function () { m.close(); run(l); } }, [h('b', { text: 'Grad ' + l }), h('span', { class: 'small', text: (slotsLeft(l) < 1 ? 'verbraucht' : 'noch ' + slotsLeft(l)) + (f ? ', ' + deWuerfel(f) : '') })]);
    }).concat([h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })]))]));
  }
  /* Aufladung und Zauberplatz abziehen */
  function payFeature(it, lvl) {
    if (lvl && slotsLeft(lvl) < 1) { toast('Kein Zauberplatz Grad ' + lvl + ' mehr übrig.'); return false; }
    if (!spend(it)) return false;
    if (lvl) { ST.slotsUsed[lvl] = (ST.slotsUsed[lvl] || 0) + 1; ui.flashLvl = lvl; }
    return true;
  }
  function useFeature(it) {
    withSlot(it, function (lvl) { useTurn(it.act, it.name, false, function () { doFeature(it, lvl); }); });
  }
  function doFeature(it, lvl) {
    var fd = featureDiceAt(it, lvl);
    dice(it.name, function () { if (!fd) return null; var q = dicePill(it.heal ? 'Heilung' : it.dtype || 'Wurf', fd, it.addLevel ? CHAR.level : 0, ui.crit && !it.heal && !!it.dtype); ui.crit = false; return q; }, function (p) {
    if (!payFeature(it, lvl)) return;
    if (it.fxSwitch && it.fx && it.fx.length) { ST.fxOn = ST.fxOn || {}; ST.fxOn[it.id] = true; }
    var f = featureDiceAt(it, lvl), paid = lvl ? 'Zauberplatz Grad ' + lvl : '';
    if (f) {
      var hp0 = ST.hp; if (it.heal) { ST.hp = Math.min(CHAR.hpMax, ST.hp + p.value); if (ST.hp > 0) ST.death = { s: 0, f: 0 }; }
      showRoll(it.name, [paid, it.magic ? 'magisch' : ''].filter(Boolean).join(', '), [p], function () { if (it.heal) healFx(hp0); });
    } else toast(it.name + ' genutzt.' + (paid ? ' ' + paid + ' verbraucht.' : ''));
    save(); render();
    });
  }
  function weaponAttack(w) { return mod(w.abil) + (w.prof ? pb() : 0) + (+w.atkBonus || 0) + fxSum(['atk']); }
  function weaponDamage(w) {
    var p = w.dice ? D.parse(w.dice) : { dice: [], mod: 0 };
    return { dice: p.dice.concat(w.dice ? fxDice(['dmg']).map(dieGroup) : []), mod: p.mod + (w.addMod === false ? 0 : mod(w.abil)) + (w.dice ? fxSum(['dmg']) : 0) };
  }
  /* Schaden würfeln. War es der letzte Treffer auf der Battlemap, bekommt der Spielleiter den Wert */
  function weaponDamageRoll(w) {
    dice(w.name + ', Schaden', function () { var q = dicePill('Schaden, ' + w.type, D.format(weaponDamage(w)), 0, ui.crit); ui.crit = false; return q; }, function (p) {
    var hit = ui.mapHit;
    showRoll(w.name, w.magic ? 'magischer Schaden' : 'Schaden', [p], hit && hit.w === w.id ? function () { window.WizLink.damage(hit.id, p.value, w.type || ''); toast('Schaden an den Spielleiter geschickt.'); } : null);
    if (hit && hit.w === w.id) ui.mapHit = null;
    });
  }
  function askDamage(w) {
    closeOutcome(); document.body.appendChild(h('div', { class: 'outcome', role: 'group', 'aria-label': 'Schaden würfeln' }, [h('b', { text: w.name + ', kritischer Treffer' }), h('button', { class: 'btn brass', id: 'mapDmg', text: 'Schaden ' + deWuerfel(D.format(weaponDamage(w))), onclick: function () { closeOutcome(); weaponDamageRoll(w); } }), h('button', { class: 'btn', id: 'critDmg', text: 'Würfel verdoppeln', onclick: function () { closeOutcome(); ui.crit = true; weaponDamageRoll(w); } }), h('button', { class: 'btn ghost', text: '✕', 'aria-label': 'Schließen', onclick: closeOutcome })]));
  }
  /* Der Spielleiter hat den Schaden abgezogen und das Ziel ist besiegt */
  function linkKill(name) { var play = function () { if (anim.finish || document.querySelector('.fx-stage')) { setTimeout(play, 400); return; } toast(name + ' ist besiegt!'); if (fxOn()) playFx(ui.mapKind || 'sword', 'kill', 'Getötet!'); }; play(); }
  function weaponRow(w) {
    var atk = weaponAttack(w), dmg = weaponDamage(w), left = +w.uses > 0 ? +w.uses - Math.min(+w.uses, ST.resUsed[w.id] || 0) : null;
    var info = [w.range, w.magic ? 'magisch' : '', w.note].filter(Boolean).join(', ');
    return h('div', { class: 'wrow' }, [
      h('button', { class: 'rowbtn', onclick: function () { useTurn(w.act || 'aktion', 'Angriff', false, function () { weaponAttackRoll(w, atk); }); } }, [h('span', { class: 'nm' }, [w.name, h('span', { class: 'muted small', text: '  ' + info })]), h('span', { class: 'bv', text: sg(atk) + fxDiceText(['atk']) })]),
      w.dice ? h('button', { class: 'tag', text: deWuerfel(D.format(dmg)) + ' ' + w.type, onclick: function () { weaponDamageRoll(w); } }) : null,
      left !== null ? h('button', { class: 'tag', disabled: left < 1, text: 'Aufladung ' + left + '/' + w.uses, onclick: function () { if (spend(w)) { save(); render(); toast('Aufladung von ' + w.name + ' verbraucht.'); } } }) : null
    ]);
  }
  /* ---------- Zustände: Folgen nach Regelstand 2024 ---------- */
  var IMPLIES = { 'Betäubt': ['Kampfunfähig'], 'Bewusstlos': ['Kampfunfähig', 'Liegend'], 'Gelähmt': ['Kampfunfähig'], 'Versteinert': ['Kampfunfähig'] };
  var NO_SPEED = ['Bewusstlos', 'Festgesetzt', 'Gelähmt', 'Gepackt', 'Versteinert'];
  var AUTOFAIL = 'Stärke- und Geschicklichkeitsrettungswürfe scheitern automatisch', VS_ADV = 'Angriffe gegen dich haben Vorteil';
  var CRIT = 'Treffer aus höchstens 1,5 m sind kritisch';
  /* r = Resistenz/Immunität, s = Schwäche, v = Vorteil, e = Einschränkung */
  var FX = {
    'Betäubt': { s: [AUTOFAIL, VS_ADV] },
    'Bewusstlos': { s: [AUTOFAIL, VS_ADV, CRIT], e: ['Du nimmst nichts wahr und lässt fallen, was du hältst'] },
    'Bezaubert': { s: ['Der Zauberwirker hat Vorteil bei sozialen Würfen dir gegenüber'], e: ['Du kannst den Zauberwirker nicht angreifen oder ihm schaden'] },
    'Blind': { s: [VS_ADV, 'Deine Angriffe haben Nachteil'], e: ['Würfe, die Sicht brauchen, misslingen'] },
    'Festgesetzt': { s: [VS_ADV, 'Deine Angriffe haben Nachteil', 'Nachteil bei Geschicklichkeitsrettungswürfen'] },
    'Gelähmt': { s: [AUTOFAIL, VS_ADV, CRIT] },
    'Gepackt': { s: ['Nachteil bei Angriffen auf alle außer die packende Kreatur'] },
    'Kampfunfähig': { s: ['Nachteil beim Initiativewurf'], e: ['Keine Aktionen, Bonusaktionen oder Reaktionen', 'Konzentration endet'] },
    'Liegend': { s: ['Deine Angriffe haben Nachteil', 'Angriffe aus höchstens 1,5 m haben Vorteil gegen dich'], v: ['Angriffe aus größerer Entfernung haben Nachteil gegen dich'] },
    'Taub': { e: ['Würfe, die Gehör brauchen, misslingen'] },
    'Unsichtbar': { v: ['Vorteil beim Initiativewurf', 'Deine Angriffe haben Vorteil', 'Angriffe gegen dich haben Nachteil', 'Effekte, für die man dich sehen muss, treffen dich nicht'] },
    'Verängstigt': { s: ['Nachteil bei Angriffen und Attributswürfen, solange du die Quelle siehst'], e: ['Du kannst dich der Quelle nicht willentlich nähern'] },
    'Vergiftet': { s: ['Nachteil bei Angriffen und Attributswürfen'] },
    'Versteinert': { r: ['Resistenz gegen alle Schadensarten', 'Immun gegen den Zustand Vergiftet'], s: [AUTOFAIL, VS_ADV], e: ['Dein Gewicht verzehnfacht sich'] }
  };
  /* Zustände, bei denen man beim eigenen Würfeln an Nachteil oder Vorteil denken muss. */
  var REMIND = {
    dis: { 'Blind': 'Angriffe', 'Festgesetzt': 'Angriffe, GES-Rettung', 'Gepackt': 'Angriffe auf andere als den Packenden', 'Kampfunfähig': 'Initiative', 'Liegend': 'Angriffe', 'Verängstigt': 'Angriffe und Attributswürfe bei Sicht auf die Quelle', 'Vergiftet': 'Angriffe und Attributswürfe' },
    adv: { 'Unsichtbar': 'Angriffe, Initiative' }
  };
  function reminders(mode) {
    var on = activeConds();
    return Object.keys(REMIND[mode]).filter(function (n) { return on[n]; }).map(function (n) { return n + ': ' + REMIND[mode][n]; });
  }
  /* Wirksame Zustände: ausgewählte plus die, die daraus folgen. Wert = Liste der Auslöser. */
  function activeConds() {
    var sel = ST.conditions || [], map = {};
    sel.forEach(function (n) { map[n] = map[n] || []; (IMPLIES[n] || []).forEach(function (m) { (map[m] = map[m] || []).push(n); }); });
    if (map['Versteinert']) delete map['Vergiftet'];
    return map;
  }
  function stoppedBy() { var on = activeConds(); return NO_SPEED.filter(function (n) { return on[n]; }); }
  function resistsAll() { return !!activeConds()['Versteinert']; }
  function speedText() {
    var base = parseFloat(String(CHAR.speed || '').replace(',', '.'));
    if (stoppedBy().length) return '0 m';
    var minus = 1.5 * (+ST.exhaustion || 0) + loadSlow();
    if (!minus || isNaN(base)) return CHAR.speed || '–';
    return mTxt(Math.max(0, base - minus));
  }
  function speedLabel() {
    var why = stoppedBy();
    if (!why.length && ST.exhaustion) why.push('erschöpft');
    if (!stoppedBy().length && loadSlow()) why.push(loadSlow() === 6 ? 'stark belastet' : 'belastet');
    if (!stoppedBy().length && activeConds()['Liegend']) why.push('liegend');
    return 'Bewegungsrate' + (why.length ? ' (' + why.join(', ') + ')' : '');
  }
  function conditionPanel() {
    var R = window.WIZ_SRDDATA, sel = ST.conditions || (ST.conditions = []), on = activeConds(), ex = +ST.exhaustion || 0;
    var names = R.conditions.map(function (c) { return c.name; }).filter(function (n) { return on[n]; });
    function setEx(n) { ST.exhaustion = Math.max(0, Math.min(6, n)); save(); render(); }
    function info(title, text) { return h('details', { class: 'cond' }, [h('summary', { text: title }), h('p', { text: text })]); }
    function toggle(n) {
      var i = sel.indexOf(n);
      if (n === 'Vergiftet' && on['Versteinert']) return toast('Versteinert: immun gegen Vergiftet.');
      if (i >= 0) {
        sel.splice(i, 1);
        /* Regel: Wer das Bewusstsein wiedererlangt, liegt weiterhin. */
        if (n === 'Bewusstlos' && sel.indexOf('Liegend') < 0) sel.push('Liegend');
      } else if (on[n]) return toast(n + ' kommt durch ' + on[n].join(', ') + '.');
      else sel.push(n);
      if (activeConds()['Kampfunfähig'] && ST.concentration) { toast('Konzentration auf ' + ST.concentration + ' beendet.'); ST.concentration = null; }
      save(); render();
    }
    var fx = [['r', 'Resistenzen und Immunitäten'], ['s', 'Schwächen'], ['v', 'Vorteile'], ['e', 'Einschränkungen']].map(function (g) {
      var seen = {}, rows = [];
      names.forEach(function (n) { ((FX[n] || {})[g[0]] || []).forEach(function (t) { if (seen[t]) seen[t].push(n); else rows.push([t, seen[t] = [n]]); }); });
      return rows.length ? h('div', { class: 'fxgroup ' + g[0] }, [h('h3', { text: g[1] }), h('ul', {}, rows.map(function (r) { return h('li', {}, [r[0], h('span', { class: 'muted small', text: '  ' + r[1].join(', ') })]); }))]) : null;
    }).filter(Boolean);
    var move = [];
    if (stoppedBy().length) move.push('Bewegungsrate 0 durch ' + stoppedBy().join(', ') + '.');
    else if (on['Liegend']) move.push('Liegend: Du kannst nur kriechen oder mit der halben Bewegungsrate aufstehen.');
    return h('section', { class: 'panel', style: 'margin-top:16px' }, [h('h2', { text: 'Zustände' }),
      h('div', { class: 'condchips' }, R.conditions.map(function (c) {
        var from = on[c.name] && sel.indexOf(c.name) < 0 ? on[c.name] : null;
        return h('button', { class: 'chip' + (from ? ' implied' : ''), 'aria-pressed': String(!!on[c.name]), title: from ? 'durch ' + from.join(', ') : null, text: c.name, onclick: function () { toggle(c.name); } });
      })),
      h('div', { class: 'exrow' }, [h('b', { text: 'Erschöpfung' }),
        h('button', { class: 'btn sm', 'aria-label': 'Erschöpfung verringern', text: '−', onclick: function () { setEx(ex - 1); } }),
        h('b', { class: 'num', text: ex + ' / 6' }),
        h('button', { class: 'btn sm', 'aria-label': 'Erschöpfung erhöhen', text: '+', onclick: function () { setEx(ex + 1); } }),
        h('span', { class: 'muted small', text: ex >= 6 ? 'Stufe 6: Dein Charakter stirbt.' : ex ? 'W20-Würfe −' + 2 * ex + ' (rechnet die App), Bewegung −' + mTxt(1.5 * ex) : 'Eine lange Rast entfernt eine Stufe.' })
      ]),
      move.length ? h('p', { class: 'small', text: move.join(' ') }) : null,
      fx.length ? h('div', { class: 'fx' }, fx) : null,
      ex ? info('Erschöpfung: Regeltext', R.exhaustion) : null
    ].concat(R.conditions.filter(function (c) { return on[c.name]; }).map(function (c) { return info(c.name + ': Was bedeutet das?', c.text); }),
      [names.length ? h('p', { class: 'muted small', text: 'Vorteil oder Nachteil beim Würfeln stellst du selbst oben ein.' }) : null]));
  }
  /* ---------- Begleiter ---------- */
  function compHp(c) { var v = (ST.compHp || {})[c.id]; return v === undefined || v === null ? c.hpMax : Math.max(0, Math.min(c.hpMax, +v || 0)); }
  function setCompHp(c, v) { if (watching()) return; ST.compHp = Object.assign({}, ST.compHp); ST.compHp[c.id] = Math.max(0, Math.min(c.hpMax, v)); save(); render(); }
  /* TP des Begleiters vom Spielleiter; wie bei Zuständen macht „Rückgängig“ das nicht ungeschehen */
  function linkPetHp(n, v) {
    var c = ST && !ST.observe && (CHAR.companions || []).filter(function (x) { return x.name === n; })[0]; if (!c) return; v = Math.max(0, Math.min(c.hpMax, v)); var old = compHp(c); if (old === v) return;
    function put(o) { o.compHp = Object.assign({}, o.compHp); o.compHp[c.id] = v; }
    put(ST); var now = snap(); ui.undo = ui.undo.map(function (t) { var o = JSON.parse(t); put(o); return JSON.stringify(o); }).filter(function (t, i, all) { return t !== (i + 1 < all.length ? all[i + 1] : now); }); ui.snap = now; save(); linkPets();
    toast('Spielleiter: ' + c.name + (v < old ? ' −' + (old - v) : ' +' + (v - old)) + ' TP (' + v + '/' + c.hpMax + ')');
  }
  function linkPets() { if (ui.tab !== 'profil' && !typing()) render(); }
  /* Befehl an den Begleiter auf der Battlemap */
  function petRow(c) {
    var s = window.WizLink.pet(c.name); if (!s) return null; var stay = s === 'bleibt', T = { folgt: 'folgt dir auf der Karte', bleibt: 'bleibt auf der Karte stehen', weg: 'kommt nicht hinterher', 'kämpft': 'ist im Kampf', tot: 'liegt am Boden' };
    return h('div', { class: 'petrow' + (s === 'weg' ? ' warn' : '') }, [h('span', { text: c.name + ' ' + (T[s] || s) }), s === 'tot' || s === 'kämpft' ? null : h('button', { class: 'btn', text: stay || s === 'weg' ? 'Komm mit' : 'Bleib hier', onclick: function () { window.WizLink.petOrder(c.name, !stay && s !== 'weg'); } }), s === 'weg' ? h('button', { class: 'btn', text: 'Bleib hier', onclick: function () { window.WizLink.petOrder(c.name, true); } }) : null]);
  }
  /* Würfe des Begleiters: ohne Erschöpfung, Glück und Bonuswürfel des Helden */
  /* Angriff eines Begleiters: Steht er als Figur auf der Battlemap, wird von dort aus gezielt */
  function compAttack(c, r) {
    dice(c.name + ', ' + r.name, function () { return d20Pill('Wurf', r.bonus, null, { comp: true }); }, function (pill) {
      if (fxOn() && ST.settings.sound !== false) window.WizFx.unlock();
      var o = { kind: window.WizFx ? window.WizFx.weaponKind(r.name, r.type || '') : 'sword', title: c.name + ', ' + r.name, auto: pill.nat1 ? 'miss' : null, noMiss: pill.tone === 'crit' };
      var w = { id: 'comp:' + c.id + ':' + r.name, name: c.name + ', ' + r.name, dice: r.dice, addMod: false, type: r.type || '', magic: r.magic }; o.weapon = w; o.crit = pill.tone === 'crit';
      showRoll(c.name + ', ' + r.name, 'Angriff', [pill], window.WizLink.ready ? aimOnMap(o, { weapon: w, n: r.name, r: '', ty: r.type || '', roll: true, crit: pill.tone === 'crit', bg: c.name }) : fxOn() || r.dice ? function () { askOutcome(o); } : null, { comp: true });
    });
  }
  function compRoll(c, what, bonus) { dice(c.name + ', ' + what, function () { return [d20Pill('Wurf', bonus, null, { comp: true })]; }, function (p) { showRoll(c.name + ', ' + what, '', p, null, { comp: true }); }); }
  function companionPanel() {
    return h('section', { class: 'panel', style: 'margin-top:16px' }, [h('h2', { text: 'Begleiter' })].concat(CHAR.companions.map(function (c) {
      var hp = compHp(c), pct = hp / c.hpMax * 100, amt = h('input', { type: 'number', inputmode: 'numeric', min: '0', class: 'compamt', placeholder: 'Menge', 'aria-label': 'Menge für ' + c.name });
      function by(n) { return function () { setCompHp(c, hp + n); }; }
      function val(sign) { return function () { var n = Math.max(0, Math.floor(+amt.value || 0)); amt.value = ''; if (n) setCompHp(c, hp + sign * n); }; }
      function fact(l, v) { return v ? h('div', { class: 'compfact' }, [h('b', { text: String(v) }), h('span', { text: l })]) : null; }
      return h('details', { class: 'comp', open: !(ST.compShut || {})[c.id], ontoggle: function (e) { var shut = !e.target.open; if (!!(ST.compShut || {})[c.id] === shut) return; ST.compShut = ST.compShut || {}; ST.compShut[c.id] = shut; save(); } }, [
        h('summary', {}, [c.img ? h('img', { src: c.img, alt: '' }) : null, h('span', { class: 'compname' }, [h('b', { text: c.name || 'Begleiter' }), c.kind || c.magic ? h('span', { class: 'muted small', text: [c.kind, c.magic ? '✦ magisch' : ''].filter(Boolean).join(', ') }) : null]), h('span', { class: 'comphp' + (hp === 0 ? ' zero' : '') }, ['TP ', h('b', { text: String(hp) }), ' / ' + c.hpMax])]),
        h('div', { class: 'compbody' }, [
          h('div', { class: 'bar' + (pct < 30 ? ' low' : '') }, [h('i', { style: 'width:' + pct + '%' })]), petRow(c),
          hp === 0 ? h('div', { class: 'alert warn', text: c.name + ' hat 0 TP. Eine lange Rast füllt ihn dann nicht auf, Heilung schon.' }) : null,
          h('div', { class: 'hp-ctl' }, [
            h('button', { class: 'btn', text: '−5', onclick: by(-5) }), h('button', { class: 'btn', text: '−1', onclick: by(-1) }), h('button', { class: 'btn', text: '+1', onclick: by(1) }), h('button', { class: 'btn', text: '+5', onclick: by(5) }),
            h('div', { class: 'hp-amount', role: 'group', 'aria-label': 'Eigene Menge für ' + c.name }, [amt, h('button', { class: 'btn danger', text: 'Schaden', onclick: val(-1) }), h('button', { class: 'btn brass', text: 'Heilung', onclick: val(1) })])
          ]),
          h('div', { class: 'compfacts' }, [fact('Rüstungsklasse', c.ac), fact('Bewegung', c.speed), fact('Passive Wahrnehmung', c.pp), fact('Empfindlich gegen', c.vuln), fact('Resistent gegen', c.resist), fact('Immun gegen', c.immun), fact('Sprachen', c.langs)]),
          h('div', { class: 'compabil' }, window.WIZ_ABILITIES.map(function (a) { return h('button', { class: 'btn', 'aria-label': c.name + ', ' + a.name + ' würfeln', onclick: function () { compRoll(c, a.name, c.mods[a.id]); } }, [h('span', { text: a.name }), h('b', { text: sg(c.mods[a.id]) })]); })),
          h('div', {}, c.rolls.map(function (r) {
            return h('div', { class: 'wrow' }, [
              h('button', { class: 'rowbtn', onclick: function () { if (r.dice) compAttack(c, r); else compRoll(c, r.name, r.bonus); } }, [h('span', { class: 'nm' }, [r.name, r.magic ? h('span', { class: 'muted small', text: '  magisch' }) : null]), h('span', { class: 'bv', text: sg(r.bonus) })]),
              r.dice ? h('button', { class: 'tag', text: deWuerfel(r.dice) + (r.type ? ' ' + r.type : ''), onclick: function () { dice(c.name + ', ' + r.name, function () { var q = dicePill('Schaden' + (r.type ? ', ' + r.type : ''), r.dice, 0, ui.crit); ui.crit = false; return q; }, function (p) { showRoll(c.name + ', ' + r.name, r.magic ? 'magischer Schaden' : 'Schaden', [p], null, { comp: true }); }); } }) : null
            ]);
          })),
          c.marks.length ? h('div', { class: 'compmarks' }, c.marks.map(function (k) {
            function step(n) { return function () { k.n = Math.max(0, k.n + n); save(); render(); }; }
            return h('div', { class: 'compmark' }, [h('span', { text: k.name }), h('button', { class: 'btn sm', text: '−', disabled: k.n < 1, 'aria-label': k.name + ' verringern', onclick: step(-1) }), h('b', { text: String(k.n) }), h('button', { class: 'btn sm', text: '+', 'aria-label': k.name + ' erhöhen', onclick: step(1) })]);
          })) : null,
          c.note ? h('p', { class: 'compnote', text: c.note }) : null
        ])
      ]);
    })));
  }
  function combatPanel() {
    var cols = ACTS.map(function (a) {
      var key = a[0], items = [];
      PROF.content.weapons.filter(function (w) { return (w.act || '') === key; }).forEach(function (w) { items.push(weaponRow(w)); });
      features().filter(function (f) { return key ? f.act === key : !f.act && (featureDice(f) || +f.uses > 0 || f.slot); }).forEach(function (f) {
        var dice = featureDice(f), left = +f.uses > 0 ? +f.uses - Math.min(+f.uses, ST.resUsed[f.id] || 0) : null;
        items.push(h('div', { class: 'wrow' }, [
          h('button', { class: 'rowbtn', onclick: function () { if (dice || left !== null || f.slot) useFeature(f); else { ui.tab = 'merkmale'; render(); } } }, [h('span', { class: 'nm', text: f.name }), h('span', { class: 'muted small', text: [f.range || '', dice ? deWuerfel(dice) + (f.addLevel ? '+' + CHAR.level : '') : '', f.dtype || '', left !== null ? left + '/' + f.uses : '', f.slot ? (slotSum() ? 'kostet einen Zauberplatz, noch ' + slotSum() : 'kein Zauberplatz übrig') : '', f.duration ? 'Dauer: ' + f.duration : ''].filter(Boolean).join(f.range || f.slot ? ', ' : ' ') })]),
          f.options && f.options.length ? h('div', { class: 'opts' }, f.options.map(function (o) {
            return h('button', { class: 'tag', text: o, onclick: function () { withSlot(f, function (lvl) { useTurn(f.act, f.name + ': ' + o, false, function () {
              if (!payFeature(f, lvl)) return;
              var sk = o === 'Verstecken' ? window.WIZ_SKILLS.filter(function (x) { return x.id === 'stealth'; })[0] : null;
              if (sk) rollCheck(f.name + ': Verstecken', skillBonus(sk), 'Heimlichkeit', null, { min10: CHAR.traits.reliable && !!CHAR.skillProf.stealth, keys: skillKeys(sk) });
              else toast(f.name + ': ' + o + (lvl ? '. Zauberplatz Grad ' + lvl + ' verbraucht.' : ''));
              save(); render();
            }); }); } });
          })) : null
        ]));
      });
      var sp = key ? spells().filter(function (s) { return spellAct(s) === key && (s.level === 0 || ST.prepared[s.id]); }).sort(function (a, b) { return a.level - b.level; }) : [];
      if (sp.length) items.push(h('div', { class: 'opts spellchips' }, [h('span', { class: 'muted small', text: 'Zauber' })].concat(sp.map(function (s) {
        return h('button', { class: 'tag', title: s.level ? 'Grad ' + s.level : 'Zaubertrick', text: s.name + (s.level ? ' · ' + s.level : ''), onclick: function () { ui.tab = 'zauber'; ui.open = s.id; ui.filter = 'all'; ui.q = ''; render(); var el = document.querySelector('.spell-b'); if (el) el.parentNode.scrollIntoView({ block: 'center' }); } });
      }))));
      return items.length ? h('div', { class: 'actcol' }, [h('h3', { text: a[1] })].concat(items)) : null;
    }).filter(Boolean);
    return h('section', { class: 'panel', style: 'margin-top:16px' }, [h('h2', { text: 'Im Kampf' }), turnBar(),
      activeConds()['Kampfunfähig'] ? h('div', { class: 'alert warn', text: 'Kampfunfähig: keine Aktionen, Bonusaktionen oder Reaktionen.' }) : null,
      cols.length ? h('div', { class: 'actgrid' }, cols) : h('p', { class: 'muted', text: 'Noch keine Waffen, Zauber oder Fähigkeiten. Richte sie unter „Charakter bearbeiten“ ein.' }),
      h('label', { class: 'crit' }, [h('input', { type: 'checkbox', checked: ui.crit, onchange: function (e) { ui.crit = e.target.checked; } }), 'Nächster Schaden kritisch (Würfel verdoppelt)'])]);
  }

  /* ---------- Tab: Zauber ---------- */
  function gems(l) {
    var max = CHAR.slotsMax[l] || 0, row = [];
    for (var i = 0; i < max; i++) {
      (function (i) {
        var spent = i >= max - (ST.slotsUsed[l] || 0);
        row.push(h('button', { class: 'gem' + (spent ? ' spent' : '') + (ui.flashLvl === l && i === max - (ST.slotsUsed[l] || 0) ? ' flash' : ''), 'aria-label': 'Zauberplatz Grad ' + l + ', ' + (spent ? 'verbraucht' : 'verfügbar'), 'aria-pressed': String(!spent),
          onclick: function () { ST.slotsUsed[l] = spent ? Math.max(0, (ST.slotsUsed[l] || 0) - 1) : Math.min(max, (ST.slotsUsed[l] || 0) + 1); ui.flashLvl = spent ? null : l; save(); render(); } }));
      })(i);
    }
    return h('div', { class: 'gems' }, row);
  }
  function filterSpell(s) {
    var f = ui.filter;
    if (f === 'c' && s.level !== 0) return false;
    if (/^l\d$/.test(f) && s.level !== +f[1]) return false;
    if (f === 'prep' && !(s.level === 0 || ST.prepared[s.id])) return false;
    if (f === 'rit' && !s.ritual) return false;
    if (f === 'conc' && !s.conc) return false;
    if (ui.q) { var q = ui.q.toLowerCase(); if ((s.name + ' ' + s.school + ' ' + s.text).toLowerCase().indexOf(q) < 0) return false; }
    return true;
  }
  function flavorFor(sp) { return sp.verbal || sp.gestisch ? sp : null; }
  function rollLabel(sp, r, castLvl) {
    if (r.kind === 'attack') return 'Zauberangriff ' + sg(spellAtk());
    if (r.kind === 'dmg') { var f = spellDice(sp, r, castLvl), b = r.bonus ? dmgBonus() : 0; if (r.mod) b += spellMod(); return r.label + ': ' + f.replace(/d/g, 'W') + (b ? sg(b) : '') + ' ' + r.type; }
    if (r.kind === 'heal') return r.label + ': ' + D.addDice(r.dice, r.up, Math.max(0, castLvl - sp.level)).replace(/d/g, 'W') + (r.mod === false ? '' : '+' + spellMod());
    if (r.kind === 'sum') return r.label + ': ' + D.addDice(r.dice, r.up, Math.max(0, castLvl - sp.level)).replace(/d/g, 'W');
    if (r.kind === 'darts') return 'Pfeile: ' + (3 + Math.max(0, castLvl - 1)) + ' × ' + r.per.replace(/d/g, 'W') + (r.bonus && dmgBonus() ? '+' + dmgBonus() : '');
    return '';
  }
  function spellCard(sp) {
    var open = ui.open === sp.id, prepared = sp.level === 0 || ST.prepared[sp.id];
    var head = h('div', { style: 'display:flex;align-items:center' }, [
      h('button', { class: 'spell-h', 'aria-expanded': String(open), onclick: function () { ui.open = open ? null : sp.id; render(); } }, [
        h('span', { class: 'nm' }, [sp.name, h('span', { class: 'sub', text: sp.school + ', ' + String(sp.time).split(',')[0] + ', ' + sp.range })]),
        spellAct(sp) === 'bonus' ? h('span', { class: 'badge p', text: 'Bonusaktion' }) : spellAct(sp) === 'reaktion' ? h('span', { class: 'badge p', text: 'Reaktion' }) : null,
        sp.conc ? h('span', { class: 'badge k', text: 'Konzentration' }) : null,
        sp.ritual ? h('span', { class: 'badge r', text: 'Ritual' }) : null,
        sp.source ? h('span', { class: 'badge', text: sp.source }) : null
      ]),
      sp.level > 0 ? h('label', { class: 'prep', title: 'Vorbereitet' }, [h('input', { type: 'checkbox', checked: !!ST.prepared[sp.id], 'aria-label': sp.name + ' vorbereitet', onchange: function (e) { ST.prepared[sp.id] = e.target.checked; save(); render(); } })]) : null
    ]);
    var card = h('article', { class: 'spell' }, [head]);
    if (!open) return card;
    var castLvl = ui.castLvl[sp.id] || sp.level;
    var maxL = maxSlotLevel();
    var pick = [];
    if (sp.level > 0) for (var l = sp.level; l <= maxL; l++) (function (l) {
      pick.push(h('button', { 'aria-pressed': String(castLvl === l), disabled: slotsLeft(l) < 1, text: 'Grad ' + l + ' (' + slotsLeft(l) + ')', onclick: function () { ui.castLvl[sp.id] = l; render(); } }));
    })(l);
    if (sp.level > 0 && slotsLeft(castLvl) < 1) { var alt = []; for (var q = sp.level; q <= maxL; q++) if (slotsLeft(q) > 0) { alt.push(q); } castLvl = alt.length ? alt[0] : castLvl; }
    var canCast = sp.level === 0 || slotsLeft(castLvl) > 0;
    var facts = h('div', { class: 'facts' }, [
      h('div', {}, [h('span', { text: 'Grad: ' }), sp.level === 0 ? 'Zaubertrick' : String(sp.level)]),
      h('div', {}, [h('span', { text: 'Schule: ' }), sp.school]),
      h('div', {}, [h('span', { text: 'Zeitaufwand: ' }), sp.time]),
      h('div', {}, [h('span', { text: 'Reichweite: ' }), sp.range]),
      h('div', {}, [h('span', { text: 'Wirkungsdauer: ' }), sp.duration]),
      h('div', {}, [h('span', { text: 'Komponenten: ' }), sp.comp]),
      sp.classes ? h('div', {}, [h('span', { text: 'Klassen: ' }), sp.classes]) : null,
      h('div', {}, [h('span', { text: 'Ritual: ' }), sp.ritual ? 'Ja' : 'Nein'])
    ]);
    var paras = sp.text.split('\n\n').map(function (t) { return h('p', { text: t }); });
    var fl = flavorFor(sp);
    var sheet = h('div', { class: 'sheet' }, [facts].concat(paras, [
      sp.higher ? h('p', { class: 'hr' }, [h('b', { text: sp.level === 0 ? 'Skalierung: ' : 'Auf höheren Graden: ' }), sp.higher]) : null,
      fl ? h('div', { class: 'words' }, [h('div', {}, [h('b', { text: 'Wirkwort: ' }), fl.verbal]), h('div', {}, [h('b', { text: 'Geste: ' }), fl.gestisch])]) : null,
      sp.house ? h('div', { class: 'house' }, [h('b', { text: 'Hausregel oder Hinweis: ' }), sp.house]) : null
    ]));
    var actions = h('div', { class: 'casting' }, [
      sp.level > 0 ? h('div', { class: 'lvlpick', role: 'group', 'aria-label': 'Zauberplatz wählen' }, pick) : null,
      h('button', { class: 'btn spark', disabled: !canCast, text: sp.level === 0 ? 'Wirken' : 'Wirken mit Grad ' + castLvl, onclick: function () { castSpell(sp, castLvl, false); } }),
      sp.ritual ? h('button', { class: 'btn brass', text: 'Als Ritual wirken', title: 'Kein Zauberplatz, 10 Minuten länger', onclick: function () { castSpell(sp, sp.level, true); } }) : null,
      sp.level > 0 && slotsLeft(castLvl) < 1 ? h('span', { class: 'muted small', text: 'Kein Platz übrig.' }) : null,
      sp.level > 0 && !prepared ? h('span', { class: 'muted small', text: 'Nicht vorbereitet' }) : null
    ]);
    var btns = [];
    var hasDmg = sp.roll.some(function (r) { return r.kind === 'dmg' || r.kind === 'darts'; });
    sp.roll.forEach(function (r) {
      if (r.kind === 'save') { btns.push(h('span', { class: 'save-info', text: 'Ziele: Rettungswurf ' + abilShort(r.abil) + ' gegen SG ' + spellDC() + (halfSave(sp, r) ? ', Erfolg halbiert den Schaden' : '') })); return; }
      btns.push(h('button', { class: 'btn sm', text: rollLabel(sp, r, castLvl), onclick: function () { dice(sp.name, function () { return spellRollPills(sp, r, sp.level === 0 ? 0 : castLvl); }, function (p) { showRoll(sp.name, r.label || 'Wurf', p); render(); }); } }));
    });
    var rolls = btns.length ? h('div', { class: 'rollbtns' }, btns.concat(hasDmg ? [h('label', { class: 'crit' }, [h('input', { type: 'checkbox', checked: ui.crit, onchange: function (e) { ui.crit = e.target.checked; } }), 'Kritisch (Würfel verdoppelt)'])] : [])) : null;
    card.appendChild(h('div', { class: 'spell-b' }, [sheet, actions, rolls]));
    return card;
  }
  function renderSpells(root) {
    if (ST.turn) root.appendChild(h('section', { class: 'panel', style: 'margin-bottom:12px' }, [turnBar()]));
    var left = LV.filter(function (l) { return CHAR.slotsMax[l] > 0; });
    var pm = prepMax(), pc = prepCount();
    root.appendChild(h('section', { class: 'panel', 'aria-label': 'Zauberplätze' }, [
      h('div', { class: 'btnrow', style: 'justify-content:space-between;margin-bottom:10px' }, [
        h('h2', { style: 'margin:0', text: 'Zauberplätze' }),
        h('div', { class: 'btnrow' }, [
          h('span', { class: 'badge' + (pc > pm ? ' k' : ' p'), style: pc > pm ? 'color:var(--danger);border-color:var(--danger)' : '', text: 'Vorbereitet ' + pc + ' von ' + pm }),
          spellItemMax() ? h('button', { class: 'chip', 'aria-pressed': String(spellItemOn()), text: spellItemName() + ' in der Hand: ' + (spellItemOn() ? 'Ja' : 'Nein'), onclick: toggleSpellItem }) : null,
          CHAR.traits.arcaneRecovery ? h('button', { class: 'btn sm', disabled: ST.recoveryUsed, text: ST.recoveryUsed ? 'Erholung benutzt' : 'Arkane Erholung', onclick: recoveryModal }) : null
        ])
      ]),
      h('div', { class: 'slots' }, left.map(function (l) {
        return h('div', { class: 'slot-row' }, [h('span', { class: 'nm', text: 'Grad ' + l }), gems(l), h('span', { class: 'cnt', text: slotsLeft(l) + '/' + CHAR.slotsMax[l] })]);
      })),
      h('p', { class: 'muted small', style: 'margin:10px 0 0', text: 'Tippe auf einen Edelstein, um einen Platz zu verbrauchen oder zurückzuholen. Setze bei deinen Zaubern den Haken für „vorbereitet“.' })
    ]));
    var chips = [['all', 'Alle'], ['c', 'Zaubertricks']].concat(LV.filter(function (l) { return spells().some(function (s) { return s.level === l; }); }).map(function (l) { return ['l' + l, 'Grad ' + l]; }), [['prep', 'Vorbereitet'], ['rit', 'Rituale'], ['conc', 'Konzentration']]);
    root.appendChild(h('div', { class: 'filters' }, chips.map(function (c) {
      return h('button', { class: 'chip', 'aria-pressed': String(ui.filter === c[0]), text: c[1], onclick: function () { ui.filter = c[0]; render(); } });
    }).concat([h('input', { type: 'text', class: 'search', placeholder: 'Zauber suchen', 'aria-label': 'Zauber suchen', value: ui.q, oninput: function (e) { ui.q = e.target.value; var pos = e.target.selectionStart; renderMainKeepSearch(pos); } })])));
    var any = false;
    [0].concat(LV).forEach(function (l) {
      var list = spells().slice().filter(function (s) { return s.level === l && filterSpell(s); });
      if (!list.length) return; any = true;
      root.appendChild(h('div', { class: 'lvl-h' }, [h('h2', { text: l === 0 ? 'Zaubertricks' : 'Grad ' + l }), h('span', { class: 'muted', text: list.length + (list.length === 1 ? ' Zauber' : ' Zauber') })]));
      list.forEach(function (s) { root.appendChild(spellCard(s)); });
    });
    if (!any) root.appendChild(h('div', { class: 'empty', text: !spells().length ? 'Noch keine Zauber. Lege sie unter „Charakter bearbeiten“, „Zauber“ an.' : 'Kein Zauber passt zu diesem Filter. Setze den Filter auf „Alle“ oder ändere die Suche.' }));
  }
  function renderMainKeepSearch(pos) {
    render(); var s = document.querySelector('.search'); if (s) { s.focus(); try { s.setSelectionRange(pos, pos); } catch (e) { /* egal */ } }
  }

  /* ---------- Tab: Würfel ---------- */
  var freeCount = 1, freeMod = 0, freeFormula = '';
  function renderDice(root) {
    var sides = [[2, 'Münze'], [4, ''], [6, ''], [8, ''], [10, ''], [12, ''], [20, ''], [100, 'Prozent']];
    function stepper(label, get, set, min, max) {
      return h('div', { class: 'stepper' }, [h('span', { class: 'muted', text: label }), h('button', { class: 'btn', 'aria-label': label + ' verringern', text: '−', onclick: function () { set(Math.max(min, get() - 1)); render(); } }), h('b', { text: label === 'Bonus' ? sg(get()) : String(get()) }), h('button', { class: 'btn', 'aria-label': label + ' erhöhen', text: '+', onclick: function () { set(Math.min(max, get() + 1)); render(); } })]);
    }
    var input = h('input', { type: 'text', id: 'formula', value: freeFormula, oninput: function (e) { freeFormula = e.target.value; }, placeholder: 'z. B. 2d6+3 oder 1W20-1', 'aria-label': 'Würfelformel', inputmode: 'text', onkeydown: function (e) { if (e.key === 'Enter') go(); } });
    function go() {
      try {
        var f = input.value.trim(); if (!f) return;
        var p = D.parse(f), only20 = p.dice.length === 1 && p.dice[0].n === 1 && p.dice[0].sides === 20 && p.dice[0].sign > 0;
        if (only20 && ui.mode) showRoll('Eigener Wurf', f, [d20Pill('d20', p.mod)]);
        else showRoll('Eigener Wurf', f, [dicePill(D.format(p), f, 0, false)]);
      } catch (e) { toast(e.message + '. Beispiel: 2d6+3'); }
    }
    root.appendChild(h('section', { class: 'panel' }, [h('h2', { text: 'Wer würfelt?' }), h('div', { class: 'condchips', id: 'whoRolls' }, [[false, 'Die App'], [true, 'Ich, mit echten Würfeln']].map(function (o) { return h('button', { class: 'chip', 'aria-pressed': String(!!ST.settings.hand === o[0]), text: o[1], onclick: function () { ST.settings.hand = o[0]; save(); render(); } }); })),
      h('p', { class: 'muted small', style: 'margin:10px 0 0', text: ST.settings.hand ? 'Tippst du auf einen Angriff, Zauber oder Wert, zeigt die App, was du würfeln musst, und du trägst die Augen ein. Die freien Würfel hier unten wirft weiterhin die App.' : 'Mit echten Würfeln zeigt dir die App, was du würfeln musst, und rechnet den Bonus dazu.' })]));
    root.appendChild(h('section', { class: 'panel' }, [
      h('div', { class: 'btnrow', style: 'justify-content:space-between;margin-bottom:12px' }, [h('h2', { style: 'margin:0', text: 'Freie Würfel' }), h('div', { class: 'btnrow' }, [stepper('Anzahl', function () { return freeCount; }, function (v) { freeCount = v; }, 1, 20), stepper('Bonus', function () { return freeMod; }, function (v) { freeMod = v; }, -10, 20)])]),
      h('div', { class: 'grid dice-grid' }, sides.map(function (s) {
        return h('button', { class: 'die', onclick: function () {
          var f = freeCount + 'd' + s[0], extra = freeMod;
          if (s[0] === 20 && freeCount === 1) showRoll('1W20', extra ? sg(extra) : '', [d20Pill('d20', extra)]);
          else showRoll(freeCount + 'W' + s[0], extra ? sg(extra) : '', [dicePill(freeCount + 'W' + s[0], f, extra, false)]);
        } }, [h('b', { text: 'W' + s[0] }), h('span', { text: s[1] || ' ' })]);
      })),
      h('div', { class: 'btnrow', style: 'margin-top:16px' }, [h('div', { style: 'flex:1 1 240px' }, [input]), h('button', { class: 'btn brass', text: 'Würfeln', onclick: go })])
    ]));
    root.appendChild(h('section', { class: 'panel' }, [h('h2', { text: 'Zuletzt gewürfelt' }), ui.history.length ? h('ul', { class: 'hist' }, ui.history.slice(0, 12).map(function (e) {
      return h('li', {}, [h('div', {}, [h('b', { text: e.title }), ' ', h('span', { class: 'muted', text: e.sub }), h('div', { class: 'small muted', text: e.pills.map(function (p) { return p.label + ' ' + p.value + (p.detail && p.tone !== 'info' ? ' [' + p.detail + ']' : ''); }).join('; ') })]), h('span', { class: 't', text: e.ts.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) })]);
    })) : h('div', { class: 'empty', text: 'Noch keine Würfe. Tippe auf einen Würfel oder gib oben eine Formel ein.' })]));
  }

  /* ---------- Tab: Merkmale ---------- */
  var MI_KLASSEN = { 'Barde': 'CHA', 'Druide': 'WIS', 'Kleriker': 'WIS', 'Magier': 'INT', 'Hexenmeister': 'CHA', 'Zauberer': 'CHA' };
  function miPanel() {
    var mi = ST.mi, abil = MI_KLASSEN[mi.klass] || null;
    var sel = h('select', { 'aria-label': 'Klasse', onchange: function (e) { mi.klass = e.target.value; save(); render(); } },
      [''].concat(Object.keys(MI_KLASSEN)).map(function (k) { return h('option', { value: k, selected: k === mi.klass, text: k || 'Klasse wählen' }); }));
    function field(label, key, i) {
      var arr = key === 'cantrips';
      return h('label', { class: 'mi-f' }, [h('span', { class: 'muted small', text: label }), h('input', { type: 'text', value: arr ? mi.cantrips[i] : mi[key], oninput: function (e) { if (arr) mi.cantrips[i] = e.target.value; else mi[key] = e.target.value; save(); } })]);
    }
    var bonus = abil ? mod(abil) : null;
    var calc = abil ? h('div', { class: 'btnrow', style: 'margin-top:10px' }, [
      h('span', { text: 'Zauberattribut ' + abilShort(abil) + ', SG ' + (8 + pb() + bonus) + ', Angriff ' + sg(pb() + bonus) }),
      h('button', { class: 'btn sm spark', text: 'Zauberangriff würfeln', onclick: function () { rollCheck('Eingeweihter der Magie, Zauberangriff', pb() + bonus, mi.klass); } })
    ]) : h('p', { class: 'muted small', text: 'Wähle die Klasse, dann berechne ich Zauber-SG und Angriff aus dem passenden Attribut.' });
    return h('section', { class: 'panel', style: 'margin-top:10px' }, [
      h('h3', { text: 'Dein Eingeweihter der Magie' }), sel,
      h('div', { class: 'mi-grid' }, [field('Zaubertrick 1', 'cantrips', 0), field('Zaubertrick 2', 'cantrips', 1), field('Zauber 1. Grades', 'spell')]),
      calc,
      h('div', { class: 'btnrow', style: 'margin-top:10px' }, [
        h('span', { text: 'Zauber 1. Grades, 1× pro langer Rast ohne Platz: ' }),
        h('button', { class: 'btn sm ' + (ST.miUsed ? 'ghost' : 'brass'), 'aria-pressed': String(!!ST.miUsed), text: ST.miUsed ? 'Verbraucht' : 'Verfügbar', onclick: function () { ST.miUsed = !ST.miUsed; save(); render(); } })
      ])
    ]);
  }
  function renderFeatures(root) {
    var hasPanel = false;
    PROF.content.features.forEach(function (g) {
      root.appendChild(h('h2', { style: 'margin:18px 0 8px', text: g.group }));
      g.items.forEach(function (it) {
        var kind = { aktion: 'Aktion', bonus: 'Bonusaktion', reaktion: 'Reaktion' }[it.act];
        var d = h('details', { class: 'feat' }, [h('summary', {}, [it.name, kind ? h('span', { class: 'badge p', text: kind, style: 'margin-left:10px' }) : null, it.range ? h('span', { class: 'badge', text: it.range, style: 'margin-left:8px' }) : null, it.slot ? h('span', { class: 'badge', text: 'Zauberplatz', style: 'margin-left:8px' }) : null]), h('div', { class: 'in' }, [it.duration ? h('div', { class: 'muted small', text: 'Wirkungsdauer: ' + it.duration }) : null, it.text, it.fx && it.fx.length ? h('div', { class: 'house', text: (it.fxSwitch ? 'Wirkt, solange auf „Held“ eingeschaltet: ' : 'Wirkt immer: ') + it.fx.map(window.WIZ_fxText).join('; ') }) : null, it.house ? h('div', { class: 'house', text: it.house }) : null, it.action === 'recovery' && CHAR.traits.arcaneRecovery ? h('div', { style: 'margin-top:10px' }, [h('button', { class: 'btn sm', text: 'Arkane Erholung', onclick: recoveryModal })]) : null])]);
        root.appendChild(d);
        if (it.action === 'mi' && CHAR.traits.magicInitiate) { root.appendChild(miPanel()); hasPanel = true; }
      });
    });
    if (CHAR.traits.magicInitiate && !hasPanel) root.appendChild(miPanel());
    if (!PROF.content.features.length && !CHAR.traits.magicInitiate) root.appendChild(h('div', { class: 'empty', text: 'Noch keine Merkmale. Lege sie unter „Charakter bearbeiten“, „Merkmale“ an.' }));
  }

  /* ---------- Tab: Charakter ---------- */
  var C_SUBS = [['person', 'Persönliches'], ['wesen', 'Persönlichkeit'], ['aussehen', 'Aussehen'], ['story', 'Geschichte'], ['allies', 'Verbündete'], ['ubung', 'Übung und Sprachen'], ['sprung', 'Sprung']];
  function bioInput(label, key) {
    return h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), h('input', { type: 'text', value: CHAR.bio[key] || '', oninput: function (e) { CHAR.bio[key] = e.target.value; save(); } })]);
  }
  /* Auswahlliste mit „Eigene …“ */
  function bioPick(label, key) {
    var opts = window.WIZ_VOR[key], v = CHAR.bio[key] || '', own = !!v && opts.indexOf(v) < 0;
    var inp = h('input', { type: 'text', value: own ? v : '', placeholder: 'Eigene Eingabe', 'aria-label': label + ', eigene Eingabe', oninput: function (e) { CHAR.bio[key] = e.target.value; save(); } }); inp.hidden = !own;
    return h('div', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), h('select', { 'aria-label': label, onchange: function (e) { var s = e.target.value; inp.hidden = s !== '*'; CHAR.bio[key] = s === '*' ? inp.value : s; save(); if (s === '*') inp.focus(); } },
      [['', '–']].concat(opts.map(function (o) { return [o, o]; }), [['*', 'Eigene …']]).map(function (o) { return h('option', { value: o[0], selected: o[0] === (own ? '*' : v), text: o[1] }); })), inp]);
  }
  /* Textfeld mit Vorschlägen, die angehängt werden */
  function bioIdeas(label, key, rows, list) {
    var box = bioArea(label, key, rows), ta = box.querySelector('textarea');
    return h('div', { class: 'ideas' }, [box, h('select', { 'aria-label': 'Vorschlag für ' + label, onchange: function (e) { var s = e.target.value; e.target.value = ''; if (!s) return; ta.value = (ta.value.trim() ? ta.value.replace(/\s+$/, '') + '\n' : '') + s; CHAR.bio[key] = ta.value; save(); } },
      [h('option', { value: '', text: 'Vorschlag einfügen …' })].concat(list.map(function (s) { return h('option', { value: s, text: s }); })))]);
  }
  function bioArea(label, key, rows) {
    return h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), h('textarea', { rows: String(rows || 4), value: CHAR.bio[key] || '', oninput: function (e) { CHAR.bio[key] = e.target.value; save(); } })]);
  }
  function listEditor(arr, placeholder, list) {
    var wrap = h('div', { class: 'listed' });
    arr.forEach(function (v, i) {
      wrap.appendChild(h('div', { class: 'btnrow' }, [
        h('input', { type: 'text', value: v, 'aria-label': placeholder, oninput: function (e) { arr[i] = e.target.value; save(); } }),
        h('button', { class: 'btn sm danger', 'aria-label': 'Eintrag löschen', text: '×', onclick: function () { arr.splice(i, 1); save(); render(); } })
      ]));
    });
    wrap.appendChild(h('div', { class: 'btnrow' }, [list ? h('select', { class: 'addsel', 'aria-label': placeholder + ' aus der Liste', onchange: function (e) { if (e.target.value) { arr.push(e.target.value); save(); render(); } } }, [h('option', { value: '', text: 'Aus der Liste …' })].concat(list.filter(function (x) { return arr.indexOf(x) < 0; }).map(function (x) { return h('option', { value: x, text: x }); }))) : null,
      h('button', { class: 'btn sm', text: list ? 'Eigene Eingabe' : 'Hinzufügen', onclick: function () { arr.push(''); save(); render(); } })]));
    return wrap;
  }
  function mTxt(m) { return (Math.round(m * 100) / 100).toString().replace('.', ',') + ' m'; }
  function heightM(txt) { var t = String(txt || '').toLowerCase().replace(',', '.'), n = parseFloat(t); if (isNaN(n)) return 0; return /cm/.test(t) ? n / 100 : n; }
  function renderCharacter(root) {
    var B = CHAR.bio, sub = ui.cSub || 'person';
    root.appendChild(h('div', { class: 'filters subnav', role: 'tablist' }, C_SUBS.map(function (x) {
      return h('button', { class: 'chip', role: 'tab', 'aria-selected': String(sub === x[0]), 'aria-pressed': String(sub === x[0]), text: x[1], onclick: function () { ui.cSub = x[0]; render(); } });
    })));
    var P = h('section', { class: 'panel' });
    if (sub === 'person') {
      P.appendChild(h('h2', { text: 'Persönliches' }));
      P.appendChild(h('div', { class: 'bgrid' }, [
        h('div', { class: 'bf ro' }, [h('span', { class: 'muted small', text: 'Volk' }), h('b', { text: CHAR.race })]),
        h('div', { class: 'bf ro' }, [h('span', { class: 'muted small', text: 'Klasse und Stufe' }), h('b', { text: window.WIZ_klassText(CHAR) + ', Stufe ' + CHAR.level })]),
        h('div', { class: 'bf ro' }, [h('span', { class: 'muted small', text: 'Hintergrund' }), h('b', { text: CHAR.background })]),
        h('div', { class: 'bf ro' }, [h('span', { class: 'muted small', text: 'Erfahrungspunkte' }), h('b', { text: String(CHAR.xp) })]),
        bioPick('Alter', 'alter'), bioPick('Geschlecht', 'geschlecht'), bioPick('Gesinnung', 'gesinnung'), bioPick('Glaube / Gottheit', 'glaube'),
        bioPick('Größenkategorie', 'groessenkat'), bioPick('Körpergröße', 'groesse'), bioPick('Gewicht', 'gewicht'),
        bioPick('Augenfarbe', 'augen'), bioPick('Haarfarbe', 'haar'), bioPick('Hautfarbe', 'haut')
      ]));
      P.appendChild(h('div', { class: 'btnrow', style: 'margin-top:14px' }, [h('button', { class: 'btn', text: 'Als PDF drucken', onclick: printSheet })]));
    } else if (sub === 'wesen') {
      P.appendChild(h('h2', { text: 'Persönlichkeit' }));
      P.appendChild(bioIdeas('Persönlichkeitsmerkmale', 'trait', 3, window.WIZ_VOR.trait)); P.appendChild(bioIdeas('Ideale', 'ideal', 3, window.WIZ_VOR.ideal));
      P.appendChild(bioIdeas('Bindungen', 'bond', 3, window.WIZ_VOR.bond)); P.appendChild(bioIdeas('Makel', 'flaw', 3, window.WIZ_VOR.flaw));
    } else if (sub === 'aussehen') {
      P.appendChild(h('h2', { text: 'Aussehen' }));
      P.appendChild(h('div', { class: 'portrait-row' }, [B.portrait ? h('img', { src: B.portrait, alt: 'Porträt von ' + CHAR.name, class: 'portrait' }) : h('div', { class: 'imgempty', text: 'Porträt unter „Charakter bearbeiten“, Grundwerte' }), bioArea('Beschreibung', 'aussehen', 9)]));
    } else if (sub === 'story') {
      P.appendChild(h('h2', { text: 'Hintergrundgeschichte' }));
      P.appendChild(bioArea('Geschichte', 'story', 16));
      P.appendChild(bioArea('Hintergrundmerkmale', 'backgroundText', 6));
      P.appendChild(bioIdeas('Talente', 'talents', 3, window.WIZ_SRDDATA.feats.map(function (f) { return f.name; })));
    } else if (sub === 'allies') {
      P.appendChild(h('h2', { text: 'Verbündete und Organisationen' }));
      P.appendChild(h('div', { class: 'portrait-row' }, [B.groupImage ? h('img', { src: B.groupImage, alt: 'Gruppenbild', class: 'portrait' }) : h('div', { class: 'imgempty', text: 'Gruppenbild unter „Charakter bearbeiten“, Grundwerte' }), h('div', {}, [bioInput('Gruppe', 'orga'), h('h3', { style: 'margin:14px 0 6px', text: 'Namen' }), allyEditor(B)])]));
    } else if (sub === 'ubung') {
      P.appendChild(h('h2', { text: 'Übung und Sprachen' }));
      var saves = window.WIZ_ABILITIES.filter(function (a) { return CHAR.saveProf[a.id]; }).map(function (a) { return a.name; });
      var skills = window.WIZ_SKILLS.filter(function (x) { return CHAR.skillProf[x.id]; }).map(function (x) { return x.name + (CHAR.skillProf[x.id] === 2 ? ' (Expertise)' : ''); });
      P.appendChild(h('div', { class: 'bgrid' }, [
        h('div', { class: 'bf ro' }, [h('span', { class: 'muted small', text: 'Rettungswürfe' }), h('b', { text: saves.join(', ') })]),
        h('div', { class: 'bf ro' }, [h('span', { class: 'muted small', text: 'Fertigkeiten' }), h('b', { text: skills.join(', ') })]),
        bioInput('Rüstungen, Zusatz', 'armor')
      ]));
      P.appendChild(h('h3', { style: 'margin:16px 0 6px', text: 'Rüstungsvertrautheit' }));
      P.appendChild(h('div', { class: 'btnrow' }, window.WIZ_ARMOR_CATS.map(function (c) {
        return h('label', { class: 'sw' }, [h('input', { type: 'checkbox', checked: !!CHAR.armorProf[c[0]], onchange: function (e) { CHAR.armorProf[c[0]] = e.target.checked; save(); } }), c[1]]);
      })));
      P.appendChild(h('h3', { style: 'margin:16px 0 6px', text: 'Sprachen' })); P.appendChild(listEditor(B.languages, 'Sprache', window.WIZ_SRDDATA.languages));
      P.appendChild(h('h3', { style: 'margin:16px 0 6px', text: 'Werkzeuge und anderes' })); P.appendChild(listEditor(B.tools, 'Werkzeug', window.WIZ_VOR.werkzeuge));
      P.appendChild(h('h3', { style: 'margin:16px 0 6px', text: 'Waffenübung' })); P.appendChild(listEditor(B.weapons, 'Waffe', window.WIZ_VOR.waffenueb.concat(window.WIZ_WEAPONDB.map(function (w) { return w.name; }))));
    } else if (sub === 'sprung') {
      var str = CHAR.abilities.STR, sm = mod('STR');
      var dex = CHAR.abilities.DEX, dm = mod('DEX'), haus = CHAR.jumpMode !== 'standard';
      var lj = haus ? (str * 0.25 + dex * 0.5) * 0.3 : str * 0.3, hj = Math.max(0, 3 + sm + (haus ? dm : 0)) * 0.3, hM = heightM(B.groesse);
      P.appendChild(h('h2', { text: 'Sprung' }));
      if (stoppedBy().length) P.appendChild(h('div', { class: 'alert warn', text: 'Bewegungsrate 0 (' + stoppedBy().join(', ') + '): Du kannst gerade nicht springen.' }));
      P.appendChild(h('div', { class: 'grid vitals' }, [
        statBtn('Weitsprung mit Anlauf', mTxt(lj)), statBtn('Weitsprung ohne Anlauf', mTxt(lj / 2)),
        statBtn('Hochsprung mit Anlauf', mTxt(hj)), statBtn('Hochsprung ohne Anlauf', mTxt(hj / 2))
      ]));
      P.appendChild(h('ul', { class: 'plain', style: 'margin-top:14px' }, [
        h('li', { text: 'Anlauf: mindestens 3 m Laufstrecke direkt vor dem Sprung. Ohne Anlauf zählt nur die halbe Weite oder Höhe.' }),
        h('li', { text: haus ? 'Weitsprung = (Stärkewert ' + str + ' × 0,25 + Geschicklichkeitswert ' + dex + ' × 0,5) × 0,3 m. Hochsprung = (Stärkemod ' + sg(sm) + ', Geschicklichkeitsmod ' + sg(dm) + ', + 3) × 0,3 m.' : 'Weitsprung = Stärkewert × 0,3 m (Stärke ' + str + '). Hochsprung = (3 ' + (sm < 0 ? '− ' + Math.abs(sm) : '+ ' + sm) + ') × 0,3 m.' }),
        h('li', { text: 'Jeder Meter, den du springst, kostet 1 Meter Bewegung. Beim Hochsprung kannst du zusätzlich die Arme strecken: Reichweite = Sprunghöhe + 1,5-fache Körpergröße' + (hM ? ' (bei ' + mTxt(hM) + ' sind das zusätzlich ' + mTxt(hM * 1.5) + ')' : '') + '.' }),
        h('li', { text: 'Bei schwierigem Gelände oder Hindernissen verlangt der SL einen Stärkewurf (Athletik).' })
      ]));
      P.appendChild(h('div', { class: 'btnrow', style: 'margin-top:12px' }, [h('button', { class: 'btn spark', text: 'Athletik würfeln ' + sg(mod('STR') + (CHAR.skillProf.athletics === 2 ? 2 * pb() : CHAR.skillProf.athletics ? pb() : 0)), onclick: function () { rollCheck('Athletik, Sprung', mod('STR') + (CHAR.skillProf.athletics === 2 ? 2 * pb() : CHAR.skillProf.athletics ? pb() : 0), 'Stärke'); } })]));
      P.appendChild(h('p', { class: 'muted small', text: haus ? 'Weiten nach der Formel eurer Runde, umstellbar unter „Charakter bearbeiten“, „Regeln“. Ohne Anlauf wie bisher die Hälfte.' : 'Berechnung nach den Grundregeln 5e (2014).' }));
    }
    root.appendChild(P);
  }
  function allyEditor(B) {
    var wrap = h('div', { class: 'listed' });
    B.allies.forEach(function (a, i) {
      wrap.appendChild(h('div', { class: 'btnrow' }, [
        h('input', { type: 'text', value: a.name, 'aria-label': 'Name', oninput: function (e) { a.name = e.target.value; save(); } }),
        h('input', { type: 'text', value: a.note, placeholder: 'Notiz', 'aria-label': 'Notiz', oninput: function (e) { a.note = e.target.value; save(); } }),
        h('button', { class: 'btn sm danger', 'aria-label': 'Eintrag löschen', text: '×', onclick: function () { B.allies.splice(i, 1); save(); render(); } })
      ]));
    });
    wrap.appendChild(h('button', { class: 'btn sm', text: 'Hinzufügen', onclick: function () { B.allies.push({ name: '', note: '' }); save(); render(); } }));
    return wrap;
  }

  /* ---------- Druckversion: Werte für js/druck.js ---------- */
  /* Ohne „Spielstand“ zählen Zustände, Schild-Zauber und eingeschaltete Merkmale nicht mit, damit auf dem Papier die Grundwerte stehen */
  function printData(now) {
    var keep = ST; ST = clone(ST);
    if (!now) Object.assign(ST, { conditions: [], exhaustion: 0, shieldSpell: false, mageArmor: false, fxOn: {} });
    try { return printValues(); } finally { ST = keep; }
  }
  function printValues() {
    var B = CHAR.bio, A = window.WIZ_ABILITIES, S = window.WIZ_SKILLS, per = S.filter(function (s) { return s.id === 'perception'; })[0], hasMage = CHAR.traits.mageArmor || hasSpell('Magierrüstung');
    var rest = { lang: 'lange Rast', kurz: 'kurze Rast', kurz1: 'kurze Rast 1, lange alle' }, act = { aktion: 'Aktion', bonus: 'Bonusaktion', reaktion: 'Reaktion' };
    function join(l, s) { return l.filter(Boolean).join(s || ', '); }
    function facts(l) { return l.filter(function (x) { return String(x[1] || '').trim(); }); }
    function kg(n) { return n ? fmtW(n) + ' kg' : ''; }
    /* Boni, die nur unter einer Bedingung gelten */
    function only(keys, label, base, part) {
      return fxList(keys, true).map(function (x) {
        var e = x.e, b = e.how === 'exp' ? base - (part || 0) + 2 * pb() : base + fxVal(e);
        return { on: null, small: true, name: label + ' ' + e.vs + ({ adv: ', Vorteil', dis: ', Nachteil', exp: ', doppelte Übung' }[e.how] || (isDie(x) ? ', ' + window.WIZ_fxDie(e) : '')), v: sg(b) };
      });
    }
    var abil = A.map(function (a) {
      var sv = saveBonus(a.id), m = mod(a.id), rows = [{ on: CHAR.saveProf[a.id] ? 1 : 0, save: true, name: 'Rettungswurf' + fxMark(saveKeys(a.id)), v: sg(sv) }];
      if (fxSum(checkKeys(a.id)) || fxMode(checkKeys(a.id)) || fxDice(checkKeys(a.id)).length) rows.push({ on: null, name: 'Probe' + fxMark(checkKeys(a.id), true), v: sg(m + fxSum(checkKeys(a.id))) });
      if (CHAR.saveAdv[a.id]) rows.push({ on: null, small: true, name: 'Rettung gegen Magie, Vorteil', v: sg(sv) });
      (CHAR.saveVs || []).filter(function (v) { return v.abil === a.id; }).forEach(function (v) { rows.push({ on: null, small: true, name: 'Rettung' + (v.vs ? ' gegen ' + v.vs : '') + ', Vorteil', v: sg(sv) }); });
      rows = rows.concat(only(saveKeys(a.id), 'Rettung', sv, saveProfPart(a.id)), only(checkKeys(a.id), 'Probe', m, 0));
      if (a.id === 'WIS' && CHAR.noSleep) rows.push({ on: null, small: true, name: 'Kein magischer Schlaf', v: '' });
      S.filter(function (x) { return x.abil === a.id; }).forEach(function (x) {
        var b = skillBonus(x); rows.push({ on: +CHAR.skillProf[x.id] || 0, name: x.name + fxMark(skillKeys(x)), v: sg(b) });
        rows = rows.concat(only(['skill:' + x.id], x.name, b, skillProfPart(x)));
        if (CHAR.doubleSkill === x.id) rows.push({ on: null, small: true, name: (CHAR.doubleLabel || 'Besonders') + ', doppelte Übung', v: sg(fxDouble(skillKeys(x)) ? b : b + pb()) });
      });
      return { name: a.name, mod: sg(m), val: CHAR.abilities[a.id], rows: rows };
    });
    var base = parseFloat(String(CHAR.speed || '').replace(',', '.')), mage = '';
    if (hasMage && !mageOn()) { ST.mageArmor = true; mage = 'mit Magierrüstung ' + armor(); ST.mageArmor = false; }
    var L = loadLimits(), w = totalLoad(), mi = ST.mi, miA = CHAR.traits.magicInitiate && MI_KLASSEN[mi.klass];
    var res = charges().map(function (r) { return { name: r.name || 'Ressource', max: r.max, used: usedOf(r), reset: rest[r.reset] || '' }; });
    if (miA && mi.spell) res.push({ name: mi.spell + ' (Eingeweihter)', max: 1, used: ST.miUsed ? 1 : 0, reset: rest.lang });
    if (CHAR.traits.arcaneRecovery) res.push({ name: 'Arkane Erholung', max: 1, used: ST.recoveryUsed ? 1 : 0, reset: rest.lang });
    var feats = PROF.content.features.map(function (g) {
      return { group: g.group, items: g.items.map(function (it) {
        var f = featureDice(it);
        return { name: it.name, text: join([it.text, it.house], '\n'), info: join([act[it.act], it.range, it.duration, +it.uses > 0 ? it.uses + '× (' + (rest[it.reset || 'lang'] || 'von Hand') + ')' : '', it.slot ? 'kostet einen Zauberplatz' : '', f ? deWuerfel(f) + (it.addLevel ? '+' + CHAR.level : '') + (it.heal ? ' Heilung' : it.dtype ? ' ' + it.dtype : '') : '', (it.fx || []).map(window.WIZ_fxText).join('; ')]),
          opts: (it.options || []).map(function (q) { return '• ' + (typeof q === 'string' ? q : join([q.name, q.text], ': ')); }).join('\n') };
      }) };
    }).filter(function (g) { return g.items.length; });
    if (miA) feats.push({ group: 'Eingeweihter der Magie', items: [{ name: mi.klass, text: join([mi.cantrips.filter(Boolean).length ? 'Zaubertricks: ' + join(mi.cantrips) : '', mi.spell ? 'Zauber 1. Grades: ' + mi.spell : '', 'SG ' + (8 + pb() + mod(miA)) + ', Angriff ' + sg(pb() + mod(miA))], '\n') }] });
    var hidden = {}; ST.inv.items.forEach(function (i) { if (i.kit) hidden[i.id] = i; });
    function inv(it, sub) {
      var mk = it.mark && window.WIZ_MARKS.filter(function (m) { return m[0] === it.mark; })[0];
      return { sub: sub, qty: it.qty + (it.unit || '×'), name: it.name, kg: kg(+it.weight || 0), note: join([mk ? mk[1] : '', it.worn ? wearWord(it) : '', it.counts === false ? 'nicht dabei' : '', it.text, (it.fx || []).map(window.WIZ_fxText).join('; ')], '. ') };
    }
    return {
      name: CHAR.name || 'Held', level: CHAR.level, line: join([CHAR.race, window.WIZ_klassText(CHAR), 'Stufe ' + CHAR.level]), line2: join([CHAR.background ? 'Hintergrund ' + CHAR.background : '', +CHAR.xp ? CHAR.xp + ' EP' : '', CHAR.player ? 'Gespielt von ' + CHAR.player : '']),
      portrait: B.portrait, group: B.groupImage, hpMax: CHAR.hpMax, hp: ST.hp, temp: ST.temp, hd: ST.hitDice, hdMax: CHAR.hitDiceMax, hitDie: CHAR.hitDie, death: [ST.death.s, ST.death.f], conds: Object.keys(activeConds()).concat(+ST.exhaustion ? ['Erschöpft Stufe ' + ST.exhaustion] : []),
      vitals: [['Rüstungsklasse', String(armor())], ['Initiative', sg(initBonus())], ['Bewegung', isNaN(base) ? CHAR.speed || '–' : speedText()], ['Übungsbonus', sg(pb())], ['Passive Wahrn.', String(passive(per))], ['Dunkelsicht', CHAR.darkvision || '–']].concat(isCaster() ? [['Zauber-SG', String(spellDC())], ['Zauberangriff', sg(spellAtk())]] : []),
      acNote: join([armorText() || mage ? 'Rüstung: ' + join([armorText(), mage]) : '', fxMark(INITKEYS, true) ? 'Initiative' + fxMark(INITKEYS, true) : '', loadSlow() ? 'Bewegung schon mit −' + loadSlow() + ' m wegen Belastung' : '', isCaster() && spellItem() ? 'Zauberwerte mit ' + spellItemName() + ' ' + sg(spellItem()) : ''], '. '),
      abil: abil,
      weapons: PROF.content.weapons.map(function (x) { return [x.name, sg(weaponAttack(x)), x.dice ? deWuerfel(D.format(weaponDamage(x))) + ' ' + x.type : '–', join([x.range, x.magic ? 'magisch' : '', x.act && x.act !== 'aktion' ? act[x.act] : '', x.note])]; }),
      slots: LV.filter(function (l) { return CHAR.slotsMax[l] > 0; }).map(function (l) { return { l: l, max: +CHAR.slotsMax[l], used: Math.min(+CHAR.slotsMax[l], ST.slotsUsed[l] || 0), pact: CHAR.traits.pactSlots }; }), res: res,
      prof: facts([['Rüstungen', join(window.WIZ_ARMOR_CATS.filter(function (c) { return CHAR.armorProf[c[0]]; }).map(function (c) { return c[1]; }).concat(B.armor || []))], ['Waffen', join(B.weapons)], ['Werkzeuge', join(B.tools)], ['Sprachen', join(B.languages)]]),
      comps: (CHAR.companions || []).map(function (c) { return { name: c.name || 'Begleiter', kind: join([c.kind, c.magic ? 'magisch' : '']), hp: compHp(c), hpMax: c.hpMax, ac: c.ac, speed: c.speed, pp: c.pp, mods: A.map(function (a) { return abilShort(a.id) + ' ' + sg(c.mods[a.id]); }).join('   '), facts: facts([['Empfindlich', c.vuln], ['Resistent', c.resist], ['Immun', c.immun], ['Sprachen', c.langs]].concat(c.marks.map(function (k) { return [k.name, String(k.n)]; }))), rolls: c.rolls.map(function (r) { return [r.name, sg(r.bonus), r.dice ? deWuerfel(r.dice) + ' ' + (r.type || '') + (r.magic ? ', magisch' : '') : '']; }), note: c.note }; }),
      feats: feats,
      magic: isCaster() ? join(['Zauberattribut ' + abilShort(CHAR.spellAbility), 'Zauber-SG ' + spellDC(), 'Zauberangriff ' + sg(spellAtk()), prepMax() ? 'vorbereitet höchstens ' + prepMax() : '']) : '',
      spells: spells().slice().sort(function (a, b) { return a.level - b.level || a.name.localeCompare(b.name, 'de'); }).map(function (s) {
        var roll = s.roll.map(function (r) { return r.kind === 'attack' ? 'Angriff' : r.kind === 'save' ? 'Rettung ' + abilShort(r.abil) + (halfSave(s, r) ? ' (halb)' : '') : rollLabel(s, r, s.level).replace(/^[^:]*: /, ''); });
        return { l: s.level, name: s.name, prep: !s.level || !!ST.prepared[s.id], conc: s.conc, rit: s.ritual, time: String(s.time).split(',')[0], range: s.range, dur: s.duration, roll: join(roll.filter(function (x, i) { return roll.indexOf(x) === i; })),
          facts: join([s.level ? 'Grad ' + s.level : 'Zaubertrick', s.school, s.time, s.range, s.duration, s.comp, s.ritual ? 'Ritual' : ''], '. '), text: s.text, higher: s.higher, house: s.house };
      }),
      coins: COINS.map(function (c) { return [c[1], ST.inv.coins[c[0]] || 0]; }),
      load: join(['Gesamtlast ' + (fmtW(w) || '0') + ' kg' + (coinLoad() ? ' (davon Münzen ' + fmtW(coinLoad()) + ' kg)' : ''), L.belastet ? 'belastet ab ' + fmtW(L.belastet) : '', L.stark ? 'stark belastet ab ' + fmtW(L.stark) : '', L.traglast ? 'Traglast ' + fmtW(L.traglast) : '', L.max ? 'Maximum ' + fmtW(L.max) : '']),
      inv: LOC.map(function (l) {
        var top = ST.inv.items.filter(function (i) { return i.where === l[0] && !(i.parent && hidden[i.parent]); }).sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
        return { name: l[1], items: top.reduce(function (o, i) { return o.concat([inv(i, false)], i.kit ? kids(i).map(function (k) { return inv(k, true); }) : []); }, []) };
      }).filter(function (g) { return g.items.length; }),
      facts: facts([['Alter', B.alter], ['Geschlecht', B.geschlecht], ['Gesinnung', B.gesinnung], ['Glaube', B.glaube], ['Größenkategorie', B.groessenkat], ['Körpergröße', B.groesse], ['Gewicht', B.gewicht], ['Augen', B.augen], ['Haare', B.haar], ['Haut', B.haut], ['Gruppe', B.orga]]),
      story: facts([['Persönlichkeit', B.trait], ['Ideale', B.ideal], ['Bindungen', B.bond], ['Makel', B.flaw], ['Aussehen', B.aussehen], ['Geschichte', B.story], ['Hintergrundmerkmale', B.backgroundText], ['Talente', B.talents], ['Verbündete', B.allies.map(function (a) { return join([a.name, a.note], ': '); }).filter(Boolean).join('\n')]]),
      hasBio: true, notes: ST.notes.map(function (n) { return { title: n.title, body: n.body }; })
    };
  }
  function printSheet() { flush(); window.WizDruck.show({ h: h, modal: modal, toast: toast, data: printData, spells: spells().length > 0 }); }

  /* ---------- Tab: Inventar ---------- */
  var LOC = [['body', 'Am Körper'], ['pack', 'Im Rucksack'], ['misc', 'Sonstiges']];
  var COINS = [['PM', 'Platin', 10], ['GM', 'Gold', 1], ['EM', 'Elektrum', 0.5], ['SM', 'Silber', 0.1], ['KM', 'Kupfer', 0.01]];
  function fmtW(n) { return (Math.round(n * 100) / 100).toString().replace('.', ','); }
  function loadLimits() {
    var str = CHAR.abilities.STR, con = CHAR.abilities.CON, L = CHAR.load || {}, stark = +CHAR.heavyLoad || 0;
    if (L.mode === 'haus') return { belastet: (15 * str + 10 * con) / 2, stark: Math.round((15 * str + 10 * con) / 2 * 105) / 100, traglast: 15 * str, max: 30 * str };
    return { belastet: +L.belastet || 0, stark: stark, traglast: +L.traglast || 0, max: +L.max || 0 };
  }
  /* Auf Wunsch zählen Münzen mit: 100 Stück wiegen 1 kg (50 Stück ein Pfund) */
  function coinLoad() { return ST.settings.coinWeight ? COINS.reduce(function (a, k) { return a + (+ST.inv.coins[k[0]] || 0); }, 0) / 100 : 0; }
  function totalLoad() { return coinLoad() + ST.inv.items.reduce(function (a, it) { return a + (it.counts !== false ? (+it.weight || 0) : 0); }, 0); }
  function loadStatus(w, L) {
    if (L.max && w > L.max) return ['Über dem Maximum', 'over'];
    if (L.stark && w >= L.stark) return ['Stark belastet', 'heavy'];
    if (L.belastet && w >= L.belastet) return ['Belastet', 'warn'];
    if (L.traglast && w > L.traglast) return ['Über der Traglast', 'over'];
    if (L.belastet || L.stark || L.traglast || L.max) return ['Nicht belastet', 'ok'];
    return ['Keine Grenzen eingestellt', 'none'];
  }
  /* Folgen nach Spielerhandbuch 2014, Variante „Belastung“ (10 bzw. 20 Fuß) */
  var LOADFX = { warn: 'Belastet: Bewegungsrate −3 m.', heavy: 'Stark belastet: Bewegungsrate −6 m, dazu Nachteil auf Attributs-, Angriffs- und Rettungswürfe mit Stärke, Geschicklichkeit oder Konstitution.' };
  /* Abzug auf die Bewegungsrate in Metern */
  function loadSlow() {
    var L = loadLimits(), w = totalLoad();
    return L.stark && w >= L.stark ? 6 : L.belastet && w >= L.belastet ? 3 : 0;
  }
  function invCtx() { return ui.inv || (ui.inv = { loc: 'all', q: '', mark: '' }); }
  function renderInventory(root) {
    var INV = ST.inv, L = loadLimits(), W = totalLoad(), stat = loadStatus(W, L), c = invCtx();
    var limits = [L.belastet, L.stark, L.traglast, L.max], scale = Math.max.apply(null, limits.concat([W, 1]));
    function seg(from, to, cls) { return h('i', { class: 'seg ' + cls, style: 'left:' + (from / scale * 100) + '%;width:' + (Math.max(0, to - from) / scale * 100) + '%' }); }
    var warnAt = L.belastet || L.stark || L.max || scale, top = L.max || scale;
    var bar = !limits.some(Boolean) ? null : h('div', { class: 'loadbar', role: 'img', 'aria-label': 'Gesamtlast ' + fmtW(W) }, [
      seg(0, warnAt, 'ok'), L.belastet ? seg(L.belastet, L.stark || top, 'warn') : null, L.stark ? seg(L.stark, top, 'heavy') : null, L.max ? seg(L.max, scale, 'over') : null,
      h('b', { class: 'fill', style: 'width:' + Math.min(100, W / scale * 100) + '%' })
    ]);
    function lim(label, v) { return h('span', {}, [label + ' ', h('b', { text: v ? fmtW(v) : '–' })]); }
    root.appendChild(h('section', { class: 'panel load ' + stat[1] }, [
      h('div', { class: 'btnrow', style: 'justify-content:space-between;align-items:flex-end' }, [
        h('div', {}, [h('span', { class: 'big num', text: fmtW(W) }), h('span', { class: 'muted', text: '  Gesamtlast' })]),
        h('b', { class: 'loadstate', text: stat[0] })
      ]),
      bar,
      loadSlow() ? h('p', { class: 'loadfx', text: LOADFX[loadSlow() === 6 ? 'heavy' : 'warn'] }) : null,
      h('div', { class: 'loadinfo' }, [lim('Belastet ab', L.belastet), lim('Stark belastet ab', L.stark), lim('Traglast', L.traglast), lim('Max. Anheben', L.max)]),
      h('p', { class: 'muted small', style: 'margin:8px 0 0', text: 'Grenzen stellst du unter „Charakter bearbeiten“, „Regeln“ ein. Die Bewegungsrate zieht die App selbst ab, Nachteil stellst du beim Würfeln ein.' })
    ]));

    var coinTotal = COINS.reduce(function (a, k) { return a + (INV.coins[k[0]] || 0) * k[2]; }, 0);
    root.appendChild(h('section', { class: 'panel', style: 'margin-top:16px' }, [
      h('div', { class: 'btnrow', style: 'justify-content:space-between' }, [h('h2', { style: 'margin:0', text: 'Münzen' }), h('span', { class: 'muted', text: 'Wert gesamt: ' + fmtW(coinTotal) + ' GM' })]),
      h('div', { class: 'coins' }, COINS.map(function (k) {
        return h('div', { class: 'coin' }, [
          h('span', { class: 'muted small', text: k[0] + ' ' + k[1] }),
          h('div', { class: 'stepper' }, [
            h('button', { class: 'btn', 'aria-label': k[0] + ' verringern', text: '−', onclick: function () { INV.coins[k[0]] = Math.max(0, (INV.coins[k[0]] || 0) - 1); save(); render(); } }),
            h('input', { type: 'number', inputmode: 'numeric', min: '0', value: String(INV.coins[k[0]] || 0), 'aria-label': k[1] + 'münzen', onchange: function (e) { INV.coins[k[0]] = Math.max(0, parseInt(e.target.value, 10) || 0); save(); render(); } }),
            h('button', { class: 'btn', 'aria-label': k[0] + ' erhöhen', text: '+', onclick: function () { INV.coins[k[0]] = (INV.coins[k[0]] || 0) + 1; save(); render(); } })
          ])
        ]);
      })),
      h('p', { class: 'muted small', style: 'margin:8px 0 0', text: 'Umrechnung: 1 PM = 10 GM, 1 EM = 0,5 GM, 1 SM = 0,1 GM, 1 KM = 0,01 GM.' }),
      h('label', { class: 'sw' }, [h('input', { type: 'checkbox', id: 'coinW', checked: !!ST.settings.coinWeight, onchange: function (e) { ST.settings.coinWeight = e.target.checked; save(); render(); } }), 'Münzen zählen zur Last' + (ST.settings.coinWeight ? ' (' + (fmtW(coinLoad()) || '0') + ' kg)' : ', 100 Stück wiegen 1 kg')])
    ]));

    var chips = [['all', 'Alle']].concat(LOC);
    var search = h('input', { type: 'text', class: 'search', placeholder: 'Gegenstand suchen', 'aria-label': 'Gegenstand suchen', value: c.q, oninput: function (e) {
      c.q = e.target.value; var q = c.q.toLowerCase();
      Array.prototype.forEach.call(document.querySelectorAll('.inv li'), function (li) { li.hidden = !!q && (li.getAttribute('data-n') || '').indexOf(q) < 0; });
    } });
    root.appendChild(h('div', { class: 'btnrow', style: 'justify-content:space-between;margin:18px 0 8px' }, [
      h('h2', { style: 'margin:0', text: 'Gegenstände (' + INV.items.length + ')' }),
      h('div', { class: 'btnrow' }, [h('button', { class: 'btn brass', text: 'Aus Liste wählen', onclick: itemLibrary }),
        h('button', { class: 'btn', text: 'Eigener Gegenstand', onclick: function () { itemModal(null); } })])
    ]));
    root.appendChild(h('div', { class: 'filters' }, chips.map(function (x) {
      return h('button', { class: 'chip', 'aria-pressed': String(c.loc === x[0]), text: x[1], onclick: function () { c.loc = x[0]; render(); } });
    }).concat([search])));
    var sort = ST.settings.invSort || '', used = window.WIZ_MARKS.filter(function (m) { return INV.items.some(function (i) { return i.mark === m[0]; }); });
    if (c.mark && c.mark !== 'any' && !used.some(function (m) { return m[0] === c.mark; })) c.mark = '';
    if (!used.length) c.mark = '';
    function pick(label, val, opts, fn) { return h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), h('select', { 'aria-label': label, onchange: function (e) { fn(e.target.value); } }, opts.map(function (o) { return h('option', { value: o[0], selected: o[0] === val, text: o[1] }); }))]); }
    root.appendChild(h('div', { class: 'invtools' }, [
      pick('Sortieren', sort, [['', 'Wie hinzugefügt'], ['name', 'Alphabetisch'], ['kind', 'Nach Art']], function (v) { ST.settings.invSort = v; save(); render(); }),
      used.length ? pick('Markierung', c.mark, [['', 'Alle Gegenstände'], ['any', 'Alle markierten']].concat(used.map(function (m) { return [m[0], m[1]]; })), function (v) { c.mark = v; render(); }) : null
    ]));

    var shown = 0;
    var unplaced = INV.items.filter(function (i) { return i.where === 'misc'; }).length;
    if (unplaced === INV.items.length && INV.items.length) root.appendChild(h('p', { class: 'muted small', text: 'Alle Gegenstände stehen noch unter „Sonstiges“. Tippe bei einem Gegenstand auf die Ortstaste (Sonst. / Rucksack / Körper), um ihn einzuordnen.' }));

    LOC.forEach(function (lc) {
      if (c.loc !== 'all' && c.loc !== lc[0]) return;
      var list = INV.items.filter(function (i) { return i.where === lc[0] && (!c.mark || (c.mark === 'any' ? i.mark : i.mark === c.mark)); });
      shown += list.length;
      if (sort) list.sort(function (a, b) { return a.name.trim().localeCompare(b.name.trim(), 'de', { sensitivity: 'base', numeric: true }); });
      if (!list.length) { if (c.loc !== 'all') root.appendChild(h('div', { class: 'empty', text: 'Hier liegt noch nichts.' })); return; }
      var sub = list.reduce(function (a, i) { return a + (i.counts !== false ? (+i.weight || 0) : 0); }, 0);
      root.appendChild(h('div', { class: 'btnrow', style: 'justify-content:space-between;margin:14px 0 4px' }, [h('h3', { style: 'margin:0', text: lc[1] }), h('span', { class: 'muted small', text: list.length + ' Einträge, Last ' + fmtW(sub) })]));
      var here = {}, plain = [], groups = {};
      function group(k) { return groups[k] || (groups[k] = []); }
      list.forEach(function (i) { if (i.kit) here[i.id] = true; });
      list.forEach(function (i) {
        if (i.parent && here[i.parent]) return;
        var rows = sort === 'kind' ? group(window.WIZ_itemKind(i)) : plain;
        rows.push(invRow(i));
        if (i.kit) list.forEach(function (x) { if (x.parent === i.id) rows.push(invRow(x, true)); });
      });
      if (sort !== 'kind') root.appendChild(h('ul', { class: 'inv' }, plain));
      else window.WIZ_KINDS.forEach(function (k) { if (groups[k]) root.appendChild(h('div', { class: 'invgroup' }, [h('h4', { text: k }), h('ul', { class: 'inv' }, groups[k])])); });
    });
    if (c.mark && !shown && c.loc === 'all') root.appendChild(h('div', { class: 'empty', text: 'Kein Gegenstand mit dieser Markierung.' }));
  }
  /* Anziehen oder benutzen: schaltet die Wirkungen des Gegenstands ein */
  function isCloth(it) { return /^(Kleidung|Rüstung und Schilde)$/.test(window.WIZ_itemKind(it)); }
  function canWear(it) { return !it.kit && it.qty > 0 && (it.wear || it.worn || (it.fx || []).length > 0 || window.WIZ_itemKind(it) === 'Kleidung'); }
  function wearWord(it) { return isCloth(it) ? (it.worn ? 'angezogen' : 'tippen: anziehen') : it.worn ? 'in Benutzung' : 'tippen: benutzen'; }
  function wearItem(it) { it.worn = !it.worn; if (it.worn) it.where = 'body'; save(); render(); toast(it.name + (it.worn ? (isCloth(it) ? ' angezogen.' : ' in Benutzung.') : (isCloth(it) ? ' ausgezogen.' : ' weggelegt.'))); }
  /* Gleicher Gegenstand schon da? Zuerst am selben Ort, Paketinhalt zuletzt */
  function sameItem(name, where) {
    var n = name.trim().toLowerCase(), all = ST.inv.items.filter(function (x) { return !x.kit && !window.WIZ_PACKS[x.name] && x.name.trim().toLowerCase() === n; });
    return all.sort(function (a, b) { return (a.where === where ? 0 : 1) + (a.parent ? 2 : 0) - (b.where === where ? 0 : 1) - (b.parent ? 2 : 0); })[0];
  }
  function placeName(w) { return LOC.filter(function (l) { return l[0] === w; })[0][1]; }
  function addTo(have, n, kg) {
    var per = have.qty > 0 && have.weight ? have.weight / have.qty : have.per || (kg !== null && n > 0 ? kg / n : 0);
    have.qty += n; if (per) { have.per = per; have.weight = Math.round(per * have.qty * 1000) / 1000; }
    save(); toast(have.name + ' war schon da, Anzahl jetzt ' + have.qty + (have.unit || '') + '.');
  }
  function askSame(have, n, add, own) {
    var m = modal('Schon im Inventar', h('div', {}, [
      h('p', {}, [h('b', { text: have.name }), ' hast du schon: ' + have.qty + (have.unit || '') + ', ' + placeName(have.where) + '.']),
      h('div', { class: 'btnrow' }, [
        h('button', { class: 'btn brass', text: 'Dazuzählen (dann ' + (have.qty + n) + (have.unit || '') + ')', onclick: function () { m.close(); add(); } }),
        h('button', { class: 'btn', text: 'Eigener Eintrag', onclick: function () { m.close(); own(); } }),
        h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })
      ])
    ]), true);
  }
  function kids(it) { return ST.inv.items.filter(function (x) { return x.parent === it.id; }); }
  function invRow(it, sub) {
    var q = invCtx().q.toLowerCase();
    var words = [it.name].concat(it.kit ? kids(it).map(function (x) { return x.name; }) : []).join(' ').toLowerCase();
    var li = h('li', { class: 'item' + (it.mark ? ' marked m-' + it.mark : '') + (it.counts === false ? ' off' : '') + (sub ? ' sub' : '') + (it.kit ? ' kit' : ''), 'data-n': words });
    if (q && words.indexOf(q) < 0) li.hidden = true;
    var mk = window.WIZ_MARKS.filter(function (m) { return m[0] === it.mark; })[0];
    var from = it.parent && !sub ? ST.inv.items.filter(function (x) { return x.id === it.parent; })[0] : null;
    li.appendChild(h('label', { class: 'cnt', title: 'Zählt zur Last. Abwählen, wenn du den Gegenstand nicht bei dir trägst.' }, [h('input', { type: 'checkbox', checked: it.counts !== false, 'aria-label': it.name + ' zählt zur Last', onchange: function (e) { it.counts = e.target.checked; if (it.kit) kids(it).forEach(function (x) { x.counts = it.counts; }); save(); render(); } })]));
    li.appendChild(h('button', { class: 'nm', onclick: function () { itemModal(it); } }, [
      mk ? h('i', { class: 'mk ' + it.mark, title: mk[1], 'aria-label': mk[1], role: 'img', text: mk[2] }) : null,
      h('span', { class: 'itbox' }, [h('span', { class: 'itname', text: it.name }), it.text ? h('span', { class: 'ittext', text: it.text }) : null, (it.fx || []).length ? h('span', { class: 'itfx' + (it.worn ? ' on' : ''), text: it.fx.map(window.WIZ_fxText).join('; ') + (it.worn ? '' : ' (nicht aktiv)') }) : null]),
      from ? h('span', { class: 'muted small', text: 'aus ' + from.name }) : null
    ]));
    if (canWear(it)) li.appendChild(h('button', { class: 'btn sm wearbtn' + (it.worn ? ' on' : ''), 'aria-pressed': String(!!it.worn), text: isCloth(it) ? (it.worn ? 'Angezogen' : 'Anziehen') : it.worn ? 'In Benutzung' : 'Benutzen', onclick: function () { wearItem(it); } }));
    var order = ['misc', 'pack', 'body'], short = { misc: 'Sonst.', pack: 'Rucksack', body: 'Körper' };
    li.appendChild(h('button', { class: 'btn sm ghost locbtn', title: 'Ort wechseln', text: short[it.where] || 'Sonst.', onclick: function () {
      var next = order[(order.indexOf(it.where) + 1) % order.length];
      if (it.kit) kids(it).forEach(function (x) { if (x.where === it.where) x.where = next; });
      it.where = next; if (next !== 'body') it.worn = false; save(); render();
    } }));
    function setQty(n) {
      n = Math.max(0, n);
      if (it.qty > 0 && it.weight) it.per = it.weight / it.qty;
      if (it.per) it.weight = Math.round(it.per * n * 1000) / 1000;
      it.qty = n; save(); render();
    }
    if (!it.kit && window.WIZ_PACKS[it.name]) li.appendChild(h('button', { class: 'btn sm brass', text: 'Auspacken', onclick: function () {
      var eds = it.ed && window.WIZ_PACKS[it.name][it.ed] ? [it.ed] : Object.keys(window.WIZ_PACKS[it.name]).sort(), m;
      function go(ed) { window.WIZ_unpack(it, ed, ST.inv.items); save(); if (m) m.close(); render(); }
      if (eds.length === 1) return go(eds[0]);
      m = modal(it.name + ' auspacken', h('div', {}, eds.map(function (ed) { return h('div', {}, [h('p', { class: 'small', text: window.WIZ_packLines(it.name, ed)[0] }), h('button', { class: 'btn brass', text: 'Regeln ' + ed, onclick: function () { go(ed); } })]); })));
    } }));
    if (it.kit) return li;
    li.appendChild(h('div', { class: 'stepper sm' }, [
      h('button', { class: 'btn sm', 'aria-label': it.name + ' weniger', text: '−', onclick: function () { setQty(it.qty - 1); } }),
      h('b', { text: it.qty + (it.unit || '') }),
      h('button', { class: 'btn sm', 'aria-label': it.name + ' mehr', text: '+', onclick: function () { setQty(it.qty + 1); } })
    ]));
    li.appendChild(h('span', { class: 'w num', title: 'Gesamtgewicht der Zeile', text: it.weight === null || it.weight === undefined ? '–' : fmtW(it.weight) }));
    return li;
  }
  function itemLibrary() {
    var f = { q: '', cat: '', ed: '' }, list = h('ul', { class: 'rows' }), m;
    var all = window.WIZ_merge(window.WIZ_ITEMDB, window.WIZ_ITEMDB14, function (i) { return i.n + '|' + i.kg; });
    var where = invCtx().loc === 'all' ? 'pack' : invCtx().loc;
    var cats = []; all.forEach(function (i) { if (cats.indexOf(i.cat) < 0) cats.push(i.cat); });
    function draw() {
      list.innerHTML = '';
      all.filter(function (i) { return (!f.ed || i.ed === f.ed || i.ed === 'beide') && (!f.q || i.n.toLowerCase().indexOf(f.q) >= 0) && (!f.cat || i.cat === f.cat); }).sort(function (a, b) { return a.n.localeCompare(b.n, 'de'); }).forEach(function (i) {
        list.appendChild(h('li', { class: 'prow' }, [h('span', { class: 'libname' }, [h('b', { text: i.n }), h('span', { class: 'muted small', text: i.cat + ', ' + (i.kg === null ? 'ohne Gewichtsangabe' : fmtW(i.kg) + ' kg') + (i.ed === 'beide' ? '' : ', Regeln ' + i.ed) })].concat(window.WIZ_packLines(i.n, i.ed).map(function (t) { return h('span', { class: 'small packline', text: t }); }))),
          h('button', { class: 'btn sm brass', text: 'Hinzufügen', onclick: function (e) {
            var btn = e.target, have = window.WIZ_PACKS[i.n] ? null : sameItem(i.n, where);
            function own() {
              var rec = { id: 'i' + Date.now() + Math.floor(Math.random() * 1000), name: i.n, qty: 1, unit: '', weight: i.kg, where: where, counts: true, mark: '', ed: i.ed };
              ST.inv.items.unshift(rec);
              if (window.WIZ_PACKS[i.n]) window.WIZ_unpack(rec, window.WIZ_packEd(i.n, i.ed), ST.inv.items);
              save(); btn.textContent = 'Noch eins'; toast(i.n + ' hinzugefügt.');
            }
            function add() { addTo(have, 1, i.kg); btn.textContent = 'Noch eins'; }
            if (!have) own(); else if (have.where === where && !have.parent) add(); else askSame(have, 1, add, own);
          } })]));
      });
    }
    var sel = h('select', { 'aria-label': 'Art', onchange: function (e) { f.cat = e.target.value; draw(); } }, [['', 'alle']].concat(cats.map(function (c) { return [c, c]; })).map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
    var to = h('select', { 'aria-label': 'Ablegen in', onchange: function (e) { where = e.target.value; } }, LOC.map(function (l) { return h('option', { value: l[0], selected: l[0] === where, text: l[1] }); }));
    function bf(label, el) { return h('label', { class: 'bf' }, [h('span', { class: 'muted small', text: label }), el]); }
    m = modal('Gegenstandsliste', h('div', {}, [
      h('div', { class: 'bgrid' }, [bf('Suche', h('input', { type: 'text', 'aria-label': 'Suche', oninput: function (e) { f.q = e.target.value.toLowerCase(); draw(); } })), bf('Art', sel), bf('Regelstand', h('select', { 'aria-label': 'Regelstand', onchange: function (e) { f.ed = e.target.value; draw(); } }, [['', 'beide'], ['2024', '2024'], ['2014', '2014']].map(function (o) { return h('option', { value: o[0], text: o[1] }); }))), bf('Ablegen in', to)]),
      list,
      h('div', { class: 'libfoot' }, [h('p', { class: 'muted small', text: 'SRD 5.1 (2014) und 5.2.1 (2024) von Wizards of the Coast LLC, CC BY 4.0.' }), h('button', { class: 'btn brass', text: 'Fertig', onclick: function () { m.close(); render(); } })])
    ]), true);
    draw();
  }
  function itemModal(it) {
    var isNew = !it, d = it ? { name: it.name, qty: it.qty, unit: it.unit || '', weight: it.weight, where: it.where, counts: it.counts !== false } : { name: '', qty: 1, unit: '', weight: null, where: invCtx().loc === 'all' ? 'misc' : invCtx().loc, counts: true };
    var name = h('input', { type: 'text', value: d.name, 'aria-label': 'Name', style: 'width:100%' });
    var qty = h('input', { type: 'number', inputmode: 'numeric', min: '0', value: String(d.qty), 'aria-label': 'Anzahl' });
    var unit = h('input', { type: 'text', value: d.unit, placeholder: 'z. B. m', 'aria-label': 'Einheit', style: 'width:80px' });
    var wt = h('input', { type: 'text', inputmode: 'decimal', value: d.weight === null || d.weight === undefined ? '' : String(d.weight).replace('.', ','), placeholder: 'leer = keine Angabe', 'aria-label': 'Gesamtgewicht' });
    var loc = h('select', { 'aria-label': 'Ort' }, LOC.map(function (l) { return h('option', { value: l[0], selected: l[0] === d.where, text: l[1] }); }));
    var mark = it ? it.mark || '' : '', marks = h('div', { class: 'fxchips', role: 'group', 'aria-label': 'Markierung' });
    function drawMarks() {
      marks.innerHTML = '';
      [['', 'Keine', '']].concat(window.WIZ_MARKS).forEach(function (k) {
        marks.appendChild(h('button', { class: 'chip', 'aria-pressed': String(mark === k[0]), 'data-mark': k[0], onclick: function () { mark = k[0]; drawMarks(); } }, [k[0] ? h('i', { class: 'mk ' + k[0], text: k[2] }) : null, k[1]]));
      });
    }
    drawMarks();
    var auto = window.WIZ_itemKind({ name: d.name, kit: it && it.kit });
    var kind = h('select', { 'aria-label': 'Art' }, [['', d.name ? 'Automatisch (' + auto + ')' : 'Automatisch']].concat(window.WIZ_KINDS.map(function (k) { return [k, k]; })).map(function (o) { return h('option', { value: o[0], selected: o[0] === ((it && it.kind) || ''), text: o[1] }); }));
    var draft = { fx: JSON.parse(JSON.stringify((it && it.fx) || [])) }, fxBox = h('div');
    function drawFx() { fxBox.innerHTML = ''; fxBox.appendChild(CONFIG.itemFx(draft, drawFx)); }
    drawFx();
    var desc = h('textarea', { rows: '3', 'aria-label': 'Beschreibung', placeholder: 'Was ist es, was kann es?' }); desc.value = (it && it.text) || '';
    var wear = h('input', { type: 'checkbox', checked: !!(it && it.wear) });
    function shut() { CONFIG.endItemFx(); m.close(); }
    var m = modal(isNew ? 'Neuer Gegenstand' : 'Gegenstand bearbeiten', h('div', { class: 'itemform' }, [
      h('label', {}, [h('span', { class: 'muted small', text: 'Name' }), name]),
      h('div', { class: 'btnrow' }, [h('label', {}, [h('span', { class: 'muted small', text: 'Anzahl' }), qty]), h('label', {}, [h('span', { class: 'muted small', text: 'Einheit' }), unit]), h('label', {}, [h('span', { class: 'muted small', text: 'Gesamtgewicht der Zeile' }), wt])]),
      h('div', { class: 'btnrow' }, [h('label', {}, [h('span', { class: 'muted small', text: 'Ort' }), loc]), h('label', {}, [h('span', { class: 'muted small', text: 'Art' }), kind])]),
      h('div', { style: 'margin-top:10px' }, [h('span', { class: 'muted small', text: 'Markierung' }), marks]),
      it && it.kit ? null : h('label', {}, [h('span', { class: 'muted small', text: 'Beschreibung' }), desc]),
      it && it.kit ? null : h('div', { class: 'slotcheck wearcheck' }, [h('label', { class: 'sw' }, [wear, 'Knopf zum Anziehen oder Benutzen zeigen'])]),
      it && it.kit ? null : fxBox,
      h('div', { class: 'btnrow', style: 'margin-top:14px' }, [
        h('button', { class: 'btn brass', text: 'Speichern', onclick: function () {
          var nm = name.value.trim(); if (!nm) { toast('Gib dem Gegenstand einen Namen.'); return; }
          var w = wt.value.trim() === '' ? null : parseFloat(wt.value.replace(',', '.'));
          if (w !== null && isNaN(w)) { toast('Gewicht als Zahl eingeben, z. B. 2,5.'); return; }
          var rec = { name: nm, qty: Math.max(0, parseInt(qty.value, 10) || 0), unit: unit.value.trim(), weight: w, where: loc.value, mark: mark, kind: kind.value, text: desc.value.trim(), wear: wear.checked, fx: draft.fx.filter(function (e) { return e.on.length; }) };
          function own() { ST.inv.items.unshift(Object.assign({ id: 'i' + Date.now(), counts: true }, rec)); save(); shut(); render(); }
          if (isNew) {
            var have = window.WIZ_PACKS[nm] ? null : sameItem(nm, rec.where);
            if (have) askSame(have, rec.qty, function () { addTo(have, rec.qty, rec.weight); shut(); render(); }, own); else own();
            return;
          }
          if (it.weight !== rec.weight || it.qty !== rec.qty) delete it.per;
          Object.assign(it, rec); if (rec.where !== 'body') it.worn = false;
          save(); shut(); render();
        } }),
        h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { shut(); } }),
        isNew ? null : h('button', { class: 'btn danger', text: it && it.kit ? 'Mit Inhalt löschen' : 'Löschen', onclick: function () { ST.inv.items = ST.inv.items.filter(function (x) { return x !== it && !(it.kit && x.parent === it.id); }); save(); shut(); render(); toast('„' + it.name + '“ gelöscht.'); } })
      ])
    ]), true);
  }

  /* ---------- Tab: Notizen ---------- */
  function renderNotes(root) {
    root.appendChild(h('div', { class: 'btnrow', style: 'justify-content:space-between;margin-bottom:12px' }, [
      h('h2', { style: 'margin:0', text: 'Session-Notizen' }),
      h('button', { class: 'btn brass', text: 'Neue Notiz', onclick: function () {
        ST.notes.unshift({ id: 'n' + Date.now(), title: 'Neue Session', body: '', ts: new Date().toISOString() }); save(); render();
      } })
    ]));
    if (!ST.notes.length) root.appendChild(h('div', { class: 'empty', text: 'Noch keine Notizen. Lege mit „Neue Notiz“ deine erste Session an. Handschrift bleibt in Goodnotes, hier stehen getippte Notizen.' }));
    ST.notes.forEach(function (n) {
      root.appendChild(h('section', { class: 'panel note' }, [
        h('input', { type: 'text', value: n.title, 'aria-label': 'Titel', oninput: function (e) { n.title = e.target.value; save(); } }),
        h('textarea', { 'aria-label': 'Notiz', value: n.body, placeholder: 'Was ist passiert? Namen, Orte, offene Fragen', oninput: function (e) { n.body = e.target.value; save(); } }),
        h('div', { class: 'btnrow', style: 'justify-content:space-between;margin-top:8px' }, [
          h('span', { class: 'muted small', text: 'Angelegt am ' + new Date(n.ts).toLocaleDateString('de-DE') }),
          h('button', { class: 'btn sm danger', text: 'Löschen', onclick: function () {
            var m = modal('Notiz löschen?', h('div', {}, [h('p', { text: '„' + n.title + '“ wird gelöscht. Das lässt sich nicht rückgängig machen.' }), h('div', { class: 'btnrow' }, [h('button', { class: 'btn danger', text: 'Löschen', onclick: function () { ST.notes = ST.notes.filter(function (x) { return x !== n; }); m.close(); save(); render(); } }), h('button', { class: 'btn ghost', text: 'Abbrechen', onclick: function () { m.close(); } })])]));
          } })
        ])
      ]));
    });
  }

  /* ---------- Hauptdarstellung ---------- */
  function render() {
    var y = window.scrollY;
    renderHead();
    var root = h('div'); var main = $('main'); main.innerHTML = '';
    if (!PROF) { CONFIG.startScreen(root); main.appendChild(root); deathSync(); return; }
    ({ held: renderHeld, charakter: renderCharacter, zauber: renderSpells, wuerfel: renderDice, merkmale: renderFeatures, inventar: renderInventory, notizen: renderNotes, profil: CONFIG.render })[ui.tab](root);
    if (ui.tab === 'profil') root.appendChild(aboutPanel());
    main.appendChild(root);
    window.scrollTo(0, y); miniSync(); document.body.classList.toggle('watching', !!ST.observe && ui.tab !== 'profil'); deathSync();
    if (ui.flashLvl) { var fl = ui.flashLvl; setTimeout(function () { if (ui.flashLvl === fl) ui.flashLvl = null; }, 700); }
  }

  function init() {
    CONFIG = window.WizConfig({
      h: h, modal: modal, toast: toast, save: save, render: function () { render(); renderTray(); }, head: renderHead,
      profile: function () { return PROF; }, print: printSheet,
      levelFx: function (from, to, sub) { ui.tab = 'held'; render(); renderTray(); window.scrollTo(0, 0); if (fxOn()) window.WizScenes.levelUp(from, to, { sound: ST.settings.sound !== false, sub: sub }); else toast('Stufe ' + to + ' erreicht.'); },
      tab: function (t) { ui.tab = t; render(); renderTray(); window.scrollTo(0, 0); },
      add: function (p) { flush(); if (PROF && PROF.id === p.id) clearTimeout(saveTimer); use(PR.add(p)); refresh(); },
      open: function (id) { flush(); use(PR.open(id)); refresh(); },
      remove: function (id) { flush(); PR.remove(id); if (PROF && PROF.id === id) use(PR.active()); if (!PROF) ui.tab = 'held'; refresh(); }
    });
    window.WizLink.init({ h: h, modal: modal, toast: toast, data: linkData, initiative: linkInit, conditions: linkConds, hitPoints: linkHp, turn: linkTurn, petHp: linkPetHp, pets: linkPets, killed: linkKill, profile: function () { return PROF; }, head: function () { if (PROF && ui.tab !== 'profil') renderHead(); } });
    use(PR.active());
    window.addEventListener('pagehide', flush);
    window.addEventListener('scroll', miniSync, { passive: true });
    window.addEventListener('resize', miniSync);
    ['gesturestart', 'gesturechange'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    refresh();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  window.WizApp = { _state: function () { return { CHAR: CHAR, ST: ST, ui: ui }; }, _show: function (t, s, p) { showRoll(t, s, p); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
