'use strict';
// =====================================================================
//  Wolters Trucking – Oberfläche
// =====================================================================

const FS_KEY = 'brummiKontor.fontsize';
// Startspieler: „Spieler 1“, „Spieler 2“ … – Aussehen, Firma, Logo und Sitz sind jedes Mal zufällig
const START_COMPANIES = ['Blitz-Logistik', 'Nordlicht Spedition', 'Rhein-Fracht', 'Alpen-Trans', 'Elbe-Express', 'Ruhrpott-Cargo', 'Sonnenschein Transporte',
  'Eichhörnchen-Express', 'Adler Logistik', 'Kilometerfresser GmbH', 'Diesel & Söhne', 'Brummbär Spedition', 'Hanse-Fracht', 'Weserland Transporte', 'Donau-Kurier',
  'Taunus-Trans', 'Harz-Express', 'Fischkopp Logistik', 'Weißwurst-Express', 'Pfälzer Fuhren', 'Ostsee-Cargo', 'Schwarzwald-Spedition', 'Möwe Transporte',
  'Kurbelwelle & Co.', 'Hupkonzert GmbH', 'Rasthof-Rakete', 'Spedition Sausewind', 'Bergauf Logistik', 'Glückspilz Transporte', 'Lindenblatt Fracht',
  'Feierabend-Express', 'Kaffeetassen-Kurier', 'Pünktlich & Partner', 'Fernweh Logistik', 'Kranich Spedition', 'Leuchtturm Transporte', 'Sauerland-Sprinter',
  'Spreewald-Fracht', 'Schnecke Express', 'Goldene Achse Logistik', 'Sternfahrt Transporte', 'Holsteiner Fuhrbetrieb'];
const START_HQS = ['hh', 'm', 'k', 'b', 'f', 's', 'l', 'kr', 'h', 'n', 'dd', 'hb', 'do', 'e', 'ma', 'ka'];
const shuffled = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
function randomStartPlayer(S, i, others) {
  S.looks[i] = freshLook(Math.random());
  S.companies[i] = pick(START_COMPANIES.filter(c => !others.includes(c)));
  S.logos[i] = randomLogo();
  S.logoColors[i] = pick(PAINTS.filter(([n]) => n !== 'Weiß'))[1];
  S.hqs[i] = pick(START_HQS.filter(h => !S.hqs.some((x, j) => j !== i && j < S.n && x === h)));
}
const UI = { tab: 'uebersicht', orderCity: 'near', orderSort: 'pay', setup: { n: 1, names: Array.from({ length: 8 }, (_, i) => `Spieler ${i + 1}`),
  hqs: shuffled(START_HQS).slice(0, 8), looks: [], capital: 60000, goal: 1000000, companies: [], logos: [], logoColors: [] } };
UI.setup.companies = shuffled(START_COMPANIES).slice(0, 8);
for (let i = 0; i < 8; i++) { UI.setup.looks[i] = freshLook(Math.random()); UI.setup.logos[i] = randomLogo(); UI.setup.logoColors[i] = pick(PAINTS.filter(([n]) => n !== 'Weiß'))[1]; }
const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');

let fontSize = Number(localStorage.getItem(FS_KEY)) || 20;
function applyFont() { document.documentElement.style.setProperty('--fs', fontSize + 'px'); }
applyFont();

// ---------- kleine Bausteine ----------
const CARGO_ICON = { pakete: '📦', stueck: '🧰', moebel: '🛋️', bau: '🧱', lebens: '🥛', tk: '🧊', masch: '⚙️', kraft: '🛢️', chemie: '⚗️' };
const stars = n => `<span class="stars" title="Können ${n} von 5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
const moodIcon = m => m >= 70 ? '😀' : m >= 45 ? '🙂' : m >= 25 ? '😐' : '😠';
function bar(pct, label) {
  const v = clamp(pct, 0, 100), cls = v < 25 ? 'low' : v < 50 ? 'mid' : '';
  return `<div class="barline"><span>${label}</span><div class="bar ${cls}"><i style="width:${v}%"></i></div><span class="pct">${Math.round(v)} %</span></div>`;
}
const cityOpts = (sel, extra = '') => extra + CITIES.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.name}</option>`).join('');
// Tank-Knöpfe: ¼ Tank, ½ Tank, Voll (Viertel/Halb nur, wenn danach noch Platz ist)
const FUEL_STEPS = [[0.25, '¼ Tank'], [0.5, '½ Tank'], [1, 'Voll']];
function fuelButtons(p, t, attr) {
  const T = TTYPE[t.type], miss = T.tank - t.fuel;
  if (miss < 1) return '<span class="tag">⛽ Tank voll</span>';
  const btns = FUEL_STEPS.filter(([f]) => f >= 1 || T.tank * f < miss - 1)
    .map(([f, l]) => `<button class="small fuelb" ${attr(f)} title="${f >= 1 ? 'Ganz volltanken' : `Einen ${l} Diesel nachfüllen`}">${l}<br><small>${eur(fuelPrice(p, t, f))}</small></button>`).join('');
  return `<span class="fuelgrp"><span class="fuel-l">⛽ Tanken:</span>${btns}</span>`;
}
const fuelToast = (t, f, c) => `${t.name} ${f >= 1 ? 'vollgetankt' : `${f === 0.5 ? 'einen halben Tank' : 'einen Viertel-Tank'} nachgefüllt`}: ${eur(c)} · Tank jetzt ${Math.round(t.fuel / TTYPE[t.type].tank * 100)} %`;
function toast(text) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = text;
  document.body.appendChild(el); setTimeout(() => el.classList.add('show'), 10);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 2600);
}

// ---------- Dialoge ----------
function showModal({ title, body, buttons = [{ label: 'OK', cls: 'primary' }], wide = false }) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML = `<div class="modal ${wide ? 'wide' : ''}"><h2>${title}</h2><div class="mbody">${body}</div><div class="btns"></div></div>`;
  const btns = back.querySelector('.btns');
  buttons.forEach(b => {
    const el = document.createElement('button');
    el.className = b.cls || ''; el.innerHTML = b.label;
    if (b.disabled) el.disabled = true;
    el.onclick = () => { const keep = b.keepOpen; if (!keep) back.remove(); if (b.act) b.act(back); };
    btns.appendChild(el);
  });
  modalRoot.appendChild(back);
  const first = btns.querySelector('button.primary') || btns.querySelector('button');
  if (first) first.focus({ preventScroll: true });
  return back;
}
const closeAllModals = () => { modalRoot.innerHTML = ''; };

// ---------- Spielstände ----------
const curSlotName = () => { const s = G && slotList().find(x => x.id === G.slotId); return s ? s.name : 'Spielstand'; };
function askSlotName(title, value, onOk) {
  const m = showModal({ title, body: `<label>Name des Spielstands<input id="slotNameInput" maxlength="40" value="${esc(value)}"></label>`,
    buttons: [{ label: '✔ OK', cls: 'primary', act: b => onOk(b.querySelector('#slotNameInput').value.trim() || value) }, { label: 'Abbrechen' }] });
  const inp = m.querySelector('#slotNameInput'); inp.focus(); inp.select();
  inp.onkeydown = e => { if (e.key === 'Enter') m.querySelector('.btns button.primary').click(); };
}
function showSlots() {
  const L = slotSort(slotList()), cur = G && G.slotId;
  const when = t => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  const rows = L.length ? L.map(s => `<div class="slotrow${s.id === cur ? ' cur' : ''}">
      <div class="slotinfo"><b class="slotname2">${esc(s.name)}</b>${s.id === cur ? ' <span class="slottag">läuft gerade</span>' : ''}
        <span>📅 Spieltag: ${fmtDate(s.day, true)}</span>
        <span class="muted small">${s.players.length === 1 ? 'Firma' : s.players.length + ' Firmen'}: ${esc(s.players.join(', '))}</span>
        <span class="muted small">Zuletzt gespeichert: ${when(s.saved)}</span></div>
      <div class="slotbtns">${s.id === cur ? '' : `<button class="primary" data-slot="load" data-id="${s.id}">▶ Spielen</button>`}
        <button class="ghost" data-slot="rename" data-id="${s.id}">✏️ Umbenennen</button>
        ${s.id === cur ? '' : `<button class="ghost" data-slot="del" data-id="${s.id}">🗑️ Löschen</button>`}</div></div>`).join('')
    : '<p>Noch keine Spielstände vorhanden. Starten Sie einfach ein neues Spiel!</p>';
  const m = showModal({ title: '📁 Spielstände', wide: true,
    body: `<p class="muted">Jedes Spiel hat einen eigenen Speicherplatz und wird automatisch gespeichert.</p><div class="slotlist">${rows}</div>`,
    buttons: [...(G ? [{ label: '📑 Aktuelles Spiel als neuen Spielstand speichern', act: () => ACTIONS.saveAsNew() }] : []), { label: 'Schließen', cls: 'primary' }] });
  m.querySelector('.slotlist').onclick = e => {
    const b = e.target.closest('[data-slot]'); if (!b) return;
    const id = Number(b.dataset.id), s = L.find(x => x.id === id); if (!s) return;
    const again = () => { m.remove(); if (!G) render(); showSlots(); };
    if (b.dataset.slot === 'load') {
      if (G) save();
      m.remove();
      if (load(id)) { closeAllModals(); UI.tab = 'uebersicht'; startTurn(); toast(`Spielstand „${s.name}“ geladen.`); }
      else toast('Dieser Spielstand konnte nicht geladen werden.');
    } else if (b.dataset.slot === 'rename') {
      askSlotName('✏️ Spielstand umbenennen', s.name, name => { renameSlot(id, name); if (G) render(); again(); });
    } else if (b.dataset.slot === 'del') {
      showModal({ title: '🗑️ Spielstand löschen?', body: `<p>Soll <b>„${esc(s.name)}“</b> (${fmtDate(s.day, true)}) wirklich gelöscht werden?</p><p>Das kann man <b>nicht rückgängig</b> machen.</p>`,
        buttons: [{ label: 'Nein, behalten', cls: 'primary' }, { label: 'Ja, löschen', act: () => { deleteSlot(id); toast(`„${s.name}“ wurde gelöscht.`); again(); } }] });
    }
  };
}

