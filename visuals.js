'use strict';
// =====================================================================
//  Wolters Trucking – Grafik: LKW-Bilder (aus Blender), Fahrer-Gesichter,
//  animierte Szenen für Zufallsereignisse und kleine Geräusche
// =====================================================================

const ART = typeof TRUCK_ART !== 'undefined' ? TRUCK_ART : {};
const IMG_BASE = 'img/trucks/';
const IMG_Q = (typeof window !== 'undefined' && window.APP_V) ? '?v=' + encodeURIComponent(window.APP_V) : '';   // neue Bilder nach Updates sofort laden
const imgCache = {};
function loadImg(src) { if (!imgCache[src]) { const im = new Image(); im.src = src; imgCache[src] = im; } return imgCache[src]; }
const sheetUrl = tid => `${IMG_BASE}${tid}_turn.png${IMG_Q}`;
const imgReady = im => im && im.complete && im.naturalWidth > 0;

// ---------- LKW-Bilder ----------
function sheetPos(a, f) {
  const rows = Math.ceil(a.frames / a.cols), c = f % a.cols, r = Math.floor(f / a.cols);
  return { size: `${a.cols * 100}% ${rows * 100}%`, pos: `${c / (a.cols - 1) * 100}% ${r / (rows - 1) * 100}%` };
}
// Lack-Einfärbung: SVG-Filter, der den hellgrauen Lack-Layer mit der Wunschfarbe multipliziert
const PAINT_GAIN = 1.3;
function paintFilter(hex) {
  const id = 'pf-' + hex.replace('#', '');
  if (!document.getElementById(id)) {
    let defs = document.getElementById('paintdefs');
    if (!defs) { document.body.insertAdjacentHTML('beforeend', '<svg id="paintdefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs></defs></svg>'); defs = document.getElementById('paintdefs'); }
    const n = i => (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255 * PAINT_GAIN).toFixed(3);
    defs.querySelector('defs').insertAdjacentHTML('beforeend', `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${n(0)} 0 0 0 0 ${n(1)} 0 0 0 0 ${n(2)} 0 0 0 0 0 0 0 1 0"/></filter>`);
  }
  return id;
}
// 3 Punkte (oben links, oben rechts, unten links) → Matrix für ein 100×100-Logo
const quadMatrix = q => `matrix(${((q[2] - q[0]) / 100).toFixed(4)} ${((q[3] - q[1]) / 100).toFixed(4)} ${((q[4] - q[0]) / 100).toFixed(4)} ${((q[5] - q[1]) / 100).toFixed(4)} ${q[0]} ${q[1]})`;
// Ein Drehbild als SVG: Grundbild + eingefärbter Lack + Logo an der Seite
function truckFrameSvg(tid, f, look) {
  const a = ART[tid], rows = Math.ceil(a.frames / a.cols), c = f % a.cols, r = Math.floor(f / a.cols);
  const pos = `x="${-c * a.fw}" y="${-r * a.fh}" width="${a.cols * a.fw}" height="${rows * a.fh}"`;
  // Anhänger (nur im Vorschaubild): eigenes Blender-Bild hinter dem LKW, Bildausschnitt wird bei Bedarf größer
  const A = look && look.trailer && typeof TRAILER_ART !== 'undefined' && TRAILER_ART[tid];
  const tra = A && A.frame === f ? A : null;
  const vx = tra ? Math.min(0, tra.x) : 0, vy = tra ? Math.min(0, tra.y) : 0;
  let s = `<svg class="tsvg" viewBox="${vx} ${vy} ${a.fw - vx} ${a.fh - vy}" xmlns="http://www.w3.org/2000/svg">`;
  if (tra) {
    const tp = `x="${tra.x}" y="${tra.y}" width="${tra.w}" height="${tra.h}"`;
    s += `<image href="${IMG_BASE}${tid}_trailer.png${IMG_Q}" ${tp}/><image href="${IMG_BASE}${tid}_trailer_paint.png${IMG_Q}" ${tp} filter="url(#${paintFilter(look.paint || a.paint)})"/>`;
  }
  s += `<image href="${sheetUrl(tid)}" ${pos}/>`;
  if (a.paint) s += `<image href="${IMG_BASE}${tid}_paint.png" ${pos} filter="url(#${paintFilter(look && look.paint || a.paint)})"/>`;
  const q = a.logo && a.logo[f];
  if (q && look && look.logo != null) s += `<g transform="${quadMatrix(q)}" opacity=".95">${logoInner(look.logo, look.lc)}</g>`;
  if (q && look && look.ad) s += adBannerSvg(q, tid, look.ad);
  if (look && look.deco && typeof decoSvg === 'function') s += decoSvg(a, f, look.deco, tid);
  return s + '</svg>';
}
// Werbeschild des Partners auf der Seitenwand (in den Koordinaten des Logo-Felds: 0..100 = Logo)
const AD_BOX = { tr: [-100, 106, 290, 42], p75: [-60, 106, 220, 46], k18: [112, 16, 285, 68], kue18: [112, 16, 265, 68], sz: [115, 10, 330, 80],
  kuesz: [115, 12, 340, 76], tank: [115, 0, 560, 100], tief: [-45, 106, 190, 50] };
function adBannerSvg(q, tid, firm) {
  const [x, y, w, h] = AD_BOX[tid] || [-60, 104, 220, 34], vert = h > w;
  const txt = esc(firm), fs = vert ? w * 0.42 : h * 0.62, len = Math.min((vert ? h : w) - 16, String(firm).length * fs * 0.62);
  const t = vert ? `<text transform="translate(${x + w / 2 + fs * 0.35} ${y + h / 2}) rotate(-90)" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="900" font-family="Arial,sans-serif" fill="#1f3a5a" textLength="${len.toFixed(1)}" lengthAdjust="spacingAndGlyphs">${txt}</text>`
    : `<text x="${x + w / 2}" y="${y + h * 0.71}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="900" font-family="Arial,sans-serif" fill="#1f3a5a" textLength="${len.toFixed(1)}" lengthAdjust="spacingAndGlyphs">${txt}</text>`;
  return `<g transform="${quadMatrix(q)}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#fffbe6" stroke="#e8772e" stroke-width="4"/>${t}</g>`;
}
// Seitenansicht als SVG (für kleine Fortschrittsbalken)
function sideSvg(tid, look, w, ml) {
  const a = ART[tid], sd = a.side, h = Math.round(w * sd.h / sd.w);
  let s = `<svg viewBox="0 0 ${sd.w} ${sd.h}" style="width:${w}px;height:${h}px;margin-left:-${ml}px;display:block;flex:none"><image href="${IMG_BASE}${tid}_side.png" width="${sd.w}" height="${sd.h}"/>`;
  if (a.paint) s += `<image href="${IMG_BASE}${tid}_side_paint.png" width="${sd.w}" height="${sd.h}" filter="url(#${paintFilter(look.paint)})"/>`;
  if (sd.logo && look.logo != null) s += `<g transform="${quadMatrix(sd.logo)}">${logoInner(look.logo, look.lc)}</g>`;
  if (look.deco && typeof decoSideSvg === 'function') s += decoSideSvg(a, look.deco, tid);
  return s + '</svg>';
}
function truckThumb(tid, cls = '', clickable = true, look = null) {
  const a = ART[tid];
  if (!a) return `<span class="ticon">🚚</span>`;
  const arg = look ? `${tid}|${look.paint}|${look.logo ?? ''}|${look.lc}|${look.deco && typeof decoCode === 'function' ? decoCode(look.deco) : ''}|${look.ad ? esc(look.ad).replace(/\|/g, '') : ''}` : tid;
  return `<div class="tthumb ${cls}" ${clickable ? `data-act="view360" data-arg="${arg}" title="Zum Drehen anklicken"` : ''}>${truckFrameSvg(tid, a.thumb, look)}${clickable ? '<span class="t360">360°</span>' : ''}</div>`;
}
function open360(tid, look) {
  const a = ART[tid], T = TTYPE[tid];
  if (!a) return;
  const m = showModal({ title: `${T.name} <span class="muted">(${T.klasse})</span>`, wide: true,
    body: `<div class="viewer" id="v360"></div>
      <div class="row center"><button class="small" id="vl">◀ drehen</button><button class="small" id="vp">⏸ anhalten</button><button class="small" id="vr">drehen ▶</button></div>
      <p class="muted center small">Mit gedrückter Maustaste nach links oder rechts ziehen, um den LKW zu drehen.</p>
      <div class="specs">
        <div><small>Preis</small><b>${eur(T.price)}</b></div><div><small>Nutzlast</small><b>${num(T.cap)} t</b></div>
        <div><small>Pro Tag</small><b>ca. ${T.kmDay} km</b></div><div><small>Verbrauch</small><b>${T.cons} l/100 km</b></div>
      </div><p class="center small">Fährt: ${T.cargo.map(c => CARGO[c].name).join(', ')}</p>`,
    buttons: [{ label: 'Schließen', cls: 'primary' }] });
  const el = m.querySelector('#v360');
  let f = a.thumb, auto = true, drag = false, lastX = 0, acc = 0;
  const set = () => { el.innerHTML = truckFrameSvg(tid, f, look); };
  const step = d => { f = (f + d + a.frames) % a.frames; set(); };
  set();
  const timer = setInterval(() => { if (!el.isConnected) { clearInterval(timer); return; } if (auto) step(-1); }, 120);
  el.onpointerdown = e => { drag = true; auto = false; lastX = e.clientX; el.setPointerCapture(e.pointerId); m.querySelector('#vp').textContent = '▶ automatisch'; };
  el.onpointermove = e => { if (!drag) return; acc += e.clientX - lastX; lastX = e.clientX; while (acc > 14) { step(-1); acc -= 14; } while (acc < -14) { step(1); acc += 14; } };
  el.onpointerup = () => { drag = false; };
  m.querySelector('#vl').onclick = () => { auto = false; step(1); };
  m.querySelector('#vr').onclick = () => { auto = false; step(-1); };
  m.querySelector('#vp').onclick = e => { auto = !auto; e.target.textContent = auto ? '⏸ anhalten' : '▶ automatisch'; };
}

