/* Inhalte der Ausrüstungen aus den Systemreferenzdokumenten 5.1 (2014) und 5.2.1 (2024)
   von Wizards of the Coast LLC, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/legalcode.de). */
window.WIZ_PACKS = {
  'Diplomatenausrüstung': {
    '2014': 'Truhe, 2 Behälter für Karten und Schriftrollen, feine Kleidung, Tinte, Tintenstift, Lampe, 2 Flaschen Öl, 5 Blatt Papier, Parfüm, Siegelwachs, Seife',
    '2024': '2 Karten- oder Schriftrollenbehälter, feine Kleidung, Lampe, 4 Flaschen Öl, 5 Bögen Papier, Parfüm, 5 Bögen Pergament, Tinte, 5 Tintenfüller, Truhe, Zunderkästchen' },
  'Einbrecherausrüstung': {
    '2014': 'Rucksack, Beutel mit 1.000 Metallkügelchen, 3 m Schnur, Glocke, 5 Kerzen, Brechstange, Hammer, 10 Kletterhaken, Blendlaterne, 2 Flaschen Öl, 5 Tagesrationen, Zunderkästchen, Wasserschlauch, Hanfseil (15 m)',
    '2024': 'Abdeckbare Laterne, Brechstange, Glocke, 10 Kerzen, Metallkügelchen, 7 Flaschen Öl, Rucksack, Seil, 5 Tagesrationen, Trinkschlauch, Zunderkästchen' },
  'Entdeckerausrüstung': {
    '2014': 'Rucksack, Schlafsack, Reisegeschirr, Zunderkästchen, 10 Fackeln, 10 Tagesrationen, Wasserschlauch, Hanfseil (15 m)',
    '2024': '10 Fackeln, 2 Flaschen Öl, Rucksack, Schlafsack, Seil, 10 Tagesrationen, Trinkschlauch, Zunderkästchen' },
  'Gelehrtenausrüstung': {
    '2014': 'Rucksack, Buch mit Überlieferungen, Tinte, Tintenstift, 10 Blätter Pergament, kleiner Beutel mit Sand, kleines Messer',
    '2024': 'Buch, Lampe, 10 Flaschen Öl, 10 Bögen Pergament, Rucksack, Tinte, Tintenfüller, Zunderkästchen' },
  'Gewölbeforscherausrüstung': {
    '2014': 'Rucksack, Brechstange, Hammer, 10 Kletterhaken, 10 Fackeln, Zunderkästchen, 10 Tagesrationen, Wasserschlauch, Hanfseil (15 m)',
    '2024': 'Brechstange, 10 Fackeln, Krähenfüße, 2 Flaschen Öl, Rucksack, Seil, 10 Tagesrationen, Trinkschlauch, Zunderkästchen' },
  'Priesterausrüstung': {
    '2014': 'Rucksack, Decke, 10 Kerzen, Zunderkästchen, Klingelbeutel, 2 Blöcke Weihrauch, Räuchergefäß, Gewand, 2 Tagesrationen, Wasserschlauch',
    '2024': 'Decke, Lampe, Rucksack, Robe, 7 Tagesrationen, Weihwasser, Zunderkästchen' },
  'Unterhaltungskünstler-Ausrüstung': {
    '2014': 'Rucksack, Schlafsack, 2 Kostüme, 5 Kerzen, 5 Tagesrationen, Wasserschlauch, Verkleidungsausrüstung',
    '2024': 'Blendlaterne, Glocke, 3 Kostüme, 8 Flaschen Öl, Rucksack, Schlafsack, Spiegel, 9 Tagesrationen, Trinkschlauch, Zunderkästchen' },
  'Kletterausrüstung': {
    '2014': 'Kletterhaken, Steigeisen, Kletterhandschuhe, Klettergurt',
    '2024': 'Gurtzeug, Handschuhe, Kletterhaken, Steigeisen' },
  'Angelausrüstung': { '2014': 'Holzrute, seidene Angelsehne, Korkschwimmer, Stahlhaken, Senkblei, Samtköder, engmaschiges Netz' },
  'Heilerausrüstung': { '2014': 'Ledertasche mit Bandagen, Salben und Schienen (10 Anwendungen)' }
};
/* Zeilen „Inhalt …“ für einen Gegenstand; ohne bekannten Regelstand werden beide gezeigt. */
window.WIZ_packLines = function (name, ed) {
  var p = window.WIZ_PACKS[name];
  if (!p) return [];
  var eds = p[ed] ? [ed] : Object.keys(p).sort();
  return eds.map(function (e) { return 'Inhalt (' + e + '): ' + p[e]; });
};