// ---------- Startbildschirm ----------
function renderSetup() {
  const S = UI.setup;
  const slots = slotList(), hasSave = slots.length > 0, last = slots.find(x => x.id === lastSlotId());
  let rows = '';
  for (let i = 0; i < S.n; i++) {
    rows += `<div class="setup-player" style="border-color:${PLAYER_COLORS[i]}">
      <div class="sfig clickable" data-act="setupLook" data-arg="${i}" title="Figur gestalten">${playerSvg(S.looks[i], 92)}<small>🎨 Figur</small></div>
      <div class="sfig clickable" data-act="setupLogo" data-arg="${i}" title="Logo aussuchen">${logoSvg(S.logos[i], S.logoColors[i] || PLAYER_COLORS[i], 84)}<small>🏷️ Logo</small></div>
      <div class="sfields"><label>Name von Spieler ${i + 1}<input id="pname${i}" maxlength="20" value="${esc(S.names[i])}"></label>
      <label>Name der Firma<input id="pcomp${i}" maxlength="28" value="${esc(S.companies[i])}"></label>
      <label>Firmensitz<select id="phq${i}">${cityOpts(S.hqs[i])}</select></label>
      <button class="small ghost" data-act="setupRandom" data-arg="${i}">🎲 Alles neu würfeln</button></div></div>`;
  }
  app.innerHTML = `<div class="setup">
    <div class="card title-hero">
      <img class="title-img" src="img/title.jpg${typeof IMG_Q !== 'undefined' ? IMG_Q : ''}" alt="">
      <div class="title-shade"></div>
      <div class="title-text">
        <div class="title-kicker">Die Speditions-Simulation</div>
        <h1>Wolters <span>Trucking</span></h1>
        <p>Bauen Sie Ihre eigene Spedition auf – vom ersten kleinen LKW bis zur großen Flotte quer durch Deutschland!</p>
        <div class="title-btns">${hasSave ? '<button class="primary huge" data-act="continue">▶ Weiterspielen</button>' : ''}
          <button class="${hasSave ? 'ghost light' : 'primary'} huge" data-act="toNewGame">🚚 Neues Spiel</button>
          ${hasSave ? `<button class="ghost light huge" data-act="slots">📁 Spielstände (${slots.length})</button>` : ''}</div>
        ${last ? `<p class="title-last">Zuletzt gespielt: <b>${esc(last.name)}</b> · ${fmtDate(last.day, true)}</p>` : ''}
      </div>
    </div>
    <div class="card" id="newgame">
      <h2>Neues Spiel</h2>
      <p>Wie viele Personen spielen mit? <span class="muted">(Abwechselnd am selben Computer)</span></p>
      <div class="row">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button class="${n === S.n ? 'primary' : 'ghost'}" data-act="setupN" data-arg="${n}">${n}</button>`).join('')}</div>
      <div class="setup-players">${rows}</div>
      <div class="row wrapgap">
        <label>Startgeld<select id="capital">
          ${[[120000, 'Viel (120.000 €) – leicht'], [60000, 'Normal (60.000 €)'], [25000, 'Wenig (25.000 €) – schwer']].map(([v, l]) => `<option value="${v}" ${v === S.capital ? 'selected' : ''}>${l}</option>`).join('')}
        </select></label>
        <label>Spielziel<select id="goal">
          ${[[500000, '500.000 € Firmenwert'], [1000000, '1 Million € Firmenwert'], [2000000, '2 Millionen € Firmenwert'], [0, 'Kein Ziel – endlos spielen']].map(([v, l]) => `<option value="${v}" ${v === S.goal ? 'selected' : ''}>${l}</option>`).join('')}
        </select></label>
      </div>
      <p class="muted">Jede Firma startet ganz klein: mit einem Kleintransporter – und Sie fahren selbst (1 Stern). Klicken Sie auf die Figur, um Augen, Mund, Haare, Hut und mehr auszusuchen, und auf das Logo, um ein Firmenlogo zusammenzustellen (über 90 Zeichen, Buchstaben, Formen und Farben).</p>
      <label class="slotname">Name für diesen Spielstand<input id="slotname" maxlength="40" value="${esc(S.slotName || defaultSlotName())}"></label>
      <button class="primary huge" data-act="startGame">🚚 Spiel starten</button>
      ${hasSave ? '<p class="muted small">Das neue Spiel bekommt einen eigenen Speicherplatz – Ihre anderen Spielstände bleiben erhalten.</p>' : ''}
    </div>
    <div class="row center"><button class="ghost" data-act="help">❓ Spielanleitung</button>
      <button class="ghost" data-act="loadFile">📂 Spielstand aus Datei laden</button>
      <button class="ghost" data-act="font" data-arg="-1">Schrift kleiner</button><button class="ghost" data-act="font" data-arg="1">Schrift größer</button></div>
  </div>`;
}
function readSetup() {
  const S = UI.setup;
  for (let i = 0; i < S.n; i++) {
    const n = document.getElementById('pname' + i), h = document.getElementById('phq' + i);
    if (n) S.names[i] = n.value.trim() || `Spieler ${i + 1}`;
    const co = document.getElementById('pcomp' + i);
    if (co) S.companies[i] = co.value.trim() || `Spedition ${S.names[i]}`;
    if (h) S.hqs[i] = h.value;
  }
  const sn = document.getElementById('slotname'); if (sn) S.slotName = sn.value.trim();
  const c = document.getElementById('capital'), g = document.getElementById('goal');
  if (c) S.capital = Number(c.value);
  if (g) S.goal = Number(g.value);
}

// ---------- Hauptansicht ----------
const TABS = [
  ['uebersicht', '🏠 Übersicht'], ['auftraege', '📦 Aufträge'], ['fuhrpark', '🚚 Fuhrpark'], ['kaufen', '🤝 Händler'],
  ['fahrer', '👷 Fahrer'], ['bank', '🏦 Bank'], ['karte', '🗺️ Karte'], ['rangliste', '🏆 Rangliste'], ['menu', '☰ Menü'],
];

function render() {
  if (!G) { renderSetup(); renderBuddy(); return; }
  const p = curP();
  const tabs = TABS.filter(([id]) => id !== 'rangliste' || G.players.length > 1);
  if (!tabs.find(([id]) => id === UI.tab)) UI.tab = 'uebersicht';
  const scrollY = window.scrollY;
  app.innerHTML = `
  <div class="sticky">
  <header class="top">
    <div class="logo">🚚 Wolters<span> Trucking</span></div>
    <div class="hstat"><small>Heute</small><b>${fmtDate(G.day, true)}</b></div>
    <div class="hstat"><small>Am Zug</small><b class="hlogo">${logoSvg(logoOf(p), logoColorOf(p), 28)}${esc(p.name)}</b></div>
    <div class="hstat"><small>Kontostand</small><b class="${p.cash < 0 ? 'neg' : ''}">${eur(p.cash)}</b></div>
    <div class="hstat"><small>Diesel</small><b>${G.diesel.toFixed(2).replace('.', ',')} €/l</b></div>
    <div class="spacer"></div>
    <button class="hdr small savenow" data-act="saveNow" title="Spiel jetzt speichern">💾 Speichern</button>
    <button class="hdr small undo" data-act="undo" disabled>↩️ Rückgängig</button>
    <button class="hdr small" data-act="font" data-arg="-1" title="Schrift kleiner">A−</button>
    <button class="hdr small" data-act="font" data-arg="1" title="Schrift größer">A+</button>
    <button class="primary endday" data-act="endTurn">Tag beenden ▶</button>
  </header>
  <nav class="tabs">${tabs.map(([id, l]) => `<button class="${UI.tab === id ? 'active' : ''}" data-act="tab" data-arg="${id}">${l}</button>`).join('')}</nav>
  </div>
  <main>${VIEWS[UI.tab](p)}</main>`;
  window.scrollTo(0, scrollY);
  renderBuddy();
  if (UI.tab === 'karte') bindMap();
}

const VIEWS = {
  uebersicht(p) {
    const ready = p.trucks.filter(t => truckReady(p, t));
    // Aufgaben: [Art, Symbol, Text, Knopf-Aktion, Argument, Knopf-Text]
    const todo = [];
    if (p.cash < 0) todo.push(['bad', '💸', 'Ihr Konto ist im Minus! Nehmen Sie einen Kredit auf oder verkaufen Sie einen LKW.', 'tab', 'bank', 'Zur Bank']);
    const noDrv = p.trucks.filter(t => !driverOf(p, t));
    if (noDrv.length) todo.push(['warn', '👷', noDrv.length === 1 ? `<b>${esc(noDrv[0].name)}</b> hat keinen Fahrer.` : `<b>${noDrv.length} LKWs</b> haben keinen Fahrer: ${noDrv.map(t => esc(t.name)).join(', ')}.`, 'tab', 'fahrer', 'Fahrer suchen']);
    for (const t of p.trucks) { const d = driverOf(p, t);
      if (t.status === 'frei' && d && d.absent > 0 && !d.leaving && !(t.temp > 0))
        todo.push(['warn', d.training ? '🎓' : '🤒', `<b>${esc(t.name)}</b> steht still in ${CITY[t.city].name}: ${esc(d.name)} ${d.training ? 'ist auf Lehrgang' : 'fehlt'} noch ${d.absent} Tag(e).`, 'tempDriver', t.id, `Aushilfe holen (${eur(tempCost(p, t))})`]); }
    if (ready.length) todo.push(['info', '📦', `${ready.length === 1 ? `<b>${esc(ready[0].name)}</b> wartet` : `<b>${ready.length} LKWs</b> warten`} auf einen Auftrag.`, 'tab', 'auftraege', 'Aufträge ansehen']);
    for (const t of p.trucks) if (t.status === 'frei' && defectList(t).length)
      todo.push(['warn', '🔧', `<b>${esc(t.name)}</b> hat einen Defekt: ${defectList(t).map(k => DEFECTS[k].name).join(', ')}.`, 'fixDefects', t.id, `Reparieren (${eur(defectCost(t))})`]);
    const worn = p.trucks.filter(t => t.cond < 50 || t.tires < 30);
    if (worn.length) todo.push(['warn', '🔧', worn.map(t => `<b>${esc(t.name)}</b> ${t.cond < 50 ? `ist in schlechtem Zustand (${Math.round(t.cond)} %)` : `braucht neue Reifen (${Math.round(t.tires)} %)`}`).join(' · ') + '.', 'tab', 'fuhrpark', 'Zur Garage']);
    if (typeof p2pTodo === 'function') {
      const pt = p2pTodo(p).length;
      if (pt) todo.unshift(['info', '💌', `<b>${pt === 1 ? 'Eine Nachricht' : `${pt} Nachrichten`}</b> von Mitspielern wartet auf Ihre Antwort (Geld leihen).`, 'tab', 'bank', 'Zur Bank']);
      const late = (G.p2p || []).filter(l => l.state === 'active' && l.borrower === p.id && G.day >= l.due);
      if (late.length) todo.unshift(['bad', '⏰', `Ihr Darlehen bei <b>${late.map(l => esc(pById(l.lender).name)).join(', ')}</b> ist überfällig! Zurückzahlen oder um Aufschub bitten.`, 'tab', 'bank', 'Zur Bank']);
    }
    for (const c of p.contracts || []) { const o = c.left > 0 && G.orders.find(x => x.id === c.oid);
      if (o) todo.unshift(['warn', '📋', `Rahmenvertrag: Die Wochenlieferung für <b>${esc(c.firm)}</b> (${CITY[o.from].name} → ${CITY[o.to].name}) muss bis ${fmtDate(c.due)} übernommen werden.`, 'tab', 'auftraege', 'Aufträge ansehen']); }
    if (!todo.length) todo.push(['good', '✅', 'Alles läuft! Sie können den Tag beenden.', 'endTurn', '', 'Tag beenden ▶']);

    const m = p.month;
    const costs = Object.entries(m).filter(([k]) => !INCOME_KEYS.includes(k)).reduce((s, [, v]) => s + v, 0);
    const income = (m.revenue || 0) + (m.ads || 0), result = income - costs, mx = Math.max(income, costs, 1);
    const info = [];
    if (G.day <= G.winterUntil) info.push(`❄️ Winter: LKWs fahren bis ${fmtDate(G.winterUntil)} langsamer.`);
    if (G.boom && G.day <= G.boom.until) info.push(`🎪 Messe in ${CITY[G.boom.city].name} bis ${fmtDate(G.boom.until)}: bessere Aufträge.`);
    if (isSunday(G.day)) info.push('🚫 Heute ist Sonntag: LKWs über 7,5 t dürfen nicht fahren.');
    if (G.day <= (G.heatUntil || -1)) info.push(`🥵 Hitzewelle bis ${fmtDate(G.heatUntil)}: Reifen nutzen sich schneller ab.`);
    for (const b of G.blocked || []) if (b.until >= G.day) info.push(`${b.why === 'flut' ? '🌊 Hochwasser' : '✊ Streik'} in ${CITY[b.city].name} bis ${fmtDate(b.until)}: keine Aufträge dorthin.`);

    const tile = (cls, icon, label, value, sub = '') => `<div class="dtile ${cls}"><div class="dt-icon">${icon}</div><div><small>${label}</small><b>${value}</b>${sub}</div></div>`;
    const goalPct = G.goal ? clamp(companyValue(p) / G.goal * 100, 0, 100) : 0;
    const typeIcon = { good: '✅', bad: '⛔', warn: '⚠️', info: '💬' };
    const shown = UI.logAll ? p.log.slice(0, 40) : p.log.slice(0, 6);
    const news = shown.map((e, i) => `<li class="${e.type}"><span class="ni">${typeIcon[e.type] || '💬'}</span><div><small>${fmtDate(e.day)}</small>${esc(e.text)}</div>
      ${e.anim && SCENES[e.anim.k] ? `<button class="play small" data-act="replayLog" data-arg="${i}" title="Szene ansehen">▶</button>` : ''}</li>`).join('');
    const hour = new Date().getHours(), hello = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend';
    return `<div class="dash">
      <div class="dash-bar"><span class="db-app">🚚</span><b>Wolters Dispo</b><span class="db-sep">|</span><span class="db-co">${logoSvg(logoOf(p), logoColorOf(p), 26)} ${esc(companyOf(p))}</span>
        <span class="db-win"><i>─</i><i>☐</i><i>✕</i></span></div>
      <div class="dash-body">
        <div class="dash-hello"><h1>${hello}, ${esc(p.name)}!</h1><span>Heute ist ${fmtDate(G.day, true)}.</span>
          <div class="dash-tools"><button class="ghost small" data-act="calendar">📅 Kalender</button>${activePlayers().length > 1 ? '<button class="ghost small" data-act="phone">📞 Anrufen</button>' : ''}<button class="ghost small" data-act="awards">🏆 Pokale</button><button class="ghost small" data-act="stats">📊 Statistik</button></div></div>
        ${info.length ? `<div class="dash-info">${info.map(x => `<span>${x}</span>`).join('')}</div>` : ''}

        <section class="dbox todo"><h2>📋 Heute zu tun</h2>
          ${todo.map(([c, ic, txt, act, arg, label]) => `<div class="dtask ${c}"><span class="tk-ic">${ic}</span><span class="tk-txt">${txt}</span>
            <button class="${c === 'good' ? 'primary' : c === 'bad' ? 'bad' : ''}" data-act="${act}" ${arg ? `data-arg="${arg}"` : ''}>${label}</button></div>`).join('')}</section>

        <div class="dtiles">
          ${tile(p.cash < 0 ? 'red' : 'green', '💶', 'Kontostand', eur(p.cash))}
          ${tile('blue', '🏢', 'Firmenwert', eur(companyValue(p)), G.goal ? `<div class="dt-goal"><i style="width:${goalPct}%"></i></div><small>${Math.round(goalPct)} % vom Ziel</small>` : '')}
          ${tile('gold', '⭐', 'Ruf der Firma', `${Math.round(p.rep)} von 100`, '<small>gut = mehr Geld</small>')}
          ${tile('orange', '🚚', 'LKWs', `${p.trucks.length}`, `<small>${enRoute(p).length} unterwegs · ${ready.length} frei</small>`)}
        </div>

        ${p.trucks.length ? `<section class="dbox"><h2>🚚 Wo sind meine LKWs?</h2>${fleetLive(p)}</section>` : ''}

        <div class="dcols">
          <section class="dbox"><h2>💶 Dieser Monat</h2>
            <div class="mrow"><span>Einnahmen</span><div class="mbar"><i class="in" style="width:${income / mx * 100}%"></i></div><b class="good-t">${eur(income)}</b></div>
            <div class="mrow"><span>Ausgaben</span><div class="mbar"><i class="out" style="width:${costs / mx * 100}%"></i></div><b class="bad-t">${eur(costs)}</b></div>
            <div class="mres ${result < 0 ? 'neg' : 'pos'}">${result < 0 ? '📉 Verlust' : '📈 Gewinn'} bis jetzt: <b>${eur(result)}</b></div>
            <p class="muted small">Löhne, Versicherung, Steuern und Büro werden am Monatsanfang abgebucht.</p>
            <p class="small">🏢 Büromiete in ${CITY[p.hq].name}: <b>${eur(rentOf(p))}</b> im Monat${adIncome(p) ? ` · 📢 Werbung auf LKWs: <b class="good-t">+${eur(adIncome(p))}</b> im Monat` : ''}</p>
            ${p.history.length >= 2 ? `<h3 class="dsub">Firmenwert pro Monat</h3>${historyChart(p, true)}` : ''}</section>
          <section class="dbox"><h2>📨 Neueste Nachrichten</h2>
            ${news ? `<ul class="dnews">${news}</ul>` : '<p class="muted">Noch keine Nachrichten.</p>'}
            ${p.log.length > 6 ? `<button class="ghost small" data-act="toggleLog">${UI.logAll ? '▲ Weniger anzeigen' : `▼ Alle Nachrichten anzeigen (${Math.min(40, p.log.length)})`}</button>` : ''}</section>
        </div>
      </div>
    </div>`;
  },
  auftraege(p) {
    const ready = p.trucks.filter(t => truckReady(p, t));
    const mine = G.orders.filter(o => o.owner === null || o.owner === p.id);
    // Städte, in denen gerade eigene LKWs stehen (nicht unterwegs) – deren Aufträge kommen immer zuerst
    // (auch LKWs, die heute beladen wurden und noch Platz für einen weiteren Auftrag haben)
    const inCity = p.trucks.filter(t => t.status !== 'unterwegs' || (canLoadMore(t) && ordersFitting(p, t, loadedOrders(t)).length));
    const hereCities = [...new Set(inCity.map(t => t.city))];
    const sorters = {
      pay: (a, b) => b.pay - a.pay,
      km: (a, b) => a.km - b.km,
      city: (a, b) => CITY[a.from].name.localeCompare(CITY[b.from].name) || b.pay - a.pay,
      perkm: (a, b) => b.pay / b.km - a.pay / a.km,
    };
    // Zuerst Zeit- und Sonderaufträge, dann Aufträge, die ein freier LKW übernehmen kann
    // vor Ort annehmbar > per Leerfahrt erreichbar > Rest
    const rank = o => ready.some(t => truckCanTake(t, o) && t.city === o.from) || p.trucks.some(t => canJoin(t, o)) ? 2 : ready.some(t => truckCanTake(t, o)) ? 1 : 0;
    const order = (a, b) => (!!b.timed - !!a.timed) || (b.special - a.special) || (rank(b) - rank(a)) || sorters[UI.orderSort](a, b);
    const row = (o, i) => {
      const able = ready.filter(t => truckCanTake(t, o)), fits = able.filter(t => t.city === o.from), join = p.trucks.filter(t => canJoin(t, o));
      const types = fittingTypes(o.cargo, o.weight).map(T => T.name).join(', ');
      const pay = payFor(p, o), last = o.offerUntil <= G.day;
      return `<li class="oitem ${o.special ? 'special' : ''} ${o.timed ? 'timed' : ''} ${fits.length || join.length ? 'fits' : 'nofit'}">
        <div class="onum">${i + 1}.</div>
        <div class="oicon" title="${CARGO[o.cargo].name}">${CARGO_ICON[o.cargo] || '📦'}</div>
        <div class="oroute"><b>${CITY[o.from].name} <span class="arrow">→</span> ${CITY[o.to].name}</b><small>${esc(o.firm)}</small>
          ${o.timed ? `<span class="ostamp timed">⏱️ Zeitauftrag · bis ${fmtDate(o.due)}</span>` : ''}${o.special ? '<span class="ostamp">Sonderauftrag</span>' : ''}${o.contract ? '<span class="ostamp contract">📋 Rahmenvertrag</span>' : ''}${o.branch ? '<span class="ostamp branch">🏢 Niederlassung</span>' : ''}</div>
        <div class="ocargo">${CARGO[o.cargo].name}<small>${num(o.weight)} t · ${num(o.km)} km</small></div>
        <div class="opay"><b>${eur(pay)}</b><small>${num(pay / o.km)} € pro km</small></div>
        <div class="oact"><small class="${last ? 'bad-t' : 'muted'}">${last ? '⏰ nur noch heute' : `gilt bis ${fmtDate(o.offerUntil)}`}</small>
          ${fits.length ? `<button class="good" data-act="takeOrder" data-arg="${o.id}">✔ Annehmen</button><small class="good-t">📍 LKW vor Ort</small>${(n => n ? `<small class="okombi">➕ ${n === 1 ? 'ein weiterer passt' : `${n} weitere passen`} dazu</small>` : '')(Math.max(...fits.map(t => ordersFitting(p, t, [o]).length)))}`
          : join.length ? `<button class="good" data-act="takeOrder" data-arg="${o.id}">➕ Dazuladen</button><small class="good-t">passt noch auf ${esc(join[0].name)}</small>`
          : able.length ? `<button data-act="takeOrder" data-arg="${o.id}">🚚 Leerfahrt hin</button><small class="muted">kein LKW in ${CITY[o.from].name}</small>`
          : `<small class="muted" title="Passende LKWs: ${types}">kein passender freier LKW<br>(braucht: ${types})</small>`}</div></li>`;
    };
    // 1) Aufträge aus den Städten, in denen die LKWs stehen
    const here = hereCities.map(c => {
      const list = mine.filter(o => o.from === c).sort(order);
      const trucks = inCity.filter(t => t.city === c).map(t => `${esc(t.name)} (${t.status === 'unterwegs' ? `beladen, noch ${num(r1(truckSpec(t).cap - tonsOf(loadedOrders(t))))} t frei` : `lädt bis ${num(truckSpec(t).cap)} t`})`).join(', ');
      return `<div class="ohere-city"><h3>📍 ${CITY[c].name} <small class="muted">– hier steht ${trucks}</small></h3>
        <ol class="olist">${list.map(row).join('') || '<li class="oempty">Hier gibt es gerade keine Aufträge. Suchen Sie unten in anderen Städten.</li>'}</ol></div>`;
    }).join('');
    // 2) Alle anderen Aufträge zum Suchen
    let list = mine.filter(o => !hereCities.includes(o.from));
    let note = '';
    if (UI.orderCity === 'near') {
      if (!ready.length) { note = 'Sie haben im Moment keinen freien LKW mit Fahrer. Hier sehen Sie trotzdem alle Aufträge.'; }
      else list = list.filter(o => o.special || ready.some(t => distKm(t.city, o.from) <= 150));
    } else if (UI.orderCity !== 'all') list = list.filter(o => o.from === UI.orderCity);
    list.sort(order);
    const total = list.length; list = list.slice(0, 60);
    const rows = list.map(row).join('');
    const hereCount = mine.filter(o => hereCities.includes(o.from)).length;
    return `<div class="clipboard">
      <div class="clip"><div class="clip-hole"></div></div>
      <div class="sheet s3"></div><div class="sheet s2"></div>
      <div class="sheet">
        <div class="sheet-head"><div><div class="sh-title">Auftragsliste</div><div class="sh-sub">${esc(companyOf(p))} · ${fmtDate(G.day, true)}</div></div>
          <div class="sh-count"><b>${hereCount}</b> hier vor Ort</div></div>
        <div class="ohere">
          <h2 class="osec">📍 Aufträge, wo Ihre LKWs stehen</h2>
          ${here || '<div class="msg warn">Alle Ihre LKWs sind gerade unterwegs. Unten finden Sie alle Aufträge.</div>'}
        </div>
        <h2 class="osec">🔎 Andere Aufträge suchen <small class="muted">(${total}${total > 60 ? ', die ersten 60' : ''})</small></h2>
        <div class="sheet-filters">
          <label>Ladeort <select data-change="orderCity">
            <option value="near" ${UI.orderCity === 'near' ? 'selected' : ''}>In der Nähe meiner freien LKWs</option>
            <option value="all" ${UI.orderCity === 'all' ? 'selected' : ''}>Alle Städte</option>
            <optgroup label="Stadt">${cityOpts(UI.orderCity)}</optgroup></select></label>
          <label>Sortieren <select data-change="orderSort">
            ${[['pay', 'Beste Bezahlung'], ['perkm', 'Beste Bezahlung pro km'], ['km', 'Kürzeste Strecke'], ['city', 'Ladeort A–Z']].map(([v, l]) => `<option value="${v}" ${UI.orderSort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>
        ${note ? `<div class="msg warn">${note}</div>` : ''}
        <ol class="olist">${rows || '<li class="oempty">Keine weiteren Aufträge gefunden. Wählen Sie oben „Alle Städte“.</li>'}</ol>
        <p class="sheet-foot">✎ Freie LKWs können Aufträge auch in anderen Städten annehmen – sie fahren dann erst leer zum Ladeort.</p>
      </div></div>`;
  },
  fuhrpark(p) {
    if (!p.trucks.length) return `<div class="garage"><div class="garage-head"><div class="g-sign"><b>Garage & Werkstatt</b></div></div>
      <div class="garage-bays"><div class="bay addbay"><div class="bay-scene"><div class="bay-wall"></div><div class="bay-floor"></div><div class="bay-free">🅿️<small>Die Garage ist leer.</small></div></div>
      <div class="bay-panel"><p>Kaufen Sie beim Händler Ihren ersten LKW.</p><button class="primary" data-act="tab" data-arg="kaufen">🤝 Zum Händler</button></div></div></div></div>`;
    return `<div class="garage">
      <div class="garage-head"><div class="g-sign">${logoSvg(logoOf(p), logoColorOf(p), 52)}<div><b>Garage & Werkstatt</b><small>${esc(companyOf(p))} · ${p.trucks.length} ${p.trucks.length === 1 ? 'Stellplatz' : 'Stellplätze'} belegt</small></div></div>
        <div class="g-lamps"><i></i><i></i><i></i></div></div>
      <div class="garage-bays">${p.trucks.map((t, i) => truckCard(p, t, i)).join('')}
        <div class="bay addbay clickable" data-act="tab" data-arg="kaufen"><div class="bay-scene"><div class="bay-wall"></div><div class="bay-floor"></div><div class="bay-free">＋<small>Freier Stellplatz<br>Zum Händler</small></div></div></div>
      </div></div>${typeof expansionCard === 'function' ? expansionCard(p) : ''}`;
  },

  kaufen(p) { return dealerView(p) + (typeof usedSection === 'function' ? usedSection(p) : '') + rivalTrucks(p); },

  fahrer(p) {
    const truckOptions = d => {
      const cur = truckOf(p, d);
      const open = p.trucks.filter(t => t !== cur && t.status !== 'unterwegs' && driversOf(p, t).length < 2);
      const locked = cur && cur.status === 'unterwegs';
      const label = t => { const o = driversOf(p, t).filter(x => x !== d); return `${esc(t.name)} (${TTYPE[t.type].name})${o.length ? ` – zu zweit mit ${esc(o[0].name)}` : ''}`; };
      return `<select data-change="assign" data-arg="${d.id}" ${locked ? 'disabled title="Der LKW ist unterwegs"' : ''}>
        <option value="">– kein LKW –</option>
        ${cur ? `<option value="${cur.id}" selected>${label(cur)}</option>` : ''}
        ${open.map(t => `<option value="${t.id}">${label(t)}</option>`).join('')}</select>`;
    };
    const status = d => d.leaving ? '<span class="jtag stop">kündigt</span>' : d.absent > 0 ? `<span class="jtag wait">fehlt noch ${d.absent} T.</span>`
      : truckOf(p, d) && truckOf(p, d).status === 'unterwegs' ? '<span class="jtag go">🚚 unterwegs</span>' : '<span class="jtag ok">✓ bereit</span>';
    p.skipped = (p.skipped || []).filter(id => G.driverPool.some(d => d.id === id));
    const pool = G.driverPool.filter(d => !p.skipped.includes(d.id));
    const noDriver = p.trucks.filter(t => !driverOf(p, t)).length;
    const tab = UI.driverTab || (noDriver || !p.drivers.length ? 'bew' : 'team');
    const value = d => { const r = d.wage / marketWage(d.skill); return r < 0.97 ? ['good', '💰 Schnäppchen'] : r <= 1.05 ? ['fair', '👍 Fairer Lohn'] : ['dear', '💸 Etwas teuer']; };
    const applicant = d => { const f = driverFacts(d), [vc, vt] = value(d);
      return `<div class="jcard">
        <div class="jtop"><span class="jvalue ${vc}">${vt}</span></div>
        <div class="javatar clickable" data-act="driverCard" data-arg="${d.id}" title="Profil ansehen">${avatarSvg(d, 120)}</div>
        <h3>${esc(d.name)}, ${d.age}</h3>
        <div class="jstars">${stars(d.skill)}</div>
        <div class="jchips"><span>📍 ${f.home}</span><span>🚛 ${f.years} Jahre Erfahrung</span><span>🎣 ${f.hobby}</span></div>
        <p class="jquote">${f.saying}</p>
        <div class="jwage">Lohnwunsch <b>${eur(d.wage)}</b> im Monat</div>
        <div class="jbtns"><button class="jno" data-act="skipApplicant" data-arg="${d.id}" title="Absagen">✕<small>Absagen</small></button>
          <button class="jinfo" data-act="driverCard" data-arg="${d.id}" title="Profil ansehen">i<small>Profil</small></button>
          <button class="jyes" data-act="hire" data-arg="${d.id}" title="Einstellen">✓<small>Einstellen</small></button></div></div>`; };
    const member = d => { const t = truckOf(p, d), mate = t && driversOf(p, t).find(x => x !== d);
      return `<div class="jcard team ${d.boss ? 'boss' : ''}">
        <div class="jtop">${status(d)}<span class="jsince">${d.boss ? '👑 Chef – das sind Sie!' : `dabei seit ${fmtDate(d.since)}`}</span></div>
        <div class="jrow"><div class="javatar sm clickable" data-act="driverCard" data-arg="${d.id}" title="Profil ansehen">${avatarSvg(d, 84)}</div>
          <div><h3>${esc(d.name)}</h3><div class="jstars">${stars(d.skill)}</div><small class="muted">${d.boss ? '' : `${d.age} Jahre · `}${num(Math.round(d.km || 0))} km · ${d.deliveries || 0} Lieferungen</small></div></div>
        ${d.boss ? '' : `<div class="jmood"><span>${moodIcon(d.mood)} Stimmung</span><div class="jbar"><i style="width:${Math.round(d.mood)}%;background:${d.mood >= 60 ? 'var(--good)' : d.mood >= 30 ? 'var(--warn)' : 'var(--bad)'}"></i></div><b>${Math.round(d.mood)} %</b></div>`}
        <div class="jline"><span>Lohn</span><b>${d.boss ? 'kein Lohn (Chef)' : `${eur(d.wage)}${d.wage < marketWage(d.skill) ? ' <small class="warn-t">unter Tarif</small>' : ''}`}</b></div>
        <label class="jline"><span>Fährt LKW</span>${truckOptions(d)}</label>
        ${mate ? `<div class="jteam">👥 Fährt zu zweit mit <b>${esc(mate.name)}</b> – kommt ${Math.round((TEAM_FACTOR - 1) * 100)} % weiter am Tag</div>` : ''}
        ${t ? `<div class="jtruck">${truckThumb(t.type, 'small', false, truckLook(p, t))}</div>` : ''}
        <div class="jbtns team"><button class="ghost small" data-act="driverCard" data-arg="${d.id}">🪪 Profil</button>
          ${d.training ? '<span class="tag wait">🎓 auf Lehrgang</span>' : d.skill < 5 ? `<button class="small" data-act="train" data-arg="${d.id}" ${d.absent > 0 || (t && t.status === 'unterwegs') ? 'disabled title="Nur wenn der Fahrer gerade nicht fährt"' : ''}>🎓 Lehrgang (${eur(trainCost(d))})</button>` : ''}
          ${d.boss ? '' : `<button class="bad small" data-act="fire" data-arg="${d.id}" ${t && t.status === 'unterwegs' ? 'disabled' : ''}>Entlassen</button>`}</div></div>`; };
    const body = tab === 'bew'
      ? (pool.length ? `<div class="jgrid">${pool.map(applicant).join('')}</div>` : `<div class="jempty">📭 Keine neuen Bewerbungen.<br><small>Jeden Montag kommen neue.</small></div>`)
        + `<p class="jhint">Jeden Montag kommen neue Bewerbungen. Mehr Sterne = schneller, sparsamer, weniger Pannen und Kunden-Lob (siehe „Profil“).${G.players.length > 1 ? ' Die Bewerber sind für alle Spieler dieselben – wer zuerst kommt …' : ''}</p>`
      : (p.drivers.length ? `<div class="jgrid">${p.drivers.map(member).join('')}</div>` : `<div class="jempty">👥 Sie haben noch keine Fahrer.<br><small>Schauen Sie bei den Bewerbungen vorbei!</small></div>`)
        + `<p class="jhint">Gute Fahrer (mehr Sterne) fahren schneller, brauchen weniger Diesel, schonen den LKW, machen weniger Fehler – und ab 4 Sternen zahlen Kunden einen Lob-Bonus. Mit einem Lehrgang bekommt ein Fahrer einen Stern mehr – auch Sie selbst. <b>Zu zweit</b> auf einem LKW muss keiner Pause machen: Der LKW kommt ${Math.round((TEAM_FACTOR - 1) * 100)} % weiter am Tag (dafür zwei Löhne). Wählen Sie dazu bei „Fährt LKW“ einen LKW, der schon einen Fahrer hat. Wer weniger als den Tariflohn bekommt, wird mit der Zeit unzufrieden. Beim Entlassen wird ein Monatslohn Abfindung fällig.</p>`;
    return `<div class="japp">
      <div class="japp-bar"><div class="japp-logo"><span class="jl-icon">🚚</span><div><b>FahrerFinder</b><small>Die Job-App für Berufskraftfahrer</small></div></div>
        <div class="japp-user">${logoSvg(logoOf(p), logoColorOf(p), 34)}<span>${esc(companyOf(p))}</span></div></div>
      ${noDriver ? `<div class="jalert">🚨 ${noDriver === 1 ? 'Ein LKW sucht' : `${noDriver} LKWs suchen`} noch einen Fahrer!</div>` : ''}
      <div class="japp-tabs"><button class="${tab === 'bew' ? 'on' : ''}" data-act="driverTab" data-arg="bew">📨 Bewerbungen <span class="jbadge">${pool.length}</span></button>
        <button class="${tab === 'team' ? 'on' : ''}" data-act="driverTab" data-arg="team">👥 Mein Team <span class="jbadge">${p.drivers.length}</span></button></div>
      <div class="japp-body">${body}</div></div>`;
  },
  bank(p) {
    const limit = creditLimit(p), free = Math.max(0, limit - p.loan);
    const insCost = p.trucks.reduce((s, t) => s + TTYPE[t.type].ins, 0);
    const r = p.lastReport;
    const line = (l, v, cls = '') => v ? `<tr><td>${l}</td><td class="r ${cls}">${eur(v)}</td></tr>` : '';
    return `${bankBox(p)}${p2pSection(p)}<div class="cols">
    <div>
      <div class="card"><h2>🏦 Ihr Konto</h2>
        <table class="slim">
          <tr><td>Kontostand</td><td class="r"><b class="${p.cash < 0 ? 'bad-t' : ''}">${eur(p.cash)}</b></td></tr>
          <tr><td>Kredit (Schulden)</td><td class="r">${eur(p.loan)}</td></tr>
          <tr><td>Kreditrahmen</td><td class="r">${eur(limit)}</td></tr>
          <tr><td>Noch verfügbar</td><td class="r">${eur(free)}</td></tr>
          <tr><td>Zinsen</td><td class="r">${(LOAN_RATE * 100).toFixed(2).replace('.', ',')} % pro Monat</td></tr>
        </table>
        <h3>Kredit aufnehmen</h3>
        <div class="row">${[10000, 25000, 50000].map(v => `<button class="good" data-act="loan" data-arg="${v}" ${free < v ? 'disabled' : ''}>+ ${eur(v)}</button>`).join('')}</div>
        <h3>Kredit zurückzahlen</h3>
        <div class="row">${[10000, 25000].map(v => `<button data-act="repay" data-arg="${v}" ${p.loan < v || p.cash < v ? 'disabled' : ''}>− ${eur(v)}</button>`).join('')}
          <button data-act="repay" data-arg="all" ${!p.loan || p.cash < p.loan ? 'disabled' : ''}>Alles zurückzahlen</button></div>
        <p class="muted small">Ist das Konto im Minus, kostet das ${(OVERDRAFT_RATE * 100).toFixed(2).replace('.', ',')} % Dispozinsen im Monat. Drei Monate hintereinander im Minus bedeuten die Pleite!</p>
      </div>
      <div class="card"><h2>🛡️ Versicherung</h2>
        <p>Die Versicherung bezahlt Unfälle, Diebstahl und beschädigte Ladung (nur kleine Selbstbeteiligung).</p>
        <p>Kosten für Ihren Fuhrpark: <b>${eur(insCost)}</b> im Monat.</p>
        <button class="${p.insured ? 'good' : 'bad'}" data-act="toggleIns">${p.insured ? '✔ Versichert – zum Kündigen klicken' : '✘ Nicht versichert – zum Abschließen klicken'}</button>
      </div>
    </div>
    <div class="card"><h2>📊 Monatsbericht ${r ? r.title : ''}</h2>
      ${r ? `<table class="slim">
        ${line('Einnahmen aus Aufträgen', r.revenue, 'good-t')}${line('Einnahmen aus Werbung auf LKWs', r.ads, 'good-t')}
        ${line('Diesel', r.fuel)}${line('Maut', r.maut)}${line('Löhne', r.wages)}${line('Reparaturen & Reifen', r.repairs)}
        ${line('Bußgelder', r.fines)}${line('Versicherung', r.insurance)}${line('Steuern & Gebühren', r.fixed)}${line('Büro, Miete & Verwaltung', r.office)}${line('Anhänger-Miete', r.trailer)}
        ${line('Zinsen', r.interest)}${line('Familie & Unterhalt', r.family)}${line('Sonstiges', r.other)}
        <tr><td><b>Gewinn / Verlust</b></td><td class="r"><b class="${r.result < 0 ? 'bad-t' : 'good-t'}">${eur(r.result)}</b></td></tr>
        ${line('LKW & Anhänger gekauft', r.trucks)}${line('LKW & Anhänger verkauft', r.sales)}
      </table>` : '<p class="muted">Der erste Monatsbericht kommt am Monatsanfang.</p>'}
    </div></div>`;
  },

  karte(p) {
    return `<div class="mapwrap"><div class="card map">${mapControls()}<div class="mapbox">${mapSvg(p)}</div>
      <p class="muted small">★ = Ihr Firmensitz, farbige Punkte = Firmensitze der anderen. Klicken Sie auf eine Stadt, um die Aufträge von dort zu sehen. Durchgezogene Linie = schon gefahren, gestrichelt = noch zu fahren.</p></div>
      <div class="card"><h2>🚚 Wo sind meine LKWs?</h2>${fleetLive(p, true)}</div></div>`;
  },

  rangliste() {
    const list = G.players.slice().sort((a, b) => companyValue(b) - companyValue(a));
    return `<div class="card"><h2>🏆 Rangliste</h2><table><thead><tr><th>Platz</th><th>Spedition</th><th class="r">Firmenwert</th><th class="r">Kontostand</th><th class="r">LKWs</th><th class="r">Lieferungen</th><th class="r">Ruf</th></tr></thead>
      <tbody>${list.map((p, i) => `<tr><td class="big">${['🥇', '🥈', '🥉'][i] || i + 1}</td><td><div class="rankco">${logoSvg(logoOf(p), logoColorOf(p), 48)}<div><b>${esc(companyOf(p))}</b>${p.bankrupt ? ' <span class="tag stop">pleite</span>' : ''}<br><small class="muted">Chef: ${esc(p.name)} · Sitz: ${CITY[p.hq].name}</small></div></div></td>
        <td class="r"><b>${eur(companyValue(p))}</b></td><td class="r">${eur(p.cash)}</td><td class="r">${p.trucks.length}</td><td class="r">${p.stats.deliveries}</td><td class="r">${Math.round(p.rep)}</td></tr>`).join('')}</tbody></table>
      ${G.goal ? `<p class="muted">Ziel: ${eur(G.goal)} Firmenwert${G.goalReached ? ` – erreicht von <b>${esc(G.goalReached.name)}</b> am ${fmtDate(G.goalReached.day)}` : ''}.</p>` : ''}</div>`;
  },

  menu(p) {
    return `<div class="card menu"><h2>☰ Menü</h2>
      <div class="menu-grid">
        <button data-act="help">❓ Spielanleitung</button>
        <button data-act="filmShow">🎬 Alle Filmchen ansehen</button>
        <button data-act="awards">🏆 Pokalvitrine</button>
        <button data-act="stats">📊 Statistik</button>
        <button data-act="calendar">📅 Kalender</button>
        <button data-act="slots">📁 Spielstände</button>
        <button data-act="saveAsNew">📑 Als neuen Spielstand speichern</button>
        <button data-act="saveFile">💾 Spielstand als Datei sichern</button>
        <button data-act="loadFile">📂 Spielstand aus Datei laden</button>
        <button data-act="toMain">🏠 Zum Startbildschirm</button>
        <button data-act="toggleScenes">${scenesOn() ? '🎬 Filmchen bei Ereignissen: an' : '🎬 Filmchen bei Ereignissen: aus'}</button>
        <button data-act="toggleSound">${SFX.on ? '🔊 Geräusche: an' : '🔇 Geräusche: aus'}</button>
        <button data-act="editCompany">🏷️ Firmenname & Logo ändern</button>
        <button data-act="toggleRemind">${p.remindIdle ? '🔔 Erinnerung an freie LKWs: an' : '🔕 Erinnerung an freie LKWs: aus'}</button>
      </div>
      <p class="muted">Das Spiel speichert automatisch nach jedem Tag – im Spielstand <b>„${esc(curSlotName())}“</b>.</p></div>`;
  },
};

