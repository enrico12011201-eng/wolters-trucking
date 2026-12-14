'use strict';
// =====================================================================
//  Wolters Trucking – LKW-Schmuck: süße Mützen fürs Dach, Kulleraugen auf
//  den Scheinwerfern, ein Lächeln am Kühlergrill und ein Kuscheltier hinter
//  der Scheibe. Alles echte 3D-Modelle aus Blender (blender/deko.py), für jeden
//  LKW-Typ und jedes Drehbild als eigene Bildebene gerendert (img/trucks/deco).
// =====================================================================

const DECO = {
  hut: { title: 'Fürs Dach', items: [['Nichts', 0], ['Weihnachtsmütze', 180], ['Bommelmütze', 150], ['Partyhütchen', 120], ['Krone', 250],
    ['Hasenohren', 160], ['Rentiergeweih', 170], ['Blumenkranz', 140], ['Riesenschleife', 130]] },
  augen: { title: 'Scheinwerfer', items: [['Nichts', 0], ['Kulleraugen', 90], ['Wimpern', 110], ['Verliebt', 120], ['Fröhlich', 90]] },
  mund: { title: 'Kühlergrill', items: [['Nichts', 0], ['Lächeln', 80], ['Schnurrbart', 100], ['Zunge raus', 90], ['Breites Grinsen', 110]] },
  freund: { title: 'Hinter der Scheibe', items: [['Niemand', 0], ['Teddybär', 60], ['Wackeldackel', 70], ['Plüschherz', 50], ['Quietscheente', 60]] },
};
const DECO_KEYS = ['hut', 'augen', 'mund', 'freund'];
const DECO_ORDER = ['freund', 'mund', 'augen', 'hut'];   // Zeichenreihenfolge (Kuscheltier sitzt hinter der Scheibe)
const decoItem = (k, i) => (DECO[k].items[i] || DECO[k].items[0]);
const hasDeco = d => d && DECO_KEYS.some(k => d[k] > 0);
const decoCode = d => hasDeco(d) ? DECO_KEYS.map(k => d[k] || 0).join('.') : '';
const decoParse = s => { if (!s) return null; const v = String(s).split('.').map(Number); return Object.fromEntries(DECO_KEYS.map((k, i) => [k, v[i] || 0])); };
const decoImg = name => `${IMG_BASE}deco/${name}.png${typeof IMG_Q !== 'undefined' ? IMG_Q : ''}`;

// Schmuck über einem Drehbild: in Blender gerenderte Ebenen (verdeckt richtig, Licht und Schatten passen)
function decoSvg(a, f, d, tid) {
  if (!a.dimg || !hasDeco(d)) return '';
  const c = f % a.cols, r = Math.floor(f / a.cols), rows = Math.ceil(a.frames / a.cols);
  return DECO_ORDER.map(k => {
    const key = k + d[k], b = d[k] > 0 && a.dimg[key];
    if (!b) return '';
    const [bx, by, bw, bh] = b;
    return `<svg x="${bx}" y="${by}" width="${bw}" height="${bh}" viewBox="${c * bw} ${r * bh} ${bw} ${bh}"><image href="${decoImg(tid + '_' + key)}" width="${a.cols * bw}" height="${rows * bh}"/></svg>`;
  }).join('');
}
// Seitenansicht (nur das Dach)
function decoSideSvg(a, d, tid) {
  const b = d && d.hut && a.dside && a.dside['hut' + d.hut]; if (!b) return '';
  return `<image href="${decoImg(tid + '_hut' + d.hut + '_s')}" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/>`;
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
  const chip = (k, i) => { const [n, price] = decoItem(k, i);
    return `<button class="chip ${D[k] === i ? 'on' : ''}" data-k="${k}" data-v="${i}">${i ? `<img class="mini" src="${decoImg('i_' + k + i)}" alt="">` : '<span class="mini none">–</span>'}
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
