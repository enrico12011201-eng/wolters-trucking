'use strict';
// =====================================================================
//  Wolters Trucking – Tageszeitung „Der Brummi-Bote“
//  Alle Politiker, Parteien und Firmen in der Satire sind frei erfunden.
//  „Heute vor … Jahren“ enthält echte geschichtliche Ereignisse.
// =====================================================================

const POLITIK = [
  ['Schlagloch verspricht: Alle Baustellen bis 2090 fertig', 'Verkehrsminister Gustav Schlagloch (Partei der Pünktlichen Pendler) zeigte sich zuversichtlich: „Wir liegen voll im Zeitplan. Also im Zeitplan von 1987.“'],
  ['Bundestag debattiert 14 Stunden über Formular-Größen', 'Am Ende einigte man sich auf einen Kompromiss: ein neues Formular, mit dem man die Größe von Formularen beantragen kann.'],
  ['Digitalminister Funkloch findet Funkloch – im eigenen Büro', 'Kai Funkloch (Bund der Breitband-Hoffnung) will den Fall prüfen lassen. Die Antwort soll per Brieftaube kommen.'],
  ['Kanzlerin Endlos hält kürzeste Rede ihrer Amtszeit', 'Dr. Erika Endlos sprach diesmal nur 3 Stunden und 40 Minuten. Mehrere Abgeordnete wachten danach erholt auf.'],
  ['Finanzminister: „Kasse leer, aber ordentlich aufgeräumt“', 'Bernd Pfennigfuchser präsentierte stolz den Haushalt. Die Opposition bemängelte, dass die Zahlen mit Bleistift geschrieben waren – „zum Wegradieren“.'],
  ['Grünspan will Autobahnen begrünen', 'Umweltministerin Grete Grünspan freut sich: „Auf manchen Baustellen wächst schon seit Jahren Gras. Wir sind also Vorreiter.“'],
  ['Opposition stimmt gegen eigenen Antrag', 'Oppositionsführer Horst Dagegen erklärte: „Wir sind grundsätzlich gegen alles. Da kann man keine Ausnahmen machen.“'],
  ['Kommission zum Abbau von Kommissionen gegründet', 'Die neue Kommission soll in fünf Jahren einen Bericht vorlegen. Dafür werden drei Unterkommissionen gegründet.'],
  ['Regierung verspricht schnelles Internet', 'Die frohe Botschaft erreichte die Redaktion pünktlich – per Fax.'],
  ['Streit im Parlament: Fährt man im Kreisverkehr links oder rechts herum?', 'Nach sieben Lesungen vertagte sich der Ausschuss. Bis dahin gilt: einfach so lange im Kreis fahren, bis es jemand weiß.'],
  ['Minister fällt durch LKW-Prüfung', 'Gustav Schlagloch scheiterte beim Rückwärts-Einparken. Seine Erklärung: „Der Spiegel war parteipolitisch falsch eingestellt.“'],
  ['Wahlkampf: Kandidaten versprechen, Versprechen zu halten', 'Experten sprechen von einer „mutigen, aber riskanten Strategie“.'],
  ['Gesetz geplant: Rastplatz-Kaffee soll nach Kaffee schmecken', 'Die Rastplatz-Wirtschaft warnt vor „unabsehbaren Folgen“ und verlangt eine Übergangsfrist bis 2045.'],
  ['Steuererklärung passt jetzt auf einen Bierdeckel', 'Pfennigfuchser: „Man muss nur sehr, sehr klein schreiben. Lupen gibt es beim Finanzamt – gegen Gebühr.“'],
  ['Gipfel in Brüssel: Einigung nach 19 Stunden', 'Die Staats- und Regierungschefs einigten sich auf einen Termin für den nächsten Gipfel. Kaffee und Brötchen waren danach aus.'],
  ['Neuer Super-Blitzer blitzt sogar im Stau', 'Das Verkehrsministerium ist begeistert: „Endlich lohnt sich der Stau auch für die Staatskasse.“'],
  ['Dieselpreis-Gipfel: Regierung rät zum Schieben', 'Pfennigfuchser: „Wer schiebt, spart Diesel und bleibt fit. Das ist Gesundheits- und Finanzpolitik in einem.“'],
  ['Abgeordneter schläft im Plenum ein', 'Kollegen aus allen Fraktionen nannten es „die vernünftigste Entscheidung des Tages“.'],
  ['Umleitung der Umleitung bekommt eigene Umleitung', 'Das Straßenbauamt spricht von einem „Meisterwerk der Verkehrsführung“. Navigationsgeräte melden sich krank.'],
  ['Bundesamt für Schilder zählt alle Schilder', 'Mit einem Ergebnis wird 2031 gerechnet. Für das Zählen wurden 400 neue Schilder aufgestellt.'],
  ['Finanzminister kauft Dienstwagen bei Ronny Rabatt', 'Pfennigfuchser: „Ich habe hart verhandelt.“ Ronny Rabatt: „Er hat den doppelten Preis gezahlt und sich bedankt.“'],
  ['Kanzlerin besucht Autohof', 'Dr. Endlos lobte die Currywurst und versprach eine „Wurst-Offensive für ganz Deutschland“. Die Opposition ist dagegen.'],
  ['Schlagloch eröffnet Brücke – sie endet im Nichts', '„Die zweite Hälfte kommt in der nächsten Legislaturperiode“, sagte der Minister und durchschnitt feierlich das Band.'],
  ['Tempolimit-Streit beigelegt', 'Die Koalition einigte sich auf die Formel: „So schnell, wie der Stau es zulässt.“ Beide Seiten sprechen von einem Sieg.'],
  ['Haushaltsloch entdeckt', 'Verkehrsminister Schlagloch will es asphaltieren lassen. „Mit Löchern kenne ich mich aus.“'],
  ['Neue Behörde prüft, ob neue Behörden nötig sind', 'Das Ergebnis der ersten Prüfung: Ja. Die Behörde stellt 200 Mitarbeiter ein.'],
  ['Funkloch-Karte veröffentlicht', 'Die Karte kann leider nur dort heruntergeladen werden, wo es kein Funkloch gibt. Bisher hat sie niemand gesehen.'],
  ['Parlament führt Lkw-Spur für Reden ein', 'Langsame Reden müssen künftig rechts bleiben. Kanzlerin Endlos hat die Spur bereits für sich reserviert.'],
  ['Regierung plant Feiertag für Fernfahrer', 'Er soll auf einen Sonntag fallen – „da dürfen die Lastwagen ja sowieso nicht fahren“, so Schlagloch.'],
  ['Opposition fordert mehr Opposition', 'Horst Dagegen: „Wir sind zu wenige, um gegen alles zu sein. Wir brauchen Verstärkung.“'],
  ['Pünktlichkeits-Rekord bei der Bahn gefeiert', 'Bahn-Chef Dieter Verspätung: „Wir waren fast so pünktlich, wie wir es angekündigt hatten, dass wir es ankündigen.“'],
  ['Maut für Schubkarren? Ministerium dementiert halbherzig', 'Ein Sprecher sagte: „Ausschließen kann man in der Politik nie etwas. Außer Mehrheiten.“'],
];

