'use strict';
// =====================================================================
//  Wolters Trucking – Spieldaten (Städte, LKW-Typen, Waren, Namen)
//  Alle Firmen- und Personennamen sind frei erfunden.
// =====================================================================

// Städte (Breitengrad/Längengrad). lab = Beschriftung links ("l"), rechts ("r"), oben ("o"), unten ("u")
const CITIES = [
  { id: 'hh',  name: 'Hamburg',     lat: 53.55, lon: 9.99,  lab: 'r' },
  { id: 'ki',  name: 'Kiel',        lat: 54.32, lon: 10.13, lab: 'r' },
  { id: 'hro', name: 'Rostock',     lat: 54.09, lon: 12.10, lab: 'r' },
  { id: 'hb',  name: 'Bremen',      lat: 53.08, lon: 8.80,  lab: 'r' },
  { id: 'ol',  name: 'Oldenburg',   lat: 53.14, lon: 8.21,  lab: 'l' },
  { id: 'b',   name: 'Berlin',      lat: 52.52, lon: 13.40, lab: 'r' },
  { id: 'h',   name: 'Hannover',    lat: 52.37, lon: 9.73,  lab: 'r' },
  { id: 'md',  name: 'Magdeburg',   lat: 52.13, lon: 11.63, lab: 'r' },
  { id: 'bi',  name: 'Bielefeld',   lat: 52.02, lon: 8.53,  lab: 'r' },
  { id: 'ms',  name: 'Münster',     lat: 51.96, lon: 7.63,  lab: 'o' },
  { id: 'do',  name: 'Dortmund',    lat: 51.51, lon: 7.47,  lab: 'r' },
  { id: 'd',   name: 'Düsseldorf',  lat: 51.23, lon: 6.78,  lab: 'l' },
  { id: 'k',   name: 'Köln',        lat: 50.94, lon: 6.96,  lab: 'r' },
  { id: 'ks',  name: 'Kassel',      lat: 51.31, lon: 9.48,  lab: 'r' },
  { id: 'l',   name: 'Leipzig',     lat: 51.34, lon: 12.37, lab: 'r' },
  { id: 'dd',  name: 'Dresden',     lat: 51.05, lon: 13.74, lab: 'r' },
  { id: 'ef',  name: 'Erfurt',      lat: 50.98, lon: 11.03, lab: 'r' },
  { id: 'f',   name: 'Frankfurt',   lat: 50.11, lon: 8.68,  lab: 'r' },
  { id: 'wue', name: 'Würzburg',    lat: 49.79, lon: 9.95,  lab: 'r' },
  { id: 'ma',  name: 'Mannheim',    lat: 49.49, lon: 8.47,  lab: 'l' },
  { id: 'sb',  name: 'Saarbrücken', lat: 49.24, lon: 6.99,  lab: 'u' },
  { id: 'n',   name: 'Nürnberg',    lat: 49.45, lon: 11.08, lab: 'r' },
  { id: 'r',   name: 'Regensburg',  lat: 49.01, lon: 12.10, lab: 'r' },
  { id: 's',   name: 'Stuttgart',   lat: 48.78, lon: 9.18,  lab: 'r' },
  { id: 'ul',  name: 'Ulm',         lat: 48.40, lon: 9.99,  lab: 'r' },
  { id: 'pa',  name: 'Passau',      lat: 48.57, lon: 13.43, lab: 'u' },
  { id: 'm',   name: 'München',     lat: 48.14, lon: 11.58, lab: 'r' },
  { id: 'fr',  name: 'Freiburg',    lat: 47.99, lon: 7.85,  lab: 'r' },
  // kleinere Städte (k: 1)
  { id: 'kr',  name: 'Krefeld',      lat: 51.33, lon: 6.56,  k: 1 },
  { id: 'du',  name: 'Duisburg',     lat: 51.43, lon: 6.76,  k: 1 },
  { id: 'e',   name: 'Essen',        lat: 51.46, lon: 7.01,  k: 1 },
  { id: 'bo',  name: 'Bochum',       lat: 51.48, lon: 7.22,  k: 1 },
  { id: 'w',   name: 'Wuppertal',    lat: 51.26, lon: 7.15,  k: 1 },
  { id: 'bn',  name: 'Bonn',         lat: 50.73, lon: 7.10,  k: 1 },
  { id: 'ac',  name: 'Aachen',       lat: 50.78, lon: 6.08,  k: 1 },
  { id: 'ko',  name: 'Koblenz',      lat: 50.36, lon: 7.59,  k: 1 },
  { id: 'tr',  name: 'Trier',        lat: 49.75, lon: 6.64,  k: 1 },
  { id: 'mz',  name: 'Mainz',        lat: 50.00, lon: 8.27,  k: 1 },
  { id: 'da',  name: 'Darmstadt',    lat: 49.87, lon: 8.65,  k: 1 },
  { id: 'ka',  name: 'Karlsruhe',    lat: 49.01, lon: 8.40,  k: 1 },
  { id: 'hn',  name: 'Heilbronn',    lat: 49.14, lon: 9.22,  k: 1 },
  { id: 'a',   name: 'Augsburg',     lat: 48.37, lon: 10.90, k: 1 },
  { id: 'in',  name: 'Ingolstadt',   lat: 48.77, lon: 11.43, k: 1 },
  { id: 'la',  name: 'Landshut',     lat: 48.54, lon: 12.15, k: 1 },
  { id: 'ro',  name: 'Rosenheim',    lat: 47.86, lon: 12.12, k: 1 },
  { id: 'ke',  name: 'Kempten',      lat: 47.73, lon: 10.31, k: 1 },
  { id: 'kn',  name: 'Konstanz',     lat: 47.66, lon: 9.18,  k: 1 },
  { id: 'ba',  name: 'Bamberg',      lat: 49.89, lon: 10.89, k: 1 },
  { id: 'bt',  name: 'Bayreuth',     lat: 49.95, lon: 11.58, k: 1 },
  { id: 'hof', name: 'Hof',          lat: 50.31, lon: 11.92, k: 1 },
  { id: 'sw',  name: 'Schweinfurt',  lat: 50.05, lon: 10.23, k: 1 },
  { id: 'ful', name: 'Fulda',        lat: 50.55, lon: 9.68,  k: 1 },
  { id: 'gi',  name: 'Gießen',       lat: 50.58, lon: 8.68,  k: 1 },
  { id: 'si',  name: 'Siegen',       lat: 50.87, lon: 8.02,  k: 1 },
  { id: 'c',   name: 'Chemnitz',     lat: 50.83, lon: 12.92, k: 1 },
  { id: 'z',   name: 'Zwickau',      lat: 50.72, lon: 12.50, k: 1 },
  { id: 'j',   name: 'Jena',         lat: 50.93, lon: 11.59, k: 1 },
  { id: 'hal', name: 'Halle',        lat: 51.48, lon: 11.97, k: 1 },
  { id: 'de',  name: 'Dessau',       lat: 51.84, lon: 12.24, k: 1 },
  { id: 'goe', name: 'Göttingen',    lat: 51.54, lon: 9.93,  k: 1 },
  { id: 'pb',  name: 'Paderborn',    lat: 51.72, lon: 8.75,  k: 1 },
  { id: 'os',  name: 'Osnabrück',    lat: 52.28, lon: 8.05,  k: 1 },
  { id: 'bs',  name: 'Braunschweig', lat: 52.27, lon: 10.52, k: 1 },
  { id: 'wob', name: 'Wolfsburg',    lat: 52.42, lon: 10.79, k: 1 },
  { id: 'lg',  name: 'Lüneburg',     lat: 53.25, lon: 10.41, k: 1 },
  { id: 'hl',  name: 'Lübeck',       lat: 53.87, lon: 10.69, k: 1 },
  { id: 'fl',  name: 'Flensburg',    lat: 54.78, lon: 9.44,  k: 1 },
  { id: 'sn',  name: 'Schwerin',     lat: 53.63, lon: 11.41, k: 1 },
  { id: 'hst', name: 'Stralsund',    lat: 54.31, lon: 13.09, k: 1 },
  { id: 'nb',  name: 'Neubrandenburg', lat: 53.56, lon: 13.26, k: 1 },
  { id: 'p',   name: 'Potsdam',      lat: 52.39, lon: 13.06, k: 1 },
  { id: 'ffo', name: 'Frankfurt (Oder)', lat: 52.34, lon: 14.55, k: 1 },
  { id: 'cb',  name: 'Cottbus',      lat: 51.76, lon: 14.33, k: 1 },
  { id: 'emd', name: 'Emden',        lat: 53.37, lon: 7.21,  k: 1 },
  { id: 'whv', name: 'Wilhelmshaven', lat: 53.53, lon: 8.11, k: 1 },
  { id: 'cux', name: 'Cuxhaven',     lat: 53.86, lon: 8.69,  k: 1 },
];

