'use strict';
// =====================================================================
//  Wolters Trucking – Firmenlogos (eigene, einfache Zeichnungen).
//  Jedes Logo = Form (in der Firmenfarbe) + Zeichen oder Buchstabe,
//  dazu Zeichenfarbe und Rand frei wählbar.
//  Koordinaten: 0 … 100.
// =====================================================================

// Formen: o = Fläche, i = innerer Ring (Umriss)
const star5 = (r1, r2, cy = 52) => { let p = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? r2 : r1; p += `${(50 + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)} `; } return p; };
const sealPts = (r1, r2, n = 32) => { let p = ''; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, r = k % 2 ? r2 : r1; p += `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)} `; } return p; };
const SHAPES = {
  kreis: ['Kreis', '<circle cx="50" cy="50" r="45"/>', '<circle cx="50" cy="50" r="38"/>'],
  wappen: ['Wappen', '<path d="M50 4 L90 16 Q90 66 50 96 Q10 66 10 16Z"/>', '<path d="M50 11 L83 21 Q83 62 50 88 Q17 62 17 21Z"/>'],
  sechseck: ['Sechseck', '<polygon points="50,4 90,27 90,73 50,96 10,73 10,27"/>', '<polygon points="50,12 83,31 83,69 50,88 17,69 17,31"/>'],
  quadrat: ['Quadrat', '<rect x="6" y="6" width="88" height="88" rx="20"/>', '<rect x="13" y="13" width="74" height="74" rx="14"/>'],
  siegel: ['Siegel', `<polygon points="${sealPts(47, 41)}"/>`, '<circle cx="50" cy="50" r="35"/>'],
  achteck: ['Achteck', '<polygon points="31,5 69,5 95,31 95,69 69,95 31,95 5,69 5,31"/>', '<polygon points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34"/>'],
  raute: ['Raute', '<polygon points="50,2 98,50 50,98 2,50"/>', '<polygon points="50,12 88,50 50,88 12,50"/>'],
  pille: ['Schild quer', '<rect x="2" y="20" width="96" height="60" rx="30"/>', '<rect x="9" y="27" width="82" height="46" rx="23"/>'],
  blume: ['Blume', [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<circle cx="${(50 + Math.cos(a * Math.PI / 180) * 30).toFixed(1)}" cy="${(50 + Math.sin(a * Math.PI / 180) * 30).toFixed(1)}" r="17"/>`).join('') + '<circle cx="50" cy="50" r="34"/>', '<circle cx="50" cy="50" r="36"/>'],
  stern: ['Stern', `<polygon points="${star5(50, 30, 54)}" stroke-linejoin="round"/>`, `<polygon points="${star5(41, 24, 54)}"/>`],
  rahmen: ['Viereck', '<rect x="4" y="4" width="92" height="92" rx="4"/>', '<rect x="11" y="11" width="78" height="78" rx="2"/>'],
  zahn: ['Zahnrad', `<polygon points="${sealPts(49, 42, 24)}"/><circle cx="50" cy="50" r="43"/>`, '<circle cx="50" cy="50" r="34"/>'],
  ohne: ['Nur Zeichen', '', ''],
};
const SHAPE_KEYS = Object.keys(SHAPES);
const SHAPE_ORDER = ['kreis', 'wappen', 'sechseck', 'quadrat', 'siegel', 'achteck'];
const SIGN_COLORS = [['Weiß', '#ffffff'], ['Schwarz', '#1d2733'], ['Gold', '#e0b400'], ['Silber', '#c4ccd4'], ['Gelb', '#f2c200'], ['Orange', '#e8772e'],
  ['Rot', '#d32f2f'], ['Grün', '#2e7d32'], ['Blau', '#1f5fbf'], ['Hellblau', '#8fd0ff'], ['Pink', '#e0559a'], ['Braun', '#7b5434']];
const FRAMES = ['Feiner Ring', 'Ohne Ring', 'Kräftiger Ring', 'Dunkler Rand', 'Doppelter Ring'];
let LW = '#fff';   // Farbe des Zeichens (wird beim Zeichnen gesetzt)
const gear = c => { let s = `<circle cx="50" cy="50" r="19" fill="${LW}"/>`; for (let i = 0; i < 8; i++) s += `<rect x="45" y="22" width="10" height="12" rx="2" fill="${LW}" transform="rotate(${i * 45} 50 50)"/>`; return s + `<circle cx="50" cy="50" r="7" fill="${c}"/>`; };
const wrench = (c, rot) => `<g transform="rotate(${rot} 50 50)"><rect x="46" y="34" width="8" height="40" rx="3" fill="${LW}"/><circle cx="50" cy="29" r="11" fill="${LW}"/><rect x="46" y="15" width="8" height="13" fill="${c}"/></g>`;

// [Name, Zeichen(c)]
const LOGOS = [
  ['Laster', c => `<path d="M20 62 V36 H56 V62Z M58 44 H70 L80 53 V62 H58Z" fill="${LW}"/><path d="M62 46 H69 L75 52 H62Z" fill="${c}"/><circle cx="32" cy="65" r="7" fill="#1d2733" stroke="${LW}" stroke-width="3"/><circle cx="69" cy="65" r="7" fill="#1d2733" stroke="${LW}" stroke-width="3"/>`],
  ['Rad', c => `<circle cx="50" cy="50" r="23" fill="none" stroke="${LW}" stroke-width="7"/><circle cx="50" cy="50" r="6" fill="${LW}"/>${[0, 60, 120].map(a => `<line x1="50" y1="28" x2="50" y2="72" stroke="${LW}" stroke-width="4" transform="rotate(${a} 50 50)"/>`).join('')}`],
  ['Stern', c => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 27; p += `${(50 + Math.cos(a) * r).toFixed(1)},${(52 + Math.sin(a) * r).toFixed(1)} `; } return `<polygon points="${p}" fill="${LW}"/>`; }],
  ['Blitz', c => `<path d="M57 18 L33 55 H48 L41 82 L68 43 H53Z" fill="${LW}"/>`],
  ['Krone', c => `<path d="M26 64 L22 34 L38 48 L50 28 L62 48 L78 34 L74 64Z" fill="${LW}"/><rect x="26" y="66" width="48" height="8" rx="2" fill="${LW}"/><circle cx="50" cy="55" r="4" fill="${c}"/>`],
  ['Anker', c => `<circle cx="50" cy="26" r="6" fill="none" stroke="${LW}" stroke-width="4"/><path d="M50 32 V76 M38 42 H62 M27 58 Q31 77 50 77 Q69 77 73 58" stroke="${LW}" stroke-width="6" fill="none" stroke-linecap="round"/>`],
  ['Berge', c => `<path d="M16 72 L40 34 L53 54 L63 42 L84 72Z" fill="${LW}"/><path d="M40 34 L33 45 L40 42 L46 46Z M63 42 L58 50 L63 48 L67 50Z" fill="${c}" opacity=".5"/>`],
  ['Pfeil', c => `<path d="M20 42 H52 V28 L80 50 L52 72 V58 H20Z" fill="${LW}"/>`],
  ['Weltkugel', c => `<circle cx="50" cy="50" r="25" fill="none" stroke="${LW}" stroke-width="5"/><ellipse cx="50" cy="50" rx="11" ry="25" fill="none" stroke="${LW}" stroke-width="4"/><path d="M25 50 H75 M30 37 H70 M30 63 H70" stroke="${LW}" stroke-width="3.5"/>`],
  ['Flügel', c => `<path d="M16 60 Q36 28 84 30 Q72 38 77 41 Q61 43 68 48 Q52 50 59 55 Q44 57 48 62 Q32 66 16 60Z" fill="${LW}"/>`],
  ['Herz', c => `<path d="M50 78 L25 53 Q14 40 25 29 Q38 20 50 35 Q62 20 75 29 Q86 40 75 53Z" fill="${LW}"/>`],
  ['Sonne', c => `<circle cx="50" cy="50" r="13" fill="${LW}"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="50" y1="21" x2="50" y2="31" stroke="${LW}" stroke-width="5" stroke-linecap="round" transform="rotate(${a} 50 50)"/>`).join('')}`],
  ['Tanne', c => `<path d="M50 18 L68 44 H60 L76 64 H24 L40 44 H32Z" fill="${LW}"/><rect x="45" y="64" width="10" height="12" fill="${LW}"/>`],
  ['Hufeisen', c => `<path d="M33 26 V50 Q33 74 50 74 Q67 74 67 50 V26" stroke="${LW}" stroke-width="11" fill="none"/>${[[33, 34], [33, 48], [67, 34], [67, 48], [50, 74]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${c}"/>`).join('')}`],
  ['Schlüssel', c => `<circle cx="33" cy="50" r="12" fill="none" stroke="${LW}" stroke-width="6"/><rect x="44" y="47" width="36" height="7" fill="${LW}"/><rect x="64" y="53" width="5" height="10" fill="${LW}"/><rect x="73" y="53" width="5" height="7" fill="${LW}"/>`],
  ['Zahnrad', gear],
  ['Kompass', c => `<circle cx="50" cy="50" r="26" fill="none" stroke="${LW}" stroke-width="5"/><polygon points="50,24 57,50 43,50" fill="${LW}"/><polygon points="43,50 57,50 50,76" fill="none" stroke="${LW}" stroke-width="3"/><circle cx="50" cy="50" r="3.5" fill="${c}"/>`],
  ['Flamme', c => `<path d="M50 18 Q67 38 62 56 Q71 52 70 42 Q82 62 67 77 Q59 83 50 83 Q33 83 29 67 Q27 54 38 45 Q38 56 44 58 Q39 40 50 18Z" fill="${LW}"/>`],
  ['Diamant', c => `<path d="M31 34 H69 L80 47 L50 79 L20 47Z" fill="${LW}"/><path d="M20 47 H80 M40 34 L50 47 L60 34 M50 47 L50 79 M40 34 L36 47 L50 79 M60 34 L64 47 L50 79" stroke="${c}" stroke-width="2" fill="none"/>`],
  ['Rakete', c => `<path d="M50 16 Q63 30 63 52 V65 H37 V52 Q37 30 50 16Z" fill="${LW}"/><path d="M37 52 L27 68 L37 65Z M63 52 L73 68 L63 65Z" fill="${LW}"/><circle cx="50" cy="40" r="6" fill="${c}"/><path d="M43 67 L50 83 L57 67Z" fill="#f2b705"/>`],
  ['Welle', c => `<path d="M18 42 Q26 32 34 42 T50 42 T66 42 T82 42 M18 60 Q26 50 34 60 T50 60 T66 60 T82 60" stroke="${LW}" stroke-width="7" fill="none" stroke-linecap="round"/>`],
  ['Werkzeug', c => wrench(c, 45) + wrench(c, -45)],
  ['Stier', c => `<path d="M18 30 Q20 56 42 56 L58 56 Q80 56 82 30 Q72 46 58 46 L42 46 Q28 46 18 30Z" fill="${LW}"/><path d="M38 52 Q38 76 50 81 Q62 76 62 52Z" fill="${LW}"/><circle cx="44" cy="62" r="2.5" fill="${c}"/><circle cx="56" cy="62" r="2.5" fill="${c}"/>`],
  ['Kleeblatt', c => `${[[50, 35], [65, 50], [50, 65], [35, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${LW}"/>`).join('')}<path d="M54 56 Q62 70 72 76" stroke="${LW}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="${c}"/>`],
  ['Burg', c => `<path d="M28 78 V36 H35 V27 H43 V36 H46 V27 H54 V36 H57 V27 H65 V36 H72 V78Z" fill="${LW}"/><path d="M43 78 V64 Q50 55 57 64 V78Z" fill="${c}"/><rect x="47" y="42" width="6" height="9" fill="${c}"/>`],
  ['Schwalbe', c => `<path d="M14 38 Q36 42 48 55 Q56 38 86 33 Q68 45 63 58 Q58 71 46 71 Q40 63 28 68 Q35 58 14 38Z" fill="${LW}"/>`],
  ['Paket', c => `<path d="M24 37 L50 24 L76 37 V65 L50 78 L24 65Z" fill="${LW}"/><path d="M24 37 L50 50 L76 37 M50 50 V78 M37 30.5 L63 43.5" stroke="${c}" stroke-width="3" fill="none"/>`],
  ['Straße', c => `<path d="M41 20 H59 L82 80 H18Z" fill="${LW}"/><path d="M50 26 V34 M50 42 V52 M50 61 V75" stroke="${c}" stroke-width="4"/>`],
  ['Geweih', c => `<path d="M50 72 V54 M50 54 Q35 50 31 28 M37 43 L24 39 M33 35 L26 24 M50 54 Q65 50 69 28 M63 43 L76 39 M67 35 L74 24" stroke="${LW}" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="70" rx="8" ry="10" fill="${LW}"/>`],
  ['Lenkrad', c => `<circle cx="50" cy="50" r="25" fill="none" stroke="${LW}" stroke-width="7"/><circle cx="50" cy="50" r="8" fill="${LW}"/><path d="M50 50 L27 58 M50 50 L73 58 M50 50 V75" stroke="${LW}" stroke-width="6"/>`],
  // ---- neue Zeichen ----
  ['Kaffeetasse', c => `<path d="M28 40 H64 V62 Q64 76 50 76 H42 Q28 76 28 62Z" fill="${LW}"/><circle cx="68" cy="53" r="9" fill="none" stroke="${LW}" stroke-width="5"/><path d="M38 34 Q34 28 38 22 M48 34 Q44 28 48 22 M58 34 Q54 28 58 22" stroke="${LW}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`],
  ['Brezel', c => `<path d="M50 74 Q22 76 24 50 Q26 28 42 34 Q56 42 50 74 Q44 42 58 34 Q74 28 76 50 Q78 76 50 74 M30 62 L70 62" stroke="${LW}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`],
  ['Fisch', c => `<path d="M22 50 Q44 26 70 50 Q44 74 22 50Z M68 50 L84 36 V64Z" fill="${LW}"/><circle cx="36" cy="47" r="3.5" fill="${c}"/><path d="M50 40 Q56 50 50 60" stroke="${c}" stroke-width="2.5" fill="none"/>`],
  ['Möwe', c => `<path d="M16 46 Q32 32 50 50 Q68 32 84 46 Q68 40 50 60 Q32 40 16 46Z" fill="${LW}"/>`],
  ['Leuchtturm', c => `<path d="M42 30 H58 L64 78 H36Z" fill="${LW}"/><rect x="40" y="20" width="20" height="10" fill="${LW}"/><path d="M39 46 H61 L62 54 H38Z M37 64 H63 L64 70 H36Z" fill="${c}"/><path d="M60 24 L84 16 M60 26 L84 32 M40 24 L16 16 M40 26 L16 32" stroke="${LW}" stroke-width="3" stroke-linecap="round"/>`],
  ['Windrad', c => `<path d="M48 48 L46 82 H54 L52 48Z" fill="${LW}"/>${[0, 120, 240].map(a => `<path d="M50 44 Q46 30 50 14 Q56 30 52 44Z" fill="${LW}" transform="rotate(${a} 50 46)"/>`).join('')}<circle cx="50" cy="46" r="5" fill="${LW}" stroke="${c}" stroke-width="2"/>`],
  ['Blume', c => `${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="50" cy="32" rx="9" ry="15" fill="${LW}" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="9" fill="${c}"/>`],
  ['Laubbaum', c => `<circle cx="50" cy="40" r="20" fill="${LW}"/><circle cx="36" cy="50" r="13" fill="${LW}"/><circle cx="64" cy="50" r="13" fill="${LW}"/><rect x="45" y="54" width="10" height="26" fill="${LW}"/>`],
  ['Mond', c => `<circle cx="48" cy="50" r="27" fill="${LW}"/><circle cx="60" cy="42" r="23" fill="${c}"/><circle cx="70" cy="68" r="3" fill="${LW}"/><circle cx="78" cy="30" r="2.5" fill="${LW}"/>`],
  ['Wolke', c => `<circle cx="38" cy="56" r="14" fill="${LW}"/><circle cx="54" cy="46" r="18" fill="${LW}"/><circle cx="68" cy="58" r="12" fill="${LW}"/><rect x="30" y="56" width="40" height="14" rx="7" fill="${LW}"/>`],
  ['Tropfen', c => `<path d="M50 18 Q72 46 72 58 Q72 80 50 80 Q28 80 28 58 Q28 46 50 18Z" fill="${LW}"/><path d="M40 58 Q40 68 48 72" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`],
  ['Haus', c => `<path d="M20 50 L50 24 L80 50 H72 V78 H28 V50Z" fill="${LW}"/><rect x="44" y="58" width="12" height="20" fill="${c}"/><rect x="33" y="54" width="8" height="8" fill="${c}"/><rect x="59" y="54" width="8" height="8" fill="${c}"/>`],
  ['Kran', c => `<path d="M30 80 V24 M30 24 H80 M30 34 L44 24 M70 24 V46" stroke="${LW}" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="62" y="46" width="16" height="12" fill="${LW}"/><rect x="20" y="76" width="22" height="6" fill="${LW}"/>`],
  ['Hammer', c => `<g transform="rotate(-35 50 50)"><rect x="46" y="34" width="8" height="46" rx="3" fill="${LW}"/><rect x="30" y="22" width="40" height="15" rx="3" fill="${LW}"/></g>`],
  ['Schiff', c => `<path d="M18 58 H82 L72 76 H28Z" fill="${LW}"/><rect x="34" y="42" width="34" height="14" fill="${LW}"/><rect x="40" y="28" width="9" height="14" fill="${LW}"/><rect x="54" y="32" width="9" height="10" fill="${LW}"/><circle cx="42" cy="49" r="3" fill="${c}"/><circle cx="52" cy="49" r="3" fill="${c}"/><circle cx="62" cy="49" r="3" fill="${c}"/>`],
  ['Flugzeug', c => `<path d="M50 16 Q55 18 55 30 V44 L82 56 V62 L55 56 V70 L64 78 V82 L50 78 L36 82 V78 L45 70 V56 L18 62 V56 L45 44 V30 Q45 18 50 16Z" fill="${LW}"/>`],
  ['Fass', c => `<path d="M32 24 H68 Q76 50 68 76 H32 Q24 50 32 24Z" fill="${LW}"/><path d="M29 36 H71 M27 50 H73 M29 64 H71" stroke="${c}" stroke-width="3"/>`],
  ['Ähre', c => `<path d="M50 84 V30" stroke="${LW}" stroke-width="4"/>${[30, 40, 50, 60].map(y => `<ellipse cx="42" cy="${y}" rx="6" ry="9" fill="${LW}" transform="rotate(-30 42 ${y})"/><ellipse cx="58" cy="${y}" rx="6" ry="9" fill="${LW}" transform="rotate(30 58 ${y})"/>`).join('')}<ellipse cx="50" cy="22" rx="5" ry="9" fill="${LW}"/>`],
  ['Apfel', c => `<path d="M50 34 Q30 22 24 44 Q20 70 38 78 Q44 80 50 76 Q56 80 62 78 Q80 70 76 44 Q70 22 50 34Z" fill="${LW}"/><path d="M50 34 Q50 24 54 18" stroke="${LW}" stroke-width="4" fill="none"/><path d="M55 26 Q66 16 72 22 Q64 30 55 26Z" fill="${LW}"/>`],
  ['Pfote', c => `<ellipse cx="50" cy="62" rx="16" ry="13" fill="${LW}"/><ellipse cx="30" cy="46" rx="7" ry="9" fill="${LW}"/><ellipse cx="42" cy="34" rx="7" ry="9" fill="${LW}"/><ellipse cx="58" cy="34" rx="7" ry="9" fill="${LW}"/><ellipse cx="70" cy="46" rx="7" ry="9" fill="${LW}"/>`],
  ['Glocke', c => `<path d="M30 68 Q34 62 34 46 Q34 26 50 24 Q66 26 66 46 Q66 62 70 68Z" fill="${LW}"/><circle cx="50" cy="74" r="6" fill="${LW}"/><circle cx="50" cy="20" r="4" fill="${LW}"/>`],
  ['Uhr', c => `<circle cx="50" cy="50" r="26" fill="${LW}"/><path d="M50 50 V32 M50 50 L62 58" stroke="${c}" stroke-width="5" stroke-linecap="round"/>${[0, 90, 180, 270].map(a => `<rect x="48.5" y="27" width="3" height="6" fill="${c}" transform="rotate(${a} 50 50)"/>`).join('')}`],
  ['Musiknote', c => `<path d="M40 30 L70 22 V62" stroke="${LW}" stroke-width="6" fill="none"/><path d="M40 30 V70" stroke="${LW}" stroke-width="6"/><ellipse cx="33" cy="70" rx="10" ry="8" fill="${LW}"/><ellipse cx="63" cy="62" rx="10" ry="8" fill="${LW}"/>`],
  ['Zapfsäule', c => `<rect x="28" y="24" width="30" height="54" rx="4" fill="${LW}"/><rect x="33" y="30" width="20" height="12" fill="${c}"/><path d="M58 36 H66 Q72 36 72 44 V62 Q72 68 66 68" stroke="${LW}" stroke-width="5" fill="none"/><rect x="24" y="76" width="38" height="6" fill="${LW}"/>`],
  ['Ampel', c => `<rect x="36" y="16" width="28" height="64" rx="8" fill="${LW}"/><circle cx="50" cy="30" r="7" fill="#d32f2f"/><circle cx="50" cy="48" r="7" fill="#f2c200"/><circle cx="50" cy="66" r="7" fill="#2e9d47"/>`],
  ['Häkchen', c => `<path d="M24 52 L42 70 L78 30" stroke="${LW}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`],
  ['Schneeflocke', c => `<g stroke="${LW}" stroke-width="5" stroke-linecap="round">${[0, 60, 120].map(a => `<g transform="rotate(${a} 50 50)"><path d="M50 22 V78 M50 30 L42 24 M50 30 L58 24 M50 70 L42 76 M50 70 L58 76"/></g>`).join('')}</g>`],
  ['Feder', c => `<path d="M30 78 Q30 40 70 20 Q74 50 40 70Z" fill="${LW}"/><path d="M26 82 Q44 54 66 26" stroke="${c}" stroke-width="2.5" fill="none"/>`],
  ['Pokal', c => `<path d="M32 22 H68 Q68 58 50 60 Q32 58 32 22Z" fill="${LW}"/><path d="M32 28 Q20 28 22 40 Q24 48 34 48 M68 28 Q80 28 78 40 Q76 48 66 48" stroke="${LW}" stroke-width="4" fill="none"/><rect x="46" y="58" width="8" height="12" fill="${LW}"/><rect x="36" y="70" width="28" height="8" rx="2" fill="${LW}"/>`],
  ['Würfel', c => `<rect x="24" y="24" width="52" height="52" rx="10" fill="${LW}"/>${[[36, 36], [64, 36], [50, 50], [36, 64], [64, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join('')}`],
  ['Kirschen', c => `<path d="M38 64 Q42 38 60 24 M64 60 Q62 40 60 24" stroke="${LW}" stroke-width="4" fill="none"/><circle cx="36" cy="66" r="12" fill="${LW}"/><circle cx="64" cy="62" r="12" fill="${LW}"/><path d="M60 24 Q72 18 78 26 Q68 32 60 24Z" fill="${LW}"/>`],
  ['Sanduhr', c => `<path d="M30 20 H70 V26 Q70 40 54 50 Q70 60 70 74 V80 H30 V74 Q30 60 46 50 Q30 40 30 26Z" fill="${LW}"/><path d="M40 72 Q50 60 60 72Z M42 32 H58 Q54 40 50 42 Q46 40 42 32Z" fill="${c}"/>`],
  ['Glühbirne', c => `<path d="M50 18 Q72 18 72 42 Q72 54 60 62 V70 H40 V62 Q28 54 28 42 Q28 18 50 18Z" fill="${LW}"/><rect x="40" y="72" width="20" height="5" fill="${LW}"/><rect x="43" y="79" width="14" height="5" rx="2" fill="${LW}"/><path d="M44 50 L50 40 L56 50" stroke="${c}" stroke-width="2.5" fill="none"/>`],
  ['Fahne', c => `<path d="M30 18 V84" stroke="${LW}" stroke-width="5" stroke-linecap="round"/><path d="M32 22 Q46 14 58 22 Q70 30 80 22 V52 Q70 60 58 52 Q46 44 32 52Z" fill="${LW}"/>`],
  ['Brötchen', c => `<path d="M18 58 Q18 34 50 34 Q82 34 82 58 Q82 70 50 70 Q18 70 18 58Z" fill="${LW}"/><path d="M34 42 Q50 50 66 42 M30 52 Q50 62 70 52" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`],
  ['Hase', c => `<ellipse cx="40" cy="30" rx="7" ry="18" fill="${LW}"/><ellipse cx="60" cy="30" rx="7" ry="18" fill="${LW}"/><circle cx="50" cy="60" r="20" fill="${LW}"/><circle cx="43" cy="56" r="3" fill="${c}"/><circle cx="57" cy="56" r="3" fill="${c}"/><path d="M47 66 L50 69 L53 66" stroke="${c}" stroke-width="2.5" fill="none"/>`],
  ['Eule', c => `<path d="M26 30 L36 40 Q50 30 64 40 L74 30 Q78 56 70 70 Q60 82 50 82 Q40 82 30 70 Q22 56 26 30Z" fill="${LW}"/><circle cx="40" cy="52" r="9" fill="${c}"/><circle cx="60" cy="52" r="9" fill="${c}"/><circle cx="40" cy="52" r="4" fill="${LW}"/><circle cx="60" cy="52" r="4" fill="${LW}"/><path d="M46 62 L50 68 L54 62Z" fill="${c}"/>`],
  ['Kleiner LKW', c => `<rect x="16" y="34" width="46" height="30" rx="3" fill="${LW}"/><path d="M64 42 H76 L86 54 V64 H64Z" fill="${LW}"/><circle cx="30" cy="68" r="7" fill="${c}" stroke="${LW}" stroke-width="3"/><circle cx="74" cy="68" r="7" fill="${c}" stroke="${LW}" stroke-width="3"/>`],
  ['Herz-Laster', c => `<path d="M50 78 L25 53 Q14 40 25 29 Q38 20 50 35 Q62 20 75 29 Q86 40 75 53Z" fill="${LW}"/><path d="M34 44 H56 V56 H34Z M57 48 H63 L67 52 V56 H57Z" fill="${c}"/>`],
  ['Doppelpfeil', c => `<path d="M14 50 L32 34 V44 H68 V34 L86 50 L68 66 V56 H32 V66Z" fill="${LW}"/>`],
  ['Plus', c => `<path d="M42 20 H58 V42 H80 V58 H58 V80 H42 V58 H20 V42 H42Z" fill="${LW}"/>`],
  ['Unendlich', c => `<path d="M50 50 Q38 32 28 36 Q16 42 20 54 Q26 66 38 60 Q44 56 50 50 Q56 44 62 40 Q74 34 80 46 Q84 58 72 64 Q62 68 50 50Z" stroke="${LW}" stroke-width="7" fill="none"/>`],
];
// Buchstaben A–Z als Zeichen
const LETTER_START = LOGOS.length;
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') LOGOS.push([`Buchstabe ${ch}`, c => `<text x="50" y="67" font-family="Georgia, 'Times New Roman', serif" font-size="50" font-weight="700" text-anchor="middle" fill="${LW}">${ch}</text>`]);
// Logo-Nummer: Zeichen + Form + Zeichenfarbe + Rand stecken in einer Zahl (alte Nummern 0–29 bleiben gültig)
function logoParts(i) {
  i = Number(i) || 0;
  const sym = i % 1000, sh = Math.floor(i / 1000) % 100, sc = Math.floor(i / 100000) % 100, fr = Math.floor(i / 10000000) % 10;
  return { sym: LOGOS[sym] ? sym : 0, shape: sh ? SHAPE_KEYS[sh - 1] || 'kreis' : SHAPE_ORDER[sym % SHAPE_ORDER.length], sign: sc, frame: fr };
}
const logoCode = ({ sym, shape, sign, frame }) => sym + (SHAPE_KEYS.indexOf(shape) + 1) * 1000 + sign * 100000 + frame * 10000000;
function randomLogo() {
  return logoCode({ sym: Math.floor(Math.random() * LETTER_START), shape: pick(SHAPE_KEYS.filter(k => k !== 'ohne')), sign: Math.random() < 0.7 ? 0 : Math.floor(Math.random() * SIGN_COLORS.length), frame: Math.floor(Math.random() * FRAMES.length) });
}

// Inhalt (ohne <svg>) für die Verwendung in anderen SVGs, z. B. auf der Karte
function logoInner(i, color) {
  const P = logoParts(i), L = LOGOS[P.sym], S = SHAPES[P.shape] || SHAPES.kreis;
  const signCol = (SIGN_COLORS[P.sign] || SIGN_COLORS[0])[1];
  if (P.shape === 'ohne') { LW = color; const out = `<g>${L[1]('#ffffff')}</g>`; LW = '#fff'; return out; }
  const edge = P.frame === 3 ? ' stroke="#1d2733" stroke-width="5"' : '';
  const ring = P.frame === 1 || P.frame === 3 ? '' : P.frame === 2 ? `<g fill="none" stroke="${signCol}" stroke-width="5">${S[2]}</g>`
    : P.frame === 4 ? `<g fill="none" stroke="${signCol}" stroke-width="2" opacity=".85">${S[2]}<g transform="translate(50 50) scale(.88) translate(-50 -50)">${S[2]}</g></g>`
    : `<g fill="none" stroke="${signCol}" stroke-width="2.5" opacity=".7">${S[2]}</g>`;
  LW = signCol; const sign = L[1](color); LW = '#fff';
  const sc = { pille: 0.6, raute: 0.68, stern: 0.6, blume: 0.92 }[P.shape];
  const tr = sc ? ` transform="translate(50 ${P.shape === 'stern' ? 55 : 50}) scale(${sc}) translate(-50 -50)"` : '';
  return `<g><g fill="${color}"${edge}>${S[1]}</g>${ring}<g${tr}>${sign}</g></g>`;
}
const logoName = i => (LOGOS[logoParts(i).sym] || LOGOS[0])[0];
function logoSvg(i, color, size = 48, cls = '') {
  return `<svg class="logo ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><title>${logoName(i)}</title>${logoInner(i, color)}</svg>`;
}
// Farben für Lack und Logo
const PAINTS = [['Rot', '#d32f2f'], ['Orange', '#e8772e'], ['Gelb', '#f2c200'], ['Hellgrün', '#7cb342'], ['Dunkelgrün', '#2e7d32'], ['Türkis', '#18a3a3'],
  ['Hellblau', '#4fa8e8'], ['Blau', '#1f5fbf'], ['Dunkelblau', '#1f3a5a'], ['Lila', '#6b4fa0'], ['Pink', '#e0559a'], ['Weinrot', '#8a2b2b'],
  ['Braun', '#7b5434'], ['Schwarz', '#2b2d31'], ['Grau', '#7d8790'], ['Weiß', '#f4f5f6']];
const swatches = (cur, attr) => `<div class="swatches">${PAINTS.map(([n, c]) => `<button class="sw ${c === cur ? 'on' : ''}" ${attr}="${c}" title="${n}" style="background:${c}"></button>`).join('')}</div>`;
const companyOf = p => p.company || `Spedition ${p.name}`;
const logoColorOf = p => p.logoColor || p.color;
// Aussehen eines LKWs: Lack + Firmenlogo
const truckLook = (p, t) => ({ paint: (t && t.paint) || p.paint || (ART[t ? t.type : ''] || {}).paint || '#e8772e', logo: logoOf(p), lc: logoColorOf(p), deco: (t && t.deco) || null, trailer: !!(t && t.trailer), ad: t && t.ad ? t.ad.firm : null });
const dealerLook = (p, tid) => ({ paint: p.paint || (ART[tid] || {}).paint || '#e8772e', logo: logoOf(p), lc: logoColorOf(p) });
// Für Filmszenen (im Nachrichten-Objekt gespeichert)
const tAnim = (p, t) => ({ pc: truckLook(p, t).paint, lg: logoOf(p), lc: logoColorOf(p), dc: t && t.deco && typeof decoCode === 'function' ? decoCode(t.deco) : '' });
const logoOf = p => (typeof p.logo === 'number' ? p.logo : p.id * 3 % 30);

// Logo-Baukasten: Farbe, Form, Zeichenfarbe, Rand und Zeichen – mit großer Vorschau
function openLogoPicker(current, color, title, onPick, okLabel = '✔ Übernehmen') {
  const P = logoParts(current); let col = color;
  const code = () => logoCode(P);
  const chip = (attr, v, on, inner, label) => `<button class="lchip ${on ? 'on' : ''}" ${attr}="${v}" title="${label}">${inner}<small>${label}</small></button>`;
  const grid = (from, to) => LOGOS.slice(from, to).map((L, k) => { const i = from + k; return `<button class="logopick ${i === P.sym ? 'on' : ''}" data-logo="${i}">${logoSvg(logoCode({ ...P, sym: i }), col, 64)}<small>${L[0].replace('Buchstabe ', '')}</small></button>`; }).join('');
  const body = () => `<div class="lpwrap"><div class="lpprev">${logoSvg(code(), col, 150)}<p class="small muted">So sieht Ihr Logo aus – auf LKW, Karte und Zeitung.</p></div><div class="lpopts">
    <p class="lpstep"><b>1. Farbe:</b></p>${swatches(col, 'data-lc')}
    <p class="lpstep"><b>2. Form:</b></p><div class="lchips">${SHAPE_KEYS.map(k => chip('data-shape', k, P.shape === k, logoSvg(logoCode({ ...P, shape: k }), col, 46), SHAPES[k][0])).join('')}</div>
    <p class="lpstep"><b>3. Farbe vom Zeichen:</b></p><div class="swatches">${SIGN_COLORS.map(([n, c], i) => `<button class="sw ${P.sign === i ? 'on' : ''}" data-sign="${i}" title="${n}" style="background:${c}"></button>`).join('')}</div>
    <p class="lpstep"><b>4. Rand:</b></p><div class="lchips">${FRAMES.map((n, i) => chip('data-frame', i, P.frame === i, logoSvg(logoCode({ ...P, frame: i }), col, 46), n)).join('')}</div>
    <p class="lpstep"><b>5. Zeichen:</b></p><div class="logogrid">${grid(0, LETTER_START)}</div>
    <p class="lpstep"><b>… oder ein Buchstabe:</b></p><div class="logogrid letters">${grid(LETTER_START, LOGOS.length)}</div></div></div>`;
  const back = showModal({ title, wide: true, body: '<div class="lpbody"></div>',
    buttons: [{ label: '🎲 Zufall', keepOpen: true, act: () => { Object.assign(P, logoParts(randomLogo())); col = pick(PAINTS)[1]; draw(); } },
      { label: okLabel, cls: 'primary', act: () => onPick(code(), col) }, { label: 'Abbrechen' }] });
  const root = back.querySelector('.lpbody');
  function draw() { const o = root.querySelector('.lpopts'), st = o ? o.scrollTop : 0; root.innerHTML = body(); root.querySelector('.lpopts').scrollTop = st; }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-lc],[data-shape],[data-sign],[data-frame],[data-logo]'); if (!b) return;
    if (b.dataset.lc) col = b.dataset.lc;
    else if (b.dataset.shape) P.shape = b.dataset.shape;
    else if (b.dataset.sign) P.sign = Number(b.dataset.sign);
    else if (b.dataset.frame) P.frame = Number(b.dataset.frame);
    else P.sym = Number(b.dataset.logo);
    draw();
  });
  draw();
}

