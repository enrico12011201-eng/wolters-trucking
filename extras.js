'use strict';
// =====================================================================
//  Wolters Trucking – Extras: Zeitungs-Wurf, Rückgängig, Pokale, Statistik,
//  Telefon, Kalender, Firmen-Ausbau, Gebrauchte LKWs
// =====================================================================

// ---------- Die Zeitung wird geworfen ----------
function throwPaper(onOpen) {
  const back = document.createElement('div');
  back.className = 'paperthrow';
  back.innerHTML = `<div class="roll-shadow"></div>
    <div class="roll"><div class="roll-body"><span>Der Brummi-Bote</span></div><i class="band"></i><i class="band b2"></i><div class="roll-end"></div></div>
    <div class="roll-hint">📰 Die Zeitung ist da!</div>`;
  modalRoot.appendChild(back);
  setTimeout(() => back.classList.add('landed'), 820);
  // öffnet sich von selbst, kurz nach der Landung
  setTimeout(() => { back.classList.add('opening'); setTimeout(() => { back.remove(); onOpen(); }, 650); }, 1900);
}

// ---------- Rückgängig (alle anderen Spieler müssen zustimmen) ----------
const UNDO = { stack: [], last: null, key: null };
const undoKey = () => G ? `${G.day}|${G.cur}` : null;
function undoTrack() {
  if (!G) { UNDO.stack = []; UNDO.last = null; UNDO.key = null; return; }
  const snap = JSON.stringify(G), key = undoKey();
  if (key !== UNDO.key) { UNDO.key = key; UNDO.stack = []; UNDO.last = snap; UNDO.top = topOf(); }
  else if (snap !== UNDO.last) {
    const p = curP(), top = p.log[0], topTxt = top ? top.day + top.text : '';
    const prev = JSON.parse(UNDO.last), pp = prev.players[prev.cur];
    UNDO.stack.push({ snap: UNDO.last, label: topTxt !== UNDO.top && top && top.day === G.day ? top.text : '', cash: pp ? pp.cash : null });
    UNDO.top = topTxt;
    if (UNDO.stack.length > 15) UNDO.stack.shift();
    UNDO.last = snap;
  }
  const b = document.querySelector('[data-act=undo]');
  if (b) { b.disabled = !UNDO.stack.length; b.title = UNDO.stack.length ? 'Letzten Schritt zurücknehmen' : 'Heute gibt es noch nichts zurückzunehmen'; }
}
const topOf = () => { const t = G && curP().log[0]; return t ? t.day + t.text : ''; };
{ const baseRender = render; render = function () { baseRender(); undoTrack(); }; }
// erst nach Zeitung und Entscheidungen am Morgen beginnt der „Rückgängig-Zeitraum“
{ const baseAfter = afterTurnStart; afterTurnStart = function () { if (G) { UNDO.key = undoKey(); UNDO.stack = []; UNDO.last = JSON.stringify(G); UNDO.top = topOf(); undoTrack(); } baseAfter(); }; }
function doUndo() {
  const e = UNDO.stack.pop(); if (!e) return;
  G = JSON.parse(e.snap); UNDO.last = e.snap; UNDO.key = undoKey();
  save(); closeAllModals(); render(); toast('↩️ Letzter Schritt wurde zurückgenommen.');
}
ACTIONS.undo = () => {
  const e = UNDO.stack[UNDO.stack.length - 1]; if (!e) { toast('Heute gibt es noch nichts zurückzunehmen.'); return; }
  const p = curP(), others = activePlayers().filter(q => q !== p);
  const what = (e.label ? `„${esc(e.label)}“` : 'den letzten Schritt') + (e.cash !== null && Math.round(e.cash) !== Math.round(p.cash) ? ` <span class="muted">(Kontostand danach wieder ${eur(e.cash)})</span>` : '');
  if (!others.length) {
    showModal({ title: '↩️ Rückgängig machen?', body: `<p class="big2">Möchten Sie ${what} zurücknehmen?</p>`,
      buttons: [{ label: '↩️ Ja, zurücknehmen', cls: 'primary', act: doUndo }, { label: 'Nein' }] });
    return;
  }
  const votes = {};
  const m = showModal({ title: '↩️ Rückgängig – alle müssen zustimmen', wide: true,
    body: `<p class="big2"><b>${esc(p.name)}</b> möchte ${what} zurücknehmen.</p>
      <p class="muted">Damit niemand schummelt, müssen <b>alle anderen Spieler</b> zustimmen. Bitte jeden Mitspieler selbst klicken lassen.</p>
      <div class="votes">${others.map(q => `<div class="vote" data-pid="${q.id}"><div class="vfig">${playerSvg(lookOf(q), 80)}</div><b>${esc(q.name)}</b>
        <div class="row nowrap"><button class="good small" data-v="1">✔ Einverstanden</button><button class="bad small" data-v="0">✘ Nein</button></div><span class="vres"></span></div>`).join('')}</div>`,
    buttons: [{ label: 'Abbrechen' }] });
  m.querySelectorAll('.vote button').forEach(btn => btn.addEventListener('click', ev => {
    ev.stopPropagation();
    const box = btn.closest('.vote'), q = pById(Number(box.dataset.pid)), yes = btn.dataset.v === '1';
    if (!yes) { m.remove(); showModal({ title: '✘ Abgelehnt', body: `<p class="big2">${esc(q.name)} ist dagegen. Der Schritt bleibt, wie er ist.</p>` }); say('Schade!'); return; }
    votes[q.id] = true; box.classList.add('yes'); box.querySelector('.vres').textContent = '✔ stimmt zu'; box.querySelectorAll('button').forEach(b => b.disabled = true);
    if (others.every(o => votes[o.id])) setTimeout(() => { m.remove(); doUndo(); }, 500);
  }));
};

