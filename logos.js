'use strict';
// =====================================================================
//  Wolters Trucking – 30 Firmenlogos (eigene, einfache Zeichnungen).
//  Jedes Logo = Form + weißes Zeichen, eingefärbt in der Spielerfarbe.
//  Koordinaten: 0 … 100.
// =====================================================================

const LOGO_SHAPES = {
  kreis: c => `<circle cx="50" cy="50" r="45" fill="${c}"/><circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>`,
  wappen: c => `<path d="M50 4 L90 16 Q90 66 50 96 Q10 66 10 16Z" fill="${c}"/><path d="M50 11 L83 21 Q83 62 50 88 Q17 62 17 21Z" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>`,
  sechseck: c => `<polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="${c}"/><polygon points="50,12 83,31 83,69 50,88 17,69 17,31" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>`,
  quadrat: c => `<rect x="6" y="6" width="88" height="88" rx="20" fill="${c}"/><rect x="13" y="13" width="74" height="74" rx="14" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>`,
  siegel: c => { let pts = ''; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, r = i % 2 ? 41 : 47; pts += `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)} `; }
    return `<polygon points="${pts}" fill="${c}"/><circle cx="50" cy="50" r="35" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>`; },
  achteck: c => `<polygon points="31,5 69,5 95,31 95,69 69,95 31,95 5,69 5,31" fill="${c}"/><polygon points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/>`,
};
const SHAPE_ORDER = ['kreis', 'wappen', 'sechseck', 'quadrat', 'siegel', 'achteck'];
const LW = '#fff';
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
];

const logoShape = i => SHAPE_ORDER[i % SHAPE_ORDER.length];
// Inhalt (ohne <svg>) für die Verwendung in anderen SVGs, z. B. auf der Karte
function logoInner(i, color) {
  const L = LOGOS[i] || LOGOS[0];
  return `<g>${LOGO_SHAPES[logoShape(i)](color)}<g>${L[1](color)}</g></g>`;
}
function logoSvg(i, color, size = 48, cls = '') {
  return `<svg class="logo ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><title>${(LOGOS[i] || LOGOS[0])[0]}</title>${logoInner(i, color)}</svg>`;
}
// Farben für Lack und Logo
const PAINTS = [['Rot', '#d32f2f'], ['Orange', '#e8772e'], ['Gelb', '#f2c200'], ['Hellgrün', '#7cb342'], ['Dunkelgrün', '#2e7d32'], ['Türkis', '#18a3a3'],
  ['Hellblau', '#4fa8e8'], ['Blau', '#1f5fbf'], ['Dunkelblau', '#1f3a5a'], ['Lila', '#6b4fa0'], ['Pink', '#e0559a'], ['Weinrot', '#8a2b2b'],
  ['Braun', '#7b5434'], ['Schwarz', '#2b2d31'], ['Grau', '#7d8790'], ['Weiß', '#f4f5f6']];
const swatches = (cur, attr) => `<div class="swatches">${PAINTS.map(([n, c]) => `<button class="sw ${c === cur ? 'on' : ''}" ${attr}="${c}" title="${n}" style="background:${c}"></button>`).join('')}</div>`;
const companyOf = p => p.company || `Spedition ${p.name}`;
const logoColorOf = p => p.logoColor || p.color;
// Aussehen eines LKWs: Lack + Firmenlogo
const truckLook = (p, t) => ({ paint: (t && t.paint) || p.paint || (ART[t ? t.type : ''] || {}).paint || '#e8772e', logo: logoOf(p), lc: logoColorOf(p), deco: (t && t.deco) || null });
const dealerLook = (p, tid) => ({ paint: p.paint || (ART[tid] || {}).paint || '#e8772e', logo: logoOf(p), lc: logoColorOf(p) });
// Für Filmszenen (im Nachrichten-Objekt gespeichert)
const tAnim = (p, t) => ({ pc: truckLook(p, t).paint, lg: logoOf(p), lc: logoColorOf(p), dc: t && t.deco && typeof decoCode === 'function' ? decoCode(t.deco) : '' });
const logoOf = p => (typeof p.logo === 'number' ? p.logo : p.id * 3 % LOGOS.length);

// Auswahl-Dialog: Farbe wählen, dann eines der 30 Logos anklicken
function openLogoPicker(current, color, title, onPick) {
  let col = color;
  const grid = () => LOGOS.map((L, i) => `<button class="logopick ${i === current ? 'on' : ''}" data-logo="${i}">${logoSvg(i, col, 72)}<small>${L[0]}</small></button>`).join('');
  const back = showModal({ title, wide: true, buttons: [{ label: 'Abbrechen' }],
    body: `<p class="lpstep"><b>1. Farbe des Logos:</b></p>${swatches(col, 'data-lc')}<p class="lpstep"><b>2. Logo anklicken:</b></p><div class="logogrid">${grid()}</div>` });
  back.querySelector('.swatches').addEventListener('click', e => {
    const b = e.target.closest('[data-lc]'); if (!b) return;
    col = b.dataset.lc; back.querySelectorAll('[data-lc]').forEach(x => x.classList.toggle('on', x === b));
    const g = back.querySelector('.logogrid'), st = g.scrollTop; g.innerHTML = grid(); g.scrollTop = st;
  });
  back.querySelector('.logogrid').addEventListener('click', e => {
    const b = e.target.closest('[data-logo]');
    if (!b) return;
    back.remove(); onPick(Number(b.dataset.logo), col);
  });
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
