'use strict';
// =====================================================================
//  Wolters Trucking – eigene Spielfigur: Baukasten, Editor und die
//  Figur am linken Rand, die blinzelt und bei Aktionen etwas sagt.
// =====================================================================

const SKINS = ['#fbe0cc', '#f6d5bd', '#efc6a6', '#e2b08b', '#cf9a72', '#b07a55', '#8d5b3c', '#6a4129'];
const HAIR_COLORS = [['Schwarz', '#1e1a18'], ['Dunkelbraun', '#4a2f1d'], ['Braun', '#7a4b2a'], ['Kupfer', '#c0561f'], ['Rot', '#a3261c'], ['Blond', '#e2b65c'],
  ['Hellblond', '#f0d99a'], ['Grau', '#9a9a9a'], ['Weiß', '#ececec'], ['Blau', '#2f7fd1'], ['Pink', '#e05aa8'], ['Grün', '#3fae5a']];
const SHIRTS = ['#e8772e', '#2f7fd1', '#2f8a4a', '#c0392b', '#9b4dca', '#f2b705', '#16a3a3', '#5d7486', '#d63384', '#2b2b2b', '#ffffff', '#8a5a2b', '#a8d8ff', '#f4b6c2', '#7cb342', '#1f3a5a'];
const EYE_NAMES = ['Punkte', 'Kulleraugen', 'Verschlafen', 'Fröhlich', 'Erstaunt', 'Misstrauisch', 'Glitzer', 'Schielend', 'Müde', 'Wütend'];
const MOUTH_NAMES = ['Lächeln', 'Grinsen', 'Neutral', 'Schief', 'Lachen', 'Zunge raus', 'Hasenzähne', 'Zahnlücke', 'Schmollmund', 'Lippenstift'];
const HAIR_NAMES = ['Glatze', 'Kurz', 'Scheitel', 'Stachelig', 'Locken', 'Lang', 'Bob', 'Pferdeschwanz', 'Irokese', 'Vokuhila'];
const HAT_NAMES = ['Kein Hut', 'Basecap', 'Cowboyhut', 'Ritterhelm', 'Kasperlemütze', 'Jägerhut', 'Zylinder', 'Riesenhut', 'Bauhelm', 'Krone', 'Wikingerhelm',
  'Strohhut', 'Pudelmütze', 'Kapitänsmütze', 'Kochmütze', 'Partyhütchen', 'Feuerwehrhelm', 'Piratenhut', 'Sombrero', 'Baskenmütze', 'Südwester',
  'Blumenkranz', 'Haarschleife', 'Weihnachtsmütze', 'Kopfhörer', 'Stirnband', 'Hasenohren', 'Heiligenschein', 'Propellermütze', 'Teufelshörnchen', 'Schiebermütze'];
const GLASSES_NAMES = ['Keine Brille', 'Runde Brille', 'Eckige Brille', 'Sonnenbrille', 'Monokel', 'Herzbrille', 'Dicke Hornbrille',
  'Pilotenbrille', 'Lesebrille', 'Sternbrille', '3D-Brille', 'Skibrille', 'Augenklappe', 'Katzenaugen-Brille', 'Taucherbrille', 'Partybrille'];
const NECK_NAMES = ['Nichts', 'Goldkette', 'Perlenkette', 'Fliege', 'Krawatte', 'Schal', 'Halstuch', 'Medaille', 'Blumenkette', 'Gepunktete Fliege', 'Trillerpfeife', 'Namensschild'];
const BEARD_NAMES = ['Kein Bart', 'Schnurrbart', 'Vollbart', 'Ziegenbart', 'Zwirbelbart', 'Koteletten', 'Rauschebart', 'Dreitagebart', 'Kinnbart'];
const FACE_NAMES = ['Nichts', 'Sommersprossen', 'Rote Bäckchen', 'Schönheitsfleck', 'Pflaster', 'Clownsnase', 'Glitzersterne', 'Lachfalten'];
const EAR_NAMES = ['Nichts', 'Goldringe', 'Perlen', 'Große Kreolen', 'Sternchen', 'Kirschen'];
const TOP_NAMES = ['Einfarbig', 'Streifen', 'Karo', 'Punkte', 'Hawaii', 'Warnweste', 'Latzhose', 'Anzug', 'Strickjacke'];
// Ganz zufälliges Aussehen mit allem Zubehör (neue Spieler, Zufalls-Knopf)
function freshLook(seed, g) {
  const L = randomLook(seed, g), r = seeded(hashStr('frisch' + seed)), pk = n => Math.floor(r() * n);
  L.eyes = pk(EYE_NAMES.length); L.mouth = pk(MOUTH_NAMES.length - 1); L.skin = pk(SKINS.length); L.hairColor = pk(HAIR_COLORS.length);
  L.hair = L.g === 'w' ? [4, 5, 6, 7, 2, 1, 9][pk(7)] : [0, 1, 2, 3, 4, 9, 8, 1, 2][pk(9)];
  L.hat = r() < 0.45 ? 1 + pk(HAT_NAMES.length - 1) : 0;
  L.glasses = r() < 0.4 ? 1 + pk(GLASSES_NAMES.length - 1) : 0;
  L.neck = r() < 0.45 ? 1 + pk(NECK_NAMES.length - 1) : 0;
  L.beard = L.g === 'm' && r() < 0.45 ? 1 + pk(BEARD_NAMES.length - 1) : 0;
  L.face = r() < 0.35 ? 1 + pk(FACE_NAMES.length - 1) : 0;
  L.ears = r() < (L.g === 'w' ? 0.5 : 0.12) ? 1 + pk(EAR_NAMES.length - 1) : 0;
  L.top = r() < 0.5 ? 1 + pk(TOP_NAMES.length - 1) : 0;
  L.shirt = SHIRTS[pk(SHIRTS.length)];
  return L;
}