// ---------- Fahrer-Gesichter ----------
function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let s = seed || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function avatarSvg(d, size = 56, mood) {
  if (d.disguise) return disguiseSvg(d, size, mood);
  if (d.boss && typeof figAvatar === 'function' && typeof G !== 'undefined' && G) { const o = G.players.find(q => q.drivers.includes(d)); if (o) return figAvatar(lookOf(o), size); }
  if (d.spouse && typeof figAvatar === 'function') return figAvatar(d.look || spouseLookOf(d), size);
  if (d.fig && typeof figAvatar === 'function') return figAvatar(typeof moodLook === 'function' && mood ? moodLook(d.look, mood) : d.look, size);   // die Spielfigur selbst
  if (typeof driverAvatar === 'function') return driverAvatar(d, size, mood);
  const r = seeded(hashStr(d.name + '|' + d.id));
  const pk = arr => arr[Math.floor(r() * arr.length)];
  const w = d.g === 'w';
  const skin = pk(['#f6d5bd', '#efc6a6', '#e2b08b', '#cf9a72', '#b07a55', '#7d5539']);
  const greyChance = clamp((d.age - 42) / 25, 0, 0.9);
  const hair = r() < greyChance ? pk(['#9a9a9a', '#c9c9c9', '#7d7d7d']) : pk(['#2b1d14', '#4a2f1d', '#7a4b2a', '#b07a3c', '#d9b26a', '#a33b20']);
  const shirt = pk(['#e8772e', '#2f7fd1', '#2f8a4a', '#c0392b', '#5d7486', '#f2b705', '#6b4fa0']);
  const bg = pk(['#dbe7f3', '#f3e6d6', '#e1f0e3', '#efe0ef', '#f4eccf']);
  const style = w ? pk(['long', 'bob', 'pony']) : pk(['short', 'short', 'part', 'bald', 'buzz']);
  const beard = !w && r() < 0.35, stache = !w && !beard && r() < 0.35, glasses = r() < 0.28;
  const cap = r() < 0.3 && style !== 'long';
  const capColor = pk(['#c0392b', '#1f3a5a', '#2f8a4a', '#e8772e']);
  const m = mood || (d.mood >= 60 ? 'happy' : d.mood >= 30 ? 'neutral' : 'sad');
  const face = m === 'sick' ? '#cfe0b0' : skin;
  const mouth = { happy: '<path d="M42 58 Q50 65 58 58" stroke="#5a2a20" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    neutral: '<path d="M44 60 L56 60" stroke="#5a2a20" stroke-width="2.4" stroke-linecap="round"/>',
    sad: '<path d="M43 62 Q50 56 57 62" stroke="#5a2a20" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    sick: '<path d="M44 61 Q50 58 56 61" stroke="#5a2a20" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    cool: '<path d="M42 58 Q50 65 58 58" stroke="#5a2a20" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    party: '<path d="M41 57 Q50 68 59 57 Z" fill="#7a2a20"/>' }[m] || '';
  const backHair = { long: `<path d="M25 44 Q22 14 50 14 Q78 14 75 44 L78 80 Q50 88 22 80 Z" fill="${hair}"/>`,
    bob: `<path d="M26 44 Q24 15 50 15 Q76 15 74 44 L74 64 Q50 70 26 64 Z" fill="${hair}"/>`,
    pony: `<circle cx="74" cy="34" r="9" fill="${hair}"/>` }[style] || '';
  const frontHair = {
    short: `<path d="M28 40 Q27 17 50 16 Q73 17 72 40 Q67 27 50 27 Q34 27 28 40Z" fill="${hair}"/>`,
    part: `<path d="M28 42 Q26 16 52 16 Q74 18 72 40 Q64 25 44 28 Q36 30 28 42Z" fill="${hair}"/>`,
    buzz: `<path d="M29 37 Q29 19 50 18 Q71 19 71 37 Q62 26 50 26 Q38 26 29 37Z" fill="${hair}" opacity=".85"/>`,
    bald: `<path d="M27 44 Q28 34 31 32 L31 46Z M73 44 Q72 34 69 32 L69 46Z" fill="${hair}"/>`,
    long: `<path d="M28 42 Q28 18 50 17 Q72 18 72 42 Q66 26 50 30 Q36 26 28 42Z" fill="${hair}"/>`,
    bob: `<path d="M28 42 Q28 18 50 17 Q72 18 72 42 Q60 24 40 30 Q32 34 28 42Z" fill="${hair}"/>`,
    pony: `<path d="M28 40 Q27 17 50 16 Q73 17 72 40 Q64 26 50 27 Q36 27 28 40Z" fill="${hair}"/>`,
  }[style];
  const eyes = m === 'cool'
    ? '<rect x="34" y="40" width="14" height="8" rx="3" fill="#111"/><rect x="52" y="40" width="14" height="8" rx="3" fill="#111"/><path d="M48 43 L52 43" stroke="#111" stroke-width="2"/>'
    : `<circle cx="42" cy="44" r="2.7" fill="#2a1d18"/><circle cx="58" cy="44" r="2.7" fill="#2a1d18"/>
       <path d="M37 ${m === 'sad' || m === 'sick' ? 38 : 37} Q42 ${m === 'sad' ? 37 : 35} 46 37 M54 37 Q58 ${m === 'sad' ? 37 : 35} 63 ${m === 'sad' || m === 'sick' ? 38 : 37}" stroke="${hair === '#c9c9c9' ? '#999' : hair}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  return `<svg class="avatar" viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="50" fill="${bg}"/>
    ${backHair}
    <path d="M14 100 Q16 74 50 71 Q84 74 86 100Z" fill="${shirt}"/>
    <path d="M40 72 L50 82 L60 72" fill="#ffffff" opacity=".75"/>
    <rect x="43" y="60" width="14" height="14" rx="4" fill="${skin}"/>
    <circle cx="28" cy="47" r="5" fill="${face}"/><circle cx="72" cy="47" r="5" fill="${face}"/>
    <ellipse cx="50" cy="45" rx="22" ry="25" fill="${face}"/>
    ${frontHair}
    ${w ? '<circle cx="36" cy="54" r="4" fill="#f29b9b" opacity=".45"/><circle cx="64" cy="54" r="4" fill="#f29b9b" opacity=".45"/>' : ''}
    ${eyes}
    <path d="M50 46 Q47 53 50 54" stroke="#a5704f" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${beard ? `<path d="M29 48 Q30 72 50 73 Q70 72 71 48 Q68 62 60 62 Q50 56 40 62 Q32 62 29 48Z" fill="${hair}"/>` : ''}
    ${stache ? `<path d="M41 57 Q50 52 59 57 Q50 55 41 57Z" fill="${hair}" stroke="${hair}" stroke-width="2"/>` : ''}
    ${mouth}
    ${glasses && m !== 'cool' ? '<g fill="none" stroke="#333" stroke-width="1.8"><rect x="35" y="39" width="13" height="10" rx="4"/><rect x="52" y="39" width="13" height="10" rx="4"/><path d="M48 43 L52 43"/></g>' : ''}
    ${cap ? `<path d="M27 35 Q28 14 50 14 Q72 14 73 35Z" fill="${capColor}"/><path d="M50 33 Q72 30 84 36 Q72 38 50 36Z" fill="${capColor}"/><rect x="44" y="20" width="12" height="7" rx="2" fill="#fff" opacity=".8"/>` : ''}
  </svg>`;
}
// Verkleidete Tiere/Aliens: Kopf des Tiers + falscher Schnurrbart, Brille und Hut (nach der Enttarnung ohne Verkleidung)
function disguiseSvg(d, size, mood) {
  const k = d.disguise, on = !d.revealed, happy = (mood || (d.mood >= 50 ? 'happy' : 'sad')) !== 'sad';
  const C = { hund: ['#b07a45', '#7a4f2a'], katze: ['#f0a04b', '#d9822b'], waschbaer: ['#9aa0a6', '#5f6368'], alien: ['#8fd16a', '#5ea83e'] }[k];
  const [fur, dark] = C, mouthCol = '#3a2418';
  let ears = '', face = '', extra = '';
  if (k === 'hund') {
    ears = `<path d="M26 30 Q12 40 18 66 Q28 62 32 44Z" fill="${dark}"/><path d="M74 30 Q88 40 82 66 Q72 62 68 44Z" fill="${dark}"/>`;
    face = `<ellipse cx="50" cy="58" rx="14" ry="10" fill="#e9cfa8"/><ellipse cx="50" cy="52" rx="6" ry="4.5" fill="#222"/>`;
    extra = happy && !on ? '<path d="M46 64 Q50 76 54 64Z" fill="#e66"/>' : '';
  } else if (k === 'katze') {
    ears = `<path d="M27 34 L30 10 L46 24Z" fill="${fur}"/><path d="M73 34 L70 10 L54 24Z" fill="${fur}"/><path d="M31 28 L32 16 L41 24Z" fill="#f7c6c6"/><path d="M69 28 L68 16 L59 24Z" fill="#f7c6c6"/>`;
    face = `<path d="M47 52 L53 52 L50 56Z" fill="#e57"/><g stroke="#333" stroke-width="1.2"><path d="M36 56 L22 53 M36 59 L22 60 M64 56 L78 53 M64 59 L78 60"/></g>`;
  } else if (k === 'waschbaer') {
    ears = `<circle cx="30" cy="24" r="9" fill="${dark}"/><circle cx="70" cy="24" r="9" fill="${dark}"/>`;
    face = `<path d="M28 40 Q50 32 72 40 L70 50 Q50 46 30 50Z" fill="#2b2b2b"/><ellipse cx="50" cy="58" rx="12" ry="8" fill="#e8e8e8"/><ellipse cx="50" cy="53" rx="5" ry="3.5" fill="#222"/>`;
  } else {
    ears = `<path d="M38 22 L30 4" stroke="${dark}" stroke-width="3"/><circle cx="30" cy="4" r="4" fill="#ff5c8a"/><path d="M62 22 L70 4" stroke="${dark}" stroke-width="3"/><circle cx="70" cy="4" r="4" fill="#ff5c8a"/>`;
  }
  const eyes = k === 'alien'
    ? '<ellipse cx="39" cy="44" rx="9" ry="12" fill="#111" transform="rotate(-20 39 44)"/><ellipse cx="61" cy="44" rx="9" ry="12" fill="#111" transform="rotate(20 61 44)"/><circle cx="36" cy="40" r="2.5" fill="#fff"/><circle cx="58" cy="40" r="2.5" fill="#fff"/>'
    : `<circle cx="41" cy="43" r="3.4" fill="#111"/><circle cx="59" cy="43" r="3.4" fill="#111"/><circle cx="42" cy="42" r="1.1" fill="#fff"/><circle cx="60" cy="42" r="1.1" fill="#fff"/>`;
  const mouth = happy ? `<path d="M42 64 Q50 70 58 64" stroke="${mouthCol}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` : `<path d="M43 67 Q50 62 57 67" stroke="${mouthCol}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  // Verkleidung: Trenchcoat, falscher Schnurrbart, Groucho-Brille, Hut
  const coat = on ? '<path d="M12 100 Q14 72 50 69 Q86 72 88 100Z" fill="#8a6d3b"/><path d="M38 70 L50 92 L62 70 L56 69 L50 82 L44 69Z" fill="#6e5530"/><path d="M44 74 L50 84 L56 74" fill="#fff"/><path d="M47 76 L50 80 L53 76 L50 92Z" fill="#c0392b"/>'
    : `<path d="M14 100 Q16 74 50 71 Q84 74 86 100Z" fill="${k === 'alien' ? '#5d7486' : '#2f7fd1'}"/>`;
  const costume = on ? `<g><rect x="32" y="37" width="15" height="12" rx="5" fill="none" stroke="#111" stroke-width="2.4"/><rect x="53" y="37" width="15" height="12" rx="5" fill="none" stroke="#111" stroke-width="2.4"/><path d="M47 42 L53 42" stroke="#111" stroke-width="2.4"/>
      <path d="M47 46 Q50 52 53 46 L52 54 Q50 56 48 54Z" fill="#e8b08a"/>
      <path d="M36 61 Q43 55 50 59 Q57 55 64 61 Q57 59 50 62 Q43 59 36 61Z" fill="#2b1d14"/>
      <path d="M22 26 L78 26 L74 20 Q72 6 50 6 Q28 6 26 20Z" fill="#3b3b3b"/><rect x="26" y="18" width="48" height="5" fill="#8a1f1f"/><ellipse cx="50" cy="27" rx="34" ry="4.5" fill="#2a2a2a"/>${k === 'katze' ? `<path d="M33 12 L36 -1 L42 9Z" fill="${fur}"/><path d="M67 12 L64 -1 L58 9Z" fill="${fur}"/>` : k === 'hund' ? `<path d="M50 94 Q72 92 80 80" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/>` : ''}</g>` : '';
  return `<svg class="avatar" viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="50" fill="${on ? '#e9e1f3' : '#fff3c4'}"/>
    ${coat}
    <rect x="43" y="60" width="14" height="13" rx="4" fill="${fur}"/>
    ${ears}
    <ellipse cx="50" cy="46" rx="${k === 'alien' ? 21 : 23}" ry="${k === 'alien' ? 26 : 23}" fill="${fur}"/>
    ${face}${eyes}${on ? '' : mouth}${extra}${costume}
  </svg>`;
}
function avatarImg(d, mood) {
  const im = new Image();
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSvg(d, 300, mood));
  return im;
}