const RUECKSPIEGEL = [
  'Es gibt Dinge, die sind ewig: die Sterne, die Liebe und die Baustelle auf der A7. Letztere hat inzwischen eine eigene Postleitzahl, einen Kegelverein und feiert nächstes Jahr Silberhochzeit mit dem Schild „Wir bauen für Sie“. Für wen genau, verrät das Schild nicht. Vielleicht für unsere Enkel. Oder für deren Enkel.',
  'Das Navigationsgerät ist der einzige Beifahrer, der nie müde wird, immer recht hat und trotzdem ständig „Bitte wenden“ sagt. In langen Ehen nennt man so etwas Gewohnheit. Unser Rat: Ruhig nicken, weiterfahren und am Rastplatz einen Kaffee trinken. Das Navi wartet. Es hat ja sonst nichts vor.',
  'Die Politik hat ein neues Lieblingswort: „zeitnah“. Zeitnah heißt nicht sofort, nicht morgen und auch nicht nächste Woche. Zeitnah heißt: irgendwann, wenn alle es vergessen haben. Fernfahrer kennen das von Lieferterminen. Der Unterschied: Wer als Fahrer „zeitnah“ liefert, bekommt Ärger. Wer als Minister „zeitnah“ liefert, bekommt einen Orden.',
  'Was wäre Deutschland ohne seine Formulare? Für jedes Formular gibt es ein Antragsformular, und für das Antragsformular gibt es eine Ausfüllhilfe, die man leider nur mit einem weiteren Formular bekommt. Neulich wollte jemand ein Formular abschaffen. Er musste dafür drei Formulare ausfüllen. Das vierte liegt noch beim Amt.',
  'Der Rastplatz-Kaffee ist ein Wunder der Natur. Er ist gleichzeitig zu heiß, zu dünn und zu teuer. Wissenschaftler rätseln seit Jahren, wie das physikalisch möglich ist. Fernfahrer rätseln nicht. Sie trinken ihn trotzdem. Denn ehrlich gesagt: Ohne ihn wäre die Strecke Hamburg–München nur halb so spannend.',
  'Wieder einmal haben Politiker aller Parteien versprochen, „den Gürtel enger zu schnallen“. Beim Blick auf das letzte Kantinenessen im Bundestag fragt man sich allerdings: welchen Gürtel? Fernfahrer schnallen ihren Gürtel übrigens jeden Tag – den Sicherheitsgurt. Das ist zwar weniger symbolisch, aber deutlich wirksamer.',
  'Der Stau hat einen schlechten Ruf. Dabei ist er der Ort, an dem Deutschland zur Ruhe kommt. Man lernt seine Nachbarn kennen, hört Radio, isst die Brote, die eigentlich fürs Mittagessen gedacht waren. Wenn der Stau sich auflöst, ist man fast ein bisschen traurig. Aber nur fast. Und nur ganz kurz.',
  'Neulich im Bundestag: Ein Abgeordneter fragte, wie viele Brücken in Deutschland marode sind. Die Antwort des Ministeriums: „Mehr als null.“ Das ist ehrlich, das ist präzise, und es ist vor allem eines: typisch. Die Brücken selbst wurden übrigens nicht gefragt. Die hätten sicher mehr zu erzählen gehabt.',
  'Der Sommer kommt, und mit ihm die Wohnwagen. Sie fahren auf der Autobahn gemütlich 80, überholen sich gegenseitig mit 81 und sorgen dafür, dass Fernfahrer ihre Geduld trainieren. Man sollte das als olympische Disziplin einführen: Geduld-Fahren. Deutschland hätte gute Chancen auf Gold. Und auf Silber. Und auf Bronze.',
  'Die Regierung will Bürokratie abbauen. Dafür wurde ein Ausschuss gebildet, der einen Plan erarbeitet, der in einer Kommission beraten wird, deren Ergebnis ein Gutachten prüft. Kritiker sagen, das sei selbst Bürokratie. Die Regierung widerspricht: Es sei „Bürokratieabbau-Bürokratie“, und das sei etwas völlig anderes.',
];

const WITZE = [
  'Fragt der Chef: „Warum kommen Sie zu spät?“ – Der Fahrer: „Die Umleitung hatte eine Umleitung.“',
  'Was sagt ein Reifen zum anderen nach der Panne? – „Ich bin total platt.“',
  'Mein Navi und ich sind wie ein altes Ehepaar: Es sagt „Bitte wenden“, und ich tu’s nicht.',
  'Wie nennt man einen Fernfahrer, der nie Pause macht? – Ein Gerücht.',
  'Ein Politiker verspricht: „Nach der Wahl wird alles anders!“ – Ein Bürger: „Das haben Sie letztes Mal auch gesagt.“ – „Und? Ist es etwa nicht anders geworden?“',
  'Warum fahren Spediteure so gern nach Kassel? – Weil schon im Namen „Kasse“ steht.',
  'Was ist der Lieblingssport von Ministern? – Weitsprung über Haushaltslöcher.',
  'Treffen sich zwei Lastwagen im Stau. Sagt der eine: „Na, auch hier?“ – Sagt der andere: „Schon seit Dienstag.“',
  'Der Fahrlehrer fragt: „Was machen Sie bei Glatteis?“ – „Ich bleib zu Hause und koch Tee.“',
  'Wie viele Beamte braucht man, um eine Glühbirne zu wechseln? – Das wird gerade in einer Kommission geprüft.',
  'Warum hat der Lastwagen nie Hunger? – Er hat ja immer einen vollen Tank.',
  'Ronny Rabatt schwört: „Bei mir gibt’s keine Tricks!“ – Das war der erste Trick.',
  'Fragt der Polizist: „Haben Sie getrunken?“ – Fahrer: „Ja, Rastplatz-Kaffee.“ – Polizist: „Oh. Dann gute Besserung.“',
  'Warum lieben Abgeordnete lange Sitzungen? – Weil man im Sitzen so gut schlafen kann.',
  'Was ist kürzer als eine Rede der Kanzlerin? – Alles.',
  'Was macht ein Lastwagen am Wochenende? – Sonntags-Fahrverbot. Er macht also, was alle machen: Ausschlafen.',
];

const KLEINANZEIGEN = [
  'Verkaufe Duftbaum „Waldfrische“, kaum benutzt, riecht noch leicht nach Wald. VB 2 €.',
  'Suche Beifahrer, der NICHT mitsingt. Chiffre 0815.',
  'RONNYS LASTWAGEN-PARADIES: So günstig, dass ich selbst staune! Heute 0 % Ehrlichkeits-Zuschlag!',
  'Gefunden: ein Navi, das sich nie verfährt. Gehört vermutlich niemandem.',
  'Tausche Wackeldackel gegen Thermoskanne. Dackel nickt noch zuverlässig.',
  'Fernfahrer (52) sucht Frau, die Rastplätze genauso liebt wie er. Bild vom Lieblings-Autohof erwünscht.',
  'Biete: 300 Kassetten mit Schlagern. Suche: Kassettenrekorder.',
  'Zu verschenken: ein Kreisverkehr-Modell (1:87). Dreht sich immer im Kreis.',
  'Kurs „Rückwärts einparken mit Anhänger“ – auch für Minister geeignet. Anmeldung im Brummi-Bote.',
  'Wer hat meine Thermoskanne auf dem Rastplatz Kassel-Ost gesehen? Sie ist grün und sehr vermisst.',
  'Verkaufe CB-Funkgerät. Es rauscht nur noch ein bisschen. Und ein bisschen mehr.',
  'Achtung: Hupe zu verkaufen. Sehr laut. Nachbarn bitte nicht fragen.',
];

