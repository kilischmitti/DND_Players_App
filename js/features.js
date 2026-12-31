/* Regeldaten: Rüstungen, Schadensarten und Vorlagen für Klassenmerkmale.
   Dieses Werk enthält Material aus dem Systemreferenzdokument 5.2.1 („SRD 5.2.1“) von Wizards of the Coast LLC, verfügbar unter https://www.dndbeyond.com/srd.
   Lizenz: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/legalcode.de). Texte gekürzt. */
window.WIZ_ARMOR = [
  { id: 'padded', name: 'Gepolsterte Rüstung', cat: 'light', ac: 11 },
  { id: 'leather', name: 'Lederrüstung', cat: 'light', ac: 11 },
  { id: 'studded', name: 'Beschlagene Lederrüstung', cat: 'light', ac: 12 },
  { id: 'hide', name: 'Fellrüstung', cat: 'medium', ac: 12 },
  { id: 'chainshirt', name: 'Kettenhemd', cat: 'medium', ac: 13 },
  { id: 'scale', name: 'Schuppenpanzer', cat: 'medium', ac: 14 },
  { id: 'breastplate', name: 'Brustplatte', cat: 'medium', ac: 14 },
  { id: 'halfplate', name: 'Plattenpanzer', cat: 'medium', ac: 15 },
  { id: 'ring', name: 'Ringpanzer', cat: 'heavy', ac: 14 },
  { id: 'chainmail', name: 'Kettenpanzer', cat: 'heavy', ac: 16 },
  { id: 'splint', name: 'Schienenpanzer', cat: 'heavy', ac: 17 },
  { id: 'plate', name: 'Ritterrüstung', cat: 'heavy', ac: 18 }
];
window.WIZ_ARMOR_CATS = [['light', 'Leichte'], ['medium', 'Mittlere'], ['heavy', 'Schwere'], ['shield', 'Schilde']];
window.WIZ_DMG_TYPES = ['Wucht', 'Stich', 'Hieb', 'Feuer', 'Kälte', 'Blitz', 'Schall', 'Säure', 'Gift', 'Nekrotisch', 'Gleißend', 'Energie', 'Psychisch'];
/* Reichweite aus dem Regeltext lesen, nur bei eindeutigen Formulierungen, sonst leer */
window.WIZ_rangeGuess = function (text) {
  var W = { drei: 3, vier: 4, sechs: 6, neun: 9, 'zwölf': 12 };
  var m = /(?:Abstand|Entfernung|Umkreis) von (?:bis zu |höchstens )?(\d+(?:,\d+)?|drei|vier|sechs|neun|zwölf) (Meter|Kilometer)n? (?:von dir|um dich)/.exec(text || '');
  if (m) return (W[m[1]] || m[1]) + (m[2] === 'Meter' ? ' m' : ' km');
  m = /Ausströmung von (\d+(?:,\d+)?|drei|vier|sechs|neun|zwölf) Metern/.exec(text || '');
  return m ? (W[m[1]] || m[1]) + ' m um dich' : '';
};
window.WIZ_TEMPLATES = [
  /* slot: verbraucht einen Zauberplatz; upDice: mehr Würfel je höherem Grad, höchstens bis Grad upMax */
  { klass: 'Paladin', name: 'Göttliches Niederstrecken', slot: true, dice: '2d8', upDice: '1d8', upMax: 4, dtype: 'Gleißend', magic: true },
  { klass: 'Waldläufer', name: 'Urtümliche Wahrnehmung', act: 'aktion', slot: true, range: '1,6 km' },
  { klass: 'Waldläufer', name: 'Bevorzugtes Gelände', fxSwitch: true, fx: [{ on: ['check:INT', 'check:WIS'], how: 'exp' }] },
  { klass: 'Schurke', name: 'Raffinierte Aktion', act: 'bonus', options: ['Rückzug', 'Spurt', 'Verstecken'], text: 'In deinem Zug kannst du eine dieser Aktionen als Bonusaktion ausführen: Rückzug, Spurt oder Verstecken.' },
  { klass: 'Schurke', name: 'Hinterhältiger Angriff', scale: 'sneak', text: 'Einmal pro Zug zusätzlicher Schaden bei einem Treffer mit Finesse- oder Fernkampfwaffe, wenn du im Vorteil bist, oder wenn ein nicht kampfunfähiger Verbündeter höchstens 1,5 m vom Ziel entfernt ist und du nicht im Nachteil bist. Schadensart wie die der Waffe.' },
  { klass: 'Schurke', name: 'Unglaubliches Ausweichen', act: 'reaktion', text: 'Trifft dich ein Angreifer, den du sehen kannst, mit einem Angriffswurf, kannst du mit einer Reaktion den Schaden halbieren (abgerundet).' },
  { klass: 'Schurke', name: 'Entrinnen', text: 'Darfst du einen Geschicklichkeitsrettungswurf für halben Schaden machen, erleidest du bei Erfolg keinen und bei Misserfolg den halben Schaden. Nicht, wenn du kampfunfähig bist.' },
  { klass: 'Schurke', name: 'Verlässliches Talent', trait: 'reliable', text: 'Bei Attributswürfen mit Übung in Fertigkeit oder Werkzeug zählt ein W20-Ergebnis von 9 oder weniger als 10.' },
  { klass: 'Barbar', name: 'Kampfrausch', act: 'bonus', uses: 2, reset: 'kurz1', fxSwitch: true, fx: [{ on: ['check:STR', 'save:STR'], how: 'adv' }], text: 'Als Bonusaktion, sofern du keine schwere Rüstung trägst. Nach kurzer Rast eine Anwendung zurück, nach langer Rast alle. Anzahl nach Stufe anpassen.' },
  { klass: 'Barbar', name: 'Rücksichtsloser Angriff', text: 'Beim ersten Angriffswurf deines Zugs: Angriffe mit Stärke sind bis zu deinem nächsten Zug im Vorteil, Angriffe gegen dich aber auch.' },
  { klass: 'Barde', name: 'Bardische Inspiration', act: 'bonus', scale: 'bard', uses: 1, reset: 'lang', text: 'Eine andere Kreatur in bis zu 18 m erhält einen Inspirationswürfel. Scheitert sie innerhalb einer Stunde bei einer W20-Prüfung, kann sie ihn addieren. Anzahl der Anwendungen: Charismamodifikator, mindestens 1.' },
  { klass: 'Barde', name: 'Alleskönner', trait: 'jack', text: 'Addiere den halben Übungsbonus (abgerundet) auf Fertigkeitswürfe ohne Übung.' },
  { klass: 'Kämpfer', name: 'Durchschnaufen', act: 'bonus', dice: '1d10', addLevel: true, heal: true, uses: 2, reset: 'kurz1', text: 'Als Bonusaktion 1W10 + Kämpferstufe Trefferpunkte heilen. Nach kurzer Rast eine Anwendung zurück, nach langer Rast alle.' },
  { klass: 'Kämpfer', name: 'Tatendrang', uses: 1, reset: 'kurz', text: 'In deinem Zug eine zusätzliche Aktion (nicht die magische Aktion). Erst nach kurzer oder langer Rast erneut.' },
  { klass: 'Kämpfer', name: 'Verbesserter kritischer Treffer', trait: 'crit19', text: 'Waffen- und waffenlose Angriffe treffen kritisch bei einer 19 oder 20.' },
  { klass: 'Halbling', name: 'Halblingsglück', trait: 'lucky', text: 'Würfelst du bei einer W20-Prüfung eine 1, kannst du erneut würfeln und musst das neue Ergebnis verwenden.' }
];