// ---------- Geräusche ----------
const SFX = {
  ctx: null, on: localStorage.getItem('brummiKontor.sound') !== '0',
  ac() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } return this.ctx; },
  toggle() { this.on = !this.on; localStorage.setItem('brummiKontor.sound', this.on ? '1' : '0'); },
  noise(dur = 0.4, vol = 0.5, freq = 900, q = 0.7) {
    const c = this.on && this.ac(); if (!c) return;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination); src.start();
  },
  tone(freq, dur, type = 'sine', vol = 0.12, slide) {
    const c = this.on && this.ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  },
  engine() {
    const c = this.on && this.ac(); if (!c) return { set() {}, stop() {} };
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 48; o2.frequency.value = 24.5;
    f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g).connect(c.destination); o.start(); o2.start();
    return {
      set(v) { const t = c.currentTime; g.gain.setTargetAtTime(0.012 + v * 0.03, t, 0.2); o.frequency.setTargetAtTime(40 + v * 30, t, 0.3); o2.frequency.setTargetAtTime(20 + v * 15, t, 0.3); },
      stop() { const t = c.currentTime; g.gain.setTargetAtTime(0, t, 0.1); o.stop(t + 0.5); o2.stop(t + 0.5); },
    };
  },
  bang() { this.noise(0.5, 0.9, 500, 0.5); this.tone(90, 0.3, 'triangle', 0.25, 40); },
  crash() { this.noise(0.8, 0.9, 700, 0.4); this.noise(0.5, 0.5, 2500, 1); },
  click() { this.noise(0.08, 0.5, 4000, 2); this.tone(1800, 0.12, 'square', 0.05); },
  horn() { this.tone(330, 0.5, 'sawtooth', 0.05); this.tone(415, 0.5, 'sawtooth', 0.04); },
  siren(n = 3) { for (let i = 0; i < n; i++) { setTimeout(() => this.tone(660, 0.35, 'triangle', 0.06, 880), i * 700); setTimeout(() => this.tone(880, 0.35, 'triangle', 0.06, 660), i * 700 + 350); } },
  coin() { this.tone(988, 0.1, 'square', 0.05); setTimeout(() => this.tone(1319, 0.25, 'square', 0.05), 90); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.08), i * 140)); },
  rip() { this.noise(0.35, 0.6, 3000, 0.8); },
  sneeze() { this.noise(0.12, 0.2, 1500, 1); setTimeout(() => this.noise(0.4, 0.5, 2200, 0.6), 250); },
  hiss() { this.noise(1.2, 0.25, 3500, 0.5); },
};

// ---------- Szenen ----------
const SW = 960, SH = 400, GROUND = 372;