// ---------- Pokale ----------
function awardsModal(p = curP()) {
  const got = p.awards || {};
  const n = Object.keys(got).length;
  showModal({ title: `🏆 Pokalvitrine von ${esc(p.name)}`, wide: true,
    body: `<p>${n} von ${AWARDS.length} Pokalen gesammelt${p.stats.monthWins ? ` · ${p.stats.monthWins}× Monatssieger` : ''}.</p>
      <div class="vitrine">${AWARDS.map(([id, icon, name, desc]) => `<div class="trophy ${got[id] !== undefined ? 'won' : ''}"><div class="ti">${got[id] !== undefined ? icon : '🔒'}</div><b>${name}</b><small>${desc}</small>${got[id] !== undefined ? `<em>${fmtDate(got[id])}</em>` : ''}</div>`).join('')}</div>`,
    buttons: [{ label: 'Schließen', cls: 'primary' }] });
}

// ---------- Statistik ----------
function statsModal(p = curP()) {
  const s = p.stats, cargo = Object.entries(s.cargo || {}).sort((a, b) => b[1].sum - a[1].sum);
  const routes = Object.entries(s.routes || {}).sort((a, b) => b[1].sum - a[1].sum).slice(0, 5);
  const drivers = [...p.drivers].sort((a, b) => (b.deliveries || 0) - (a.deliveries || 0)).slice(0, 5);
  const fleetKm = p.trucks.reduce((a, t) => a + t.km, 0), mx = cargo.length ? cargo[0][1].sum : 1;
  const tile = (icon, label, v) => `<div class="stile"><span>${icon}</span><small>${label}</small><b>${v}</b></div>`;
  const route = k => { const [a, b] = k.split('>'); return `${CITY[a] ? CITY[a].name : a} → ${CITY[b] ? CITY[b].name : b}`; };
  showModal({ title: `📊 Statistik – ${esc(companyOf(p))}`, wide: true,
    body: `<div class="stiles">${tile('📦', 'Lieferungen', num(s.deliveries))}${tile('⏰', 'davon zu spät', `${num(s.late)} (${s.deliveries ? Math.round(s.late / s.deliveries * 100) : 0} %)`)}
        ${tile('💶', 'Einnahmen gesamt', eur(s.revenue || 0))}${tile('🛣️', 'km aller LKWs', num(Math.round(fleetKm)))}${tile('🔥', 'pünktlich in Folge', num(s.streak || 0))}${tile('🏆', 'Monatssiege', num(s.monthWins || 0))}</div>
      ${s.best ? `<p class="sbest">🥇 Beste Fahrt: <b>${eur(s.best.amount)}</b> für ${CARGO[s.best.cargo].name} von ${CITY[s.best.from].name} nach ${CITY[s.best.to].name} (${fmtDate(s.best.day)})</p>` : ''}
      <div class="scols"><div><h3>💰 Was bringt am meisten?</h3>${cargo.length ? cargo.map(([c, v]) => `<div class="sbar"><span>${CARGO_ICON[c] || '📦'} ${CARGO[c].name}</span><div><i style="width:${v.sum / mx * 100}%"></i></div><b>${eur(v.sum)}</b></div>`).join('') : '<p class="muted">Noch keine Lieferungen.</p>'}</div>
        <div><h3>🛣️ Beste Strecken</h3>${routes.length ? `<ol class="slist">${routes.map(([k, v]) => `<li>${route(k)} <small>${v.n}× · ${eur(v.sum)}</small></li>`).join('')}</ol>` : '<p class="muted">Noch keine.</p>'}
          <h3>👷 Fleißigste Fahrer</h3>${drivers.length ? `<ol class="slist">${drivers.map(d => `<li>${esc(d.name)} ${stars(d.skill)} <small>${d.deliveries || 0} Lieferungen · ${num(Math.round(d.km || 0))} km</small></li>`).join('')}</ol>` : '<p class="muted">Noch keine Fahrer.</p>'}</div></div>
      ${p.history.length >= 2 ? `<h3>📈 Firmenwert pro Monat</h3>${historyChart(p, true)}` : ''}`,
    buttons: [{ label: 'Schließen', cls: 'primary' }] });
}

