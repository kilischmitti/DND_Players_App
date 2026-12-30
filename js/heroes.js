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
      var o = { id: 'rf-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), name: name, text: t.text, range: window.WIZ_rangeGuess(t.text) }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o;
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
        spellAbility: 'CHA', spellItemBonus: 1, spellItemName: 'Trommel', slotsMax: { 1: 4, 2: 3, 3: 2 }, prepMax: 9, load: { mode: 'haus' }, traits: { jack: true },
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
      state: { hp: 44, spellItemOn: false, hitDice: 5, prepared: prepared, inv: { coins: { PM: 1, GM: 346, EM: 0, SM: 315, KM: 640 }, items: items } },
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
            { id: 'rf-trommel', name: 'Trommel des Perkussionisten (+1)', text: 'Hältst du die Trommel in den Händen, sind Zauberangriff und Rettungswurf-SG deiner Bardenzauber um 1 höher. Dafür auf der Seite „Held“ oder „Zauber“ auf „Trommel in der Hand“ tippen.\nEinmal pro Tag kannst du sie als Aktion spielen und erhältst eine Nutzung der Bardischen Inspiration zurück.', act: 'aktion', uses: 1, reset: 'lang' },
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
      var o = { id: 'st-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), name: name, text: t.text, range: window.WIZ_rangeGuess(t.text) }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o;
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
  /* Olfine: Werte aus ihrem Charakterbogen (PDF, 29.12.2026). Zirkel der Sterne, Talente und Hintergrund in eigenen Worten, sonst SRD. */
  /* Olfines Begleiter, Werte von ihrem Bogen */
  window.WIZ_FRED_NOTE = 'RK 9, TP 10, Bewegung 6 m. Empfindlich gegen Feuer, resistent gegen Stich. Passive Wahrnehmung 10, spricht Gemeinsprache. Sieht ohne Bewegung aus wie ein Busch. Stä −4, Ges −1, Kon 0, Int 0, Wei 0, Cha −2';
  window.WIZ_FRED = {
    id: 'fred', name: 'Fred', kind: 'Magischer Busch', ac: 9, hpMax: 10, speed: '6 m', pp: 10, vuln: 'Feuer', resist: 'Stich', langs: 'Gemeinsprache',
    mods: { STR: -4, DEX: -1, CON: 0, INT: 0, WIS: 0, CHA: -2 }, rolls: [], marks: [{ name: 'Fleißpunkte Intelligenz', n: 1 }, { name: 'Fleißpunkte Konstitution', n: 1 }],
    note: 'Falsches Erscheinungsbild: Solange er sich nicht bewegt, sieht er aus wie ein gewöhnlicher Busch.'
  };
  function olfine() {
    var spells = [
      ['goettliche-fuehrung', 14, { house: 'Durch die Sternenkarte' }], ['shillelagh', 14, { verbal: 'Macht der Natur!' }], ['flammen-erzeugen', 14, { verbal: 'Flambus existonius!' }],
      ['heilige-flamme', 24, { house: 'Durch das Talent' }], ['verschonung-der-sterbenden', 24, { house: 'Durch das Talent' }],
      ['feenfeuer', 14, { verbal: 'Erleuchtet!' }, 1], ['wunden-heilen', 14, { verbal: 'Curare!' }, 1], ['donnerwoge', 14, { verbal: 'Thunderstorm!!!' }, 1],
      ['lenkendes-geschoss', 14, { house: 'Durch die Sternenkarte immer vorbereitet, 3-mal pro langer Rast ohne Zauberplatz' }, 1],
      ['gift-und-krankheit-entdecken', 14, { house: 'Durch das Talent immer vorbereitet, 1-mal pro langer Rast ohne Zauberplatz' }, 1],
      ['person-bezaubern', 14, { roll: [{ kind: 'save', abil: 'WIS', half: false }] }], ['verstricken', 14, {}], ['magie-entdecken', 14, {}], ['nahrung-und-wasser-reinigen', 14, {}], ['mit-tieren-sprechen', 14, {}],
      ['mondstrahl', 14, {}, 1], ['flammenkugel', 14, {}, 1], ['vorahnung', 24, {}, 1],
      ['blitze-herbeirufen', 24, {}, 1], ['wasser-atmen', 14, {}]
    ];
    var prepared = {};
    spells = spells.map(function (x) {
      var id = (x[1] === 14 ? 'srd14-' : 'srd-') + x[0], s = copy((x[1] === 14 ? window.WIZ_SRD14 : window.WIZ_SRD).filter(function (q) { return q.id === id; })[0]);
      Object.keys(x[2]).forEach(function (k) { s[k] = x[2][k]; }); s.source = ''; if (x[3]) prepared[s.id] = true; return s;
    });
    /* Nicht in der SRD, daher nur eine eigene Kurzfassung */
    spells.push({ id: 'ol-feenwesen', name: 'Feenwesen herbeirufen', level: 3, school: 'Beschwörung', time: 'Aktion', range: '27 m', duration: 'Konzentration, bis zu 1 Stunde', comp: 'V, G, M', classes: 'Druide', conc: true, ritual: false, text: 'Ein Feengeist erscheint in Reichweite und kämpft an deiner Seite. Spielwerte und genaue Regeln: Bitte selbst ausfüllen.', roll: [] });
    prepared['ol-feenwesen'] = true;
    function dru(name, extra) {
      var t = window.WIZ_CLASSFEATURES.filter(function (f) { return f.klass === 'Druide' && f.ed === '2024' && f.name === name && !f.sub; })[0];
      var o = { id: 'ol-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), name: name, text: t.text, range: window.WIZ_rangeGuess(t.text) }; Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; }); return o;
    }
    var elf = window.WIZ_SPECIES14.filter(function (s) { return s.name === 'Halbelf (2014)'; })[0].traits;
    function halb(name) { return { id: 'ol-' + name.toLowerCase(), name: name, text: elf.filter(function (t) { return t[0] === name; })[0][1] }; }
    /* [Name, Anzahl, Gesamtgewicht in kg vom Bogen oder null] */
    var items = [
      ['Beschlagene Lederrüstung (+1)', 1, 6.5], ['Druidischer Fokus', 1, null], ['Rucksack', 1, 2.5], ['Schlafsack', 2, 7], ['Reisegeschirr', 1, 0.5], ['Zunderkästchen', 1, 0.5], ['Fackel', 10, 5], ['Tagesration', 8, 8], ['Trinkschlauch', 1, 2.5], ['Hanfseil, 15 m', 1, 5],
      ['Holzschild (+2)', 1, 2.5], ['Krummsäbel', 1, 1.5], ['Seekarten mit Behälter', 2, 0.5], ['Navigationswerkzeug', 1, 1], ['Mondsichel (+2)', 1, null], ['Stab', 1, 2], ['Jagdfalle', 1, 5], ['Jagdtrophäe', 1, null], ['Kleidung, Reise', 2, 2], ['Enterhaken', 1, 2],
      ['Heilerausrüstung (6 Anwendungen)', 1, 1.5], ['Seife', 1, null], ['Köcher', 1, 0.5], ['Wolfszahn', 15, null], ['Bärenzahn', 2, null], ['Geldbeutel', 1, null], ['Wolfspelz', 1, 2], ['Kreide', 3, null], ['Kräuterkundeausrüstung', 1, 1.5],
      ['Wasser aus Quelle', 1, null], ['Obsidianstück (10 GM)', 5, null], ['Herzkappenpilz', 1, null], ['Feder', 1, null], ['Heiltrank', 1, 0.25], ['Goldene Phiole', 1, null], ['Wetzstein', 1, 0.5], ['Rostiges Schwert', 1, 2], ['Wurfspeer', 2, 2], ['Schusterwerkzeug', 1, 2.5],
      ['Zerbrochener Spiegel', 1, 0.25], ['Fremdes heiliges Symbol (Holzkreuz)', 1, null], ['Goldsachen', 1, null], ['Kompass (5 GM)', 1, null], ['Kartografenwerkzeug', 1, 3], ['Stein der Verständigung', 1, null], ['Zelt', 1, 10], ['Nordsteinschlüssel (Brücke)', 2, null],
      ['Wurmzungenblätter', 4, null], ['Blauer Krötenschatten', 4, null], ['Frostsichere Flasche', 5, 7.5], ['Brombeeren', 1, 2], ['Winterpelzmantel', 1, null], ['Pelzgefütterte Winterkleidung (10 GM)', 1, null], ['Kurzbogen', 1, 1], ['Pfeile', 41, null], ['Bogen (+1 Schaden)', 1, null],
      ['Schlüsselring', 1, null], ['Knochenfragment', 5, null], ['Schöner alter Hut', 1, null], ['Schleuder', 1, null], ['Box mit Nägeln', 1, null], ['Würfelset', 1, null], ['Panflöte', 1, null], ['Satz Spielkarten', 1, null], ['Eiserne Gürtelschnalle', 1, null], ['Dolch', 1, 0.5],
      ['Getrocknete Blume', 1, null], ['Beutel', 1, null], ['Totem (kann druidischer Fokus sein)', 1, null], ['Gießkanne', 1, null], ['Angelausrüstung', 1, null], ['Kleidung, gewöhnlich', 1, null], ['Eisenstachel', 1, null], ['Handvoll Kohle', 1, null], ['Inhalationskräuter', 1, null],
      ['Kleiner Holzkamm', 1, null], ['Komische Flasche', 1, null], ['Murmel', 2, null], ['Schreibfeder', 1, null]
    ].map(function (x, i) { return { id: 'ol' + (i + 1), name: x[0], qty: x[1], unit: '', weight: x[2], where: 'misc', counts: true, mark: '' }; });
    return {
      id: 'olfine',
      char: {
        name: 'Olfine', race: 'Halbelf', klass: 'Druide (Zirkel der Sterne)', background: 'Sonderling (Wegfinder)', level: 5, xp: 0,
        abilities: { STR: 10, DEX: 14, CON: 12, INT: 8, WIS: 16, CHA: 16 },
        saveProf: { INT: true, WIS: true }, skillProf: { athletics: true, medicine: true, stealth: true, animal: true, insight: true, survival: true, perception: true },
        hpMax: 33, speed: '9 m', baseAC: 15, armorType: 'studded', armorMagic: 1, initBonus: 5, hitDie: 8, hitDiceMax: 5, darkvision: '18 m',
        armorProf: { light: true, medium: true, shield: true },
        spellAbility: 'WIS', spellItemBonus: 2, spellItemName: 'Mondsichel', slotsMax: { 1: 4, 2: 3, 3: 2 }, prepMax: 10, load: { mode: 'haus' }, companions: [copy(window.WIZ_FRED)],
        bio: {
          alter: '22', geschlecht: 'w', gesinnung: 'rechtschaffen gut', groessenkat: 'mittel', groesse: '1,60 m', gewicht: '60 kg', augen: 'blau', haar: 'blau', flaw: 'Aalergie', portrait: 'img/olfine.jpg', talents: 'Wachsam\nEingeweihte der Magie (Kleriker)',
          languages: ['Gemeinsprache', 'Elfisch', 'Celestisch', 'Druidisch'], tools: ['Kräuterkundeausrüstung', 'Panflöte', 'Kartografenwerkzeug'],
          weapons: ['Knüppel', 'Dolche', 'Wurfpfeile', 'Wurfspeere', 'Streitkolben', 'Kampfstäbe', 'Krummsäbel', 'Sicheln', 'Schleudern', 'Speere']
        }
      },
      state: { hp: 33, hitDice: 5, prepared: prepared, inv: { coins: { PM: 0, GM: 128, EM: 0, SM: 8, KM: 32 }, items: items } },
      content: {
        spells: spells,
        weapons: [
          { id: 'ol-sichel', name: 'Mondsichel (+2)', abil: 'DEX', dice: '1d4+2', atkBonus: 2, type: 'Hieb', magic: true, range: '1,5 m' },
          { id: 'ol-saebel', name: 'Krummsäbel', abil: 'DEX', dice: '1d6', type: 'Hieb', range: '1,5 m' },
          { id: 'ol-stab', name: 'Stab', abil: 'STR', dice: '1d6', type: 'Wucht', range: '1,5 m' },
          { id: 'ol-stab2', name: 'Stab, zweihändig', abil: 'STR', dice: '1d8', type: 'Wucht', range: '1,5 m' },
          { id: 'ol-shil', name: 'Stab mit Shillelagh', abil: 'WIS', dice: '1d8', type: 'Wucht', magic: true, range: '1,5 m', note: 'nur solange der Zauber wirkt' },
          { id: 'ol-dolch', name: 'Dolch', abil: 'DEX', dice: '1d4', type: 'Stich', range: '1,5 m, Wurf 6 / 18 m' },
          { id: 'ol-schleuder', name: 'Schleuder', abil: 'DEX', dice: '1d4', type: 'Wucht', range: '9 / 36 m' },
          { id: 'ol-bogen', name: 'Kurzbogen', abil: 'DEX', dice: '1d6', type: 'Stich', range: '24 / 96 m' }
        ],
        features: [
          { group: 'Klasse: Druide', items: [
            dru('Tiergestalt', { act: 'bonus', uses: 2, reset: 'kurz1' }), dru('Wilder Gefährte', { act: 'aktion' }), dru('Wilde Wiederkehr'), dru('Urtümliche Ordnung', { house: 'Nach dem Bogen Wächterin (mittlere Rüstung, kein Metall)' }), dru('Druidisch'), dru('Zauberwirken')
          ] },
          { group: 'Zirkel der Sterne', items: [
            { id: 'ol-karte', name: 'Sternenkarte', text: 'Ein Kristall, der Sternmuster zeigt, wenn man ihn an eine Lichtquelle hält. Er dient als Zauberfokus.\nSolange du ihn bei dir trägst, kennst du Göttliche Führung und hast Lenkendes Geschoss immer vorbereitet. So oft wie dein Übungsbonus wirkst du Lenkendes Geschoss ohne Zauberplatz.\nGeht die Karte verloren, ersetzt du sie mit einer einstündigen Zeremonie.', uses: 3, reset: 'lang' },
            { id: 'ol-stern', name: 'Sternengestalt', text: 'Verbraucht eine Anwendung von Tiergestalt. Du behältst deine Werte, leuchtest und wählst ein Sternbild:\nBogenschütze: Beim Verwandeln und danach als Bonusaktion ein Zauberangriff auf ein Ziel bis 18 m, 1W8 + Weisheitsmodifikator gleißender Schaden.\nKelch: Heilst du mit einem Zauberplatz, bekommt zusätzlich eine Kreatur bis 9 m um dich 1W8 + Weisheitsmodifikator TP.\nDrache: Bei Würfen auf Intelligenz und Weisheit und beim Halten der Konzentration zählt ein W20 unter 10 als 10.', act: 'bonus', dice: '1d8+3', duration: '10 Minuten' }
          ] },
          { group: 'Volk: Halbelf', items: [halb('Dunkelsicht'), halb('Feenblut'), { id: 'ol-botschaft', name: 'Herausragender Botschafter', text: 'Bitte selbst ausfüllen.' }] },
          { group: 'Hintergrund', items: [{ id: 'ol-wanderer', name: 'Wanderer', text: 'Du merkst dir Karten und Landschaften besonders gut. Gibt das Land etwas her, findest du frisches Wasser und Nahrung für bis zu fünf Personen.' }, { id: 'ol-ferne', name: 'Hilfe aus der Ferne', text: 'Bitte selbst ausfüllen.' }] },
          { group: 'Talente', items: [
            { id: 'ol-wach', name: 'Wachsam', text: '+5 auf Initiative (ist eingerechnet). Solange du bei Bewusstsein bist, kann dich niemand überraschen. Gegner, die du nicht siehst, haben dadurch keinen Vorteil gegen dich.' },
            { id: 'ol-magie', name: 'Eingeweihte der Magie (Kleriker)', text: 'Du kennst Heilige Flamme und Verschonung der Sterbenden. Gift und Krankheit entdecken wirkst du einmal ohne Zauberplatz, danach wieder nach einer langen Rast.', uses: 1, reset: 'lang' }
          ] },
          { group: 'Magische Gegenstände', items: [{ id: 'ol-mond', name: 'Mondsichel (+2)', text: '+2 auf Angriff und Schaden der Sichel sowie auf Zauberangriff und Zauber-SG (eingerechnet, solange „Mondsichel in der Hand“ auf „Ja“ steht), nicht auf Fertigkeiten.\nEinmal pro langer Rast: Beim Reanimieren 1W4 Leben zurückgeben, auch bei anderen Charakteren. Der Wurf ändert deine TP nicht.', dice: '1d4' }] }
        ]
      }
    };
  }
  /* Rhaegar Rhae: aus seiner Profildatei (29.12.2026). Merkmale der Unterklasse in eigenen Worten, nicht aus der SRD. */
  function rhaegar() {
    var prepared = {}, spells = ['srd-dornenwuchs', 'srd-fallen-finden', 'srd-gute-beeren', 'srd-zeichen-des-jaegers', 'srd-schutz-vor-gut-und-boese', 'srd-zone-der-wahrheit'].map(function (id) {
      var s = copy(window.WIZ_SRD.filter(function (x) { return x.id === id; })[0]); s.source = ''; prepared[id] = true; return s;
    });
    function wald(name, extra) {
      var t = window.WIZ_CLASSFEATURES.filter(function (f) { return f.klass === 'Waldläufer' && f.ed === '2014' && f.name === name && !f.sub; })[0];
      return Object.assign({ id: 'rh-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), name: name, text: t.text }, extra || {});
    }
    var elf = window.WIZ_SPECIES14.filter(function (s) { return s.name === 'Waldelf'; })[0].traits.map(function (t, i) {
      return { id: 'rh-elf' + i, name: t[0], text: t[1], house: t[0] === 'Trance' ? '4 h ruhen, mentales Training' : '' };
    });
    /* [Name, Anzahl, Gesamtgewicht in kg oder null, am Körper, zählt zur Last, Regelstand, 'kit' oder Nummer des Pakets, Einzelgewicht] */
    var items = [
      ['Zelt (2 Personen)', 1, 10, 0, 1, '2014', null, null], ['Zelt', 0, 0, 0, 0, '2024', null, 10], ['Wetzstein', 1, 0.5, 0, 1, '2014', null, null], ['Weihwasser', 1, 0.5, 0, 1, 'beide', null, null], ['Spiegel (Stahl)', 1, 0.25, 0, 1, '2014', null, null],
      ['Spiegel', 0, 0, 0, 0, '2024', null, 0.25], ['Signalpfeife', 1, null, 0, 1, 'beide', null, null], ['Seil (Hanf, 15 m)', 1, 5, 0, 1, '2014', null, null], ['Seil (Seide, 15 m)', 2, 5, 0, 1, '2014', null, 2.5],
      ['Seife', 1, null, 0, 1, '2014', null, null], ['Schleudermunition (20)', 1, 0.75, 0, 1, 'beide', null, null], ['Schlafsack', 0, 0, 0, 0, 'beide', null, 3.5], ['Sack', 2, 0.5, 0, 1, 'beide', null, 0.25],
      ['Ledererwerkzeug', 1, 2.5, 0, 1, 'beide', null, null], ['Kreide (1 Stück)', 13, null, 0, 1, '2014', null, null], ['Kochutensilien', 1, 4, 0, 1, 'beide', null, null], ['Kleidung, gewöhnlich', 1, 1.5, 0, 1, '2014', null, null],
      ['Jagdfalle', 1, 12.5, 0, 1, 'beide', null, null], ['Gegengift', 1, null, 0, 1, 'beide', null, null], ['Enterhaken', 1, 2, 0, 1, 'beide', null, null], ['Bolzen (20)', 1, 0.75, 0, 0, 'beide', null, null], ['Beutel', 1, 0.5, 0, 1, 'beide', null, null],
      ['Beil', 1, 1, 1, 1, 'beide', null, null], ['Behälter (Armbrustbolzen)', 1, 0.5, 0, 1, 'beide', null, null], ['Entdeckerausrüstung', 1, null, 0, 1, '2024', 'kit', null], ['Fackel', 10, 5, 0, 1, '', 24, 0.5], ['Öl', 2, 1, 0, 1, '', 24, 0.5],
      ['Rucksack', 1, 2.5, 0, 0, '', 24, 2.5], ['Schlafsack', 1, 3.5, 0, 1, '', 24, 3.5], ['Seil', 1, 2.5, 0, 0, '', 24, 2.5], ['Rationen', 10, 10, 0, 1, '', 24, 1], ['Trinkschlauch', 1, 2.5, 0, 1, '', 24, 2.5], ['Zunderkästchen', 1, 0.5, 0, 1, '', 24, 0.5],
      ['Einbrecherausrüstung', 1, null, 0, 1, '2024', 'kit', null], ['Abdeckbare Laterne', 1, 1, 0, 1, '', 33, 1], ['Brechstange', 1, 2.5, 0, 1, '', 33, 2.5], ['Glocke', 1, null, 0, 1, '', 33, null], ['Kerze', 10, null, 0, 1, '', 33, null],
      ['Metallkügelchen (Beutel)', 1, 1, 0, 1, '', 33, 1], ['Öl', 7, 3.5, 0, 1, '', 33, 0.5], ['Rucksack', 1, 2.5, 0, 0, '', 33, 2.5], ['Seil', 1, 2.5, 0, 0, '', 33, 2.5], ['Rationen', 5, 5, 0, 1, '', 33, 1], ['Trinkschlauch', 1, 2.5, 0, 1, '', 33, 2.5],
      ['Zunderkästchen', 1, 0.5, 0, 1, '', 33, 0.5], ['Angelausrüstung', 1, 2, 0, 1, '2014', 'kit', null], ['Holzrute', 1, null, 0, 1, '', 45, null], ['Angelsehne (Seide)', 1, null, 0, 1, '', 45, null], ['Korkschwimmer', 1, null, 0, 1, '', 45, null],
      ['Stahlhaken', 1, null, 0, 1, '', 45, null], ['Senkblei', 1, null, 0, 1, '', 45, null], ['Samtköder', 1, null, 0, 1, '', 45, null], ['Netz (engmaschig)', 1, null, 0, 1, '', 45, null], ['Topf, Eisen', 1, 5, 0, 1, 'beide', null, null],
      ['Schaufel', 1, 2.5, 0, 1, 'beide', null, null], ['Gewölbeforscherausrüstung', 1, null, 0, 1, '2024', 'kit', null], ['Brechstange', 1, 2.5, 0, 1, '', 55, 2.5], ['Fackel', 10, 5, 0, 1, '', 55, 0.5], ['Krähenfüße (Beutel)', 1, 1, 0, 1, '', 55, 1],
      ['Öl', 2, 1, 0, 1, '', 55, 0.5], ['Rucksack', 1, 2.5, 0, 1, '', 55, 2.5], ['Seil', 1, 2.5, 0, 0, '', 55, 2.5], ['Rationen', 10, 10, 0, 1, '', 55, 1], ['Trinkschlauch', 1, 2.5, 0, 1, '', 55, 2.5], ['Zunderkästchen', 1, 0.5, 0, 1, '', 55, 0.5],
      ['Rucksack', 1, 2.5, 1, 1, 'beide', null, null], ['Kleidung, Reise', 1, 2, 1, 1, 'beide', null, null], ['Speer', 1, 1.5, 1, 1, '2024', null, null], ['Beschlagene Lederrüstung', 1, 6.5, 1, 1, '2024', null, null]
    ].map(function (x, i) {
      var o = { id: 'rh' + i, name: x[0], qty: x[1], unit: '', weight: x[2], where: x[3] ? 'body' : 'pack', counts: !!x[4], mark: '' };
      if (x[5]) o.ed = x[5]; if (x[6] === 'kit') o.kit = true; else if (x[6] !== null) o.parent = 'rh' + x[6]; if (x[7] !== null) o.per = x[7]; return o;
    });
    return {
      id: 'rhaegar',
      char: {
        name: 'Rhaegar Rhae', race: 'Waldelf', klass: 'Waldläufer', background: 'Volksheld', level: 5, xp: 0,
        abilities: { STR: 10, DEX: 16, CON: 14, INT: 8, WIS: 16, CHA: 12 },
        saveProf: { STR: true, DEX: true }, skillProf: { perception: true, animal: true, survival: true, stealth: true, investigation: true, nature: true },
        hpMax: 40, speed: '10,5 m', armorType: 'studded', armorMagic: 2, shield: true, hitDie: 10, hitDiceMax: 5, darkvision: '18 m',
        armorProf: { light: true, medium: true, shield: true },
        spellAbility: 'WIS', slotsMax: { 1: 4, 2: 2 }, prepMax: 6, load: { mode: 'haus' },
        resources: [{ id: 'rh-magie', name: 'Magie des Monsterjägers', max: 2, reset: 'lang' }],
        bio: {
          alter: '220', geschlecht: 'männlich', gesinnung: 'chaotisch gut', groessenkat: 'mittel', groesse: '1,85 m', gewicht: '40 kg', augen: 'kastanienbraun', haar: 'kupferbraun', haut: 'wettergegerbte Bleiche', portrait: 'img/rhaegar.jpg',
          languages: ['Gemeinsprache', 'Elfisch', 'Drakonisch'], tools: ['Fahrzeuge (Land)'], weapons: ['Einfache Waffen und Kriegswaffen']
        }
      },
      state: { hp: 40, hitDice: 5, prepared: prepared, settings: { spellDamageBonus: 3, damageBonusOn: true }, inv: { coins: { PM: 0, GM: 10, EM: 0, SM: 0, KM: 0 }, items: items } },
      content: {
        spells: spells,
        weapons: [
          { id: 'rh-schleuder', name: 'Antike Schleuder', abil: 'DEX', dice: '1d10', atkBonus: 2, type: 'Wucht', magic: true, range: '40 / 350 m' },
          { id: 'rh-speer', name: 'Speer', abil: 'STR', dice: '1d6', type: 'Stich', range: '3 m, Wurf 6 / 18 m', note: 'Vielseitig (1W8), Wurfwaffe, Meisterschaft: Auslaugen' },
          { id: 'rh-beil', name: 'Beil', abil: 'STR', dice: '1d6', type: 'Hieb', range: '1,5 m, Wurf 6 / 18 m', note: 'Leicht, Wurfwaffe, Meisterschaft: Plagen' }
        ],
        features: [
          { group: 'Unterklasse: Monsterjäger', items: [
            { id: 'rh-uk', name: 'Unterklasse: Monsterjäger', text: 'Fachmann für alles Übernatürliche. Dein Leben gehört dem Kampf gegen das, was nachts umgeht, und gegen alle, die dunkle Magie wirken. Ob Vampir, Drache, Unhold, bösartiges Feenwesen oder eine andere Gefahr mit magischen Kräften: Du findest ihre Spur, kennst ihre Schwächen und beherrschst Kniffe, die über gewöhnliches Jagdhandwerk hinausgehen. So stellst und besiegst du Gegner, an denen andere scheitern.' },
            { id: 'rh-mj', name: 'Magie des Monsterjägers', text: 'Ab Stufe 3 bringt dir diese Unterklasse auf festgelegten Waldläuferstufen je einen weiteren Zauber. Welcher es ist, steht in der Zaubertabelle des Monsterjägers. Für dich ist er ein Waldläuferzauber, er belegt aber keinen Platz unter den Zaubern, die du als Waldläufer kennen darfst.\nBisher: Schutz vor Gut und Böse (Stufe 3) und Zone der Wahrheit (Stufe 5).' },
            { id: 'rh-beute', name: 'Jagdbeute', text: 'Ab Stufe 3 nimmst du einen einzelnen Gegner ins Visier und triffst ihn härter. Mit einer Bonusaktion erklärst du eine Kreatur zu deiner Beute, die höchstens 18 m entfernt ist und die du siehst.\nTriffst du sie mit einer Waffe, kommen beim ersten Treffer jedes Zuges 1W6 Schaden dazu. Die Schadensart ist die der Waffe.\nDie Wirkung bleibt bis zum Ende deiner nächsten kurzen oder langen Rast bestehen. Erklärst du vorher eine andere Kreatur zur Beute, endet sie bei der ersten sofort.', act: 'bonus', dice: '1d6', range: '18 m', duration: 'bis Kreatur besiegt oder kurze/lange Rast beendet' },
            { id: 'rh-sinne', name: 'Jägersinne', text: 'Ab Stufe 3 erkennst du auf magische Weise, womit einem Gegner beizukommen ist. Mit einer Aktion musterst du eine Kreatur, die du siehst und die höchstens 18 m entfernt ist. Sofort weißt du, ob es Schadensarten gibt, gegen die sie immun, resistent oder anfällig ist, und welche das sind.\nSchützt etwas die Kreatur vor Erkenntnismagie, täuscht dich dein Gespür: Es wirkt dann so, als hätte sie keinerlei Immunitäten, Resistenzen oder Anfälligkeiten.\nDu kannst das so oft tun, wie dein Weisheitsmodifikator hoch ist, wenigstens aber einmal. Nach einer langen Rast stehen dir alle Anwendungen wieder zur Verfügung.', act: 'aktion', uses: 3, reset: 'lang', range: '18 m' }
          ] },
          { group: 'Klasse: Waldläufer', items: [
            wald('Bevorzugtes Gelände', { house: 'Wald, Berge', fxSwitch: true, fx: [{ on: ['check:INT', 'check:WIS'], how: 'exp' }] }),
            wald('Erzfeind', { house: 'Drachen', fxSwitch: true, fx: [{ on: ['skill:survival', 'check:INT'], how: 'adv', vs: 'zu Drachen' }] }),
            wald('Kampfstil', { house: 'Bogenschießen: +2 auf Angriffswürfe mit Fernkampfwaffen (bei der Schleuder eingerechnet)' }),
            wald('Zauberwirken'),
            wald('Urtümliche Wahrnehmung', { act: 'aktion', slot: true, range: '1,6 km', house: 'Pro Zaubergrad 1 Minute. Im bevorzugten Gelände 9,5 km statt 1,6 km.' }),
            wald('Waldläuferarchetyp'),
            wald('Zusätzlicher Angriff')
          ] },
          { group: 'Volk: Waldelf', items: elf },
          { group: 'Hintergrund: Volksheld', items: [{ id: 'rh-gast', name: 'Ländliche Gastfreundschaft', text: 'Einfache Leute gewähren dir Unterschlupf und Rast.' }] }
        ]
      }
    };
  }
  /* Reihenfolge = Reihenfolge auf dem Startbildschirm. Wizbolt baut js/profiles.js selbst zusammen. */
  window.WIZ_HEROES = [
    { id: 'wizbolt', name: 'Electrognomus Wizbolt', sub: 'Felsgnom, Magier, Stufe\u00a05', img: 'img/portrait.jpg' },
    { id: 'rangrim', name: 'Rangrim Frostbart', sub: 'Gebirgszwerg, Barde, Stufe\u00a05', img: 'img/rangrim.jpg', make: rangrim },
    { id: 'stoer', name: 'Stör', sub: 'Goliath, Paladin, Stufe\u00a05', img: 'img/stoer.jpg', make: stoer },
    { id: 'olfine', name: 'Olfine', sub: 'Halbelf, Druidin, Stufe\u00a05', img: 'img/olfine.jpg', make: olfine },
    { id: 'rhaegar', name: 'Rhaegar Rhae', sub: 'Waldelf, Waldläufer, Stufe\u00a05', img: 'img/rhaegar.jpg', make: rhaegar } /* ohne img zeigt die Karte den Anfangsbuchstaben */
  ];
})();