function makeState(def, anim) {
  const tid = ART[anim.t] ? anim.t : (ART.sz ? 'sz' : null);
  const a = tid ? ART[tid] : null;
  const k = 0.4;
  const S = {
    t: 0, def, anim, speed: def.speed ?? 300, target: def.speed ?? 300, dist: 0, worldX: 0,
    night: !!def.night, snow: !!def.snow || (anim.k !== 'winter' && G && G.day <= G.winterUntil && def.kind !== 'portrait'),
    flash: 0, shake: 0, comics: [], parts: [], props: [], hazard: false, braking: false, fired: new Set(), data: {},
    truck: null,
  };
  if (a) {
    const len = (a.side.x1 - a.side.x0) * k;
    const front = Math.min(780, 470 + len / 2);
    const look = { paint: anim.pc || a.paint, logo: anim.lg ?? null, lc: anim.lc || '#e8772e' };
    const dk = anim.dc && typeof decoParse === 'function' ? decoParse(anim.dc) : null, hb = dk && dk.hut && a.dside ? a.dside['hut' + dk.hut] : null;
    S.truck = { tid, a, k, img: loadImg(`${IMG_BASE}${tid}_side.png${IMG_Q}`), wheel: loadImg(`${IMG_BASE}wheel.png${IMG_Q}`), look,
      paintImg: a.paint ? loadImg(`${IMG_BASE}${tid}_side_paint.png${IMG_Q}`) : null, logoImg: look.logo != null && a.side.logo ? logoImage(look.logo, look.lc) : null,
      hatImg: hb ? loadImg(`${IMG_BASE}deco/${tid}_hut${dk.hut}_s.png${IMG_Q}`) : null, hatBox: hb,
      x: front - a.side.x1 * k, y: GROUND - a.side.groundY * k, flat: -1, tilt: 0, bounce: 0, smokeFront: false };
  }
  if (def.kind === 'portrait') {
    const d = anim.d || { id: 1, name: 'Fahrer', g: 'm', age: 40, mood: 60 };
    S.avatar = avatarImg(d, def.mood);
  }
  return S;
}
// Positionen am LKW (Bildschirmkoordinaten)
const tFront = S => S.truck.x + S.truck.a.side.x1 * S.truck.k;
const tRear = S => S.truck.x + S.truck.a.side.x0 * S.truck.k;
const tTop = S => S.truck.y + (S.truck.a.side.groundY - 380) * S.truck.k;
function wheelPos(S, i) { const w = S.truck.a.side.wheels[i]; return { x: S.truck.x + w.x * S.truck.k, y: S.truck.y + w.y * S.truck.k, r: w.r * S.truck.k }; }

function comic(S, text, x, y, color = '#ffd43b', size = 64) { S.comics.push({ text, x, y, t0: S.t, color, size }); }
function burst(S, x, y, n, kind, opts = {}) {
  for (let i = 0; i < n; i++) {
    const a = rnd(opts.a0 ?? 0, opts.a1 ?? Math.PI * 2), v = rnd(opts.v0 ?? 80, opts.v1 ?? 320);
    S.parts.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(opts.l0 ?? 0.8, opts.l1 ?? 1.6),
      size: rnd(opts.s0 ?? 4, opts.s1 ?? 10), rot: rnd(0, 6), vr: rnd(-8, 8), color: opts.color || pick(['#e8772e', '#2f7fd1', '#2f8a4a', '#f2b705', '#c0392b', '#9b4dca']) });
  }
}
function smoke(S, x, y, dark = false) {
  S.parts.push({ kind: 'smoke', x: x + rnd(-6, 6), y, vx: rnd(-30, 10) - S.speed * 0.6, vy: rnd(-60, -30), life: 0, max: rnd(1.4, 2.2), size: rnd(12, 20), dark });
}
function addProp(S, type, screenX, extra = {}) { S.props.push({ type, wx: S.worldX + screenX, ...extra }); }

const SCENES = {
  leertank: { title: 'Tank leer!', speed: 300, dur: 5.6,
    at: [[1.3, S => { comic(S, 'BLUBB … BLUBB …', tFront(S) - 170, tTop(S) - 30, '#ffd43b', 48); SFX.noise(0.5, 0.3, 160, 0.5); S.target = 0; S.braking = true; S.hazard = true; }],
         [3.2, S => comic(S, '⛽ LEER!', tFront(S) - 90, tTop(S) - 70, '#ff8a3b')], [4.0, S => addProp(S, 'triangle', tRear(S) - 110)]] },
  reifen: { title: 'Reifenpanne!', speed: 320, dur: 5.6,
    at: [[1.6, S => {
      const i = S.truck.a.side.wheels.length - 1, w = wheelPos(S, i);
      S.truck.flat = i; S.flash = 0.5; S.target = 0; S.hazard = true; S.braking = true;
      comic(S, 'PENG!', w.x - 40, w.y - 110); burst(S, w.x, w.y, 26, 'bit', { color: '#1d1e21', s0: 3, s1: 8, a0: -Math.PI, a1: 0, v1: 380 });
      for (let k = 0; k < 6; k++) smoke(S, w.x, w.y);
      SFX.bang(); setTimeout(() => SFX.hiss(), 200);
    }], [4.0, S => addProp(S, 'triangle', tRear(S) - 110)]] },
  panne: { title: 'Motorschaden!', speed: 300, dur: 5.6,
    at: [[1.4, S => { S.truck.smokeFront = true; comic(S, 'KRRRK!', tFront(S) - 120, tTop(S) - 30, '#ff8a3b'); SFX.noise(0.6, 0.6, 300, 0.6); }],
         [1.9, S => { S.target = 0; S.hazard = true; S.braking = true; }]] },
  stau: { title: 'Stau!', speed: 300, dur: 5.6,
    setup: S => { for (let i = 0; i < 4; i++) addProp(S, 'car', 1250 + i * 210, { color: pick(['#c0392b', '#2f7fd1', '#e5e5e5', '#2f8a4a', '#f2b705']), brake: true, v: 0 }); },
    tick: S => {
      const gap = Math.min(...S.props.map(c => c.wx - S.worldX)) - tFront(S);
      S.target = clamp((gap - 45) * 1.6, 0, 300); S.braking = S.target < S.speed - 5 || S.speed < 5;
      if (gap < 60) S.speed = Math.min(S.speed, Math.max(0, (gap - 45) * 3));
    },
    at: [[3.4, S => { comic(S, 'TUUUT!', tFront(S) - 60, tTop(S) - 20, '#fff'); SFX.horn(); }]] },
  umleitung: { title: 'Baustelle – Umleitung', speed: 240, dur: 5.6,
    setup: S => {
      addProp(S, 'sign', 980, { text: 'Umleitung ➜' });
      for (let i = 0; i < 6; i++) addProp(S, i % 2 ? 'barrier' : 'cone', 1150 + i * 120);
      addProp(S, 'sign', 1900, { text: 'Baustelle ⚠' });
    },
    at: [[3.6, S => comic(S, '+ Umweg', 330, 120, '#ffd43b', 54)]] },
  blitzer: { title: 'Geblitzt!', speed: 430, dur: 4.6,
    setup: S => addProp(S, 'blitzer', tFront(S) + 430 * 1.8 + 40),
    tick: (S) => {
      const b = S.props.find(p => p.type === 'blitzer');
      if (b && !S.data.flashed && b.wx - S.worldX < tFront(S) - 30) { S.data.flashed = true; S.flash = 1; comic(S, 'BLITZ!', tFront(S) - 140, 110, '#ffffff'); SFX.click(); }
    } },
  kontrolle: { title: 'Polizeikontrolle', speed: 280, dur: 6,
    setup: S => addProp(S, 'police', 60, { v: 580 }),
    tick: (S) => {
      const p = S.props.find(x => x.type === 'police');
      if (p && !S.data.over && p.wx - S.worldX > tFront(S) + 40) { S.data.over = true; p.v = 0; p.vTarget = true; S.target = 0; S.braking = true; S.hazard = true; comic(S, 'Bitte folgen!', tFront(S) + 30, 150, '#6ec6ff', 40); }
      if (p && p.vTarget) p.v = Math.max(0, p.v * 0.96);
    },
    at: [[0.3, () => SFX.siren(4)]] },
  diebstahl: { title: 'Diebe auf dem Rastplatz!', speed: 0, dur: 6.5, night: true,
    setup: S => { S.data.thief = { x: SW - 40, state: 'walk' }; addProp(S, 'lamp', 120); },
    tick: (S, dt) => {
      const th = S.data.thief, target = (tRear(S) + tFront(S)) / 2 - 60;
      if (th.state === 'walk') { th.x -= 190 * dt; if (th.x <= target) { th.state = 'cut'; th.t0 = S.t; } }
      else if (th.state === 'cut' && S.t - th.t0 > 0.9) {
        th.state = 'run'; S.data.slit = th.x - 10;
        comic(S, 'RATSCH!', th.x - 90, tTop(S) - 10, '#ff6b6b'); SFX.rip();
        burst(S, th.x - 10, GROUND - 120, 6, 'box', { color: '#a8743f', a0: Math.PI * 0.6, a1: Math.PI * 0.9, v0: 60, v1: 140, s0: 16, s1: 24, l0: 2.5, l1: 3 });
      } else if (th.state === 'run') th.x += 300 * dt;
      th.walk = (th.walk || 0) + dt * (th.state === 'run' ? 14 : 8) * (th.state === 'cut' ? 0 : 1);
    } },
  dieselklau: { title: 'Dieseldiebe!', speed: 0, dur: 6.5, night: true,
    setup: S => { S.data.thief = { x: SW - 40, state: 'walk', can: true }; addProp(S, 'lamp', 120); },
    tick: (S, dt) => {
      const th = S.data.thief, target = tFront(S) - (S.truck.a.side.x1 - S.truck.a.side.x0) * S.truck.k * 0.2 - 60;
      if (th.state === 'walk') { th.x -= 190 * dt; if (th.x <= target) { th.state = 'tap'; th.t0 = S.t; comic(S, 'gluck gluck', th.x - 40, GROUND - 170, '#ffd43b', 34); } }
      else if (th.state === 'tap') {
        if (Math.random() < 0.5) S.parts.push({ kind: 'drop', x: th.x + 26, y: GROUND - 70, vx: 0, vy: 40, life: 0, max: 0.5, size: 4 });
        if (S.t - th.t0 > 1.8) th.state = 'run';
      } else th.x += 300 * dt;
      th.walk = (th.walk || 0) + dt * (th.state === 'tap' ? 0 : th.state === 'run' ? 14 : 8);
    } },
  unfall: { title: 'Unfall – Blechschaden', speed: 320, dur: 5.6,
    setup: S => addProp(S, 'car', tFront(S) + 520, { color: '#2f7fd1', v: 200, brake: false }),
    tick: (S) => {
      const c = S.props.find(p => p.type === 'car');
      if (!c) return;
      if (S.t > 1.0 && !c.brake) { c.brake = true; c.v = 0; }
      if (!S.data.hit && c.wx - S.worldX < tFront(S) + 4) {
        S.data.hit = true; S.target = 0; S.speed *= 0.2; S.shake = 0.6; S.hazard = true; S.braking = true; c.v = 120; c.bump = true;
        comic(S, 'RUMMS!', tFront(S) - 60, 130, '#ff8a3b'); SFX.crash();
        burst(S, tFront(S), GROUND - 50, 18, 'star', { color: '#ffd43b', s0: 6, s1: 12 });
        for (let i = 0; i < 6; i++) smoke(S, tFront(S), GROUND - 60);
      }
      if (c.bump) c.v = Math.max(0, c.v - 200 * 0.016);
    } },
  tanken: { title: 'Günstig getankt!', speed: 260, dur: 5.6,
    setup: S => addProp(S, 'station', tFront(S) + 260 * 1.6 + 60),
    tick: (S) => {
      const st = S.props.find(p => p.type === 'station');
      if (st && !S.data.stop && st.wx - S.worldX < tFront(S) + 30) { S.data.stop = true; S.target = 0; S.braking = true; }
      if (S.data.stop && S.speed < 5 && !S.data.coins) { S.data.coins = true; comic(S, 'Schnäppchen!', tFront(S) - 160, 110, '#5fd068', 48); SFX.coin(); }
      if (S.data.coins && Math.random() < 0.15) S.parts.push({ kind: 'coin', x: tFront(S) + rnd(-80, 40), y: GROUND - 60, vx: rnd(-10, 10), vy: -90, life: 0, max: 1.6, size: 11 });
    } },
  winter: { title: 'Wintereinbruch!', speed: 170, dur: 5.5, snow: true,
    at: [[1.2, S => comic(S, 'Brrr!', tFront(S) - 80, tTop(S) - 10, '#ffffff', 56)]] },
  // --- Szenen mit Fahrer-Gesicht
  gehalt: { kind: 'portrait', title: 'Lohnforderung', room: 'office', bubble: 'Ich will mehr Lohn!', mood: 'neutral', dur: 4.5,
    tick: S => { if (Math.random() < 0.08) S.parts.push({ kind: 'bill', x: rnd(560, 900), y: -20, vx: rnd(-20, 20), vy: rnd(50, 90), life: 0, max: 5, size: 1, rot: rnd(0, 6), vr: rnd(-2, 2) }); } },
  krank: { kind: 'portrait', title: 'Krank gemeldet', room: 'bed', bubble: 'Hatschiii!', mood: 'sick', dur: 4.5,
    at: [[0.6, () => SFX.sneeze()], [2.6, () => SFX.sneeze()]] },
  urlaub: { kind: 'portrait', title: 'Urlaubsantrag', room: 'beach', bubble: 'Ab an den Strand?', mood: 'cool', dur: 4.5 },
  geburtstag: { kind: 'portrait', title: 'Geburtstag!', room: 'party', bubble: 'Danke, Chef!', mood: 'party', dur: 4.5,
    at: [[0.2, S => { SFX.fanfare(); burst(S, 480, 60, 70, 'confetti', { a0: 0.2, a1: Math.PI - 0.2, v0: 60, v1: 260, l0: 3, l1: 4.5 }); }]] },
  lotto: { kind: 'portrait', title: 'Lottogewinn!', room: 'party', bubble: 'JACKPOT! Ich bin weg!', mood: 'party', dur: 4.5,
    at: [[0.2, S => { SFX.fanfare(); burst(S, 480, 60, 90, 'confetti', { a0: 0.2, a1: Math.PI - 0.2, v0: 60, v1: 300, l0: 3, l1: 4.5 }); }]],
    tick: S => { if (Math.random() < 0.06) S.parts.push({ kind: 'ball', x: rnd(560, 900), y: -20, vx: rnd(-40, 40), vy: 0, life: 0, max: 4, size: rnd(18, 26), color: pick(['#e8772e', '#2f7fd1', '#2f8a4a', '#f2b705', '#c0392b']), n: rint(1, 49) }); } },
};

