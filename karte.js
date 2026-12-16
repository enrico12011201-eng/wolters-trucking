'use strict';
// =====================================================================
//  Wolters Trucking – gezeichnete Deutschlandkarte mit Flüssen, Wäldern,
//  Meer, Nachbarländern und Autobahnnetz. Zoom per Knopf, Mausrad, Ziehen.
//  Die LKWs fahren entlang der Autobahnen. (Vereinfacht, eigene Darstellung.)
// =====================================================================

const proj = (lon, lat) => [(lon - 5.6) * 62.9, (55.15 - lat) * 100];
const projPts = pts => pts.map(([lo, la]) => proj(lo, la).map(v => v.toFixed(1)).join(',')).join(' ');
const cityPos = id => proj(CITY[id].lon, CITY[id].lat);
const MAP_BOX = { x: -70, y: -15, w: 760, h: 830 };

// --- Autobahnnetz (vereinfacht): Stadt – Stadt – Nummer
const AUTOBAHN_NET = [
  ['fl', 'hh', 'A7'], ['ki', 'hh', 'A215'], ['hl', 'hh', 'A1'], ['hl', 'hro', 'A20'], ['hro', 'hst', 'A20'], ['hst', 'nb', ''], ['nb', 'b', 'A11'],
  ['hro', 'b', 'A19'], ['hh', 'b', 'A24'], ['sn', 'hl', ''], ['sn', 'md', 'A14'], ['hh', 'lg', 'A39'], ['lg', 'wob', ''],
  ['cux', 'hb', 'A27'], ['whv', 'ol', 'A29'], ['emd', 'ol', 'A28'], ['emd', 'ms', 'A31'], ['ol', 'hb', 'A28'], ['ol', 'os', 'A29'],
  ['hh', 'hb', 'A1'], ['hb', 'os', 'A1'], ['os', 'ms', 'A1'], ['ms', 'do', 'A1'], ['do', 'w', 'A1'], ['w', 'k', 'A1'], ['k', 'tr', 'A1'], ['tr', 'sb', 'A1'],
  ['hb', 'h', 'A27'], ['hh', 'h', 'A7'], ['h', 'goe', 'A7'], ['goe', 'ks', 'A7'], ['ks', 'ful', 'A7'], ['ful', 'wue', 'A7'], ['wue', 'ul', 'A7'], ['ul', 'ke', 'A7'],
  ['do', 'bi', 'A2'], ['bi', 'h', 'A2'], ['h', 'bs', 'A2'], ['bs', 'md', 'A2'], ['md', 'p', 'A2'], ['p', 'b', 'A10'], ['wob', 'bs', 'A39'],
  ['os', 'bi', 'A30'], ['bi', 'pb', 'A33'], ['do', 'pb', 'A44'], ['pb', 'ks', 'A44'],
  ['kr', 'du', ''], ['du', 'e', 'A40'], ['e', 'bo', 'A40'], ['bo', 'do', 'A40'], ['du', 'd', 'A3'], ['d', 'k', 'A3'], ['d', 'w', 'A46'], ['kr', 'k', 'A57'],
  ['ac', 'k', 'A4'], ['ac', 'd', 'A44'], ['k', 'bn', 'A555'], ['bn', 'ko', ''], ['k', 'ko', 'A61'], ['ko', 'mz', 'A61'], ['mz', 'ma', 'A61'], ['ko', 'tr', 'A48'],
  ['k', 'f', 'A3'], ['do', 'si', 'A45'], ['si', 'gi', 'A45'], ['gi', 'f', 'A5'], ['gi', 'ks', 'A49'], ['ful', 'f', 'A66'], ['mz', 'f', 'A66'],
  ['f', 'da', 'A5'], ['da', 'ma', 'A67'], ['da', 'ka', 'A5'], ['ka', 'fr', 'A5'], ['sb', 'ma', 'A6'], ['ma', 'hn', 'A6'], ['hn', 'n', 'A6'], ['hn', 's', 'A81'],
  ['ka', 's', 'A8'], ['s', 'ul', 'A8'], ['ul', 'a', 'A8'], ['a', 'm', 'A8'], ['m', 'ro', 'A8'], ['s', 'kn', 'A81'], ['kn', 'fr', ''], ['ke', 'm', 'A96'], ['kn', 'ke', ''],
  ['f', 'wue', 'A3'], ['wue', 'n', 'A3'], ['n', 'r', 'A3'], ['r', 'pa', 'A3'], ['r', 'm', 'A93'], ['la', 'm', 'A92'], ['la', 'pa', ''], ['r', 'la', 'A93'],
  ['m', 'in', 'A9'], ['in', 'n', 'A9'], ['n', 'bt', 'A9'], ['bt', 'hof', 'A9'], ['hof', 'j', 'A9'], ['j', 'l', 'A9'], ['l', 'de', 'A9'], ['de', 'p', 'A9'],
  ['n', 'ba', 'A73'], ['ba', 'bt', 'A70'], ['ba', 'sw', 'A70'], ['sw', 'wue', 'A7'], ['sw', 'ef', 'A71'],
  ['ks', 'ef', 'A4'], ['ef', 'j', 'A4'], ['j', 'c', 'A4'], ['c', 'dd', 'A4'], ['hof', 'z', 'A72'], ['z', 'c', 'A72'], ['c', 'l', 'A72'],
  ['goe', 'hal', 'A38'], ['hal', 'l', 'A14'], ['md', 'hal', 'A14'], ['l', 'dd', 'A14'], ['b', 'dd', 'A13'], ['b', 'cb', 'A15'], ['b', 'ffo', 'A12'], ['cb', 'dd', ''],
];
const AB_ADJ = {};
for (const [a, b] of AUTOBAHN_NET) { (AB_ADJ[a] = AB_ADJ[a] || []).push(b); (AB_ADJ[b] = AB_ADJ[b] || []).push(a); }
const geoDist = (a, b) => Math.hypot((CITY[a].lon - CITY[b].lon) * 0.64, CITY[a].lat - CITY[b].lat);
const abCache = {};
function abRoute(a, b) {
  const key = a + '>' + b;
  if (abCache[key]) return abCache[key];
  const dist = { [a]: 0 }, prev = {}, todo = new Set(Object.keys(AB_ADJ));
  while (todo.size) {
    let u = null;
    for (const x of todo) if (dist[x] !== undefined && (u === null || dist[x] < dist[u])) u = x;
    if (u === null || u === b) break;
    todo.delete(u);
    for (const v of AB_ADJ[u]) { const nd = dist[u] + geoDist(u, v); if (dist[v] === undefined || nd < dist[v]) { dist[v] = nd; prev[v] = u; } }
  }
  let path = [b];
  while (path[0] !== a && prev[path[0]]) path.unshift(prev[path[0]]);
  if (path[0] !== a) path = [a, b];
  return (abCache[key] = path);
}
const legPts = leg => abRoute(leg.from, leg.to).map(cityPos);
function polyLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
function subPoly(pts, f0, f1) {
  const L = polyLen(pts), a = clamp(f0, 0, 1) * L, b = clamp(f1, 0, 1) * L, out = [];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], seg = Math.hypot(x2 - x1, y2 - y1);
    const s0 = acc, s1 = acc + seg; acc = s1;
    if (s1 < a || s0 > b || seg === 0) continue;
    const t0 = Math.max(0, (a - s0) / seg), t1 = Math.min(1, (b - s0) / seg);
    const p0 = [x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0], p1 = [x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1];
    if (!out.length) out.push(p0);
    out.push(p1);
  }
  if (!out.length) { const p = pts[f0 >= 1 ? pts.length - 1 : 0]; out.push(p, p); }
  return out;
}
function subPolyPoint(pts, f) { const s = subPoly(pts, 0, Math.max(f, 0.0001)); return s[s.length - 1] || pts[0]; }
const ptsAttr = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
const ptsPath = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