function truckIcon(T) {
  return { tr: '🚐', p75: '🛻', k18: '🚚', kue18: '🧊', sz: '🚛', kuesz: '❄️', tank: '🛢️', tief: '🏗️' }[T.id] || '🚚';
}

// TÜV-Anzeige
function tuevTag(t) {
  if (t.tuev == null) return '';
  const left = tuevLeft(t);
  return left < 0 ? '<span class="tag stop">⚠️ TÜV abgelaufen!</span>'
    : left <= 30 ? `<span class="tag wait">🔍 TÜV läuft ab: ${tuevDate(t.tuev)}</span>` : `<span class="tag go">🔍 TÜV bis ${tuevDate(t.tuev)}</span>`;
}
function tuevPlak(t) {
  if (t.tuev == null) return '';
  const d = dateOf(t.tuev), ok = tuevOk(t);
  return `<span class="tuevplak ${ok ? '' : 'off'}" title="${ok ? `TÜV gültig bis ${tuevDate(t.tuev)}` : 'TÜV abgelaufen'}"><b>${String(d.getMonth() + 1).padStart(2, '0')}</b><small>${String(d.getFullYear()).slice(2)}</small></span>`;
}
function truckCard(p, t, idx = p.trucks.indexOf(t)) {
  const T = TTYPE[t.type], d = driverOf(p, t), mate = coDriverOf(p, t), A = trailerFor(t.type), S = truckSpec(t);
  let status = '', actions = '';
  if (t.status === 'unterwegs') {
    const job = t.job, leg = job.legs[job.leg];
    const rest = job.legs.slice(job.leg).reduce((s, l) => s + l.km - l.done, 0);
    const totalKm = job.legs.reduce((s, l) => s + l.km, 0);
    const L = loadsOf(job), free = r1(S.cap - tonsOf(loadedOrders(t))), more = canLoadMore(t) ? ordersFitting(p, t, loadedOrders(t)).length : 0;
    const target = job.legs[job.legs.length - 1].to;
    status = `<span class="tag go">unterwegs</span> ${leg.loaded ? 'beladen' : 'leer'} nach <b>${CITY[leg.to].name}</b>
      ${L.map(({ order: o }, i) => `<br><small>${L.length > 1 ? `<b>${i + 1}.</b> ` : ''}${CARGO[o.cargo].name} (${num(o.weight)} t) nach ${CITY[o.to].name} · ${eur(o.pay)}</small>`).join('')}
      ${roadBar(t, 1 - rest / totalKm, job.legs[0].from, target, stopMarks(job))}
      <small>Noch ${num(Math.round(rest))} km${jobEtas(p, t).map((e, i, A) => `${A.length > 1 ? `<br>${CITY[e.to].name}:` : ' ·'} Ankunft ca. <b>${fmtDate(e.eta)}</b>${e.deadline !== null ? ` · ${e.order && e.order.timed ? '⏱️ Zeitauftrag bis' : 'Lieferfrist'} ${fmtDate(e.deadline)}${e.eta > e.deadline ? ' <span class="bad-t">⚠ wird knapp</span>' : ''}` : ''}`).join('')}</small>
      ${t.hold === G.day ? '<br><small class="warn-t">⏸ Macht heute Pause</small>' : t.waitDays ? `<br><small class="warn-t">Steht noch ${t.waitDays} Tag(e)</small>` : ''}`;
    actions = `${more ? `<div class="row actions"><button class="good" data-act="addOrder" data-arg="${t.id}">➕ Noch einen Auftrag mitnehmen</button><span class="muted small">noch ${num(free)} t frei – ${more} ${more === 1 ? 'Auftrag passt' : 'Aufträge passen'} dazu</span></div>` : ''}<div class="row actions"><button class="small ${t.hold === G.day ? 'primary' : ''}" data-act="holdTruck" data-arg="${t.id}" ${t.waitDays && t.hold !== G.day ? 'disabled' : ''}>${t.hold === G.day ? '▶ Doch heute weiterfahren' : '⏸ Heute Pause machen'}</button>
      <span class="muted small">z. B. um ein Unwetter aus dem Wetterbericht abzuwarten</span></div>`;
  } else if (t.status === 'werkstatt') {
    status = `<span class="tag wait">in der Werkstatt</span> in ${CITY[t.city].name}`;
  } else {
    status = `<span class="tag">frei</span> in <b>${CITY[t.city].name}</b>`;
    actions = `<div class="row actions">
      ${fuelButtons(p, t, f => `data-act="refuel" data-arg="${t.id}:${f}"`)}
      <button class="small" data-act="repair" data-arg="${t.id}" ${t.cond > 99 && !defectList(t).length ? 'disabled' : ''}>🔧 Werkstatt (${eur(repairCost(t) + defectCost(t))}, 1 Tag)</button>
      ${defectList(t).length ? `<button class="small primary" data-act="fixDefects" data-arg="${t.id}">🔧 Nur Defekte reparieren (${eur(defectCost(t))}${t.defect.motor ? ', 1 Tag' : ''})</button>` : ''}
      ${t.alarm ? '' : `<button class="small" data-act="alarm" data-arg="${t.id}">🚨 Alarmanlage einbauen (${eur(ALARM_PRICE)})</button>`}
      <button class="small" data-act="tires" data-arg="${t.id}" ${t.tires > 90 ? 'disabled' : ''}>🛞 Neue Reifen (${eur(T.tires)})</button>
      <button class="small ${tuevLeft(t) <= 30 ? 'primary' : ''}" data-act="tuev" data-arg="${t.id}">🔍 TÜV machen (${eur(tuevCost(t))})</button>
      ${A ? `<button class="small" data-act="trailer" data-arg="${t.id}">🚛 ${t.trailer ? 'Anhänger abgeben' : 'Anhänger mieten/kaufen'}</button>` : ''}
    </div>
    <div class="row actions">
      <select id="move${t.id}">${cityOpts('', '<option value="">Leerfahrt nach …</option>')}</select>
      <button class="small" data-act="move" data-arg="${t.id}" ${truckReady(p, t) ? '' : 'disabled'}>Losfahren</button>
      <button class="small bad" data-act="sell" data-arg="${t.id}">Verkaufen (${eur(truckValue(t))})</button>
      ${activePlayers().length > 1 ? `<button class="small" data-act="offerTruck" data-arg="${t.id}" ${tradeOpen(t) ? 'disabled title="Angebot läuft schon"' : ''}>🤝 Mitspieler anbieten</button>` : ''}
    </div>`;
  }
  const driverLine = d ? `<span class="who clickable" data-act="driverCard" data-arg="${d.id}" title="Fahrerkarte ansehen">${avatarSvg(d, 44)} ${esc(d.name)} ${stars(d.skill)}</span>${d.absent ? ` <span class="tag wait">fehlt ${d.absent} T.</span>` : ''}${t.temp > 0 ? ` <span class="tag go">🧑‍✈️ Aushilfe noch ${t.temp} T.</span>` : ''}${d.leaving ? ' <span class="tag stop">kündigt</span>' : ''}`
    : `<span class="bad-t">👷 Kein Fahrer!</span> <a href="#" data-act="tab" data-arg="fahrer">Fahrer einstellen/zuteilen</a>`;
  const away = t.status === 'unterwegs', shop = t.status === 'werkstatt';
  const scene = away ? `<div class="bay-free away">🚚<small>Unterwegs nach ${CITY[t.job.legs[t.job.leg].to].name}</small></div>`
    : `<div class="bay-truck ${shop ? 'lift' : ''}">${truckThumb(t.type, 'big', true, truckLook(p, t))}</div>${shop ? '<div class="bay-shop">🔧 In der Werkstatt</div>' : `<div class="bay-loc">📍 steht in ${CITY[t.city].name}</div>`}`;
  return `<div class="bay ${away ? 'is-away' : ''} ${shop ? 'is-shop' : ''}">
    <div class="bay-scene"><div class="bay-wall"><span class="bay-plate">${esc(t.name)}</span>${tuevPlak(t)}</div><div class="bay-floor"><span class="bay-num">${String(idx + 1).padStart(2, '0')}</span></div>${scene}</div>
    <div class="bay-panel">
      <div class="bp-head"><div><h3>${esc(t.name)} <button class="link small" data-act="rename" data-arg="${t.id}" title="Umbenennen">✏️</button></h3>
        <span class="muted">${T.name}${t.trailer ? ' + Anhänger' : ''} · ${T.klasse} · ${num(S.cap)} t Nutzlast · ${num(Math.round(t.km))} km gefahren</span></div>
        <div class="bp-btns"><button class="small paintbtn" data-act="repaint" data-arg="${t.id}">🎨 Lackieren</button><button class="small paintbtn" data-act="decorate" data-arg="${t.id}">🎀 Schmücken</button></div></div>
      <p>${status}</p>
      ${defectList(t).length || t.alarm ? `<p class="deflist">${defectList(t).map(k => `<span class="tag stop">${DEFECTS[k].icon} ${DEFECTS[k].name}</span>`).join(' ')}${t.alarm ? ' <span class="tag go">🚨 Alarmanlage</span>' : ''}</p>` : ''}
      <p>${driverLine}${mate ? `<br><span class="who clickable" data-act="driverCard" data-arg="${mate.id}" title="Fahrerkarte ansehen">${avatarSvg(mate, 44)} ${esc(mate.name)} ${stars(mate.skill)}</span> ${teamOn(p, t) ? `<span class="tag go">👥 zu zweit: +${Math.round((TEAM_FACTOR - 1) * 100)} % am Tag</span>` : '<span class="tag wait">Beifahrer fehlt</span>'}` : ''}</p>
      ${t.trailer || t.ad ? `<p class="deflist">${t.trailer ? `<span class="tag go">🚛 ${A.name} (${t.trailer.owned ? 'gekauft' : `gemietet, ${eur(A.rentDay)}/Tag`}) · Nutzlast ${num(S.cap)} t</span> ` : ''}${t.ad ? `<span class="tag ad">📢 Werbung für ${esc(t.ad.firm)}: +${eur(t.ad.monthly)}/Monat bis ${fmtDate(t.ad.until)}</span>` : ''}</p>` : ''}
      <p class="deflist">${tuevTag(t)}${t.km > 250000 ? ' <span class="tag wait">🧓 viele Kilometer – öfter Pannen</span>' : ''}</p>
      <div class="gauges">${bar(t.fuel / T.tank * 100, `⛽ Tank (${Math.round(t.fuel)} l)`)}${bar(t.cond, '🔧 Zustand')}${bar(t.tires, '🛞 Reifen')}</div>
      ${actions}
    </div>
  </div>`;
}