// ---------- Mehr Lesestoff ----------
POLITIK.push(
  ['Ministerium testet Ampel, die immer grün ist', 'Gustav Schlagloch: „Ein voller Erfolg – bis auf die Kreuzung.“ Die Kreuzung wird derzeit noch aufgeräumt.'],
  ['Rentenminister verspricht: Rente kommt sicher', 'Auf Nachfrage präzisierte er: „Sicher ist, dass sie irgendwann kommt. Wann, wie viel und an wen, ist noch offen.“'],
  ['Bundestag beschließt Kaffeepausen-Pflicht', 'Die Abstimmung musste dreimal unterbrochen werden – wegen Kaffeepause.'],
  ['Neue Regel: Baustellen dürfen nur noch 500 km lang sein', 'Das Straßenbauamt kündigte Widerstand an: „Kreativität darf man nicht begrenzen.“'],
  ['Schlagloch will Schlaglöcher zählen lassen', 'Der Minister betonte, es gehe „nicht um mich persönlich“. Gezählt wird mit einem Zollstock pro Bundesland.'],
  ['Regierung kauft 10.000 Dienstfahrräder', 'Leider wurden die Räder ohne Pedale geliefert. Ein Ausschuss prüft, ob Pedale überhaupt notwendig sind.'],
  ['Opposition fordert Ende der Opposition gegen die Opposition', 'Horst Dagegen war dagegen.'],
  ['Kanzlerin Endlos verliert Redemanuskript – spricht trotzdem 5 Stunden', 'Kritiker meinen, man habe keinen Unterschied bemerkt.'],
  ['Pfennigfuchser findet 50 Cent unter dem Sofa', 'Der Finanzminister sprach von einem „Durchbruch in der Haushaltspolitik“ und kündigte eine Sondersitzung an.'],
  ['Beamte streiken – niemand merkt es', 'Ein Sprecher der Gewerkschaft zeigte sich enttäuscht: „Wir hatten mit mehr Aufmerksamkeit gerechnet.“'],
);
RUECKSPIEGEL.push(
  'Früher hatte jeder Fernfahrer einen Straßenatlas. Der war so dick wie ein Telefonbuch, und Deutschland ging immer genau zwischen zwei Seiten verloren. Heute haben wir Navis. Die sind dünner, wissen alles – und schicken einen trotzdem durch ein Dorf mit 14 Einwohnern und einem Kuhstall. Der Fortschritt hat eben auch seine ländlichen Seiten.',
  'Die Butterbrotdose ist das unterschätzteste Werkzeug des Fernverkehrs. Sie wiegt fast nichts, passt überall hin und enthält im besten Fall Leberwurst. Kein Rastplatz-Restaurant der Welt kommt da mit. Wir fordern: Ein Denkmal für die Brotdose. Gern auch aus Blech. Mit Deckel.',
  'In jeder Spedition gibt es einen Kalender an der Wand. Er hängt dort seit 1998, zeigt ein Bild vom Bodensee und wurde nie umgeblättert. Niemand weiß, warum. Aber jeder weiß: Wenn man ihn abnimmt, passiert etwas Schlimmes. Also bleibt er hängen. Es ist schließlich immer noch ein schönes Bild vom Bodensee.',
  'Man sagt, ein guter Fernfahrer erkennt am Motorgeräusch, ob etwas kaputt ist. Ein sehr guter Fernfahrer erkennt am Motorgeräusch, ob die Werkstatt etwas kaputt REDET. Wer beides beherrscht, spart mehr Geld als jede Steuerreform. Und hat mehr Freunde als jeder Finanzminister.',
);
WITZE.push(
  'Ritze, Ratze, Rotze – Finger in die Apotheke!',
  'Sagt der Ehemann: „Schatz, ich habe dir Blumen mitgebracht!“ – Sie: „Was hast du angestellt?“',
  'Warum nehmen Fernfahrer immer eine Leiter mit? – Falls die Preise mal wieder steigen.',
  'Was ist das Lieblingsgetränk eines Lastwagens? – Diesel on the rocks.',
  'Der Chef: „Wir müssen sparen!“ – Der Fahrer: „Gut, ich fange mit dem Arbeiten an.“',
  'Wie erkennt man einen Fernfahrer im Restaurant? – Er fragt, ob man das Schnitzel auch zum Mitnehmen in 40 Tonnen bekommt.',
  'Treffen sich zwei Brötchen. Sagt das eine: „Du siehst müde aus.“ – „Kein Wunder, Morgengold hat mich um 4 Uhr geweckt.“',
  '„Herr Doktor, ich sehe überall Baustellen!“ – „Keine Sorge, das ist nicht ansteckend. Das ist Deutschland.“',
  'Warum sind Navis so selbstbewusst? – Weil sie nie zugeben müssen, dass sie sich verfahren haben. Sie sagen einfach: „Route wird neu berechnet.“',
  'Was sagt der Blitzer zum Lastwagen? – „Bitte lächeln!“',
  'Wie heißt der Bruder von Ronny Rabatt? – Rudi Rückgaberecht. Aber den hat noch nie jemand gesehen.',
  'Fragt die Frau: „Liebst du mich mehr als deinen Lastwagen?“ – Er überlegt: „Welchen meinst du?“',
  'Warum hat der Kühllaster so viele Freunde? – Weil er immer cool bleibt.',
  'Was macht ein Minister, wenn er nicht weiterweiß? – Eine Pressekonferenz.',
  'Die Werkstatt: „Ihre Bremsen sind kaputt. Wir haben sie lauter gemacht.“',
  'Warum fahren Bäcker so früh los? – Damit die Brötchen noch schlafen, wenn sie ankommen.',
  'Mein Arzt hat gesagt, ich soll mehr laufen. Jetzt schiebe ich den Lastwagen.',
  'Was ist das Gegenteil von Stau? – Ein Gerücht aus den 70ern.',
  'Fragt der Enkel: „Opa, was ist ein Kassettenrekorder?“ – „Ein Spotify, das man mit dem Bleistift reparieren kann.“',
  'Wie nennt man einen Lastwagen ohne Fahrer? – Den Zukunftsplan des Verkehrsministeriums.',
  'Sagt die Frau zum Mann: „Unser Dach ist undicht.“ – Er: „Gut, dann haben wir endlich ein Cabrio.“',
);
KLEINANZEIGEN.push(
  'Verkaufe Sitzkissen, perfekt eingesessen (14 Jahre). Nur an Menschen mit Gewicht 90–95 kg.',
  'Suche: jemanden, der meiner Frau erklärt, warum ich eine zweite Hupe brauche.',
  'MORGENGOLD sucht Frühaufsteher! Wer um 3 Uhr fröhlich pfeifen kann, ist bei uns richtig.',
  'Zu verkaufen: Schneeketten, nie benutzt. Grund: Ich fahre im Winter nicht.',
  'Wer hat meinen Wackeldackel gesehen? Er nickt jetzt vermutlich in einem anderen Lastwagen.',
  'Biete Nachhilfe in Rückwärtsfahren. Erste Stunde gratis, Spiegel bitte selbst mitbringen.',
  'Verkaufe Thermoskanne, hält Kaffee 24 Stunden heiß. Leider auch die Hand.',
  'Hobbyband „Die Bremsklötze“ sucht Schlagzeuger. Proben in der Waschhalle.',
  'Tausche Ehepartner gegen Navi – Scherz! Bitte nicht meiner Frau zeigen.',
  'Ehemaliger Fernfahrer sucht Beschäftigung. Kann alles, außer Stillsitzen ohne Lenkrad.',
  'Gratis abzugeben: 40 Rastplatz-Servietten. Leicht benutzt, aber sauber gefaltet.',
  'Wer kann mir sagen, wie man das Radio im neuen LKW leiser macht? Es spielt seit drei Wochen Schlager.',
);
const HOROSKOP = [
  ['♈ Widder', 'Heute fahren Sie vor. Aber vorsichtig – der Blitzer fährt mit.'],
  ['♉ Stier', 'Sie bleiben stur. Gut so: Der Kunde zahlt am Ende doch.'],
  ['♊ Zwillinge', 'Doppeltes Glück: zwei Aufträge, ein LKW. Viel Spaß beim Planen.'],
  ['♋ Krebs', 'Rückwärts einparken gelingt heute besonders gut.'],
  ['♌ Löwe', 'Sie brüllen am Telefon. Die Werkstatt brüllt zurück. Unentschieden.'],
  ['♍ Jungfrau', 'Ordnung im Führerhaus bringt Ordnung ins Leben. Und den verlorenen Kugelschreiber.'],
  ['♎ Waage', 'Ihre Ladung ist perfekt ausbalanciert. Ihr Kontostand leider noch nicht.'],
  ['♏ Skorpion', 'Ein Mitspieler plant etwas. Behalten Sie Ihre Sonderaufträge im Auge.'],
  ['♐ Schütze', 'Ein Volltreffer erwartet Sie – hoffentlich ein Auftrag und kein Pfeiler.'],
  ['♑ Steinbock', 'Bergauf geht es heute langsam. Bergab auch, wegen der Baustelle.'],
  ['♒ Wassermann', 'Trinken Sie genug. Aber nicht den Rastplatz-Kaffee.'],
  ['♓ Fische', 'Heute ist ein guter Tag für Fischbrötchen. Und für Tiefkühlware.'],
  ['♈ Widder', 'Ihr Ehepartner wünscht sich etwas. Sagen Sie lieber Ja.'],
  ['♌ Löwe', 'Ihr Mut wird belohnt. Ihr Übermut wird geblitzt.'],
  ['♉ Stier', 'Geld kommt herein. Geld geht hinaus. Der Diesel freut sich.'],
];
const LESERBRIEFE = [
  ['Heinz K., Bielefeld', 'Ich lese Ihre Zeitung seit 40 Jahren. Den Witz von letzter Woche habe ich jetzt verstanden. Sehr gut!'],
  ['Gerda M., Passau', 'Warum steht im Horoskop nie, dass ich im Lotto gewinne? Ich bin seit 1972 Jungfrau und warte immer noch.'],
  ['Dieter S., Kassel', 'Ihr Bericht über den Rastplatz-Kaffee war viel zu freundlich. Bitte korrigieren.'],
  ['Brigitte W., Rostock', 'Mein Mann hat aus Versehen meinen Geburtstag vergessen. Er liest auch Ihre Zeitung. Hallo, Werner!'],
  ['Klaus-Peter R., Ulm', 'Die Baustelle vor meinem Haus feiert nächste Woche 10-jähriges Jubiläum. Ich backe einen Kuchen.'],
  ['Erna B., Kiel', 'Seit ich Brötchen von Morgengold bekomme, steht mein Mann freiwillig früh auf. Danke!'],
  ['Hans-Jürgen T., Erfurt', 'Ich habe Ronny Rabatt einen LKW abgekauft. Die Hupe spielt „La Paloma“. Das stand nicht im Vertrag.'],
  ['Renate F., Augsburg', 'Bitte drucken Sie das Kreuzworträtsel größer. Und die Preise kleiner.'],
  ['Manfred O., Hannover', 'Gestern war ich 3 Stunden im Stau und habe Ihre Zeitung zweimal gelesen. Die Kleinanzeigen sogar dreimal.'],
  ['Uschi L., Dresden', 'Mein Navi spricht seit dem Update Sächsisch. Ich finde das gut, mein Mann versteht es nicht.'],
];
const RASTPLATZ = [
  ['Rastplatz „Zur Klappernden Tasse“', 3, 'Das Schnitzel ist größer als der Teller. Der Kaffee ist dünner als die Serviette.'],
  ['Autohof „Lindenkrug“', 4, 'Saubere Duschen, freundliche Bedienung, und die Currywurst hat echte Würde.'],
  ['Raststätte „Brummi-Glück“', 2, 'Die Toilette kostet 1 €. Der Ausblick auf den Parkplatz ist im Preis inbegriffen.'],
  ['Parkplatz „Waldesruh“', 5, 'Kein Restaurant, kein Kiosk – aber Vogelgezwitscher und absolute Stille. Herrlich.'],
  ['Autohof „Dieselkönig“', 3, 'Riesige Auswahl an Duftbäumen. Das Essen schmeckt leider auch danach.'],
  ['Rasthaus „Zum Schweren Laster“', 4, 'Die Bratkartoffeln sind ein Gedicht. Der Wirt ist ein Roman – er erzählt ohne Pause.'],
  ['Raststätte „Morgenrot“', 4, 'Hier gibt es frische Brötchen schon um 4 Uhr – geliefert von Morgengold. Pünktlich wie ein Uhrwerk.'],
  ['Rastplatz „Kilometer 412“', 1, 'Ein Mülleimer, eine Bank, eine Wespe. Die Wespe war der freundlichste Gast.'],
];
// Überschrift + der wichtigste Geldbetrag, falls er erst im Rest der Meldung steht
function headWithMoney(text, hl) {
  const [head, rest] = splitHead(text), re = /[+−-]?\d{1,3}(?:\.\d{3})*(?:,\d+)?[\s\u00a0]€/;
  if (re.test(head) || !rest) return hl(head);
  const m = rest.match(/Einnahme:\s*([^.]*?€)/) || rest.match(/([A-ZÄÖÜa-zäöüß-]+:\s*[+−-]?\d{1,3}(?:\.\d{3})*(?:,\d+)?[\s\u00a0]€)/) || rest.match(re);
  return m ? `${hl(head)} <span class="pw-amt">${hl(m[1] ? (m[0].startsWith('Einnahme') ? 'Einnahme: ' + m[1] : m[1]) : m[0])}</span>` : hl(head);
}
// Morgengold: liefert jeden Morgen Brötchen und Backwaren aus (Geschichten sind frei erfunden und freundlich gemeint)
const MORGENGOLD = [
  ['Morgengold liefert Brötchen schneller als der Hahn kräht', 'Ein Hahn aus Niedersachsen hat inzwischen aufgegeben. „Wenn ich krähe, liegen die Brötchen schon vor der Tür“, ließ er über seinen Bauern ausrichten.'],
  ['Morgengold-Fahrer findet verirrte Katze – sie bleibt', 'Die Katze fährt jetzt jeden Morgen mit und hat sich auf Croissants spezialisiert. Sie sitzt immer auf dem Beifahrersitz.'],
  ['Rekord: 12.000 Brötchen in einer Nacht', 'Bei Morgengold knallten die Sektkorken – genauer gesagt: die Brötchentüten. Ein Mitarbeiter sprach von einem „knusprigen Erfolg“.'],
  ['Morgengold testet Brötchen-Abo für Haustiere', 'Erste Rückmeldungen: Hunde sind begeistert, Katzen zeigen sich unbeeindruckt, Goldfische wollten keine Stellungnahme abgeben.'],
  ['Großes Rätsel: Wer isst bei Morgengold die Rosinen aus den Schnecken?', 'Die Firma hat eine interne Ermittlung eingeleitet. Hauptverdächtiger ist ein Fahrer namens Kalle, der seit Wochen auffällig gut gelaunt ist.'],
  ['Morgengold-Transporter bleibt in Schneewehe stecken', 'Die Anwohner halfen beim Schieben und bekamen zum Dank frische Brezeln. Einige wünschen sich jetzt jeden Tag Schnee.'],
  ['Morgengold verliefert sich – Brötchen landen beim Bürgermeister', 'Der Bürgermeister bedankte sich herzlich und bestellte gleich ein Jahres-Abo. „Das war die beste Verwechslung meiner Amtszeit.“'],
  ['Neue Sorte bei Morgengold: das „Fernfahrer-Brötchen“', 'Extra groß, extra belegt und angeblich so stabil, dass es eine Vollbremsung übersteht. Erste Tests verliefen positiv.'],
  ['Morgengold bekommt Preis für Pünktlichkeit', 'Bei der Preisverleihung war die Firma als einzige pünktlich. Die Jury kam 40 Minuten zu spät – wegen Stau.'],
  ['Mysteriöse Croissant-Spur durch Bielefeld', 'Ein Lieferwagen von Morgengold hatte eine offene Hecktür. Tauben aus der ganzen Region feierten ein spontanes Fest.'],
  ['Morgengold sucht Fahrer: „Frühaufsteher bevorzugt, Morgenmuffel mit Kaffee auch“', 'Bewerbungen bitte nicht vor 3 Uhr morgens – „da sind wir schon unterwegs“, so die Firma.'],
  ['Morgengold und die Sache mit dem Sonntagsfahrverbot', 'Weil die Lieferwagen leicht genug sind, dürfen sie sonntags fahren. Mehrere Speditionen sind seitdem „ein ganz kleines bisschen neidisch“.'],
  ['Morgengold-Fahrerin singt beim Ausliefern – Nachbarn beantragen Zugabe', 'Inzwischen wartet morgens um 5 Uhr eine ganze Straße am Fenster. Applaus gibt es nach jeder Lieferung.'],
  ['Morgengold liefert Hochzeitstorte – Brautpaar heiratet versehentlich im Lieferwagen', 'Das Paar sagt: „Es duftete so gut, wir wollten nicht mehr aussteigen.“ Die Torte kam heil an.'],
];
const VERKEHR_ORTE = ['Kreuz Kamen', 'Dreieck Nürnberg', 'Elbtunnel', 'Kasseler Berge', 'Kreuz Köln-Ost', 'Frankfurter Kreuz', 'Irschenberg', 'Autobahnkreuz Hannover', 'Dreieck Leverkusen', 'Kreuz Walldorf', 'Kölner Ring', 'Berliner Ring'];