// --- Landschaft (Längengrad, Breitengrad), stark vereinfacht
const RIVERS = [
  { n: 'Rhein', lab: [7.35, 50.55], pts: [[9.0, 47.68], [8.6, 47.62], [8.2, 47.6], [7.6, 47.58], [7.58, 48.1], [7.8, 48.55], [8.2, 48.98], [8.45, 49.45], [8.32, 49.95], [7.9, 49.97], [7.6, 50.36], [7.15, 50.72], [6.97, 50.93], [6.78, 51.22], [6.72, 51.45], [6.4, 51.75], [6.1, 51.88]] },
  { n: 'Elbe', lab: [11.25, 52.75], pts: [[14.3, 50.88], [13.74, 51.06], [13.45, 51.17], [13.0, 51.56], [12.6, 51.87], [12.2, 51.88], [11.7, 52.1], [11.95, 52.52], [11.75, 52.98], [11.0, 53.2], [10.55, 53.37], [10.0, 53.55], [9.4, 53.65], [8.75, 53.86]] },
  { n: 'Donau', lab: [11.3, 48.62], pts: [[8.5, 47.95], [8.82, 47.99], [9.25, 48.09], [9.99, 48.4], [10.78, 48.72], [11.42, 48.76], [12.1, 49.02], [12.57, 48.88], [12.96, 48.83], [13.46, 48.57], [13.85, 48.52]] },
  { n: 'Main', lab: [10.6, 50.12], pts: [[11.58, 49.95], [10.9, 49.9], [10.23, 50.05], [9.93, 49.79], [9.5, 49.76], [9.15, 49.97], [8.68, 50.1], [8.32, 49.99]] },
  { n: 'Weser', lab: [9.05, 52.45], pts: [[9.65, 51.42], [9.38, 51.77], [9.36, 52.1], [8.92, 52.29], [9.2, 52.64], [8.8, 53.08], [8.58, 53.55]] },
  { n: 'Mosel', lab: [6.75, 49.98], pts: [[6.36, 49.47], [6.64, 49.75], [7.07, 49.92], [7.17, 50.15], [7.6, 50.36]] },
  { n: 'Neckar', lab: [9.05, 49.0], pts: [[8.55, 48.1], [8.95, 48.5], [9.2, 48.75], [9.2, 49.15], [8.95, 49.4], [8.47, 49.5]] },
  { n: 'Oder', lab: [14.75, 52.8], pts: [[14.75, 51.6], [14.6, 52.1], [14.6, 52.6], [14.3, 52.95], [14.25, 53.45]] },
  { n: 'Ems', lab: [7.45, 52.65], pts: [[8.35, 51.9], [7.6, 52.1], [7.3, 52.35], [7.3, 52.95], [7.2, 53.3]] },
  { n: 'Isar', lab: [11.95, 48.3], pts: [[11.3, 47.5], [11.5, 47.95], [11.58, 48.14], [11.9, 48.4], [12.15, 48.54], [12.75, 48.78]] },
  { n: '', pts: [[12.9, 53.25], [12.6, 52.8], [12.5, 52.45], [13.2, 52.53]] },                   // Havel
  { n: 'Saale', lab: [11.55, 51.25], pts: [[11.9, 50.3], [11.6, 50.7], [11.59, 50.93], [11.85, 51.2], [11.97, 51.48], [11.85, 51.95]] },
];
const LAKES = [
  [[9.0, 47.82], [9.35, 47.68], [9.75, 47.54], [9.55, 47.5], [9.2, 47.6], [8.95, 47.72]],         // Bodensee
  [[12.6, 53.55], [12.78, 53.48], [12.72, 53.32], [12.6, 53.4]],                                 // Müritz
  [[12.38, 47.9], [12.55, 47.9], [12.52, 47.83], [12.4, 47.84]],                                 // Chiemsee
  [[11.25, 47.97], [11.35, 47.96], [11.33, 47.83], [11.27, 47.86]],                              // Starnberger See
];
const SEAS = [
  [[3.5, 55.6], [8.15, 55.6], [8.15, 55.0], [8.55, 54.4], [8.75, 53.95], [8.0, 53.6], [7.0, 53.5], [6.0, 53.45], [4.8, 53.2], [4.5, 52.4], [3.5, 52.0]],
  [[10.3, 55.6], [16.8, 55.6], [16.8, 54.5], [14.2, 53.9], [13.6, 54.5], [12.4, 54.4], [11.0, 53.95], [10.8, 54.3], [10.1, 54.5], [9.95, 54.85], [10.6, 55.05]],
];
const ISLANDS = [
  { abroad: true, pts: [[10.95, 54.85], [11.8, 54.97], [12.15, 54.8], [11.9, 54.58], [11.1, 54.66]] }, // Lolland/Falster
  { pts: [[13.1, 54.6], [13.45, 54.68], [13.68, 54.55], [13.6, 54.3], [13.25, 54.25], [13.1, 54.42]] }, // Rügen
  { pts: [[11.0, 54.5], [11.3, 54.52], [11.3, 54.4], [11.05, 54.4]] },                    // Fehmarn
  { pts: [[13.8, 54.1], [14.2, 53.95], [14.2, 53.85], [13.85, 53.95]] },                  // Usedom
  { pts: [[8.28, 55.05], [8.33, 55.05], [8.42, 54.78], [8.29, 54.75], [8.35, 54.9]] },     // Sylt
  { pts: [[8.42, 54.73], [8.6, 54.74], [8.58, 54.66], [8.44, 54.67]] },                    // Föhr
  ...[[6.7, 53.72], [7.0, 53.74], [7.3, 53.75], [7.55, 53.76], [7.8, 53.77]].map(([lo, la]) => ({ pts: [[lo - 0.1, la], [lo, la + 0.025], [lo + 0.1, la], [lo, la - 0.02]] })), // Ostfriesische Inseln
];
const HILLS = [
  { n: 'Harz', c: [10.65, 51.75], rx: 0.45, ry: 0.15, tr: 7 },
  { n: 'Schwarzwald', c: [8.2, 48.25], rx: 0.3, ry: 0.55, tr: 11 },
  { n: 'Bayerischer Wald', c: [13.15, 48.98], rx: 0.6, ry: 0.22, tr: 8 },
  { n: 'Erzgebirge', c: [13.0, 50.6], rx: 0.6, ry: 0.12, tr: 6 },
  { n: 'Thüringer Wald', c: [10.75, 50.65], rx: 0.5, ry: 0.13, tr: 6 },
  { n: 'Eifel', c: [6.7, 50.3], rx: 0.4, ry: 0.25, tr: 6 },
  { n: 'Sauerland', c: [8.1, 51.2], rx: 0.45, ry: 0.18, tr: 6 },
  { n: 'Spessart', c: [9.45, 50.0], rx: 0.3, ry: 0.15, tr: 4 },
  { n: 'Schwäbische Alb', c: [9.4, 48.45], rx: 0.6, ry: 0.13, tr: 5 },
  { n: 'Fichtelgebirge', c: [11.9, 50.05], rx: 0.2, ry: 0.12, tr: 3 },
  { n: 'Odenwald', c: [8.95, 49.6], rx: 0.22, ry: 0.15, tr: 4 },
  { n: 'Teutoburger Wald', c: [8.45, 52.05], rx: 0.5, ry: 0.1, tr: 5 },
  { n: 'Pfälzerwald', c: [7.8, 49.3], rx: 0.28, ry: 0.22, tr: 5 },
  { n: 'Taunus', c: [8.3, 50.25], rx: 0.35, ry: 0.13, tr: 4 },
  { n: 'Westerwald', c: [7.9, 50.6], rx: 0.3, ry: 0.15, tr: 4 },
  { n: 'Hunsrück', c: [7.3, 49.88], rx: 0.4, ry: 0.15, tr: 4 },
  { n: 'Rhön', c: [10.0, 50.45], rx: 0.2, ry: 0.15, tr: 3 },
  { n: 'Vogelsberg', c: [9.2, 50.52], rx: 0.18, ry: 0.12, tr: 3 },
  { n: 'Solling', c: [9.55, 51.75], rx: 0.15, ry: 0.1, tr: 3 },
];
const HEATH = { n: 'Lüneburger Heide', c: [10.05, 53.05], rx: 0.4, ry: 0.18 };
const COUNTRIES = [['DÄNEMARK', 9.6, 55.2], ['NIEDERLANDE', 5.75, 52.6], ['BELGIEN', 5.35, 50.55], ['LUX.', 6.0, 49.72], ['FRANKREICH', 6.6, 48.45],
  ['SCHWEIZ', 8.4, 47.25], ['ÖSTERREICH', 13.75, 47.72], ['TSCHECHIEN', 14.1, 49.85], ['POLEN', 15.7, 52.3]];
