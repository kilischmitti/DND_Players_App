/* Profilverwaltung: mehrere Charaktere, jeder mit eigenen Daten, Inhalten und Spielstand. */
(function () {
  'use strict';
  var INDEX = 'dnd-index', PRE = 'dnd-p-', OLD = 'wizbolt-v1';
  var LV = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function merge(base, over) {
    if (!isObj(over)) return base;
    Object.keys(over).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor') return;
      var v = over[k];
      if (isObj(v) && isObj(base[k])) merge(base[k], v); else if (v !== undefined) base[k] = v;
    });
    return base;
  }
  function newId() { return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function zeroSlots() { var o = {}; LV.forEach(function (l) { o[l] = 0; }); return o; }

  function blankChar() {
    return {
      name: 'Neuer Charakter', player: '', race: '', klass: '', subclass: null, background: '', level: 1, xp: 0, jumpMode: 'haus',
      abilities: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
      saveProf: {}, skillProf: {},
      hpMax: 8, speed: '9 m', baseAC: 10, mageArmorAC: 13, initBonus: 0, hitDie: 8, hitDiceMax: 1, armorType: 'manual', armorMagic: 0, shield: false, shieldMagic: 0, armorProf: {}, saveAdv: {}, companions: null, saveVs: null, noSleep: false, doubleSkill: '', doubleLabel: '', darkvision: '',
      spellAbility: '', spellItemBonus: 0, spellItemName: '', slotsMax: zeroSlots(), prepMax: null, heavyLoad: null,
      load: { mode: 'manuell', belastet: null, traglast: null, max: null },
      traits: { arcaneRecovery: false, mageArmor: false, magicInitiate: false, pactSlots: false, allHitDice: false, reliable: false, jack: false, lucky: false, crit19: false },
      resources: [],
      bio: {
        alter: '', geschlecht: '', gesinnung: '', glaube: '', groessenkat: '', groesse: '', gewicht: '', augen: '', haar: '', haut: '',
        trait: '', ideal: '', bond: '', flaw: '', aussehen: '', story: '', backgroundText: '', talents: '', portrait: '', groupImage: '',
        orga: '', allies: [], languages: [], tools: [], weapons: [], armor: ''
      }
    };
  }
  function blankState() {
    return {
      hp: 8, temp: 0, hitDice: 1, slotsUsed: zeroSlots(), resUsed: {}, death: { s: 0, f: 0 }, lastBackup: null,
      spellItemOn: true, inspiration: false, bonusDice: [], fxOn: {}, compHp: {}, compShut: {}, mageArmor: false, shieldSpell: false, recoveryUsed: false, concentration: null, initiative: null,
      miUsed: false, conditions: [], exhaustion: 0, mi: { klass: '', cantrips: ['', ''], spell: '' }, prepared: {}, notes: [],
      inv: { coins: { PM: 0, GM: 0, EM: 0, SM: 0, KM: 0 }, items: [] },
      settings: { spellDamageBonus: 0, damageBonusOn: false, diceAnim: true, fx: true, hpFx: true, sound: true }
    };
  }

  /* Eingelesene Daten auf eine sichere Form bringen, damit eine fehlerhafte Datei die App nicht blockiert. */
  function goodDice(f) { try { window.WizDice.parse(String(f)); return true; } catch (e) { return false; } }
  function objects(a) { return Array.isArray(a) ? a.filter(isObj) : []; }
  function str(v) { return v === null || v === undefined ? '' : String(v); }
  function normSpell(s) {
    var o = {
      id: str(s.id) || newId(), name: str(s.name) || 'Ohne Namen', level: Math.max(0, Math.min(9, Math.floor(+s.level || 0))),
      school: str(s.school), time: str(s.time), range: str(s.range), duration: str(s.duration), comp: str(s.comp), classes: str(s.classes),
      conc: !!s.conc, ritual: !!s.ritual, text: str(s.text), higher: str(s.higher), house: str(s.house), source: str(s.source),
      verbal: str(s.verbal), gestisch: str(s.gestisch), effect: str(s.effect)
    };
    o.roll = objects(s.roll).filter(function (r) {
      if (r.kind === 'attack' || r.kind === 'save') return true;
      if (r.kind === 'darts') return goodDice(r.per);
      return (r.kind === 'dmg' || r.kind === 'heal' || r.kind === 'sum') && goodDice(r.dice) && (!r.up || goodDice(r.up));
    });
    o.roll.forEach(function (r) { r.label = str(r.label) || 'Wurf'; r.type = str(r.type); if (r.kind === 'save' && !/^(STR|DEX|CON|INT|WIS|CHA)$/.test(r.abil)) r.abil = 'DEX'; });
    return o;
  }
  /* Merkmale, die man so oft wie den Übungsbonus nutzen darf, wachsen mit der Stufe mit */
  function syncPb(p) {
    var n = 2 + Math.floor((p.char.level - 1) / 4);
    p.content.features.forEach(function (g) { g.items.forEach(function (it) { if (it.usesPb) it.uses = n; }); });
  }
  /* Wirkungen von Merkmalen und Gegenständen prüfen */
  function normFx(fx) {
    return objects(fx).map(function (e) {
      /* bis v55 war on ein einzelner Text */
      var on = [].concat(e.on || []).filter(function (o, n, all) { return all.indexOf(o) === n && window.WIZ_FXTARGETS.some(function (t) { return t[0] === o; }); });
      var o = { on: on, how: /^(adv|dis|exp)$/.test(e.how) ? e.how : 'bonus', val: +e.val || 0, from: window.WIZ_FXFROM.some(function (x) { return x[0] === e.from; }) ? e.from : '', vs: str(e.vs) };
      if (o.from === 'dice') { o.dn = Math.max(-20, Math.min(20, Math.round(+e.dn) || 1)); o.ds = window.WIZ_FXDICE.indexOf(+e.ds) >= 0 ? +e.ds : 6; }
      return o;
    }).filter(function (e) { return e.on.length; });
  }
  function normalize(p) {
    var c = merge(blankChar(), p.char), s = merge(blankState(), p.state), k = isObj(p.content) ? p.content : {};
    ['allies', 'languages', 'tools', 'weapons'].forEach(function (f) { if (!Array.isArray(c.bio[f])) c.bio[f] = []; });
    c.bio.allies = objects(c.bio.allies);
    ['portrait', 'groupImage'].forEach(function (f) { if (!/^(data:image\/(jpeg|png|webp);base64,|img\/)/.test(c.bio[f] || '')) c.bio[f] = ''; });
    /* Begleiter; Freds alte Notiz aus Olfines Vorlage (bis v58) wird einmalig zu einem Begleiter */
    if (!Array.isArray(c.companions)) {
      var fred = window.WIZ_FRED, old = c.bio.allies.filter(function (a) { return a.name === 'Fred (Busch)' && /^RK 9, TP 10, Bewegung 6 m\./.test(str(a.note)); })[0];
      c.companions = old ? [JSON.parse(JSON.stringify(fred))] : [];
      if (old && old.note === window.WIZ_FRED_NOTE) c.bio.allies.splice(c.bio.allies.indexOf(old), 1);
    }
    objects(k.features).forEach(function (g) { objects(g.items).forEach(function (it) { it.text = window.WIZ_fixText(it.text); }); });
    /* Wizbolts Dunkelsicht fehlte in der Vorlage (bis v67), einmalig nachtragen */
    if (!c.dvSeen) { if (!c.darkvision && c.race === 'Felsgnom' && /Wizbolt/.test(str(c.name))) c.darkvision = '18 m'; c.dvSeen = true; }
    if (typeof c.subclass !== 'string') window.WIZ_takeSubclass(c, objects(k.features));
    c.companions = objects(c.companions).map(function (x) {
      var m = isObj(x.mods) ? x.mods : {}, o = { id: str(x.id) || newId(), name: str(x.name), kind: str(x.kind), ac: Math.floor(+x.ac) || 10, hpMax: Math.max(1, Math.floor(+x.hpMax) || 1), speed: str(x.speed), pp: Math.floor(+x.pp) || 10, vuln: str(x.vuln), resist: str(x.resist), immun: str(x.immun), magic: !!x.magic, langs: str(x.langs), note: str(x.note), img: /^(data:image\/(jpeg|png|webp);base64,|img\/)/.test(x.img || '') ? x.img : '', mods: {} };
      ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].forEach(function (a) { o.mods[a] = Math.floor(+m[a]) || 0; });
      o.rolls = objects(x.rolls).map(function (r) { return { name: str(r.name), bonus: Math.floor(+r.bonus) || 0, dice: str(r.dice), type: str(r.type), magic: !!r.magic }; });
      o.marks = objects(x.marks).map(function (r) { return { name: str(r.name), n: Math.max(0, Math.floor(+r.n) || 0) }; });
      return o;
    });
    c.attacks = Math.max(0, Math.min(8, Math.floor(+c.attacks) || 0));
    c.level = Math.max(1, Math.min(20, Math.floor(+c.level || 1)));
    c.resources = objects(c.resources);
    /* ältere Schalter in die allgemeinen Einstellungen überführen */
    if (c.traits.gnomeCunning) c.saveAdv = { INT: true, WIS: true, CHA: true };
    if (c.traits.artificerLore) { c.doubleSkill = 'history'; c.doubleLabel = 'Artefakt'; }
    delete c.traits.gnomeCunning; delete c.traits.artificerLore;
    s.notes = objects(s.notes);
    s.bonusDice = objects(s.bonusDice).filter(function (b) { return /^d(4|6|8|10|12)$/.test(b.die); }).map(function (b) { var o = { id: str(b.id) || newId(), die: b.die, keep: !!b.keep }, on = [].concat(b.on || []).filter(function (k) { return /^(atk|save|check)$/.test(k); }); if (on.length && on.length < 3) o.on = on; return o; });
    /* v51 kannte nur einen Inspirationswürfel */
    if (/^d(6|8|10|12)$/.test(s.inspDie)) s.bonusDice.push({ id: newId(), die: s.inspDie, keep: false });
    delete s.inspDie;
    /* Vorteile auf Rettungswürfe: bei älteren Charakteren einmalig aus den Volksmerkmalen ableiten */
    if (!Array.isArray(c.saveVs)) {
      c.saveVs = [];
      objects(k.features).filter(function (g) { return /^(Volk|Spezies): /.test(str(g.group)); }).forEach(function (g) {
        var r = window.WIZ_speciesSaves(str(g.group), objects(g.items).map(function (it) { return [str(it.name), str(it.text)]; }));
        r.vs.forEach(function (v) { if (!c.saveAdv[v.abil]) c.saveVs.push(v); });
        if (r.sleep) c.noSleep = true;
      });
    }
    c.saveVs = objects(c.saveVs).filter(function (v) { return /^(STR|DEX|CON|INT|WIS|CHA)$/.test(v.abil); }).map(function (v) { return { abil: v.abil, vs: str(v.vs) }; });
    if (!isObj(s.inv) || !Array.isArray(s.inv.items)) s.inv = blankState().inv;
    s.inv.items = objects(s.inv.items); s.inv.items.forEach(function (i) { i.name = str(i.name); i.qty = +i.qty || 0; if (!window.WIZ_MARKS.some(function (m) { return m[0] === i.mark; })) i.mark = ''; });
    /* Störs Uniform bekommt ihre Wirkung einmalig, auch bei schon angelegten Charakteren */
    s.inv.items.forEach(function (i) {
      if (i.fx === undefined && i.name === 'Ausgehuniform' && /^Stör/.test(str(c.name))) i.fx = [{ on: ['check:CHA'], how: 'adv' }];
      if (i.fx !== undefined) i.fx = normFx(i.fx);
      i.text = str(i.text); i.worn = !!i.worn; i.wear = !!i.wear;
    });
    if (!s.inv.premarked) { s.inv.items.forEach(function (i) { if (window.WIZ_oldColor(i)) i.mark = 'magic'; else if (!i.mark) i.mark = window.WIZ_autoMark(i, c); }); s.inv.premarked = true; }
    if (!isObj(s.inv.coins)) s.inv.coins = blankState().inv.coins;
    return {
      id: str(p.id) || newId(), char: c, state: s,
      content: {
        spells: objects(k.spells).map(normSpell),
        weapons: objects(k.weapons).map(function (w) {
          var o = merge({ id: newId(), name: '', abil: 'STR', prof: true, addMod: true, act: 'aktion', dice: '1d6', atkBonus: 0, type: 'Wucht', magic: false, uses: 0, reset: 'lang', range: '', note: '' }, w);
          if (o.dice && !goodDice(o.dice)) o.dice = '';
          return o;
        }),
        features: objects(k.features).map(function (g) {
          return { group: str(g.group), items: objects(g.items).map(function (it) {
            if (!it.id) it.id = newId();
            if (it.dice && !goodDice(it.dice)) it.dice = '';
            if (it.upDice && !goodDice(it.upDice)) it.upDice = '';
            if (!Array.isArray(it.options)) it.options = [];
            if (it.fx !== undefined) it.fx = normFx(it.fx);
            return it;
          }) };
        })
      }
    };
  }

  /* Wizbolt als fertiger Charakter (bzw. Ziel der Übernahme des bisherigen Spielstands). */
  function wizbolt() {
    var c = clone(window.WIZ_DEFAULT_CHAR), s = clone(window.WIZ_DEFAULT_STATE), F = window.WIZ_FLAVOR || {};
    c.spellAbility = 'INT';
    c.traits = { arcaneRecovery: true, gnomeCunning: true, artificerLore: true, mageArmor: true, magicInitiate: true };
    c.load = { mode: 'haus' };
    c.bio.portrait = 'img/portrait.jpg'; c.bio.groupImage = 'img/gruppe.jpg';
    c.bio.backgroundText = 'Fertigkeiten: Arkane Kunde, Geschichte\nSprachen: zwei nach Wahl (gewählt: Drakonisch, Elbisch)\nAusrüstung: Flasche mit schwarzer Tinte, Schreibfeder, kleines Messer, Brief eines verstorbenen Kollegen (mit einer Frage, die du noch nicht beantworten konntest), Satz gewöhnlicher Kleidung, Beutel mit 10 GM\nMerkmal Forscher: siehe Merkmale';
    c.bio.talents = 'Scharfer Verstand (Stufe 4)\nEingeweihter der Magie (Herkunft, 2024-Regeln)';
    s.inv = clone(window.WIZ_DEFAULT_INV);
    var spells = clone(window.WIZ_SPELLS);
    spells.forEach(function (sp) {
      var want = sp.name.toLowerCase();
      var key = Object.keys(F).filter(function (x) { x = x.toLowerCase(); return x === want || x === want.replace('person ', 'personen '); })[0];
      if (key) { sp.verbal = F[key].verbal; sp.gestisch = F[key].gestisch; }
    });
    return { id: 'wizbolt', char: c, state: s, content: { spells: spells, weapons: clone(window.WIZ_WEAPONS), features: clone(window.WIZ_FEATURES) } };
  }
  /* Alter Speicherstand oder alte Sicherung (nur char und state) -> Profil */
  function fromOld(o) {
    var p = wizbolt(), oc = o.char || {};
    merge(p.char, oc); merge(p.state, o.state);
    if (!oc.migV) { p.char.hitDiceMax = 5; p.state.hitDice = Math.min(5, (+p.state.hitDice || 0) + 1); }
    var b = p.char.bio;
    if (b.groesse === '100 cm') b.groesse = '1,00 m';
    (b.allies || []).forEach(function (a) { if (a.name === 'Rhaege') a.name = 'Rhaeger'; if (a.name === 'Star') a.name = 'Stor'; });
    if (!p.state.inv) p.state.inv = clone(window.WIZ_DEFAULT_INV);
    return normalize(p);
  }

  function readIndex() {
    try { var i = JSON.parse(localStorage.getItem(INDEX)); if (i && Array.isArray(i.list)) return i; } catch (e) { /* neu anlegen */ }
    return null;
  }
  function writeIndex(i) { localStorage.setItem(INDEX, JSON.stringify(i)); }
  function write(p) {
    localStorage.setItem(PRE + p.id, JSON.stringify(p));
    var i = readIndex() || { active: p.id, list: [] };
    var e = i.list.filter(function (x) { return x.id === p.id; })[0];
    if (!e) i.list.push(e = { id: p.id });
    e.name = p.char.name; writeIndex(i);
  }
  function read(id) {
    try { var o = JSON.parse(localStorage.getItem(PRE + id)); if (!o) return null;
      var p = normalize(o);
      // Einmalig: vorhandenen Wizbolt auf 14 vorbereitbare Zauber setzen
      if (p.char.name === 'Electrognomus Wizbolt' && !p.char.prepMig) {
        if (p.char.prepMax === null || p.char.prepMax === undefined || p.char.prepMax === '') p.char.prepMax = 14;
        p.char.prepMig = 1;
      }
      ['fx', 'sound'].forEach(function (k) { if (p.state.settings && p.state.settings[k] === undefined) p.state.settings[k] = true; });
      return p; } catch (e) { return null; }
  }
  window.WizProfiles = {
    LV: LV, clone: clone, newId: newId, syncPb: syncPb,
    list: function () { var i = readIndex(); return i ? i.list : []; },
    /* Aktives Profil laden. Beim ersten Start wird ein vorhandener Wizbolt-Stand übernommen (der alte Eintrag bleibt liegen). */
    active: function () {
      var i = readIndex();
      if (!i) {
        try {
          var raw = localStorage.getItem(OLD);
          if (raw) { var p = fromOld(JSON.parse(raw)); write(p); return p; }
        } catch (e) { /* nichts zu übernehmen */ }
        return null;
      }
      var id = i.list.some(function (x) { return x.id === i.active; }) ? i.active : (i.list[0] || {}).id;
      return id ? read(id) : null;
    },
    save: write,
    open: function (id) { var p = read(id); if (p) { var i = readIndex(); i.active = id; writeIndex(i); } return p; },
    add: function (p) { write(p); var i = readIndex(); i.active = p.id; writeIndex(i); return p; },
    remove: function (id) {
      var i = readIndex(); if (!i) return;
      i.list = i.list.filter(function (x) { return x.id !== id; });
      if (i.active === id) i.active = (i.list[0] || {}).id || null;
      writeIndex(i); localStorage.removeItem(PRE + id);
    },
    blank: function () { return normalize({ id: newId(), char: blankChar(), state: blankState() }); },
    example: function (id) { var H = window.WIZ_HEROES.filter(function (x) { return x.id === id; })[0], p = normalize(H && H.make ? H.make() : wizbolt()); if (localStorage.getItem(PRE + p.id)) p.id = newId(); return p; },
    copy: function (p) { var c = clone(p); c.id = newId(); c.char.name += ' (Kopie)'; return c; },
    fileText: function (p) { return JSON.stringify({ app: 'dnd-profil', version: 2, exported: new Date().toISOString(), id: p.id, char: p.char, content: p.content, state: p.state }, null, 1); },
    parseFile: function (text) {
      var o = JSON.parse(text);
      if (o && o.app === 'wizbolt' && o.char && o.state) return fromOld(o);
      if (o && o.app === 'dnd-profil' && o.char) return normalize(o);
      throw new Error('Das ist keine Profildatei dieser App.');
    }
  };
})();