// ---------- Telefon ----------
function phoneModal() {
  const p = curP(), others = activePlayers().filter(q => q !== p);
  if (!others.length) { toast('Es gibt keine Mitspieler zum Anrufen.'); return; }
  showModal({ title: '📞 Mitspieler anrufen', body: `<p>Ihre Nachricht steht morgen früh in der Zeitung des Mitspielers.</p>
    <div class="p2pform"><label class="full">An wen?<select id="phWho">${others.map(q => `<option value="${q.id}">${esc(q.name)} (${esc(companyOf(q))})</option>`).join('')}</select></label>
    <label class="full">Nachricht<input id="phTxt" maxlength="160" placeholder="z. B. Na, schon pleite? 😄"></label></div>
    <div class="row">${['Gute Fahrt heute! 🚚', 'Ich bin dir weit voraus! 😎', 'Brauchst du Hilfe? Ruf an!', 'Treffen wir uns am Rastplatz? ☕'].map(t => `<button class="small ghost" type="button" data-ph="${esc(t)}">${esc(t)}</button>`).join('')}</div>`,
    buttons: [{ label: '📞 Senden', cls: 'primary', act: b => {
      const q = pById(Number(b.querySelector('#phWho').value)), t = b.querySelector('#phTxt').value.trim();
      if (!t) { toast('Bitte eine Nachricht eingeben.'); return; }
      msg(q, `📞 Anruf von ${p.name}: „${t.slice(0, 160)}“`, 'info'); logNow(p, `📞 Nachricht an ${q.name} geschickt.`); save(); render(); toast(`Nachricht an ${q.name} gesendet.`);
    } }, { label: 'Abbrechen' }] });
  document.querySelectorAll('[data-ph]').forEach(b => b.addEventListener('click', () => { document.getElementById('phTxt').value = b.dataset.ph; }));
}