const WATER_LABELS = [['Nordsee', 6.6, 54.45], ['Ostsee', 12.4, 54.85]];

function treeSym(x, y, s, winter) {
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s.toFixed(2)})"><rect x="-1.2" y="0" width="2.4" height="5" fill="#6b4a2b"/>` +
    `<path d="M0 -9 L6 1 L-6 1Z" fill="${winter ? '#5d7f68' : '#3c7d45'}"/><path d="M0 -13 L4.5 -5 L-4.5 -5Z" fill="${winter ? '#6d8f78' : '#4a9152'}"/>${winter ? '<path d="M0 -13 L2.5 -9 L-2.5 -9Z" fill="#fff"/>' : ''}</g>`;
}
function inGermany(lon, lat) {
  let inside = false; const P = GERMANY_OUTLINE;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
let LANDSCAPE_CACHE = {};
function landscape(winter, k) {
  const key = (winter ? 'w' : 's') + k.toFixed(2);
  if (LANDSCAPE_CACHE[key]) return LANDSCAPE_CACHE[key];
  let s = '';
  const r = seeded(1234);
  for (const h of HILLS) {
    const [x, y] = proj(h.c[0], h.c[1]), rx = h.rx * 62.9, ry = h.ry * 100;
    s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="hill"/>`;
    for (let i = 0; i < h.tr; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.75;
      s += treeSym(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, (0.9 + r() * 0.5) * Math.max(k, 0.45), winter);
    }
    s += `<text x="${x}" y="${y + ry + 11 * k}" text-anchor="middle" class="hname" style="font-size:${11 * k}px">${h.n}</text>`;
  }
  const [hx, hy] = proj(HEATH.c[0], HEATH.c[1]);
  s += `<ellipse cx="${hx}" cy="${hy}" rx="${HEATH.rx * 62.9}" ry="${HEATH.ry * 100}" class="heath"/><text x="${hx}" y="${hy + 4}" text-anchor="middle" class="hname" style="font-size:${11 * k}px">${HEATH.n}</text>`;
  for (let i = 0; i < 60; i++) {
    const lon = 6.3 + r() * 8.2, lat = 47.7 + r() * 6.5;
    if (!inGermany(lon, lat)) continue;
    const [x, y] = proj(lon, lat);
    if (CITIES.some(c => { const [cx, cy] = cityPos(c.id); return Math.hypot(cx - x, cy - y) < 22; })) continue;
    if (r() < 0.25) s += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})" class="field"><g transform="scale(${Math.max(k, 0.45).toFixed(2)})"><rect x="-9" y="-5" width="18" height="10" rx="2"/><path d="M-7 -2 H7 M-7 1 H7 M-7 4 H7"/></g></g>`;
    else s += treeSym(x, y, 0.75 * Math.max(k, 0.45), winter);
  }
  return (LANDSCAPE_CACHE[key] = s);
}
function alps() {
  let s = '';
  for (let lon = 9.9; lon < 13.1; lon += 0.27) {
    const lat = 47.33 - ((lon * 7) % 3) * 0.04, [x, y] = proj(lon, lat), h = 22 + ((lon * 13) % 5) * 4;
    s += `<path d="M${x - 16} ${y + 8} L${x} ${y + 8 - h} L${x + 16} ${y + 8}Z" class="alp"/><path d="M${x - 5.5} ${y + 8 - h * 0.66} L${x} ${y + 8 - h} L${x + 5.5} ${y + 8 - h * 0.66} L${x + 2} ${y + 8 - h * 0.6} L${x} ${y + 8 - h * 0.68} L${x - 2} ${y + 8 - h * 0.6}Z" fill="#fff"/>`;
  }
  return s;
}
function ship(x, y, dx, dur) {
  return `<g class="ship"><animateTransform attributeName="transform" type="translate" values="${x},${y};${x + dx},${y};${x},${y}" dur="${dur}s" repeatCount="indefinite"/>
    <path d="M-14 0 L14 0 L10 6 L-10 6Z" fill="#b5462e"/><rect x="-8" y="-6" width="12" height="6" fill="#f4f4f4"/><rect x="-3" y="-10" width="3" height="4" fill="#333"/>
    <path d="M-22 7 Q-18 5 -14 7" stroke="#fff" fill="none" opacity=".7"/></g>`;
}

// --- Beschriftungen ohne Überlappung verteilen
let LABEL_CACHE = {};
function placeLabels(k, hqs) {
  const key = k.toFixed(2) + '|' + hqs.join(',');
  if (LABEL_CACHE[key]) return LABEL_CACHE[key];
  const boxes = CITIES.map(c => { const [x, y] = cityPos(c.id); return [x - 6 * k, y - 6 * k, x + 6 * k, y + 6 * k]; });
  const hit = b => boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const order = CITIES.slice().sort((a, b) => (hqs.includes(b.id) - hqs.includes(a.id)) || ((a.k || 0) - (b.k || 0)));
  const out = {};
  for (const c of order) {
    const [x, y] = cityPos(c.id), fs = (c.k ? 12.5 : 17) * k, w = c.name.length * fs * 0.55, gap = 8 * k;
    const cand = { r: [x + gap, y + fs * 0.35, 'start', [x + gap, y - fs * 0.55, x + gap + w, y + fs * 0.45]],
      l: [x - gap, y + fs * 0.35, 'end', [x - gap - w, y - fs * 0.55, x - gap, y + fs * 0.45]],
      o: [x, y - gap, 'middle', [x - w / 2, y - gap - fs * 0.9, x + w / 2, y - gap + fs * 0.1]],
      u: [x, y + gap + fs * 0.8, 'middle', [x - w / 2, y + gap - fs * 0.1, x + w / 2, y + gap + fs * 0.9]] };
    const prefs = [c.lab || 'r', 'r', 'l', 'o', 'u'];
    let chosen = prefs.find(pk => !hit(cand[pk][3]));
    if (!chosen && !c.k) chosen = c.lab || 'r';
    if (chosen) { boxes.push(cand[chosen][3]); out[c.id] = { x: cand[chosen][0], y: cand[chosen][1], a: cand[chosen][2], fs }; }
  }
  return (LABEL_CACHE[key] = out);
}

// --- Ansicht (Zoom/Verschieben)
function mapView() {
  if (!UI.mapView) UI.mapView = { z: 1, cx: MAP_BOX.x + MAP_BOX.w / 2, cy: MAP_BOX.y + MAP_BOX.h / 2 };
  const v = UI.mapView, w = MAP_BOX.w / v.z, h = MAP_BOX.h / v.z;
  v.cx = clamp(v.cx, MAP_BOX.x + w / 2, MAP_BOX.x + MAP_BOX.w - w / 2);
  v.cy = clamp(v.cy, MAP_BOX.y + h / 2, MAP_BOX.y + MAP_BOX.h - h / 2);
  return { x: v.cx - w / 2, y: v.cy - h / 2, w, h, z: v.z };
}

// Firmenlogo als Markierung des Firmensitzes
function branchLogo(q, x, y, km) {
  const s = 28 * km;
  return `<g class="hqlogo branch" transform="translate(${(x - s / 2).toFixed(1)},${(y - s / 2).toFixed(1)}) scale(${(s / 100).toFixed(3)})"><rect x="-8" y="-8" width="116" height="116" rx="18" fill="#fff" stroke="${logoColorOf(q)}" stroke-width="8"/>${logoInner(logoOf(q), logoColorOf(q))}<title>${esc(companyOf(q))} – Niederlassung</title></g>`;
}
function hqLogo(q, x, y, km, own) {
  const s = (own ? 42 : 36) * km;
  return `<g class="hqlogo ${own ? 'own' : ''}" transform="translate(${(x - s / 2).toFixed(1)},${(y - s / 2).toFixed(1)}) scale(${(s / 100).toFixed(3)})">${own ? '<circle cx="50" cy="50" r="56" fill="#f2c200" stroke="#fff" stroke-width="6"/>' : ''}${logoInner(logoOf(q), logoColorOf(q))}<title>${esc(companyOf(q))} – Firmensitz</title></g>`;
}

// --- Die Karte
function mapSvg(p) {
  const animKey = G.day + '/' + p.id, animate = UI.mapAnim !== animKey;
  UI.mapAnim = animKey;
  const vb = mapView(), k = 1 / Math.pow(vb.z, 0.85), km = 1 / Math.pow(vb.z, 0.6);   // km: Markierungen schrumpfen langsamer
  const winter = G.day <= G.winterUntil;
  const hqs = G.players.map(x => x.hq), labels = placeLabels(k, [p.hq, ...hqs]);
  const labelBoxes = Object.entries(labels).map(([id, L]) => { const w = CITY[id].name.length * L.fs * 0.55;
    const x0 = L.a === 'start' ? L.x : L.a === 'end' ? L.x - w : L.x - w / 2; return [x0, L.y - L.fs * 0.85, x0 + w, L.y + L.fs * 0.2]; });
  let routes = '', trucks = '', flags = '';
  const atCity = {};
  p.trucks.forEach(t => {
    let x, y, label = '', motion = '';
    if (t.status === 'unterwegs' && t.job) {
      const job = t.job, paths = job.legs.map(legPts);
      const cur = job.leg, f = clamp(job.legs[cur].done / job.legs[cur].km, 0, 1);
      for (let i = 0; i < job.legs.length; i++) {
        const cls = job.legs[i].loaded ? 'loaded' : '';
        if (i < cur) routes += `<polyline points="${ptsAttr(paths[i])}" class="route done ${cls}"/>`;
        else if (i > cur) routes += `<polyline points="${ptsAttr(paths[i])}" class="route ${cls}"/>`;
        else {
          routes += `<polyline points="${ptsAttr(subPoly(paths[i], 0, f))}" class="route done ${cls}"/>`;
          routes += `<polyline points="${ptsAttr(subPoly(paths[i], f, 1))}" class="route ${cls}"/>`;
        }
      }
      [x, y] = subPolyPoint(paths[cur], f);
      const last = job.legs[job.legs.length - 1].to, [fx, fy] = cityPos(last);
      flags += `<g class="mflag" transform="translate(${fx},${fy}) scale(${km.toFixed(3)})"><path d="M0 0 V-30" stroke="#333" stroke-width="2.5"/><path d="M0 -30 L20 -24 L0 -17Z" fill="${p.color}" stroke="#fff" stroke-width="1"/></g>`;
      job.legs.slice(cur, -1).forEach(l => {   // Zwischenhalte: weiße Fahne
        if (!l.loaded) return;
        const [sx, sy] = cityPos(l.to);
        flags += `<g class="mflag" transform="translate(${sx},${sy}) scale(${km.toFixed(3)})"><path d="M0 0 V-30" stroke="#333" stroke-width="2.5"/><path d="M0 -30 L20 -24 L0 -17Z" fill="#fff" stroke="${p.color}" stroke-width="2"/></g>`;
      });
      const rest = job.legs.slice(cur).reduce((s, l) => s + l.km - l.done, 0), total = job.legs.reduce((s, l) => s + l.km, 0);
      label = `${Math.round((1 - rest / total) * 100)} %`;
      const pv = t.prev;
      if (animate && pv && pv.start === job.start && (pv.leg < cur || (pv.leg === cur && pv.done < job.legs[cur].done - 1))) {
        let pts = [];
        for (let i = pv.leg; i <= cur; i++) {
          const a = i === pv.leg ? clamp(pv.done / job.legs[i].km, 0, 1) : 0, b = i === cur ? f : 1;
          pts = pts.concat(subPoly(paths[i], a, b));
        }
        if (pts.length >= 2) motion = `<animateMotion path="${ptsPath(pts)}" dur="2.4s" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.4 0 0.3 1"/>`;
      }
    } else {
      (atCity[t.city] = atCity[t.city] || []).push(t);   // wartende LKWs: ein Symbol pro Stadt
      return;
    }
    if (label === '0 %') label = '';
    const nm = esc(t.name.slice(0, 14));
    const body = `<g transform="scale(${km.toFixed(3)})"><circle r="15" fill="${p.color}"/>
      <path d="M-9 4 V-6 H3 V4 Z M3 -3 H7 L10 1 V4 H3Z" fill="#fff"/><circle cx="-5" cy="6" r="2.6" fill="#fff"/><circle cx="6" cy="6" r="2.6" fill="#fff"/>
      <text y="-21" text-anchor="middle" class="tname">${nm}${label ? ' · ' + label : ''}</text></g><title>${esc(t.name)}</title>`;
    trucks += motion ? `<g class="mtruck ${t.status}">${motion}${body}</g>` : `<g class="mtruck ${t.status}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">${body}</g>`;
  });
  // Wartende LKWs als kleines Depot-Symbol links oberhalb der Stadt, mit Anzahl
  for (const [cid, list] of Object.entries(atCity)) {
    const [x, y] = cityPos(cid), n = list.length, d = 17 * km, r = 13 * km;
    // freien Platz neben der Stadt suchen, der keine Beschriftung verdeckt
    const spots = [[-d, -d * 0.9], [-d, d * 0.9], [d, d * 0.9], [d, -d * 0.9], [0, -d * 1.3], [0, d * 1.3], [-d * 1.6, 0], [-d * 2, -d * 1.2], [-d * 2, d * 1.2], [d * 2, d * 1.4], [0, d * 2.2]];
    const [ox, oy] = spots.find(([dx, dy]) => !labelBoxes.some(b => x + dx + r > b[0] && x + dx - r < b[2] && y + dy + r > b[1] && y + dy - r < b[3])) || spots[0];
    trucks += `<g class="mtruck wait" transform="translate(${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}) scale(${(km * 0.8).toFixed(3)})"><title>${list.map(t => esc(t.name)).join(', ')} – wartet in ${CITY[cid].name}</title>
      <circle r="14" fill="${p.color}"/><path d="M-9 4 V-6 H3 V4 Z M3 -3 H7 L10 1 V4 H3Z" fill="#fff"/><circle cx="-5" cy="6" r="2.6" fill="#fff"/><circle cx="6" cy="6" r="2.6" fill="#fff"/>
      ${n > 1 ? `<circle cx="12" cy="-11" r="9" fill="#fff" stroke="${p.color}" stroke-width="2.5"/><text x="12" y="-6.5" text-anchor="middle" class="tcount">${n}</text>` : ''}</g>`;
  }
  // Autobahnen
  let roads = '', shields = '';
  const placed = CITIES.map(c => cityPos(c.id));
  for (const [a, b, name] of AUTOBAHN_NET) {
    const [x1, y1] = cityPos(a), [x2, y2] = cityPos(b);
    roads += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    if (!name || Math.hypot(x2 - x1, y2 - y1) * vb.z < 85) continue;
    const spot = [0.5, 0.38, 0.62, 0.28, 0.72].map(f => [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]).find(([x, y]) => placed.every(([px, py]) => Math.hypot(px - x, py - y) > 26 * k));
    if (spot) { const [mx, my] = spot; placed.push(spot); shields += `<g class="shield" transform="translate(${mx.toFixed(1)},${my.toFixed(1)}) scale(${k.toFixed(3)})"><rect x="-15" y="-8" width="30" height="16" rx="4"/><text y="4.5" text-anchor="middle">${name}</text></g>`; }
  }
  const boomCity = G.boom && G.day <= G.boom.until ? G.boom.city : null;
  let cityLabels = '';
  const cities = CITIES.map(c => {
    const [x, y] = cityPos(c.id), L = labels[c.id];
    if (L) cityLabels += `<text x="${L.x}" y="${L.y}" text-anchor="${L.a}" class="clabel ${c.k ? 'small' : ''}" style="font-size:${L.fs.toFixed(1)}px" data-act="cityOrders" data-arg="${c.id}">${c.name}</text>`;
    const isHq = c.id === p.hq, otherHq = !isHq && hqs.includes(c.id);
    const r = (c.k ? 4.2 : 6) * k;
    return `<g class="mcity ${c.k ? 'small' : 'big'}" data-act="cityOrders" data-arg="${c.id}"><title>${c.name} – Aufträge ansehen</title>
      ${c.id === boomCity ? `<circle cx="${x}" cy="${y}" r="${17 * k}" class="boom"/>` : ''}
      ${isHq || otherHq ? hqLogo(G.players.find(q => q.hq === c.id && (!isHq || q === p)) || p, x, y, km, isHq) : (p.branches || []).some(b => b.city === c.id) ? branchLogo(p, x, y, km) : `<circle cx="${x}" cy="${y}" r="${r}"/>`}
      </g>`;
  }).join('');
  const rivers = RIVERS.map(rv => `<polyline points="${projPts(rv.pts)}" class="river" style="stroke-width:${3.2 * Math.max(k, 0.55)}"/>`).join('');
  const riverNames = RIVERS.filter(rv => rv.n).map(rv => { const [x, y] = proj(rv.lab[0], rv.lab[1]); return `<text x="${x}" y="${y}" class="rname" style="font-size:${13 * k}px">${rv.n}</text>`; }).join('');
  const [cx, cy] = proj(4.9, 54.95);
  const scale100 = 90; // 100 km ≈ 0,9 Breitengrade
  const [sx, sy] = proj(4.75, 47.35);
  return `<svg viewBox="${vb.x.toFixed(1)} ${vb.y.toFixed(1)} ${vb.w.toFixed(1)} ${vb.h.toFixed(1)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Deutschlandkarte" class="mapsvg ${winter ? 'winter' : ''}">
    <defs><linearGradient id="landg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${winter ? '#f4f7fa' : '#dcebc8'}"/><stop offset="1" stop-color="${winter ? '#e2e9ef' : '#c9dfb2'}"/></linearGradient>
      <pattern id="waves" width="40" height="16" patternUnits="userSpaceOnUse"><path d="M0 8 Q10 2 20 8 T40 8" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="1.5"/></pattern>
      <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#cdbf9e"/></pattern>
      <radialGradient id="hillg"><stop offset="0" stop-color="${winter ? '#cfdad3' : '#8fbf78'}"/><stop offset="1" stop-color="${winter ? '#cfdad3' : '#8fbf78'}" stop-opacity="0"/></radialGradient>
      <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="3" dy="5" stdDeviation="5" flood-opacity=".3"/></filter></defs>
    <rect x="${MAP_BOX.x - 200}" y="${MAP_BOX.y - 200}" width="${MAP_BOX.w + 400}" height="${MAP_BOX.h + 400}" class="abroad"/>
    <rect x="${MAP_BOX.x - 200}" y="${MAP_BOX.y - 200}" width="${MAP_BOX.w + 400}" height="${MAP_BOX.h + 400}" fill="url(#dots)"/>
    ${COUNTRIES.map(([n, lo, la]) => { const [x, y] = proj(lo, la); return `<text x="${x}" y="${y}" class="country" style="font-size:${15 * k}px">${n}</text>`; }).join('')}
    ${SEAS.map(sp => `<polygon points="${projPts(sp)}" class="sea"/><polygon points="${projPts(sp)}" fill="url(#waves)"/>`).join('')}
    ${ISLANDS.map(i => `<polygon points="${projPts(i.pts)}" class="${i.abroad ? 'island abroadland' : 'island'}"/>`).join('')}
    ${WATER_LABELS.map(([n, lo, la]) => { const [x, y] = proj(lo, la); return `<text x="${x}" y="${y}" class="sname" style="font-size:${22 * k}px">${n}</text>`; }).join('')}
    ${ship(proj(6.2, 54.0)[0], proj(6.2, 54.0)[1], 70, 40)}${ship(proj(14.6, 54.4)[0], proj(14.6, 54.4)[1], -60, 34)}${ship(proj(7.3, 54.6)[0], proj(7.3, 54.6)[1], -50, 46)}
    ${alps()}
    <polygon points="${projPts(GERMANY_OUTLINE)}" class="land" filter="url(#shadow)"/>
    ${landscape(winter, k)}
    ${LAKES.map(sp => `<polygon points="${projPts(sp)}" class="lake"/>`).join('')}
    ${rivers}${riverNames}
    <g class="autobahn">${roads}</g><g class="autobahn2">${roads}</g>
    ${typeof wxMapLayer === 'function' ? wxMapLayer(k) : ''}
    ${routes}${shields}${cities}${flags}${trucks}<g class="labels">${cityLabels}</g>
    <g transform="translate(${cx},${cy})" class="compass"><circle r="22"/><path d="M0 -18 L5 0 L0 18 L-5 0Z"/><path d="M0 -18 L5 0 L-5 0Z" class="n"/><text y="-25" text-anchor="middle">N</text></g>
    <g transform="translate(${sx},${sy})" class="scalebar"><rect width="${scale100 / 2}" height="6" fill="#333"/><rect x="${scale100 / 2}" width="${scale100 / 2}" height="6" fill="#fff" stroke="#333"/><text y="-5">0</text><text x="${scale100}" y="-5" text-anchor="end">100 km</text></g>
  </svg>`;
}

// --- Bedienung der Karte
function mapControls() {
  return `<div class="mapctl"><button class="small" data-act="mapZoom" data-arg="1.6" title="Näher heran">＋ näher</button>
    <button class="small" data-act="mapZoom" data-arg="0.625" title="Weiter weg">－ weiter weg</button>
    <button class="small ghost" data-act="mapZoom" data-arg="0">Ganz Deutschland</button>
    ${typeof wxMapButtons === 'function' ? wxMapButtons() : ''}
    <span class="muted small">Mausrad = zoomen · Ziehen = verschieben</span></div>`;
}
function mapRedraw() {
  const box = document.querySelector('.map .mapbox');
  if (box && G) { box.innerHTML = mapSvg(curP()); bindMap(); }
}
function mapZoomBy(f, ax, ay) {
  const v = UI.mapView || (mapView(), UI.mapView);
  const before = mapView();
  const nz = f === 0 ? 1 : clamp(v.z * f, 1, 6);
  if (ax !== undefined) { // Punkt unter der Maus festhalten
    const px = before.x + ax * before.w, py = before.y + ay * before.h;
    const w = MAP_BOX.w / nz, h = MAP_BOX.h / nz;
    v.cx = px - (ax - 0.5) * w; v.cy = py - (ay - 0.5) * h;
  }
  if (f === 0) { v.cx = MAP_BOX.x + MAP_BOX.w / 2; v.cy = MAP_BOX.y + MAP_BOX.h / 2; }
  v.z = nz;
  mapRedraw();
}
function bindMap() {
  const svg = document.querySelector('.map .mapbox svg');
  if (!svg) return;
  let drag = null;
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    mapZoomBy(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }, { passive: false });
  svg.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: false }; });
  svg.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!drag.moved) { drag.moved = true; svg.setPointerCapture(e.pointerId); svg.classList.add('dragging'); }
    const vb = mapView(), r = svg.getBoundingClientRect(), sc = vb.w / r.width;
    UI.mapView.cx -= dx * sc; UI.mapView.cy -= dy * sc; drag.x = e.clientX; drag.y = e.clientY;
    const nv = mapView(); svg.setAttribute('viewBox', `${nv.x} ${nv.y} ${nv.w} ${nv.h}`);
  });
  const end = () => { if (drag && drag.moved) { svg.classList.remove('dragging'); svg.addEventListener('click', ev => ev.stopPropagation(), { capture: true, once: true }); } drag = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
}
