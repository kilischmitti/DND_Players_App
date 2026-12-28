/* Fertige Charaktere für die Startauswahl. Weitere Helden: Funktion schreiben, unten in WIZ_HEROES eintragen, Bild in sw.js (FILES) aufnehmen.
   Rangrim Frostbart: Werte aus dem Charakterbogen (PDF, 28.12.2026). Regeltexte nur aus der SRD (CC BY 4.0), Talente in eigenen Worten. */
(function () {
  'use strict';
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function rangrim() {
    /* Zauber aus der Bibliothek 2014, wie auf dem Bogen; Dissonantes Flüstern gibt es nur in der SRD 2024 */
    var spells = [
      ['gehaessiger-spott', { verbal: 'Voldemort & Augenott, über dich ertönt jetzt Spott' }],
      ['einfache-illusion', { verbal: 'Hasenfuß & Hühnerei, Zaubergeister fliegt herbei' }],
      ['tanzende-lichter', {}],
      ['dissonantes-fluestern', { verbal: 'Confundo' }],
      ['identifizieren', { verbal: 'Dissendium magico' }],
      ['fuerchterlicher-lachanfall', { verbal: 'Katzenaugen, Eulenschrei, alles für dich lustig sei' }],
      ['person-bezaubern', { verbal: 'Zauberstab, Zylinderhut, Zaubergeister, helft jetzt gut!', roll: [{ kind: 'save', abil: 'WIS', half: false }] }],
      ['schlaf', {}],
      ['metall-erhitzen', {}],
      ['zerbersten', { house: 'Hörweite 45 m' }],
      ['hypnotisches-muster', {}],
      ['winzige-huette', {}]
    ].map(function (x) {
      var s = window.WIZ_SRD14.filter(function (q) { return q.id === 'srd14-' + x[0]; })[0] || window.WIZ_SRD.filter(function (q) { return q.id === 'srd-' + x[0]; })[0];
      s = copy(s); Object.keys(x[1]).forEach(function (k) { s[k] = x[1][k]; }); s.source = ''; return s;
    });
    var prepared = {}; spells.forEach(function (s) { if (s.level) prepared[s.id] = true; });

    function bard(name, ed, extra) {
      var t = window.WIZ_CLASSFEATURES.filter(function (f) { return f.klass === 'Barde' && f.ed === ed && f.name === name && !f.sub; })[0];
      var o = { id: 'rf-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), name: name, text: t.text }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o;
    }
    var dwarf = window.WIZ_SPECIES14.filter(function (s) { return s.name === 'Hügelzwerg (2014)'; })[0].traits;
    function zwerg(name) { return { id: 'rf-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), name: name, text: dwarf.filter(function (t) { return t[0] === name; })[0][1] }; }

    /* [Name, Anzahl, Gewicht je Stück in kg oder null] – Gewichte aus der Gegenstandsliste der App, auf dem Bogen stehen keine */
    var items = [
      ['Empfehlungsschreiben', 1, null], ['Kleidung, Reise', 2, 2], ['Brauereizubehör', 1, 4.5], ['Diplomatenausrüstung', 1, 19.5], ['Beschlagene Lederrüstung', 1, 6.5],
      ['Laute', 1, 1], ['Dolch', 2, 0.5], ['Rucksack', 2, 2.5], ['Trinkschlauch', 2, 2.5], ['Kreide', 10, null], ['Rationen', 20, 1], ['Schlafsack', 1, 3.5], ['Wetzstein', 1, 0.5], ['Zunderkästchen', 2, 0.5],
      ['Kriegshammer', 1, 1], ['Brechstange', 1, 2.5], ['Axt', 1, null], ['Essgeschirr', 1, null], ['Seife', 1, null], ['Topf', 2, null], ['Zelt (2 Personen)', 1, 10], ['Bandagen', 2, null], ['Kletterhaken', 12, 0.125],
      ['Hirschdörrfleisch', 1, null], ['Pitscher (Meißel)', 2, null], ['Angelausrüstung', 1, 2], ['Krug', 1, 2], ['Heu', 1, null], ['Biberpelz', 1, null], ['Spiegel', 1, 0.25], ['Zweig (Fichte)', 1, null], ['Goldarmband (25 GM)', 1, null],
      ['Windsporenpilz', 9, null], ['Heiltrank', 10, 0.25], ['Beutel', 2, 0.5], ['Netz', 3, 1.5], ['Kleiner Tigeraugen-Edelstein (10 GM)', 2, null], ['Blutstein-Edelstein (50 GM)', 1, null], ['Einmachgurken', 1, null],
      ['Blutverschmiertes Kleid', 1, null], ['Giftiger Pfeil (200 GM)', 1, null], ['Flasche Wein (10 GM)', 5, null], ['Silberbarren, 1 Pfund (5 GM)', 10, 0.5], ['Obsidianstück (10 GM)', 7, null],
      ['Herzkappenpilz', 2, null], ['Pilzschild „Schirm der Seegrashöhlen“', 1, null], ['Bernstein (1 SM)', 1, null], ['Reisegeschirr', 1, 0.5], ['Stein der Verständigung', 1, null], ['Seil aus Seide', 1, 2.5], ['Blitzquarz', 2, null],
      ['Holzschwert', 1, null], ['Flasche Öl', 1, 0.5], ['Holzbretter', 3, null], ['Eisennägel', 178, null], ['Schlüsselring', 1, null], ['Säge', 1, null], ['Kaufmannswaage', 1, 1.5], ['Kaufmannswaage (Nachteil −1)', 1, 1.5],
      ['Blassblauer Quarzkristall (10 GM)', 4, null], ['Blauer Jaspis (50 GM)', 5, null], ['Kerzenleuchter', 1, null], ['Perle (100 GM)', 1, null], ['Gewölbeforscherausrüstung', 1, 27.5], ['Hammer', 1, 1.5], ['Fackel', 10, 0.5],
      ['Hanfseil, 20 m', 2, null], ['Banane', 4, null], ['Goldenes Heilelixier', 1, null], ['Elixier der Gesundheit', 1, null], ['Trank für Unterwasseratmung', 1, null], ['Schnitzwerkzeug', 1, 2.5], ['Schreinerwerkzeug', 1, 3],
      ['Flasche', 5, 0.5], ['Navigationswerkzeug', 1, 1], ['Frostsichere Flasche', 5, 1], ['Perkhain (Wein)', 1, null], ['Flaschenzug', 1, 2.5], ['Rechenschieber (Abakus)', 1, 1], ['Schaufel', 1, 2.5], ['Spitzhacke', 1, 5],
      ['Getrocknete Kräuter aus den hohen Bergen', 1, null], ['Pökelsalz, 2 Pfund', 1, 1], ['Saftiger Schinken (gepökelt)', 1, null], ['Schlitten', 1, null],
      ['Glockenspiel', 1, null], ['Trommel des Perkussionisten (+1)', 1, 1.5], ['Panflöte', 1, 1], ['Große Flöte (+1 beim Musizieren)', 1, null], ['Dudelsack', 1, 3]
    ].map(function (x, i) { return { id: 'rf' + (i + 1), name: x[0], qty: x[1], unit: '', weight: x[2] === null ? null : Math.round(x[1] * x[2] * 1000) / 1000, where: 'misc', counts: true, mark: '' }; });

    return {
      id: 'rangrim',
      char: {
        name: 'Rangrim Frostbart', race: 'Gebirgszwerg', klass: 'Barde', background: 'Zunfthandwerker', level: 5, xp: 0,
        abilities: { STR: 16, DEX: 10, CON: 16, INT: 8, WIS: 12, CHA: 16 },
        saveProf: { DEX: true, CHA: true },
        skillProf: { acrobatics: true, performance: true, history: true, insight: 2, persuasion: 2 },
        hpMax: 44, speed: '7,5 m', baseAC: 13, hitDie: 8, hitDiceMax: 5, darkvision: '18 m',
        armorProf: { light: true, medium: true }, doubleSkill: 'history', doubleLabel: 'Steingespür',
        spellAbility: 'CHA', slotsMax: { 1: 4, 2: 3, 3: 2 }, prepMax: 9, load: { mode: 'haus' }, traits: { jack: true },
        bio: {
          alter: '169 Sommer', geschlecht: 'm', gesinnung: 'neutral gut', glaube: 'Moradin (Gott der Zwerge und Handwerker)', groessenkat: 'mittel', groesse: '1,48 m', gewicht: '180 Pfund',
          augen: 'blau', haar: 'blond', haut: 'halbdunkel',
          ideal: 'Logik. Gefühle dürfen nicht unseren Sinn für das Richtige und Wahre vernebeln und uns am logischen Denken hindern. (rechtschaffen)',
          bond: 'Ich bin meiner Zunft sehr verbunden und denke oft an alte Zeiten, aber genieße auch, neue Bekanntschaften zu machen, was in meinem Bardendasein häufig passiert.',
          flaw: 'Wenn ich etwas geschmiedet habe, muss es so lange poliert werden, bis es glänzt.',
          aussehen: 'Beschlagene Lederrüstung: kann aussehen, wie man möchte (dann aber Rüstung).', story: 'Bardenschule',
          talents: 'Glückspilz\nHandwerker\nMeisterschaft schwerer Waffen\nStürmer', portrait: 'img/rangrim.jpg', orga: 'Zunft',
          languages: ['Gemeinsprache', 'Zwergisch', 'Urtümlich (Elementare), zwergische Schrift'],
          tools: ['Brauereizubehör', 'Schmiedewerkzeug', 'Kochutensilien (+4)', 'Laute, Panflöte, Trommel, Dudelsack', 'Schreinerwerkzeug', 'Holzschnitzwerkzeug', 'Tüftlerwerkzeug', 'Navigationswerkzeug', 'Handeln (Cha) +6', 'Handwerkskunst +5'],
          weapons: ['Einfache Waffen', 'Streitaxt', 'Beil', 'Leichte Hämmer', 'Kriegshämmer', 'Lang- und Kurzschwerter', 'Handarmbrüste', 'Rapiere']
        }
      },
      state: { hp: 44, hitDice: 5, prepared: prepared, inv: { coins: { PM: 1, GM: 346, EM: 0, SM: 315, KM: 640 }, items: items } },
      content: {
        spells: spells,
        weapons: [
          { id: 'rf-hammer', name: 'Kriegshammer', abil: 'STR', dice: '1d8', type: 'Wucht', range: '1,5 m' },
          { id: 'rf-hammer2', name: 'Kriegshammer, zweihändig', abil: 'STR', dice: '1d10', type: 'Wucht', range: '1,5 m' },
          { id: 'rf-axt', name: 'Zweihandaxt', abil: 'STR', dice: '1d12+1', atkBonus: 1, type: 'Hieb', magic: true, range: '1,5 m', note: 'leuchtet blau bei Monstern in der Nähe' },
          { id: 'rf-dolch', name: 'Dolch', abil: 'STR', dice: '1d4', type: 'Stich', range: '1,5 m' },
          { id: 'rf-dolch1', name: 'Dolch, verzaubert', abil: 'STR', dice: '1d4+1', atkBonus: 1, type: 'Stich', magic: true, range: '1,5 m', note: 'beherbergt Hervorrufungszauber' },
          { id: 'rf-dolchw', name: 'Dolch, geworfen', abil: 'DEX', dice: '1d4', type: 'Stich', range: '6 / 18 m' },
          { id: 'rf-schwert', name: 'Kurzschwert', abil: 'STR', dice: '1d6', type: 'Stich', range: '1,5 m', note: 'auch mit Geschicklichkeit' },
          { id: 'rf-netz', name: 'Netz', abil: 'DEX', dice: '', type: '', range: '1,5 / 4,5 m', note: 'Ziel bewegungsunfähig; 5 Hiebschaden zerstören es, SG 10 zum Befreien' }
        ],
        features: [
          { group: 'Klasse: Barde', items: [
            bard('Bardische Inspiration', '2014', { act: 'bonus', scale: 'bard', uses: 3, reset: 'kurz', duration: '10 Minuten' }),
            bard('Quelle der Inspiration', '2024'), bard('Lied der Erholung', '2014', { dice: '1d6' }), bard('Alleskönner', '2014'), bard('Expertise', '2014', { house: 'Gewählt: Motiv erkennen, Überzeugen' }), bard('Zauberwirken', '2014')
          ] },
          { group: 'Volk: Gebirgszwerg', items: [zwerg('Dunkelsicht'), zwerg('Zwergische Unverwüstlichkeit'), zwerg('Zwergisches Kampftraining'), zwerg('Steingespür')] },
          { group: 'Talente', items: [
            { id: 'rf-glueck', name: 'Glückspilz', text: 'Du hast so viele Glückspunkte wie dein Übungsbonus. Ein Punkt gibt dir Vorteil auf einen eigenen W20-Wurf oder einem Angriff gegen dich Nachteil. Nach einer langen Rast sind alle Punkte zurück.', uses: 3, reset: 'lang' },
            { id: 'rf-handwerker', name: 'Handwerker', text: 'Geübt mit drei Handwerkszeugen: Holzschnitzwerkzeug, Schreinerwerkzeug und Tüftlerwerkzeug.\nNichtmagische Gegenstände kaufst du mit Rabatt.\nNach einer langen Rast stellst du einen einfachen Gegenstand passend zu deinem Werkzeug her, zum Beispiel Kampfstab, Fackel oder Schaufel. Er hält bis zum Ende der nächsten langen Rast.', house: 'Rabatt 25 %' },
            { id: 'rf-schwer', name: 'Meisterschaft schwerer Waffen', text: 'Talent für Kämpfer mit schweren Waffen. Die genauen Regeln stehen in deinem Buch.' },
            { id: 'rf-stuermer', name: 'Stürmer', text: 'Nach dem Spurten kannst du als Bonusaktion einen Nahkampfangriff machen oder eine Kreatur stoßen. Bist du direkt davor mindestens 3 m geradeaus gelaufen, macht der Angriff bei einem Treffer 5 Schaden mehr, oder du stößt das Ziel bis zu 3 m weit weg.', act: 'bonus', options: ['Angriff', 'Wegstoßen'], house: 'Beim Sprint 3 m extra' }
          ] },
          { group: 'Magische Gegenstände', items: [
            { id: 'rf-trommel', name: 'Trommel des Perkussionisten (+1)', text: 'Hältst du die Trommel in den Händen, sind Zauberangriff und Rettungswurf-SG deiner Bardenzauber um 1 höher. Die App rechnet das nicht ein.\nEinmal pro Tag kannst du sie als Aktion spielen und erhältst eine Nutzung der Bardischen Inspiration zurück.', act: 'aktion', uses: 1, reset: 'lang' },
            { id: 'rf-pilzschild', name: 'Pilzschild „Schirm der Seegrashöhlen“ (+1)', text: '50 % Chance, einen Gegner im Nahkampf für 1 Runde zu betäuben.' }
          ] }
        ]
      }
    };
  }
  /* Stör: Werte aus vier Fotos des Charakterbogens (28.12.2026). Regeln 2024, soweit der Bogen nichts anderes sagt. */
  function stoer() {
    var spells = [['heilige-flamme'], ['gift-und-krankheit-entdecken'], ['gutes-und-boeses-entdecken'], ['nahrung-und-wasser-reinigen'], ['schutz-vor-gut-und-boese'], ['goettliches-niederstrecken', 'Durch Paladin-Niederstrecken immer vorbereitet'],
      ['gebet-der-heilung'], ['schwache-genesung'], ['reittier-finden', 'Durch Treues Reittier immer vorbereitet. Reittier: Elch']].map(function (x) {
      var s = copy(window.WIZ_SRD.filter(function (q) { return q.id === 'srd-' + x[0]; })[0]); if (x[1]) s.house = x[1]; s.source = ''; return s;
    });
    var prepared = {}; spells.forEach(function (s) { if (s.level) prepared[s.id] = true; });
    function pal(name, ed, extra) {
      var t = window.WIZ_CLASSFEATURES.filter(function (f) { return f.klass === 'Paladin' && f.ed === ed && f.name === name && !f.sub; })[0];
      var o = { id: 'st-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), name: name, text: t.text }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o;
    }
    var gross = window.WIZ_SRDDATA.species.filter(function (s) { return s.name === 'Goliath'; })[0].traits.filter(function (t) { return t[0] === 'Große Gestalt'; })[0][1];
    /* [Name, Anzahl, Gewicht je Stück in kg oder null] – Gewichte vom Bogen (2 lb = 1 kg), sonst aus der App-Liste */
    var items = [
      ['Schild', 1, 3], ['Kettenpanzer', 1, 27.5], ['Langschwert', 1, 1.5], ['Pistole', 1, 1.5], ['Speer', 1, 1.5], ['Handarmbrust', 1, 1.5], ['Kurzschwert', 1, 1], ['Köcher', 1, 0.5], ['Armbrustbolzen', 20, 0.0375],
      ['Rucksack', 2, 2.5], ['Emblem', 1, null], ['Schlafsack', 2, 3.5], ['Essgeschirr', 1, 0.5], ['Rationen', 10, 1], ['Hanfseil, 15 m', 1, 5], ['Zunderkästchen', 1, 0.5], ['Fackel', 10, 0.5], ['Trinkschlauch', 1, 2.5],
      ['Drachenschach', 1, null], ['Heilerausrüstung', 1, 1.5], ['Kleidung, Reise', 1, 2], ['Handschellen (2 GM)', 4, 3], ['Rammbock, tragbar (4 GM)', 1, 17.5], ['Siegelring (5 GM)', 1, null], ['Siegelwachs (5 GM)', 1, null], ['Fernglas (1.000 GM)', 1, 0.5],
      ['Ausgehuniform', 1, null], ['Schneestiefel', 1, null]
    ].map(function (x, i) { return { id: 'st' + (i + 1), name: x[0], qty: x[1], unit: '', weight: x[2] === null ? null : Math.round(x[1] * x[2] * 1000) / 1000, where: 'misc', counts: true, mark: '' }; });
    return {
      id: 'stoer',
      char: {
        name: 'Stör', race: 'Goliath', klass: 'Paladin', background: 'Soldat (Offizier)', level: 5, xp: 0,
        abilities: { STR: 12, DEX: 12, CON: 11, INT: 12, WIS: 12, CHA: 17 },
        saveProf: { CON: true, WIS: true, CHA: true }, skillProf: { athletics: true, insight: true, perception: true, intimidation: true, persuasion: true },
        hpMax: 38, speed: '9 m', baseAC: 16, armorType: 'chainmail', shield: true, shieldMagic: 1, hitDie: 10, hitDiceMax: 5,
        armorProf: { light: true, medium: true, heavy: true, shield: true },
        spellAbility: 'CHA', slotsMax: { 1: 4, 2: 2 }, prepMax: 8, load: { mode: 'haus' },
        resources: [{ id: 'st-pool', name: 'Handauflegen', max: 25, reset: 'lang' }],
        bio: {
          alter: '36', geschlecht: 'männlich', gesinnung: 'rechtschaffen neutral', groessenkat: 'mittel / groß', groesse: '2,20 m', augen: 'stechend, stahlfarben', haar: 'braun', haut: 'hell',
          trait: 'Mein Humor ist derb. Ich trinke viel Bier und vertrage auch viel.', ideal: 'Nation. Meine Stadt, mein Land und mein Volk gehen über alles.',
          bond: 'Für die Leute, mit denen ich gedient habe, würde ich noch immer mein Leben geben. Ich kämpfe für alle, die es selbst nicht können.', flaw: 'Wer sich nicht als Krieger bewiesen hat, bekommt von mir wenig Respekt.',
          story: 'Paladin des Korps of Krieg\nFührer eines Verbandes des Korps\nHauptmann', talents: 'Wilder Angreifer', portrait: 'img/stoer.jpg', orga: 'Korps of Krieg',
          languages: ['Gemeinsprache', 'Urtümlich (Elementar)', 'Riesisch'], tools: ['Spiel (Drachenschach)'], weapons: ['Alle Waffen']
        }
      },
      state: { hp: 38, hitDice: 5, prepared: prepared, inv: { coins: { PM: 0, GM: 30, EM: 0, SM: 50, KM: 100 }, items: items } },
      content: {
        spells: spells,
        weapons: [
          { id: 'st-schwert', name: 'Langschwert', abil: 'STR', dice: '1d8', type: 'Hieb', range: '1,5 m', note: 'Auslaugen' },
          { id: 'st-schwert2', name: 'Langschwert, zweihändig', abil: 'STR', dice: '1d10', type: 'Hieb', range: '1,5 m', note: 'Auslaugen' },
          { id: 'st-pistole', name: 'Pistole', abil: 'DEX', dice: '1d10', type: 'Stich', range: '9 / 27 m', note: 'Plagen' },
          { id: 'st-speer', name: 'Speer', abil: 'STR', dice: '1d6', type: 'Stich', range: '1,5 m, Wurf 6 / 18 m', note: 'Auslaugen' },
          { id: 'st-speer2', name: 'Speer, zweihändig', abil: 'STR', dice: '1d8', type: 'Stich', range: '1,5 m', note: 'Auslaugen' }
        ],
        features: [
          { group: 'Klasse: Paladin', items: [
            pal('Handauflegen', '2024', { act: 'bonus', house: 'Vorrat 25 TP, abzuzählen auf der Seite „Held“' }), pal('Waffenbeherrschung', '2024'),
            pal('Paladin-Niederstrecken', '2024', { uses: 1, reset: 'lang' }), pal('Göttliche Gesundheit', '2014'), pal('Göttliche Macht fokussieren', '2024', { act: 'bonus', uses: 2, reset: 'kurz1' }),
            pal('Zusätzlicher Angriff', '2024'), pal('Treues Reittier', '2024', { uses: 1, reset: 'lang', house: 'Elch' }), pal('Zauberwirken', '2024')
          ] },
          { group: 'Volk: Goliath', items: [
            { id: 'st-berg', name: 'Gebirgsgänger', text: 'Resistenz gegen Kälteschaden. Große Höhen bis 6.000 m machen dir nichts aus.' },
            { id: 'st-stein', name: 'Steinhärte', text: 'Wenn du Schaden erleidest, kannst du als Reaktion 1W12 + Konstitutionsmodifikator würfeln und die Summe vom Schaden abziehen. So oft wie dein Übungsbonus.', act: 'reaktion', dice: '1d12', uses: 3, reset: 'lang' },
            { id: 'st-gross', name: 'Große Gestalt', text: gross, act: 'bonus', uses: 1, reset: 'lang', duration: '10 Minuten' }
          ] },
          { group: 'Talente', items: [{ id: 'st-wild', name: 'Wilder Angreifer', text: 'Einmal pro Zug: Triffst du mit einer Waffe, würfelst du ihren Schaden zweimal und nimmst das bessere Ergebnis.' }] }
        ]
      }
    };
  }
  /* Reihenfolge = Reihenfolge auf dem Startbildschirm. Wizbolt baut js/profiles.js selbst zusammen. */
  window.WIZ_HEROES = [
    { id: 'wizbolt', name: 'Electrognomus Wizbolt', sub: 'Felsgnom, Magier, Stufe\u00a05', img: 'img/portrait.jpg' },
    { id: 'rangrim', name: 'Rangrim Frostbart', sub: 'Gebirgszwerg, Barde, Stufe\u00a05', img: 'img/rangrim.jpg', make: rangrim },
    { id: 'stoer', name: 'Stör', sub: 'Goliath, Paladin, Stufe\u00a05', img: 'img/stoer.jpg', make: stoer } /* ohne img zeigt die Karte den Anfangsbuchstaben */
  ];
})();
