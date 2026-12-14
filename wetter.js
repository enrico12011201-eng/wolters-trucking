'use strict';
// =====================================================================
//  Wolters Trucking – Wetter & Verkehr: Kasten in der Zeitung (heute und
//  morgen mit kleiner Deutschlandkarte), Ebene auf der großen Karte und
//  der Knopf „Heute Pause machen“ für LKWs unterwegs.
// =====================================================================

const WX_COL = { regen: '#3d7dd8', gewitter: '#6a4fb0', baustelle: '#e8772e', ferien: '#d9534f', nebel: '#8c96a0', glaette: '#46b6e0', schnee: '#9fc4e8', sturm: '#5b7a8c' };
const wxR = z => z.r / 1.11;     // km → Kartenpunkte

// Noch zu fahrende Strecken der eigenen LKWs
function wxOwnRoutes(p) {
  let s = '';
  for (const t of p.trucks) {
    if (t.status !== 'unterwegs' || !t.job) continue;
    const job = t.job;
    for (let i = job.leg; i < job.legs.length; i++) {
      const pts = legPts(job.legs[i]), f = i === job.leg ? clamp(job.legs[i].done / job.legs[i].km, 0, 1) : 0;
      s += `<polyline points="${ptsAttr(subPoly(pts, f, 1))}" fill="none" stroke="${p.color}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>`;
    }
    const [x, y] = subPolyPoint(legPts(job.legs[job.leg]), clamp(job.legs[job.leg].done / job.legs[job.leg].km, 0, 1));
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="${p.color}" stroke="#fff" stroke-width="4"/>`;
  }
  return s;
}
function wxZoneSvg(z, k = 1) {
  const [x, y] = cityPos(z.city), W = WX[z.k], c = WX_COL[z.k];
  return `<g class="wxz"><circle cx="${x}" cy="${y}" r="${wxR(z)}" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="${4 * k}" stroke-dasharray="${12 * k} ${7 * k}"/>
    <text x="${x}" y="${y + 18 * k}" text-anchor="middle" style="font-size:${50 * k}px">${W.icon}</text><title>${W.name} rund um ${CITY[z.city].name}</title></g>`;
}
// Kleine Karte für die Zeitung
function wxMiniMap(p, day) {
  const zones = wxZones(day);
  const cities = CITIES.filter(c => !c.k).map(c => { const [x, y] = cityPos(c.id); return `<circle cx="${x}" cy="${y}" r="5" fill="#444"/>`; }).join('');
  const names = zones.map(z => { const [x, y] = cityPos(z.city); return `<text x="${clamp(x, 95, 515)}" y="${y + wxR(z) + 30}" text-anchor="middle" class="wxname">${CITY[z.city].name}</text>`; }).join('');
  const [hx, hy] = cityPos(p.hq);
  return `<svg viewBox="0 0 610 800" class="wxmap" xmlns="http://www.w3.org/2000/svg">
    <polygon points="${projPts(GERMANY_OUTLINE)}" fill="#f3efe2" stroke="#222" stroke-width="4"/>
    <g opacity=".35" stroke="#555" stroke-width="3">${AUTOBAHN_NET.map(([a, b]) => { const [x1, y1] = cityPos(a), [x2, y2] = cityPos(b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join('')}</g>
    ${cities}${wxOwnRoutes(p)}${zones.map(z => wxZoneSvg(z)).join('')}${names}
    <text x="${hx}" y="${hy + 14}" text-anchor="middle" style="font-size:40px">★</text>
  </svg>`;
}
function wxList(day) {
  const zones = wxZones(day);
  if (!zones.length) return '<p class="wxfree">☀️ Freie Fahrt – keine Behinderungen gemeldet.</p>';
  return `<ul class="wxlist">${zones.map(z => `<li><span class="wxic">${WX[z.k].icon}</span><span><b>${WX[z.k].name}</b><br>rund um ${CITY[z.city].name} (ca. ${z.r} km)</span></li>`).join('')}</ul>`;
}
// Der Kasten in der Zeitung
function wxPaper(p) {
  const d = G.day, day = (n, lab) => `<div class="wxday"><div class="wxlab">${lab} · ${fmtDate(n)}</div>${wxMiniMap(p, n)}${wxList(n)}</div>`;
  return `<div class="pwetter"><div class="pwx-head">🌦️ Wetter &amp; Verkehr auf Deutschlands Straßen</div>
    <p class="pwx-tip">Ihre LKWs sind als farbige Linien eingezeichnet. Fährt ein LKW durch ein Gebiet, drohen Verspätung und Schäden –
      unter „Fuhrpark“ kann er einen Tag <b>Pause machen</b>.</p>
    <div class="wxdays">${day(d, 'Heute')}${day(d + 1, 'Morgen')}</div></div>`;
}

// Ebene auf der großen Karte
function wxMapLayer(k) {
  if (UI.mapWx === -1) return '';
  return `<g class="wxlayer">${wxZones(G.day + (UI.mapWx || 0)).map(z => wxZoneSvg(z, Math.max(k, 0.45))).join('')}</g>`;
}
function wxMapButtons() {
  const m = UI.mapWx || 0, b = (v, l) => `<button class="small ${m === v ? 'primary' : 'ghost'}" data-act="mapWx" data-arg="${v}">${l}</button>`;
  return `<span class="wxbtns">🌦️ Wetter: ${b(0, 'heute')}${b(1, 'morgen')}${b(-1, 'aus')}</span>`;
}

Object.assign(ACTIONS, {
  mapWx(arg) { UI.mapWx = Number(arg); render(); },
  holdTruck(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (!t || t.status !== 'unterwegs') return;
    if (t.hold === G.day) { t.hold = null; t.waitDays = Math.max(0, (t.waitDays || 0) - 1); toast(`${t.name} fährt heute doch weiter.`); }
    else { t.hold = G.day; t.waitDays = (t.waitDays || 0) + 1; toast(`${t.name} macht heute Pause.`); say('Lieber einmal abwarten!'); }
    save(); render();
  },
});