// ---------- Ablauf einer Szene ----------
function stepScene(S, dt) {
  const def = S.def;
  S.t += dt;
  for (const [time, fn] of def.at || []) if (S.t >= time && !S.fired.has(time)) { S.fired.add(time); fn(S); }
  if (def.tick) def.tick(S, dt);
  S.speed += (S.target - S.speed) * Math.min(1, dt * (S.target < S.speed ? 1.6 : 1));
  if (S.speed < 1 && S.target === 0) S.speed = 0;
  S.worldX += S.speed * dt; S.dist += S.speed * dt;
  for (const p of S.props) if (p.v) p.wx += p.v * dt;
  if (S.truck) {
    S.truck.bounce = S.speed > 5 ? Math.sin(S.t * 18) * 0.8 : 0;
    if (S.truck.flat >= 0) S.truck.tilt = Math.min(0.012, S.truck.tilt + dt * 0.03);
    if (S.truck.smokeFront && Math.random() < 0.5) smoke(S, tFront(S) - 50, tTop(S) + 30, true);
  }
  if (S.snow && Math.random() < 0.9) for (let i = 0; i < 3; i++) S.parts.push({ kind: 'snow', x: rnd(0, SW + 100), y: -10, vx: -40 - S.speed * 0.3, vy: rnd(40, 90), life: 0, max: 6, size: rnd(1.5, 3.5) });
  S.flash = Math.max(0, S.flash - dt * 2.2);
  S.shake = Math.max(0, S.shake - dt);
  for (const p of S.parts) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'bit' || p.kind === 'box' || p.kind === 'star') p.vy += 600 * dt;
    if (p.kind === 'confetti') { p.vy += 140 * dt; p.vx *= 0.99; }
    if (p.kind === 'ball') { p.vy += 500 * dt; if (p.y > 330) { p.y = 330; p.vy *= -0.6; } }
    if (p.kind === 'box' && p.y > GROUND - 10) { p.y = GROUND - 10; p.vy = 0; p.vx = 0; }
    if (p.rot !== undefined) p.rot += (p.vr || 0) * dt;
    if (p.g) p.vy += p.g * dt;
  }
  S.parts = S.parts.filter(p => p.life < p.max && p.y < SH + 60);
  if (S.parts.length > 600) S.parts.splice(0, S.parts.length - 600);
}

function drawScene(c, S) {
  c.save();
  if (S.shake > 0) c.translate(rnd(-1, 1) * 10 * S.shake, rnd(-1, 1) * 6 * S.shake);
  if (S.def.kind === 'portrait') drawPortrait(c, S); else drawRoad(c, S);
  // Partikel
  for (const p of S.parts) drawPart(c, p, S);
  // Comic-Schrift
  for (const cm of S.comics) {
    const age = S.t - cm.t0; if (age > 2.2) continue;
    const sc = age < 0.15 ? age / 0.15 * 1.25 : age < 0.3 ? 1.25 - (age - 0.15) : 1.1;
    c.save(); c.translate(cm.x, cm.y); c.rotate(-0.08); c.scale(sc, sc);
    c.globalAlpha = age > 1.8 ? Math.max(0, 1 - (age - 1.8) / 0.4) : 1;
    c.font = `900 ${cm.size}px "Segoe UI Black", "Arial Black", sans-serif`; c.lineJoin = 'round';
    c.lineWidth = 8; c.strokeStyle = '#1b1b1b'; c.strokeText(cm.text, 0, 0); c.fillStyle = cm.color; c.fillText(cm.text, 0, 0);
    c.restore();
  }
  if (S.flash > 0) { c.fillStyle = `rgba(255,255,255,${S.flash})`; c.fillRect(0, 0, SW, SH); }
  c.restore();
}