// Vereinfachter Umriss von Deutschland (Längengrad, Breitengrad)
const GERMANY_OUTLINE = [
  [7.20, 53.25], [7.10, 53.70], [8.00, 53.72], [8.50, 53.55], [8.65, 53.95], [8.90, 54.05],
  [8.60, 54.35], [8.85, 54.60], [8.65, 54.90], [9.40, 54.83], [10.00, 54.60], [10.90, 54.40],
  [10.85, 53.95], [11.50, 54.02], [12.10, 54.18], [12.90, 54.45], [13.60, 54.60], [14.20, 53.95],
  [14.25, 53.50], [14.60, 52.60], [14.55, 52.10], [14.75, 51.60], [15.00, 51.10], [14.80, 50.85],
  [14.30, 51.05], [13.50, 50.65], [12.60, 50.40], [12.10, 50.30], [12.50, 49.75], [13.00, 49.30],
  [13.85, 48.75], [13.45, 48.55], [12.90, 48.20], [13.00, 47.75], [12.90, 47.50], [12.20, 47.62],
  [11.30, 47.40], [10.50, 47.55], [9.95, 47.55], [9.50, 47.55], [8.60, 47.65], [7.60, 47.58],
  [7.55, 48.10], [8.20, 48.97], [7.00, 49.15], [6.40, 49.50], [6.10, 50.15], [6.40, 50.35],
  [6.05, 50.75], [5.90, 51.05], [6.20, 51.40], [5.95, 51.85], [6.80, 52.00], [7.05, 52.25],
  [6.70, 52.50], [7.05, 52.65], [7.20, 53.25],
];