function historyChart(p, bare = false) {
  if (p.history.length < 2) return '';
  const vals = p.history.map(h => h.v), max = Math.max(...vals, 1), min = Math.min(0, ...vals);
  const W = 520, H = 160, bw = W / vals.length;
  const y = v => H - (v - min) / (max - min) * H;
  const bars = vals.map((v, i) => `<rect x="${i * bw + 2}" y="${Math.min(y(v), y(0))}" width="${bw - 4}" height="${Math.abs(y(v) - y(0))}" fill="${v >= 0 ? 'var(--brand)' : 'var(--bad)'}" rx="3"><title>${p.history[i].t}: ${eur(v)}</title></rect>`).join('');
  const inner = `<svg viewBox="0 0 ${W} ${H}" class="hist">${bars}</svg>
    <small class="muted">${p.history[0].t} bis ${p.history[p.history.length - 1].t}</small>`;
  return bare ? inner : `<div class="card"><h2>Firmenwert pro Monat</h2>${inner}</div>`;
}

// ---------- Ablauf: Spielerwechsel, Morgenbericht, Entscheidungen ----------
function flushInbox(p) {
  for (const m of p.inbox) { p.log.unshift(m); }
  if (p.log.length > LOG_MAX) p.log.length = LOG_MAX;
  p.inbox = [];
}
function startTurn() {
  render();
  window.scrollTo(0, 0);
  if (!activePlayers().length) { gameOver(); return; }
  const p = curP();
  if (activePlayers().length > 1) {
    const hm = showModal({ title: `<span class="dot big" style="background:${p.color}"></span> ${esc(p.name)} ist dran!`,
      body: `<div class="handoff"><div class="figwrap">${playerSvg(lookOf(p), 150, 'blink')}</div><div><p class="hoco">${logoSvg(logoOf(p), logoColorOf(p), 56)}<b>${esc(companyOf(p))}</b></p><p class="big2">${fmtDate(G.day, true)}</p><p>Bitte jetzt ${esc(p.name)} an den Computer lassen.</p></div></div>`,
      buttons: [{ label: 'Los geht\'s ▶', cls: 'primary', act: () => morning(p) }] });
    talkIn(hm.querySelector('.figwrap'), 'x'.repeat(30));
  } else morning(p);
}
function morning(p) {
  if (!p._filmsDone) {
    p._filmsDone = true;
    const films = scenesOn() ? p.inbox.filter(m => m.anim && SCENES[m.anim.k]).slice(0, 3) : [];
    if (films.length) { playFilms(films, () => morning(p)); return; }
  }
  delete p._filmsDone;
  const r = p.reportNew ? p.lastReport : null;
  setTimeout(() => sayOne(SAY.morning), 400);
  if (!r && !p.inbox.length && typeof wxPaper !== 'function') { pendingFlow(p); return; }   // mit Wetterbericht kommt die Zeitung jeden Tag
  const paperHtml = newspaper(p, r);
  throwPaper(() => {
    const m = showModal({ title: `☀️ Guten Morgen, ${esc(p.name)}! Die Zeitung ist da.`, body: paperHtml, wide: true,
      buttons: [{ label: 'Weiter ▶', cls: 'primary', act: () => { p.reportNew = false; flushInbox(p); save(); render(); pendingFlow(p); } }] });
    m.querySelector('.modal').classList.add('unroll', 'papermodal');
    m.querySelector('.btns').insertAdjacentHTML('beforeend', '<p class="pm-hint">Sie müssen nicht alles lesen – mit „Weiter“ geht es jederzeit zum Spiel.</p>');
  });
}