// Echte Ereignisse: [Monat (1–12), Tag, Jahr, Text]
const GESCHICHTE = [
  [1, 1, 2002, 'Der Euro wird in Deutschland Bargeld – Abschied von der D-Mark.'],
  [1, 1, 2005, 'In Deutschland startet die LKW-Maut auf den Autobahnen.'],
  [1, 15, 2001, 'Die Online-Enzyklopädie Wikipedia geht ins Netz.'],
  [1, 22, 1963, 'Deutschland und Frankreich unterzeichnen den Élysée-Vertrag der Freundschaft.'],
  [1, 24, 1984, 'Der erste Apple Macintosh kommt auf den Markt.'],
  [1, 27, 1756, 'Wolfgang Amadeus Mozart wird in Salzburg geboren.'],
  [1, 29, 1886, 'Carl Benz meldet seinen „Motorwagen“ zum Patent an – die Geburtsstunde des Automobils.'],
  [1, 31, 1990, 'In Moskau eröffnet die erste McDonald’s-Filiale der Sowjetunion.'],
  [2, 4, 2004, 'Facebook wird gegründet.'],
  [2, 7, 1964, 'Die Beatles landen zu ihrer ersten USA-Reise in New York.'],
  [2, 11, 1990, 'Nelson Mandela wird nach 27 Jahren aus der Haft entlassen.'],
  [2, 12, 1809, 'Der Naturforscher Charles Darwin wird geboren.'],
  [2, 18, 1930, 'Der Zwergplanet Pluto wird entdeckt.'],
  [3, 9, 1959, 'Die erste Barbie-Puppe wird vorgestellt.'],
  [3, 10, 1876, 'Alexander Graham Bell führt das erste Telefongespräch.'],
  [3, 14, 1879, 'Albert Einstein wird in Ulm geboren.'],
  [3, 21, 1685, 'Johann Sebastian Bach wird in Eisenach geboren.'],
  [3, 25, 1957, 'Die Römischen Verträge werden unterzeichnet – der Grundstein der EU.'],
  [3, 31, 1889, 'Der Eiffelturm in Paris wird eingeweiht.'],
  [4, 1, 1976, 'Die Firma Apple wird gegründet.'],
  [4, 12, 1961, 'Juri Gagarin fliegt als erster Mensch ins Weltall.'],
  [4, 15, 1912, 'Die Titanic sinkt im Nordatlantik.'],
  [4, 23, 2005, 'Das erste Video wird auf YouTube hochgeladen.'],
  [5, 6, 1937, 'Das Luftschiff „Hindenburg“ verunglückt in Lakehurst (USA).'],
  [5, 23, 1949, 'Das Grundgesetz der Bundesrepublik Deutschland wird verkündet.'],
  [5, 25, 1977, 'Der Film „Krieg der Sterne“ kommt in die Kinos.'],
  [6, 26, 1963, 'US-Präsident Kennedy sagt in Berlin: „Ich bin ein Berliner.“'],
  [7, 1, 1990, 'Die D-Mark wird auch in der DDR eingeführt (Währungsunion).'],
  [7, 4, 1954, 'Das „Wunder von Bern“: Deutschland wird erstmals Fußball-Weltmeister.'],
  [7, 13, 2014, 'Deutschland wird in Rio de Janeiro zum vierten Mal Fußball-Weltmeister.'],
  [7, 20, 1969, 'Apollo 11 landet auf dem Mond.'],
  [7, 29, 1981, 'Prinz Charles und Lady Diana heiraten in London.'],
  [7, 30, 2003, 'In Mexiko läuft der letzte VW Käfer vom Band.'],
  [8, 5, 1888, 'Bertha Benz unternimmt die erste Fernfahrt mit einem Auto: von Mannheim nach Pforzheim.'],
  [8, 6, 1932, 'Zwischen Köln und Bonn wird eine der ersten kreuzungsfreien Autostraßen eröffnet.'],
  [8, 13, 1961, 'In Berlin beginnt der Bau der Mauer.'],
  [8, 15, 1969, 'Das Woodstock-Festival beginnt.'],
  [8, 24, 1963, 'Der erste Spieltag der Fußball-Bundesliga wird angepfiffen.'],
  [9, 4, 1998, 'Die Firma Google wird gegründet.'],
  [9, 10, 2008, 'Der Teilchenbeschleuniger LHC am CERN wird eingeschaltet.'],
  [10, 1, 1908, 'Ford bringt das „Model T“ auf den Markt – das Auto für alle.'],
  [10, 3, 1990, 'Tag der Deutschen Einheit: Deutschland ist wiedervereinigt.'],
  [10, 4, 1957, 'Mit „Sputnik 1“ kreist der erste künstliche Satellit um die Erde.'],
  [10, 12, 1492, 'Kolumbus erreicht Amerika.'],
  [10, 29, 1969, 'Im ARPANET, dem Vorläufer des Internets, wird die erste Nachricht verschickt.'],
  [10, 31, 1517, 'Martin Luther veröffentlicht seine 95 Thesen.'],
  [11, 3, 1957, 'Die Hündin Laika fliegt mit „Sputnik 2“ ins All.'],
  [11, 8, 1895, 'Wilhelm Conrad Röntgen entdeckt die Röntgenstrahlen.'],
  [11, 9, 1989, 'Die Berliner Mauer fällt.'],
  [11, 12, 2014, 'Die Raumsonde „Philae“ landet auf einem Kometen.'],
  [12, 17, 1903, 'Die Brüder Wright schaffen den ersten Motorflug.'],
  // weitere Ereignisse (Mischung aus Verkehr, Deutschland und Alltag)
  [11, 1, 1954, 'Die ARD startet ihr gemeinsames Programm „Deutsches Fernsehen“.'],
  [2, 25, 1964, 'Cassius Clay (später Muhammad Ali) wird Box-Weltmeister im Schwergewicht.'],
  [3, 6, 1899, 'Das Medikament Aspirin wird als Marke eingetragen.'],
  [4, 18, 1955, 'Albert Einstein stirbt in Princeton (USA).'],
  [5, 19, 1935, 'Der erste Abschnitt der Reichsautobahn zwischen Frankfurt und Darmstadt wird eröffnet.'],
  [5, 29, 1953, 'Edmund Hillary und Tenzing Norgay stehen als Erste auf dem Mount Everest.'],
  [6, 2, 1953, 'Elisabeth II. wird in London zur Königin gekrönt.'],
  [6, 17, 1953, 'Volksaufstand in der DDR.'],
  [6, 20, 1948, 'In den Westzonen wird die D-Mark eingeführt.'],
  [8, 30, 1963, 'Zwischen Washington und Moskau wird das „Rote Telefon“ eingerichtet.'],
  [9, 15, 1949, 'Konrad Adenauer wird erster Bundeskanzler.'],
  [9, 26, 1960, 'In den USA findet das erste Fernsehduell zweier Präsidentschaftskandidaten statt.'],
  [10, 24, 1945, 'Die Vereinten Nationen (UNO) werden gegründet.'],
  [11, 4, 1922, 'In Ägypten wird das Grab von Tutanchamun entdeckt.'],
  [11, 22, 1963, 'US-Präsident John F. Kennedy wird in Dallas erschossen.'],
  [12, 10, 1901, 'In Stockholm werden die ersten Nobelpreise verliehen.'],
  [12, 21, 1968, 'Apollo 8 startet – die ersten Menschen umkreisen den Mond.'],
  [12, 24, 1818, 'Das Lied „Stille Nacht“ wird in Oberndorf bei Salzburg zum ersten Mal gesungen.'],
  [12, 27, 1945, 'Der Internationale Währungsfonds wird gegründet.'],
];