// Waren: rate = Euro pro Tonne und Kilometer
const CARGO = {
  pakete: { name: 'Pakete',              rate: 0.20, weight: 3, firms: ['Paketdienst Flink', 'Versand Blitzbote', 'Kurier Eilig'] },
  stueck: { name: 'Stückgut',            rate: 0.10, weight: 4, firms: ['Großhandel Krämer', 'Eisenwaren Hammer', 'Kaufhaus Allerlei'] },
  moebel: { name: 'Möbel',               rate: 0.12, weight: 2, firms: ['Möbelhaus Gemütlich', 'Schreinerei Holzwurm', 'Küchenstudio Herdglück'] },
  bau:    { name: 'Baustoffe',           rate: 0.07, weight: 2, firms: ['Baustoffe Fels', 'Ziegelwerk Rotstein', 'Zementwerk Grau'] },
  lebens: { name: 'Lebensmittel (kühl)', rate: 0.14, weight: 2, firms: ['Molkerei Weidegrün', 'Obsthof Apfelbaum', 'Metzgerei Saftig', 'Morgengold'] },
  tk:     { name: 'Tiefkühlware',        rate: 0.17, weight: 1, firms: ['Eiskalt Tiefkühlkost', 'Fischfeinkost Möwe', 'Pizzabäckerei Frost'] },
  masch:  { name: 'Maschinen',           rate: 0.15, weight: 1, firms: ['Maschinenbau Zahnrad', 'Landtechnik Pflug', 'Kranbau Hebel'] },
  kraft:  { name: 'Heizöl & Diesel',     rate: 0.11, weight: 1, firms: ['Heizöl Wärmer', 'Tankhandel Tropfen'] },
  chemie: { name: 'Chemikalien',         rate: 0.18, weight: 1, firms: ['Chemiewerk Kolben', 'Farbenfabrik Bunt'] },
};