function drawRoad(c, S) {
  const wx = S.worldX;
  // Himmel
  const g = c.createLinearGradient(0, 0, 0, 300);
  if (S.night) { g.addColorStop(0, '#0a1330'); g.addColorStop(1, '#2a3a63'); }
  else if (S.snow) { g.addColorStop(0, '#8fa1b3'); g.addColorStop(1, '#dbe3ea'); }
  else { g.addColorStop(0, '#4f9de6'); g.addColorStop(1, '#cfe8fb'); }
  c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  if (S.night) {
    c.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) { const x = (i * 137.5) % SW, y = (i * 61.3) % 200; c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(i + S.t * 2)); c.fillRect(x, y, 2, 2); }
    c.globalAlpha = 1; c.fillStyle = '#f5f0d0'; c.beginPath(); c.arc(820, 70, 30, 0, 7); c.fill();
    c.fillStyle = '#2a3a63'; c.beginPath(); c.arc(833, 62, 26, 0, 7); c.fill();
  } else if (!S.snow) {
    const sg = c.createRadialGradient(830, 70, 10, 830, 70, 90); sg.addColorStop(0, 'rgba(255,245,200,1)'); sg.addColorStop(0.3, 'rgba(255,230,150,.6)'); sg.addColorStop(1, 'rgba(255,230,150,0)');
    c.fillStyle = sg; c.fillRect(700, 0, 260, 180);
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 4; i++) { const x = ((i * 330 - wx * 0.04 + S.t * 8) % 1300 + 1300) % 1300 - 160, y = 50 + (i % 2) * 45; cloud(c, x, y, 1 + (i % 3) * 0.2); }
  }
  // Hügel
  hills(c, wx * 0.08, 235, 28, S.night ? '#1c2a44' : S.snow ? '#eef2f6' : '#9cc48a', 0.006);
  hills(c, wx * 0.18 + 400, 262, 22, S.night ? '#17233a' : S.snow ? '#e3e9ef' : '#7fb06c', 0.009);
  // Bäume
  const tw = 210, off = wx * 0.45;
  for (let i = Math.floor(off / tw) - 1; i < Math.floor(off / tw) + 7; i++) {
    const x = i * tw - off + ((i * 73) % 60), s = 0.8 + ((i * 37) % 10) / 20;
    tree(c, x, 286, s, S);
  }
  // Wiese, Leitplanke, Straße
  c.fillStyle = S.night ? '#1d2c22' : S.snow ? '#f4f7fa' : '#6aa357'; c.fillRect(0, 276, SW, 24);
  c.fillStyle = S.night ? '#2c3038' : '#4a4f57'; c.fillRect(0, 298, SW, 100);
  c.fillStyle = S.snow ? '#e9eef3' : '#9aa0a8'; c.fillRect(0, 298, SW, 4);
  c.fillStyle = '#e9edf1';
  const dash = 120, doff = wx % dash;
  for (let x = -doff; x < SW; x += dash) c.fillRect(x, 330, 60, 5);
  c.fillRect(0, 392, SW, 4);
  c.fillStyle = '#b8c0c8'; c.fillRect(0, 280, SW, 7);
  const poff = (wx * 0.95) % 90;
  c.fillStyle = '#7d858e'; for (let x = -poff; x < SW; x += 90) c.fillRect(x, 280, 6, 20);
  // Kulissen hinter dem LKW
  for (const p of S.props) drawProp(c, p, p.wx - S.worldX, S, true);
  // LKW
  if (S.truck) drawTruck(c, S);
  else { c.font = '80px serif'; c.fillText('🚛', 380, GROUND); }
  // Kulissen vor dem LKW
  for (const p of S.props) drawProp(c, p, p.wx - S.worldX, S, false);
  // Dieb
  if (S.data.thief) drawThief(c, S.data.thief, S);
  if (S.night) {
    c.fillStyle = 'rgba(8,14,40,.35)'; c.fillRect(0, 0, SW, SH);
    if (S.truck && S.speed > 0 && !S.data.lightOff) { const fx = tFront(S), fy = GROUND - 45; const hg = c.createRadialGradient(fx, fy, 5, fx + 120, fy, 160); hg.addColorStop(0, 'rgba(255,240,180,.6)'); hg.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = hg; c.fillRect(fx, fy - 120, 300, 200); }
  }
  if (S.def.over) { c.save(); S.def.over(c, S); c.restore(); }
}
function cloud(c, x, y, s) { c.beginPath(); c.arc(x, y, 22 * s, 0, 7); c.arc(x + 25 * s, y - 10 * s, 26 * s, 0, 7); c.arc(x + 52 * s, y, 20 * s, 0, 7); c.arc(x + 26 * s, y + 8 * s, 20 * s, 0, 7); c.fill(); }
function hills(c, off, base, amp, color, f) {
  c.fillStyle = color; c.beginPath(); c.moveTo(0, 300);
  for (let x = 0; x <= SW; x += 16) { const w = x + off; c.lineTo(x, base - amp * (0.6 * Math.sin(w * f) + 0.4 * Math.sin(w * f * 2.3 + 1))); }
  c.lineTo(SW, 300); c.closePath(); c.fill();
}
function tree(c, x, y, s, S) {
  c.fillStyle = S.night ? '#2a2018' : '#6b4a2b'; c.fillRect(x - 4 * s, y - 30 * s, 8 * s, 30 * s);
  c.fillStyle = S.night ? '#15281c' : S.snow ? '#5d7f68' : '#3f8a46';
  c.beginPath(); c.arc(x, y - 48 * s, 24 * s, 0, 7); c.arc(x - 15 * s, y - 36 * s, 17 * s, 0, 7); c.arc(x + 15 * s, y - 36 * s, 17 * s, 0, 7); c.fill();
  if (S.snow) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - 62 * s, 14 * s, Math.PI, 0); c.fill(); }
}
function glow(c, x, y, r, color) { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

// Lack-Layer einmal einfärben (Canvas) und merken
const paintCache = {};
function paintedCanvas(T) {
  if (!T.paintImg || !imgReady(T.paintImg)) return null;
  const key = T.tid + T.look.paint;
  if (paintCache[key]) return paintCache[key];
  const im = T.paintImg, cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const x = cv.getContext('2d');
  x.drawImage(im, 0, 0); x.globalAlpha = PAINT_GAIN - 1; x.globalCompositeOperation = 'lighter'; x.drawImage(im, 0, 0);
  x.globalAlpha = 1; x.globalCompositeOperation = 'multiply'; x.fillStyle = T.look.paint; x.fillRect(0, 0, cv.width, cv.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
  return (paintCache[key] = cv);
}
function logoImage(i, color) {
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200">${logoInner(i, color)}</svg>`);
  return loadImg(src);
}
function drawTruck(c, S) {
  const T = S.truck, a = T.a.side, k = T.k;
  const bx = T.x, by = T.y + T.bounce;
  c.save();
  // Schatten
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse((tFront(S) + tRear(S)) / 2, GROUND + 3, (tFront(S) - tRear(S)) / 2, 7, 0, 0, 7); c.fill();
  if (T.tilt) { const px = bx + a.x1 * k, py = by + a.groundY * k; c.translate(px, py); c.rotate(-T.tilt); c.translate(-px, -py); }
  if (imgReady(T.img)) c.drawImage(T.img, bx, by, a.w * k, a.h * k);
  const pc = paintedCanvas(T);
  if (pc) c.drawImage(pc, bx, by, a.w * k, a.h * k);
  if (imgReady(T.logoImg)) { const q = a.logo; c.save(); c.translate(bx, by); c.scale(k, k);
    c.transform((q[2] - q[0]) / 100, (q[3] - q[1]) / 100, (q[4] - q[0]) / 100, (q[5] - q[1]) / 100, q[0], q[1]); c.drawImage(T.logoImg, 0, 0, 100, 100); c.restore(); }
  if (T.hatBox && imgReady(T.hatImg)) { const h = T.hatBox; c.drawImage(T.hatImg, bx + h[0] * k, by + h[1] * k, h[2] * k, h[3] * k); }
  a.wheels.forEach((w, i) => {
    const wx = bx + w.x * k, wy = by + w.y * k, wr = w.r * k, flat = i === T.flat;
    c.save(); c.translate(wx, wy + (flat ? wr * 0.2 : 0)); if (flat) c.scale(1.08, 0.8);
    c.rotate(S.dist / wr * (flat ? 0.6 : 1));
    if (imgReady(T.wheel)) c.drawImage(T.wheel, -wr * 1.04, -wr * 1.04, wr * 2.08, wr * 2.08);
    else { c.fillStyle = '#222'; c.beginPath(); c.arc(0, 0, wr, 0, 7); c.fill(); }
    c.restore();
  });
  const blink = Math.floor(S.t * 3) % 2 === 0;
  const ly = by + (a.groundY - 110) * k;
  if (S.hazard && blink) { glow(c, tRear(S) + 4, ly, 26, 'rgba(255,170,30,.95)'); glow(c, tFront(S) - 4, by + (a.groundY - 125) * k, 26, 'rgba(255,170,30,.95)'); }
  if (S.braking && S.speed > 2) glow(c, tRear(S) + 4, ly - 8, 20, 'rgba(255,40,30,.9)');
  if (S.night && !S.data.lightOff) glow(c, tFront(S), by + (a.groundY - 125) * k, 22, 'rgba(255,250,210,.9)');
  c.restore();
}

function drawProp(c, p, x, S, back) {
  if (p.type === 'fx') { if (!!p.back === back) { c.save(); p.draw(c, x, S, p); c.restore(); } return; }   // eigene Requisiten aus filme.js
  const isBack = ['sign', 'blitzer', 'lamp', 'station'].includes(p.type);
  if (isBack !== back) return;
  if (x < -400 || x > SW + 400) return;
  c.save();
  switch (p.type) {
    case 'triangle':
      c.fillStyle = '#d92b2b'; c.beginPath(); c.moveTo(x, GROUND - 2); c.lineTo(x + 30, GROUND - 2); c.lineTo(x + 15, GROUND - 30); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 8, GROUND - 7); c.lineTo(x + 22, GROUND - 7); c.lineTo(x + 15, GROUND - 21); c.closePath(); c.fill();
      break;
    case 'cone':
      c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(x, GROUND); c.lineTo(x + 34, GROUND); c.lineTo(x + 17, GROUND - 46); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.fillRect(x + 9, GROUND - 26, 16, 7); c.fillStyle = '#333'; c.fillRect(x - 3, GROUND - 3, 40, 4);
      break;
    case 'barrier':
      c.fillStyle = '#444'; c.fillRect(x + 6, GROUND - 52, 5, 52); c.fillRect(x + 89, GROUND - 52, 5, 52);
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#d92b2b'; c.fillRect(x + i * 16.6, GROUND - 58, 16.6, 16); }
      glow(c, x + 10, GROUND - 66, 10, 'rgba(255,200,40,.9)');
      break;
    case 'sign':
      c.fillStyle = '#666'; c.fillRect(x + 56, 200, 7, 96);
      c.fillStyle = '#f2c200'; c.fillRect(x, 150, 120, 56); c.strokeStyle = '#222'; c.lineWidth = 3; c.strokeRect(x + 4, 154, 112, 48);
      c.fillStyle = '#111'; c.font = 'bold 17px Segoe UI'; c.textAlign = 'center'; c.fillText(p.text, x + 60, 185);
      break;
    case 'blitzer':
      c.fillStyle = '#555'; c.fillRect(x, 180, 10, 116);
      c.fillStyle = '#d9dde2'; c.fillRect(x - 18, 140, 46, 46); c.fillStyle = '#222'; c.beginPath(); c.arc(x + 5, 163, 11, 0, 7); c.fill();
      if (S.data.flashed && S.flash > 0.2) glow(c, x + 5, 163, 120, 'rgba(255,255,255,1)');
      break;
    case 'lamp':
      c.fillStyle = '#444'; c.fillRect(x, 120, 7, 178); c.fillRect(x, 120, 46, 6);
      glow(c, x + 44, 132, 90, 'rgba(255,220,140,.55)');
      c.fillStyle = 'rgba(255,220,140,.08)'; c.beginPath(); c.moveTo(x + 30, 130); c.lineTo(x + 60, 130); c.lineTo(x + 200, GROUND + 10); c.lineTo(x - 120, GROUND + 10); c.fill();
      break;
    case 'station':
      c.fillStyle = '#e9edf1'; c.fillRect(x - 40, 150, 330, 22); c.fillStyle = '#2f8a4a'; c.fillRect(x - 40, 168, 330, 8);
      c.fillStyle = '#9aa3ad'; c.fillRect(x - 20, 176, 10, 120); c.fillRect(x + 250, 176, 10, 120);
      c.fillStyle = '#2f8a4a'; c.fillRect(x + 80, 230, 44, 66); c.fillStyle = '#fff'; c.fillRect(x + 88, 240, 28, 18);
      c.fillStyle = '#333'; c.fillRect(x + 300, 120, 8, 176);
      c.fillStyle = '#1f3a5a'; c.fillRect(x + 270, 70, 70, 60); c.fillStyle = '#ffd43b'; c.font = 'bold 13px Segoe UI'; c.textAlign = 'center';
      c.fillText('DIESEL', x + 305, 92); c.font = 'bold 18px Segoe UI'; c.fillText((G.diesel * 0.85).toFixed(2).replace('.', ','), x + 305, 116);
      break;
    case 'car': drawCar(c, x, p.color, p.brake); break;
    case 'police': drawCar(c, x, '#e9edf1', false, true, S.t); break;
  }
  c.restore();
}
function drawCar(c, x, color, brake, police, t) {
  const y = GROUND;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + 85, y + 2, 85, 6, 0, 0, 7); c.fill();
  c.fillStyle = color; roundRect(c, x, y - 52, 170, 34, 10); c.fill();
  c.beginPath(); c.moveTo(x + 32, y - 50); c.lineTo(x + 52, y - 80); c.lineTo(x + 120, y - 80); c.lineTo(x + 145, y - 50); c.closePath(); c.fill();
  c.fillStyle = '#1b2a38'; c.beginPath(); c.moveTo(x + 44, y - 52); c.lineTo(x + 58, y - 74); c.lineTo(x + 84, y - 74); c.lineTo(x + 84, y - 52); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x + 90, y - 52); c.lineTo(x + 90, y - 74); c.lineTo(x + 116, y - 74); c.lineTo(x + 134, y - 52); c.closePath(); c.fill();
  if (police) {
    c.fillStyle = '#1f4fb4'; c.fillRect(x + 4, y - 36, 162, 9);
    c.fillStyle = '#fff'; c.font = 'bold 11px Segoe UI'; c.fillText('POLIZEI', x + 62, y - 23);
    const on = Math.floor(t * 6) % 2;
    c.fillStyle = '#333'; c.fillRect(x + 70, y - 88, 40, 8);
    glow(c, x + (on ? 76 : 104), y - 86, 30, 'rgba(60,120,255,1)');
  }
  for (const wx of [x + 36, x + 134]) { c.fillStyle = '#1d1e21'; c.beginPath(); c.arc(wx, y - 14, 15, 0, 7); c.fill(); c.fillStyle = '#b8bec6'; c.beginPath(); c.arc(wx, y - 14, 7, 0, 7); c.fill(); }
  c.fillStyle = brake ? '#ff2a1a' : '#8a1a14'; c.fillRect(x - 2, y - 46, 6, 10);
  if (brake) glow(c, x, y - 41, 18, 'rgba(255,40,30,.8)');
  c.fillStyle = '#fff6d8'; c.fillRect(x + 166, y - 46, 5, 8);
}
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawThief(c, th, S) {
  const x = th.x, y = GROUND, sw = Math.sin(th.walk || 0) * 10, dir = th.state === 'run' ? 1 : -1;
  c.save(); c.strokeStyle = '#111'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y - 40); c.lineTo(x + sw, y - 2); c.moveTo(x, y - 40); c.lineTo(x - sw, y - 2); c.stroke();
  c.fillStyle = '#1c1f26'; roundRect(c, x - 14, y - 82, 28, 46, 10); c.fill();
  c.beginPath(); c.arc(x, y - 92, 13, 0, 7); c.fill();
  c.fillStyle = '#e2b08b'; c.fillRect(x + (dir > 0 ? 2 : -10), y - 96, 8, 6);
  c.strokeStyle = '#1c1f26'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(x, y - 74); c.lineTo(x + dir * 18 + (th.state === 'cut' ? Math.sin(S.t * 20) * 6 : 0), y - (th.state === 'cut' ? 80 : 54)); c.stroke();
  if (S.data.slit) { c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(S.data.slit, tTop(S) + 40); c.lineTo(S.data.slit + 6, GROUND - 90); c.stroke(); }
  if (th.can !== undefined) { c.fillStyle = '#d92b2b'; roundRect(c, x + (th.state === 'tap' ? 14 : dir * 16) - 8, y - 46, 22, 30, 4); c.fill(); }
  else if (th.state === 'run') { c.fillStyle = '#a8743f'; c.fillRect(x + 10, y - 78, 26, 22); }
  c.restore();
}
function drawPart(c, p, S) {
  const k = p.life / p.max;
  c.save();
  switch (p.kind) {
    case 'smoke': c.globalAlpha = 0.55 * (1 - k); c.fillStyle = p.dark ? '#4a4a4a' : '#d9d9d9'; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + k * 2.2), 0, 7); c.fill(); break;
    case 'bit': c.fillStyle = p.color; c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); break;
    case 'box': c.fillStyle = p.color; c.strokeStyle = '#6d4a26'; c.lineWidth = 2; c.translate(p.x, p.y); c.rotate(p.rot * 0.2); c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); c.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size); break;
    case 'star': c.globalAlpha = 1 - k; c.fillStyle = p.color; c.translate(p.x, p.y); c.rotate(p.rot); star(c, p.size); break;
    case 'confetti': c.fillStyle = p.color; c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-4, -2, 8, 4 + Math.abs(Math.sin(p.rot * 3)) * 4); break;
    case 'coin': c.globalAlpha = 1 - k; c.fillStyle = '#f2c200'; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill(); c.fillStyle = '#8a6a00'; c.font = 'bold 13px Segoe UI'; c.textAlign = 'center'; c.fillText('€', p.x, p.y + 5); break;
    case 'snow': c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill(); break;
    case 'drop': c.fillStyle = '#c9a227'; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill(); break;
    case 'bill': c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#7fc97f'; c.fillRect(-22, -11, 44, 22); c.strokeStyle = '#3d7a3d'; c.strokeRect(-19, -8, 38, 16); c.fillStyle = '#2d5e2d'; c.font = 'bold 12px Segoe UI'; c.textAlign = 'center'; c.fillText('€', 0, 5); break;
    default: if (PART_DRAW[p.kind]) PART_DRAW[p.kind](c, p, k, S); break;
    case 'ball': c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, p.size * 0.55, 0, 7); c.fill(); c.fillStyle = '#222'; c.font = `bold ${p.size * 0.7}px Segoe UI`; c.textAlign = 'center'; c.fillText(p.n, p.x, p.y + p.size * 0.25); break;
  }
  c.restore();
}
const PART_DRAW = {};   // weitere Partikel (filme.js)
function star(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); }