function randomLook(seed, g) {
  const r = seeded(hashStr(String(seed))), pk = n => Math.floor(r() * n);
  g = g || (r() < 0.5 ? 'm' : 'w');
  return { g, skin: pk(6), eyes: pk(10), mouth: pk(6), hair: g === 'w' ? [5, 6, 7, 4][pk(4)] : [1, 2, 3, 4, 9][pk(5)], hairColor: pk(9),
    hat: r() < 0.3 ? 1 + pk(10) : 0, glasses: r() < 0.3 ? 1 + pk(6) : 0, neck: r() < 0.4 ? 1 + pk(5) : 0, beard: g === 'm' && r() < 0.35 ? 1 + pk(4) : 0, beardColor: -1, shirt: SHIRTS[pk(SHIRTS.length)] };
}
const lookOf = p => p.look || (p.look = randomLook(p.name + p.id));
// Bartfarbe: eigene Farbe oder (-1 / nicht gesetzt) wie die Haare
const beardColorIdx = L => (L.beardColor >= 0 && HAIR_COLORS[L.beardColor] ? L.beardColor : L.hairColor);
// Ehepartner: eigenes Aussehen (im Editor anpassbar), sonst ein festes Zufallsaussehen
function spouseLookOf(sp) {
  if (sp.look) return sp.look;
  const L = randomLook('ehe' + sp.id, sp.g);
  L.hat = 0;
  if (sp.age >= 60) L.hairColor = sp.id % 2 ? 7 : 8;
  return L;
}
// Figur als rundes Porträt (wie die Fahrer-Bilder)
function figAvatar(L, size = 56, bg = '#efe0ef') {
  const inner = playerSvg(L, size).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<g class="m-open">[\s\S]*?<\/g>/, '');
  return `<svg class="avatar" viewBox="-20 -10 240 240" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="100" cy="110" r="120" fill="${bg}"/>${inner}</svg>`;
}
// Fahrer & Bewerber im selben Figuren-Stil: festes Aussehen aus Name + Nummer, passend zum Alter
function driverLook(d) {
  const r = seeded(hashStr('fahrer|' + d.name + '|' + d.id)), pk = a => a[Math.floor(r() * a.length)];
  const w = d.g === 'w', L = randomLook('fahrer|' + d.id + '|' + d.name, d.g);
  L.hair = w ? pk([4, 5, 6, 7, 2]) : pk([0, 1, 1, 2, 2, 3, 4, 9]);
  L.hairColor = r() < clamp((d.age - 42) / 25, 0, 0.9) ? pk([7, 7, 8]) : pk([0, 1, 1, 2, 2, 3, 5, 6]);
  L.hat = pk([0, 0, 0, 0, 1, 1, 2, 5, 8]);
  L.glasses = r() < 0.28 ? pk([1, 2, 2, 6]) : 0;
  L.beard = w ? 0 : r() < 0.45 ? pk([1, 1, 2, 2, 3, 4]) : 0;
  L.beardColor = L.beard && L.hairColor < 7 && r() < 0.2 ? pk([7, 8]) : -1;   // manchmal grauer Bart zu dunklen Haaren
  L.neck = r() < 0.3 ? pk([1, 3, 4, 5]) : 0;
  L.mouth = pk([0, 0, 1, 2, 3, 4, 6, 7]);
  return L;
}
// Stimmung ins Gesicht übertragen (glücklich, normal, traurig, krank, cool, Party)
function moodLook(L, m) {
  const M = { ...L };
  if (m === 'happy') { if (![0, 1, 4, 6, 7].includes(M.mouth)) M.mouth = 0; }
  else if (m === 'neutral') M.mouth = 2;
  else if (m === 'sad') { M.mouth = 10; if ([3, 6].includes(M.eyes)) M.eyes = 0; }
  else if (m === 'sick') { M.mouth = 10; M.eyes = 8; M.skinColor = '#cfe0b0'; }
  else if (m === 'cool') { M.mouth = 1; M.glasses = 3; }
  else if (m === 'party') { M.mouth = 4; M.eyes = 3; M.hat = 4; }
  return M;
}
function driverAvatar(d, size, mood) {
  const r = seeded(hashStr(d.name + '|' + d.id));
  const bg = ['#dbe7f3', '#f3e6d6', '#e1f0e3', '#efe0ef', '#f4eccf'][Math.floor(r() * 5)];
  const m = mood || (d.mood >= 60 ? 'happy' : d.mood >= 30 ? 'neutral' : 'sad');
  return figAvatar(moodLook(driverLook(d), m), size, bg);
}