// ---------- Fahrerkarte ----------
const HOBBIES = ['Angeln', 'Kegeln', 'Gartenarbeit', 'Fußball gucken', 'Briefmarken sammeln', 'Kreuzworträtsel', 'Grillen', 'Modellbau', 'Wandern', 'Radfahren', 'Chorsingen', 'Skat spielen', 'Oldtimer schrauben', 'Backen'];
const FOODS = ['Currywurst mit Pommes', 'Schnitzel', 'Bratkartoffeln mit Spiegelei', 'Rouladen', 'Käsespätzle', 'Erbsensuppe', 'Leberkäs', 'Fischbrötchen', 'Königsberger Klopse', 'Gulasch', 'Pfannkuchen'];
const MUSIC = ['Schlager', 'Rock', 'Country', 'Volksmusik', 'Oldies', 'Radio-Nachrichten', 'Hörbücher', 'Pop'];
const SAYINGS = ['„Lieber 10 Minuten zu früh als eine zu spät.“', '„Kaffee ist der beste Beifahrer.“', '„Wer bremst, verliert – aber nicht den Führerschein.“',
  '„Ein sauberer LKW fährt besser.“', '„Hauptsache, die Ladung kommt heil an.“', '„Ich kenne jeden Rastplatz zwischen Flensburg und Passau.“', '„Stau ist nur eine längere Pause.“'];
// feste, zufällige Angaben zu einem Fahrer (immer gleich für denselben Fahrer)
function driverFacts(d) {
  const r = seeded(hashStr('karte' + d.name + d.id)), pk = a => a[Math.floor(r() * a.length)];
  const home = pk(CITIES).name, hobby = pk(HOBBIES), food = pk(FOODS), music = pk(MUSIC), saying = pk(SAYINGS), years = Math.max(1, Math.min(d.age - 20, Math.round(d.skill * 4 + r() * 6)));
  if (d.disguise && typeof DISGUISES !== 'undefined') { const K = DISGUISES[d.disguise]; return { home: d.disguise === 'alien' ? 'Weit, weit weg' : home, hobby: K.hobby, food: K.food, music: K.music, saying: K.saying, years }; }
  return { home, hobby, food, music, saying, years };
}
function driverCard(id) {
  const p = curP();
  const own = p.drivers.find(x => x.id === id), d = own || G.driverPool.find(x => x.id === id);
  if (!d) return;
  const { home, hobby, food, music, saying, years } = driverFacts(d);
  const t = own && truckOf(p, d);
  const rows = d.boss ? [['Rolle', '👑 Chef der Firma'], ['Können', stars(d.skill)], ['Lohn', 'keiner – Ihnen gehört ja alles!']]
    : [['Alter', `${d.age} Jahre`], ['Wohnt in', home], ['Fährt LKW seit', `${years} Jahren`], ['Können', stars(d.skill)], ['Lohn', `${eur(d.wage)} im Monat`]];
  if (own) rows.push(['Bei Ihnen seit', fmtDate(d.since)]);
  const stats = own ? `<div class="dstats"><div><small>Gefahren</small><b>${num(Math.round(d.km || 0))} km</b></div><div><small>Lieferungen</small><b>${d.deliveries || 0}</b></div>
    <div><small>Stimmung</small><b>${moodIcon(d.mood)} ${Math.round(d.mood)} %</b></div></div>` : '';
  showModal({ title: d.boss ? '🪪 Ihre Fahrerkarte' : own ? '🪪 Fahrerkarte' : '🪪 Bewerbung', wide: true,
    body: `<div class="dcard"><div class="dleft">${avatarSvg(d, 170)}<div class="dname">${esc(d.name)}</div>
        ${t ? `<div class="dtruck">${truckThumb(t.type, 'small', false, truckLook(p, t))}<span>fährt <b>${esc(t.name)}</b></span></div>` : own ? '<p class="muted">fährt zurzeit keinen LKW</p>' : ''}</div>
      <div class="dright"><table class="slim">${rows.map(([a, b]) => `<tr><td class="muted">${a}</td><td>${b}</td></tr>`).join('')}</table>
        ${stats}
        ${d.boss ? '<p>Sie fahren selbst! Mit einem Lehrgang (unter „Fahrer“ → „Mein Team“) bekommen Sie einen Stern mehr.</p>' : `<p>🎣 Hobby: <b>${hobby}</b><br>🍽️ Lieblingsessen: <b>${food}</b><br>📻 Hört im LKW: <b>${music}</b></p>`}
        <div class="perks"><b>Was bringen ${d.skill} Stern${d.skill > 1 ? 'e' : ''}?</b><ul>${starPerks(d.skill).map(x => `<li>${x}</li>`).join('')}</ul></div>
        ${d.boss ? '' : `<p class="saying">${saying}</p>`}</div></div>`,
    buttons: own ? [{ label: 'Schließen', cls: 'primary' }] : [{ label: 'Einstellen', cls: 'good', act: () => ACTIONS.hire(String(d.id)) }, { label: 'Schließen' }] });
}

function pendingFlow(p) {
  if (!p.pending.length) { flushInbox(p); save(); render(); afterTurnStart(); return; }
  const e = p.pending.shift();
  const withFilm = scenesOn() && e.anim && SCENES[e.anim.k];
  const m = showModal({ title: e.title, body: `${withFilm ? '<div class="scenebox"></div>' : e.anim && e.anim.d ? `<div class="center">${avatarSvg(e.anim.d, 120)}</div>` : ''}<p class="big2">${esc(e.text)}</p>`, wide: !!withFilm,
    buttons: e.options.map((label, i) => ({ label: esc(label), cls: i === 0 ? 'primary' : '', act: () => {
      say(label.replace(/\s*\(.*?\)/g, "").trim() + (/[.!?]$/.test(label) ? "" : "!"));
      const res = CHOICES[e.ev](p, e.ctx, i);
      if (res) logNow(p, `${e.title.replace(/^\S+\s/, '')}: ${res}`);
      save();
      if (res) showModal({ title: e.title, body: `<p class="big2">${esc(res)}</p>`, buttons: [{ label: 'OK', cls: 'primary', act: () => pendingFlow(p) }] });
      else pendingFlow(p);
    } })) });
  if (withFilm) playScene(m.querySelector('.scenebox'), e.anim);
}
function afterTurnStart() {
  if (G.goalReached && !G.goalShown) {
    G.goalShown = true; save();
    showModal({ title: '🏆 Ziel erreicht!', body: `<p class="big2">${esc(G.goalReached.name)} hat einen Firmenwert von ${eur(G.goal)} erreicht. Herzlichen Glückwunsch!</p><p>Sie können einfach weiterspielen.</p>`,
      buttons: [{ label: 'Weiterspielen', cls: 'primary' }] });
  }
  const p = curP();
  if (p.bankrupt) { gameOver(); return; }
  if (typeof p2pTurnFlow === 'function') p2pTurnFlow(p);
}
function gameOver() {
  showModal({ title: '😢 Spiel vorbei', body: '<p class="big2">Alle Speditionen sind pleite. Versuchen Sie es noch einmal – vielleicht mit mehr Startgeld!</p>',
    buttons: [{ label: 'Zum Startbildschirm', cls: 'primary', act: () => { G = null; render(); } }] });
}

function feierabend() {
  closeAllModals();
  sayOne(SAY.endday);
  document.querySelectorAll('.endday').forEach(b => b.disabled = true);
  setTimeout(doEndTurn, 1100);
}
function doEndTurn() {
  closeAllModals();
  const before = G.cur, day0 = G.day;
  endTurn();
  UI.tab = 'uebersicht';
  if (scenesOn() && G.day !== day0) dayTransition(G.day).then(startTurn);
  else startTurn();
  return before;
}

