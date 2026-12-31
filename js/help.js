/* Bedienungshilfe hinter dem „?“. Nur Bedienung, keine Spielregeln. Ändert sich ein Knopf in der App, hier den Text mitziehen.
   Aufbau: Schlüssel = Tab (oder 'c-' + Seite der Konfiguration), Einträge = [Überschrift, Erklärung]. */
window.WIZ_HELP = {
  start: ['Erste Schritte', [
    ['Fertigen Charakter nehmen', 'Tippe auf ein Bild, dann öffnet sich dieser Charakter mit allen Werten. Du kannst danach alles ändern.'],
    ['Eigenen Charakter anlegen', '„Neuer Charakter“ führt dich Seite für Seite durch alle Angaben. Mit „Weiter“ kommst du zur nächsten.'],
    ['Charakter mitbringen', 'Hast du schon eine gespeicherte Profildatei, holst du sie mit „Profildatei laden“ herein.']
  ]],
  allgemein: ['Überall', [
    ['Würfeln', 'Tippe auf einen Wert, einen Angriff oder einen Zauber, der Bonus ist schon eingerechnet. Tippst du während der Animation auf den Bildschirm, siehst du sofort das Ergebnis.'],
    ['Nachteil, Normal, Vorteil', 'Vor dem Wurf oben auswählen. Gilt für den nächsten W20-Wurf und springt danach auf „Normal“ zurück. Ein ⚠ erinnert dich an einen Zustand.'],
    ['Leiste unten', 'Links steht dein letzter Wurf. „Verlauf“ zeigt die Würfe davor.'],
    ['Rückgängig', 'Nimmt Schritt für Schritt zurück, was sich an deinem Spielstand geändert hat, zum Beispiel TP oder Zauberplätze. Inventar und Notizen gehören nicht dazu.'],
    ['Charakter bearbeiten', 'Hier änderst du Werte, Zauber, Waffen und Regeln, steigst eine Stufe auf oder legst weitere Charaktere an.'],
    ['Drucken', 'Hinter dem Disketten-Symbol gibt es deinen Charakterbogen auch als PDF in A4. Du wählst aus, was mit aufs Papier soll. Auf dem iPad tippst du danach auf „Drucken oder teilen“ und im Menü auf „Drucken“.'],
    ['Sichern und Laden', 'Das Disketten-Symbol speichert deinen Charakter als Datei. So bringst du ihn auch auf ein anderes Gerät. Die App merkt sich alles nur auf diesem Gerät, sichere also regelmäßig.'],
    ['Mit dem Spielleiter verbinden', 'Das Ketten-Symbol verbindet dich mit dem Kriegsrat deines Spielleiters: Code eingeben, eigene Figur antippen. Er sieht dann TP, Rüstungsklasse, Zustände und Kampfwerte. Deine Initiative erscheint in seiner Reihenfolge; würfelt er für dich, bekommst du den Wert. Greifst du an oder wirkst einen Angriffszauber, wählt ihr das Ziel auf dem Spielergerät mit der Karte; die Animation hier kommt, sobald dort alles fertig ist. Den Schaden bekommt der Spielleiter automatisch, nach einem Waffentreffer würfelst du ihn auf Nachfrage. Grüner Punkt: alles läuft. Gelber Punkt: keine Verbindung oder noch keine Figur gewählt. Ist das Handy gesperrt, sieht er den letzten Stand.']
  ]],
  held: ['Held', [
    ['Schaden und Heilung', '−5, −1, +1 und +5 wirken sofort. Für andere Mengen erst die Zahl eintippen, dann „Schaden“, „Heilung“ oder „Temp. TP“. Mit der Battlemap verbunden kann auch der Spielleiter Schaden oder Heilung schicken; „Rückgängig“ nimmt das nicht zurück.'],
    ['Rasten', '„Kurze Rast“ und „Lange Rast“ füllen auf, was dadurch zurückkommt. Trefferwürfel nutzt du einzeln über „Trefferwürfel nutzen“.'],
    ['Edelsteine', 'Jeder steht für einen Zauberplatz oder eine Aufladung. Antippen verbraucht ihn, noch mal antippen holt ihn zurück. Große Vorräte wie Handauflegen zählst du mit −5, −1, +1 und +5.'],
    ['Rüstungsklasse', 'Antippen, um Rüstung, Schild oder Schutzzauber zu wechseln.'],
    ['Initiative', 'Antippen würfelt. Noch mal antippen: Wert ändern, neu würfeln oder „Kampf beendet“. Solange sie läuft, rückt „Im Kampf“ nach oben.'],
    ['Mit echten Würfeln spielen', 'Auf der Seite „Würfel“ oder beim Bearbeiten unter „Hausregeln und Regelstand“ einstellen. Tippst du dann auf einen Angriff, Zauber oder Wert, steht da zum Beispiel „W20 + 7“. Du würfelst am Tisch, trägst nur die Augen ein, und die App rechnet den Bonus dazu. Lässt du ein Feld leer, würfelt die App.'],
    ['Bonuswürfel', 'Für Würfel, die du von anderen bekommst, zum Beispiel vom Barden oder durch Segnen. Kachel antippen, wählen, wofür er gilt, dann den Würfel. Vor jedem passenden Wurf fragt die App, ob er dazukommen soll. Nimmst du ihn nicht, steht er nach dem Wurf noch unten in der Leiste. Auch Inspiration kannst du vor dem Wurf einsetzen, sie gibt Vorteil. Mit dem Haken „bleibt nach dem Wurf erhalten“ kannst du ihn bei jedem Wurf nutzen, bis du ihn entfernst oder rastest.'],
    ['Zustände', 'Antippen schaltet sie ein und aus. Darunter siehst du, was sie bewirken. Vorteil oder Nachteil stellst du selbst ein.'],
    ['Im Kampf', 'Auf den Namen der Waffe tippen würfelt den Angriff. Tippst du danach auf „Getroffen“, fällt der Schaden sofort. Nur bei einem kritischen Treffer wirst du gefragt, ob die Würfel verdoppelt werden. Mit dem Feld neben der Waffe würfelst du Schaden auch einzeln. Tippst du auf einen Zauber, öffnet sich seine Karte.'],
    ['Merkmale mit Zauberplatz', 'Steht dort „kostet einen Zauberplatz“, wählst du beim Antippen den Grad. Der Platz wird abgezogen. Ohne freien Platz geht es nicht.'],
    ['Merkmale zum Einschalten', 'Die Kachel zeigt „An“ oder „Aus“. Eingeschaltet zählt die Wirkung bei jedem passenden Wurf. Benutzt du das Merkmal unter „Im Kampf“, schaltet es sich selbst ein, eine Rast schaltet es aus.'],
    ['Kritischer Schaden', 'Haken bei „Nächster Schaden kritisch“ setzen, dann den Schaden würfeln.'],
    ['Zugleiste', 'Hakt ab, was du in deinem Zug schon benutzt hast. Ist eine Aktion verbraucht, kommt ein Hinweis und es wird nicht gewürfelt. Hast du mehrere Angriffe pro Aktion, zählt sie mit („1 von 2“). Die Zahl stellst du unter „Charakter bearbeiten“, „Regeln“ ein. Tippe auf ein Feld, um es wieder frei zu machen, „Neuer Zug“ macht alles frei. Bist du mit dem Kriegsrat (ab v78) verbunden, siehst du Runde, wer dran ist und deine Restbewegung, und die Leiste wird zu Beginn deines Zugs von selbst frei. „Zug beenden“ sagt dem Spielleiter Bescheid; weiter schaltet er.'],
    ['Begleiter', 'Eigene Karte mit TP und Würfen. Bist du mit dem Kriegsrat verbunden und steht dort eine Figur mit seinem Namen, folgt er dir auf der Karte: „Bleib hier“ und „Komm mit“ stehen unter seinen TP. Schaden vom Spielleiter kommt hier an, und du wirst gewarnt, wenn er nicht hinterherkommt. Antippen der Kopfzeile klappt sie zu. Schaden gegen Empfindlichkeit oder Resistenz rechnest du selbst um. Eine lange Rast füllt die TP auf. Seine Angriffe zielen wie deine auf der Battlemap, wenn dort eine Figur mit seinem Namen steht. Anlegen kannst du Begleiter unter „Charakter bearbeiten“.'],
    ['Attribute und Fertigkeiten', 'Ganz unten. Antippen würfelt Probe, Rettungswurf oder Fertigkeit. Ein gefüllter Punkt heißt „geübt“.'],
    ['Nur zuschauen', 'Sperrt Würfe, Zauber und TP, damit nichts aus Versehen passiert. Oben mit „Beenden“ wieder aufheben.']
  ]],
  charakter: ['Charakter', [
    ['Bereiche', 'Oben wechselst du zwischen Persönlichem, Aussehen, Geschichte und mehr.'],
    ['Ausfüllen', 'Einfach ins Feld tippen und schreiben. Gespeichert wird automatisch.'],
    ['Feste Angaben', 'Volk, Klasse, Hintergrund und die Bilder änderst du unter „Charakter bearbeiten“, „Grundwerte“.'],
    ['Sprung', 'Zeigt, wie weit und hoch du springst. Die Formel stellst du unter „Charakter bearbeiten“, „Regeln“ um.']
  ]],
  zauber: ['Zauber', [
    ['Zauber lesen', 'Auf den Namen tippen klappt die Beschreibung auf und wieder zu.'],
    ['Vorbereiten', 'Den Haken rechts am Zauber setzen. Oben steht, wie viele du schon vorbereitet hast.'],
    ['Wirken', 'Karte öffnen, Grad wählen, „Wirken“ antippen. Die App verbraucht den Platz, würfelt und merkt sich die Konzentration.'],
    ['Als Ritual wirken', 'Verbraucht keinen Zauberplatz. Der Knopf erscheint nur bei Ritualen.'],
    ['Gegenstand in der Hand', 'Hat dein Charakter zum Beispiel eine Trommel oder Sichel, die beim Zaubern hilft, schaltest du den Bonus hier und auf der Seite „Held“ ein und aus.'],
    ['Einzelne Würfe', 'Die Knöpfe ganz unten auf der Karte würfeln nur, ohne einen Platz zu verbrauchen.'],
    ['Zauberplätze', 'Ein Edelstein ist ein Platz. Antippen verbraucht ihn oder holt ihn zurück.'],
    ['Finden', 'Filter nach Grad, Vorbereitet, Ritual oder Konzentration, oder ins Suchfeld tippen.'],
    ['Neue Zauber', 'Unter „Charakter bearbeiten“, „Zauber“: aus der Bibliothek holen oder selbst anlegen.']
  ]],
  wuerfel: ['Würfel', [
    ['Schnell würfeln', 'Anzahl und Bonus einstellen, dann auf den Würfel tippen. Der W2 ist eine Münze.'],
    ['Eigene Formel', 'Zum Beispiel 2W6+3 oder 1W20-1 eintippen und „Würfeln“ drücken.'],
    ['Vorteil und Nachteil', 'Wirken hier nur, wenn du einen einzelnen W20 würfelst.'],
    ['Zuletzt gewürfelt', 'Zeigt deine letzten zwölf Würfe mit den einzelnen Augenzahlen.']
  ]],
  merkmale: ['Merkmale', [
    ['Lesen', 'Auf ein Merkmal tippen klappt den Text auf.'],
    ['Benutzen', 'Merkmale mit Würfeln, Aufladungen oder einer Aktionsart findest du auf der Seite „Held“ unter „Im Kampf“.'],
    ['Ändern oder ergänzen', 'Unter „Charakter bearbeiten“, „Merkmale“.']
  ]],
  inventar: ['Inventar', [
    ['Hinzufügen', '„Aus Liste wählen“ bringt das Gewicht gleich mit. Alles andere legst du über „Eigener Gegenstand“ an.'],
    ['Ändern oder löschen', 'Auf den Namen des Gegenstands tippen.'],
    ['Anzahl', 'Mit − und + ändern. Das Gewicht rechnet sich mit.'],
    ['Beschreibung und Wirkung', 'Auf den Namen tippen. Mit „Wirkung hinzufügen“ gibt der Gegenstand Bonus, Vorteil oder Nachteil, solange er angezogen oder in Benutzung ist.'],
    ['Anziehen und Benutzen', 'Knopf in der Zeile oder Kachel auf der Seite „Held“. Der Gegenstand wandert dabei an den Körper. Die Rüstungsklasse deiner Rüstung stellst du weiter auf „Held“ ein.'],
    ['Doppelte Gegenstände', 'Fügst du etwas hinzu, das du schon hast, zählt die App es dazu oder fragt nach.'],
    ['Markieren', 'Auf den Namen tippen und eine Markierung wählen, zum Beispiel „Magisch“ oder „Besonders“. Oben kannst du dann nur markierte Gegenstände anzeigen.'],
    ['Sortieren', 'Wie hinzugefügt, alphabetisch oder nach Art. Passt die automatische Art nicht, stellst du sie beim Gegenstand um.'],
    ['Ort wechseln', 'Die Taste „Sonst.“, „Rucksack“ oder „Körper“ antippen, sie schaltet jeweils einen Ort weiter.'],
    ['Haken links', 'Mit Haken zählt der Gegenstand zur Last. Nimm ihn heraus, wenn du etwas nicht bei dir trägst.'],
    ['Auspacken', 'Macht aus einem Ausrüstungspaket einzelne Gegenstände.'],
    ['Münzen', 'Mit − und + oder direkt die Zahl eintippen. Mit dem Haken darunter zählen Münzen zur Last.'],
    ['Lastgrenzen', 'Stellst du unter „Charakter bearbeiten“, „Regeln“ ein. Bist du belastet, sinkt die Bewegungsrate auf der Seite „Held“ von selbst. Nachteil stellst du selbst ein.']
  ]],
  notizen: ['Notizen', [
    ['Neue Notiz', 'Legt oben einen leeren Eintrag an, zum Beispiel einen pro Spielabend.'],
    ['Schreiben', 'In Titel oder Textfeld tippen. Gespeichert wird automatisch.'],
    ['Löschen', 'Die App fragt vorher nach. Danach ist die Notiz weg, auch „Rückgängig“ holt sie nicht zurück.']
  ]],
  'c-profile': ['Meine Charaktere', [
    ['Wechseln', '„Öffnen“ wechselt zu einem anderen Charakter. Jeder behält seinen eigenen Spielstand.'],
    ['Neu anlegen', '„Neuen Charakter anlegen“ beginnt leer. „Profil duplizieren“ macht eine Kopie vom aktuellen.'],
    ['Aus eurer Runde', 'Fertige Charaktere, die auf diesem Gerät noch fehlen. Antippen holt sie dazu.'],
    ['Stufe aufsteigen', 'Der Aufstieg führt dich durch TP, Zauberplätze und neue Merkmale. „Aufstieg zurücknehmen“ geht, bis du die App schließt.'],
    ['Löschen', 'Entfernt den Charakter von diesem Gerät. Speichere ihn vorher über das Disketten-Symbol, falls du ihn noch brauchst.'],
    ['Fertig', '„Konfiguration abschließen“ oben rechts bringt dich zurück zum Spielen.']
  ]],
  'c-basis': ['Grundwerte', [
    ['Schnellstart', 'Klasse, Spezies und Hintergrund oben auswählen, dann füllt die App die passenden Felder aus. Alles lässt sich danach ändern.'],
    ['Unterklasse', 'Neben der Klasse auf „Auswählen“ tippen, dort stehen auch Schulen, Schwüre und Zirkel. Einen eigenen Namen schreibst du direkt ins Feld. Fehlt sie noch, fragt der Stufenaufstieg danach.'],
    ['Reihenfolge', 'Trage Attribute und Stufe ein, bevor du die Klasse wählst, dann stimmt das berechnete TP-Maximum.'],
    ['Rüstung', 'Bei einer Rüstung aus der Liste rechnet die App die Rüstungsklasse selbst aus.'],
    ['Bilder', 'Porträt und Gruppenbild wählst du ganz unten aus deinen Fotos.']
  ]],
  'c-uebung': ['Übungen', [
    ['Fertigkeiten', 'Bei jeder „geübt“ oder „Expertise“ wählen. Den Bonus rechnet die App selbst aus.'],
    ['Sprachen und Werkzeuge', 'Antippen wählt sie aus. Fehlt etwas, schreib es ins Feld darunter und tippe auf „Dazu“.']
  ]],
  'c-magie': ['Magie und Ressourcen', [
    ['Zauberattribut', 'Daraus rechnet die App Zauber-SG und Zauberangriff aus. Macht ein Gegenstand beides besser, trage ihn bei „Bonus durch Gegenstand“ ein. Auf den Seiten „Held“ und „Zauber“ schaltest du dann um, ob du ihn in der Hand hast.'],
    ['Zauberplätze', 'Trage ein, wie viele Plätze du je Grad höchstens hast.'],
    ['Ressourcen', 'Für alles, was du abzählst. „Zurück nach“ legt fest, welche Rast es auffüllt. Die Kästchen erscheinen auf der Seite „Held“.']
  ]],
  'c-zauber': ['Zauber anlegen', [
    ['Aus Bibliothek', 'Suchen und hinzufügen, Beschreibung und Würfe sind schon dabei.'],
    ['Selbst anlegen', 'Für Zauber, die in der Bibliothek fehlen. Kennt die App den Namen, bietet sie dir die Werte an.'],
    ['Ändern oder löschen', 'Auf den Zauber in der Liste tippen.']
  ]],
  'c-waffen': ['Waffen', [
    ['Aus Liste', '„Waffe aus Liste wählen“ füllt Schaden, Reichweite und Attribut aus. Prüfe danach, ob „geübt“ stimmt.'],
    ['Reichweite', 'Nahkampf und Fernkampf oder Wurf getrennt auswählen. „Dazurechnen“ und „Abziehen“ ändern alle Entfernungen um die eingetragenen Meter.'],
    ['Eigene Waffe', 'Schadenswürfel stellst du mit den Tasten +W4 bis +W20 zusammen.'],
    ['Magische Waffen', 'Einen Bonus trägst du bei „Zusätzlicher Angriffsbonus“ und bei den Schadenswürfeln als Modifikation ein.'],
    ['Aktionsart', 'Bestimmt, in welcher Spalte die Waffe unter „Im Kampf“ steht.']
  ]],
  'c-merkmale': ['Merkmale anlegen', [
    ['Vorlagen', 'Klassenmerkmale, Unterklassen, Hintergründe und Talente holst du über die Knöpfe unten.'],
    ['Aus Text einfügen', 'Kopierten Text einfügen, jede Überschrift in eine eigene Zeile. Die App macht einzelne Merkmale daraus. Der Text bleibt auf deinem Gerät.'],
    ['Aktionsart, Würfel, Aufladungen', 'Damit erscheint das Merkmal auf der Seite „Held“ zum Antippen.'],
    ['Reichweite', 'Steht dann direkt unter „Im Kampf“ und neben dem Namen. Erkennt die App sie im Text, bietet sie dir den Wert zum Übernehmen an.'],
    ['Verbraucht einen Zauberplatz', 'Haken setzen, wenn das Merkmal Zauberplätze kostet. Alte Aufladungen entfernt die App dabei.'],
    ['Wirkung auf Würfe und Werte', 'Bonus, Vorteil, Nachteil oder doppelter Übungsbonus auf Rettungswürfe, Attribute, Fertigkeiten, Initiative, Angriffe, Waffenschaden oder Rüstungsklasse. Ein Bonus kann eine feste Zahl oder Würfel sein, zum Beispiel 1W6 auf den Waffenschaden für den Hinterhältigen Angriff oder 1W4 auf Rettungswürfe. Unter „Worauf“ kannst du mehrere auswählen. Die App rechnet es selbst mit ein. Gilt es nur in einem Fall, bekommt es auf „Held“ einen eigenen Knopf. Mit Schalter wirkt es nur, solange du es einschaltest.'],
    ['Auswahlmöglichkeiten', 'Mit Komma getrennt eintragen. Jede wird unter „Im Kampf“ ein eigener Knopf.']
  ]],
  'c-begleiter': ['Begleiter anlegen', [
    ['Werte', 'Trage Rüstungsklasse, TP und Modifikatoren ein. Der Begleiter erscheint dann mit eigener Karte auf der Seite „Held“.'],
    ['Angriffe und weitere Würfe', 'Jeder Eintrag wird ein eigener Knopf. Mit Schadenswürfeln kommt ein zweiter Knopf für den Schaden dazu.'],
    ['Zähler', 'Für alles, was du beim Begleiter mitzählen willst.']
  ]],
  'c-regeln': ['Regeln', [
    ['Besondere Fähigkeiten', 'Haken setzen, dann rechnet die App sie bei jedem passenden Wurf mit ein.'],
    ['Hausregeln', 'Zum Beispiel Sprungformel oder fester Bonus auf Zauberschaden.'],
    ['Animationen und Ton', 'Würfel, Effekte, TP-Animationen und Ton lassen sich einzeln ausschalten.'],
    ['Vorteil auf Rettungswürfe', 'Trage ein, wogegen dein Charakter Vorteil hat. Auf der Seite „Held“ bekommt er dafür einen eigenen Knopf beim passenden Attribut.'],
    ['Traglast', 'Trage die Grenzen selbst ein oder nimm die Formel eurer Runde.']
  ]]
};