// LKW-Typen
//  price  = Kaufpreis, cap = Nutzlast (t), cons = Liter/100 km, tank = Liter,
//  kmDay  = Kilometer pro Tag, maut = €/km, fix = monatliche Steuern & Gebühren,
//  ins    = monatliche Versicherung, tires = Preis für neue Reifen,
//  heavy  = gilt das Sonntagsfahrverbot (über 7,5 t)
const TRUCK_TYPES = [
  { id: 'tr',    name: 'Kleintransporter', klasse: '4-Tonner', price: 38000,  cap: 4, cons: 11, tank: 80,  kmDay: 760, maut: 0,    fix: 180, ins: 90,  tires: 520,  heavy: false, cargo: ['pakete', 'stueck'] },
  { id: 'p75',   name: 'Pritschen-LKW',    klasse: '7,5-Tonner', price: 62000,  cap: 7.5,   cons: 17, tank: 150, kmDay: 720, maut: 0.10, fix: 260, ins: 140, tires: 900,  heavy: false, cargo: ['pakete', 'stueck', 'bau', 'moebel'] },
  { id: 'k18',   name: 'Koffer-LKW',       klasse: '12-Tonner', price: 98000,  cap: 12,   cons: 24, tank: 300, kmDay: 690, maut: 0.22, fix: 380, ins: 210, tires: 1600, heavy: true,  cargo: ['pakete', 'stueck', 'moebel'] },
  { id: 'kue18', name: 'Kühl-LKW',         klasse: '12-Tonner', price: 118000, cap: 12,   cons: 27, tank: 300, kmDay: 690, maut: 0.22, fix: 400, ins: 250, tires: 1600, heavy: true,  cargo: ['lebens', 'tk', 'pakete'] },
  { id: 'sz',    name: 'Sattelzug Plane',  klasse: '24-Tonner', price: 145000, cap: 24,  cons: 31, tank: 600, kmDay: 660, maut: 0.34, fix: 520, ins: 320, tires: 2900, heavy: true,  cargo: ['stueck', 'bau', 'moebel', 'masch', 'pakete'] },
  { id: 'kuesz', name: 'Kühl-Sattelzug',   klasse: '22-Tonner', price: 178000, cap: 22,  cons: 34, tank: 600, kmDay: 660, maut: 0.34, fix: 560, ins: 390, tires: 2900, heavy: true,  cargo: ['lebens', 'tk'] },
  { id: 'tank',  name: 'Tank-Sattelzug',   klasse: '25-Tonner', price: 172000, cap: 25,  cons: 33, tank: 600, kmDay: 650, maut: 0.34, fix: 580, ins: 420, tires: 2900, heavy: true,  cargo: ['kraft', 'chemie'] },
  { id: 'tief',  name: 'Tieflader',        klasse: '30-Tonner', price: 195000, cap: 30,  cons: 38, tank: 600, kmDay: 560, maut: 0.34, fix: 600, ins: 430, tires: 3400, heavy: true,  cargo: ['masch', 'bau'] },
];

const FIRST_NAMES_M = ['Klaus', 'Jürgen', 'Peter', 'Uwe', 'Dieter', 'Manfred', 'Werner', 'Heinz', 'Rolf', 'Bernd', 'Frank', 'Thomas',
  'Michael', 'Andreas', 'Stefan', 'Ralf', 'Erwin', 'Horst', 'Günter', 'Detlef', 'Olaf', 'Sven', 'Jens', 'Marco', 'Kai', 'Dirk', 'Hans', 'Wolfgang'];
const FIRST_NAMES_W = ['Sabine', 'Petra', 'Monika', 'Andrea', 'Birgit', 'Karin', 'Heike', 'Gabi', 'Ute', 'Helga', 'Anja', 'Silke', 'Katrin', 'Tanja'];
const LAST_NAMES = ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Koch', 'Richter',
  'Klein', 'Wolf', 'Schröder', 'Neumann', 'Schwarz', 'Braun', 'Zimmermann', 'Krüger', 'Hartmann', 'Lange', 'Krause', 'Lehmann', 'Köhler',
  'Brandt', 'Vogel', 'Kaiser', 'Peters', 'Jung', 'Hahn', 'Ziegler', 'Kuhn', 'Pohl', 'Albrecht', 'Busch', 'Seidel', 'Franke'];

const AUTOBAHNEN = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A45', 'A61'];