// ---------- Grafik-Helfer ----------
const SCENE_KEY = 'brummiKontor.scenes';
const scenesOn = () => localStorage.getItem(SCENE_KEY) !== '0';
function playFilms(list, done) {
  let i = 0;
  const next = () => {
    if (i >= list.length) { done(); return; }
    const m = list[i++];
    const last = i >= list.length;
    const back = showModal({ title: sceneTitle(m.anim), wide: true,
      body: `<div class="scenebox"></div><div class="msg ${m.type}">${esc(m.text)}</div>`,
      buttons: [{ label: last ? 'Weiter ▶' : `Nächstes Filmchen ▶ (${i}/${list.length})`, cls: 'primary', act: next },
        ...(last ? [] : [{ label: 'Alle überspringen', act: done }])] });
    playScene(back.querySelector('.scenebox'), m.anim);
  };
  next();
}
function replayScene(m) {
  if (!m || !m.anim || !SCENES[m.anim.k]) return;
  const back = showModal({ title: sceneTitle(m.anim), wide: true, body: `<div class="scenebox"></div><div class="msg ${m.type}">${esc(m.text)}</div>`,
    buttons: [{ label: '↻ Nochmal', keepOpen: true, act: b => playScene(b.querySelector('.scenebox'), m.anim) }, { label: 'Schließen', cls: 'primary' }] });
  playScene(back.querySelector('.scenebox'), m.anim);
}
// Straßen-Fortschrittsbalken mit kleinem LKW
// Zwischenhalte als Punkte auf der Straße
function stopMarks(job) {
  const total = job.legs.reduce((s, l) => s + l.km, 0); let km = 0;
  return job.legs.slice(0, -1).map((l, i) => { km += l.km; return { pct: km / total * 100, name: CITY[l.to].name, done: i < job.leg, loaded: l.loaded }; }).filter(x => x.loaded);
}
// Ankunft und Frist für jede Ladung, die noch abgeliefert werden muss
function jobEtas(p, t) {
  const job = t.job, L = loadsOf(job);
  const at = to => { let rest = 0; for (const l of job.legs.slice(job.leg)) { rest += l.km - l.done; if (l.loaded && l.to === to) break; } return arrivalDay(rest, truckSpec(t), driverOf(p, t), G.day, truckSpeed(p, t)) + (t.waitDays || 0); };
  if (!L.length) { const to = job.legs[job.legs.length - 1].to; return [{ to, eta: at(to), deadline: null, order: null }]; }
  return L.map(l => ({ to: l.order.to, eta: at(l.order.to), deadline: l.deadline, order: l.order }));
}
function roadBar(t, f, from, to, stops = []) {
  const pct = clamp(f * 100, 0, 100);
  const a = ART[t.type];
  const icon = a ? sideSvg(t.type, truckLook(curP(), t), Math.round((a.side.w) / (a.side.x1 - a.side.x0) * 84), Math.round(a.side.x0 / (a.side.x1 - a.side.x0) * 84)) : '🚚';
  return `<div class="road"><span class="rcity">${CITY[from].name}</span>
    <div class="lane"><div class="done" style="width:${pct}%"></div>${stops.map(s => `<div class="rstop ${s.done ? 'ok' : ''}" style="left:${s.pct}%"><small>${s.done ? '✔ ' : ''}${s.name}</small></div>`).join('')}<div class="rtruck" style="left:${pct}%;transform:translateX(-${pct}%)"><div class="rclip">${icon}</div></div></div>
    <span class="rcity">${CITY[to].name}</span></div>`;
}
// Übersicht aller LKWs mit Bild und Fortschritt
function fleetLive(p, compact = false) {
  return `<div class="fleet ${compact ? 'compact' : ''}">${p.trucks.map(t => {
    const T = TTYPE[t.type], d = driverOf(p, t);
    let line;
    if (t.status === 'unterwegs') {
      const job = t.job, rest = job.legs.slice(job.leg).reduce((s, l) => s + l.km - l.done, 0), total = job.legs.reduce((s, l) => s + l.km, 0);
      const target = job.legs[job.legs.length - 1].to, eta = arrivalDay(rest, truckSpec(t), d, G.day, truckSpeed(p, t)) + t.waitDays;
      line = `${roadBar(t, 1 - rest / total, job.legs[0].from, target, stopMarks(job))}
        <small>${job.order && !job.legs[job.leg].loaded ? `fährt erst leer nach ${CITY[job.legs[job.leg].to].name} zum Beladen · ` : ''}${job.order ? loadedOrders(t).map(o => `${cargoIcon(o.cargo)} ${CARGO[o.cargo].name}`).join(' + ') : 'Leerfahrt'} · ${Math.round((1 - rest / total) * 100)} % geschafft · noch ${num(Math.round(rest))} km · Ankunft ca. <b>${fmtDate(eta)}</b></small>`;
    } else if (t.status === 'werkstatt') line = `<span class="tag wait">🔧 in der Werkstatt</span> in ${CITY[t.city].name}`;
    else line = `<span class="tag">wartet</span> in <b>${CITY[t.city].name}</b>${truckReady(p, t) ? ' <a href="#" data-act="tab" data-arg="auftraege">→ Auftrag suchen</a>' : ''}`;
    return `<div class="fl">${truckThumb(t.type, 'small', true, truckLook(p, t))}<div class="grow"><b>${esc(t.name)}</b>${d ? ` <span class="who clickable" data-act="driverCard" data-arg="${d.id}">${avatarSvg(d, 30)} ${esc(d.name.split(' ')[0])}</span>` : ''}<br>${line}</div></div>`;
  }).join('')}</div>`;
}
const cargoIcon = c => ({ pakete: '📦', stueck: '🧰', moebel: '🛋️', bau: '🧱', lebens: '🥖', tk: '🧊', masch: '⚙️', kraft: '⛽', chemie: '⚗️' })[c] || '📦';