// Tageszahl → immer gleicher Inhalt für denselben Tag
const dayPick = (arr, day, salt) => arr[hashStr(salt + day) % arr.length];
// Passt ein Ereignis genau auf heute, kommt es. Sonst wechselt der Kasten jeden Tag
// durch die ganze Liste (gemischte Reihenfolge), damit nicht tagelang dasselbe drinsteht.
let HIST_ORDER = null;
function historyOf(day) {
  const d = dateOf(day), m = d.getMonth() + 1, dd = d.getDate();
  const exact = GESCHICHTE.filter(e => e[0] === m && e[1] === dd);
  if (exact.length) { const e = exact[day % exact.length]; return { m: e[0], d: e[1], y: e[2], t: e[3], today: true, years: d.getFullYear() - e[2] }; }
  if (!HIST_ORDER) { const r = seeded(4711); HIST_ORDER = GESCHICHTE.map((e, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
  const e = GESCHICHTE[HIST_ORDER[((day % HIST_ORDER.length) + HIST_ORDER.length) % HIST_ORDER.length]];
  return { m: e[0], d: e[1], y: e[2], t: e[3], today: false, years: d.getFullYear() - e[2] };
}
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

const KICKER = { leertank: 'Panne', reifen: 'Panne', panne: 'Panne', stau: 'Verkehr', umleitung: 'Verkehr', blitzer: 'Polizei', kontrolle: 'Polizei', diebstahl: 'Kriminalität',
  dieselklau: 'Kriminalität', unfall: 'Unfall', tanken: 'Geld gespart', winter: 'Wetter', gehalt: 'Personal', krank: 'Personal', urlaub: 'Personal', geburtstag: 'Personal', lotto: 'Glück',
  held: 'Helden des Alltags', schlaf: 'Kurioses', fund: 'Fundsache', ehe: 'Familie', abzocke: 'Ärger mit der Werkstatt' };
const PHOTO_T = { leertank: 3.4, reifen: 2.3, panne: 3, stau: 4.6, umleitung: 3.6, blitzer: 2.1, kontrolle: 4.6, diebstahl: 3.1, dieselklau: 3.3, unfall: 2.7, tanken: 4.6, winter: 2.2 };
function weatherOf(day) {
  const r = seeded(hashStr('wetter' + day)), mon = dateOf(day).getMonth();
  const base = [1, 2, 6, 11, 15, 19, 21, 20, 16, 11, 6, 2][mon], temp = Math.round(base + (r() - 0.5) * 8);
  if (day <= G.winterUntil) return { icon: '❄️', text: 'Schnee und Glätte', temp: Math.min(temp, -1) };
  if (G.stormDay === day) return { icon: '🌪️', text: 'Sturm', temp };
  if (day <= (G.heatUntil || -1)) return { icon: '🥵', text: 'Hitzewelle', temp: Math.max(temp, 34) };
  const x = r(), sunny = mon >= 4 && mon <= 8 ? 0.55 : 0.35;
  if (x < sunny) return { icon: '☀️', text: 'Sonnig', temp };
  if (x < sunny + 0.3) return { icon: '⛅', text: 'Wolkig', temp };
  return { icon: '🌧️', text: 'Regen', temp: temp - 2 };
}
const stripLead2 = t => t.replace(/^📰\s*/, '');
const stripLead = t => t.replace(/^(📰\s*)?(\p{Extended_Pictographic}️?\s*)+/u, '').trim();
function splitHead(text) {
  const t = stripLead(text), m = t.match(/^(.+?[.!?])\s+(.*)$/s);
  return m && m[1].length < 110 ? [m[1], m[2]] : [t, ''];
}
// Standbild einer Szene als „Pressefoto“
function scenePhoto(anim) {
  const def = SCENES[anim.k];
  if (!def || def.kind === 'portrait') return null;
  try {
    const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
    const S = makeState(def, anim); if (def.setup) def.setup(S);
    const soundWas = SFX.on; SFX.on = false;
    const until = PHOTO_T[anim.k] || def.dur * 0.55;
    while (S.t < until) stepScene(S, 1 / 30);
    SFX.on = soundWas;
    drawScene(cv.getContext('2d'), S);
    return cv.toDataURL('image/jpeg', 0.85);
  } catch (e) { return null; }
}

function newspaper(p, r) {
  const day = G.day;
  const score = m => (m.text.startsWith('📰') ? 3 : 0) + ({ bad: 2, good: 1.6, warn: 1, info: 0.5 })[m.type] + (m.anim ? (m.anim.t ? 2.2 : 1) : 0);
  const items = p.inbox.map((m, i) => ({ m, i })).filter(it => !it.m.text.startsWith('📞')).sort((a, b) => score(b.m) - score(a.m));
  const calls = p.inbox.filter(m => m.text.startsWith('📞'));
  const playBtn = ({ m, i }) => m.anim && SCENES[m.anim.k] ? `<button class="play small" data-act="replayInbox" data-arg="${i}" title="Filmchen ansehen">▶</button>` : '';
  const kick = m => m.anim ? KICKER[m.anim.k] || 'Meldung' : m.text.startsWith('📰') ? 'Wirtschaft' : 'Aus der Firma';
  const pol = dayPick(POLITIK, day, 'pol'), pol2 = POLITIK[(POLITIK.indexOf(pol) + 7) % POLITIK.length], pol3 = POLITIK[(POLITIK.indexOf(pol) + 13) % POLITIK.length];
  const glosse = dayPick(RUECKSPIEGEL, day, 'gl'), witz = dayPick(WITZE, day, 'wz');
  const ads = [dayPick(KLEINANZEIGEN, day, 'a1'), dayPick(KLEINANZEIGEN, day, 'a2x')].filter((v, i, a) => a.indexOf(v) === i);
  const hist = historyOf(day);
  const hl = t => esc(t).replace(/([+−-]?\d{1,3}(?:\.\d{3})*(?:,\d+)?[\s\u00a0]€)/g, '<b>$1</b>');
  const iconOf = m => (stripLead2(m.text).match(/^\p{Extended_Pictographic}️?/u) || [])[0] || { bad: '⛔', warn: '⚠️', good: '✅', info: 'ℹ️' }[m.type] || 'ℹ️';

  // ---- Das Wichtigste auf einen Blick ----
  const cashDiff = p.cash - (p.cashPrev ?? p.cash);
  const decide = p.pending.map(e => e.title);
  if (typeof p2pTodo === 'function' && p2pTodo(p).length) decide.push(`💌 ${p2pTodo(p).length}× Geld-Anfrage von Mitspielern`);
  const top6 = items.filter(it => !/^📰\s*Klatsch/.test(it.m.text)).slice(0, 6);
  const wichtig = `<div class="pwichtig"><div class="pw-head">📌 Das Wichtigste für Sie heute</div>
    <div class="pw-money">💶 Kontostand: <b>${eur(p.cash)}</b> <span class="${cashDiff > 0 ? 'trdown' : cashDiff < 0 ? 'trup' : 'tr0'}">${cashDiff > 0 ? '▲ +' : cashDiff < 0 ? '▼ ' : '● '}${eur(cashDiff)} seit gestern</span></div>
    ${top6.length ? `<ul>${top6.map(it => `<li class="${it.m.type}"><span class="pw-ic">${iconOf(it.m)}</span><span>${headWithMoney(it.m.text, hl)}</span></li>`).join('')}</ul>` : '<p class="pw-calm">😊 Eine ruhige Nacht – nichts Besonderes passiert.</p>'}
    ${calls.length ? `<div class="pw-calls">📞 <b>${calls.length === 1 ? 'Ein Anruf' : `${calls.length} Anrufe`}</b> von Mitspielern – siehe Telefonnotizen unten.</div>` : ''}
    ${decide.length ? `<div class="pw-dec">✋ <b>Gleich zu entscheiden:</b> ${decide.map(esc).join(' · ')}</div>` : ''}
    ${items.length > 6 ? `<div class="pw-more">… ${items.length - 6} weitere Meldungen weiter unten in der Zeitung.</div>` : ''}</div>`;

  // ---- Vermischtes ----
  const vr = seeded(hashStr('vk' + day));
  const jams = [0, 1, 2].map(() => `<li><b>${AUTOBAHNEN[Math.floor(vr() * AUTOBAHNEN.length)]}</b> ${VERKEHR_ORTE[Math.floor(vr() * VERKEHR_ORTE.length)]}: ${Math.round(2 + vr() * 18)} km</li>`).join('');
  const horo = [...new Set([dayPick(HOROSKOP, day, 'h1'), dayPick(HOROSKOP, day, 'h2'), dayPick(HOROSKOP, day, 'h3')])];
  const brief = dayPick(LESERBRIEFE, day, 'lb'), rast = dayPick(RASTPLATZ, day, 'rp');
  const mg = dayPick(MORGENGOLD, day, 'mgold');
  const X = typeof paperMore === 'function' ? paperMore(p, day) : null;

  // Aufmacher: wichtigste eigene Meldung, sonst Politik
  let photo = '', caption = '', leadHead, leadText, leadKick, leadPlay = '';
  if (items.length) {
    const top = items[0], a = top.m.anim;
    [leadHead, leadText] = splitHead(top.m.text); leadKick = kick(top.m); leadPlay = playBtn(top);
    if (a && a.t) { const src = scenePhoto(a); if (src) { photo = `<img src="${src}" alt="">`; caption = `${leadKick}: ${esc(leadHead)}`; } }
    if (!photo && a && a.d) { photo = `<div class="pportrait">${avatarSvg(a.d, 220, SCENES[a.k] && SCENES[a.k].mood)}</div>`; caption = esc(a.d.name); }
  } else { [leadHead, leadText, leadKick] = [pol[0], pol[1], 'Politik']; }
  if (!photo) { photo = `<img src="img/trucks/hero.png${typeof IMG_Q !== 'undefined' ? IMG_Q : ''}" alt="" class="hero">`; caption = 'Lastwagen auf deutschen Straßen – Archivbild'; }

  const more = items.slice(1, 9).map(it => {
    const [head, rest] = splitHead(it.m.text);
    return `<article class="${it.m.type}"><div class="kicker">${kick(it.m)}</div><h4>${playBtn(it)}${esc(head)}</h4>${rest ? `<p>${esc(rest)}</p>` : ''}</article>`;
  }).join('');
  const extra = items.length > 9 ? `<p class="small muted">… und ${items.length - 9} weitere Meldungen im Nachrichten-Kasten.</p>` : '';

  const w = weatherOf(day), prev = G.dieselPrev || G.diesel, diff = G.diesel - prev;
  const trend = Math.abs(diff) < 0.005 ? '<span class="tr0">● gleich</span>' : diff > 0 ? `<span class="trup">▲ ${diff.toFixed(2).replace('.', ',')} €</span>` : `<span class="trdown">▼ ${(-diff).toFixed(2).replace('.', ',')} €</span>`;
  const boerse = G.players.map(q => {
    const v = companyValue(q), pv = q.valPrev || v, ch = pv ? (v - pv) / Math.abs(pv) * 100 : 0;
    return `<tr><td class="bco">${logoSvg(logoOf(q), logoColorOf(q), 18)} ${esc(companyOf(q))}</td><td class="r">${eur(v)}</td><td class="r ${ch > 0.05 ? 'trdown' : ch < -0.05 ? 'trup' : 'tr0'}">${ch > 0.05 ? '▲' : ch < -0.05 ? '▼' : '●'} ${Math.abs(ch).toFixed(1).replace('.', ',')} %</td></tr>`;
  }).join('');
  const boom = G.boom && day <= G.boom.until ? `<div class="box"><b>🎪 Messe</b><br>${CITY[G.boom.city].name}, bis ${fmtDate(G.boom.until)}. Gut bezahlte Aufträge!</div>` : '';
  const report = r ? `<div class="box ${r.result < 0 ? 'neg' : 'pos'}"><b>📊 Monatsbilanz ${r.title}</b><br>Einnahmen ${eur(r.revenue)}<br>Ausgaben ${eur(r.costs)}<br>
    <b>${r.result < 0 ? 'Verlust' : 'Gewinn'}: ${eur(Math.abs(r.result))}</b><br><small>Details unter „Bank“</small></div>` : '';
  const histTxt = hist.today ? `Heute vor ${hist.years} Jahren` : `Wussten Sie schon? Am ${hist.d}. ${MONATE[hist.m - 1]} ${hist.y}`;

  return `<div class="paper">
    <div class="teaser"><span>${esc(pol2[0])}</span><b>› Seite Drei</b></div>
    <div class="mh-title">Der Brummi-Bote</div>
    <div class="mh-sub">NEUESTE NACHRICHTEN AUS STRASSE, POLITIK, WIRTSCHAFT UND KANTINE</div>
    <div class="mh-bar"><span>Ausgabe ${CITY[p.hq].name} · für ${esc(companyOf(p))}</span><span>${fmtDate(day, true)}</span><span>Nr. ${day + 1} · 2,40 Euro</span></div>
    ${wichtig}
    ${typeof wxPaper === 'function' ? wxPaper(p) : ''}
    <div class="ptop">
      <div class="pcol glosse"><h5>Der Rückspiegel</h5><p>${glosse}</p></div>
      <figure class="pphoto">${photo}<figcaption><span>${caption}</span><span>FOTO: BRUMMI-BOTE</span></figcaption></figure>
      <div class="pcol politik"><div class="kicker">Politik</div><h4>${esc(pol[0])}</h4><p>${esc(pol[1])}</p>
        <div class="kicker">Außerdem</div><h4 class="sm">${esc(pol3[0])}</h4><p>${esc(pol3[1])}</p></div>
    </div>
    <div class="lead ${items.length ? items[0].m.type : ''}"><div class="kicker">${leadKick}</div><h3>${leadPlay}${esc(leadHead)}</h3>${leadText ? `<p class="sublead">${esc(leadText)}</p>` : ''}</div>
    <div class="pbottom">
      <div class="more">${more || '<article><h4>Ruhiger Tag</h4><p>Keine weiteren Vorkommnisse in Ihrer Spedition.</p></article>'}${extra}</div>
      <aside>${report}
        <div class="box"><b>⛽ Diesel</b><br><span class="bigv">${G.diesel.toFixed(2).replace('.', ',')} €</span> pro Liter<br>${trend} seit gestern</div>
        <div class="box"><b>Wetter</b><br><span class="bigv">${w.icon} ${w.temp} °C</span><br>${w.text}</div>
        ${boom}
        <div class="box"><b>📈 Speditions-Börse</b><table class="boerse">${boerse}</table></div>
      </aside>
    </div>
    ${calls.length ? `<div class="pcalls">${calls.map(m => `<div class="callnote"><b>📞 Telefonnotiz</b><p>${esc(m.text.replace(/^📞\s*/, ''))}</p></div>`).join('')}</div>` : ''}
    <div class="pextra with-mg">
      <div class="box mgold"><div class="kicker">🥐 Wirtschaft · Morgengold</div><h4>${esc(mg[0])}</h4><p>${esc(mg[1])}</p>
        ${X ? `<div class="mgbr">🥖 <b>Brötchen des Tages:</b> ${esc(X.broetchen[0])} – ${esc(X.broetchen[1])}.</div>` : ''}</div>
      <div class="box rast"><b>🍽️ Rastplatz-Test</b><br><i>${esc(rast[0])}</i><br><span class="stars">${'★'.repeat(rast[1])}${'☆'.repeat(5 - rast[1])}</span><br>${esc(rast[2])}</div>
      <div class="box horo"><b>🔮 Fahrer-Horoskop</b>${horo.map(h => `<p><b>${h[0]}:</b> ${esc(h[1])}</p>`).join('')}</div>
    </div>
    ${X ? paperMoreHtml(X, mg) : ''}
    <div class="pfoot">
      <div class="box hist"><b>📜 ${histTxt}</b><br>${hist.t}</div>
      <div class="box witz"><b>😄 Witze des Tages</b><p>${witz}</p>${X && X.witz2 !== witz ? `<p class="w2">${X.witz2}</p>` : ''}</div>
      <div class="box brief"><b>✉️ Leserbrief</b><br>„${esc(brief[1])}“<br><small>– ${esc(brief[0])}</small></div>
      <div class="box ads"><b>Kleinanzeigen</b>${ads.map(a => `<p>${a}</p>`).join('')}</div>
    </div></div>`;
}