/* Wirkungen von Merkmalen auf Würfe und Werte: fx = [{ on: [Ziele], how: bonus|adv|dis|exp, val, from, dn, ds, vs }], exp = doppelter Übungsbonus, egal ob geübt, fxSwitch = gilt nur eingeschaltet */
window.WIZ_FXTARGETS = (function () {
  var o = [['save:all', 'Alle Rettungswürfe'], ['check:all', 'Alle Attributswürfe']];
  window.WIZ_ABILITIES.forEach(function (a) { o.push(['save:' + a.id, 'Rettungswurf ' + a.name]); });
  window.WIZ_ABILITIES.forEach(function (a) { o.push(['check:' + a.id, 'Attributswürfe ' + a.name + ' (mit Fertigkeiten)']); });
  window.WIZ_SKILLS.forEach(function (s) { o.push(['skill:' + s.id, 'Fertigkeit ' + s.name]); });
  return o.concat([['init', 'Initiative'], ['atk', 'Waffenangriffe (Angriffswurf)'], ['dmg', 'Waffenschaden'], ['spell', 'Zauberangriffe'], ['ac', 'Rüstungsklasse']]);
})();
window.WIZ_FXFROM = [['', 'Feste Zahl'], ['dice', 'Würfel'], ['pb', 'Übungsbonus']].concat(window.WIZ_ABILITIES.map(function (a) { return [a.id, 'Modifikator ' + a.name]; }));
/* Würfel einer Wirkung (from = dice): dn Anzahl, unter 0 wird abgezogen, ds Seiten */
window.WIZ_FXDICE = [4, 6, 8, 10, 12, 20];
window.WIZ_fxDie = function (e) { var n = +e.dn || 1; return (n < 0 ? '−' : '+') + Math.abs(n) + 'W' + (+e.ds || 6); };
window.WIZ_fxText = function (e) {
  function name(list, id) { var x = list.filter(function (t) { return t[0] === id; })[0]; return x ? x[1] : id; }
  var v = +e.val || 0;
  var on = [].concat(e.on || []);
  return (on.length ? on.map(function (o) { return name(window.WIZ_FXTARGETS, o); }).join(', ') : 'Noch nichts ausgewählt') + (e.vs ? ' ' + e.vs : '') + ': ' + (e.how === 'adv' ? 'Vorteil' : e.how === 'dis' ? 'Nachteil' : e.how === 'exp' ? 'doppelter Übungsbonus' : e.from === 'dice' ? window.WIZ_fxDie(e) : e.from ? '+ ' + name(window.WIZ_FXFROM, e.from) : (v < 0 ? '−' : '+') + Math.abs(v));
};