// ---------- Aktionen ----------
const ACTIONS = {
  tab(arg) { UI.tab = arg; render(); window.scrollTo(0, 0); },
  font(arg) { fontSize = clamp(fontSize + Number(arg) * 2, 14, 32); localStorage.setItem(FS_KEY, fontSize); applyFont(); },
  help() { showHelp(); },
  filmShow() { if (typeof filmShow === 'function') filmShow(); },
  setupN(arg) { readSetup(); UI.setup.n = Number(arg); renderSetup(); },
  startGame() {
    readSetup();
    const S = UI.setup;
    const start = () => {
      const name = S.slotName || defaultSlotName();
      newGame({ goal: S.goal, capital: S.capital, players: Array.from({ length: S.n }, (_, i) => ({ name: S.names[i], hq: S.hqs[i], look: S.looks[i], company: S.companies[i], logo: S.logos[i], logoColor: S.logoColors[i] || null })) });
      if (G.slotId) renameSlot(G.slotId, name); else save(name);
      S.slotName = '';
      UI.tab = 'uebersicht'; startTurn();
    };
    start();
  },
  continue() { if (load()) { UI.tab = 'uebersicht'; startTurn(); } else toast('Spielstand konnte nicht geladen werden.'); },
  slots() { showSlots(); },
  saveAsNew() { askSlotName('📑 Als neuen Spielstand speichern', defaultSlotName(), name => {
    if (saveAsNew(name)) { render(); toast(`💾 Gespeichert als „${name}“. Sie spielen jetzt darin weiter – der vorige Spielstand bleibt so, wie er war.`); }
  }); },
  toMain() { save(); G = null; render(); },
  endTurn() {
    const p = curP();
    const ready = p.trucks.filter(t => truckReady(p, t));
    if (p.remindIdle && ready.length && G.orders.some(o => ready.some(t => truckCanTake(t, o)))) {
      showModal({ title: 'Tag wirklich beenden?', body: `<p>${ready.length === 1 ? 'Ein LKW steht' : `${ready.length} LKWs stehen`} noch ohne Auftrag herum: ${ready.map(t => esc(t.name)).join(', ')}.</p><p class="muted small">Diese Frage können Sie im Menü abschalten.</p>`,
        buttons: [{ label: 'Ja, Tag beenden', cls: 'primary', act: feierabend }, { label: 'Aufträge ansehen', act: () => ACTIONS.tab('auftraege') }] });
    } else feierabend();
  },
  tempDriver(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)), d = t && driverOf(p, t); if (!d || !(d.absent > 0)) return;
    showModal({ title: '🧑‍✈️ Aushilfe holen?', body: `<p class="big2">Eine Aushilfe fährt <b>${esc(t.name)}</b>, bis ${esc(d.name)} wieder da ist (${d.absent} Tag(e)).</p><p>Kosten: <b>${eur(tempCost(p, t))}</b> (${eur(TEMP_DAY)} pro Tag).</p>`,
      buttons: [{ label: 'Ja, Aushilfe holen', cls: 'primary', act: () => { if (hireTemp(p, t)) { toast(`Die Aushilfe ist da – ${t.name} kann wieder fahren.`); say('Weiter geht’s!'); } save(); render(); } }, { label: 'Nein, warten' }] });
  },
  addOrder(arg) { const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (t && canLoadMore(t)) loadDialog(p, t, loadedOrders(t)); },
  takeOrder(arg) { orderDialog(curP(), G.orders.find(o => o.id === Number(arg))); },
  cityOrders(arg) { UI.orderCity = arg; ACTIONS.tab('auftraege'); },
  refuel(arg) { const [id, f] = String(arg).split(':'), fr = Number(f) || 1, p = curP(), t = p.trucks.find(x => x.id === Number(id)); const c = refuelTruck(p, t, 1, fr); toast(fuelToast(t, fr, c)); save(); render(); sayOne(SAY.refuel); },
  repair(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)), rc = repairCost(t), c = rc + fixDefects(p, t);
    pay(p, 'repairs', rc); t.cond = 100; t.status = 'werkstatt'; t.workshop = 1;
    if (chance(WORKSHOP_SCAM)) t.scam = true; // ganz selten: die Werkstatt schummelt
    logNow(p, `${t.name} ist für einen Tag in der Werkstatt (${eur(c)}).`); toast(`${t.name} kommt in die Werkstatt.`); render(); sayOne(SAY.repair);
  },
  fixDefects(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (!t || t.status !== 'frei' || !defectList(t).length) return;
    const motor = t.defect.motor, c = repairDefects(p, t);
    toast(motor ? `${t.name} ist bis morgen in der Werkstatt (${eur(c)}).` : `${t.name} ist repariert (${eur(c)}).`); save(); render(); sayOne(SAY.repair);
  },
  alarm(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (!t || t.alarm) return;
    showModal({ title: '🚨 Alarmanlage einbauen?', body: `<p class="big2">Für <b>${eur(ALARM_PRICE)}</b> bekommt <b>${esc(t.name)}</b> eine Alarmanlage.</p><p>Wenn nachts ein Dieb an den LKW geht (Ladung oder Diesel klauen), heult die Sirene los und der Dieb rennt weg – es wird nichts gestohlen.</p>`,
      buttons: [{ label: `Ja, einbauen (${eur(ALARM_PRICE)})`, cls: 'primary', act: () => { if (buyAlarm(p, t)) { toast(`${t.name} hat jetzt eine Alarmanlage.`); say('Sicher ist sicher!'); } else toast('Dafür reicht das Geld nicht.'); save(); render(); } }, { label: 'Nein, danke' }] });
  },
  tires(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)), c = TTYPE[t.type].tires;
    pay(p, 'repairs', c); t.tires = 100; logNow(p, `${t.name} hat neue Reifen bekommen (${eur(c)}).`); toast('Neue Reifen montiert.'); render(); sayOne(SAY.tires);
  },
  move(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)), sel = document.getElementById('move' + t.id);
    if (!sel || !sel.value) { toast('Bitte zuerst eine Stadt auswählen.'); return; }
    if (sel.value === t.city) { toast('Der LKW steht schon dort.'); return; }
    sendEmpty(p, t, sel.value); render(); sayOne(SAY.move);
  },
  sell(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg)), v = truckValue(t);
    showModal({ title: `${esc(t.name)} verkaufen?`, body: `<p>Sie bekommen <b>${eur(v)}</b> für den ${TTYPE[t.type].name}.</p>${driverOf(p, t) ? `<p>${esc(driverOf(p, t).name)} bleibt in der Firma und kann einen anderen LKW fahren.</p>` : ''}`,
      buttons: [{ label: 'Ja, verkaufen', cls: 'bad', act: () => {
        const d = driverOf(p, t); if (d) d.truckId = null;
        p.trucks = p.trucks.filter(x => x !== t); earn(p, v, 'sales');
        logNow(p, `${t.name} (${TTYPE[t.type].name}) wurde für ${eur(v)} verkauft.`); save(); render(); sayOne(SAY.sell);
      } }, { label: 'Abbrechen' }] });
  },
  rename(arg) {
    const p = curP(), t = p.trucks.find(x => x.id === Number(arg));
    showModal({ title: 'LKW umbenennen', body: `<input id="renameInput" maxlength="18" value="${esc(t.name)}" style="width:100%">`,
      buttons: [{ label: 'Speichern', cls: 'primary', act: m => { const v = m.querySelector('#renameInput').value.trim(); if (v) t.name = v; save(); render(); } }, { label: 'Abbrechen' }] });
    setTimeout(() => { const i = document.getElementById('renameInput'); if (i) { i.focus(); i.select(); } }, 30);
  },
  renameSpouse() {
    const p = curP(), sp = p.spouse; if (!sp) return;
    const keepName = b => { const v = b.querySelector('#spName').value.trim(); if (v) sp.name = v; };
    showModal({ title: '💍 Ihr Ehepartner', body: `<div style="display:flex;justify-content:center">${playerSvg(spouseLookOf(sp), 150, 'blink')}</div>
      <p>Verheiratet seit ${fmtDate(sp.since)}</p>
      <p class="small muted">Ab und zu wünscht sich ${esc(sp.name)} etwas. Wer Nein sagt, riskiert die Scheidung – mit Abfindung und Unterhalt! Man weiß nie, welches Nein das eine zu viel ist …</p>
      <label>Name<br><input id="spName" maxlength="24" value="${esc(sp.name)}" style="font-size:1.2rem;padding:.4rem .6rem;width:100%"></label>`,
      buttons: [{ label: '🎨 Aussehen ändern', act: b => { keepName(b); save(); render();
          openCreator(spouseLookOf(sp), sp.name, L => { sp.look = L; sp.g = L.g; save(); render(); toast(`${sp.name} hat ein neues Aussehen!`); ACTIONS.renameSpouse(); },
            ['Hallo Schatz!', 'Gefalle ich dir so?', 'Na, wie sehe ich aus?', 'Für dich mach ich mich doch gern schick!']); } },
        { label: 'Speichern', cls: 'primary', act: b => { keepName(b); save(); render(); } }, { label: 'Schließen' }] });
  },
  toggleLog() { UI.logAll = !UI.logAll; render(); },
  toNewGame() { const el = document.getElementById('newgame'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  driverTab(arg) { UI.driverTab = arg; render(); },
  skipApplicant(arg) { const p = curP(); p.skipped = [...(p.skipped || []), Number(arg)]; save(); render(); toast('Absage verschickt.'); },
  hire(arg) {
    const p = curP(), d = G.driverPool.find(x => x.id === Number(arg)); if (!d) return;
    G.driverPool = G.driverPool.filter(x => x !== d);
    d.since = G.day; d.mood = clamp(d.mood + 10, 0, 100);
    const free = p.trucks.find(t => !driverOf(p, t) && t.status !== 'unterwegs');
    d.truckId = free ? free.id : null;
    p.drivers.push(d);
    logNow(p, `${d.name} wurde eingestellt${free ? ` und fährt ${free.name}` : ''}.`, 'good'); save(); render(); sayOne(SAY.hire);
  },
  fire(arg) {
    const p = curP(), d = p.drivers.find(x => x.id === Number(arg)); if (!d || d.boss) return;
    showModal({ title: `${esc(d.name)} entlassen?`, body: `<p>Abfindung: <b>${eur(d.wage)}</b> (ein Monatslohn).</p>`,
      buttons: [{ label: 'Ja, entlassen', cls: 'bad', act: () => { pay(p, 'wages', d.wage); p.drivers = p.drivers.filter(x => x !== d); logNow(p, `${d.name} wurde entlassen.`); save(); render(); sayOne(SAY.fire); } }, { label: 'Abbrechen' }] });
  },
  loan(arg) { const p = curP(), v = Number(arg); if (p.loan + v > creditLimit(p)) return; p.loan += v; p.cash += v; logNow(p, `Kredit über ${eur(v)} aufgenommen.`); save(); render(); sayOne(SAY.loan); bankSay(pick(BANK_SAY.loan)); },
  repay(arg) { const p = curP(); const v = arg === 'all' ? p.loan : Math.min(Number(arg), p.loan); if (p.cash < v) return; p.loan -= v; p.cash -= v; logNow(p, `${eur(v)} Kredit zurückgezahlt.`); save(); render(); sayOne(SAY.repay); bankSay(pick(BANK_SAY.repay)); },
  toggleIns() { const p = curP(); p.insured = !p.insured; logNow(p, p.insured ? 'Versicherung abgeschlossen.' : 'Versicherung gekündigt.'); save(); render(); sayOne(p.insured ? SAY.insOn : SAY.insOff); bankSay(pick(p.insured ? BANK_SAY.insOn : BANK_SAY.insOff)); },
  toggleRemind() { const p = curP(); p.remindIdle = !p.remindIdle; save(); render(); },
  toggleScenes() { localStorage.setItem(SCENE_KEY, scenesOn() ? '0' : '1'); render(); },
  toggleSound() { SFX.toggle(); render(); },
  view360(arg) { const [tid, paint, logo, lc, deco, ad] = String(arg).split('|'); open360(tid, paint ? { paint, logo: logo === '' ? null : Number(logo), lc, deco: typeof decoParse === 'function' ? decoParse(deco) : null, ad: ad || null } : null); },
  driverCard(arg) { driverCard(Number(arg)); },
  replayLog(arg) { replayScene(curP().log[Number(arg)]); },
  replayInbox(arg) { replayScene(curP().inbox[Number(arg)]); },
  dealBuy(arg) { dealerQuickBuy(arg); },
  dealNeg(arg) { dealerNegotiate(arg); },
  mapZoom(arg) { mapZoomBy(Number(arg)); },
  editLook() { const p = curP(); openCreator(lookOf(p), p.name, L => { p.look = L; save(); render(); say('So gefalle ich mir!'); }); },
  setupLogo(arg) { readSetup(); const i = Number(arg), S = UI.setup; openLogoPicker(S.logos[i], S.logoColors[i] || PLAYER_COLORS[i], `🏷️ Logo für ${esc(S.companies[i])}`, (n, c) => { S.logos[i] = n; S.logoColors[i] = c; renderSetup(); }); },
  editCompany() {
    const p = curP(); let logo = logoOf(p), lc = logoColorOf(p);
    const m = showModal({ title: '🏷️ Firma & Logo', body: `<div class="compedit"><button class="sfig" id="ceLogo">${logoSvg(logo, lc, 96)}<small>Logo & Farbe ändern</small></button>
      <label>Name der Firma<input id="ceName" maxlength="28" value="${esc(companyOf(p))}"></label></div>
      <p class="small muted">Das Logo steht auch auf allen Ihren LKWs.</p>`,
      buttons: [{ label: 'Speichern', cls: 'primary', act: b => { p.company = b.querySelector('#ceName').value.trim() || companyOf(p); p.logo = logo; p.logoColor = lc; save(); render(); say('Schickes neues Firmenschild!'); } }, { label: 'Abbrechen' }] });
    m.querySelector('#ceLogo').onclick = () => openLogoPicker(logo, lc, '🏷️ Logo aussuchen', (n, c) => {
      logo = n; lc = c; p.logo = n; p.logoColor = c; save(); render();
      m.querySelector('#ceLogo').innerHTML = `${logoSvg(n, c, 96)}<small>Logo & Farbe ändern</small>`; toast('💾 Neues Logo gespeichert!');
    }, '💾 Speichern');
  },
  repaint(arg) { const p = curP(), t = p.trucks.find(x => x.id === Number(arg)); if (t) choosePaint(p, t, false); },
  setupRandom(arg) { readSetup(); const i = Number(arg), S = UI.setup; randomStartPlayer(S, i, S.companies.filter((c, j) => j !== i)); renderSetup(); },
  setupLook(arg) { readSetup(); const i = Number(arg), S = UI.setup; openCreator(S.looks[i], S.names[i], L => { S.looks[i] = L; renderSetup(); }); },
  saveNow() { save(); toast('💾 Gespeichert! Sie können jederzeit aufhören und später weiterspielen.'); },
  saveFile() {
    const blob = new Blob([JSON.stringify(G)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `wolters-trucking-${fmtDate(G.day).replace(/\W+/g, '-')}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  loadFile() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const g = JSON.parse(r.result); if (!validGame(g)) throw 0;
          if (G) save();
          G = g; G.slotId = null; migrate();
          const name = 'Aus Datei: ' + f.name.replace(/\.json$/i, '').slice(0, 30);
          save(name); UI.tab = 'uebersicht'; closeAllModals(); startTurn(); toast(`Spielstand geladen und als „${name}“ gespeichert.`);
        }
        catch (e) { toast('Diese Datei ist kein Wolters-Trucking-Spielstand.'); }
      };
      r.readAsText(f);
    };
    inp.click();
  },
};
const CHANGES = {
  orderCity(v) { UI.orderCity = v; render(); },
  orderSort(v) { UI.orderSort = v; render(); },
  assign(v, arg) {
    const p = curP(), d = p.drivers.find(x => x.id === Number(arg));
    const target = v ? p.trucks.find(t => t.id === Number(v)) : null;
    if (target) { const others = driversOf(p, target).filter(x => x !== d); if (others.length >= 2) others[1].truckId = null; }
    d.truckId = target ? target.id : null; save(); render();
    if (target && driversOf(p, target).length === 2) toast(`👥 ${target.name} fährt jetzt zu zweit – ${Math.round((TEAM_FACTOR - 1) * 100)} % weiter am Tag!`);
  },
};

const tankCell = (t, need) => {
  const T = TTYPE[t.type], full = t.fuel >= T.tank - 1;
  const st = t.fuel >= need ? '<small class="good-t">reicht</small>' : full ? '<small class="warn-t">unterwegs Tankstopp</small>' : '<small class="bad-t">⚠ reicht nicht!</small>';
  return `⛽ <b>${Math.round(t.fuel / T.tank * 100)} %</b><br>${st}`;
};
// ---------- Mehrere Aufträge auf einem LKW ----------
// Balken: Wie voll ist der LKW?
function loadBar(t, list) {
  const cap = truckSpec(t).cap, sum = tonsOf(list), free = r1(cap - sum);
  return `<div class="loadbar">${list.map((o, i) => `<i class="l${i}" style="width:${o.weight / cap * 100}%">${o.weight / cap > 0.09 ? `${num(o.weight)} t` : ''}</i>`).join('')}${free > 0 ? `<span>${free / cap > 0.17 ? `${num(free)} t frei` : ''}</span>` : ''}</div>
    <small><b>${num(sum)} t</b> von ${num(cap)} t geladen${free > 0 ? ` – noch <b>${num(free)} t</b> frei` : ' – der LKW ist voll!'}</small>`;
}
// Ladung zusammenstellen: Aufträge dazunehmen und die Reihenfolge bestimmen
function loadDialog(p, t, list) {
  const held = canLoadMore(t) ? loadedOrders(t).map(o => o.id) : [];
  const m = showModal({ title: `🚚 Ladung für ${esc(t.name)}`, wide: true, body: '<div class="loaddlg"></div>',
    buttons: [{ label: '🚚 So losfahren', cls: 'good', keepOpen: true, act: () => go() }, { label: 'Abbrechen' }] });
  const box = m.querySelector('.loaddlg');
  const go = () => {
    if (!acceptLoads(p, t, list)) { m.remove(); toast('Das geht leider nicht mehr – ein Auftrag ist schon weg.'); render(); return; }
    m.remove(); save(); render(); toast(list.length > 1 ? `${t.name} fährt mit ${list.length} Aufträgen los! 🚚` : `${t.name} fährt los! 🚚`); sayOne(SAY.order);
  };
  const lateTxt = i => !i.late ? `<span class="good-t">✔ pünktlich</span> <span class="muted">(Frist ${fmtDate(i.due)})</span>` : i.o.timed ? '<span class="bad-t">⚠ zu spät – Strafe!</span>' : `<span class="bad-t">⚠ ${i.late} Tag${i.late > 1 ? 'e' : ''} zu spät – weniger Geld</span>`;
  const draw = () => {
    const plan = loadPlan(p, t, list), best = bestLoadPlan(p, t, list), S = plan.stops, gain = best.profit - plan.profit;
    list = plan.list;
    const cand = ordersFitting(p, t, list).map(o => ({ o, plus: bestLoadPlan(p, t, [...list, o]).profit - best.profit })).sort((a, b) => b.plus - a.plus).slice(0, 10);
    const free = r1(truckSpec(t).cap - tonsOf(list));
    box.innerHTML = `${loadBar(t, list)}
      <h3>${S.length > 1 ? '🔀 Reihenfolge: Wohin zuerst?' : '📍 Die Fahrt'}</h3>
      <ol class="stops">${S.map((s, k) => `<li><i>${k + 1}</i><div class="sbody"><b>${CITY[s.to].name}</b> <small class="muted">${num(s.km)} km · Ankunft ${fmtDate(s.arrive)}</small>
        ${s.items.map(i => `<div class="sitem"><span>${cargoIcon(i.o.cargo)} ${i.o.timed ? '⏱️ ' : ''}${CARGO[i.o.cargo].name}, <b>${num(i.o.weight)} t</b><br><small>${lateTxt(i)}</small></span><b class="sp ${i.amount < 0 ? 'bad-t' : ''}">${eur(i.amount)}</b>${held.includes(i.o.id) || list.length < 2 ? '' : `<button class="small" data-off="${i.o.id}" title="Diesen Auftrag wieder abladen">✕ weglassen</button>`}</div>`).join('')}</div>
        ${k ? `<button class="sup" data-up="${k}">⬆ ${k === 1 ? 'Zuerst' : 'Früher'} fahren</button>` : S.length > 1 ? '<span class="sfirst">fährt zuerst</span>' : ''}</li>`).join('')}</ol>
      ${S.length > 1 ? gain > 5 ? `<button class="bestseq" data-best>⭐ Beste Reihenfolge nehmen (+${eur(gain)})</button>` : '<p class="good-t bestseq-ok">⭐ Diese Reihenfolge lohnt sich am meisten.</p>' : ''}
      <div class="ssum"><div><small>Strecke</small><b>${num(plan.km)} km</b></div><div><small>Dauer</small><b>${plan.days} Tag${plan.days === 1 ? '' : 'e'}</b></div><div><small>Diesel + Maut</small><b>${eur(plan.cost)}</b></div><div><small>Gewinn ca.</small><b class="${plan.profit < 0 ? 'bad-t' : 'good-t'}">${eur(plan.profit)}</b></div><div>${tankCell(t, plan.fuelL)}</div></div>
      <div class="ofuel">${fuelButtons(p, t, f => `data-fuel="${t.id}" data-frac="${f}"`)}</div>
      ${tuevOk(t) ? '' : '<p class="bad-t">⚠️ Dieser LKW hat keinen gültigen TÜV – Polizei!</p>'}
      <h3>➕ Was passt noch dazu?</h3>
      ${cand.length ? `<div class="addlist">${cand.map(({ o, plus }) => `<button class="addopt ${o.timed ? 'timed' : ''}" data-add="${o.id}"><span class="ai">${cargoIcon(o.cargo)}</span>
          <span class="at"><b>${o.timed ? '⏱️ ' : ''}${num(o.weight)} t ${CARGO[o.cargo].name} nach ${CITY[o.to].name}</b><small>${esc(o.firm)} zahlt ${eur(payFor(p, o))}${o.timed ? ` · Zeitauftrag bis ${fmtDate(o.due)}` : ''}</small></span>
          <span class="ap"><b class="${plus < 0 ? 'bad-t' : 'good-t'}">${plus < 0 ? '' : '+'}${eur(plus)}</b><small>Gewinn</small></span></button>`).join('')}</div>`
        : `<p class="muted">${free <= 0 ? 'Der LKW ist voll.' : list.length >= MAX_LOADS ? `Mehr als ${MAX_LOADS} Aufträge auf einmal gehen nicht.` : `Für die freien ${num(free)} t gibt es in ${CITY[t.city].name} gerade keinen passenden Auftrag.`}</p>`}
      <p class="muted small">Für jeden weiteren Auftrag geben Ihnen die Kunden einen Tag mehr Zeit (nur bei Zeitaufträgen nicht).</p>`;
    box.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const G2 = S.map(s => s.items.map(i => i.o)), k = Number(b.dataset.up); [G2[k - 1], G2[k]] = [G2[k], G2[k - 1]]; list = G2.flat(); draw(); });
    box.querySelectorAll('[data-off]').forEach(b => b.onclick = () => { list = list.filter(o => o.id !== Number(b.dataset.off)); draw(); });
    box.querySelectorAll('[data-best]').forEach(b => b.onclick = () => { list = best.list; draw(); });
    box.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      const o = G.orders.find(x => x.id === Number(b.dataset.add)); if (!o) return draw();
      list = gain <= 5 ? bestLoadPlan(p, t, [...list, o]).list : [...list, o]; draw(); m.querySelector('.modal').scrollTo({ top: 0, behavior: 'smooth' });
    });
    box.querySelectorAll('[data-fuel]').forEach(b => b.onclick = () => { const fr = Number(b.dataset.frac) || 1, c = refuelTruck(p, t, 1, fr); toast(fuelToast(t, fr, c)); sayOne(SAY.refuel); save(); render(); draw(); });
  };
  draw();
}

function orderDialog(p, o) {
  if (!o) { toast('Dieser Auftrag ist leider nicht mehr da.'); render(); return; }
  const able = p.trucks.filter(t => truckReady(p, t) && truckCanTake(t, o));
  const here = able.filter(t => t.city === o.from).map(t => ({ t, plan: tripPlan(p, t, o) }));
  const away = able.filter(t => t.city !== o.from).map(t => ({ t, km: distKm(t.city, o.from) })).sort((a, b) => a.km - b.km);
  const from = CITY[o.from].name;
  const joinable = p.trucks.filter(t => canJoin(t, o));
  const fuelBtn = t => TTYPE[t.type].tank - t.fuel < 1 ? '' : `<div class="ofuel">${fuelButtons(p, t, f => `data-fuel="${t.id}" data-frac="${f}"`)}</div>`;
  const moreBtn = t => { const n = ordersFitting(p, t, [o]).length; return n ? `<button data-more="${t.id}">➕ Noch mehr mitnehmen<br><small>${n} ${n === 1 ? 'Auftrag passt' : 'Aufträge passen'} dazu</small></button>` : ''; };
  const hereRows = here.map(({ t, plan }) => `<tr>
    <td><b>${esc(t.name)}</b><br><small class="muted">${TTYPE[t.type].name}${t.trailer ? ' + Anhänger' : ''} · lädt bis ${num(truckSpec(t).cap)} t${teamOn(p, t) ? ' · 👥 zu zweit' : ''}</small>${tuevOk(t) ? '' : '<br><small class="bad-t">⚠️ ohne TÜV – Polizei!</small>'}</td>
    <td>${tankCell(t, plan.fuelL)}</td>
    <td>${fmtDate(plan.arrive)}<br><small class="muted">${plan.days} Tag(e)</small>${o.timed ? (plan.arrive > o.due ? '<br><small class="bad-t">⚠ zu spät – Strafe!</small>' : '<br><small class="good-t">✔ pünktlich</small>') : ''}</td>
    <td class="r">${eur(plan.fuelCost + plan.maut)}<br><small class="muted">Diesel + Maut</small></td>
    <td class="r"><b class="${plan.profit < 0 ? 'bad-t' : 'good-t'}">${eur(plan.profit)}</b></td>
    <td class="obtns">${fuelBtn(t)}<button class="good" data-pick="${t.id}">Losfahren</button>${moreBtn(t)}</td></tr>`).join('');
  const joinRows = joinable.map(t => `<div class="joinrow"><div><b>${esc(t.name)}</b> fährt heute nach ${[...new Set(loadedOrders(t).map(x => CITY[x.to].name))].join(' und ')}${loadBar(t, loadedOrders(t))}</div>
    <button class="good" data-join="${t.id}">➕ Dazuladen</button></div>`).join('');
  const awayRows = away.map(({ t, km }) => {
    const arr = arrivalDay(km, truckSpec(t), driverOf(p, t), G.day, truckSpeed(p, t)), late = arr > o.offerUntil;
    return `<tr><td><b>${esc(t.name)}</b><br><small class="muted">${TTYPE[t.type].name}</small></td>
      <td>${CITY[t.city].name}<br><small class="muted">${num(km)} km leer</small></td>
      <td>${tankCell(t, km * truckSpec(t).cons / 100)}</td>
      <td>${fmtDate(arr)}${late ? `<br><small class="bad-t">⚠ zu spät – Auftrag gilt nur bis ${fmtDate(o.offerUntil)}</small>` : ''}</td>
      <td class="obtns">${fuelBtn(t)}<button data-empty="${t.id}">🚚 Leerfahrt nach ${from}</button></td></tr>`;
  }).join('');
  const m = showModal({ title: `📦 Auftrag: ${from} → ${CITY[o.to].name}`, wide: true,
    body: `<p><b>${CARGO[o.cargo].name}</b>, ${num(o.weight)} t, ${num(o.km)} km · Auftraggeber: ${esc(o.firm)} · Bezahlung: <b>${eur(payFor(p, o))}</b></p>
      ${o.timed ? `<p class="otimed">⏱️ <b>Zeitauftrag!</b> Die Ware muss spätestens am <b>${fmtDate(o.due)}</b> in ${CITY[o.to].name} sein. Dafür gibt es besonders viel Geld. Kommt sie zu spät, zahlt ${esc(o.firm)} nichts – und Sie müssen eine Strafe von <b>${eur(round10(o.pay * TIMED_FINE))}</b> zahlen. Das Angebot gilt nur heute.</p>`
        : `<p class="muted small">Die Ware wird in <b>${from}</b> abgeholt. Lieferfrist: geplante Ankunft + ${o.slack} Tag(e) Puffer. Angebot gilt bis ${fmtDate(o.offerUntil)}</p>`}
      ${here.length ? `<h3>🚚 Ihre LKWs in ${from}</h3><table><thead><tr><th>LKW</th><th>Tank</th><th>Ankunft</th><th class="r">Kosten</th><th class="r">Gewinn ca.*</th><th></th></tr></thead><tbody>${hereRows}</tbody></table>
        <p class="muted small">* nach Diesel, Maut und anteiligem Fahrerlohn. Getankt wird nur, wenn Sie auf „¼ Tank“, „½ Tank“ oder „Voll“ klicken!</p>`
      : joinable.length ? '' : `<p class="ohint">📍 In <b>${from}</b> steht gerade kein passender freier LKW. Schicken Sie erst einen LKW leer dorthin – dann können Sie den Auftrag annehmen, wenn er noch da ist.</p>`}
      ${joinable.length ? `<h3>➕ Auf diesem LKW ist noch Platz</h3>${joinRows}` : ''}
      ${away.length ? `<h3>${here.length ? 'Oder einen' : 'Einen'} LKW leer nach ${from} schicken</h3>
        <table><thead><tr><th>LKW</th><th>Steht in</th><th>Tank</th><th>Ankunft in ${from}</th><th></th></tr></thead><tbody>${awayRows}</tbody></table>
        <p class="muted small">Achtung: Der Auftrag wird nicht reserviert. Ein Mitspieler kann ihn vorher wegschnappen.</p>` : ''}
      ${!able.length && !joinable.length ? '<p class="bad-t">Sie haben keinen passenden freien LKW mit Fahrer für diesen Auftrag.</p>' : ''}`,
    buttons: [{ label: 'Schließen' }] });
  const truck = b => p.trucks.find(x => x.id === Number(b));
  m.querySelectorAll('[data-fuel]').forEach(b => b.onclick = () => {
    const t = truck(b.dataset.fuel), fr = Number(b.dataset.frac) || 1, c = refuelTruck(p, t, 1, fr); toast(fuelToast(t, fr, c)); sayOne(SAY.refuel);
    save(); m.remove(); render(); orderDialog(p, G.orders.find(x => x.id === o.id));
  });
  m.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    const t = truck(b.dataset.pick);
    if (!G.orders.includes(o)) { m.remove(); toast('Auftrag nicht mehr verfügbar.'); render(); return; }
    if (!acceptOrder(p, t, o, false)) return;
    m.remove(); save(); render(); toast(`${t.name} fährt los! 🚚`); sayOne(SAY.order);
  });
  m.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { const t = truck(b.dataset.more); m.remove(); loadDialog(p, t, [o]); });
  m.querySelectorAll('[data-join]').forEach(b => b.onclick = () => { const t = truck(b.dataset.join); m.remove(); loadDialog(p, t, bestLoadPlan(p, t, [...loadedOrders(t), o]).list); });
  m.querySelectorAll('[data-empty]').forEach(b => b.onclick = () => {
    const t = truck(b.dataset.empty);
    sendEmpty(p, t, o.from); m.remove(); save(); render(); toast(`${t.name} fährt leer nach ${from}.`); sayOne(SAY.move);
  });
}

function showHelp() {
  showModal({ title: '❓ So wird gespielt', wide: true, body: `
    <ol class="help">
      <li><b>Ziel:</b> Bauen Sie eine erfolgreiche Spedition auf. Ihr Firmenwert ist Geld + Wert der LKWs − Schulden.</li>
      <li><b>Aufträge:</b> Unter „Aufträge“ suchen Sie eine Ladung aus und klicken auf „Annehmen“. Dann wählen Sie den LKW, der fahren soll. Jeder LKW kann nur bestimmte Waren laden (z. B. braucht Tiefkühlware einen Kühl-LKW).</li>
      <li><b>Wetter:</b> Lesen Sie morgens in der Zeitung oder auf der Karte (🌦️ Wetter: heute/morgen), wo Nebel, Glätte, Sturm oder Baustellen sind. Fährt ein LKW durch so ein Gebiet, drohen Verspätung und Schäden.</li>
      <li><b>Defekte:</b> Ganz selten geht am LKW etwas kaputt (Motor, Fensterheber, Klimaanlage, Scheinwerfer). Das sehen Sie rot auf der LKW-Karte im Fuhrpark. Steht der LKW frei, können Sie ihn dort <b>reparieren</b> lassen – sonst gibt es Ärger: mehr Diesel, schwitzende oder frierende Fahrer, Bußgeld von der Polizei.</li>
      <li><b>Alarmanlage:</b> Für 1.000 € pro LKW (im Fuhrpark). Dann haben Diebe keine Chance mehr.</li>
      <li><b>Fahrer fehlt?</b> Ist ein Fahrer krank, im Urlaub oder auf Lehrgang, können Sie auf der Übersicht eine <b>Aushilfe</b> holen (190 € pro Tag). Dann fährt der LKW weiter.</li>
      <li><b>Tag beenden:</b> Wenn alles erledigt ist, klicken Sie oben rechts auf „Tag beenden“. Dann fahren die LKWs, und am nächsten Morgen erfahren Sie, was passiert ist.</li>
      <li><b>Händler:</b> Neue LKWs kaufen Sie bei Ronny Rabatt. Seine Preise ändern sich jeden Tag. Sie können sofort kaufen oder verhandeln – aber wer zu wenig bietet, wird beschimpft!</li>
      <li><b>Ihre Figur:</b> Links sehen Sie immer Ihre eigene Figur. Sie sagt, was Sie gerade tun. Unter „Figur ändern“ können Sie sie neu gestalten.</li>
      <li><b>Karte:</b> Mit „＋ näher“ und „－ weiter weg“ oder dem Mausrad zoomen, mit gedrückter Maustaste verschieben.</li>
      <li><b>Fuhrpark:</b> Hier tanken Sie, bringen LKWs in die Werkstatt, kaufen neue Reifen oder verkaufen LKWs. Schlechter Zustand und alte Reifen führen zu Pannen!</li>
      <li><b>Abholen nur vor Ort:</b> Einen Auftrag kann nur ein LKW annehmen, der in der Abholstadt steht. Sonst schicken Sie ihn zuerst mit „Leerfahrt hin“ dorthin – der Auftrag wird aber nicht reserviert.</li>
      <li><b>📦📦 Mehrere Aufträge auf einmal:</b> Ein LKW kann bis zu ${MAX_LOADS} Aufträge aus derselben Stadt mitnehmen, solange das Gewicht passt. Ein 7,5-Tonner trägt 7,5 t – also zum Beispiel zweimal 3 t oder einmal 7 t. Beim Auftrag auf „Noch mehr mitnehmen“ klicken und selbst bestimmen, wohin zuerst gefahren wird.</li>
      <li><b>Tanken nicht vergessen!</b> Getankt wird nur, wenn Sie tanken – einen Viertel-Tank, einen halben Tank oder voll. Wer mit zu wenig Diesel losfährt, bleibt liegen und muss den Pannendienst bezahlen.</li>
      <li><b>Wetterbericht:</b> In der Zeitung steht, wo heute und morgen Unwetter, Glätte oder Staus sind. Mit „Heute Pause machen“ kann ein LKW das abwarten.</li>
      <li><b>Fahrer:</b> Jeder LKW braucht einen Fahrer. Fahrer wollen fair bezahlt werden – sonst kündigen sie. <b>Sie selbst</b> sind auch Fahrer (ohne Lohn) und können mit einem Lehrgang besser werden.</li>
      <li><b>Zu zweit fahren:</b> Teilen Sie einem LKW zwei Fahrer zu (unter „Fahrer“). Dann muss keiner Pause machen, und der LKW kommt viel weiter am Tag – dafür zahlen Sie zwei Löhne.</li>
      <li><b>Anhänger:</b> Der 4-Tonner, der 7,5-Tonner und die 12-Tonner können im Fuhrpark einen Anhänger mieten oder kaufen. Dann passen größere Ladungen drauf – das bringt mehr Geld. Dafür wird der LKW etwas langsamer und braucht mehr Diesel.</li>
      <li><b>Firmensitz & Miete:</b> Die Büromiete ist in jeder Stadt anders. Im Fuhrpark unter „Firma ausbauen“ können Sie umziehen. Manchmal bietet eine Stadt auch von selbst einen günstigen Umzug an.</li>
      <li><b>Werbung auf LKWs:</b> Haben Sie einen guten Ruf, fragen Firmen, ob sie auf Ihren LKWs Werbung machen dürfen. Das bringt jeden Monat Geld – je besser der Ruf, desto mehr.</li>
      <li><b>🔍 TÜV:</b> Jeder LKW braucht eine gültige TÜV-Plakette. Sie hält ein Jahr; das Erneuern kostet Geld (im Fuhrpark). Ist der Zustand unter 60 %, kann der Prüfer ablehnen – vorher in die Werkstatt! Wer ohne TÜV fährt, riskiert eine Polizeikontrolle: Bußgeld, und der LKW wird für ein paar Tage aus dem Verkehr gezogen.</li>
      <li><b>🧓 Kilometerstand:</b> Je mehr Kilometer ein LKW gefahren ist, desto öfter gibt es Pannen und Defekte. Alte LKWs lieber rechtzeitig verkaufen.</li>
      <li><b>🤝 Handel unter Spielern:</b> Bei mehreren Spielern können Sie im Fuhrpark einen LKW einem Mitspieler anbieten – oder beim Händler unter „LKWs Ihrer Mitspieler“ ein Kaufangebot machen. Der andere entscheidet, wenn er dran ist.</li>
      <li><b>⏱️ Zeitaufträge:</b> Selten gibt es Aufträge mit fester, knapper Frist. Sie zahlen viel mehr als normale Aufträge und gelten nur am selben Tag. Kommt die Ware zu spät, zahlt die Firma nichts – und Sie müssen die Hälfte des Lohns als Strafe zahlen.</li>
      <li><b>Bank:</b> Kredite helfen beim Kauf neuer LKWs. Die Versicherung schützt vor teuren Unfällen und Diebstahl.</li>
      <li><b>Kosten:</b> Diesel und Maut zahlen Sie beim Fahren. Löhne, Versicherung, Steuern und Büro werden am Monatsanfang abgebucht.</li>
      <li><b>Sonntags</b> dürfen LKWs über 7,5 t nicht fahren. Im Winter kann Schnee alles verlangsamen.</li>
      <li><b>Zufälle:</b> Staus, Pannen, Blitzer, kranke Fahrer, Lohnforderungen, Sonderaufträge … Manchmal müssen Sie entscheiden, was passieren soll.</li>
      <li><b>Mehrere Spieler:</b> Alle spielen abwechselnd am selben Computer. Wer zuerst einen Auftrag nimmt, bekommt ihn.</li>
      <li><b>Pleite:</b> Ist das Konto drei Monatsanfänge hintereinander im Minus, ist die Firma pleite.</li>
    </ol>
    <p class="muted">Mit „A−“ und „A+“ oben können Sie die Schrift kleiner oder größer machen. Das Spiel speichert automatisch.</p>` });
}

// ---------- Ereignisse verbinden ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.closest('.modal') && !el.closest('.mbody')) return;
  e.preventDefault();
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el.dataset.arg);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const fn = CHANGES[el.dataset.change];
  if (fn) fn(el.value, el.dataset.arg);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') { const m = modalRoot.lastElementChild; if (m && document.activeElement && document.activeElement.id === 'renameInput') { const b = m.querySelector('.btns button.primary'); if (b) b.click(); } }
});

// ---------- Start ----------
render();