// ---------- Bauteile (viewBox -20 -60 240 280, Kopfmitte 100/110) ----------
function eyesSvg(t, L) {
  const hc = HAIR_COLORS[L.hairColor][1], brow = L.hair === 0 ? (L.beard ? HAIR_COLORS[beardColorIdx(L)][1] : '#5a4030') : hc;
  const lash = L.g === 'w' ? `<path d="M70 98 l-5 -4 M73 96 l-3 -5 M130 98 l5 -4 M127 96 l3 -5" stroke="#222" stroke-width="2" stroke-linecap="round"/>` : '';
  let B = '';
  const brows = (dy = 0, tilt = 0) => (B = `<path d="M70 ${88 + dy + tilt} Q80 ${83 + dy} 90 ${88 + dy - tilt}" stroke="${brow}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M110 ${88 + dy - tilt} Q120 ${83 + dy} 130 ${88 + dy + tilt}" stroke="${brow}" stroke-width="4" fill="none" stroke-linecap="round"/>`, '');
  const two = f => f(80) + f(120);
  let e;
  switch (t) {
    case 0: e = two(x => `<circle cx="${x}" cy="105" r="5" fill="#2a1d18"/>`) + brows(); break;
    case 1: e = two(x => `<ellipse cx="${x}" cy="105" rx="9" ry="10" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="${x + 1}" cy="106" r="6" fill="#4a7fb5"/><circle cx="${x + 1}" cy="106" r="3.2" fill="#111"/><circle cx="${x + 3}" cy="103" r="1.8" fill="#fff"/>`) + brows(-3); break;
    case 2: e = two(x => `<ellipse cx="${x}" cy="106" rx="9" ry="7" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="${x}" cy="108" r="4" fill="#2a1d18"/><path d="M${x - 10} 105 Q${x} 96 ${x + 10} 105 Z" fill="${L.skinColor || SKINS[L.skin]}" stroke="#333" stroke-width="1.5"/>`) + brows(2); break;
    case 3: e = two(x => `<path d="M${x - 8} 108 Q${x} 98 ${x + 8} 108" stroke="#2a1d18" stroke-width="3.5" fill="none" stroke-linecap="round"/>`) + brows(-2); break;
    case 4: e = two(x => `<circle cx="${x}" cy="104" r="11" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="${x}" cy="104" r="3" fill="#111"/>`) + brows(-8); break;
    case 5: e = two(x => `<ellipse cx="${x}" cy="106" rx="9" ry="4" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="${x + 4}" cy="106" r="3" fill="#111"/>`) + brows(4, 3); break;
    case 6: e = two(x => `<ellipse cx="${x}" cy="104" rx="8" ry="11" fill="#2a1d18"/><circle cx="${x + 3}" cy="99" r="3" fill="#fff"/><circle cx="${x - 3}" cy="109" r="1.6" fill="#fff"/>`) + brows(-5); break;
    case 7: e = `<circle cx="80" cy="105" r="8" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="85" cy="105" r="3.5" fill="#111"/><circle cx="120" cy="105" r="8" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="115" cy="105" r="3.5" fill="#111"/>` + brows(-2); break;
    case 8: e = two(x => `<circle cx="${x}" cy="105" r="4.5" fill="#2a1d18"/><path d="M${x - 8} 112 Q${x} 118 ${x + 8} 112" stroke="#9a6a55" stroke-width="2" fill="none"/><path d="M${x - 9} 100 L${x + 9} 100" stroke="${L.skinColor || SKINS[L.skin]}" stroke-width="5"/>`) + brows(3); break;
    default: e = two(x => `<ellipse cx="${x}" cy="106" rx="8" ry="7" fill="#fff" stroke="#333" stroke-width="1.5"/><circle cx="${x}" cy="107" r="3.5" fill="#111"/>`) ;
      B = `<path d="M68 88 L91 97 M132 88 L109 97" stroke="${brow}" stroke-width="5" stroke-linecap="round"/>`;
  }
  return `<g class="eyes">${e}${t !== 9 ? lash : ''}</g>${B}`;
}
function mouthSvg(t) {
  const closed = [
    '<path d="M86 142 Q100 156 114 142" stroke="#5a2a20" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    '<path d="M84 140 Q100 160 116 140 Z" fill="#5a1f1f"/><path d="M86 141 L114 141 L112 146 L88 146Z" fill="#fff"/>',
    '<path d="M88 146 L112 146" stroke="#5a2a20" stroke-width="3.5" stroke-linecap="round"/>',
    '<path d="M87 147 Q101 151 115 139" stroke="#5a2a20" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    '<path d="M82 138 Q100 166 118 138 Z" fill="#5a1f1f"/><ellipse cx="100" cy="152" rx="8" ry="4" fill="#e66"/>',
    '<path d="M86 142 Q100 152 114 142" stroke="#5a2a20" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M94 146 Q100 160 106 146Z" fill="#e66" stroke="#b44" stroke-width="1"/>',
    '<path d="M86 141 Q100 152 114 141" stroke="#5a2a20" stroke-width="3.5" fill="none" stroke-linecap="round"/><rect x="94" y="145" width="5.5" height="8" rx="1" fill="#fff" stroke="#999"/><rect x="100.5" y="145" width="5.5" height="8" rx="1" fill="#fff" stroke="#999"/>',
    '<path d="M84 140 Q100 160 116 140 Z" fill="#5a1f1f"/><path d="M86 141 L97 141 L97 146 L88 146Z M103 141 L114 141 L112 146 L103 146Z" fill="#fff"/>',
    '<ellipse cx="100" cy="146" rx="6" ry="5" fill="#d9707a" stroke="#a5454f" stroke-width="2"/>',
    '<path d="M86 145 Q93 138 100 142 Q107 138 114 145 Q100 156 86 145Z" fill="#d1243a"/><path d="M88 145 Q100 148 112 145" stroke="#8a1020" stroke-width="1.5" fill="none"/>',
    '<path d="M86 150 Q100 138 114 150" stroke="#5a2a20" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  ][t];
  const big = [1, 4, 7].includes(t), lips = t === 9 ? 'stroke="#d1243a" stroke-width="3.5"' : '';
  const open = `<ellipse cx="100" cy="147" rx="${big ? 13 : 10}" ry="${big ? 10 : 8}" fill="#5a1f1f" ${lips}/><ellipse cx="100" cy="${big ? 153 : 151}" rx="${big ? 7 : 5.5}" ry="3.5" fill="#e66"/>${[1, 7].includes(t) ? '<rect x="91" y="139" width="18" height="4" fill="#fff"/>' : ''}`;
  return `<g class="m-closed">${closed}</g><g class="m-open">${open}</g>`;
}
function hairBack(t, c) {
  return { 5: `<path d="M44 100 Q40 40 100 40 Q160 40 156 100 L162 190 Q100 205 38 190 Z" fill="${c}"/>`,
    6: `<path d="M46 100 Q44 42 100 42 Q156 42 154 100 L156 152 Q100 160 44 152 Z" fill="${c}"/>`,
    7: `<path d="M150 70 Q190 80 178 150 Q172 175 160 180 Q168 140 150 100Z" fill="${c}"/>`,
    9: `<path d="M50 110 L46 175 Q100 190 154 175 L150 110Z" fill="${c}"/>` }[t] || '';
}
function hairFront(t, c) {
  switch (t) {
    case 0: return `<path d="M50 112 Q50 92 56 86 L58 114Z M150 112 Q150 92 144 86 L142 114Z" fill="${c}"/>`;
    case 1: return `<path d="M48 96 Q48 48 100 46 Q152 48 152 96 Q140 66 100 66 Q60 66 48 96Z" fill="${c}"/>`;
    case 2: return `<path d="M48 100 Q44 46 104 46 Q154 50 152 96 Q138 64 86 70 Q64 74 48 100Z" fill="${c}"/><path d="M86 70 Q100 52 120 50" stroke="#0003" stroke-width="2" fill="none"/>`;
    case 3: return `<path d="M50 92 L46 60 L62 72 L64 40 L80 64 L92 34 L102 62 L118 34 L124 64 L142 42 L140 72 L156 62 L150 94 Q130 68 100 68 Q70 68 50 92Z" fill="${c}"/>`;
    case 4: { let s = ''; for (let a = 0; a <= 12; a++) { const ang = Math.PI * (1.05 + a * 0.075), x = 100 + Math.cos(ang) * 50, y = 96 + Math.sin(ang) * 54; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="${c}"/>`; } return s + `<circle cx="100" cy="52" r="18" fill="${c}"/>`; }
    case 5: return `<path d="M46 104 Q46 46 100 44 Q154 46 154 104 Q146 66 100 72 Q62 66 46 104Z" fill="${c}"/>`;
    case 6: return `<path d="M46 106 Q46 46 100 44 Q154 46 154 106 Q140 70 112 74 L100 64 L88 74 Q60 70 46 106Z" fill="${c}"/>`;
    case 7: return `<path d="M48 98 Q48 46 100 44 Q152 46 152 98 Q140 66 100 68 Q60 66 48 98Z" fill="${c}"/><circle cx="153" cy="74" r="7" fill="#e05aa8"/>`;
    case 8: return `<path d="M88 76 L86 30 Q100 10 114 30 L112 76 Q100 70 88 76Z" fill="${c}"/><path d="M52 100 Q52 76 64 70 M148 100 Q148 76 136 70" stroke="${c}" stroke-width="3" opacity=".5" fill="none"/>`;
    default: return `<path d="M48 96 Q48 50 100 48 Q152 50 152 96 Q138 70 100 70 Q62 70 48 96Z" fill="${c}"/>`;
  }
}
function beardSvg(t, c) {
  return ['', `<path d="M80 136 Q100 126 120 136 Q110 142 100 137 Q90 142 80 136Z" fill="${c}"/>`,
    `<path d="M50 112 Q52 176 100 180 Q148 176 150 112 Q144 150 120 150 Q100 136 80 150 Q56 150 50 112Z" fill="${c}"/><path d="M80 136 Q100 126 120 136 Q110 142 100 137 Q90 142 80 136Z" fill="${c}"/>`,
    `<path d="M90 156 Q100 186 110 156 Q100 162 90 156Z" fill="${c}"/>`,
    `<path d="M100 136 Q86 128 72 136 Q66 128 74 124 M100 136 Q114 128 128 136 Q134 128 126 124" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    `<path d="M50 96 L50 132 Q54 138 60 132 L58 98Z M150 96 L150 132 Q146 138 140 132 L142 98Z" fill="${c}"/>`,
    `<path d="M50 112 Q46 200 100 222 Q154 200 150 112 Q144 150 120 150 Q100 136 80 150 Q56 150 50 112Z" fill="${c}"/><path d="M78 136 Q100 124 122 136 Q112 144 100 138 Q88 144 78 136Z" fill="${c}"/><path d="M84 170 Q100 190 116 170" stroke="#0002" stroke-width="2" fill="none"/>`,
    `<path d="M54 118 Q56 166 100 172 Q144 166 146 118 Q140 150 100 158 Q60 150 54 118Z" fill="${c}" opacity=".35"/>`,
    `<path d="M52 112 Q56 172 100 176 Q144 172 148 112 Q140 160 100 164 Q60 160 52 112Z" fill="${c}"/>`][t] || '';
}
function hatSvg(t) {
  switch (t) {
    case 1: return '<path d="M46 80 Q48 34 100 34 Q152 34 154 80Z" fill="#c0392b"/><path d="M100 76 Q150 72 178 84 Q150 90 100 84Z" fill="#a52f23"/><circle cx="100" cy="36" r="4" fill="#a52f23"/><rect x="86" y="50" width="28" height="12" rx="3" fill="#fff" opacity=".9"/>';
    case 2: return '<path d="M14 80 Q100 104 186 80 Q170 98 100 102 Q30 98 14 80Z" fill="#8a5a2b"/><path d="M52 84 Q48 28 78 34 Q100 46 122 34 Q152 28 148 84 Q100 92 52 84Z" fill="#a06a35"/><path d="M52 76 Q100 86 148 76 L148 84 Q100 94 52 84Z" fill="#5a3a1b"/>';
    case 3: return `<path d="M40 120 Q34 36 100 32 Q166 36 160 120 L160 170 L136 176 L136 120 Q136 86 100 84 Q64 86 64 120 L64 176 L40 170Z" fill="#a9b1b9" stroke="#6d757d" stroke-width="2"/>
      <path d="M64 84 Q100 70 136 84 L136 74 Q100 58 64 74Z" fill="#8d959d"/><path d="M70 66 L130 66 M72 72 L128 72" stroke="#555" stroke-width="2"/>
      <path d="M100 32 Q96 4 112 -18 Q130 -30 136 -20 Q118 -8 110 10 Q108 22 104 32Z" fill="#c0392b"/><path d="M104 32 Q114 0 140 -6 Q128 6 116 32Z" fill="#e05a4b"/>
      <circle cx="52" cy="120" r="3" fill="#6d757d"/><circle cx="148" cy="120" r="3" fill="#6d757d"/>`;
    case 4: return `<path d="M48 84 Q52 30 100 22 Q150 14 176 40 Q190 62 176 96 Q168 70 150 64 Q150 74 152 84Z" fill="#d1243a"/><path d="M46 84 Q100 70 154 84 L154 94 Q100 80 46 94Z" fill="#f2c200"/>
      <circle cx="176" cy="100" r="9" fill="#f2c200" stroke="#b08a00" stroke-width="2"/><path d="M172 104 L180 104" stroke="#7a5f00" stroke-width="2"/>`;
    case 5: return `<path d="M30 84 Q100 100 170 84 Q160 96 100 98 Q40 96 30 84Z" fill="#2f5a2f"/><path d="M56 86 Q54 40 100 38 Q146 40 144 86 Q100 94 56 86Z" fill="#3c6e3c"/><path d="M56 78 Q100 88 144 78" stroke="#c9a14a" stroke-width="4" fill="none"/>
      <path d="M138 76 Q160 30 176 10 Q168 44 144 78Z" fill="#4a4a4a"/><path d="M142 76 Q170 40 184 30" stroke="#888" stroke-width="2" fill="none"/>`;
    case 6: return '<path d="M30 84 Q100 98 170 84 Q160 94 100 96 Q40 94 30 84Z" fill="#1b1b1b"/><rect x="60" y="2" width="80" height="86" rx="4" fill="#222"/><rect x="60" y="66" width="80" height="12" fill="#c0392b"/>';
    case 7: return `<path d="M-14 96 Q100 132 214 96 Q190 118 100 122 Q10 118 -14 96Z" fill="#6b3d8a"/><path d="M28 104 Q24 -6 100 -14 Q176 -6 172 104 Q100 120 28 104Z" fill="#8a4fb0"/>
      <path d="M30 92 Q100 110 170 92 L172 104 Q100 122 28 104Z" fill="#f2b705"/><circle cx="140" cy="40" r="9" fill="#f2b705"/><path d="M140 31 L140 0" stroke="#e05aa8" stroke-width="6" stroke-linecap="round"/>`;
    case 8: return '<path d="M44 84 Q46 30 100 28 Q154 30 156 84Z" fill="#f2c200"/><path d="M36 82 L164 82 L168 92 L32 92Z" fill="#e0b000"/><path d="M92 30 L92 84 M108 30 L108 84" stroke="#e0b000" stroke-width="4"/>';
    case 9: return '<path d="M54 84 L50 36 L70 58 L84 26 L100 54 L116 26 L130 58 L150 36 L146 84Z" fill="#f2c200" stroke="#b08a00" stroke-width="2"/><circle cx="100" cy="68" r="6" fill="#c0392b"/><circle cx="74" cy="72" r="4" fill="#2f7fd1"/><circle cx="126" cy="72" r="4" fill="#2f8a4a"/>';
    case 10: return `<path d="M44 92 Q44 34 100 32 Q156 34 156 92Z" fill="#9aa3ab" stroke="#6d757d" stroke-width="2"/><path d="M44 86 L156 86" stroke="#7a5a2b" stroke-width="8"/>
      <path d="M48 64 Q14 54 6 16 Q30 40 52 46Z M152 64 Q186 54 194 16 Q170 40 148 46Z" fill="#f4ecd8" stroke="#c9bfa6" stroke-width="2"/>`;
    case 11: return `<ellipse cx="100" cy="84" rx="88" ry="15" fill="#e6c773"/><path d="M58 86 Q56 38 100 36 Q144 38 142 86Z" fill="#edd28a"/>
      <path d="M57 70 Q100 80 143 70 L143 82 Q100 92 57 82Z" fill="#c0392b"/><path d="M30 86 Q100 96 170 86 M70 50 Q100 44 130 50" stroke="#c9a85a" stroke-width="2" fill="none"/>`;
    case 12: return `<path d="M46 94 Q44 30 100 28 Q156 30 154 94Z" fill="#2f7fd1"/><path d="M50 52 Q100 40 150 52 L152 62 Q100 50 48 62Z M47 72 Q100 60 153 72 L154 80 Q100 68 46 80Z" fill="#fff" opacity=".85"/>
      <rect x="42" y="82" width="116" height="16" rx="6" fill="#1f5fbf"/><circle cx="100" cy="24" r="17" fill="#fff"/>`;
    case 13: return `<path d="M46 82 Q42 42 100 38 Q158 42 154 82Z" fill="#fff" stroke="#ccc" stroke-width="2"/><rect x="46" y="70" width="108" height="15" fill="#1f3a5a"/>
      <path d="M58 86 Q100 104 142 86 L142 92 Q100 110 58 92Z" fill="#111"/><circle cx="100" cy="58" r="9" fill="#f2c200"/><path d="M100 52 V64 M95 60 Q100 66 105 60" stroke="#1f3a5a" stroke-width="2" fill="none"/>`;
    case 14: return `<rect x="60" y="54" width="80" height="34" rx="4" fill="#fff" stroke="#d8d8d8" stroke-width="2"/><circle cx="70" cy="40" r="22" fill="#fff" stroke="#d8d8d8" stroke-width="2"/>
      <circle cx="130" cy="40" r="22" fill="#fff" stroke="#d8d8d8" stroke-width="2"/><circle cx="100" cy="24" r="27" fill="#fff" stroke="#d8d8d8" stroke-width="2"/><rect x="62" y="52" width="76" height="14" fill="#fff"/>`;
    case 15: return `<g transform="rotate(12 104 60)"><path d="M78 76 L104 -6 L130 76Z" fill="#9b4dca"/><circle cx="96" cy="40" r="5" fill="#f2c200"/><circle cx="112" cy="20" r="4" fill="#5fd068"/><circle cx="112" cy="58" r="5" fill="#ff6b6b"/>
      <circle cx="104" cy="-8" r="9" fill="#f2c200"/></g>`;
    case 16: return `<path d="M40 92 Q40 30 100 28 Q160 30 160 92Z" fill="#c0392b"/><path d="M26 90 Q100 106 174 90 L176 100 Q100 116 24 100Z" fill="#a52f23"/>
      <path d="M100 28 V88" stroke="#f2c200" stroke-width="8"/><path d="M84 48 H116 V70 Q100 78 84 70Z" fill="#f2c200"/>`;
    case 17: return `<path d="M14 90 Q34 14 100 40 Q166 14 186 90 Q100 70 14 90Z" fill="#1b1b1b"/><path d="M14 90 Q100 70 186 90" stroke="#c9a14a" stroke-width="4" fill="none"/>
      <circle cx="100" cy="56" r="10" fill="#fff"/><circle cx="96" cy="55" r="2.5" fill="#1b1b1b"/><circle cx="104" cy="55" r="2.5" fill="#1b1b1b"/><path d="M86 70 L114 78 M114 70 L86 78" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    case 18: return `<ellipse cx="100" cy="86" rx="112" ry="20" fill="#d9a441"/><path d="M62 88 Q60 18 100 14 Q140 18 138 88Z" fill="#e8b84f"/>
      <path d="M62 72 L72 64 L82 72 L92 64 L102 72 L112 64 L122 72 L132 64 L138 72 V82 H62Z" fill="#c0392b"/><path d="M-6 88 Q100 112 206 88" stroke="#2f8a4a" stroke-width="5" fill="none"/>`;
    case 19: return `<ellipse cx="94" cy="64" rx="66" ry="26" fill="#2b2d31"/><path d="M40 78 Q100 92 152 78" stroke="#1b1b1b" stroke-width="6" fill="none"/><path d="M96 40 L99 28" stroke="#2b2d31" stroke-width="6" stroke-linecap="round"/>`;
    case 20: return `<path d="M38 90 Q36 30 100 28 Q164 30 162 90Z" fill="#f2c200"/><path d="M22 86 Q100 102 178 86 Q190 112 182 122 Q100 104 18 122 Q10 112 22 86Z" fill="#e0b000"/>
      <path d="M56 44 Q100 34 144 44" stroke="#c99f00" stroke-width="3" fill="none"/>`;
    case 21: return [[52, 82], [62, 62], [78, 48], [100, 42], [122, 48], [138, 62], [148, 82]].map(([x, y], k) => `<g>${[0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * 7).toFixed(1)}" cy="${(y + Math.sin(a * Math.PI / 180) * 7).toFixed(1)}" r="6" fill="${['#e84a6f', '#f2b705', '#fff', '#9b4dca'][k % 4]}"/>`).join('')}<circle cx="${x}" cy="${y}" r="4.5" fill="#f2c200"/></g>`).join('')
      + '<path d="M58 70 Q70 54 90 46 M110 46 Q130 54 142 70" stroke="#3f8a46" stroke-width="3" fill="none"/>';
    case 22: return '<path d="M100 50 L68 30 Q60 50 68 68Z M100 50 L132 30 Q140 50 132 68Z" fill="#e05aa8" stroke="#b03a80" stroke-width="2"/><circle cx="100" cy="50" r="9" fill="#c0397f"/>';
    case 23: return `<path d="M46 86 Q48 32 104 30 Q150 30 172 70 Q180 92 168 104 Q160 72 140 62 Q150 76 154 86Z" fill="#d32f2f"/><rect x="40" y="78" width="120" height="18" rx="9" fill="#fff"/>
      <circle cx="170" cy="108" r="12" fill="#fff"/>`;
    case 24: return `<path d="M46 106 Q46 34 100 32 Q154 34 154 106" stroke="#2b2d31" stroke-width="9" fill="none"/><rect x="32" y="92" width="22" height="38" rx="9" fill="#2b2d31"/><rect x="146" y="92" width="22" height="38" rx="9" fill="#2b2d31"/>
      <rect x="36" y="98" width="14" height="26" rx="6" fill="#e8772e"/><rect x="150" y="98" width="14" height="26" rx="6" fill="#e8772e"/>`;
    case 25: return '<path d="M46 74 Q100 58 154 74 L156 90 Q100 74 44 90Z" fill="#fff"/><path d="M46 80 Q100 64 154 80" stroke="#d32f2f" stroke-width="4" fill="none"/>';
    case 26: return `<path d="M48 76 Q100 60 152 76" stroke="#ddd" stroke-width="7" fill="none"/><ellipse cx="78" cy="30" rx="13" ry="38" fill="#f4f4f4" stroke="#ccc" stroke-width="2" transform="rotate(-12 78 30)"/>
      <ellipse cx="122" cy="30" rx="13" ry="38" fill="#f4f4f4" stroke="#ccc" stroke-width="2" transform="rotate(12 122 30)"/><ellipse cx="78" cy="32" rx="6" ry="26" fill="#f7b9c8" transform="rotate(-12 78 32)"/><ellipse cx="122" cy="32" rx="6" ry="26" fill="#f7b9c8" transform="rotate(12 122 32)"/>`;
    case 27: return '<ellipse cx="100" cy="22" rx="46" ry="12" fill="none" stroke="#f2c200" stroke-width="7"/><ellipse cx="100" cy="22" rx="46" ry="12" fill="none" stroke="#fff6b0" stroke-width="2"/>';
    case 28: return `<path d="M46 82 Q48 36 100 36 Q152 36 154 82Z" fill="#2f7fd1"/><path d="M52 50 Q100 40 148 50" stroke="#f2c200" stroke-width="6" fill="none"/><path d="M46 82 Q100 74 154 82 L158 88 Q100 82 42 88Z" fill="#c0392b"/>
      <rect x="97" y="16" width="6" height="22" fill="#555"/><ellipse cx="80" cy="16" rx="22" ry="5" fill="#d32f2f"/><ellipse cx="120" cy="16" rx="22" ry="5" fill="#f2c200"/>`;
    case 29: return '<path d="M62 62 Q54 40 66 22 Q70 40 78 52Z M138 62 Q146 40 134 22 Q130 40 122 52Z" fill="#d32f2f" stroke="#8a1f1f" stroke-width="2"/>';
    case 30: return `<path d="M44 84 Q42 40 100 38 Q158 40 156 84Z" fill="#6d5a45"/><path d="M58 84 Q100 72 172 88 Q160 96 100 94 Q60 94 44 88Z" fill="#5a4a38"/>
      <path d="M56 56 Q100 46 146 56 M54 68 Q100 58 150 68" stroke="#8a7560" stroke-width="2" fill="none"/><circle cx="100" cy="40" r="4" fill="#5a4a38"/>`;
    default: return '';
  }
}
function glassesSvg(t) {
  return ['', '<g fill="none" stroke="#333" stroke-width="3"><circle cx="80" cy="105" r="13"/><circle cx="120" cy="105" r="13"/><path d="M93 104 Q100 99 107 104 M67 103 L50 99 M133 103 L150 99"/></g>',
    '<g fill="none" stroke="#333" stroke-width="3"><rect x="65" y="95" width="30" height="20" rx="3"/><rect x="105" y="95" width="30" height="20" rx="3"/><path d="M95 104 L105 104 M65 102 L50 99 M135 102 L150 99"/></g>',
    '<g><path d="M62 96 L98 96 Q98 118 80 118 Q62 118 62 96Z M102 96 L138 96 Q138 118 120 118 Q102 118 102 96Z" fill="#111"/><path d="M98 99 L102 99 M62 98 L48 96 M138 98 L152 96" stroke="#111" stroke-width="3"/><path d="M68 100 L76 100" stroke="#fff" stroke-width="2" opacity=".6"/></g>',
    '<g><circle cx="120" cy="105" r="13" fill="#bfe3ff" fill-opacity=".3" stroke="#c9a14a" stroke-width="3"/><path d="M128 116 Q134 140 126 160" stroke="#c9a14a" stroke-width="1.5" fill="none"/></g>',
    '<g fill="#e0245e" fill-opacity=".85" stroke="#9b1340" stroke-width="2"><path d="M80 118 L66 104 Q62 94 72 93 Q78 93 80 99 Q82 93 88 93 Q98 94 94 104Z"/><path d="M120 118 L106 104 Q102 94 112 93 Q118 93 120 99 Q122 93 128 93 Q138 94 134 104Z"/><path d="M94 101 L106 101" fill="none"/></g>',
    '<g fill="none" stroke="#3b2414" stroke-width="7"><rect x="64" y="94" width="32" height="22" rx="8"/><rect x="104" y="94" width="32" height="22" rx="8"/><path d="M96 102 L104 102"/></g>',
    '<g><path d="M62 96 H96 Q98 122 80 122 Q62 122 62 96Z M104 96 H138 Q138 122 120 122 Q102 122 104 96Z" fill="#3a6a8a" fill-opacity=".75" stroke="#c9a14a" stroke-width="3"/><path d="M96 98 H104 M62 97 L48 95 M138 97 L152 95" stroke="#c9a14a" stroke-width="3"/></g>',
    '<g fill="none" stroke="#7a4b2a" stroke-width="3"><path d="M66 106 H94 Q94 118 80 118 Q66 118 66 106Z M106 106 H134 Q134 118 120 118 Q106 118 106 106Z"/><path d="M94 108 Q100 104 106 108 M66 107 L50 102 M134 107 L150 102"/></g>',
    `<g fill="#f2c200" stroke="#b08a00" stroke-width="2">${[80, 120].map(x => { let p = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 7 : 16; p += `${(x + Math.cos(a) * r).toFixed(1)},${(106 + Math.sin(a) * r).toFixed(1)} `; } return `<polygon points="${p}"/>`; }).join('')}<path d="M94 104 L106 104 M64 104 L50 100 M136 104 L150 100" fill="none"/></g>`,
    '<g><rect x="62" y="94" width="76" height="24" rx="4" fill="#fff" stroke="#ddd" stroke-width="2"/><rect x="67" y="98" width="27" height="16" rx="3" fill="#e53935" fill-opacity=".85"/><rect x="106" y="98" width="27" height="16" rx="3" fill="#00bcd4" fill-opacity=".85"/><path d="M62 100 L48 97 M138 100 L152 97" stroke="#ddd" stroke-width="3"/></g>',
    '<g><path d="M44 100 L156 100" stroke="#2b2d31" stroke-width="10"/><rect x="58" y="88" width="84" height="30" rx="14" fill="#ff9800" stroke="#fff" stroke-width="4"/><path d="M66 96 Q80 92 92 98" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></g>',
    '<g><path d="M48 92 L152 82" stroke="#111" stroke-width="3"/><ellipse cx="120" cy="106" rx="15" ry="13" fill="#111"/></g>',
    '<g fill="#f7b9c8" fill-opacity=".35" stroke="#d63384" stroke-width="4"><path d="M64 100 Q60 90 52 88 Q70 92 96 98 Q96 118 80 118 Q64 116 64 100Z"/><path d="M136 100 Q140 90 148 88 Q130 92 104 98 Q104 118 120 118 Q136 116 136 100Z"/><path d="M96 101 L104 101" fill="none"/></g>',
    '<g><rect x="60" y="88" width="80" height="34" rx="12" fill="#a8e1ff" fill-opacity=".45" stroke="#1f5fbf" stroke-width="5"/><path d="M60 98 L44 96 M140 98 L156 96" stroke="#1f5fbf" stroke-width="5"/><path d="M150 96 V60 Q150 50 160 50" stroke="#f2c200" stroke-width="7" fill="none" stroke-linecap="round"/></g>',
    '<g fill="none" stroke="#5fd068" stroke-width="6"><rect x="62" y="94" width="34" height="22" rx="2"/><rect x="104" y="94" width="34" height="22" rx="2"/><path d="M96 102 L104 102"/><path d="M66 90 L58 76 M134 90 L142 76" stroke="#e05aa8"/></g>'][t] || '';
}
function neckSvg(t) {
  return ['', '<path d="M74 186 Q100 214 126 186" stroke="#f2c200" stroke-width="5" fill="none" stroke-dasharray="6 3"/><circle cx="100" cy="208" r="7" fill="#f2c200" stroke="#b08a00" stroke-width="2"/>',
    '<path d="M76 186 Q100 210 124 186" stroke="#f6f3ea" stroke-width="7" fill="none" stroke-dasharray="0.1 8" stroke-linecap="round"/>',
    '<path d="M100 192 L82 182 L82 202Z M100 192 L118 182 L118 202Z" fill="#c0392b"/><circle cx="100" cy="192" r="5" fill="#a52f23"/>',
    '<path d="M94 188 L106 188 L104 196 L110 222 L100 230 L90 222 L96 196Z" fill="#1f3a5a"/><path d="M93 206 L107 200 M92 216 L108 210" stroke="#e8772e" stroke-width="3"/>',
    '<path d="M64 180 Q100 200 136 180 L138 194 Q100 214 62 194Z" fill="#c0392b"/><path d="M120 194 L126 228 L112 228 L110 198Z" fill="#c0392b"/><path d="M70 186 L70 194 M82 190 L82 198 M118 190 L118 198" stroke="#fff" stroke-width="3"/>',
    '<path d="M70 182 L130 182 L100 222Z" fill="#1f5fbf"/><circle cx="92" cy="194" r="2.5" fill="#fff"/><circle cx="108" cy="194" r="2.5" fill="#fff"/><circle cx="100" cy="206" r="2.5" fill="#fff"/>',
    '<path d="M84 182 L96 210 M116 182 L104 210" stroke="#c0392b" stroke-width="6"/><circle cx="100" cy="216" r="11" fill="#f2c200" stroke="#b08a00" stroke-width="2"/><text x="100" y="221" font-size="13" font-weight="700" text-anchor="middle" fill="#7a5f00">1</text>',
    `${[[70, 184], [80, 194], [92, 200], [108, 200], [120, 194], [130, 184]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="7" fill="${['#e84a6f', '#f2b705', '#ff8a3b', '#9b4dca'][k % 4]}"/><circle cx="${x}" cy="${y}" r="2.5" fill="#fff"/>`).join('')}`,
    '<path d="M100 192 L80 180 L80 204Z M100 192 L120 180 L120 204Z" fill="#1f5fbf"/><circle cx="86" cy="188" r="2" fill="#fff"/><circle cx="86" cy="198" r="2" fill="#fff"/><circle cx="114" cy="188" r="2" fill="#fff"/><circle cx="114" cy="198" r="2" fill="#fff"/><circle cx="100" cy="192" r="5" fill="#173f80"/>',
    '<path d="M80 182 Q100 214 120 182" stroke="#2b2d31" stroke-width="2.5" fill="none"/><rect x="92" y="206" width="18" height="9" rx="4" fill="#c4ccd4" stroke="#7d8790" stroke-width="1.5"/>',
    '<rect x="112" y="196" width="40" height="20" rx="3" fill="#fff" stroke="#1f5fbf" stroke-width="2"/><text x="132" y="211" font-size="12" font-weight="700" text-anchor="middle" fill="#1f5fbf">CHEF</text>'][t] || '';
}
function faceSvg(t) {
  return ['', `<g fill="#a0522d" opacity=".7">${[[68, 122], [75, 128], [63, 130], [132, 122], [125, 128], [137, 130], [92, 118], [108, 118], [70, 134], [130, 134]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8"/>`).join('')}</g>`,
    '<circle cx="70" cy="128" r="11" fill="#ff6b6b" opacity=".4"/><circle cx="130" cy="128" r="11" fill="#ff6b6b" opacity=".4"/>',
    '<circle cx="122" cy="136" r="2.8" fill="#3a2418"/>',
    '<g transform="rotate(-30 70 130)"><rect x="52" y="123" width="36" height="14" rx="5" fill="#f7dcb4" stroke="#9a6a40" stroke-width="2"/><rect x="64" y="125" width="12" height="10" fill="#e8c393"/><g fill="#9a6a40"><circle cx="57" cy="128" r="1"/><circle cx="57" cy="132" r="1"/><circle cx="83" cy="128" r="1"/><circle cx="83" cy="132" r="1"/></g></g>',
    '<circle cx="100" cy="120" r="10" fill="#e53935"/><circle cx="97" cy="117" r="3" fill="#fff" opacity=".7"/>',
    `<g fill="#f2c200" stroke="#c99a00" stroke-width="1">${[[64, 126], [136, 124]].map(([x, y]) => { let p = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 4.5 : 11; p += `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)} `; } return `<polygon points="${p}"/>`; }).join('')}<circle cx="74" cy="138" r="2.5"/><circle cx="128" cy="134" r="2"/></g>`,
    '<path d="M62 110 L56 106 M62 114 L55 114 M138 110 L144 106 M138 114 L145 114 M82 142 Q78 146 80 150 M118 142 Q122 146 120 150" stroke="#9a6a55" stroke-width="1.8" fill="none" stroke-linecap="round"/>'][t] || '';
}
function earSvg(t, w) {
  const xs = [100 - w - 2, 100 + w + 2];
  return ['', xs.map(x => `<circle cx="${x}" cy="126" r="6" fill="none" stroke="#f2c200" stroke-width="3"/>`).join(''),
    xs.map(x => `<circle cx="${x}" cy="123" r="4.5" fill="#f6f3ea" stroke="#c9c2b0"/>`).join(''),
    xs.map(x => `<circle cx="${x}" cy="134" r="12" fill="none" stroke="#e0b400" stroke-width="3"/>`).join(''),
    xs.map(x => { let p = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 2.5 : 6; p += `${(x + Math.cos(a) * r).toFixed(1)},${(124 + Math.sin(a) * r).toFixed(1)} `; } return `<polygon points="${p}" fill="#8fd0ff" stroke="#1f5fbf" stroke-width="1"/>`; }).join(''),
    xs.map(x => `<path d="M${x} 120 Q${x + 4} 128 ${x - 3} 134 M${x} 120 Q${x + 6} 126 ${x + 6} 134" stroke="#3f8a46" stroke-width="1.6" fill="none"/><circle cx="${x - 3}" cy="136" r="4" fill="#d1243a"/><circle cx="${x + 6}" cy="136" r="4" fill="#d1243a"/>`).join('')][t] || '';
}
const SHIRT_PATH = 'M22 230 Q26 186 72 180 L128 180 Q174 186 178 230Z';
function topSvg(t, shirt) {
  const clip = inner => `<clipPath id="shirtclip"><path d="${SHIRT_PATH}"/></clipPath><g clip-path="url(#shirtclip)">${inner}</g>`;
  switch (t) {
    case 1: return clip([190, 200, 210, 220].map(y => `<rect x="0" y="${y}" width="200" height="5" fill="#fff" opacity=".45"/>`).join(''));
    case 2: return clip([30, 50, 70, 90, 110, 130, 150, 170].map(x => `<rect x="${x}" y="176" width="6" height="60" fill="#000" opacity=".18"/>`).join('') + [188, 204, 220].map(y => `<rect x="0" y="${y}" width="200" height="6" fill="#000" opacity=".18"/>`).join(''));
    case 3: return clip([[40, 200], [62, 214], [84, 196], [128, 198], [150, 214], [160, 196], [110, 220], [60, 226], [140, 228]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" opacity=".8"/>`).join(''));
    case 4: return clip([[44, 204], [74, 220], [132, 206], [156, 222], [96, 226]].map(([x, y], k) => `<g>${[0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * 7).toFixed(1)}" cy="${(y + Math.sin(a * Math.PI / 180) * 7).toFixed(1)}" r="5.5" fill="${['#ff6b6b', '#f2b705', '#fff', '#e05aa8', '#5fd068'][k]}"/>`).join('')}<circle cx="${x}" cy="${y}" r="3" fill="#f2c200"/></g>`).join(''));
    case 5: return clip(`<path d="M30 230 Q32 190 70 182 L86 182 L100 214 L114 182 L130 182 Q168 190 170 230Z" fill="#d9f20f"/><rect x="0" y="206" width="200" height="7" fill="#e8ecef"/><rect x="0" y="219" width="200" height="7" fill="#e8ecef"/>`);
    case 6: return clip(`<path d="M66 200 H134 V240 H66Z" fill="#2f5fa8"/><path d="M60 180 L76 200 M140 180 L124 200" stroke="#2f5fa8" stroke-width="9"/><rect x="88" y="206" width="24" height="12" rx="2" fill="#24508f"/><circle cx="74" cy="202" r="3.5" fill="#f2c200"/><circle cx="126" cy="202" r="3.5" fill="#f2c200"/>`);
    case 7: return clip(`<path d="M10 240 Q20 186 72 180 L90 180 L100 226 L82 240Z M190 240 Q180 186 128 180 L110 180 L100 226 L118 240Z" fill="#2b2d31"/><path d="M88 182 L80 200 L92 204 M112 182 L120 200 L108 204" stroke="#45484f" stroke-width="3" fill="none"/><circle cx="104" cy="220" r="2.5" fill="#888"/>`);
    case 8: return clip(`<path d="M10 240 Q20 186 72 180 L94 180 L98 240Z M190 240 Q180 186 128 180 L106 180 L102 240Z" fill="${shirt === '#a0522d' ? '#c8b48a' : '#8a6a48'}" opacity=".9"/><circle cx="92" cy="200" r="3" fill="#f6f3ea"/><circle cx="92" cy="214" r="3" fill="#f6f3ea"/><circle cx="92" cy="228" r="3" fill="#f6f3ea"/>`);
    default: return '';
  }
}
// Komplette Figur
function playerSvg(L, size = 120, cls = '') {
  L = L || randomLook('x');
  const skin = L.skinColor || SKINS[L.skin] || SKINS[1], hc = HAIR_COLORS[L.hairColor] ? HAIR_COLORS[L.hairColor][1] : '#4a2f1d';
  const bc = HAIR_COLORS[beardColorIdx(L)] ? HAIR_COLORS[beardColorIdx(L)][1] : hc;
  const hideHair = L.hat === 3;
  const w = L.g === 'w' ? 49 : 52;
  return `<svg class="figure ${cls}" viewBox="-20 -60 240 290" width="${size}" height="${size * 290 / 240}" xmlns="http://www.w3.org/2000/svg">
    ${hideHair ? '' : hairBack(L.hair, hc)}
    <path d="${SHIRT_PATH}" fill="${L.shirt}"/>${topSvg(L.top || 0, L.shirt)}
    <path d="M86 180 L100 198 L114 180" fill="#fff" opacity=".8"/>
    <rect x="86" y="150" width="28" height="36" rx="10" fill="${skin}"/>
    <circle cx="${100 - w - 2}" cy="112" r="10" fill="${skin}"/><circle cx="${100 + w + 2}" cy="112" r="10" fill="${skin}"/>
    <ellipse cx="100" cy="110" rx="${w}" ry="60" fill="${skin}"/>
    ${L.g === 'w' ? '<circle cx="70" cy="126" r="7" fill="#f29b9b" opacity=".45"/><circle cx="130" cy="126" r="7" fill="#f29b9b" opacity=".45"/>' : ''}
    ${eyesSvg(L.eyes, L)}
    <path d="M100 110 Q94 124 100 127" stroke="#a5704f" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <g stroke="#00000030" stroke-width="2">${beardSvg(L.beard, bc)}</g>
    <g class="mouth">${mouthSvg(L.mouth)}</g>
    ${faceSvg(L.face || 0)}
    ${hideHair ? '' : hairFront(L.hair, hc)}
    ${earSvg(L.ears || 0, w)}
    ${glassesSvg(L.glasses)}
    ${neckSvg(L.neck)}
    ${hatSvg(L.hat)}
  </svg>`;
}

// ---------- Figuren-Editor ----------
function openCreator(look, name, onDone, lines) {
  const L = JSON.parse(JSON.stringify(look));
  const back = showModal({ title: `🎨 Figur gestalten – ${esc(name)}`, wide: true, body: '<div class="creator"></div>',
    buttons: [{ label: '🎲 Zufall', keepOpen: true, act: () => { Object.assign(L, freshLook(Math.random(), L.g)); draw(); } },
      { label: '✔ Fertig', cls: 'primary', act: () => onDone(L) }] });
  const root = back.querySelector('.creator');
  const mini = (patch, box) => `<svg viewBox="${box}" class="mini">${playerSvg({ ...L, ...patch }, 60).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
  const CLEAN = { eyes: { glasses: 0, hat: 0 }, mouth: { glasses: 0 }, hair: { hat: 0, glasses: 0 }, beard: { glasses: 0 }, glasses: { hat: 0 }, neck: {}, hat: {}, face: { glasses: 0 }, ears: { hat: 0 }, top: { neck: 0 } };
  const row = (title, key, names, box) => `<div class="crow"><h4>${title}</h4><div class="chips">${names.map((n, i) =>
    `<button class="chip ${(L[key] || 0) === i ? 'on' : ''}" data-k="${key}" data-v="${i}" title="${n}">${mini({ ...CLEAN[key], [key]: i }, box)}<small>${n}</small></button>`).join('')}</div></div>`;
  function draw() {
    root.innerHTML = `<div class="cprev"><div class="figwrap">${playerSvg(L, 210, 'blink')}</div>
        <button class="small" data-test="1">👄 Hallo sagen</button></div>
      <div class="copts">
        <div class="crow"><h4>Geschlecht</h4><div class="chips"><button class="chip txt ${L.g === 'm' ? 'on' : ''}" data-k="g" data-v="m">👨 Männlich</button><button class="chip txt ${L.g === 'w' ? 'on' : ''}" data-k="g" data-v="w">👩 Weiblich</button></div></div>
        <div class="crow"><h4>Hautfarbe</h4><div class="chips">${SKINS.map((c, i) => `<button class="sw ${L.skin === i ? 'on' : ''}" style="background:${c}" data-k="skin" data-v="${i}"></button>`).join('')}</div></div>
        ${row('Augen', 'eyes', EYE_NAMES, '55 80 90 45')}
        ${row('Mund', 'mouth', MOUTH_NAMES, '72 128 56 36')}
        ${row('Frisur', 'hair', HAIR_NAMES, '20 20 160 140')}
        <div class="crow"><h4>Haarfarbe</h4><div class="chips">${HAIR_COLORS.map(([n, c], i) => `<button class="sw ${L.hairColor === i ? 'on' : ''}" style="background:${c}" data-k="hairColor" data-v="${i}" title="${n}"></button>`).join('')}</div></div>
        ${row('Bart', 'beard', BEARD_NAMES, '40 80 120 120')}
        ${L.beard ? `<div class="crow"><h4>Bartfarbe</h4><div class="chips"><button class="chip txt ${L.beardColor >= 0 ? '' : 'on'}" data-k="beardColor" data-v="-1">wie die Haare</button>${HAIR_COLORS.map(([n, c], i) => `<button class="sw ${L.beardColor === i ? 'on' : ''}" style="background:${c}" data-k="beardColor" data-v="${i}" title="${n}"></button>`).join('')}</div></div>` : ''}
        ${row('Kopfbedeckung', 'hat', HAT_NAMES, '-20 -50 240 200')}
        ${row('Brille', 'glasses', GLASSES_NAMES, '45 80 110 50')}
        ${row('Gesicht', 'face', FACE_NAMES, '45 85 110 75')}
        ${row('Ohrschmuck', 'ears', EAR_NAMES, '20 90 160 70')}
        ${row('Am Hals', 'neck', NECK_NAMES, '50 160 100 80')}
        ${row('Oberteil', 'top', TOP_NAMES, '20 172 160 60')}
        <div class="crow"><h4>Farbe vom Oberteil</h4><div class="chips">${SHIRTS.map(c => `<button class="sw ${L.shirt === c ? 'on' : ''}" style="background:${c}" data-k="shirt" data-v="${c}"></button>`).join('')}</div></div>
      </div>`;
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (b) { const k = b.dataset.k, v = b.dataset.v; L[k] = ['g', 'shirt'].includes(k) ? v : Number(v); const sc = root.querySelector('.copts').scrollTop; draw(); root.querySelector('.copts').scrollTop = sc; return; }
    if (e.target.closest('[data-test]')) talkIn(root.querySelector('.figwrap'), pick(lines || ['Hallo! Ich bin der neue Chef!', 'Sehe ich nicht toll aus?', 'Auf geht’s, Kollegen!']));
  });
  draw();
}

// ---------- Figur am linken Rand ----------
const buddyEl = () => document.getElementById('buddy');
function spouseLine(p) {
  if (p.spouse) return `<div class="bspouse clickable" data-act="renameSpouse" title="Ehepartner ansehen und anpassen">${figAvatar(spouseLookOf(p.spouse), 46)} <span>💍 ${esc(p.spouse.name)}</span></div>`;
  if (p.ex) return `<div class="bspouse ex">💔 geschieden${p.alimony ? `<br><small>Unterhalt: noch ${p.alimony.months} Mon.</small>` : ''}</div>`;
  return '';
}
function renderBuddy() {
  const el = buddyEl();
  if (!el) return;
  if (!G) { el.innerHTML = ''; el.dataset.pid = ''; el.dataset.look = ''; document.body.classList.remove('ingame'); return; }
  document.body.classList.add('ingame');
  const p = curP();
  const sig = JSON.stringify([lookOf(p), companyOf(p), logoOf(p), logoColorOf(p), p.hq, p.spouse ? [p.spouse.name, spouseLookOf(p.spouse)] : p.ex || '', p.alimony ? p.alimony.months : 0]);
  if (el.dataset.pid === String(p.id) && el.dataset.look === sig && el.querySelector('.bcash')) { el.querySelector('.bcash').textContent = eur(p.cash); return; }
  el.dataset.pid = p.id; el.dataset.look = sig;
  el.innerHTML = `<div class="btop"><div class="blogo clickable" data-act="editCompany" title="Firmenname & Logo ändern">${logoSvg(logoOf(p), logoColorOf(p), 70)}</div>
      <div class="bcomp"><b>${esc(companyOf(p))}</b><br>Sitz: ${CITY[p.hq].name}</div>
      <div class="bname" style="border-color:${p.color}">${esc(p.name)}</div>
      <div class="bcash">${eur(p.cash)}</div>${spouseLine(p)}</div>
    <div class="bstage"><div class="bubble off"></div>
      <div class="figwrap" title="Das sind Sie!">${playerSvg(lookOf(p), 200, 'blink')}</div></div>
    <button class="small ghost" data-act="editLook">🎨 Figur ändern</button>`;
}
// Jede Figur hat ihre eigenen Zeitgeber (sonst bleibt eine Sprechblase hängen)
function talkIn(wrap, text, bubble) {
  if (!wrap) return;
  const fig = wrap.querySelector('.figure');
  const T = wrap._talk || (wrap._talk = {});
  clearTimeout(T.stop); clearTimeout(T.hide); clearInterval(T.type);
  if (bubble) { bubble.classList.remove('off'); bubble.textContent = ''; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); }
  if (fig) fig.classList.add('talking');
  let i = 0;
  if (bubble) T.type = setInterval(() => { i += 2; bubble.textContent = text.slice(0, i); if (i >= text.length) clearInterval(T.type); }, 45);
  T.stop = setTimeout(() => {
    if (fig) fig.classList.remove('talking');
    if (bubble) { bubble.textContent = text; T.hide = setTimeout(() => bubble.classList.add('off'), 3500); }
  }, Math.min(4000, text.length * 30 + 500));
}
// Die eigene Figur sagt etwas
function say(text) {
  const el = buddyEl();
  if (!el || !G) return;
  renderBuddy();
  talkIn(el.querySelector('.figwrap'), text, el.querySelector('.bubble'));
}
const sayOne = arr => say(pick(arr));
const SAY = {
  order: ['Auftrag angenommen!', 'Wird gemacht!', 'Ab geht die Post!', 'Das fahren wir!', 'Läuft wie geschmiert!'],
  sell: ['Deal!', 'Verkauft – weg damit!', 'Deal! Das Geld nehm ich gern.'],
  buy: ['Der gehört jetzt mir!', 'Was für ein schöner Brummi!', 'Neuer LKW – ich bin stolz!'],
  hire: ['Willkommen an Bord!', 'Herzlich willkommen im Team!'],
  fire: ['Tut mir leid, es geht nicht anders.', 'Schade, aber so ist das Geschäft.'],
  loan: ['Geld von der Bank – ab in die Kasse!', 'Kredit genommen. Das zahl ich zurück!'],
  repay: ['Schulden weg – herrlich!', 'Zurückgezahlt! Die Bank kann mich mal … loben.'],
  refuel: ['Diesel ist drin!', 'Tanken erledigt!', 'So, jetzt kann es losgehen!'],
  repair: ['Ab in die Werkstatt!', 'Einmal durchchecken, bitte!'],
  tires: ['Neue Reifen – rollt wieder!', 'Frische Reifen drauf!'],
  move: ['Leerfahrt – na gut, auf geht’s!'],
  endday: ['Feierabend!', 'Schluss für heute!', 'Morgen ist auch noch ein Tag!', 'Ab nach Hause!'],
  insOn: ['Sicher ist sicher!'], insOff: ['Wird schon nix passieren …'],
  yes: ['Na gut, einverstanden.', 'Machen wir so!', 'Ja, das passt.'],
  no: ['Nein, das geht nicht.', 'Kommt nicht in Frage!', 'Nix da!'],
  morning: ['Guten Morgen! Mal sehen, was heute los ist.', 'Kaffee – und dann an die Arbeit!', 'Auf in einen neuen Tag!'],
};
