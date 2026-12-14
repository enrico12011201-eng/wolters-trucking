'use strict';
// =====================================================================
//  Wolters Trucking – LKW-Schmuck: süße Mützen fürs Dach, Kulleraugen auf
//  den Scheinwerfern, ein Lächeln am Kühlergrill und ein Kuscheltier hinter
//  der Scheibe. Die Ankerpunkte pro Drehbild kommen aus Blender (manifest).
//  Alle Maße in Metern, Ursprung = Ankerpunkt, y nach unten.
// =====================================================================

const DECO = {
  hut: { title: 'Fürs Dach', items: [
    ['Nichts', 0, ''],
    ['Weihnachtsmütze', 180, `<path d="M-1.05 -.12 Q-.9 -1.3 .15 -1.75 Q1.05 -1.95 1.4 -1.05 Q1.05 -1.25 .75 -1.2 Q.75 -.6 1.05 -.12Z" fill="#d1243a"/>
      <path d="M-.95 -1.05 Q-.2 -1.5 .15 -1.75" stroke="#ff5a6e" stroke-width=".08" fill="none" opacity=".7"/>
      <rect x="-1.2" y="-.32" width="2.4" height=".42" rx=".21" fill="#fff"/><circle cx="1.42" cy="-1.02" r=".3" fill="#fff"/>`],
    ['Bommelmütze', 150, `<path d="M-1.05 -.15 Q-1.1 -1.35 0 -1.4 Q1.1 -1.35 1.05 -.15Z" fill="#2f7fd1"/>
      <path d="M-1.07 -.55 Q0 -.68 1.07 -.55 M-1.02 -.9 Q0 -1.03 1.02 -.9" stroke="#fff" stroke-width=".16" fill="none"/>
      <rect x="-1.15" y="-.36" width="2.3" height=".4" rx=".12" fill="#1f5ea8"/><circle cx="0" cy="-1.55" r=".33" fill="#f2b705"/>`],
    ['Partyhütchen', 120, `<path d="M-.75 0 L0 -1.9 L.75 0Z" fill="#9b4dca"/><circle cx="-.25" cy="-.55" r=".11" fill="#f2b705"/><circle cx=".25" cy="-.95" r=".11" fill="#2fbf71"/><circle cx="-.08" cy="-1.35" r=".1" fill="#ff6fa8"/>
      <path d="M0 -1.9 l-.25 -.3 M0 -1.9 l.05 -.38 M0 -1.9 l.3 -.25" stroke="#f2b705" stroke-width=".09" stroke-linecap="round"/><path d="M-.75 0 L.75 0" stroke="#7a2fa8" stroke-width=".1"/>`],
    ['Krone', 250, `<path d="M-1 0 L-1.05 -1.05 L-.5 -.55 L0 -1.35 L.5 -.55 L1.05 -1.05 L1 0Z" fill="#f2c200" stroke="#b08a00" stroke-width=".07"/>
      <circle cx="0" cy="-.3" r=".15" fill="#d1243a"/><circle cx="-.55" cy="-.25" r=".1" fill="#2f7fd1"/><circle cx=".55" cy="-.25" r=".1" fill="#2f8a4a"/>
      <circle cx="-1.05" cy="-1.08" r=".1" fill="#fff6c0"/><circle cx="0" cy="-1.38" r=".1" fill="#fff6c0"/><circle cx="1.05" cy="-1.08" r=".1" fill="#fff6c0"/>`],
    ['Hasenohren', 160, `<path d="M-.55 0 Q-1.1 -1.4 -.6 -2.2 Q-.2 -1.5 -.15 0Z" fill="#f4f1ec" stroke="#c9bfa6" stroke-width=".05"/><path d="M-.45 -.2 Q-.8 -1.3 -.58 -1.9 Q-.35 -1.4 -.28 -.2Z" fill="#f7b6c8"/>
      <path d="M.55 0 Q1.1 -1.4 .6 -2.2 Q.2 -1.5 .15 0Z" fill="#f4f1ec" stroke="#c9bfa6" stroke-width=".05"/><path d="M.45 -.2 Q.8 -1.3 .58 -1.9 Q.35 -1.4 .28 -.2Z" fill="#f7b6c8"/>
      <rect x="-.85" y="-.14" width="1.7" height=".2" rx=".1" fill="#ff8fb3"/>`],
    ['Rentiergeweih', 170, `<g stroke="#8a5a2b" stroke-width=".16" stroke-linecap="round" fill="none"><path d="M-.5 0 Q-.7 -.9 -1.2 -1.5 M-.8 -.85 L-1.35 -.95 M-1 -1.25 L-.85 -1.7"/>
      <path d="M.5 0 Q.7 -.9 1.2 -1.5 M.8 -.85 L1.35 -.95 M1 -1.25 L.85 -1.7"/></g><rect x="-.8" y="-.14" width="1.6" height=".2" rx=".1" fill="#5a3a1b"/>`],
    ['Blumenkranz', 140, `<path d="M-1.1 -.1 Q0 -.45 1.1 -.1" stroke="#2f8a4a" stroke-width=".18" fill="none"/>
      ${[[-1, '#ff6fa8'], [-.6, '#f2b705'], [-.2, '#fff'], [.2, '#ff6fa8'], [.6, '#9b4dca'], [1, '#f2b705']].map(([x, c]) => `<g transform="translate(${x} ${-.18 - (1 - x * x) * .17})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(Math.cos(a / 57.3) * .13).toFixed(2)}" cy="${(Math.sin(a / 57.3) * .13).toFixed(2)}" r=".12" fill="${c}"/>`).join('')}<circle r=".08" fill="#f2c200"/></g>`).join('')}`],
    ['Riesenschleife', 130, `<path d="M0 -.35 L-1.1 -1.1 L-1.1 .35Z M0 -.35 L1.1 -1.1 L1.1 .35Z" fill="#ff5a8a" stroke="#c23a68" stroke-width=".06"/><circle cx="0" cy="-.35" r=".25" fill="#e0457a"/>`],
  ] },
  augen: { title: 'Scheinwerfer', items: [
    ['Nichts', 0, ''],
    ['Kulleraugen', 90, `<ellipse rx=".3" ry=".34" fill="#fff" stroke="#222" stroke-width=".05"/><circle cx=".04" cy=".05" r=".17" fill="#222"/><circle cx=".1" cy="-.03" r=".06" fill="#fff"/>`],
    ['Wimpern', 110, `<ellipse rx=".3" ry=".34" fill="#fff" stroke="#222" stroke-width=".05"/><circle cx=".03" cy=".06" r=".17" fill="#3a6fb5"/><circle cx=".03" cy=".06" r=".08" fill="#111"/><circle cx=".09" cy="-.01" r=".05" fill="#fff"/>
      <path d="M-.28 -.22 l-.14 -.16 M-.12 -.33 l-.06 -.2 M.08 -.34 l.04 -.2 M.24 -.25 l.14 -.15" stroke="#222" stroke-width=".06" stroke-linecap="round"/>`],
    ['Verliebt', 120, `<path d="M0 .3 L-.32 -.02 Q-.42 -.3 -.18 -.33 Q-.04 -.33 0 -.18 Q.04 -.33 .18 -.33 Q.42 -.3 .32 -.02Z" fill="#e0245e" stroke="#9b1340" stroke-width=".04"/>`],
    ['Fröhlich', 90, `<path d="M-.28 .1 Q0 -.28 .28 .1" stroke="#222" stroke-width=".1" fill="none" stroke-linecap="round"/>`],
  ] },
  mund: { title: 'Kühlergrill', items: [
    ['Nichts', 0, ''],
    ['Lächeln', 80, `<path d="M-.7 -.1 Q0 .55 .7 -.1" stroke="#fff" stroke-width=".3" fill="none" stroke-linecap="round"/><path d="M-.7 -.1 Q0 .55 .7 -.1" stroke="#222" stroke-width=".14" fill="none" stroke-linecap="round"/>`],
    ['Schnurrbart', 100, `<path d="M0 -.05 Q-.35 -.3 -.75 -.05 Q-.95 .05 -1 -.15 Q-.9 .25 -.5 .15 Q-.2 .1 0 .05 Q.2 .1 .5 .15 Q.9 .25 1 -.15 Q.95 .05 .75 -.05 Q.35 -.3 0 -.05Z" fill="#3b2414" stroke="#fff" stroke-width=".14" paint-order="stroke"/>`],
    ['Zunge raus', 90, `<path d="M-.6 -.1 Q0 .4 .6 -.1" stroke="#fff" stroke-width=".28" fill="none" stroke-linecap="round"/><path d="M-.6 -.1 Q0 .4 .6 -.1" stroke="#222" stroke-width=".13" fill="none" stroke-linecap="round"/><path d="M-.18 .1 Q-.2 .5 0 .5 Q.2 .5 .18 .1Z" fill="#ff7a8a" stroke="#c2485a" stroke-width=".04"/>`],
    ['Breites Grinsen', 110, `<path d="M-.75 -.15 Q0 .6 .75 -.15Z" fill="#5a1f1f" stroke="#fff" stroke-width=".14" paint-order="stroke" stroke-linejoin="round"/><path d="M-.65 -.1 L.65 -.1 L.55 .07 L-.55 .07Z" fill="#fff"/>`],
  ] },
  freund: { title: 'Hinter der Scheibe', items: [
    ['Niemand', 0, ''],
    ['Teddybär', 60, `<circle cx="-.24" cy="-.3" r=".13" fill="#a0683a"/><circle cx=".24" cy="-.3" r=".13" fill="#a0683a"/><circle r=".3" fill="#b97a45"/><ellipse cy=".1" rx=".14" ry=".1" fill="#e8c9a0"/>
      <circle cx="-.1" cy="-.06" r=".04" fill="#222"/><circle cx=".1" cy="-.06" r=".04" fill="#222"/><circle cy=".07" r=".035" fill="#222"/>`],
    ['Wackeldackel', 70, `<ellipse cx="-.28" cy="-.02" rx=".1" ry=".24" fill="#6b3f1d"/><ellipse cx=".28" cy="-.02" rx=".1" ry=".24" fill="#6b3f1d"/><ellipse rx=".26" ry=".3" fill="#9a5f2e"/>
      <ellipse cy=".14" rx=".12" ry=".09" fill="#5a3418"/><circle cx="-.09" cy="-.06" r=".04" fill="#222"/><circle cx=".09" cy="-.06" r=".04" fill="#222"/>`],
    ['Plüschherz', 50, `<path d="M0 .3 L-.3 0 Q-.42 -.28 -.17 -.32 Q-.04 -.32 0 -.17 Q.04 -.32 .17 -.32 Q.42 -.28 .3 0Z" fill="#ff5a8a" stroke="#c23a68" stroke-width=".04"/>`],
    ['Quietscheente', 60, `<ellipse cy=".1" rx=".32" ry=".2" fill="#f2c200"/><circle cx=".12" cy="-.15" r=".17" fill="#f2c200"/><path d="M.27 -.15 L.42 -.1 L.27 -.06Z" fill="#e8772e"/><circle cx=".15" cy="-.2" r=".035" fill="#222"/>`],
  ] },
};
const DECO_KEYS = ['hut', 'augen', 'mund', 'freund'];
const decoItem = (k, i) => (DECO[k].items[i] || DECO[k].items[0]);
const hasDeco = d => d && DECO_KEYS.some(k => d[k] > 0);
const decoCode = d => hasDeco(d) ? DECO_KEYS.map(k => d[k] || 0).join('.') : '';
const decoParse = s => { if (!s) return null; const v = String(s).split('.').map(Number); return Object.fromEntries(DECO_KEYS.map((k, i) => [k, v[i] || 0])); };

// Schmuck über einem Drehbild
function decoSvg(a, f, d) {
  const A = a.deco && a.deco[f]; if (!A || !hasDeco(d)) return '';
  const s = A.h[2], g = (pt, svg, sc = 1, dy = 0) => svg ? `<g transform="translate(${pt[0]} ${pt[1] + dy * s}) scale(${(s * sc).toFixed(2)})">${svg}</g>` : '';
  let out = '';
  if (A.w && d.freund) out += g(A.w, decoItem('freund', d.freund)[2], 1, 0.35);
  if (A.g && d.mund) out += g(A.g, decoItem('mund', d.mund)[2]);
  if (A.e && d.augen) out += A.e.map(pt => g(pt, decoItem('augen', d.augen)[2], 0.9)).join('');
  if (d.hut) out += g(A.h, decoItem('hut', d.hut)[2], 1, 0.08);
  return out;
}
// Seitenansicht (nur das Dach)
function decoSideSvg(a, d) {
  const h = a.side && a.side.hat; if (!h || !d || !d.hut) return '';
  return `<g transform="translate(${h[0]} ${h[1] + 8}) scale(${h[2]})">${decoItem('hut', d.hut)[2]}</g>`;
}

// ---------- Schmück-Fenster ----------
function openDeco(p, t) {
  const cur = { hut: 0, augen: 0, mund: 0, freund: 0, ...(t.deco || {}) }, D = { ...cur };
  const look = () => ({ ...truckLook(p, t), deco: D });
  const cost = () => DECO_KEYS.reduce((s, k) => s + (D[k] !== cur[k] && D[k] > 0 ? decoItem(k, D[k])[1] : 0), 0);
  const back = showModal({ title: `🎀 ${esc(t.name)} schmücken`, wide: true, body: '<div class="deco"></div>',
    buttons: [{ label: 'Abbrechen' }, { label: '✔ Anbringen', cls: 'primary', act: () => {
      const c = cost();
      if (c > p.cash) { toast('Dafür reicht das Geld nicht.'); return; }
      if (c > 0) pay(p, 'other', c);
      t.deco = hasDeco(D) ? { ...D } : null;
      const d = driverOf(p, t);
      if (c > 0 && d) d.mood = clamp(d.mood + 5, 0, 100);
      logNow(p, `🎀 ${t.name} wurde geschmückt${c ? ` (${eur(c)})` : ''}.`, 'info');
      save(); render(); say(pick(['Wie süß!', 'Der schönste LKW auf der Autobahn!', 'Da werden die Kollegen staunen!']));
    } }] });
  const root = back.querySelector('.deco'), okBtn = [...back.querySelectorAll('button')].find(b => b.textContent.includes('Anbringen'));
  const chip = (k, i) => { const [n, price, svg] = decoItem(k, i), sc = k === 'hut' ? 22 : k === 'mund' ? 34 : 60, oy = k === 'hut' ? 46 : 30;
    return `<button class="chip ${D[k] === i ? 'on' : ''}" data-k="${k}" data-v="${i}"><svg viewBox="0 0 80 60" class="mini">${svg ? `<g transform="translate(40 ${oy}) scale(${sc})">${svg}</g>` : '<text x="40" y="38" text-anchor="middle" font-size="22">–</text>'}</svg>
      <small>${n}${price && D[k] !== i && cur[k] !== i ? `<br>${eur(price)}` : cur[k] === i && i ? '<br>✔ dran' : ''}</small></button>`; };
  function draw() {
    const a = ART[t.type], c = cost();
    root.innerHTML = `<div class="deco-prev"><div class="tthumb big">${truckFrameSvg(t.type, a.thumb, look())}</div>
        <p class="muted small">Reine Verschönerung – ${driverOf(p, t) ? 'aber der Fahrer freut sich!' : 'sieht einfach gut aus!'}</p></div>
      <div class="copts">${DECO_KEYS.map(k => `<div class="crow"><h4>${DECO[k].title}</h4><div class="chips">${DECO[k].items.map((_, i) => chip(k, i)).join('')}</div></div>`).join('')}</div>`;
    if (okBtn) okBtn.textContent = c ? `✔ Anbringen (${eur(c)})` : '✔ Übernehmen';
  }
  root.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; D[b.dataset.k] = Number(b.dataset.v); const sc = root.querySelector('.copts').scrollTop; draw(); root.querySelector('.copts').scrollTop = sc; });
  draw();
}

Object.assign(ACTIONS, {
  decorate(arg) { const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (t) openDeco(p, t); },
});