// Lackierung wählen – beim Kauf (gratis) oder später in der Werkstatt (500 €)
const REPAINT_COST = 500;
function choosePaint(p, t, isNew, onDone) {
  const old = t.paint || truckLook(p, t).paint; let cur = old;
  const prev = () => truckThumb(t.type, 'big', false, { ...truckLook(p, t), paint: cur });
  const m = showModal({ title: isNew ? `🎨 Welche Farbe soll ${esc(t.name)} bekommen?` : `🎨 ${esc(t.name)} umlackieren`, wide: true,
    body: `<div class="paintbox"><div class="paintprev">${prev()}</div><div><p>${isNew ? 'Suchen Sie eine Lackfarbe aus. Ihr Firmenlogo kommt automatisch an die Seite.' : `Neue Farbe aussuchen. Die Lackiererei kostet ${eur(REPAINT_COST)}.`}</p>
      ${swatches(cur, 'data-pc')}<p class="small muted">Das Logo und seine Farbe ändern Sie im Menü unter „Firmenname & Logo“.</p></div></div>`,
    buttons: isNew ? [{ label: 'Fertig', cls: 'primary', act: () => { t.paint = cur; p.paint = cur; save(); render(); onDone && onDone(); } }]
      : [{ label: `Lackieren (${eur(REPAINT_COST)})`, cls: 'primary', act: () => {
        if (cur === old) return;
        if (p.cash < REPAINT_COST) { toast('Dafür reicht das Geld nicht.'); return; }
        pay(p, 'other', REPAINT_COST); t.paint = cur; logNow(p, `${t.name} wurde neu lackiert.`, 'good'); save(); render(); say('Schick, der neue Lack!'); } }, { label: 'Abbrechen' }] });
  m.querySelector('.swatches').addEventListener('click', e => {
    const b = e.target.closest('[data-pc]'); if (!b) return;
    cur = b.dataset.pc; m.querySelectorAll('[data-pc]').forEach(x => x.classList.toggle('on', x === b));
    m.querySelector('.paintprev').innerHTML = prev();
  });
}