// ---------- Kalender ----------
function calendarEntries(p, days = 21) {
  const E = [], add = (day, icon, text, cls = '') => { if (day >= G.day && day <= G.day + days) E.push({ day, icon, text, cls }); };
  for (const t of p.trucks) {
    if (t.status === 'unterwegs' && t.job) {
      const rest = t.job.legs.slice(t.job.leg).reduce((s, l) => s + l.km - l.done, 0), eta = arrivalDay(rest, truckSpec(t), driverOf(p, t), G.day, truckSpeed(p, t)) + t.waitDays;
      add(eta, '🏁', `${t.name} kommt in ${CITY[t.job.legs[t.job.legs.length - 1].to].name} an`);
      if (t.job.deadline !== null) add(t.job.deadline, '⏰', `Lieferfrist für ${t.name}`, eta > t.job.deadline ? 'bad' : '');
    }
    if (t.status === 'werkstatt') add(G.day + t.workshop, '🔧', `${t.name} kommt aus der Werkstatt`);
    if (t.tuev != null) add(t.tuev, '🔍', `TÜV von ${t.name} läuft ab`, 'bad');
  }
  for (const d of p.drivers) if (d.absent > 0) add(G.day + d.absent, d.training ? '🎓' : '👷', `${d.name} ist wieder da${d.training ? ' (Lehrgang fertig)' : ''}`);
  for (const l of G.p2p || []) if (l.state === 'active') {
    if (l.borrower === p.id) add(Math.max(l.due, G.day), '💸', `Darlehen bei ${pById(l.lender).name} fällig (${eur(p2pLeft(l))})`, 'bad');
    if (l.lender === p.id) add(Math.max(l.due, G.day), '💶', `${pById(l.borrower).name} muss ${eur(p2pLeft(l))} zurückzahlen`);
  }
  for (const c of p.contracts || []) if (c.left > 0) add(c.due, '📋', `Wochenlieferung für ${c.firm} muss übernommen sein`, 'warn');
  if (p.spouse) { const a = G.day - p.spouse.since, next = G.day + (365 - (a % 365)) % 365; if (a > 0 || next > G.day) add(next, '💍', `Hochzeitstag mit ${p.spouse.name}`, 'warn'); }
  for (let d = G.day; d <= G.day + days; d++) {
    const dt = dateOf(d), m = dt.getMonth(), dd = dt.getDate();
    if (dd === 1 && d > G.day) add(d, '📊', 'Monatsabrechnung (Löhne, Versicherung, Büro)');
    if (dt.getDay() === 1 && d > G.day) add(d, '📬', 'Neue Bewerbungen und Gebrauchte bei Ronny');
    if (m === 11 && dd === 18) add(d, '🎄', 'Weihnachtsfeier-Frage'); if (m === 11 && dd === 24) add(d, '🎄', 'Heiligabend'); if (m === 11 && dd === 31) add(d, '🎆', 'Silvester');
    if (sameDate(dt, easterOf(dt.getFullYear()))) add(d, '🐰', 'Ostersonntag');
    if (d > 0 && d % 365 === 0) add(d, '🎂', 'Firmengeburtstag');
    if (isSunday(d)) add(d, '🚫', 'Sonntag: Fahrverbot über 7,5 t');
  }
  if (G.day <= G.winterUntil) add(G.winterUntil, '❄️', 'Winterwetter endet');
  if (G.boom && G.day <= G.boom.until) add(G.boom.until, '🎪', `Messe in ${CITY[G.boom.city].name} endet`);
  for (const b of G.blocked || []) add(b.until, b.why === 'flut' ? '🌊' : '✊', `${b.why === 'flut' ? 'Hochwasser' : 'Streik'} in ${CITY[b.city].name} endet`);
  return E.sort((a, b) => a.day - b.day);
}
function calendarModal() {
  const p = curP(), E = calendarEntries(p), byDay = {};
  for (const e of E) (byDay[e.day] = byDay[e.day] || []).push(e);
  const days = Object.keys(byDay).map(Number).sort((a, b) => a - b);
  showModal({ title: '📅 Kalender – die nächsten 3 Wochen', wide: true,
    body: days.length ? `<div class="kal">${days.map(d => `<div class="kday ${d === G.day ? 'today' : ''}"><div class="kdate"><b>${d === G.day ? 'Heute' : d === G.day + 1 ? 'Morgen' : fmtDate(d)}</b><small>${fmtDate(d, true).split(',')[0]}</small></div>
      <ul>${byDay[d].map(e => `<li class="${e.cls}"><span>${e.icon}</span>${esc(e.text)}</li>`).join('')}</ul></div>`).join('')}</div>` : '<p>Keine Termine.</p>',
    buttons: [{ label: 'Schließen', cls: 'primary' }] });
}