function drawPortrait(c, S) {
  const room = S.def.room;
  const g = c.createLinearGradient(0, 0, 0, SH);
  if (S.def.bg) S.def.bg(c, S);
  else if (room === 'beach') {
    g.addColorStop(0, '#5fb4f0'); g.addColorStop(0.55, '#bfe6ff'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    glow(c, 160, 80, 110, 'rgba(255,230,120,1)'); c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(160, 80, 38, 0, 7); c.fill();
    c.fillStyle = '#2b8fd6'; c.fillRect(0, 230, SW, 60);
    c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 8; i++) c.fillRect(((i * 140 + S.t * 30) % (SW + 100)) - 50, 245 + (i % 3) * 14, 50, 3);
    c.fillStyle = '#f1d9a0'; c.fillRect(0, 285, SW, 120);
    c.fillStyle = '#8a5a2b'; c.save(); c.translate(820, 380); c.rotate(-0.12); c.fillRect(-8, -230, 16, 230); c.restore();
    c.fillStyle = '#2f8a46'; for (let i = 0; i < 6; i++) { c.save(); c.translate(795, 155); c.rotate(-2.6 + i * 0.55 + Math.sin(S.t * 2 + i) * 0.05); c.beginPath(); c.ellipse(55, 0, 60, 14, 0, 0, 7); c.fill(); c.restore(); }
  } else if (room === 'party') {
    g.addColorStop(0, '#4b2a6b'); g.addColorStop(1, '#8a4fb0'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    for (let i = 0; i < 12; i++) { c.fillStyle = ['#f2b705', '#e8772e', '#2f7fd1', '#2f8a4a', '#c0392b'][i % 5]; c.beginPath(); c.moveTo(i * 80, 10); c.lineTo(i * 80 + 40, 10); c.lineTo(i * 80 + 20, 50); c.fill(); }
    c.fillStyle = '#6b3d1f'; c.fillRect(0, 320, SW, 80);
    if (S.def.title.startsWith('Geb')) {
      c.fillStyle = '#f7d7e0'; c.fillRect(640, 250, 180, 70); c.fillStyle = '#e88aa8'; c.fillRect(640, 250, 180, 16);
      for (let i = 0; i < 5; i++) { const x = 660 + i * 35; c.fillStyle = '#fff'; c.fillRect(x, 222, 7, 28); glow(c, x + 3, 216 + Math.sin(S.t * 12 + i) * 2, 14, 'rgba(255,200,80,1)'); }
    }
  } else if (room === 'bed') {
    g.addColorStop(0, '#d6e4ef'); g.addColorStop(1, '#b9cbd9'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    c.fillStyle = '#fff'; c.fillRect(620, 60, 200, 140); c.strokeStyle = '#8aa'; c.lineWidth = 6; c.strokeRect(620, 60, 200, 140); c.beginPath(); c.moveTo(720, 60); c.lineTo(720, 200); c.stroke();
    c.fillStyle = '#7fa8d1'; c.fillRect(120, 300, 720, 100); c.fillStyle = '#f4f4f4'; c.fillRect(140, 285, 200, 40);
    c.fillStyle = '#e8e8e8'; c.fillRect(760, 250, 70, 50); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(780, 250); c.quadraticCurveTo(795, 225 + Math.sin(S.t * 3) * 3, 810, 250); c.fill();
  } else {
    g.addColorStop(0, '#efe6d6'); g.addColorStop(1, '#d8ccb6'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    c.fillStyle = '#9cc8ec'; c.fillRect(640, 50, 220, 150); c.strokeStyle = '#7a6a55'; c.lineWidth = 8; c.strokeRect(640, 50, 220, 150);
    c.fillStyle = '#8a6a48'; c.fillRect(80, 310, 800, 26); c.fillStyle = '#6d5238'; c.fillRect(100, 336, 20, 64); c.fillRect(840, 336, 20, 64);
    c.fillStyle = '#fff'; c.fillRect(560, 290, 80, 20); c.fillStyle = '#e8772e'; c.fillRect(680, 270, 26, 40);
  }
  // Fahrer
  const bob = Math.sin(S.t * 3) * 4, size = 250;
  if (imgReady(S.avatar)) c.drawImage(S.avatar, 210, 110 + bob, size, size);
  if (S.def.room === 'party') { c.fillStyle = '#2f7fd1'; c.beginPath(); c.moveTo(300, 150 + bob); c.lineTo(370, 150 + bob); c.lineTo(335, 70 + bob); c.closePath(); c.fill(); c.fillStyle = '#f2b705'; c.beginPath(); c.arc(335, 70 + bob, 9, 0, 7); c.fill(); }
  if (S.def.mood === 'sick') { c.strokeStyle = '#d0d0d0'; c.lineWidth = 6; c.beginPath(); c.moveTo(352, 278 + bob); c.lineTo(400, 300 + bob); c.stroke(); c.fillStyle = '#d92b2b'; c.beginPath(); c.arc(400, 300 + bob, 5, 0, 7); c.fill(); }
  if (S.def.fg) { c.save(); S.def.fg(c, S, bob); c.restore(); }
  // Sprechblase
  const txt = S.anim.bubble || S.def.bubble, appear = clamp((S.t - (S.def.bubbleAt || 0)) / 0.4, 0, 1);
  if (!txt || appear <= 0) return;
  c.save(); c.globalAlpha = appear; let fs = 30; c.font = 'bold 30px Segoe UI';
  while (c.measureText(txt).width > 400 && fs > 18) { fs -= 2; c.font = `bold ${fs}px Segoe UI`; }
  const tw = c.measureText(txt).width + 50, bx = 480, by = 70;
  c.fillStyle = '#fff'; c.strokeStyle = '#222'; c.lineWidth = 4; roundRect(c, bx, by, tw, 70, 22); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(bx + 30, by + 66); c.lineTo(bx - 20, by + 110); c.lineTo(bx + 60, by + 68); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(bx + 28, by + 62, 34, 8);
  c.fillStyle = '#222'; c.fillText(txt, bx + 25, by + 46); c.restore();
}

// Szene in ein Element einbauen und abspielen
function playScene(container, anim) {
  const def = SCENES[anim.k];
  if (!def) return false;
  container.innerHTML = '';
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; cv.className = 'scene';
  container.appendChild(cv);
  const c = cv.getContext('2d');
  const S = makeState(def, anim);
  if (def.setup) def.setup(S);
  const eng = def.kind === 'portrait' ? null : SFX.engine();
  let last = performance.now();
  const frame = now => {
    if (!cv.isConnected) { if (eng) eng.stop(); return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    stepScene(S, dt); drawScene(c, S);
    if (eng) eng.set(S.speed / 400);
    if (S.t < def.dur) requestAnimationFrame(frame);
    else if (eng) eng.stop();
  };
  requestAnimationFrame(frame);
  return true;
}
const sceneTitle = anim => (SCENES[anim.k] || {}).title || '';

// Tageswechsel: kurze Überblendung
function dayTransition(day) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'daytrans';
    el.innerHTML = `<div class="sun"></div><div class="dtext">${fmtDate(day, true)}</div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 1100);
    setTimeout(() => { el.remove(); res(); }, 1500);
  });
}

// Bilder schon beim Start laden, damit die Filmchen sofort vollständig sind
setTimeout(() => { loadImg(IMG_BASE + 'wheel.png' + IMG_Q); for (const tid of Object.keys(ART)) { loadImg(`${IMG_BASE}${tid}_side.png${IMG_Q}`); loadImg(sheetUrl(tid)); if (ART[tid].paint) { loadImg(`${IMG_BASE}${tid}_paint.png${IMG_Q}`); loadImg(`${IMG_BASE}${tid}_side_paint.png${IMG_Q}`); } } }, 300);