// ---------- Firmen-Ausbau (Fuhrpark) ----------
function expansionCard(p) {
  const br = p.branches || [], free = CITIES.filter(c => c.id !== p.hq && !br.some(b => b.city === c.id)).sort((a, b) => a.name.localeCompare(b.name));
  const cities = CITIES.filter(c => c.id !== p.hq).sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="card ausbau"><h2>🏗️ Firma ausbauen</h2><div class="ab-grid">
    <div class="ab-item"><div class="ab-ic">🏢</div><h3>Firmensitz</h3>
      <p>Ihr Firmensitz ist in <b>${CITY[p.hq].name}</b>. Miete: <b>${eur(rentOf(p))}</b> im Monat${p.rentDeal && p.rentDeal.city === p.hq ? ' (Sonderpreis)' : ''}.</p>
      <p class="small">Neue LKWs vom Händler stehen am Firmensitz. Die Miete ist in jeder Stadt anders. Umzug: <b>${eur(MOVE_COST)}</b>.</p>
      <div class="row nowrap"><select id="hqCity">${cities.map(c => `<option value="${c.id}">${c.name} – ${eur(rentAt(c.id))} Miete</option>`).join('')}</select>
        <button class="primary" data-act="moveHq" ${p.cash < MOVE_COST ? 'disabled' : ''}>🚚 Umziehen</button></div></div>
    <div class="ab-item"><div class="ab-ic">⛽</div><h3>Eigene Tankstelle</h3>
      <p>An Ihrer Tankstelle in ${CITY[stationCity(p) || p.hq].name} tanken Ihre LKWs ${Math.round((1 - STATION_DISCOUNT) * 100)} % billiger.</p>
      ${p.station ? `<p class="good-t"><b>✔ Gebaut</b> am ${fmtDate(p.station.since)} · ${eur(STATION_MONTHLY)} im Monat</p>`
        : `<p>Kosten: <b>${eur(STATION_COST)}</b> + ${eur(STATION_MONTHLY)} im Monat</p><button class="primary" data-act="buyStation" ${p.cash < STATION_COST ? 'disabled' : ''}>⛽ Tankstelle bauen</button>`}</div>
    <div class="ab-item"><div class="ab-ic">🏢</div><h3>Niederlassung</h3>
      <p>Ein Büro in einer anderen Stadt: Jeden Montag bekommen Sie dort 2 gut bezahlte Aufträge nur für Sie.</p>
      ${br.length ? `<p><b>Ihre Niederlassungen:</b> ${br.map(b => CITY[b.city].name).join(', ')}</p>` : ''}
      <p>Kosten: <b>${eur(BRANCH_COST)}</b> + ${eur(BRANCH_MONTHLY)} im Monat</p>
      <div class="row nowrap"><select id="brCity">${free.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
        <button class="primary" data-act="buyBranch" ${p.cash < BRANCH_COST ? 'disabled' : ''}>🏢 Eröffnen</button></div></div>
  </div></div>`;
}

// ---------- LKWs der Mitspieler (Kaufanfrage) ----------
function rivalTrucks(p) {
  const others = activePlayers().filter(q => q !== p && q.trucks.length);
  if (!others.length) return '';
  return `<div class="card used"><h2>🤝 LKWs Ihrer Mitspieler</h2>
    <p class="small muted">Machen Sie ein Kaufangebot. Der Besitzer entscheidet, wenn er dran ist. Achtung: Viele Kilometer bedeuten öfter Pannen!</p>
    ${others.map(q => `<h3>${esc(q.name)} <small class="muted">– ${esc(companyOf(q))}</small></h3><div class="ugrid">${q.trucks.map(t => `<div class="ucard">${truckThumb(t.type, 'small', false, truckLook(q, t))}<div>
        <h3>${esc(t.name)} <small class="muted">${TTYPE[t.type].name}</small></h3>
        <small>${num(Math.round(t.km))} km · Zustand ${Math.round(t.cond)} % · steht in ${CITY[t.city].name}</small><br>${tuevTag(t)}
        <div class="uprice"><small class="muted">Händlerwert</small> <b>${eur(truckValue(t))}</b></div>
        <button class="primary" data-act="bidTruck" data-arg="${q.id}:${t.id}" ${tradeOpen(t) ? 'disabled' : ''}>${tradeOpen(t) ? 'Angebot läuft' : '🤝 Kaufangebot machen'}</button></div></div>`).join('')}</div>`).join('')}</div>`;
}
function tradeModal(p, t, kind, other) {
  const v = truckValue(t), others = activePlayers().filter(q => q !== p);
  const m = showModal({ title: kind === 'sell' ? `🤝 ${esc(t.name)} einem Mitspieler anbieten` : `🤝 Kaufangebot für ${esc(t.name)}`,
    body: `<div class="trpic">${truckThumb(t.type, 'big', false, truckLook(kind === 'sell' ? p : other, t))}</div>
      <p>${esc(truckFacts(t))}. Händlerwert: <b>${eur(v)}</b>.</p>
      ${kind === 'sell' ? `<label>An wen?<br><select id="trTo" style="font-size:1.2rem">${others.map(q => `<option value="${q.id}">${esc(q.name)} – ${esc(companyOf(q))}</option>`).join('')}</select></label>` : `<p>Besitzer: <b>${esc(other.name)}</b> (${esc(companyOf(other))})</p>`}
      <p><label>Preis in €<br><input id="trPrice" type="number" min="100" step="100" value="${Math.round(v / 100) * 100}" style="font-size:1.3rem;width:12rem"></label></p>
      <p class="small muted">${kind === 'sell' ? 'Der Mitspieler entscheidet, wenn er dran ist. Bis dahin können Sie mit dem LKW weiterfahren – verkauft wird nur, wenn er dann frei ist.' : 'Das Geld wird erst abgebucht, wenn der Besitzer zustimmt und der LKW frei ist.'}</p>`,
    buttons: [{ label: '🤝 Angebot schicken', cls: 'primary', keepOpen: true, act: b => {
      const price = Math.round(Number(b.querySelector('#trPrice').value) || 0);
      const to = kind === 'sell' ? pById(Number(b.querySelector('#trTo').value)) : other;
      if (price < 100) { toast('Bitte einen Preis eingeben.'); return; }
      if (kind === 'buy' && p.cash < price) { toast('So viel Geld haben Sie nicht.'); return; }
      b.remove(); offerTrade(p, to, t, price, kind); save(); render(); toast(`Angebot an ${to.name} geschickt.`); say('Mal sehen, was der sagt!');
    } }, { label: 'Abbrechen' }] });
  return m;
}

// ---------- Gebrauchte bei Ronny ----------
function usedSection(p) {
  const list = G.used || [];
  return `<div class="card used"><h2>🚛 Gebrauchte von Ronny <small class="muted">– jeden Montag neue</small></h2>
    <p class="small muted">Günstig! Aber Ronny sagt nicht alles: Manche Gebrauchte haben einen versteckten Mangel …</p>
    ${list.length ? `<div class="ugrid">${list.map(u => { const T = TTYPE[u.type];
      return `<div class="ucard">${truckThumb(u.type, 'small', false, dealerLook(p, u.type))}<div><h3>${T.name}</h3>
        <small>${num(u.km)} km · Zustand ${u.cond} % · Reifen ${u.tires} % · TÜV noch ${Math.round((u.tuev || 180) / 30)} Monate</small>
        ${trailerFor(u.type) ? `<br><span class="tag go">🚛 Anhänger möglich (+${num(trailerFor(u.type).cap)} t)</span>` : ''}
        <div class="uprice"><s>${eur(T.price)}</s> <b>${eur(u.price)}</b></div>
        <small class="ronnysays">Ronny: „${esc(dayPick(['Top gepflegt, nur sonntags gefahren!', 'Rentner-Fahrzeug, kaum bewegt!', 'Der läuft und läuft und läuft!', 'Kleine Macken, großes Herz!', 'Der hat schon die halbe Welt gesehen – und will mehr!'], u.id, 'u'))}“</small>
        <button class="primary" data-act="buyUsed" data-arg="${u.id}" ${p.cash < u.price ? 'disabled' : ''}>Kaufen</button></div></div>`; }).join('')}</div>` : '<p>Gerade keine Gebrauchten da. Am Montag kommen neue.</p>'}</div>`;
}

Object.assign(ACTIONS, {
  tuev(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (!t || t.status !== 'frei') return;
    const c = tuevCost(t), risky = t.cond < TUEV_MIN_COND || (t.defect && t.defect.licht) || t.tires < 15;
    showModal({ title: `🔍 ${esc(t.name)} zum TÜV`, body: `<p class="big2">Die Prüfung kostet <b>${eur(c)}</b>. Danach gilt die Plakette ein Jahr.</p>
      <p>${tuevTag(t)} · Zustand <b>${Math.round(t.cond)} %</b> · Reifen ${Math.round(t.tires)} %</p>
      ${risky ? `<p class="bad-t">⚠️ Achtung: ${t.cond < TUEV_MIN_COND ? `Der Zustand ist unter ${TUEV_MIN_COND} %` : t.tires < 15 ? 'Die Reifen sind abgefahren' : 'Ein Scheinwerfer ist kaputt'} – der Prüfer lehnt dann wahrscheinlich ab. Besser vorher in die Werkstatt!</p>` : '<p class="good-t">Der LKW ist gut in Schuss – das sollte klappen.</p>'}`,
      buttons: [{ label: `🔍 Zum TÜV (${eur(c)})`, cls: 'primary', act: () => {
        const r = doTuev(p, t); save(); render();
        if (!r) return;
        const film = scenesOn() && SCENES.tuev ? '<div class="scenebox"></div>' : '';
        const play = m => { if (film) playScene(m.querySelector('.scenebox'), tAn(p, t, 'tuev', { ok: r.ok })); };
        if (r.ok) { play(showModal({ title: '✅ TÜV bestanden!', wide: !!film, body: `${film}<div class="center">${tuevPlak(t)}</div><p class="big2">${esc(t.name)} hat eine neue Plakette – gültig bis <b>${tuevDate(t.tuev)}</b>.</p>`, buttons: [{ label: 'Prima!', cls: 'primary' }] })); say('Plakette drauf, weiter geht’s!'); }
        else { play(showModal({ title: '❌ TÜV nicht bestanden', wide: !!film, body: `${film}<p class="big2">${esc(r.reason)}</p><p>Lassen Sie ${esc(t.name)} in der Werkstatt reparieren und versuchen Sie es dann noch einmal. Die Prüfgebühr von ${eur(r.cost)} ist weg.</p>`, buttons: [{ label: 'Schade', cls: 'primary' }] })); say('So ein Mist!'); }
      } }, { label: 'Abbrechen' }] });
  },
  offerTruck(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (!t || tradeOpen(t)) return;
    tradeModal(p, t, 'sell');
  },
  bidTruck(arg) {
    const [qid, tid] = String(arg).split(':').map(Number), p = curP(), q = pById(qid), t = q && q.trucks.find(x => x.id === tid);
    if (!t || tradeOpen(t)) return;
    tradeModal(p, t, 'buy', q);
  },
  moveHq() {
    const p = curP(), city = document.getElementById('hqCity').value; if (!city) return;
    const diff = rentAt(city) - rentOf(p);
    showModal({ title: `🏢 Nach ${CITY[city].name} umziehen?`, body: `<p class="big2">Der Umzug kostet <b>${eur(MOVE_COST)}</b>. Die Miete in ${CITY[city].name}: <b>${eur(rentAt(city))}</b> im Monat (${diff > 0 ? `<span class="bad-t">${eur(diff)} teurer</span>` : diff < 0 ? `<span class="good-t">${eur(-diff)} billiger</span>` : 'gleich viel'} als jetzt).</p>
      <p>Ihre LKWs bleiben, wo sie gerade sind. Neue LKWs stehen ab dann in ${CITY[city].name}.${p.station ? ` Ihre Tankstelle bleibt in ${CITY[stationCity(p)].name}.` : ''}</p>`,
      buttons: [{ label: '🚚 Ja, umziehen', cls: 'primary', act: () => { if (moveHq(p, city)) { save(); render(); toast(`🏢 Ihr Firmensitz ist jetzt in ${CITY[city].name}!`); say('Neues Büro, neues Glück!'); } else toast('Dafür reicht das Geld nicht.'); } }, { label: 'Abbrechen' }] });
  },
  trailer(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (!t) return;
    const A = trailerFor(t.type), T = TTYPE[t.type]; if (!A) return;
    const pic = `<div class="trpic">${truckThumb(t.type, 'big', false, { ...truckLook(p, t), trailer: true })}</div>`;
    if (t.trailer) {
      const v = trailerValue(t);
      showModal({ title: `🚛 ${A.name} abgeben?`, body: `${pic}<p class="big2">${t.trailer.owned ? `Sie verkaufen den Anhänger für <b>${eur(v)}</b>.` : `Sie geben den gemieteten Anhänger zurück. Dann fällt die Miete von ${eur(A.rentDay)} am Tag weg.`}</p><p>Danach kann ${esc(t.name)} wieder ${num(T.cap)} t laden.</p>`,
        buttons: [{ label: t.trailer.owned ? `Verkaufen (${eur(v)})` : 'Zurückgeben', cls: 'primary', act: () => { removeTrailer(p, t); save(); render(); toast('🚛 Anhänger abgegeben.'); } }, { label: 'Behalten' }] });
      return;
    }
    const S2 = truckSpec({ ...t, trailer: { owned: false } });
    showModal({ title: `🚛 Anhänger für ${esc(t.name)}`, wide: true, body: `${pic}
      <p class="big2"><b>${A.name}</b>: Nutzlast <b>${num(T.cap)} t → ${num(S2.cap)} t</b>. Dann passen größere Ladungen drauf – größere Aufträge zahlen mehr.</p>
      <ul><li>🐢 Etwas langsamer: ${num(T.kmDay)} → ${num(S2.kmDay)} km am Tag</li><li>⛽ Mehr Diesel: ${num(T.cons)} → ${num(S2.cons)} l/100 km</li>
        ${S2.maut > T.maut ? `<li>🛣️ Mehr Maut: ${T.maut.toFixed(2).replace('.', ',')} → ${S2.maut.toFixed(2).replace('.', ',')} € pro km</li>` : ''}
        ${S2.heavy && !T.heavy ? '<li>🚫 Mit Anhänger über 7,5 t: Sonntags darf er nicht fahren</li>' : ''}</ul>
      <div class="trchoice"><div><h3>Mieten</h3><p><b>${eur(A.rentDay)}</b> am Tag</p><p class="small muted">Jederzeit zurückgeben, wenn der LKW steht.</p></div>
        <div><h3>Kaufen</h3><p><b>${eur(A.price)}</b> einmalig</p><p class="small muted">+ ${eur(A.fix)} Steuer & Versicherung im Monat. Später wieder verkaufen.</p></div></div>`,
      buttons: [{ label: `Mieten (${eur(A.rentDay)}/Tag)`, cls: 'primary', act: () => { if (addTrailer(p, t, false)) { save(); render(); toast(`🚛 Anhänger gemietet – ${t.name} kann jetzt ${num(truckSpec(t).cap)} t laden!`); } else toast('Das geht gerade nicht.'); } },
        { label: `Kaufen (${eur(A.price)})`, cls: 'good', disabled: p.cash < A.price, act: () => { if (addTrailer(p, t, true)) { save(); render(); toast(`🚛 Anhänger gekauft – ${t.name} kann jetzt ${num(truckSpec(t).cap)} t laden!`); } else toast('Dafür reicht das Geld nicht.'); } },
        { label: 'Abbrechen' }] });
  },
  awards() { awardsModal(); }, stats() { statsModal(); }, phone() { phoneModal(); }, calendar() { calendarModal(); },
  buyStation() {
    const p = curP();
    showModal({ title: '⛽ Tankstelle bauen?', body: `<p class="big2">Für ${eur(STATION_COST)} bauen Sie in ${CITY[p.hq].name} eine eigene Tankstelle. Dort tanken Sie ab sofort billiger.</p>`,
      buttons: [{ label: 'Ja, bauen', cls: 'primary', act: () => { if (buyStation(p)) { save(); render(); toast('⛽ Tankstelle gebaut!'); say('Endlich eigener Sprit!'); } } }, { label: 'Abbrechen' }] });
  },
  buyBranch() {
    const p = curP(), city = document.getElementById('brCity').value;
    showModal({ title: '🏢 Niederlassung eröffnen?', body: `<p class="big2">Für ${eur(BRANCH_COST)} eröffnen Sie ein Büro in <b>${CITY[city].name}</b>. Laufende Kosten: ${eur(BRANCH_MONTHLY)} im Monat.</p>`,
      buttons: [{ label: 'Ja, eröffnen', cls: 'primary', act: () => { if (buyBranch(p, city)) { const o = makeOrder(city, { bonus: 1.2, owner: p.id }); o.branch = true; o.offerUntil = G.day + 6; G.orders.push(o); save(); render(); toast(`🏢 Niederlassung in ${CITY[city].name} eröffnet!`); } } }, { label: 'Abbrechen' }] });
  },
  train(arg) {
    const p = curP(), d = p.drivers.find(x => x.id === Number(arg)); if (!d) return;
    showModal({ title: '🎓 Lehrgang', body: `<p class="big2">${esc(d.name)} besucht ${TRAIN_DAYS} Tage einen Fahrer-Lehrgang und bekommt danach einen Stern mehr (${stars(d.skill)} → ${stars(d.skill + 1)}).</p><p>Kosten: <b>${eur(trainCost(d))}</b>. Während des Lehrgangs kann ${pron(d).er} nicht fahren.</p><p class="small muted">Tipp: Gute Fahrer wollen irgendwann auch mehr Lohn.</p>`,
      buttons: [{ label: '🎓 Anmelden', cls: 'primary', act: () => { if (startTraining(p, d)) { save(); render(); toast(`${d.name} ist auf Lehrgang.`); } else toast('Das geht gerade nicht.'); } }, { label: 'Abbrechen' }] });
  },
  buyUsed(arg) {
    const p = curP(), u = (G.used || []).find(x => x.id === Number(arg)); if (!u) return;
    showModal({ title: `🚛 Gebrauchten ${TTYPE[u.type].name} kaufen?`, body: `<p class="big2">${num(u.km)} km, Zustand ${u.cond} % – für <b>${eur(u.price)}</b>.</p><p class="small muted">Gekauft wie gesehen. Keine Garantie. Ronny zwinkert.</p>`,
      buttons: [{ label: 'Ja, kaufen', cls: 'primary', act: () => { const t = buyUsed(p, u); if (!t) { toast('Dafür reicht das Geld nicht.'); return; } save(); render(); say('Ein Schnäppchen!');
        setTimeout(() => choosePaint(p, t, true, () => { if (!driverOf(p, t)) setTimeout(() => showModal({ title: 'Glückwunsch!', body: `<p>${esc(t.name)} braucht noch einen Fahrer.</p>`, buttons: [{ label: 'Zu den Fahrern', cls: 'primary', act: () => ACTIONS.tab('fahrer') }, { label: 'Später' }] }), 400); }), 600); } },
        { label: 'Abbrechen' }] });
  },
});
