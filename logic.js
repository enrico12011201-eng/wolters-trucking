'use strict';
// =====================================================================
//  Wolters Trucking – Spiellogik (Tagesablauf, Aufträge, Ereignisse)
// =====================================================================

const SAVE_KEY = 'brummiKontor.save.v1';
const START_DATE = new Date(2025, 0, 2); // Donnerstag, 2. Januar
const PLAYER_COLORS = ['#e8772e', '#2f7fd1', '#2f8a4a', '#9b4dca', '#c0392b', '#d4a017', '#16a3a3', '#d63384'];
const LOAN_RATE = 0.0075;      // Kreditzins pro Monat
const OVERDRAFT_RATE = 0.0125; // Dispozins pro Monat
const LOG_MAX = 150;           // Nachrichten pro Spieler (begrenzt, damit nichts langsam wird)
const ORDERS_PER_CITY = 5;

// ---------- Hilfsfunktionen ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const chance = p => Math.random() < p;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round10 = v => Math.round(v / 10) * 10;
function pickWeighted(items, wf) {
  let tot = 0;
  const ws = items.map(i => { const w = Math.max(0, wf(i) || 0); tot += w; return w; });
  if (tot <= 0) return null;
  let r = Math.random() * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
const euroFmt = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eur = v => euroFmt.format(Math.round(v));
const numFmt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const num = v => numFmt.format(v);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
function dateOf(day) { const d = new Date(START_DATE); d.setDate(d.getDate() + day); return d; }
function fmtDate(day, long) {
  const d = dateOf(day);
  if (long) return `${WDL[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return `${WD[d.getDay()]}, ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
}
const isSunday = day => dateOf(day).getDay() === 0;

const CITY = Object.fromEntries(CITIES.map(c => [c.id, c]));
const TTYPE = Object.fromEntries(TRUCK_TYPES.map(t => [t.id, t]));
const distCache = new Map();
function distKm(a, b) {
  if (a === b) return 0;
  const key = a < b ? a + '|' + b : b + '|' + a;
  if (distCache.has(key)) return distCache.get(key);
  const A = CITY[a], B = CITY[b], R = 6371, rad = Math.PI / 180;
  const dLat = (B.lat - A.lat) * rad, dLon = (B.lon - A.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(A.lat * rad) * Math.cos(B.lat * rad) * Math.sin(dLon / 2) ** 2;
  const km = Math.max(30, round10(2 * R * Math.asin(Math.sqrt(h)) * 1.22)); // Straße ist länger als Luftlinie
  distCache.set(key, km);
  return km;
}

// ---------- Spielzustand ----------
let G = null;
const curP = () => G.players[G.cur];
const activePlayers = () => G.players.filter(p => !p.bankrupt);
const nextId = () => G.nextId++;

function msg(p, text, type = 'info', anim = null) { p.inbox.push(anim ? { day: G.day, text, type, anim } : { day: G.day, text, type }); }
function logNow(p, text, type = 'info') {
  p.log.unshift({ day: G.day, text, type });
  if (p.log.length > LOG_MAX) p.log.length = LOG_MAX;
}
// Einnahmen und Käufe/Verkäufe zählen nicht als Kosten
const INCOME_KEYS = ['revenue', 'ads', 'sales', 'trucks'];
function newMonthStats() {
  return { revenue: 0, fuel: 0, maut: 0, wages: 0, repairs: 0, fines: 0, insurance: 0, fixed: 0, office: 0, interest: 0, other: 0, family: 0, trailer: 0, trucks: 0, sales: 0, ads: 0 };
}
function pay(p, cat, amount) { p.cash -= amount; p.month[cat] = (p.month[cat] || 0) + amount; }
function earn(p, amount, cat = 'revenue') { p.cash += amount; p.month[cat] = (p.month[cat] || 0) + amount; }

// Bis zu zwei Fahrer pro LKW. driverOf = wer gerade fährt (der Bessere von denen, die da sind)
const driversOf = (p, t) => p.drivers.filter(d => d.truckId === t.id);
function driverOf(p, t) {
  const L = driversOf(p, t); if (L.length < 2) return L[0] || null;
  const here = L.filter(d => d.absent === 0 && !d.leaving);
  return (here.length ? here : L).slice().sort((a, b) => b.skill - a.skill)[0];
}
const coDriverOf = (p, t) => { const d = driverOf(p, t); return driversOf(p, t).find(x => x !== d) || null; };
// Zu zweit muss keiner Pause machen: der LKW kommt viel weiter am Tag
const TEAM_FACTOR = 1.6;
const teamOn = (p, t) => driversOf(p, t).filter(d => d.absent === 0 && !d.leaving).length >= 2;
const bossOf = p => p.drivers.find(d => d.boss) || null;
const staff = p => p.drivers.filter(d => !d.boss);
const truckOf = (p, d) => p.trucks.find(t => t.id === d.truckId) || null;
const driverAnim = d => ({ id: d.id, name: d.name, g: d.g, age: d.age, mood: d.mood });
const pron = d => d.g === 'w' ? { er: 'sie', Er: 'Sie', ihn: 'sie', sein: 'ihr', ihm: 'ihr' } : { er: 'er', Er: 'Er', ihn: 'ihn', sein: 'sein', ihm: 'ihm' };
const driverFactor = d => 0.92 + 0.04 * (d ? d.skill : 1);
// Was die Sterne bringen (3 Sterne = normal): Diesel, Verschleiß, Lob der Kunden, Schäden an der Ladung
const starDiff = d => (d ? d.skill : 1) - 3;
const fuelFactor = d => 1 - 0.04 * starDiff(d);          // 1 Stern +8 % Diesel, 5 Sterne −8 %
const wearFactor = d => 1 - 0.15 * starDiff(d);          // 1 Stern +30 % Verschleiß, 5 Sterne −30 %
const praiseShare = d => Math.max(0, 0.03 * starDiff(d)); // 4 Sterne +3 %, 5 Sterne +6 % Lob-Bonus bei pünktlicher Lieferung
function starPerks(skill) {
  const d = { skill }, pc = x => `${x > 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)} %`, out = [];
  out.push(`🚚 Tempo: ${Math.round(TTYPE.p75.kmDay * driverFactor(d))} km statt ${Math.round(TTYPE.p75.kmDay * driverFactor({ skill: 3 }))} km am Tag (7,5-Tonner)`);
  if (skill !== 3) out.push(`⛽ Diesel: ${pc(fuelFactor(d) - 1)}`, `🔧 Verschleiß an LKW und Reifen: ${pc(wearFactor(d) - 1)}`);
  if (skill > 3) out.push(`⭐ Kunden loben den Fahrer: ${pc(praiseShare(d))} Bonus bei pünktlicher Lieferung, Ruf steigt schneller`);
  if (skill <= 2) out.push('⚠️ Öfter Polizeikontrollen, Unfälle und beschädigte Ladung');
  else if (skill === 3) out.push('🗺️ Verfährt sich manchmal');
  return out;
}
const marketWage = skill => 2500 + skill * 180;

// Anhänger: mehr Nutzlast (größere Aufträge), dafür etwas langsamer, mehr Diesel und ggf. Maut wie ein schwerer LKW
const TRAILERS = {
  tr:    { name: 'Kleiner Anhänger',       cap: 2,   price: 8000,  rentDay: 40,  fix: 30, kmF: 0.93, consF: 1.15 },
  p75:   { name: 'Tandem-Anhänger',        cap: 3.5, price: 24000, rentDay: 95,  fix: 80, kmF: 0.92, consF: 1.18, maut: 0.22, heavy: true },
  k18:   { name: 'Großer Anhänger',        cap: 10,  price: 58000, rentDay: 190, fix: 190, kmF: 0.92, consF: 1.2, maut: 0.34 },
  kue18: { name: 'Kühl-Anhänger',          cap: 9,   price: 82000, rentDay: 250, fix: 240, kmF: 0.92, consF: 1.22, maut: 0.34 },
};
const trailerFor = tid => TRAILERS[tid] || null;
const trailerOf = t => t.trailer ? TRAILERS[t.type] : null;
// Daten eines LKWs inklusive Anhänger
function truckSpec(t) {
  const T = TTYPE[t.type], A = trailerOf(t);
  if (!A) return T;
  return { ...T, cap: Math.round((T.cap + A.cap) * 10) / 10, kmDay: Math.round(T.kmDay * A.kmF), cons: Math.round(T.cons * A.consF * 10) / 10,
    maut: Math.max(T.maut, A.maut || 0), heavy: T.heavy || !!A.heavy };
}
// km pro Tag: LKW (+ Anhänger) × Fahrer-Sterne × zu zweit
const truckSpeed = (p, t) => truckSpec(t).kmDay * driverFactor(driverOf(p, t)) * (teamOn(p, t) ? TEAM_FACTOR : 1);
const trailerValue = t => t.trailer && t.trailer.owned ? round10(TRAILERS[t.type].price * Math.max(0.4, 0.8 - (G.day - t.trailer.since) / 3650)) : 0;
function truckValue(t) {
  const T = TTYPE[t.type];
  return round10(T.price * 0.82 * Math.max(0.2, 1 - t.km / 1000000) * (0.5 + 0.5 * t.cond / 100)) + trailerValue(t);
}
function addTrailer(p, t, buy) {
  const A = trailerFor(t.type); if (!A || t.trailer || t.status !== 'frei') return false;
  if (buy) { if (p.cash < A.price) return false; pay(p, 'trucks', A.price); }
  t.trailer = { owned: !!buy, since: G.day };
  logNow(p, `🚛 ${t.name} hat jetzt einen ${A.name} (${buy ? `gekauft für ${eur(A.price)}` : `gemietet für ${eur(A.rentDay)} am Tag`}). Nutzlast: ${num(truckSpec(t).cap)} t.`, 'good');
  return true;
}
function removeTrailer(p, t) {
  if (!t.trailer || t.status === 'unterwegs') return 0;
  const v = trailerValue(t), A = TRAILERS[t.type];
  if (v) earn(p, v, 'sales');
  logNow(p, t.trailer.owned ? `🚛 Den ${A.name} von ${t.name} für ${eur(v)} verkauft.` : `🚛 Den gemieteten ${A.name} von ${t.name} zurückgegeben.`);
  t.trailer = null; return v;
}
function fleetValue(p) { return p.trucks.reduce((s, t) => s + truckValue(t), 0); }
function companyValue(p) { return p.cash - p.loan + fleetValue(p) + p2pNet(p); }
function creditLimit(p) { return round10(30000 + fleetValue(p) * 0.5); }

// Büromiete am Firmensitz: in jeder Stadt anders (zufällig je Spiel), erst im Spiel zu sehen
const MOVE_COST = 4000;
function initRents() { G.rent = {}; for (const c of CITIES) G.rent[c.id] = rint(c.k ? 25 : 40, c.k ? 100 : 150) * 10; }
const rentAt = city => (G.rent && G.rent[city]) || 600;
const rentOf = p => p.rentDeal && p.rentDeal.city === p.hq ? p.rentDeal.rent : rentAt(p.hq);
const stationCity = p => p.station ? p.station.city || p.hq : null;
function moveHq(p, city, deal) {
  if (city === p.hq) return false;
  const cost = deal ? 0 : MOVE_COST;
  if (p.cash < cost) return false;
  if (cost) pay(p, 'office', cost);
  const old = p.hq;
  if (p.station && !p.station.city) p.station.city = old;      // die Tankstelle bleibt, wo sie ist
  p.branches = (p.branches || []).filter(b => b.city !== city);  // eine Niederlassung am neuen Ort wird zum Firmensitz
  p.hq = city; p.rentDeal = deal ? { city, rent: deal } : null;
  logNow(p, `🏢 Firmensitz von ${CITY[old].name} nach ${CITY[city].name} verlegt${cost ? ` (Umzug: ${eur(cost)})` : ''}. Neue Miete: ${eur(rentOf(p))} im Monat.`, 'good');
  return true;
}
// Ein Boss-Fahrer: Sie selbst sitzen am Steuer (kein Lohn, kann nicht kündigen)
function makeBoss(p, truckId = null) {
  return { id: nextId(), boss: true, g: 'm', name: p.name, age: 60, skill: 1, wage: 0, mood: 80, truckId, absent: 0, leaving: false, since: G.day };
}
// Werbung auf dem LKW: Partnerfirmen zahlen jeden Monat – je besser der Ruf, desto mehr
const AD_FIRMS = ['Morgengold', 'Morgengold', 'Morgengold'];
const adFirms = () => [...new Set([...AD_FIRMS, ...Object.values(CARGO).flatMap(c => c.firms)])];
const adMonthly = (p, t) => round10((150 + TTYPE[t.type].price * 0.004) * (0.5 + p.rep / 100) * rnd(0.85, 1.15));
const adIncome = p => p.trucks.reduce((s, t) => s + (t.ad ? t.ad.monthly : 0), 0);
function adMonth(p) {
  for (const t of p.trucks) if (t.ad) {
    if (p.rep < 25) { msg(p, `📢 ${t.ad.firm} kündigt die Werbung auf ${t.name}: „Mit Ihrem schlechten Ruf wollen wir nicht gesehen werden.“`, 'bad'); t.ad = null; continue; }
    earn(p, t.ad.monthly, 'ads');
    if (G.day >= t.ad.until) { msg(p, `📢 Der Werbevertrag mit ${t.ad.firm} auf ${t.name} ist ausgelaufen. Danke für die gute Zusammenarbeit!`, 'info'); t.ad = null; }
  }
}

function makeDriver() {
  const w = chance(0.25);
  const skill = pickWeighted([1, 2, 3, 4, 5], s => [2, 4, 4, 2, 1][s - 1]);
  return {
    id: nextId(), g: w ? 'w' : 'm',
    name: `${pick(w ? FIRST_NAMES_W : FIRST_NAMES_M)} ${pick(LAST_NAMES)}`,
    age: rint(22, 61), skill, wage: round10(marketWage(skill) + rnd(-150, 150)),
    mood: rint(55, 80), truckId: null, absent: 0, leaving: false, since: G ? G.day : 0,
  };
}
function makeTruck(p, typeId, city) {
  const T = TTYPE[typeId];
  const t = { id: nextId(), type: typeId, name: `LKW ${++p.truckCounter}`, city, status: 'frei', job: null,
    fuel: T.tank, cond: 100, tires: 100, km: 0, waitDays: 0, slow: 0, workshop: 0, tuev: G.day + TUEV_DAYS, paint: p.paint || (typeof ART !== 'undefined' && ART[typeId] ? ART[typeId].paint : null) || null };
  p.trucks.push(t);
  return t;
}

function newGame(cfg) {
  G = {
    version: 1, day: 0, cur: 0, nextId: 1, diesel: 1.65, mautFactor: 1, rent: null,
    winterUntil: -1, boom: null, goal: cfg.goal, goalReached: false,
    orders: [], driverPool: [], players: [], news: [], p2p: [], loadsV: 1,
  };
  initMarket();
  initRents();
  cfg.players.forEach((pc, i) => {
    const p = {
      id: i, name: pc.name, company: pc.company || ('Spedition ' + pc.name), logo: typeof pc.logo === 'number' ? pc.logo : i * 3, color: PLAYER_COLORS[i], hq: pc.hq, cash: cfg.capital, loan: 0, look: pc.look || null,
      trucks: [], drivers: [], truckCounter: 0, insured: true, rep: 50,
      inbox: [], log: [], pending: [], month: newMonthStats(), lastReport: null, reportNew: false,
      negMonths: 0, bankrupt: false, history: [], stats: { deliveries: 0, late: 0 }, remindIdle: true,
    };
    p.spouse = makeSpouse();
    // Startausrüstung: der kleinste LKW – und der Chef fährt selbst
    const t = makeTruck(p, 'tr', pc.hq);
    p.drivers.push(makeBoss(p, t.id));
    msg(p, `Willkommen bei Ihrer neuen Spedition in ${CITY[pc.hq].name}! Sie fangen klein an: mit einem ${TTYPE.tr.name} (${t.name}) – und Sie sitzen selbst am Steuer (1 Stern). Mit einem Lehrgang werden Sie besser. Büromiete: ${eur(rentAt(pc.hq))} im Monat.`, 'good');
    msg(p, 'Tipp: Unter „Aufträge“ finden Sie Ladungen. Annehmen kann nur ein LKW, der in der Abholstadt steht – sonst erst eine Leerfahrt dorthin. Vor jeder Fahrt volltanken! Dann oben auf „Tag beenden“ klicken.');
    G.players.push(p);
  });
  for (let i = 0; i < 6; i++) G.driverPool.push(makeDriver());
  refreshOrders();
  weeklyExtras();
  wxEnsure();
  save();
}

// ---------- Aufträge ----------
function fittingTypes(cargo, weight) { return TRUCK_TYPES.filter(T => T.cargo.includes(cargo) && T.cap >= weight); }
// Bezahlung: Grundpreis + Strecke + Gewicht. Kleine Ladungen bekommen weniger Grundpreis –
// erst mehrere zusammen lohnen sich richtig, und große Ladungen brauchen einen großen LKW.
const PAY_T = [[0, 0], [4, 1.4], [7.5, 3.4], [12, 9], [24, 25], [30, 32]];
function payTons(w) {
  for (let i = 1; i < PAY_T.length; i++) { const [a, x] = PAY_T[i - 1], [b, y] = PAY_T[i]; if (w <= b) return x + (y - x) * (w - a) / (b - a); }
  return w + 2;
}
const basePay = (w, km, rate) => (215 + km * 0.46) * (0.62 + 0.38 * Math.min(1, w / 4)) * (w > 4 && w <= 7.5 ? 1.12 : 1) + payTons(w) * km * rate;
function makeOrder(from, opts = {}) {
  const cargoIds = Object.keys(CARGO);
  const cargo = opts.cargo || pickWeighted(cargoIds, c => CARGO[c].weight);
  let to;
  let guard = 0;
  do { to = pick(CITIES).id; } while ((to === from || distKm(from, to) < 80 || isBlocked(to)) && guard++ < 50);
  if (opts.to) to = opts.to;
  const carriers = TRUCK_TYPES.filter(T => T.cargo.includes(cargo));
  const sizeRef = opts.maxCap ? { cap: opts.maxCap } : pick(carriers);
  // Verschiedene Größen: volle Ladungen und kleine Ladungen, von denen mehrere auf einen LKW passen.
  // Glatte Zahlen (halbe Tonnen, ab 10 t ganze Tonnen) – so kann man leicht im Kopf rechnen.
  const part = opts.part || (!opts.bonus && chance(0.35) ? 0.5 : 0), raw = sizeRef.cap * (part ? rnd(part * 0.4, part) : rnd(0.4, 1));
  const weight = Math.max(0.5, part ? Math.floor(raw * 2) / 2 : raw >= 10 ? Math.round(raw) : Math.round(raw * 2) / 2);
  const km = distKm(from, to);
  let price = basePay(weight, km, CARGO[cargo].rate * rnd(0.9, 1.2));
  if (G.boom && G.day <= G.boom.until && (from === G.boom.city || to === G.boom.city)) price *= 1.3;
  if (opts.bonus) price *= opts.bonus;
  return {
    id: nextId(), from, to, cargo, weight, km, pay: round10(price), slack: rint(1, 3),
    offerUntil: G.day + rint(2, 5), firm: pick(CARGO[cargo].firms), owner: opts.owner ?? null, special: !!opts.bonus,
  };
}
// Zeitaufträge (selten): knappe feste Frist, gut bezahlt – zu spät: kein Geld + Strafe (die Hälfte des Lohns)
const TIMED_PAY = 1.7, TIMED_KMDAY = 620, TIMED_FINE = 0.5;
function makeTimed(from, opts = {}) {
  const o = makeOrder(from, opts), types = fittingTypes(o.cargo, o.weight);
  const heavy = types.length ? types.every(T => T.heavy) : true;
  Object.assign(o, { timed: true, pay: round10(o.pay * TIMED_PAY), offerUntil: G.day,
    due: arrivalDay(o.km, { heavy }, null, G.day, TIMED_KMDAY) });
  return o;
}
function addTimedOrders() {
  for (const p of activePlayers()) for (const t of p.trucks) {
    for (const { order: o, deadline } of loadsOf(t.job)) if (o.timed && !o.warned && G.day > deadline) {
      o.warned = true;
      msg(p, `⏰ ${t.name} schafft den Zeitauftrag nach ${CITY[o.to].name} nicht mehr rechtzeitig. Bei der Ablieferung wird eine Strafe von ${eur(round10(o.pay * TIMED_FINE))} fällig.`, 'bad');
    }
  }
  for (const p of activePlayers()) {
    if (!chance(0.045)) continue;
    const free = p.trucks.filter(t => truckReady(p, t) && !isBlocked(t.city));
    if (!free.length) continue;
    const t = pick(free), T = truckSpec(t);
    G.orders.push(makeTimed(t.city, { cargo: pick(T.cargo), maxCap: T.cap }));
  }
  if (chance(0.3)) { const c = pick(CITIES.filter(c => !isBlocked(c.id))); if (c) G.orders.push(makeTimed(c.id)); }
}
function refreshOrders(daily) {
  G.orders = G.orders.filter(o => o.offerUntil >= G.day);
  for (const c of CITIES) {
    if (isBlocked(c.id)) continue;
    const target = (c.k ? 3 : ORDERS_PER_CITY) + (G.boom && G.day <= G.boom.until && G.boom.city === c.id ? 3 : 0);
    let have = G.orders.filter(o => o.from === c.id && o.owner === null).length;
    while (have < target) { G.orders.push(makeOrder(c.id)); have++; }
  }
  // Wo ein freier LKW eines Spielers steht, gibt es immer ein paar passende Aufträge
  // (Aufträge kann man nur vor Ort annehmen – sonst gäbe es oft nur Leerfahrten)
  for (const p of G.players) if (!p.bankrupt) for (const t of p.trucks) {
    if (t.status !== 'frei' || isBlocked(t.city)) continue;
    const T = truckSpec(t), need = 1 + p.trucks.filter(x => x.status === 'frei' && x.city === t.city && x.type === t.type).length;
    let fit = G.orders.filter(o => o.from === t.city && o.owner === null && truckCanTake(t, o)).length;
    while (fit < need) { G.orders.push(makeOrder(t.city, { cargo: pick(T.cargo), maxCap: T.cap })); fit++; }
    // Oft gibt es auch kleine Ladungen, von denen zwei oder drei zusammen auf den LKW passen
    // (am ersten Tag immer, damit man es gleich ausprobieren kann)
    const n = daily && chance(0.35) ? 3 : 2;
    if (!daily || chance(0.6)) for (let i = 0; i < 4 && !fitTogether(t, n); i++) G.orders.push(makeOrder(t.city, { cargo: pick(T.cargo), maxCap: T.cap, part: 1 / n }));
  }
  if (daily) addTimedOrders();
}
// Ankunftstag berechnen (Fahrtage ab startDay, Sonntagsfahrverbot beachten)
function arrivalDay(km, T, d, startDay, speed) {
  const perDay = speed || T.kmDay * driverFactor(d);
  let rest = km, day = startDay, guard = 0;
  while (rest > 0 && guard++ < 400) { if (!(T.heavy && isSunday(day))) rest -= perDay; day++; }
  return day;
}
function truckCanTake(t, o) { const T = truckSpec(t); return T.cargo.includes(o.cargo) && T.cap >= o.weight; }
function truckReady(p, t) {
  const d = driverOf(p, t);
  return t.status === 'frei' && d && !d.leaving && (d.absent === 0 || t.temp > 0);
}
// Aushilfsfahrer: fährt den LKW, solange der eigene Fahrer fehlt (krank, Urlaub, Lehrgang)
const TEMP_DAY = 190;
const tempCost = (p, t) => { const d = driverOf(p, t); return d && d.absent > 0 ? d.absent * TEMP_DAY : 0; };
function hireTemp(p, t) {
  const d = driverOf(p, t); if (!d || !(d.absent > 0) || t.temp > 0) return false;
  pay(p, 'wages', d.absent * TEMP_DAY); t.temp = d.absent;
  logNow(p, `Eine Aushilfe fährt ${t.name} für ${d.absent} Tag(e), bis ${d.name} wieder da ist. Kosten: ${eur(d.absent * TEMP_DAY)}.`);
  return true;
}
function tripPlan(p, t, o) {
  const T = truckSpec(t), d = driverOf(p, t);
  const empty = distKm(t.city, o.from), loaded = o.km, total = empty + loaded;
  const arrive = arrivalDay(total, T, d, G.day, truckSpeed(p, t));
  const days = arrive - G.day;
  const fuelL = total * T.cons * fuelFactor(d) * motorFactor(t) / 100;
  const fuelCost = fuelL * G.diesel;
  const maut = total * T.maut * G.mautFactor;
  const wage = driversOf(p, t).reduce((s, x) => s + x.wage, 0) / 30 * days;
  const income = payFor(p, o);
  return { empty, loaded, total, arrive, days, fuelL, fuelCost, maut, wage, deadline: o.timed ? o.due : arrive + o.slack, income,
    profit: income - fuelCost - maut - wage };
}
function acceptOrder(p, t, o, refuel) {
  if (t.city !== o.from) return false;      // Aufträge nur dort, wo der LKW steht – sonst erst Leerfahrt
  if (refuel) refuelTruck(p, t);
  t.fullStart = t.fuel >= TTYPE[t.type].tank - 1;
  const plan = tripPlan(p, t, o);
  const legs = [];
  if (plan.empty > 0) legs.push({ from: t.city, to: o.from, km: plan.empty, done: 0, loaded: false });
  legs.push({ from: o.from, to: o.to, km: o.km, done: 0, loaded: true });
  t.job = { order: { ...o, pay: plan.income }, legs, leg: 0, deadline: plan.deadline, base: plan.deadline, more: [], start: G.day };
  t.status = 'unterwegs';
  G.orders = G.orders.filter(x => x.id !== o.id);
  logNow(p, `${t.name} übernimmt ${CARGO[o.cargo].name} (${num(o.weight)} t) von ${CITY[o.from].name} nach ${CITY[o.to].name} für ${eur(plan.income)}.`);
  return true;
}
// ---------- Mehrere Aufträge auf einem LKW ----------
// job.order/deadline = nächste Ablieferung, job.more = [{ order, deadline, base }] = alle weiteren in Fahr-Reihenfolge.
// base = Frist, wenn der Auftrag allein gefahren würde. Für jeden weiteren Auftrag gibt es einen Tag mehr Zeit (außer bei Zeitaufträgen).
const MAX_LOADS = 4;
const r1 = v => Math.round(v * 10) / 10;
const tonsOf = list => r1(list.reduce((s, o) => s + o.weight, 0));
const loadsOf = job => job && job.order ? [{ order: job.order, deadline: job.deadline, base: job.base }, ...(job.more || [])] : [];
const loadedOrders = t => loadsOf(t.job).map(l => l.order);
function fitTogether(t, n) {
  const w = G.orders.filter(o => o.from === t.city && o.owner === null && truckCanTake(t, o)).sort((a, b) => a.weight - b.weight).slice(0, n);
  return w.length === n && tonsOf(w) <= truckSpec(t).cap;
}
// Heute beladen, aber noch nicht losgefahren: Da passt vielleicht noch etwas drauf
function canLoadMore(t) {
  const j = t.job, L = loadedOrders(t);
  return t.status === 'unterwegs' && L.length > 0 && L.length < MAX_LOADS && j.start === G.day && j.leg === 0 && j.legs[0].loaded && j.legs[0].done === 0 && tonsOf(L) < truckSpec(t).cap;
}
const fitsOn = (t, list, o) => list.length < MAX_LOADS && !list.some(x => x.id === o.id) && o.from === t.city && truckCanTake(t, o) && r1(tonsOf(list) + o.weight) <= truckSpec(t).cap;
const openOrders = p => G.orders.filter(o => (o.owner === null || o.owner === p.id) && o.offerUntil >= G.day);
const ordersFitting = (p, t, list) => openOrders(p).filter(o => fitsOn(t, list, o));
const canJoin = (t, o) => canLoadMore(t) && fitsOn(t, loadedOrders(t), o);
// Ladungen für dieselbe Stadt sind ein Halt
function groupStops(list) {
  const S = [];
  for (const o of list) { const s = S.find(x => x.to === o.to); if (s) s.orders.push(o); else S.push({ to: o.to, orders: [o] }); }
  return S;
}
// Rechnet eine ganze Tour durch: list = Aufträge in der Reihenfolge, in der sie abgeliefert werden
function loadPlan(p, t, list) {
  const T = truckSpec(t), d = driverOf(p, t), speed = truckSpeed(p, t), held = loadsOf(t.job);
  let from = t.city, km = 0, income = 0, late = 0;
  const stops = groupStops(list).map(({ to, orders }) => {
    const leg = distKm(from, to); km += leg; from = to;
    const arrive = arrivalDay(km, T, d, G.day, speed) + (t.waitDays || 0);
    const items = orders.map(o => {
      const h = held.find(l => l.order.id === o.id), pay = h ? o.pay : payFor(p, o);
      const base = h ? h.base ?? h.deadline : arrivalDay(o.km, T, d, G.day, speed) + o.slack;
      const due = o.timed ? o.due : base + list.length - 1, lateDays = Math.max(0, arrive - due);
      const amount = !lateDays ? pay : o.timed ? -round10(pay * TIMED_FINE) : round10(pay * Math.max(0.5, 1 - 0.1 * lateDays));
      income += amount; if (lateDays) late++;
      return { o, pay, base, due, late: lateDays, amount };
    });
    return { to, km: leg, arrive, items };
  });
  const days = stops.length ? stops[stops.length - 1].arrive - G.day : 0, fuelL = km * T.cons * fuelFactor(d) * motorFactor(t) / 100;
  const cost = fuelL * G.diesel + km * T.maut * G.mautFactor, wage = driversOf(p, t).reduce((s, x) => s + x.wage, 0) / 30 * days;
  return { list: stops.flatMap(s => s.items.map(i => i.o)), stops, km, days, fuelL, cost, income, late, profit: income - cost - wage };
}
// Beste Reihenfolge der Halte (höchstens 4 Aufträge → höchstens 24 Möglichkeiten)
function bestLoadPlan(p, t, list) {
  let best = null;
  const go = (done, rest) => {
    if (!rest.length) { const x = loadPlan(p, t, done.flatMap(s => s.orders)); if (!best || x.profit > best.profit + 1) best = x; return; }
    rest.forEach((s, i) => go([...done, s], rest.filter((_, k) => k !== i)));
  };
  go([], groupStops(list));
  return best;
}
// Tour starten (oder dazuladen, wenn der LKW heute beladen wurde): alle Ladungen werden hier in der Stadt aufgeladen
function acceptLoads(p, t, list) {
  const held = canLoadMore(t) ? loadedOrders(t) : [];
  if (!list.length || list.length > MAX_LOADS || !(held.length || truckReady(p, t))) return false;
  if (held.some(h => !list.some(o => o.id === h.id)) || tonsOf(list) > truckSpec(t).cap) return false;
  if (list.some(o => o.from !== t.city || !truckCanTake(t, o) || !(held.includes(o) || openOrders(p).includes(o)))) return false;
  const plan = loadPlan(p, t, list), loads = plan.stops.flatMap(s => s.items.map(i => ({ order: { ...i.o, pay: i.pay }, deadline: i.due, base: i.base })));
  let from = t.city;
  const legs = plan.stops.map(s => { const l = { from, to: s.to, km: s.km, done: 0, loaded: true }; from = s.to; return l; });
  t.fullStart = t.fuel >= TTYPE[t.type].tank - 1;
  t.job = { ...loads[0], more: loads.slice(1), legs, leg: 0, start: G.day };
  t.status = 'unterwegs';
  const ids = new Set(list.map(o => o.id)); G.orders = G.orders.filter(o => !ids.has(o.id));
  logNow(p, `${t.name} nimmt ${list.length === 1 ? 'einen Auftrag' : `${list.length} Aufträge`} mit (${num(tonsOf(list))} t) für zusammen ${eur(loads.reduce((s, l) => s + l.order.pay, 0))}: ${plan.stops.map(s => `${s.items.map(i => CARGO[i.o.cargo].name).join(' und ')} nach ${CITY[s.to].name}`).join(', dann ')}.`);
  return true;
}
function sendEmpty(p, t, cityId) {
  const km = distKm(t.city, cityId);
  t.fullStart = t.fuel >= TTYPE[t.type].tank - 1;
  t.job = { order: null, legs: [{ from: t.city, to: cityId, km, done: 0, loaded: false }], leg: 0, deadline: null, start: G.day };
  t.status = 'unterwegs';
  logNow(p, `${t.name} fährt leer nach ${CITY[cityId].name} (${num(km)} km).`);
}
// frac: 1 = volltanken, 0.5 = einen halben Tank nachfüllen, 0.25 = einen Viertel-Tank
const fuelLiters = (t, frac = 1) => { const T = TTYPE[t.type], miss = Math.max(0, T.tank - t.fuel); return frac >= 1 ? miss : Math.min(miss, T.tank * frac); };
const fuelPrice = (p, t, frac = 1) => fuelLiters(t, frac) * G.diesel * (p.station && t.city === stationCity(p) ? STATION_DISCOUNT : 1);
function refuelTruck(p, t, priceFactor = 1, frac = 1) {
  const liters = fuelLiters(t, frac);
  if (liters < 1) return 0;
  if (p.station && t.city === stationCity(p) && priceFactor <= 1) priceFactor *= STATION_DISCOUNT;
  const cost = liters * G.diesel * priceFactor;
  pay(p, 'fuel', cost);
  t.fuel = Math.min(TTYPE[t.type].tank, t.fuel + liters);
  return cost;
}
// aktuelle Position eines LKWs als [Längengrad, Breitengrad]
function truckGeo(t) {
  if (t.status === 'unterwegs' && t.job) {
    const leg = t.job.legs[t.job.leg], A = CITY[leg.from], B = CITY[leg.to], f = clamp(leg.done / leg.km, 0, 1);
    return [A.lon + (B.lon - A.lon) * f, A.lat + (B.lat - A.lat) * f];
  }
  return [CITY[t.city].lon, CITY[t.city].lat];
}
const repairCost = t => round10(TTYPE[t.type].price * 0.0012 * (100 - t.cond));

// ---------- Tagesablauf ----------
function endTurn() {
  // nächster Spieler oder neuer Tag
  let i = G.cur + 1;
  while (i < G.players.length && G.players[i].bankrupt) i++;
  if (i >= G.players.length) {
    processDay();
    i = G.players.findIndex(p => !p.bankrupt);
    if (i < 0) i = 0;
  }
  G.cur = i;
  save();
}

function processDay() {
  const travelDay = G.day;            // an diesem Tag wurde gefahren
  G.day++;
  const date = dateOf(G.day);

  // Dieselpreis schwankt leicht
  G.dieselPrev = G.diesel;
  updateMarket();
  for (const p of G.players) { p.valPrev = companyValue(p); p.cashPrev = p.cash; }
  G.diesel = clamp(G.diesel * (1 + rnd(-0.015, 0.015)) + (1.65 - G.diesel) * 0.01, 1.30, 2.20);

  globalEvents(date);
  holidayDay(date);
  if (date.getDay() === 1 || !G.used) weeklyExtras();
  wxEnsure();

  for (const p of G.players) {
    if (p.bankrupt) continue;
    // Abwesenheit der Fahrer
    for (const d of p.drivers) if (d.absent > 0) { d.absent--; if (d.absent === 0) {
      if (d.training) { d.training = false; d.skill = Math.min(5, d.skill + 1); d.mood = clamp(d.mood + 5, 0, 100); msg(p, `🎓 ${d.name} hat den Lehrgang bestanden und hat jetzt ${d.skill} Sterne!`, 'good'); }
      else msg(p, `${d.name} ist wieder da und kann fahren.`, 'good'); } }
    const rent = p.trucks.filter(t => t.trailer && !t.trailer.owned).reduce((s, t) => s + TRAILERS[t.type].rentDay, 0);
    if (rent) pay(p, 'trailer', rent);
    for (const t of p.trucks) if (t.temp > 0) { t.temp--; const dd = driverOf(p, t); if (dd && dd.absent > 0 && !t.temp) msg(p, `Die Aushilfe von ${t.name} ist fertig – ${dd.name} fehlt aber noch ${dd.absent} Tag(e).`, 'warn'); }
    // Werkstatt
    for (const t of p.trucks) if (t.status === 'werkstatt') { t.workshop--; if (t.workshop <= 0) { t.status = 'frei'; msg(p, `${t.name} ist aus der Werkstatt zurück.`, 'good'); if (t.scam) workshopScam(p, t); } }
    for (const t of p.trucks) t.prev = t.status === 'unterwegs' && t.job ? { leg: t.job.leg, done: t.job.legs[t.job.leg].done, start: t.job.start } : null;
    familyDay(p); disguiseDay(p);
    familyExtras(p);
    contractDay(p);
    lemonCheck(p);
    tuevDay(p);
    weatherHits(p, travelDay);
    defectDay(p, travelDay);
    dailyEvent(p);          // vor der Fahrt, damit Stau & Co. die heutige Fahrt treffen
    moveTrucks(p, travelDay);
    smallDecision(p);
  }

  if (date.getDate() === 1) { for (const p of G.players) if (!p.bankrupt) monthEnd(p); monthWinner(); }
  for (const p of activePlayers()) checkAwards(p);

  // Fahrer-Bewerbungen jeden Montag erneuern
  if (date.getDay() === 1) {
    G.driverPool = G.driverPool.filter(() => chance(0.6));
    while (G.driverPool.length < 6) G.driverPool.push(!G.driverPool.some(d => d.disguise) && chance(DISGUISE_CHANCE) ? makeDisguised() : makeDriver());
  }
  refreshOrders(true);
  p2pDay();

  // Ziel erreicht?
  if (G.goal && !G.goalReached) {
    const w = activePlayers().find(p => companyValue(p) >= G.goal);
    if (w) { G.goalReached = { name: w.name, day: G.day }; for (const p of activePlayers()) msg(p, `🏆 ${w.name} hat das Ziel von ${eur(G.goal)} Firmenwert erreicht!`, 'good'); }
  }
}

function moveTrucks(p, travelDay) {
  const winter = G.day <= G.winterUntil;
  let autohof = 0;
  for (const t of p.trucks) {
    if (t.status !== 'unterwegs') continue;
    const T = truckSpec(t), d = driverOf(p, t);
    if (t.stranded) { if (p.pending.some(e => e.ev === 'leertank' && e.ctx.tid === t.id)) continue; t.stranded = false; }
    if (t.waitDays > 0) { t.waitDays--; continue; }
    if (T.heavy && isSunday(travelDay)) continue; // Sonntagsfahrverbot
    let km = truckSpeed(p, t) * (winter ? 0.65 : 1) * (1 - (t.slow || 0));
    t.slow = 0;
    while (km > 0 && t.job) {
      const leg = t.job.legs[t.job.leg];
      let step = Math.min(km, leg.km - leg.done);
      // Diesel: Wer voll losgefahren ist und eine sehr lange Strecke hat, tankt an der Autobahn nach.
      // Wer NICHT vollgetankt hat, bleibt liegen, wenn der Tank leer ist.
      const cons = T.cons * fuelFactor(d) * motorFactor(t);
      let need = step * cons / 100, dry = false;
      if (t.fuel < need) {
        if (t.fullStart) autohof += refuelTruck(p, t, 1.12);
        else { step = Math.max(0, t.fuel / cons * 100); need = t.fuel; dry = true; }
      }
      t.fuel = Math.max(0, t.fuel - need);
      pay(p, 'maut', step * T.maut * G.mautFactor);
      const heat = (heatOn() ? 1.6 : 1) * wearFactor(d);
      t.cond = Math.max(0, t.cond - step / 1500 * heat * (1 + t.km / 600000));
      t.tires = Math.max(0, t.tires - step / 1000 * heat);
      t.km += step; leg.done += step; km -= step;
      for (const x of driversOf(p, t)) if (x.absent === 0) x.km = (x.km || 0) + step;
      if (leg.done >= leg.km - 0.01) {
        t.city = leg.to;
        t.job.leg++;
        if (t.job.leg >= t.job.legs.length) finishJob(p, t);
        else if (t.job.more && t.job.more.length) dropOff(p, t);
        else if (t.job.legs[t.job.leg].loaded) msg(p, `${t.name} hat in ${CITY[t.city].name} die Ladung aufgenommen.`);
      }
      if (dry) { if (t.job) strandTruck(p, t); break; }
    }
  }
  if (autohof > 0) msg(p, `⛽ Die Strecke war länger als eine Tankfüllung – Ihre Fahrer haben unterwegs an der Autobahn nachgetankt (teurer): ${eur(autohof)}.`, 'warn');
}

// Zwischenhalt: alles für diese Stadt abladen, mit dem Rest geht es weiter
function dropOff(p, t) {
  const job = t.job, L = loadsOf(job), here = L.filter(l => l.order.to === t.city), rest = L.filter(l => l.order.to !== t.city);
  if (!here.length || !rest.length) return;
  Object.assign(job, rest[0], { more: rest.slice(1) });
  here.forEach((l, i) => settleOrder(p, t, l.order, l.deadline, i === here.length - 1 ? ` Jetzt geht es weiter nach ${CITY[job.order.to].name}.` : ''));
}
function finishJob(p, t) {
  const L = loadsOf(t.job);
  t.job = null; t.status = 'frei';
  if (!L.length) msg(p, `${t.name} ist in ${CITY[t.city].name} angekommen.`);
  for (const l of L) settleOrder(p, t, l.order, l.deadline);
  for (const x of driversOf(p, t)) if (x.leaving) {
    p.drivers = p.drivers.filter(y => y !== x);
    msg(p, `${x.name} hat die letzte Fahrt beendet und verlässt Ihre Firma.${driverOf(p, t) ? '' : ` ${t.name} braucht einen neuen Fahrer.`}`, 'warn');
  }
}
// Eine Ablieferung abrechnen
function settleOrder(p, t, o, deadline, onward = '') {
  const d = driverOf(p, t);
  for (const x of driversOf(p, t)) x.deliveries = (x.deliveries || 0) + 1;
  {
    const late = G.day - deadline;
    let amount = o.pay, text = `${t.name} hat ${CARGO[o.cargo].name} in ${CITY[o.to].name} abgeliefert`, type = 'good';
    if (o.timed && late > 0) {
      // Zeitauftrag verpasst: kein Geld, dafür Vertragsstrafe
      const fine = round10(o.pay * TIMED_FINE);
      pay(p, 'fines', fine); p.rep = clamp(p.rep - 5, 0, 100); p.stats.late++;
      p.stats.timedMissed = (p.stats.timedMissed || 0) + 1;
      trackDelivery(p, o, 0, late);
      msg(p, `⏱️ Zeitauftrag verpasst! ${t.name} kam ${late} Tag${late > 1 ? 'e' : ''} zu spät nach ${CITY[o.to].name}. ${o.firm} zahlt nichts und verlangt eine Strafe von ${eur(fine)} (die Hälfte des Lohns).${onward}`, 'bad');
    } else if (late > 0) {
      amount = round10(o.pay * Math.max(0.5, 1 - 0.1 * late));
      text += ` – leider ${late} Tag${late > 1 ? 'e' : ''} zu spät. Abzug: ${eur(o.pay - amount)}`;
      p.rep = clamp(p.rep - 3 * late, 0, 100); p.stats.late++; type = 'warn';
    } else { p.rep = clamp(p.rep + 0.5 + Math.max(0, 0.25 * starDiff(d)), 0, 100); }
    // Ereignisse bei der Ablieferung
    const missed = o.timed && late > 0;
    if (missed) { /* Zeitauftrag verpasst – schon abgerechnet */ }
    else if (chance(0.015)) {
      const part = rnd(0, 0.5);
      text += `. Schlechte Nachricht: ${o.firm} ist pleite und zahlt nur ${Math.round(part * 100)} %!`;
      amount = round10(amount * part); type = 'bad';
    } else if (chance(0.04 + 0.015 * Math.max(0, -starDiff(d)))) {
      if (p.insured) { text += '. Ein Teil der Ladung war beschädigt – die Versicherung zahlt, Selbstbeteiligung 300 €'; pay(p, 'other', 300); }
      else { const cut = round10(amount * rnd(0.2, 0.4)); amount -= cut; text += `. Ein Teil der Ladung war beschädigt. Schadenersatz (keine Versicherung): ${eur(cut)}`; }
      p.rep = clamp(p.rep - 2, 0, 100); type = 'warn';
    } else if (late <= 0 && chance(0.07)) {
      const bonus = round10(o.pay * rnd(0.1, 0.2));
      amount += bonus; text += `. ${o.firm} ist begeistert und zahlt ${eur(bonus)} Trinkgeld`; p.rep = clamp(p.rep + 2, 0, 100);
    }
    if (late <= 0 && d && praiseShare(d) > 0 && type !== 'bad') {
      const praise = round10(o.pay * praiseShare(d));
      amount += praise; text += `. ${o.firm} lobt ${d.name} (${d.skill} Sterne): ${eur(praise)} Bonus`;
    }
    if (o.timed && late <= 0) { p.stats.timedDone = (p.stats.timedDone || 0) + 1; text = '⏱️ Zeitauftrag pünktlich geschafft! ' + text; }
    if (!(o.timed && late > 0)) {
    earn(p, amount);
    p.stats.deliveries++;
    trackDelivery(p, o, amount, late);
    if (o.contract) msg(p, `📋 Wochenlieferung für ${o.firm} erledigt.`, 'good');
    msg(p, `${text}. Einnahme: ${eur(amount)}.${onward}`, type);
    }
  }
}

function monthEnd(p) {
  const m = p.month;
  const wages = p.drivers.reduce((s, d) => s + d.wage, 0);
  pay(p, 'wages', wages);
  pay(p, 'fixed', p.trucks.reduce((s, t) => s + TTYPE[t.type].fix + (t.trailer && t.trailer.owned ? TRAILERS[t.type].fix : 0), 0));
  if (p.insured) pay(p, 'insurance', p.trucks.reduce((s, t) => s + TTYPE[t.type].ins, 0));
  pay(p, 'office', rentOf(p) + 60 * p.trucks.length + BRANCH_MONTHLY * (p.branches || []).length + (p.station ? STATION_MONTHLY : 0));
  if (p.loan > 0) pay(p, 'interest', p.loan * LOAN_RATE);
  adMonth(p);
  if (p.alimony && p.alimony.months > 0) {
    pay(p, 'family', p.alimony.amount); p.alimony.months--;
    msg(p, `💸 Unterhalt an ${p.alimony.to}: ${eur(p.alimony.amount)} abgebucht.${p.alimony.months ? ` Noch ${p.alimony.months} Monat(e).` : ' Das war die letzte Zahlung – endlich frei!'}`, p.alimony.months ? 'warn' : 'good');
    if (!p.alimony.months) p.alimony = null;
  }
  if (p.cash < 0) pay(p, 'interest', -p.cash * OVERDRAFT_RATE);

  // Stimmung der Fahrer
  for (const d of staff(p)) {
    d.mood = clamp(d.mood + (d.wage >= marketWage(d.skill) ? 3 : -6) + rint(-3, 3), 0, 100);
    if (d.mood < 20 && !d.leaving && chance(0.4)) driverQuits(p, d, `${d.name} ist sehr unzufrieden und kündigt.`);
  }

  const costs = Object.entries(m).filter(([k]) => !INCOME_KEYS.includes(k)).reduce((s, [, v]) => s + v, 0);
  const prevMonth = dateOf(G.day - 1);
  p.lastReport = { title: `${MONTHS[prevMonth.getMonth()]} ${prevMonth.getFullYear()}`, ...m, costs, result: (m.revenue || 0) + (m.ads || 0) - costs };
  p.reportNew = true;
  p.month = newMonthStats();
  p.history.push({ t: p.lastReport.title, v: companyValue(p) });
  if (p.history.length > 36) p.history.shift();

  if (p.cash < 0) {
    p.negMonths++;
    if (p.negMonths >= 3) {
      p.bankrupt = true;
      msg(p, 'Ihr Konto war drei Monate hintereinander im Minus. Die Bank hat den Geldhahn zugedreht – Ihre Spedition ist pleite.', 'bad');
      for (const o of activePlayers()) if (o !== p) msg(o, `Die Spedition von ${p.name} musste Insolvenz anmelden.`, 'warn');
    } else {
      msg(p, `Achtung: Ihr Konto ist im Minus (${eur(p.cash)}). Nach 3 Monaten im Minus ist die Firma pleite! Noch ${3 - p.negMonths} Monat(e).`, 'bad');
    }
  } else p.negMonths = 0;
}

function driverQuits(p, d, text, anim = null) {
  if (d.boss) return;
  const t = truckOf(p, d);
  if (t && t.status === 'unterwegs') {
    d.leaving = true;
    msg(p, `${text} ${pron(d).Er} bringt die aktuelle Fahrt noch zu Ende.`, 'bad', anim);
  } else {
    p.drivers = p.drivers.filter(x => x !== d);
    msg(p, `${text}${t ? ` ${t.name} steht jetzt ohne Fahrer da.` : ''}`, 'bad', anim);
  }
}

// ---------- Ereignisse ----------
// Anim-Daten für Filmchen: mit LKW (tAn) oder mit der eigenen Spielfigur (meAnim)
const tAn = (p, t, k, x = {}) => ({ k, t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}), ...x });
const meAnim = (p, k, x = {}) => ({ k, d: { fig: typeof lookOf === 'function', look: typeof lookOf === 'function' ? lookOf(p) : null, name: p.name, id: 900 + p.id, g: 'm', age: 60, mood: 70 }, ...x });

// =====================================================================
//  Defekte am LKW (sehr selten) und Alarmanlage
// =====================================================================
const DEFECTS = {
  motor: { name: 'Motor läuft unrund (+25 % Diesel)', icon: '🔧', cost: t => round10(TTYPE[t.type].price * 0.025) },
  fenster: { name: 'Fensterheber kaputt', icon: '🪟', cost: () => 350 },
  klima: { name: 'Klimaanlage und Heizung kaputt', icon: '🌡️', cost: () => 900 },
  licht: { name: 'Scheinwerfer kaputt', icon: '💡', cost: () => 180 },
};
const ALARM_PRICE = 1000;
const motorFactor = t => t && t.defect && t.defect.motor ? 1.25 : 1;
const defectList = t => Object.keys(DEFECTS).filter(k => t.defect && t.defect[k]);
const defectCost = t => defectList(t).reduce((s, k) => s + DEFECTS[k].cost(t), 0);
function fixDefects(p, t) { const c = defectCost(t); if (c) pay(p, 'repairs', c); t.defect = {}; return c; }
const summerDay = day => [5, 6, 7].includes(dateOf(day).getMonth()) || day <= (G.heatUntil || -1);
const winterDay = day => [11, 0, 1].includes(dateOf(day).getMonth()) || day <= G.winterUntil;
function defectDay(p, day) {
  for (const t of p.trucks) {
    if (t.status !== 'unterwegs' || !t.job || t.waitDays > 0) continue;
    const d = driverOf(p, t), D = t.defect || (t.defect = {});
    // Folgen der Defekte, die schon da sind
    if (D.motor && chance(0.01)) { severeMotor(p, t); continue; }
    if (D.fenster && summerDay(day) && d && chance(0.12)) {
      const r = Math.random(), an = { k: 'schwitzen', d: driverAnim(d) };
      if (r < 0.4) { d.mood = clamp(d.mood - 8, 0, 100); msg(p, `🥵 Bei ${t.name} geht das Fenster nicht auf – ${d.name} schwitzt im Führerhaus und hat schlechte Laune. (Fensterheber in der Werkstatt reparieren lassen!)`, 'warn', an); }
      else if (r < 0.8) { t.slow = Math.max(t.slow || 0, 0.3); msg(p, `🥵 Hitze im Führerhaus von ${t.name}: Das Fenster klemmt, ${d.name} muss viele Pausen machen und kommt langsamer voran.`, 'warn', an); }
      else { t.waitDays = Math.max(t.waitDays || 0, 1); d.mood = clamp(d.mood - 5, 0, 100); msg(p, `🥵 ${d.name} ist im heißen Führerhaus von ${t.name} der Kreislauf weggesackt! ${pron(d).er.replace(/^./, c => c.toUpperCase())} muss einen Tag Pause machen. (Der Fensterheber ist kaputt.)`, 'bad', an); }
    }
    if (D.klima && winterDay(day) && d && chance(0.12)) {
      if (chance(0.3) && !(t.temp > 0) && !p.pending.some(e => e.ev === 'krank')) {
        const days = rint(2, 4), cost = days * TEMP_DAY;
        t.waitDays = Math.max(t.waitDays || 0, 1);
        p.pending.push({ ev: 'krank', ctx: { did: d.id, tid: t.id, days, cost }, title: '🤧 Erkältet!',
          text: `Die Heizung von ${t.name} ist kaputt – ${d.name} hat so gefroren, dass ${pron(d).er} jetzt erkältet ist und ${days} Tage ausfällt.`,
          options: [`Aushilfe für ${days} Tage holen (${eur(cost)})`, `Warten, bis ${pron(d).er} gesund ist`], anim: { k: 'frieren', d: driverAnim(d), bubble: 'Hatschi! Mir ist so kalt …' } });
      } else { d.mood = clamp(d.mood - 8, 0, 100); msg(p, `🥶 Die Heizung von ${t.name} ist kaputt – ${d.name} friert im Führerhaus und ist unglücklich. (In der Werkstatt reparieren lassen!)`, 'warn', { k: 'frieren', d: driverAnim(d) }); }
    }
    if (D.licht) {
      if (chance(0.002)) { totalLoss(p, t); continue; }
      if (chance(0.07)) { const fine = rint(4, 9) * 10; pay(p, 'fines', fine); msg(p, `👮 Die Polizei hat ${t.name} angehalten: Ein Scheinwerfer ist kaputt! Bußgeld ${eur(fine)}. (In der Werkstatt reparieren lassen!)`, 'bad', tAn(p, t, 'licht')); }
    }
    // neuer Defekt – sehr selten, bei schlechtem Zustand etwas öfter
    if (!chance((0.0025 + (100 - t.cond) / 100 * 0.006) * kmWear(t))) continue;
    const k = pickWeighted(['motor', 'fenster', 'klima', 'licht'].filter(x => !D[x]), x => ({ motor: 3, fenster: 2.5, klima: 2.5, licht: 2 })[x]);
    if (!k) continue;
    if (k === 'motor' && chance(0.4)) { severeMotor(p, t); continue; }
    D[k] = 1;
    const texts = {
      motor: [`🔧 Der Motor von ${t.name} läuft plötzlich unrund und qualmt! Er fährt noch, braucht aber 25 % mehr Diesel. Am besten bald in die Werkstatt.`, tAn(p, t, 'qualm')],
      fenster: [`🪟 Bei ${t.name} ist der Fensterheber kaputt – das Fenster geht nicht mehr auf.${summerDay(day) ? ' Bei der Hitze wird es im Führerhaus sehr heiß!' : ' Im Sommer wird das im Führerhaus sehr heiß.'}`, tAn(p, t, 'defekt', { part: 'fenster' })],
      klima: [`🌡️ Bei ${t.name} sind Klimaanlage und Heizung ausgefallen.${winterDay(day) ? ' Bei der Kälte friert der Fahrer!' : ' Im Winter friert der Fahrer dann.'}`, tAn(p, t, 'defekt', { part: 'klima' })],
      licht: [`💡 Bei ${t.name} ist ein Scheinwerfer kaputt gegangen. Damit droht ein Bußgeld von der Polizei – und nachts ist es gefährlich!`, tAn(p, t, 'defekt', { part: 'licht' })],
    };
    msg(p, texts[k][0] + ' Reparieren: im Fuhrpark, wenn der LKW frei ist.', 'warn', texts[k][1]);
  }
}
function severeMotor(p, t) {
  const T = TTYPE[t.type], tow = round10(T.price * 0.06), mobile = round10(tow * 1.4);
  if (t.defect) t.defect.motor = 0;
  t.waitDays = Math.max(t.waitDays || 0, 1);
  p.pending.push({ ev: 'motorschaden', ctx: { tid: t.id, tow, mobile }, title: '🔧 Motorschaden!',
    text: `Der Motor von ${t.name} ist kaputt – der LKW steht am Straßenrand und kommt nicht weiter. Was soll passieren?`,
    options: [`Abschleppen und in der Werkstatt reparieren (${eur(tow)}, LKW steht 3 Tage)`, `Mobilen Pannendienst holen (${eur(mobile)}, nur 1 Tag)`], anim: tAn(p, t, 'panne') });
}
function totalLoss(p, t) {
  const d = driverOf(p, t), L = loadedOrders(t);
  if (d) d.mood = clamp(d.mood - 10, 0, 100);
  p.rep = clamp(p.rep - 4, 0, 100);
  if (p.insured) {
    pay(p, 'repairs', 1000); t.cond = 100; t.defect = {}; t.waitDays = (t.waitDays || 0) + 5;
    msg(p, `💥 Nachts mit kaputtem Scheinwerfer: ${t.name} hat ein Hindernis zu spät gesehen – Totalschaden! ${d ? d.name + ' ist zum Glück unverletzt. ' : ''}Weil Sie versichert sind, bekommen Sie einen Ersatz-LKW (Selbstbeteiligung 1.000 €). Die Ladung kommt 5 Tage später an.`, 'bad', tAn(p, t, 'totalschaden'));
    return;
  }
  if (d) d.truckId = null;
  p.trucks = p.trucks.filter(x => x !== t);
  msg(p, `💥 Nachts mit kaputtem Scheinwerfer: ${t.name} hat ein Hindernis zu spät gesehen – Totalschaden! ${d ? d.name + ' ist zum Glück unverletzt. ' : ''}Ohne Versicherung ist der LKW verloren${L.length ? ` – und die Ladung für ${L.map(o => o.firm).join(' und ')} auch` : ''}.`, 'bad', tAn(p, t, 'totalschaden'));
}
function alarmScare(p, t, diesel) {
  msg(p, `🚨 Nachts wollte ein Dieb ${diesel ? `Diesel aus ${t.name} abzapfen` : `die Plane von ${t.name} aufschlitzen`} – aber die Alarmanlage hat sofort losgeheult und geblinkt! Der Dieb ist weggerannt, es fehlt nichts.`, 'good', tAn(p, t, 'alarm', { diesel }));
}
function buyAlarm(p, t) { if (t.alarm || p.cash < ALARM_PRICE) return false; pay(p, 'repairs', ALARM_PRICE); t.alarm = true; logNow(p, `${t.name} hat eine Alarmanlage bekommen (${eur(ALARM_PRICE)}).`); return true; }
function repairDefects(p, t) {
  const motor = t.defect && t.defect.motor, c = fixDefects(p, t);
  if (motor) { t.status = 'werkstatt'; t.workshop = 1; }
  logNow(p, `${t.name}: Defekte repariert (${eur(c)}).`); return c;
}

function newsAll(text, type = 'info', anim = null) { for (const p of activePlayers()) msg(p, '📰 ' + text, type, anim); }

function globalEvents(date) {
  const mon = date.getMonth();
  if ((mon === 11 || mon <= 1) && G.day > G.winterUntil && chance(0.05)) {
    G.winterUntil = G.day + rint(2, 4);
    newsAll(`Wintereinbruch! Schnee und Glätte – bis ${fmtDate(G.winterUntil)} kommen alle LKWs nur langsam voran.`, 'warn', { k: 'winter', t: 'sz' });
  }
  if (chance(0.006)) {
    const from = G.diesel;
    if (chance(0.5)) { G.diesel *= 1.15; newsAll(`Ölpreis steigt stark – Diesel kostet jetzt ${G.diesel.toFixed(2).replace('.', ',')} € pro Liter.`, 'warn', { k: 'oelpreis', up: true, from, to: G.diesel }); }
    else { G.diesel *= 0.88; newsAll(`Diesel wird billiger – nur noch ${G.diesel.toFixed(2).replace('.', ',')} € pro Liter.`, 'good', { k: 'oelpreis', up: false, from, to: G.diesel }); }
  }
  if (chance(0.0015)) { G.mautFactor *= 1.1; newsAll('Die Regierung erhöht die LKW-Maut um 10 %.', 'warn', { k: 'maut' }); }
  if ((!G.boom || G.day > G.boom.until) && chance(0.02)) {
    const c = pick(CITIES);
    G.boom = { city: c.id, until: G.day + 7 };
    newsAll(`Große Messe in ${c.name}! Eine Woche lang gibt es dort mehr und besser bezahlte Aufträge.`, 'good', { k: 'messe' });
  }
  // Sturm: einen Tag lang kommen alle LKWs schlecht voran
  if (chance(mon >= 9 || mon <= 2 ? 0.014 : 0.006)) {
    for (const p of activePlayers()) for (const t of enRoute(p)) t.slow = Math.max(t.slow || 0, 0.6);
    G.stormDay = G.day;
    newsAll(`🌪️ Sturmwarnung! Orkanböen auf den Autobahnen – LKWs müssen heute langsam fahren. Einige Brücken sind für LKWs gesperrt.`, 'warn', { k: 'sturm' });
  }
  // Hitzewelle im Sommer: Reifen und Motoren leiden
  if (mon >= 5 && mon <= 7 && G.day > (G.heatUntil || -1) && chance(0.03)) {
    G.heatUntil = G.day + rint(3, 6);
    newsAll(`🥵 Hitzewelle bis ${fmtDate(G.heatUntil)}! Über 35 Grad – Reifen und Motoren nutzen sich schneller ab.`, 'warn', { k: 'hitze' });
  }
  // Hochwasser oder Streik: eine Stadt ist ein paar Tage gesperrt
  G.blocked = (G.blocked || []).filter(b => b.until >= G.day);
  if (G.blocked.length < 2 && chance(mon >= 2 && mon <= 6 ? 0.006 : 0.003)) {
    const c = pick(blockable()); if (!c) return;
    G.blocked.push({ city: c.id, until: G.day + rint(3, 6), why: 'flut' });
    for (const p of activePlayers()) for (const t of enRoute(p)) {
      const leg = t.job.legs[t.job.leg];
      if (leg.to === c.id || leg.from === c.id) { const extra = rint(6, 15) * 10; leg.km += extra; msg(p, `🌊 ${t.name} muss wegen Hochwasser bei ${c.name} einen großen Umweg fahren (+${extra} km).`, 'warn'); }
    }
    G.orders = G.orders.filter(o => o.owner !== null || (o.from !== c.id && o.to !== c.id));
    newsAll(`🌊 Hochwasser in ${c.name}! Straßen überflutet – bis ${fmtDate(G.blocked[G.blocked.length - 1].until)} gibt es keine Aufträge von und nach ${c.name}.`, 'bad', { k: 'flut' });
  }
  if (G.blocked.length < 2 && chance(0.004)) {
    const c = pick(blockable()); if (!c) return;
    G.blocked.push({ city: c.id, until: G.day + rint(3, 5), why: 'streik' });
    G.orders = G.orders.filter(o => o.owner !== null || (o.from !== c.id && o.to !== c.id));
    newsAll(`✊ Streik! Die Lagerarbeiter in ${c.name} legen die Arbeit nieder – bis ${fmtDate(G.blocked[G.blocked.length - 1].until)} keine neuen Aufträge von und nach ${c.name}.`, 'warn', { k: 'streik' });
  }
}
// nie die Heimatstadt eines Spielers oder eine Stadt, in der ein freier LKW wartet
const blockable = () => CITIES.filter(c => !isBlocked(c.id) && !activePlayers().some(p => p.hq === c.id || p.trucks.some(t => t.status === 'frei' && t.city === c.id)));
const isBlocked = cityId => (G.blocked || []).some(b => b.city === cityId && b.until >= G.day);
const heatOn = () => G.day <= (G.heatUntil || -1);

const enRoute = p => p.trucks.filter(t => t.status === 'unterwegs');
const loadedRoute = p => enRoute(p).filter(t => t.job && t.job.order && t.job.legs[t.job.leg].loaded);
const workingDrivers = p => p.drivers.filter(d => d.truckId && !d.leaving && d.absent === 0);
const workingStaff = p => workingDrivers(p).filter(d => !d.boss);
const idleDrivers = p => staff(p).filter(d => !d.leaving && d.absent === 0 && (!truckOf(p, d) || truckOf(p, d).status !== 'unterwegs'));
const hwy = () => pick(AUTOBAHNEN);
// Lohnforderungen frühestens 3 Monate nach der letzten und nur, wenn der Lohn nicht schon weit über Tarif liegt
const raiseCandidates = p => workingStaff(p).filter(d => G.day - (d.lastRaise ?? d.since) > 90 && d.wage < marketWage(d.skill) * 1.25);
// Der Ruf verändert die Bezahlung um bis zu ±10 %
const payFor = (p, o) => round10(o.pay * (0.9 + p.rep * 0.002));

const EVENTS = [
  { id: 'gehalt', w: p => raiseCandidates(p).length * 0.5, run(p) {
      const d = pick(raiseCandidates(p)); const pct = rint(4, 10); const nw = round10(d.wage * (1 + pct / 100));
      d.lastRaise = G.day;
      p.pending.push({ ev: 'gehalt', ctx: { did: d.id, nw }, title: '💶 Lohnforderung',
        text: `${d.name} möchte ${pct} % mehr Lohn: ${eur(nw)} statt ${eur(d.wage)} im Monat. Sonst überlegt ${pron(d).er}, zu kündigen.`,
        options: ['Ja, mehr Lohn zahlen', 'Halbe Erhöhung anbieten', 'Nein, das geht nicht'], anim: { k: 'gehalt', d: driverAnim(d) } });
    } },
  { id: 'reifen', w: p => enRoute(p).reduce((s, t) => s + 0.6 + (t.tires < 30 ? 3 : 0), 0), run(p) {
      const t = pickWeighted(enRoute(p), t => 0.6 + (t.tires < 30 ? 3 : 0)); const T = TTYPE[t.type];
      const cost = round10(T.tires * rnd(0.15, 0.3)); pay(p, 'repairs', cost); t.slow = 0.4; t.tires = Math.min(100, t.tires + 10);
      msg(p, `🛞 Reifenpanne bei ${t.name}! Ein Reifen musste am Straßenrand gewechselt werden: ${eur(cost)}. Der LKW verliert etwas Zeit.${t.tires < 30 ? ' Die Reifen sind stark abgefahren – bald neue kaufen!' : ''}`, 'bad', { k: 'reifen', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'panne', w: p => enRoute(p).reduce((s, t) => s + (t.cond < 65 ? (65 - t.cond) / 10 : 0) * kmWear(t) + oldAge(t) * 0.25, 0), run(p) {
      const t = pickWeighted(enRoute(p), t => (t.cond < 65 ? 65 - t.cond : 0) * kmWear(t) + oldAge(t) * 2.5); const T = TTYPE[t.type];
      const cost = round10(T.price * rnd(0.01, 0.035)); const days = rint(1, 2);
      pay(p, 'repairs', cost); t.waitDays += days; t.cond = Math.min(100, t.cond + 15);
      msg(p, `🔧 Motorschaden bei ${t.name}! Abschleppen und Reparatur kosten ${eur(cost)}. Der LKW steht ${days} Tag${days > 1 ? 'e' : ''}. (Tipp: LKW regelmäßig in die Werkstatt bringen.)`, 'bad', { k: 'panne', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'stau', w: p => enRoute(p).length * 1, run(p) {
      const t = pick(enRoute(p)); t.slow = 0.5;
      msg(p, `🚗🚗🚗 ${t.name} steht im Stau auf der ${hwy()}. Das kostet einen halben Tag.`, 'warn', { k: 'stau', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'umleitung', w: p => enRoute(p).length * 0.4, run(p) {
      const t = pick(enRoute(p)); const extra = rint(4, 12) * 10; t.job.legs[t.job.leg].km += extra;
      msg(p, `🚧 Baustelle auf der ${hwy()}: ${t.name} muss eine Umleitung fahren (+${extra} km).`, 'warn', { k: 'umleitung', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'blitzer', w: p => enRoute(p).length * 0.6, run(p) {
      const t = pick(enRoute(p)); const d = driverOf(p, t); const fine = rint(7, 26) * 10; pay(p, 'fines', fine);
      msg(p, `📸 ${d ? d.name : t.name} wurde geblitzt – ${rint(12, 28)} km/h zu schnell. Bußgeld: ${eur(fine)}.`, 'bad', { k: 'blitzer', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'kontrolle', w: p => enRoute(p).filter(t => (driverOf(p, t) || {}).skill <= 2).length * 1, run(p) {
      const t = pick(enRoute(p).filter(t => (driverOf(p, t) || {}).skill <= 2)); const d = driverOf(p, t);
      const fine = rint(6, 20) * 100; pay(p, 'fines', fine); t.waitDays += 1;
      msg(p, `👮 Polizeikontrolle: ${d.name} hat die Lenk- und Ruhezeiten nicht eingehalten. Bußgeld ${eur(fine)}, und ${pron(d).er} muss einen Tag Pause machen.`, 'bad', { k: 'kontrolle', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'krank', w: p => workingDrivers(p).length * 0.5, run(p) {
      const d = pick(workingDrivers(p)); const t = truckOf(p, d); const days = rint(2, 6);
      if (t && t.status === 'unterwegs' && !(t.temp > 0)) {
        const cost = days * TEMP_DAY;
        t.waitDays = Math.max(t.waitDays || 0, 1);   // heute steht er auf dem Rastplatz (auch wenn er sonst heute angekommen wäre)
        p.pending.push({ ev: 'krank', ctx: { did: d.id, tid: t.id, days, cost }, title: '🤒 Fahrer krank',
          text: `${d.name} ist unterwegs krank geworden und fällt ${days} Tage aus. ${t.name} steht mit der Ladung auf einem Rastplatz.`,
          options: [`Aushilfe für ${days} Tage holen (${eur(cost)})`, `Warten, bis ${pron(d).er} gesund ist`], anim: { k: 'krank', d: driverAnim(d) } });
      } else { d.absent = days; msg(p, `🤒 ${d.name} ist krank und fällt ${days} Tage aus.`, 'warn', { k: 'krank', d: driverAnim(d) }); }
    } },
  { id: 'urlaub', w: p => idleDrivers(p).length * 0.4, run(p) {
      const d = pick(idleDrivers(p)); const days = rint(5, 10);
      p.pending.push({ ev: 'urlaub', ctx: { did: d.id, days }, title: '🏖️ Urlaubsantrag',
        text: `${d.name} möchte ${days} Tage Urlaub nehmen. In der Zeit kann ${pron(d).er} nicht fahren.`,
        options: ['Urlaub genehmigen', 'Ablehnen – zu viel Arbeit'], anim: { k: 'urlaub', d: driverAnim(d) } });
    } },
  { id: 'geburtstag', w: p => staff(p).length ? 0.6 : 0, run(p) {
      const d = pick(staff(p));
      p.pending.push({ ev: 'geburtstag', ctx: { did: d.id }, title: '🎂 Geburtstag',
        text: `${d.name} hat heute Geburtstag und wird ${d.age + 1} Jahre alt.`,
        options: ['Ein Geschenk schicken (100 €)', 'Nur gratulieren'], anim: { k: 'geburtstag', d: driverAnim(d) } });
      d.age++;
    } },
  { id: 'lotto', w: p => workingStaff(p).length ? 0.1 : 0, run(p) {
      const d = pick(workingStaff(p));
      driverQuits(p, d, `🍀 ${d.name} hat im Lotto gewonnen und kündigt sofort!`, { k: 'lotto', d: driverAnim(d) });
    } },
  { id: 'diebstahl', w: p => loadedRoute(p).length * 0.4, run(p) {
      const t = pick(loadedRoute(p)); const o = t.job.order;
      if (t.alarm) { alarmScare(p, t, false); return; }
      if (p.insured) { pay(p, 'other', 500); msg(p, `🔪 Nachts wurde die Plane von ${t.name} aufgeschlitzt und Ladung gestohlen. Die Versicherung zahlt – Selbstbeteiligung 500 €.`, 'bad', { k: 'diebstahl', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) }); }
      else { const loss = round10(o.pay * rnd(0.3, 0.6)); pay(p, 'other', loss); msg(p, `🔪 Nachts wurde die Plane von ${t.name} aufgeschlitzt und Ladung gestohlen. Ohne Versicherung müssen Sie ${eur(loss)} Schadenersatz zahlen.`, 'bad', { k: 'diebstahl', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) }); }
      p.rep = clamp(p.rep - 2, 0, 100);
    } },
  { id: 'dieselklau', w: p => p.trucks.filter(t => t.fuel > TTYPE[t.type].tank * 0.3).length * 0.25, run(p) {
      const t = pick(p.trucks.filter(t => t.fuel > TTYPE[t.type].tank * 0.3)); const lost = Math.round(t.fuel * rnd(0.5, 0.9));
      if (t.alarm) { alarmScare(p, t, true); return; }
      t.fuel -= lost;
      msg(p, `⛽ Dieseldiebe! Aus dem Tank von ${t.name} wurden nachts ${lost} Liter abgezapft (Wert ca. ${eur(lost * G.diesel)}).`, 'bad', { k: 'dieselklau', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'unfall', w: p => enRoute(p).reduce((s, t) => s + 0.15 + (driverOf(p, t) && driverOf(p, t).skill <= 2 ? 0.2 : 0), 0), run(p) {
      const t = pick(enRoute(p)); const T = TTYPE[t.type]; const dmg = rint(20, 40);
      t.cond = Math.max(0, t.cond - dmg); t.waitDays += 2;
      const cost = p.insured ? 1000 : round10(T.price * rnd(0.04, 0.1));
      pay(p, 'repairs', cost); p.rep = clamp(p.rep - 3, 0, 100);
      msg(p, `💥 ${t.name} hatte einen Unfall! Zum Glück wurde niemand verletzt. ${p.insured ? 'Die Versicherung übernimmt den Großteil, Selbstbeteiligung 1.000 €.' : `Ohne Versicherung kostet das ${eur(cost)}.`} Der LKW ist beschädigt (−${dmg} % Zustand) und steht 2 Tage.`, 'bad', { k: 'unfall', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'billigtanken', w: p => enRoute(p).length * 0.6, run(p) {
      const t = pick(enRoute(p)); const save = round10(TTYPE[t.type].tank * 0.5 * G.diesel * 0.15);
      p.cash += save; p.month.fuel -= save;
      msg(p, `👍 Der Fahrer von ${t.name} hat eine besonders günstige Tankstelle gefunden. Ersparnis: ${eur(save)}.`, 'good', { k: 'tanken', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
    } },
  { id: 'grosskunde', w: p => p.trucks.length ? 0.7 : 0, run(p) {
      const t = pick(p.trucks); const T = TTYPE[t.type];
      const from = t.status === 'frei' ? t.city : p.hq;
      const o = makeOrder(from, { cargo: pick(T.cargo), maxCap: T.cap, bonus: 1.6, owner: p.id });
      o.offerUntil = G.day + 3;
      G.orders.push(o);
      msg(p, `⭐ ${o.firm} bietet Ihnen einen Sonderauftrag an: ${CARGO[o.cargo].name} von ${CITY[o.from].name} nach ${CITY[o.to].name} für ${eur(o.pay)}! Nur für Sie, gültig bis ${fmtDate(o.offerUntil)} (siehe „Aufträge“).`, 'good', meAnim(p, 'anruf'));
    } },
  { id: 'steuer', w: p => G.day > 90 ? 0.2 : 0, run(p) {
      if (chance(0.55)) { msg(p, '🧾 Das Finanzamt war zur Prüfung da. Alles in bester Ordnung!', 'good', meAnim(p, 'steuer')); return; }
      const amount = round10(500 + Math.max(0, p.cash) * rnd(0.01, 0.04)); pay(p, 'other', amount);
      msg(p, `🧾 Steuerprüfung: Das Finanzamt verlangt eine Nachzahlung von ${eur(amount)}.`, 'bad', meAnim(p, 'steuer', { bubble: 'So eine Nachzahlung?!' }));
    } },
  { id: 'tuev', w: () => 0, run(p) {   // abgelöst: TÜV macht man jetzt selbst im Fuhrpark (doTuev)
      const t = pick(p.trucks); const T = TTYPE[t.type]; let cost = rint(16, 32) * 10;
      let text = `🔍 ${t.name} war bei der Hauptuntersuchung (TÜV): ${eur(cost)}.`;
      const bad = t.cond < 45;
      if (bad) { const extra = round10(T.price * 0.01); cost += extra; t.cond = Math.max(t.cond, 60); text += ` Es gab Mängel, die sofort behoben werden mussten: weitere ${eur(extra)}.`; }
      pay(p, 'repairs', cost); msg(p, text, bad ? 'bad' : 'info', tAn(p, t, 'tuev', { ok: !bad }));
    } },
  { id: 'zeitung', w: p => p.rep >= 40 ? 0.25 : 0, run(p) {
      p.rep = clamp(p.rep + 5, 0, 100);
      msg(p, '📰 Die Lokalzeitung berichtet freundlich über Ihre Spedition. Ihr Ruf steigt!', 'good', meAnim(p, 'presse'));
    } },
  { id: 'auszeichnung', w: p => p.rep >= 75 ? 0.15 : 0, run(p) {
      earn(p, 2000);
      p.rep = clamp(p.rep + 3, 0, 100);
      msg(p, '🏅 Ihre Firma wurde zur „Spedition des Monats“ gewählt! Preisgeld: 2.000 €.', 'good', meAnim(p, 'pokal'));
    } },
  { id: 'rahmen', w: p => p.trucks.length && !(p.contracts || []).some(c => c.left > 0) && !p.pending.some(e => e.ev === 'rahmen') ? 0.12 : 0, run(p) {
      const t = pick(p.trucks), T = TTYPE[t.type], cargo = pick(T.cargo);
      const tpl = makeOrder(p.hq, { cargo, maxCap: T.cap, bonus: 1.25 });
      const firm = cargo === 'lebens' && chance(0.6) ? 'Morgengold' : tpl.firm, weeks = rint(8, 12);
      const ctx = { firm, from: tpl.from, to: tpl.to, cargo, weight: tpl.weight, pay: tpl.pay, weeks, penalty: round10(tpl.pay * 0.5) };
      p.pending.push({ ev: 'rahmen', ctx, title: '📋 Angebot: Rahmenvertrag',
        text: `${firm} möchte ${weeks} Wochen lang jede Woche ${CARGO[cargo].name} (${num(tpl.weight)} t) von ${CITY[tpl.from].name} nach ${CITY[tpl.to].name} bringen lassen – für ${eur(tpl.pay)} pro Fahrt. Wird eine Woche nicht übernommen, kostet das ${eur(ctx.penalty)} Strafe. Wer alles schafft, bekommt am Ende einen Treuebonus.`,
        options: ['Ja, Vertrag unterschreiben', 'Nein, danke'], anim: meAnim(p, 'vertrag', { bubble: 'Ein Rahmenvertrag?' }) });
    } },
  // ---------- Gute Nachrichten ----------
  { id: 'fundgeld', w: p => workingStaff(p).length ? 0.15 : 0, run(p) {
      const d = pick(workingStaff(p)), amount = rint(15, 80) * 10;
      p.pending.push({ ev: 'fundgeld', ctx: { did: d.id, amount }, title: '👛 Geldbörse gefunden',
        text: `${d.name} hat auf einem Rastplatz eine Geldbörse mit ${eur(amount)} gefunden. Was soll ${pron(d).er} damit machen?`,
        options: ['Beim Fundbüro abgeben', `Behalten (+${eur(amount)})`], anim: { k: 'fund', d: driverAnim(d) } });
    } },
  { id: 'stammkunde', w: p => p.stats.deliveries >= 8 ? 0.25 : 0, run(p) {
      const firm = pick(pick(Object.values(CARGO)).firms), bonus = rint(5, 15) * 100;
      earn(p, bonus);
      msg(p, `🤝 Ihr Stammkunde ${firm} ist sehr zufrieden mit Ihnen und zahlt einen Treuebonus von ${eur(bonus)}!`, 'good', meAnim(p, 'lob'));
    } },
  { id: 'held', w: p => enRoute(p).filter(t => driverOf(p, t)).length * 0.12, run(p) {
      const t = pick(enRoute(p).filter(t => driverOf(p, t))), d = driverOf(p, t);
      t.slow = Math.max(t.slow || 0, 0.2); d.mood = clamp(d.mood + 10, 0, 100); p.rep = clamp(p.rep + 4, 0, 100);
      msg(p, `🦸 ${d.name} hat auf der ${hwy()} bei einem Unfall Erste Hilfe geleistet, bis der Krankenwagen kam. Die Zeitung nennt ${pron(d).ihn} einen Helden – Ihr Ruf steigt!`, 'good', { k: 'held', d: driverAnim(d) });
    } },
  // ---------- Ladung ----------
  { id: 'kuehlung', w: p => loadedRoute(p).filter(t => ['lebens', 'tk'].includes(t.job.order.cargo)).length * 0.5, run(p) {
      const t = pick(loadedRoute(p).filter(t => ['lebens', 'tk'].includes(t.job.order.cargo))), cost = rint(30, 70) * 10;
      p.pending.push({ ev: 'kuehlung', ctx: { tid: t.id, oid: t.job.order.id, cost }, title: '🥶 Kühlung ausgefallen',
        text: `Bei ${t.name} ist das Kühlaggregat ausgefallen! Die Ladung (${CARGO[t.job.order.cargo].name}) wird langsam warm.`,
        options: [`Notdienst rufen (${eur(cost)}, kostet etwas Zeit)`, 'Weiterfahren und hoffen'], anim: tAn(p, t, 'kuehlung') });
    } },
  { id: 'lagervoll', w: p => loadedRoute(p).filter(t => { const l = t.job.legs[t.job.leg]; return l.km - l.done < TTYPE[t.type].kmDay; }).length * 0.35, run(p) {
      const t = pick(loadedRoute(p).filter(t => { const l = t.job.legs[t.job.leg]; return l.km - l.done < TTYPE[t.type].kmDay; }));
      t.waitDays += 1;
      msg(p, `📦 Das Lager von ${t.job.order.firm} in ${CITY[t.job.order.to].name} ist voll! ${t.name} kann erst einen Tag später entladen.`, 'warn', tAn(p, t, 'lager'));
    } },
  // ---------- Fahrer mit Charakter ----------
  { id: 'verfahren', w: p => enRoute(p).filter(t => (driverOf(p, t) || {}).skill <= 3).length * 0.4, run(p) {
      const t = pick(enRoute(p).filter(t => (driverOf(p, t) || {}).skill <= 3)), d = driverOf(p, t), extra = rint(3, 8) * 10;
      t.job.legs[t.job.leg].km += extra;
      msg(p, `🗺️ ${d.name} hat sich verfahren – ${pick(['das Navi wollte unbedingt über einen Feldweg', 'die Ausfahrt war plötzlich vorbei', 'ein Umleitungsschild zeigte in die falsche Richtung'])}. Umweg: ${extra} km.`, 'warn', tAn(p, t, 'verfahren'));
    } },
  { id: 'verschlafen', w: p => enRoute(p).filter(t => driverOf(p, t)).length * 0.3, run(p) {
      const t = pick(enRoute(p).filter(t => driverOf(p, t))), d = driverOf(p, t);
      t.slow = Math.max(t.slow || 0, 0.5);
      msg(p, `😴 ${d.name} hat auf dem Rastplatz verschlafen – der Wecker im Handy war leer. ${t.name} verliert einen halben Tag.`, 'warn', { k: 'schlaf', d: driverAnim(d) });
    } },
  // ---------- Werbung auf dem LKW (Partnerfirma zahlt monatlich) ----------
  { id: 'sponsor', w: p => p.rep >= 35 && p.trucks.some(t => !t.ad) && G.day - (p.lastSponsor ?? -99) > 75 && !p.pending.some(e => e.ev === 'sponsor') ? 0.06 + p.rep / 1000 : 0, run(p) {
      const t = pick(p.trucks.filter(t => !t.ad)), firm = chance(0.25) ? 'Morgengold' : pick(adFirms());
      const monthly = adMonthly(p, t), months = rint(3, 12), bonus = p.rep >= 75 ? round10(monthly * rnd(0.8, 1.5)) : 0;
      p.lastSponsor = G.day;
      p.pending.push({ ev: 'sponsor', ctx: { tid: t.id, firm, monthly, months, bonus }, title: '📢 Werbung auf Ihrem LKW?',
        text: `${firm} möchte auf ${t.name} (${TTYPE[t.type].name}) Werbung machen und zahlt dafür ${months} Monate lang ${eur(monthly)} im Monat${bonus ? ` – plus ${eur(bonus)} Startprämie, weil Ihre Spedition so einen guten Ruf hat` : ''}. Der LKW fährt ganz normal weiter.`,
        options: [`Ja, Werbung draufkleben (+${eur(monthly)} im Monat)`, 'Nein, danke'], anim: tAn(p, t, 'sponsor', { firm }) });
    } },
  // ---------- Umzugsangebot: eine andere Stadt lockt mit günstiger Miete ----------
  { id: 'umzug', w: p => G.day > 30 && G.day - (p.lastMoveOffer ?? 0) > 45 && !p.pending.some(e => e.ev === 'umzug') ? 0.12 : 0, run(p) {
      const c = pick(CITIES.filter(c => c.id !== p.hq && !isBlocked(c.id)));
      const rent = round10(Math.min(rentAt(c.id), rentOf(p)) * rnd(0.45, 0.75)), bonus = chance(0.4) ? rint(10, 30) * 100 : 0;
      p.lastMoveOffer = G.day;
      p.pending.push({ ev: 'umzug', ctx: { city: c.id, rent, bonus }, title: `🏢 Angebot aus ${c.name}`,
        text: `Die Wirtschaftsförderung von ${c.name} möchte Ihre Spedition gewinnen: Büro und Hof für nur ${eur(rent)} Miete im Monat (jetzt zahlen Sie ${eur(rentOf(p))}). Den Umzug bezahlt die Stadt${bonus ? `, und es gibt ${eur(bonus)} Begrüßungsgeld` : ''}. Ihre LKWs bleiben, wo sie gerade sind.`,
        options: [`Ja, nach ${c.name} umziehen`, 'Nein, wir bleiben hier'], anim: meAnim(p, 'umzug', { city: c.name, bubble: `Auf nach ${c.name}!` }) });
    } },
  // ---------- Zwischen den Spielern ----------
  { id: 'kundeweg', w: p => activePlayers().length > 1 && G.orders.some(o => o.owner === p.id && o.special && o.offerUntil >= G.day) ? 0.5 : 0, run(p) {
      const o = pick(G.orders.filter(o => o.owner === p.id && o.special && o.offerUntil >= G.day));
      const r = pick(activePlayers().filter(q => q !== p));
      o.owner = r.id; o.offerUntil = Math.max(o.offerUntil, G.day + 2);
      msg(p, `😠 ${r.name} hat Ihnen den Sonderauftrag von ${o.firm} weggeschnappt (${CITY[o.from].name} → ${CITY[o.to].name}, ${eur(o.pay)})! Sie waren zu langsam.`, 'bad', meAnim(p, 'kundeweg'));
      msg(r, `😎 ${o.firm} wechselt zu Ihnen! ${p.name} war zu langsam – Sie bekommen den Sonderauftrag ${CITY[o.from].name} → ${CITY[o.to].name} für ${eur(o.pay)} (siehe „Aufträge“).`, 'good', meAnim(r, 'anruf', { bubble: 'Den Auftrag nehme ich gern!' }));
    } },
  { id: 'gemeinsam', w: p => activePlayers().length > 1 && p.trucks.length ? 0.15 : 0, run(p) {
      const r = pick(activePlayers().filter(q => q !== p && q.trucks.length)); if (!r) return;
      const cargo = pick(Object.keys(CARGO).filter(c => TRUCK_TYPES.some(T => T.cargo.includes(c) && p.trucks.some(t => t.type === T.id)))) || pick(Object.keys(CARGO));
      const to = pick(CITIES.filter(c => c.id !== p.hq && c.id !== r.hq && !isBlocked(c.id))).id;
      const a = makeOrder(p.hq, { cargo, to, bonus: 1.5, owner: p.id }), b = makeOrder(r.hq, { cargo, to, bonus: 1.5, owner: r.id });
      b.firm = a.firm; a.offerUntil = b.offerUntil = G.day + 4;
      G.orders.push(a, b);
      for (const [x, y, o] of [[p, r, a], [r, p, b]])
        msg(x, `🤝 Großauftrag für zwei Firmen! ${a.firm} braucht so viel ${CARGO[cargo].name} in ${CITY[to].name}, dass Sie und ${y.name} gemeinsam liefern sollen. Ihr Teil: ab ${CITY[o.from].name} für ${eur(o.pay)} (siehe „Aufträge“).`, 'good', meAnim(x, 'vertrag', { bubble: `Zusammen mit ${y.name}!` }));
    } },
];

// ---------- Werkstatt-Schummel: sehr selten wird etwas eingebaut, das gar nicht nötig war ----------
const WORKSHOP_SCAM = 0.03;
const SCAM_PARTS = ['einen neuen Turbolader', 'eine neue Lichtmaschine', 'einen neuen Partikelfilter', 'neue Bremsscheiben rundum', 'eine neue Kupplung',
  'eine neue Wasserpumpe', 'einen neuen Klimakompressor', 'eine „Spezial-Motorspülung“', 'vergoldete Ventilkappen', 'einen neuen Auspuff'];
const SCAM_SHOPS = ['Werkstatt Schraubfix', 'Werkstatt Rostig', 'Werkstatt Ölmann & Söhne', 'Werkstatt Kassner'];
function workshopScam(p, t) {
  delete t.scam;
  const part = pick(SCAM_PARTS), shop = pick(SCAM_SHOPS), cost = round10(TTYPE[t.type].price * rnd(0.006, 0.015));
  pay(p, 'repairs', cost);
  const d = driverOf(p, t);
  p.pending.push({ ev: 'abzocke', ctx: { cost, shop }, title: '🧾 Komische Werkstattrechnung',
    text: `Die ${shop} hat bei ${t.name} ${part} eingebaut und ${eur(cost)} extra abgebucht. ${d ? `${d.name} sagt: „Das alte Teil war völlig in Ordnung – die wollten uns nur abzocken!“` : 'Dabei war das alte Teil völlig in Ordnung!'}`,
    options: ['Zähneknirschend bezahlen', 'Beschweren und Geld zurückfordern'], anim: { k: 'abzocke', d: d ? driverAnim(d) : meAnim(p, 'x').d, amount: eur(cost) } });
}

// Tank leer: LKW bleibt liegen, morgen früh muss entschieden werden
function strandTruck(p, t) {
  const T = TTYPE[t.type], d = driverOf(p, t), leg = t.job.legs[t.job.leg];
  t.fuel = 0; t.stranded = true;
  const fee = rint(28, 45) * 10, a = round10(T.tank * G.diesel * 1.3), b = round10(T.tank * G.diesel * 1.05);
  const wer = d ? d.name.split(' ')[0] : 'Der Fahrer';
  const where = leg.done < 1 ? `kurz hinter ${CITY[leg.from].name}` : `zwischen ${CITY[leg.from].name} und ${CITY[leg.to].name}`;
  msg(p, `⛽ ${t.name} ist ${where} mit leerem Tank liegen geblieben! Vor der Abfahrt wurde nicht vollgetankt.`, 'bad');
  p.pending.push({ ev: 'leertank', ctx: { tid: t.id, fee, a, b }, title: '⛽ Tank leer – LKW liegen geblieben!',
    text: `${t.name} steht ${where} auf dem Seitenstreifen – der Tank ist leer. Vor der Abfahrt wurde nicht vollgetankt. Wie soll es weitergehen?`,
    options: [`Pannendienst rufen: Einsatz ${eur(fee)} + teurer Diesel ${eur(a)} – morgen geht es normal weiter`,
      `${wer} holt Diesel mit dem Kanister: nur ${eur(b)}, aber der LKW verliert einen ganzen Tag`],
    anim: { k: 'leertank', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) } });
}

const CHOICES = {
  handel(p, c, i) {
    const other = pById(c.from), sell = c.kind === 'sell', seller = sell ? other : p, buyer = sell ? p : other;
    const t = seller && seller.trucks.find(x => x.id === c.tid);
    if (!other) return 'Die andere Firma gibt es nicht mehr.';
    if (i !== 0) { msg(other, `🤝 ${p.name} hat ${sell ? 'Ihr Angebot' : 'Ihre Kaufanfrage'} für ${t ? t.name : 'den LKW'} abgelehnt.`, 'warn'); return sell ? 'Sie haben das Angebot abgelehnt.' : 'Sie behalten Ihren LKW.'; }
    const why = tradeProblem(seller, buyer, t, c.price);
    if (why) { msg(other, `🤝 Der LKW-Handel mit ${p.name} hat nicht geklappt: ${why}`, 'warn'); return `Das geht leider nicht: ${why}`; }
    const r = transferTruck(seller, buyer, t, c.price);
    msg(other, sell ? `🤝 ${p.name} hat ${r.old} für ${eur(c.price)} gekauft – das Geld ist da!` : `🤝 ${p.name} hat zugestimmt: ${t.name} gehört jetzt Ihnen (${eur(c.price)}). Er steht in ${CITY[t.city].name}.`, 'good');
    return sell ? `Abgemacht! ${t.name} gehört jetzt Ihnen und steht in ${CITY[t.city].name}.${r.d ? ` ${r.d.name} fährt ihn.` : ' Er braucht noch einen Fahrer.'}` : `Abgemacht! ${eur(c.price)} sind auf Ihrem Konto.`;
  },
  sponsor(p, c, i) {
    const t = p.trucks.find(x => x.id === c.tid);
    if (i !== 0) return `Sie lehnen ab. ${c.firm} fragt vielleicht ein anderes Mal wieder.`;
    if (!t) return 'Der LKW gehört Ihnen nicht mehr.';
    if (t.ad) return `${t.name} hat inzwischen schon Werbung.`;
    t.ad = { firm: c.firm, monthly: c.monthly, until: G.day + c.months * 30, since: G.day };
    if (c.bonus) earn(p, c.bonus, 'ads');
    p.rep = clamp(p.rep + 1, 0, 100);
    return `Abgemacht! ${t.name} fährt jetzt mit Werbung für ${c.firm} durchs Land. Jeden Monatsanfang kommen ${eur(c.monthly)} aufs Konto${c.bonus ? ` – die Startprämie von ${eur(c.bonus)} ist schon da` : ''}.`;
  },
  umzug(p, c, i) {
    if (i !== 0) return 'Sie bleiben, wo Sie sind. Heimat ist Heimat!';
    const old = CITY[p.hq].name;
    if (!moveHq(p, c.city, c.rent)) return 'Der Umzug hat leider nicht geklappt.';
    if (c.bonus) p.cash += c.bonus;   // Geschenk der Stadt
    return `Die Kisten sind gepackt! Ihr Firmensitz ist jetzt in ${CITY[c.city].name} statt ${old}. Miete: nur noch ${eur(c.rent)} im Monat${c.bonus ? `, und ${eur(c.bonus)} Begrüßungsgeld sind schon auf dem Konto` : ''}. Neue LKWs stehen ab jetzt hier.`;
  },
  zuladung(p, c, i) {
    const t = p.trucks.find(x => x.id === c.tid);
    if (i !== 0) return '';
    if (!t || !t.job || !t.job.order) return 'Zu spät – der LKW ist schon angekommen.';
    t.job.order.pay += c.bonus; t.waitDays = (t.waitDays || 0) + 1; if (t.job.deadline) t.job.deadline += 1; for (const l of t.job.more || []) l.deadline += 1;
    return `${t.name} nimmt die Kiste mit. Bei der Ablieferung gibt es ${eur(c.bonus)} mehr – und einen Tag mehr Zeit.`;
  },
  freitag(p, c, i) {
    const d = p.drivers.find(x => x.id === c.did); if (!d) return '';
    if (i === 0) { d.absent = Math.max(d.absent, 1); d.mood = clamp(d.mood + 12, 0, 100); return `${d.name} strahlt: „Danke, Chef! Morgen bin ich wieder da.“`; }
    d.mood = clamp(d.mood - 8, 0, 100); return `${d.name} fährt – aber ein bisschen geknickt.`;
  },
  werbung(p, c, i) {
    if (i !== 0) return '';
    pay(p, 'office', c.cost); p.rep = clamp(p.rep + c.rep, 0, 100); return `Die Anzeige erscheint morgen. Ihr Ruf steigt um ${c.rep} Punkte.`;
  },
  durchsicht(p, c, i) {
    const t = p.trucks.find(x => x.id === c.tid);
    if (i !== 0 || !t) return '';
    if (t.status !== 'frei') return `${t.name} ist schon unterwegs – vielleicht beim nächsten Mal.`;
    pay(p, 'repairs', c.cost); t.cond = 100; t.status = 'werkstatt'; t.workshop = 1;
    const fix = defectCost(t) ? ` Die Defekte werden gleich mit repariert (${eur(fixDefects(p, t))}).` : '';
    return `${t.name} ist heute in der Werkstatt und morgen wieder wie neu.${fix}`;
  },
  eilig(p, c, i) {
    const t = p.trucks.find(x => x.id === c.tid); if (i !== 0 || !t) return '';
    const T = TTYPE[t.type], o = makeOrder(c.city, { owner: p.id, bonus: 1.45, cargo: pick(T.cargo), maxCap: T.cap });
    o.firm = c.firm; o.offerUntil = G.day; G.orders.push(o);
    return `${c.firm}: ${CARGO[o.cargo].name} von ${CITY[o.from].name} nach ${CITY[o.to].name} für ${eur(o.pay)} – nur heute! Sie finden den Auftrag ganz oben unter „Aufträge“.`;
  },
  leertank(p, c, i) {
    const t = p.trucks.find(x => x.id === c.tid); if (!t) return '';
    const T = TTYPE[t.type], d = driverOf(p, t);
    t.stranded = false; t.fuel = T.tank; t.fullStart = true;
    if (i === 0) { pay(p, 'repairs', c.fee); pay(p, 'fuel', c.a); return `Der Pannendienst kommt mit dem Tankwagen. Kosten: ${eur(c.fee + c.a)}. ${t.name} fährt heute weiter.`; }
    pay(p, 'fuel', c.b); t.waitDays = Math.max(t.waitDays || 0, 1); if (d) d.mood = clamp(d.mood - 8, 0, 100);
    return `${d ? d.name.split(' ')[0] : 'Der Fahrer'} läuft stundenlang mit dem Kanister hin und her. Diesel: ${eur(c.b)}. ${t.name} steht heute noch und fährt morgen weiter.`;
  },
  verkleidung(p, c, i) {
    const d = p.drivers.find(x => x.id === c.id), K = DISGUISES[c.k]; if (!d) return 'Der Fahrer ist schon weg.';
    if (i === 0) { d.mood = 100; p.rep = clamp(p.rep + 3, 0, 100); return K.stay(d); }
    const t = p.trucks.find(x => x.id === d.truckId && x.status === 'unterwegs');
    if (t) return `${d.name} ist gerade unterwegs – Sie entscheiden sich dann doch, ${K.ihn} zu behalten. Gute Wahl!`;
    p.drivers = p.drivers.filter(x => x !== d); return K.go(d);
  },
  weihnachtsfeier(p, c, i) {
    if (i === 0) { pay(p, 'wages', c.big); for (const d of p.drivers) d.mood = clamp(d.mood + 20, 0, 100); p.rep = clamp(p.rep + 2, 0, 100); return 'Was für ein Fest! Der Gänsebraten war ein Traum, und Klaus hat „Last Christmas“ gesungen. Alle Fahrer sind bester Laune.'; }
    if (i === 1) { pay(p, 'wages', c.small); for (const d of p.drivers) d.mood = clamp(d.mood + 8, 0, 100); return 'Glühwein, Lebkuchen und ein Tannenbaum im Hof – gemütlich! Die Fahrer freuen sich.'; }
    for (const d of p.drivers) d.mood = clamp(d.mood - 12, 0, 100); return 'Keine Feier? Die Fahrer sind enttäuscht. Im Pausenraum hängt jetzt ein Zettel: „Bah, Humbug!“';
  },
  hochzeitstag(p, c, i) {
    const sp = p.spouse; if (!sp) return '';
    if (i === 0) { pay(p, 'family', c.cost); sp.mood = clamp(sp.mood + 20, 0, 100); return `${sp.name} ist überglücklich. Ein wunderschöner Abend – fast wie damals!`; }
    sp.no++; sp.mood = clamp(sp.mood - 25, 0, 100);
    if (chance(DIVORCE_CHANCE)) return divorce(p);
    return `„Ein KUSS? Zum ${c.years}. Hochzeitstag?!“ ${sp.name} ist sauer und schläft heute auf dem Sofa.`;
  },
  enkel(p, c, i) {
    if (i === 0) { pay(p, 'fuel', 30); p.rep = clamp(p.rep + 2, 0, 100); for (const d of p.drivers) d.mood = clamp(d.mood + 3, 0, 100);
      return `${c.a} durfte hupen, ${c.b} hat am Lenkrad gedreht – beide strahlen! Die Lokalzeitung hat ein Foto gemacht. Kosten: 30 € Diesel.`; }
    pay(p, 'family', 30); return `Drei Kugeln Schoko für ${c.a}, Erdbeer für ${c.b}. Beide fragen trotzdem: „Und wann dürfen wir mal mitfahren?“`;
  },
  rahmen(p, c, i) {
    if (i === 1) return `Sie lehnen ab. ${c.firm} sucht sich eine andere Spedition.`;
    const k = { id: nextId(), firm: c.firm, from: c.from, to: c.to, cargo: c.cargo, weight: c.weight, pay: c.pay, weeks: c.weeks, left: c.weeks, penalty: c.penalty, due: G.day + 7, missed: 0 };
    (p.contracts = p.contracts || []).push(k); contractOrder(p, k);
    return `Vertrag unterschrieben! Jede Woche eine Fahrt ${CITY[c.from].name} → ${CITY[c.to].name} für ${eur(c.pay)}. Die erste steht schon unter „Aufträge“.`;
  },
  ehe(p, c, i) {
    const sp = p.spouse; if (!sp) return '';
    const [, , , , thanks, sulk] = WISHES[c.wi];
    if (i === 0) { pay(p, 'family', c.cost); sp.mood = clamp(sp.mood + 15, 0, 100); return `${sp.name} ${thanks}.`; }
    sp.no++; sp.mood = clamp(sp.mood - 25, 0, 100);
    if (chance(DIVORCE_CHANCE)) return divorce(p);
    return `${sp.name} ${sulk}.`;
  },
  abzocke(p, c, i) {
    if (i === 0) return `Ärgerlich. Beim nächsten Mal passen Sie bei der ${c.shop} besser auf.`;
    if (chance(0.5)) { p.cash += c.cost; p.month.repairs = Math.max(0, p.month.repairs - c.cost); return `Der Meister wird rot und gibt kleinlaut nach: Sie bekommen die ${eur(c.cost)} zurück!`; }
    return `Die ${c.shop} stellt sich stur: „Das war dringend nötig!“ Das Geld ist weg.`;
  },
  fundgeld(p, c, i) {
    const d = p.drivers.find(x => x.id === c.did), n = d ? d.name : 'Ihr Fahrer';
    if (i === 0) {
      p.rep = clamp(p.rep + 4, 0, 100);
      if (chance(0.4)) { const fl = round10(c.amount * 0.1) + 50; earn(p, fl); return `Die Besitzerin ist überglücklich und schickt ${eur(fl)} Finderlohn. Ihr Ruf steigt!`; }
      return `${n} hat die Geldbörse abgegeben. Das spricht sich herum – Ihr Ruf steigt.`;
    }
    p.cash += c.amount;
    if (chance(0.3)) { p.rep = clamp(p.rep - 8, 0, 100); return `Ein Zeuge hat alles gesehen und es steht in der Zeitung! ${eur(c.amount)} behalten, aber Ihr Ruf leidet stark.`; }
    return `${eur(c.amount)} wandern in die Firmenkasse. Niemand hat etwas gemerkt …`;
  },
  kuehlung(p, c, i) {
    const t = p.trucks.find(x => x.id === c.tid), o = t && t.job && t.job.order && t.job.order.id === c.oid ? t.job.order : null;
    if (!o) return 'Glück gehabt – die Ladung war schon abgeliefert.';
    if (i === 0) { pay(p, 'repairs', c.cost); t.slow = Math.max(t.slow || 0, 0.3); return `Der Notdienst hat die Kühlung repariert. Die Ware ist gerettet. Kosten: ${eur(c.cost)}.`; }
    if (chance(0.5)) { const cut = round10(o.pay * 0.5); o.pay -= cut; p.rep = clamp(p.rep - 3, 0, 100); return `Pech! Die Ware ist verdorben. Der Kunde zahlt nur noch die Hälfte (−${eur(cut)}) und ist verärgert.`; }
    return 'Glück gehabt – es war kühl draußen, die Ware ist heil angekommen.';
  },
  gehalt(p, c, i) {
    const d = p.drivers.find(x => x.id === c.did); if (!d) return 'Der Fahrer ist nicht mehr da.';
    if (i === 0) { d.wage = c.nw; d.mood = clamp(d.mood + 20, 0, 100); return `${d.name} freut sich sehr über die Lohnerhöhung.`; }
    if (i === 1) {
      if (chance(0.2 + (50 - d.mood) / 200)) { driverQuits(p, d, `${d.name} ist mit der halben Erhöhung nicht zufrieden und kündigt.`); return `${d.name} hat gekündigt.`; }
      d.wage = round10((d.wage + c.nw) / 2); d.mood = clamp(d.mood + 5, 0, 100); return `${d.name} nimmt den Kompromiss an.`;
    }
    if (chance(0.35 + (50 - d.mood) / 150)) { driverQuits(p, d, `${d.name} ist verärgert und kündigt.`); return `${d.name} hat gekündigt.`; }
    d.mood = clamp(d.mood - 15, 0, 100); return `${d.name} ist enttäuscht, bleibt aber.`;
  },
  motorschaden(p, c, i) {
    const t = p.trucks.find(x => x.id === c.tid); if (!t) return '';
    if (i === 0) { pay(p, 'repairs', c.tow); t.waitDays = Math.max(t.waitDays || 0, 3); t.cond = Math.max(t.cond, 90); return `${t.name} wird abgeschleppt und repariert. In 3 Tagen geht es weiter.`; }
    pay(p, 'repairs', c.mobile); t.waitDays = Math.max(t.waitDays || 0, 1); t.cond = Math.max(t.cond, 80); return `Der Pannendienst kommt sofort. Morgen fährt ${t.name} weiter.`;
  },
  krank(p, c, i) {
    const d = p.drivers.find(x => x.id === c.did), t = p.trucks.find(x => x.id === c.tid);
    if (i === 0) { pay(p, 'wages', c.cost); if (d) d.absent = c.days; if (t) t.temp = c.days;
      return `Eine Aushilfe übernimmt ${t ? t.name : 'den LKW'} ab morgen – und fährt auch neue Aufträge, bis ${d ? d.name : 'der Fahrer'} wieder gesund ist. Kosten: ${eur(c.cost)}.`; }
    if (d) d.absent = c.days; if (t) t.waitDays += Math.max(0, c.days - 1); return `${t ? t.name : 'Der LKW'} wartet ${c.days} Tage. Hoffentlich wird es nicht zu spät für die Lieferung.`;
  },
  urlaub(p, c, i) {
    const d = p.drivers.find(x => x.id === c.did); if (!d) return '';
    if (i === 0) { d.absent = c.days; d.mood = clamp(d.mood + 25, 0, 100); return `${d.name} bedankt sich und fährt in den Urlaub.`; }
    d.mood = clamp(d.mood - 20, 0, 100); return `${d.name} ist enttäuscht.`;
  },
  geburtstag(p, c, i) {
    const d = p.drivers.find(x => x.id === c.did); if (!d) return '';
    if (i === 0) { pay(p, 'other', 100); d.mood = clamp(d.mood + 15, 0, 100); return `${d.name} freut sich riesig über das Geschenk.`; }
    d.mood = clamp(d.mood + 2, 0, 100); return `${d.name} bedankt sich für die Glückwünsche.`;
  },
};

// Ereignisse: etwa jeden 2.–3. Tag eins, und nie länger als 4 Tage gar nichts
const EVENT_MAX_QUIET = 4;
function dailyEvent(p) {
  const quiet = G.day - (p.lastEventDay === undefined ? G.day - 1 : p.lastEventDay);
  const p0 = quiet >= EVENT_MAX_QUIET ? 1 : clamp(0.3 + 0.03 * p.trucks.length, 0, 0.6);
  const n = chance(p0) ? (chance(0.15) ? 2 : 1) : 0;
  for (let i = 0; i < n; i++) {
    const ev = pickWeighted(EVENTS, e => e.w(p));
    if (ev) { ev.run(p); p.lastEventDay = G.day; }
  }
}
// Spätestens alle 3 Tage eine kleine Entscheidung – auch mit nur einem oder zwei LKWs (nach der Fahrt, wenn die LKWs angekommen sind)
function smallDecision(p) {
  if (p.pending.length) p.lastChoiceDay = G.day;
  else if (G.day - (p.lastChoiceDay || 0) >= 3) {
    const ev = pickWeighted(SMALL_DECISIONS, e => e.w(p));
    if (ev && ev.w(p) > 0) { ev.run(p); if (p.pending.length) p.lastChoiceDay = G.day; }
  }
}
// Kleine Entscheidungen fürs Management (Zuladung, freier Tag, Werbung, Werkstatt-Angebot, Eilauftrag)
const SMALL_DECISIONS = [
  { id: 'zuladung', w: p => zuladungTrucks(p).length * 1.2, run(p) {
      const t = pick(zuladungTrucks(p)), bonus = round10(rnd(160, 380)), o = t.job.order;
      p.pending.push({ ev: 'zuladung', ctx: { tid: t.id, bonus }, title: '📦 Noch etwas mitnehmen?',
        text: `Ein Kunde an der Strecke fragt, ob ${t.name} auf dem Weg nach ${CITY[o.to].name} noch eine Kiste mitnehmen kann. Das bringt ${eur(bonus)} extra – aber die Fahrt dauert dann einen Tag länger.`,
        options: [`Ja, mitnehmen (+${eur(bonus)})`, 'Nein, lieber pünktlich'], anim: tAn(p, t, 'zuladung') });
    } },
  { id: 'freitag', w: p => freeDayDrivers(p).length * 0.6, run(p) {
      const d = pick(freeDayDrivers(p)), t = truckOf(p, d), why = pick(['Mein Enkel wird getauft', 'Meine Tochter heiratet', 'Der Monteur kommt wegen der Waschmaschine', 'Mein Kegelverein hat Jubiläum', 'Mein Hund muss zum Tierarzt']);
      p.pending.push({ ev: 'freitag', ctx: { did: d.id }, title: '🙋 Ein Tag frei?',
        text: `${d.name} fragt: „Chef, kann ich heute frei haben? ${why}.“ Dann bleibt ${t.name} heute in ${CITY[t.city].name} stehen.`,
        options: ['Ja, gerne (LKW steht heute)', 'Nein, wir brauchen Sie heute'], anim: { k: 'freitag', d: driverAnim(d) } });
    } },
  { id: 'werbung', w: p => p.cash > 4000 && p.rep < 95 && (G.day - (p.lastAdDay || -99)) > 20 ? 0.7 : 0, run(p) {
      const cost = round10(rnd(500, 1100)), rep = rint(3, 6); p.lastAdDay = G.day;
      p.pending.push({ ev: 'werbung', ctx: { cost, rep }, title: '📣 Anzeige im Brummi-Boten?',
        text: `Die Zeitung bietet Ihnen eine große Anzeige für ${eur(cost)} an. Dann kennen mehr Kunden Ihre Spedition – das verbessert den Ruf (und gute Firmen zahlen mehr).`,
        options: [`Ja, Anzeige schalten (${eur(cost)})`, 'Nein, zu teuer'], anim: meAnim(p, 'werbung', { firma: p.company || p.name }) });
    } },
  { id: 'durchsicht', w: p => p.trucks.filter(t => t.status === 'frei' && t.cond < 88).length * 0.8, run(p) {
      const t = pick(p.trucks.filter(t => t.status === 'frei' && t.cond < 88)), cost = Math.max(80, round10(repairCost(t) * 0.55));
      p.pending.push({ ev: 'durchsicht', ctx: { tid: t.id, cost }, title: '🔧 Werkstatt-Angebot',
        text: `Die Werkstatt in ${CITY[t.city].name} hat heute Zeit: ${t.name} (Zustand ${Math.round(t.cond)} %) bekommt eine Durchsicht zum halben Preis – ${eur(cost)} statt ${eur(repairCost(t))}. Der LKW steht dafür heute.`,
        options: [`Ja, durchsehen lassen (${eur(cost)})`, 'Nein, heute wird gefahren'], anim: tAn(p, t, 'werkstatt') });
    } },
  { id: 'eilig', w: p => p.trucks.filter(t => truckReady(p, t)).length * 0.8, run(p) {
      const t = pick(p.trucks.filter(t => truckReady(p, t))), T = TTYPE[t.type], firm = pick(CARGO[pick(T.cargo)].firms);
      p.pending.push({ ev: 'eilig', ctx: { tid: t.id, city: t.city, firm }, title: '☎️ Eiliger Anruf',
        text: `${firm} ruft an: „Wir haben in ${CITY[t.city].name} eine dringende Ladung – heute noch! Wir zahlen gut.“ ${t.name} steht gerade dort.`,
        options: ['Angebot ansehen', 'Nein, danke'], anim: meAnim(p, 'anruf', { bubble: 'Heute noch? Mal sehen …' }) });
    } },
];
const zuladungTrucks = p => loadedRoute(p).filter(t => { const l = t.job.legs[t.job.leg]; return l.km - l.done > 60 && !t.waitDays; });
const freeDayDrivers = p => staff(p).filter(d => { const t = truckOf(p, d); return t && t.status === 'frei' && !d.leaving && d.absent === 0; });

// ---------- Speichern ----------
// Mehrere Speicherplätze: Liste unter SLOTS_KEY, jedes Spiel unter SLOT_PREFIX + id
const SLOTS_KEY = 'brummiKontor.slots.v1', SLOT_PREFIX = 'brummiKontor.slot.', LAST_KEY = 'brummiKontor.lastSlot';
function slotList() {
  let L = null;
  try { L = JSON.parse(localStorage.getItem(SLOTS_KEY)); } catch (e) { L = null; }
  if (!Array.isArray(L)) {   // alter Einzel-Spielstand wird zum ersten Speicherplatz
    L = [];
    try {
      const old = localStorage.getItem(SAVE_KEY);
      if (old) {
        const g = JSON.parse(old);
        if (validGame(g)) { g.slotId = 1; L.push(slotMeta(g, 'Spielstand 1')); localStorage.setItem(SLOT_PREFIX + 1, JSON.stringify(g)); localStorage.setItem(LAST_KEY, '1'); }
        localStorage.removeItem(SAVE_KEY);
      }
      localStorage.setItem(SLOTS_KEY, JSON.stringify(L));
    } catch (e) { console.error(e); }
  }
  return L;
}
function slotMeta(g, name) {
  return { id: g.slotId, name, day: g.day, players: g.players.map(p => p.company || p.name), saved: Date.now() };
}
const slotSort = L => L.slice().sort((a, b) => b.saved - a.saved);
function newSlotId() { const L = slotList(); return L.reduce((m, s) => Math.max(m, s.id), 0) + 1; }
function defaultSlotName() { const L = slotList(); let n = L.length + 1; while (L.some(s => s.name === 'Spielstand ' + n)) n++; return 'Spielstand ' + n; }
// gibt true zurück, wenn es geklappt hat
function save(name) {
  if (!G) return false;
  try {
    const L = slotList();
    if (!G.slotId) G.slotId = newSlotId();
    localStorage.setItem(SLOT_PREFIX + G.slotId, JSON.stringify(G));
    const i = L.findIndex(s => s.id === G.slotId);
    const meta = slotMeta(G, name || (i >= 0 ? L[i].name : defaultSlotName()));
    if (i >= 0) L[i] = meta; else L.push(meta);
    localStorage.setItem(SLOTS_KEY, JSON.stringify(L));
    localStorage.setItem(LAST_KEY, String(G.slotId));
    return true;
  } catch (e) {
    console.error(e);
    if (typeof toast === 'function' && Date.now() - (save.warned || 0) > 20000) save.warned = Date.now(), toast('⚠️ Der Speicher ist voll! Bitte unter „📁 Spielstände“ alte Spielstände löschen.');
    return false;
  }
}
// Spiel als neuen, eigenen Speicherplatz ablegen (Kopie)
function saveAsNew(name) { G.slotId = newSlotId(); return save(name || defaultSlotName()); }
function lastSlotId() { const L = slotList(), id = Number(localStorage.getItem(LAST_KEY)); return L.some(s => s.id === id) ? id : (slotSort(L)[0] || {}).id || 0; }
function load(id = lastSlotId()) {
  try {
    const s = localStorage.getItem(SLOT_PREFIX + id); if (!s) return false;
    const g = JSON.parse(s); if (!validGame(g)) return false;
    G = g; G.slotId = id; migrate(); localStorage.setItem(LAST_KEY, String(id)); return true;
  } catch (e) { return false; }
}
function renameSlot(id, name) { const L = slotList(), s = L.find(x => x.id === id); if (s) { s.name = name; localStorage.setItem(SLOTS_KEY, JSON.stringify(L)); } }
function deleteSlot(id) {
  const L = slotList().filter(x => x.id !== id);
  localStorage.removeItem(SLOT_PREFIX + id); localStorage.setItem(SLOTS_KEY, JSON.stringify(L));
}
// ältere Spielstände ergänzen
function migrate() {
  if (!G.market) initMarket();
  if (!G.p2p) G.p2p = [];
  for (const p of G.players) { p.awards = p.awards || {}; p.contracts = p.contracts || []; for (const t of p.trucks) if (t.fullStart === undefined) t.fullStart = true; }
  if (!G.used) weeklyExtras();
  for (const p of G.players) for (const t of p.trucks) if (t.tuev == null) t.tuev = G.day + rint(2, 11) * 30;   // TÜV neu: Restlaufzeit verteilen
  wxEnsure();
  for (const p of G.players) { if (p.spouse === undefined) p.spouse = makeSpouse(); if (p.cashPrev === undefined) p.cashPrev = p.cash; }
  for (const p of G.players) { if (p.valPrev === undefined) p.valPrev = companyValue(p); }
  if (!G.loadsV) {   // neu: mehrere Aufträge pro LKW, mehr Nutzlast
    G.loadsV = 1;
    for (const p of G.players) {
      for (const t of p.trucks) if (t.job && t.job.next !== undefined) { if (!t.job.more) t.job.more = t.job.next ? [t.job.next] : []; delete t.job.next; }
      if (!p.bankrupt) msg(p, '📦 Neu: Ein LKW kann jetzt mehrere Aufträge auf einmal mitnehmen, solange das Gewicht passt! Und die LKWs laden mehr: Der Pritschen-LKW ist jetzt ein echter 7,5-Tonner und trägt 7,5 t, der Kleintransporter 4 t.', 'good');
    }
  }
  if (!G.rent) { initRents(); for (const p of G.players) G.rent[p.hq] = 600; }   // bisher zahlten alle 600 €
  for (const p of G.players) {
    if (p.month && p.month.ads === undefined) { p.month.ads = 0; p.month.trailer = 0; }
    if (!p.bankrupt && !bossOf(p)) { p.drivers.push(makeBoss(p)); msg(p, '🧑‍✈️ Neu: Sie können jetzt selbst einen LKW fahren (1 Stern, kein Lohn)! Unter „Fahrer“ → „Mein Team“ teilen Sie sich einem LKW zu. Und jeder LKW kann jetzt auch zwei Fahrer haben – dann geht es schneller.', 'good'); }
  }
}
// ---------- LKW-Händler: Tagespreise ----------
function initMarket() { G.market = {}; G.marketPrev = {}; for (const T of TRUCK_TYPES) { G.market[T.id] = 1; G.marketPrev[T.id] = 1; } G.dealer = {}; }
function updateMarket() {
  if (!G.market) initMarket();
  for (const T of TRUCK_TYPES) {
    const f = G.market[T.id] || 1;
    G.marketPrev[T.id] = f;
    G.market[T.id] = clamp(f * (1 + rnd(-0.03, 0.03)) + (1 - f) * 0.08, 0.88, 1.15);
  }
}
const dealerPrice = tid => Math.round(TTYPE[tid].price * ((G.market && G.market[tid]) || 1) / 100) * 100;
function validGame(g) { return g && g.version === 1 && Array.isArray(g.players) && g.players.length > 0; }

// =====================================================================
//  Darlehen zwischen Spielern
//  Ablauf: Anfrage (ask) → Angebot mit Zinsen & Frist (offer) → läuft (active) → bezahlt (done)
//  abgelehnt/verfallen: no.  Aufschub: l.ext = { days, state: 'ask' }
// =====================================================================
const P2P_RATES = [0, 2, 5, 10, 15, 20, 30];
const P2P_WEEKS = [1, 2, 3, 4, 6, 8, 12];
const P2P_LATE_FEE = 0.05;           // Mahngebühr: 5 % des Betrags pro angefangener Woche Verzug
const pById = id => G.players.find(p => p.id === id);
const p2pList = () => G.p2p || (G.p2p = []);
const p2pLeft = l => Math.max(0, l.owed - (l.paid || 0));
function p2pNet(p) {
  if (!G || !G.p2p) return 0;
  let v = 0;
  for (const l of G.p2p) if (l.state === 'active') { if (l.lender === p.id) v += p2pLeft(l); if (l.borrower === p.id) v -= p2pLeft(l); }
  return v;
}
function p2pAsk(borrower, lender, amount, weeks, note) {
  const l = { id: nextId(), borrower: borrower.id, lender: lender.id, amount: round10(amount), weeks, note: (note || '').slice(0, 140), state: 'ask', day: G.day };
  p2pList().push(l);
  return l;
}
function p2pOffer(l, rate, weeks) {
  l.rate = rate; l.weeks = weeks; l.state = 'offer'; l.offerDay = G.day;
  const b = pById(l.borrower), le = pById(l.lender);
  msg(b, `💌 ${le.name} hat auf Ihre Geldanfrage geantwortet: ${eur(l.amount)} zu ${l.rate} % Zinsen, Rückzahlung in ${l.weeks} Woche(n). Sie können das Angebot jetzt annehmen.`, 'good');
}
function p2pDecline(l, byLender) {
  l.state = 'no';
  const b = pById(l.borrower), le = pById(l.lender);
  if (byLender) msg(b, `💌 ${le.name} möchte Ihnen leider kein Geld leihen (${eur(l.amount)}).`, 'warn');
  else msg(le, `💌 ${b.name} hat Ihr Darlehens-Angebot über ${eur(l.amount)} abgelehnt.`, 'info');
}
// Angebot annehmen: Geld fließt sofort
function p2pAccept(l) {
  const b = pById(l.borrower), le = pById(l.lender);
  if (le.bankrupt || le.cash < l.amount) { l.state = 'no'; msg(le, `💌 Das Darlehen an ${b.name} ist geplatzt – Ihr Kontostand reichte nicht.`, 'warn'); return false; }
  le.cash -= l.amount; b.cash += l.amount;
  l.state = 'active'; l.start = G.day; l.due = G.day + l.weeks * 7; l.paid = 0;
  l.owed = round10(l.amount * (1 + l.rate / 100));
  msg(le, `💶 ${b.name} hat Ihr Darlehen angenommen: ${eur(l.amount)} wurden überwiesen. Zurück bekommen Sie ${eur(l.owed)} bis ${fmtDate(l.due)}.`, 'good');
  return true;
}
function p2pRepay(l, amount) {
  const b = pById(l.borrower), le = pById(l.lender);
  const v = Math.min(round10(amount), p2pLeft(l));
  if (v <= 0) return 0;
  b.cash -= v; le.cash += v; l.paid = (l.paid || 0) + v;
  if (p2pLeft(l) <= 0) {
    l.state = 'done'; l.doneDay = G.day;
    msg(le, `✅ ${b.name} hat das Darlehen vollständig zurückgezahlt (insgesamt ${eur(l.owed)}).`, 'good');
  } else msg(le, `💶 ${b.name} hat ${eur(v)} vom Darlehen zurückgezahlt. Offen: ${eur(p2pLeft(l))}.`, 'good');
  return v;
}
function p2pAskExtension(l, days) { l.ext = { days, state: 'ask', day: G.day }; }
function p2pAnswerExtension(l, ok, days, extraRate) {
  const b = pById(l.borrower), le = pById(l.lender);
  if (ok) {
    const fee = round10(l.amount * extraRate / 100);
    l.due = Math.max(l.due, G.day) + days; l.owed += fee; l.overdue = false; l.lateWeeks = 0;
    l.ext = null;
    msg(b, `⏳ ${le.name} gewährt Ihnen Aufschub: neue Frist ${fmtDate(l.due)}${fee ? `, dafür ${extraRate} % Extra-Zinsen (${eur(fee)})` : ' – ohne Extra-Zinsen'}. Offen: ${eur(p2pLeft(l))}.`, 'good');
  } else {
    l.ext = null;
    msg(b, `⏳ ${le.name} gewährt Ihnen keinen Aufschub. Frist bleibt ${fmtDate(l.due)}.`, 'warn');
  }
}
// jeden Tag: fällige Darlehen einziehen, Mahngebühren, verfallene Anfragen
function p2pDay() {
  for (const l of p2pList()) {
    const b = pById(l.borrower), le = pById(l.lender);
    if (!b || !le) { l.state = 'no'; continue; }
    if ((l.state === 'ask' && G.day - l.day > 7) || (l.state === 'offer' && G.day - l.offerDay > 7)) { l.state = 'no'; continue; }
    if (l.state !== 'active') continue;
    if (b.bankrupt) { l.state = 'lost'; msg(le, `💸 ${b.name} ist pleite – ${eur(p2pLeft(l))} aus Ihrem Darlehen sind verloren.`, 'bad'); continue; }
    if (G.day < l.due) {
      if (l.due - G.day === 3) msg(b, `⏰ Erinnerung: Ihr Darlehen bei ${le.name} (${eur(p2pLeft(l))}) ist am ${fmtDate(l.due)} fällig.`, 'warn');
      continue;
    }
    // fällig
    if (b.cash >= p2pLeft(l)) {
      const v = p2pLeft(l);
      msg(b, `🏦 Ihr Darlehen bei ${le.name} war fällig: ${eur(v)} wurden automatisch zurücküberwiesen.`, 'info');
      p2pRepay(l, v);
      continue;
    }
    const late = G.day - l.due;
    if (!l.overdue || late >= ((l.lateWeeks || 0) + 1) * 7) {
      const fee = round10(l.amount * P2P_LATE_FEE);
      if (l.overdue) l.lateWeeks = (l.lateWeeks || 0) + 1;
      l.overdue = true; l.owed += fee;
      msg(b, `⚠️ Ihr Darlehen bei ${le.name} ist überfällig! Mahngebühr ${eur(fee)}. Offen: ${eur(p2pLeft(l))}. Zahlen Sie zurück oder bitten Sie um Aufschub (Bank).`, 'bad');
      msg(le, `⚠️ ${b.name} hat das Darlehen nicht pünktlich zurückgezahlt. Mahngebühr ${eur(fee)} kommt dazu. Offen: ${eur(p2pLeft(l))}.`, 'warn');
    }
  }
  // alte erledigte Einträge aufräumen
  if (G.p2p.length > 60) G.p2p = G.p2p.filter(l => ['ask', 'offer', 'active'].includes(l.state) || G.day - (l.doneDay || l.day) < 60);
}

// =====================================================================
//  Ehepartner: wünscht sich ab und zu etwas. Bei jedem Nein droht mit kleiner Chance die Scheidung.
// =====================================================================
const DIVORCE_CHANCE = 0.08;   // pro Nein: 8 % – man weiß nie, wann es zu viel ist
const WISHES = [
  // [Symbol, Wunsch (… möchte …), Preis von, bis, Dank, Enttäuschung]
  ['📿', 'eine neue Halskette – „die mit dem kleinen Herz, aus dem Schaufenster“', 600, 2400, 'strahlt und trägt die Kette sogar beim Frühstück', 'schaut traurig auf den leeren Hals'],
  ['🎁', 'zum Hochzeitstag ein richtig schönes Geschenk', 300, 1200, 'ist gerührt: „Du hast ja doch daran gedacht!“', 'sagt nur: „Schon gut. Ist ja nur unser Hochzeitstag.“'],
  ['🏠', 'dass endlich das undichte Dach repariert wird – „es tropft schon in den Kochtopf“', 1500, 4500, 'freut sich: Es tropft nicht mehr in die Suppe', 'stellt demonstrativ einen Eimer ins Wohnzimmer'],
  ['🧺', 'eine neue Waschmaschine – die alte hüpft beim Schleudern durch die Küche', 500, 1100, 'ist begeistert: „Sie hüpft nicht mal!“', 'wäscht jetzt Ihre Hemden mit der Hand – und zwar sehr laut'],
  ['🏖️', 'eine Woche Urlaub auf Mallorca', 1800, 3800, 'schickt Ihnen jeden Tag ein Foto vom Strand', 'hängt ein Poster von Mallorca über das Bett'],
  ['🍽️', 'ein schickes Abendessen im besten Restaurant der Stadt', 150, 400, 'schwärmt noch tagelang vom Nachtisch', 'kocht heute nur Dosensuppe – für Sie kalt'],
  ['🛋️', 'ein neues Sofa – das alte hat eine Kuhle in Ihrer Form', 900, 2200, 'macht es sich sofort gemütlich', 'setzt sich demonstrativ in Ihre Kuhle'],
  ['🌷', 'einen neuen Gartenzaun, weil Nachbars Dackel ständig die Tulpen ausgräbt', 700, 1600, 'winkt dem Dackel jetzt fröhlich zu', 'gibt Ihnen die Schuld an jeder ausgegrabenen Tulpe'],
  ['🚿', 'ein neues Badezimmer – „die Fliesen sind älter als unsere Ehe“', 3000, 7000, 'badet jetzt jeden Abend eine Stunde lang', 'erzählt allen Nachbarn von den alten Fliesen'],
  ['💐', 'einfach mal wieder Blumen – „ohne besonderen Grund“', 40, 90, 'stellt die Blumen auf den Esstisch und lächelt', 'sagt: „Früher hast du mir ständig Blumen gekauft.“'],
  ['🎫', 'zwei Karten für das große Schlager-Konzert', 180, 450, 'singt seit Tagen jedes Lied mit', 'singt die Lieder jetzt trotzdem – extra schief'],
  ['🧥', 'einen neuen Wintermantel', 250, 700, 'dreht sich vor dem Spiegel', 'friert vorwurfsvoll'],
  ['🐟', 'ein großes Aquarium für das Wohnzimmer', 600, 1500, 'hat den Fischen schon Namen gegeben', 'redet jetzt mit dem alten Goldfischglas'],
  ['🔧', 'dass die quietschende Haustür repariert wird – „seit drei Jahren!“', 120, 350, 'öffnet die Tür jetzt zehnmal am Tag, nur zum Spaß', 'ölt die Tür nicht – und sie quietscht lauter denn je'],
  ['🚲', 'ein neues E-Bike', 1400, 3200, 'fährt jetzt jeden Morgen eine Runde zum Bäcker', 'schiebt das alte Fahrrad mit lautem Seufzen'],
];
function makeSpouse() {
  const w = Math.random() < 0.5;
  return { id: nextId(), g: w ? 'w' : 'm', name: pick(w ? FIRST_NAMES_W : FIRST_NAMES_M), age: rint(50, 72), mood: 80, no: 0, since: G ? G.day : 0, lastWish: G ? G.day : 0 };
}
const spouseAnim = sp => ({ id: sp.id, name: sp.name, g: sp.g, age: sp.age, mood: sp.mood, spouse: true, look: sp.look ? JSON.parse(JSON.stringify(sp.look)) : undefined });
function familyDay(p) {
  const sp = p.spouse;
  if (!sp) {   // nach einer Scheidung lernt man irgendwann jemand Neues kennen
    if (p.divorcedDay !== undefined && G.day - p.divorcedDay > 60 && chance(1 / 50)) {
      p.spouse = makeSpouse();
      msg(p, `💘 Sie haben auf dem Rastplatz ${pick(['Kassel-Ost', 'Hamburg-Stillhorn', 'Irschenberg', 'Garbsen-Nord'])} ${p.spouse.name} kennengelernt – beim Streit um das letzte Fischbrötchen. Es hat sofort gefunkt! Kurz darauf wurde geheiratet.`, 'good', { k: 'ehe', d: spouseAnim(p.spouse) });
    }
    return;
  }
  if (G.day - (sp.lastWish || 0) < 14 || p.pending.some(e => e.ev === 'ehe')) return;
  if (!chance(1 / 30)) return;
  sp.lastWish = G.day;
  const wi = Math.floor(Math.random() * WISHES.length), [icon, wish, lo, hi] = WISHES[wi];
  const cost = round10(rnd(lo, hi));
  p.pending.push({ ev: 'ehe', ctx: { wi, cost }, title: `${icon} ${sp.name} hat einen Wunsch`,
    text: `Ihr${sp.g === 'w' ? 'e Frau' : ' Mann'} ${sp.name} möchte ${wish}. Kosten: ${eur(cost)}.`,
    options: [`Ja, gerne (${eur(cost)})`, 'Nein, das ist zu teuer'], anim: { k: 'ehe', d: spouseAnim(sp) } });
}
function divorce(p) {
  const sp = p.spouse, settle = round10(Math.max(5000, Math.max(0, p.cash) * 0.25)), monthly = round10(clamp(Math.max(0, p.cash) * 0.01, 300, 1500));
  pay(p, 'family', settle);
  p.alimony = { to: sp.name, amount: monthly, months: 12 };
  p.ex = sp.name; p.spouse = null; p.divorcedDay = G.day;
  for (const o of activePlayers()) if (o !== p) msg(o, `📰 Klatsch: ${p.name} von ${p.company || p.name} und ${sp.name} lassen sich scheiden! Der Anwalt soll schon einen neuen Sportwagen bestellt haben.`, 'info');
  return `💔 Das war ein Nein zu viel! ${sp.name} packt die Koffer und reicht die Scheidung ein. Sie müssen sofort ${eur(settle)} Abfindung zahlen und ein Jahr lang ${eur(monthly)} Unterhalt im Monat.`;
}

// =====================================================================
//  Feiertage, Familie, Enkel
// =====================================================================
function easterOf(year) { // Gauß'sche Osterformel → Datum des Ostersonntags
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
const sameDate = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const KIDS = ['Emma', 'Leon', 'Mia', 'Paul', 'Hanna', 'Ben', 'Lina', 'Finn', 'Marie', 'Noah', 'Lea', 'Elias', 'Ida', 'Jonas'];
function holidayDay(date) {
  const mon = date.getMonth(), dd = date.getDate();
  const easter = easterOf(date.getFullYear()), thu = new Date(easter); thu.setDate(easter.getDate() - 3);
  if (mon === 11 && dd === 18) for (const p of activePlayers()) if (p.drivers.length) {
    const big = round10(300 + 120 * p.drivers.length), small = round10(40 * p.drivers.length);
    p.pending.push({ ev: 'weihnachtsfeier', ctx: { big, small }, title: '🎄 Weihnachtsfeier',
      text: `Bald ist Weihnachten! Ihre ${p.drivers.length} Fahrer fragen, ob es dieses Jahr eine Weihnachtsfeier gibt.`,
      options: [`Große Feier mit Gänsebraten (${eur(big)})`, `Glühwein im Hof (${eur(small)})`, 'Dieses Jahr keine Feier'], anim: { k: 'weihnacht', d: driverAnim(pick(p.drivers)), bubble: 'Gibt es eine Feier, Chef?' } });
  }
  if (mon === 11 && dd === 24) newsAll('🎄 Frohe Weihnachten! Die Redaktion des Brummi-Boten wünscht allen Fahrern ruhige Feiertage, leere Autobahnen und Plätzchen ohne Rosinen. Verkehrsminister Schlagloch verschenkt dieses Jahr Gutscheine für Baustellen.', 'good', { k: 'weihnacht', bubble: 'Frohe Weihnachten!' });
  if (mon === 11 && dd === 31) newsAll('🎆 Silvester! Heute Nacht knallt es überall. Tipp der Redaktion: Raketen bitte nicht aus dem Führerhaus starten. Der Finanzminister zündet traditionell die Wunderkerze – eine einzige, aus Spargründen.', 'info', { k: 'neujahr', bubble: 'Gleich knallt es!' });
  if (mon === 0 && dd === 1) for (const p of activePlayers()) msg(p, `🥂 Frohes neues Jahr ${date.getFullYear()}! Firmenwert zum Jahresbeginn: ${eur(companyValue(p))}. Auf ein erfolgreiches Jahr!`, 'good', meAnim(p, 'neujahr'));
  if (sameDate(date, thu)) {
    newsAll('🐰 Ostern steht vor der Tür! Die Osterhasen-Manufaktur Langohr sucht dringend Speditionen für Schokohasen.', 'good');
    for (const p of activePlayers()) if (p.trucks.length) {
      const t = pick(p.trucks), T = TTYPE[t.type];
      const o = makeOrder(t.status === 'frei' ? t.city : p.hq, { cargo: pick(T.cargo), maxCap: T.cap, bonus: 1.7, owner: p.id });
      o.firm = 'Osterhasen-Manufaktur Langohr'; o.offerUntil = G.day + 3; G.orders.push(o);
      msg(p, `🐰 Osterauftrag! ${o.firm} bietet Ihnen ${eur(o.pay)} für eine Fahrt von ${CITY[o.from].name} nach ${CITY[o.to].name} (siehe „Aufträge“).`, 'good', meAnim(p, 'ostern'));
    }
  }
  if (G.day > 0 && G.day % 365 === 0) for (const p of activePlayers()) {
    const years = G.day / 365;
    p.rep = clamp(p.rep + 3, 0, 100); for (const d of p.drivers) d.mood = clamp(d.mood + 5, 0, 100);
    msg(p, `🎂 Ihre Firma ${p.company || p.name} wird ${years} Jahr${years > 1 ? 'e' : ''} alt! Die Fahrer feiern mit Kuchen, Ihr Ruf steigt. Ronny Rabatt schickt einen Präsentkorb – das Haltbarkeitsdatum ist leider abgelaufen.`, 'good', meAnim(p, 'jubilaeum'));
  }
}
// nette Momente mit dem Ehepartner, Hochzeitstag, Enkel
function familyExtras(p) {
  const sp = p.spouse;
  if (sp && G.day > sp.since) {
    const age = G.day - sp.since;
    if (age % 365 === 364) msg(p, `💍 Erinnerung: Morgen ist Ihr Hochzeitstag mit ${sp.name}! Nicht vergessen …`, 'warn', { k: 'ehe', d: spouseAnim(sp), bubble: 'Morgen ist doch unser Tag …' });
    if (age % 365 === 0) {
      const cost = round10(rnd(150, 450)), years = age / 365;
      p.pending.push({ ev: 'hochzeitstag', ctx: { cost, years }, title: `💍 ${years}. Hochzeitstag`,
        text: `Heute vor ${years} Jahr${years > 1 ? 'en' : ''} haben Sie ${sp.name} geheiratet. ${sp.name} schaut Sie erwartungsvoll an …`,
        options: [`Rosen und schickes Essen (${eur(cost)})`, 'Ein Kuss muss reichen'], anim: { k: 'ehe', d: spouseAnim(sp) } });
      return;
    }
    if (chance(1 / 45)) {
      const nice = [
        () => { for (const d of p.drivers) d.mood = clamp(d.mood + 6, 0, 100); return `🍰 ${sp.name} hat für alle Fahrer einen Riesen-Kuchen gebacken. Die Stimmung steigt!`; },
        () => { const v = rint(2, 6) * 100; earn(p, v); return `📒 ${sp.name} hat die Buchhaltung durchgesehen und einen Fehler gefunden: ${eur(v)} zurück vom Finanzamt!`; },
        () => { const v = rint(10, 30) * 10; earn(p, v); return `🎳 ${sp.name} hat das Kegelturnier gewonnen und spendiert der Firma das Preisgeld: ${eur(v)}.`; },
        () => { p.rep = clamp(p.rep + 2, 0, 100); return `☕ ${sp.name} hat den Kunden im Büro Kaffee und Kekse serviert. Alle reden von Ihrer freundlichen Firma.`; },
        () => { sp.mood = clamp(sp.mood + 10, 0, 100); return `💌 ${sp.name} hat Ihnen einen Zettel in die Brotdose gelegt: „Fahr vorsichtig, Schatz!“`; },
      ];
      msg(p, pick(nice)(), 'good', { k: 'ehe', d: spouseAnim(sp) });
      return;
    }
  }
  if (chance(1 / 90)) {
    const a = pick(KIDS), b = pick(KIDS.filter(k => k !== a));
    p.pending.push({ ev: 'enkel', ctx: { a, b }, title: '👧👦 Die Enkel sind da!',
      text: `${a} und ${b} sind zu Besuch und wollen unbedingt einmal im großen LKW mitfahren und die Hupe drücken!`,
      options: ['Eine Runde ums Depot fahren', 'Lieber Eis essen gehen (30 €)'], anim: meAnim(p, 'enkel') });
  }
}

// =====================================================================
//  Pokale, Monatssieger, Statistik
// =====================================================================
const AWARDS = [
  ['erste', '📦', 'Erste Lieferung', 'Die erste Ladung abgeliefert', p => p.stats.deliveries >= 1],
  ['lief50', '🥉', 'Fleißige Brummis', '50 Lieferungen', p => p.stats.deliveries >= 50],
  ['lief250', '🥈', 'Logistik-Profi', '250 Lieferungen', p => p.stats.deliveries >= 250],
  ['lief1000', '🥇', 'Speditions-Legende', '1.000 Lieferungen', p => p.stats.deliveries >= 1000],
  ['lkw3', '🚚', 'Kleiner Fuhrpark', '3 LKWs gleichzeitig', p => p.trucks.length >= 3],
  ['lkw10', '🚛', 'Große Flotte', '10 LKWs gleichzeitig', p => p.trucks.length >= 10],
  ['typen5', '🎨', 'Sammler', '5 verschiedene LKW-Typen', p => new Set(p.trucks.map(t => t.type)).size >= 5],
  ['wert250', '💶', 'Viertelmillionär', 'Firmenwert 250.000 €', p => companyValue(p) >= 250000],
  ['wert500', '💰', 'Halbmillionär', 'Firmenwert 500.000 €', p => companyValue(p) >= 500000],
  ['million', '👑', 'Millionär', 'Firmenwert 1 Million €', p => companyValue(p) >= 1000000],
  ['ruf90', '⭐', 'Bester Ruf', 'Ruf von 90 oder mehr', p => p.rep >= 90],
  ['puenktlich', '⏱️', 'Pünktlich wie die Maurer', '25 Lieferungen hintereinander pünktlich', p => (p.stats.streak || 0) >= 25],
  ['ronny', '🤝', 'Ronny besiegt', 'Einen LKW bei Ronny heruntergehandelt', p => (p.stats.ronnyWins || 0) >= 1],
  ['fahrer5', '🌟', 'Spitzenfahrer', 'Ein Fahrer mit 5 Sternen', p => p.drivers.some(d => d.skill >= 5)],
  ['schuldenfrei', '🕊️', 'Schuldenfrei', 'Einen Kredit von mindestens 50.000 € komplett zurückgezahlt', p => p.loan === 0 && (p.stats.maxLoan || 0) >= 50000],
  ['ehe2', '💍', 'Glückliche Ehe', '2 Jahre verheiratet, ohne Scheidung', p => p.spouse && G.day - p.spouse.since >= 730],
  ['sieger3', '🏆', 'Dreifacher Monatssieger', '3-mal Monatssieger', p => (p.stats.monthWins || 0) >= 3],
  ['ausbau', '🏢', 'Expansion', 'Eine Niederlassung oder eigene Tankstelle', p => !!p.station || (p.branches || []).length > 0],
  ['vertrag', '📋', 'Verlässlicher Partner', 'Einen Rahmenvertrag ohne Fehler erfüllt', p => (p.stats.contractsDone || 0) >= 1],
];
function checkAwards(p) {
  p.awards = p.awards || {};
  if (p.loan > (p.stats.maxLoan || 0)) p.stats.maxLoan = p.loan;
  const fresh = [];
  for (const [id, icon, name, desc, test] of AWARDS) if (!p.awards[id] && test(p)) { p.awards[id] = G.day; fresh.push([icon, name, desc]); }
  for (const [icon, name, desc] of fresh) msg(p, `🏆 Neuer Pokal: ${icon} „${name}“ – ${desc}!`, 'good');
  return fresh;
}
function monthWinner() {
  const act = activePlayers().filter(p => p.lastReport);
  if (act.length < 2) return;
  const w = act.reduce((a, b) => b.lastReport.result > a.lastReport.result ? b : a);
  if (w.lastReport.result <= 0) return;
  w.stats.monthWins = (w.stats.monthWins || 0) + 1;
  newsAll(`🏆 Monatssieger ${w.lastReport.title}: ${w.name} (${w.company || w.name}) mit ${eur(w.lastReport.result)} Gewinn! Der Wanderpokal steht jetzt in ${CITY[w.hq].name}.`, 'good', meAnim(w, 'pokal', { bubble: 'Monatssieger!' }));
}
function trackDelivery(p, o, amount, late) {
  const s = p.stats;
  s.cargo = s.cargo || {}; s.routes = s.routes || {};
  const c = s.cargo[o.cargo] || (s.cargo[o.cargo] = { n: 0, sum: 0 }); c.n++; c.sum += amount;
  const key = `${o.from}>${o.to}`, r = s.routes[key] || (s.routes[key] = { n: 0, sum: 0 }); r.n++; r.sum += amount;
  s.streak = late > 0 ? 0 : (s.streak || 0) + 1;
  if (!s.best || amount > s.best.amount) s.best = { amount, from: o.from, to: o.to, cargo: o.cargo, day: G.day };
  s.revenue = (s.revenue || 0) + amount;
}

// =====================================================================
//  Rahmenverträge: jede Woche eine feste Lieferung
// =====================================================================
function contractOrder(p, c) {
  const o = makeOrder(c.from, { cargo: c.cargo, to: c.to, owner: p.id });
  Object.assign(o, { pay: c.pay, weight: c.weight, firm: c.firm, offerUntil: c.due, contract: c.id, special: false });
  G.orders.push(o); c.oid = o.id;
}
function contractDay(p) {
  for (const c of p.contracts || []) {
    if (c.left <= 0 || G.day < c.due) continue;
    const open = G.orders.find(o => o.id === c.oid);
    if (open) {
      G.orders = G.orders.filter(o => o !== open); c.missed++;
      pay(p, 'fines', c.penalty); p.rep = clamp(p.rep - 3, 0, 100);
      msg(p, `📋 Rahmenvertrag mit ${c.firm}: Die Lieferung dieser Woche wurde nicht übernommen! Vertragsstrafe ${eur(c.penalty)}.`, 'bad');
    }
    c.left--;
    if (c.left > 0) { c.due += 7; contractOrder(p, c); msg(p, `📋 Neue Wochenlieferung für ${c.firm}: ${CITY[c.from].name} → ${CITY[c.to].name}, ${eur(c.pay)}. Bis ${fmtDate(c.due)} übernehmen! (noch ${c.left} Woche(n))`, 'info'); }
    else if (!c.missed) {
      const bonus = round10(c.pay * 0.6); earn(p, bonus); p.rep = clamp(p.rep + 5, 0, 100); p.stats.contractsDone = (p.stats.contractsDone || 0) + 1;
      msg(p, `🎉 Rahmenvertrag mit ${c.firm} erfüllt – jede Woche pünktlich! Treuebonus ${eur(bonus)}, Ihr Ruf steigt.`, 'good');
    } else msg(p, `📋 Der Rahmenvertrag mit ${c.firm} ist beendet (${c.missed}-mal nicht geliefert).`, 'warn');
  }
  if (p.contracts) p.contracts = p.contracts.filter(c => c.left > 0 || G.day - c.due < 30);
}

// =====================================================================
//  Firmen-Ausbau: Niederlassung, Tankstelle, Lehrgang, Gebrauchte
// =====================================================================
const BRANCH_COST = 60000, BRANCH_MONTHLY = 900, STATION_COST = 80000, STATION_MONTHLY = 300, STATION_DISCOUNT = 0.85;
const trainCost = d => 700 + 800 * d.skill;
const TRAIN_DAYS = 4;
function buyBranch(p, city) {
  if (p.cash < BRANCH_COST || city === p.hq || (p.branches || []).some(b => b.city === city)) return false;
  pay(p, 'other', BRANCH_COST); (p.branches = p.branches || []).push({ city, since: G.day });
  logNow(p, `🏢 Neue Niederlassung in ${CITY[city].name} eröffnet (${eur(BRANCH_COST)}).`, 'good');
  return true;
}
function buyStation(p) {
  if (p.station || p.cash < STATION_COST) return false;
  pay(p, 'other', STATION_COST); p.station = { since: G.day };
  logNow(p, `⛽ Eigene Tankstelle in ${CITY[p.hq].name} gebaut (${eur(STATION_COST)}). Ab jetzt tanken Sie dort ${Math.round((1 - STATION_DISCOUNT) * 100)} % billiger.`, 'good');
  return true;
}
function startTraining(p, d) {
  const t = truckOf(p, d), cost = trainCost(d);
  if (d.skill >= 5 || d.absent > 0 || d.leaving || (t && t.status === 'unterwegs') || p.cash < cost) return false;
  pay(p, 'wages', cost); d.absent = TRAIN_DAYS; d.training = true;
  logNow(p, `🎓 ${d.name} ist ${TRAIN_DAYS} Tage auf Lehrgang (${eur(cost)}).`);
  return true;
}
// wöchentlich: Sonderaufträge ab Niederlassungen, neue Gebrauchte bei Ronny
function weeklyExtras() {
  for (const p of activePlayers()) for (const b of p.branches || []) for (let i = 0; i < 2; i++) {
    const o = makeOrder(b.city, { bonus: 1.2, owner: p.id }); o.special = false; o.branch = true; o.offerUntil = G.day + 6; G.orders.push(o);
  }
  G.used = [];
  for (let i = 0; i < 3; i++) {
    const T = pick(TRUCK_TYPES), km = rint(15, 65) * 10000, cond = rint(45, 85);
    G.used.push({ id: nextId(), type: T.id, km, cond, tires: rint(30, 90), lemon: chance(0.3), tuev: rint(1, 11) * 30,
      price: round10(T.price * Math.max(0.3, 0.8 - km / 1500000) * (0.55 + 0.4 * cond / 100) / 10) * 10 });
  }
}
function buyUsed(p, u) {
  if (p.cash < u.price) return null;
  pay(p, 'trucks', u.price);
  const t = makeTruck(p, u.type, p.hq);
  Object.assign(t, { km: u.km, cond: u.cond, tires: u.tires, lemon: u.lemon, used: true, tuev: G.day + (u.tuev || 180) });
  G.used = (G.used || []).filter(x => x !== u);
  const d = p.drivers.find(x => !x.truckId && !x.leaving); if (d) d.truckId = t.id;
  logNow(p, `Gebrauchten ${TTYPE[t.type].name} bei Ronny gekauft: ${t.name} für ${eur(u.price)} (${num(u.km)} km).${d ? ` Fahrer: ${d.name}.` : ''}`, 'good');
  return t;
}
// ---------- TÜV (Hauptuntersuchung) ----------
// Gilt ein Jahr. Kostet Geld; bei schlechtem Zustand (unter 60 %) kann der Prüfer ablehnen.
// Ohne gültige Plakette: Polizei kann den LKW anhalten und vorerst aus dem Verkehr ziehen.
const TUEV_DAYS = 365, TUEV_MIN_COND = 60, TUEV_POLICE = 0.05;
const tuevCost = t => round10(60 + TTYPE[t.type].price * 0.0015);
const tuevLeft = t => (t.tuev ?? 1e9) - G.day;
const tuevOk = t => tuevLeft(t) >= 0;
const tuevDate = day => { const d = dateOf(day); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
// Viele Kilometer = mehr Pannen und Defekte (300.000 km: doppelt so oft)
const kmWear = t => 1 + (t.km || 0) / 300000;
const oldAge = t => Math.max(0, (t.km || 0) - 200000) / 100000;
function doTuev(p, t) {
  if (!t || t.status !== 'frei') return null;
  const cost = tuevCost(t); pay(p, 'repairs', cost);
  let reason = null;
  if (t.defect && t.defect.licht) reason = 'Ein Scheinwerfer ist kaputt.';
  else if (t.cond < TUEV_MIN_COND && chance(0.5 + (TUEV_MIN_COND - t.cond) / 80)) reason = `Der Zustand ist zu schlecht (nur ${Math.round(t.cond)} %).`;
  else if (t.tires < 15) reason = 'Die Reifen sind abgefahren.';
  if (reason) {
    logNow(p, `🔍 ${t.name} ist beim TÜV durchgefallen (${eur(cost)}): ${reason}`, 'bad');
    return { ok: false, reason, cost };
  }
  t.tuev = G.day + TUEV_DAYS; t.tuevWarn = null;
  logNow(p, `🔍 ${t.name} hat den TÜV bestanden (${eur(cost)}). Neue Plakette bis ${tuevDate(t.tuev)}.`, 'good');
  return { ok: true, cost };
}
function tuevDay(p) {
  for (const t of p.trucks) {
    if (t.tuev == null) continue;
    const left = tuevLeft(t);
    if (left === 14 && t.tuevWarn !== 14) { t.tuevWarn = 14; msg(p, `🔍 Der TÜV von ${t.name} läuft in 14 Tagen ab (${tuevDate(t.tuev)}). Rechtzeitig erneuern: im Fuhrpark, wenn der LKW frei ist (${eur(tuevCost(t))}).`, 'warn'); }
    if (left === -1 && t.tuevWarn !== -1) { t.tuevWarn = -1; msg(p, `⚠️ Der TÜV von ${t.name} ist abgelaufen! Ohne Plakette kann die Polizei den LKW anhalten und aus dem Verkehr ziehen.`, 'bad'); }
    if (left < 0 && t.status === 'unterwegs' && !t.waitDays && chance(TUEV_POLICE)) policeTuev(p, t);
  }
}
function policeTuev(p, t) {
  const fine = rint(8, 20) * 10, days = rint(2, 3), cost = round10(tuevCost(t) * 1.5);
  const fix = t.cond < TUEV_MIN_COND ? round10(TTYPE[t.type].price * 0.0012 * (75 - t.cond)) : 0;
  pay(p, 'fines', fine); pay(p, 'repairs', cost + fix);
  t.waitDays = (t.waitDays || 0) + days; t.tuev = G.day + TUEV_DAYS; t.tuevWarn = null;
  if (fix) t.cond = 75;
  if (t.defect) t.defect.licht = 0;
  p.rep = clamp(p.rep - 3, 0, 100);
  msg(p, `👮 Polizeikontrolle: ${t.name} fährt ohne gültige TÜV-Plakette! Bußgeld ${eur(fine)}. Der LKW wird vorerst aus dem Verkehr gezogen und steht ${days} Tage – für die Nachprüfung zahlen Sie ${eur(cost)}${fix ? ` und ${eur(fix)} für nötige Reparaturen` : ''}.`, 'bad', tAn(p, t, 'kontrolle'));
}

// ---------- Handel zwischen Spielern (LKW kaufen/verkaufen) ----------
const tradeOpen = t => G.players.some(q => q.pending.some(e => e.ev === 'handel' && e.ctx.tid === t.id));
function tradeProblem(seller, buyer, t, price) {
  if (!t || !seller.trucks.includes(t)) return 'Den LKW gibt es nicht mehr.';
  if (t.status !== 'frei') return `${t.name} ist gerade unterwegs oder in der Werkstatt.`;
  if (buyer.bankrupt || seller.bankrupt) return 'Eine der Firmen ist pleite.';
  if (buyer.cash < price) return `${buyer.name} hat nicht genug Geld.`;
  return null;
}
function truckFacts(t) {
  return `${TTYPE[t.type].name}, ${num(Math.round(t.km))} km, Zustand ${Math.round(t.cond)} %, ${tuevOk(t) ? `TÜV bis ${tuevDate(t.tuev)}` : 'TÜV abgelaufen'}${t.trailer && t.trailer.owned ? ', mit Anhänger' : ''}`;
}
// kind 'sell': from verkauft an to · kind 'buy': from möchte von to kaufen
function offerTrade(from, to, t, price, kind) {
  const sell = kind === 'sell';
  to.pending.push({ ev: 'handel', ctx: { kind, from: from.id, tid: t.id, price }, title: sell ? '🤝 LKW-Angebot von ' + from.name : '🤝 Kaufanfrage von ' + from.name,
    text: sell ? `${from.name} (${companyOf(from)}) bietet Ihnen ${t.name} an: ${truckFacts(t)}. Der LKW steht in ${CITY[t.city].name}. Preis: ${eur(price)}.`
      : `${from.name} (${companyOf(from)}) möchte Ihren ${t.name} kaufen (${truckFacts(t)}) und bietet ${eur(price)}. Beim Händler bekämen Sie ${eur(truckValue(t))}.`,
    options: sell ? [`Ja, kaufen (${eur(price)})`, 'Nein, danke'] : [`Ja, verkaufen (${eur(price)})`, 'Nein, behalten'] });
  logNow(from, sell ? `🤝 Sie haben ${to.name} ${t.name} für ${eur(price)} angeboten.` : `🤝 Sie haben ${to.name} ${eur(price)} für ${t.name} geboten.`);
}
function transferTruck(seller, buyer, t, price) {
  pay(buyer, 'trucks', price); earn(seller, price, 'sales');
  for (const d of seller.drivers) if (d.truckId === t.id) d.truckId = null;
  if (t.trailer && !t.trailer.owned) t.trailer = null;
  t.ad = null; t.temp = 0; t.hold = null;
  seller.trucks = seller.trucks.filter(x => x !== t);
  const old = t.name; t.name = `LKW ${++buyer.truckCounter}`;
  buyer.trucks.push(t);
  const d = buyer.drivers.find(x => !x.truckId && !x.leaving); if (d) d.truckId = t.id;
  logNow(seller, `🤝 ${old} an ${buyer.name} verkauft für ${eur(price)}.`, 'good');
  logNow(buyer, `🤝 ${t.name} (${TTYPE[t.type].name}) von ${seller.name} gekauft für ${eur(price)}.${d ? ` Fahrer: ${d.name}.` : ''}`, 'good');
  return { old, d };
}

function lemonCheck(p) { // „Gurken“ von Ronny gehen irgendwann kaputt
  for (const t of p.trucks) if (t.lemon && t.status === 'unterwegs' && chance(0.06)) {
    const cost = round10(TTYPE[t.type].price * rnd(0.04, 0.08)); t.lemon = false;
    pay(p, 'repairs', cost); t.waitDays += 3; t.cond = Math.max(0, t.cond - 20);
    msg(p, `🥒 Der gebrauchte ${t.name} von Ronny hat ein Getriebe aus Pappe! Großer Schaden: ${eur(cost)}, der LKW steht 3 Tage. Ronny am Telefon: „Gekauft wie gesehen, mein Freund!“`, 'bad', { k: 'panne', t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
  }
}

// ---------- Verkleidete Bewerber (sehr selten, nur zum Lachen) ----------
const DISGUISE_CHANCE = 0.04;   // pro neuer Bewerbung am Montag → etwa alle 2–3 Monate einer
const DISGUISES = {
  hund: { names: ['Bello Wauzinger', 'Rex Bellmann', 'Hasso Schnüffler', 'Waldi Knochenbach'], ihn: 'ihn', anim: 'hund',
    hobby: 'Stöckchen holen', food: 'Knochen (und Wurst)', music: 'Hundert Mann und ein Befehl – laut mitbellen', saying: '„Wuff … äh, ich meine: Guten Tag!“',
    reveal: d => `Beim Mittagessen hat ${d.name} einen Postboten gesehen und ist bellend hinterhergerannt. Der Schnurrbart ist abgefallen. ${d.name} ist … ein HUND! 🐶`,
    stay: d => `${d.name} darf bleiben! Er wedelt so stark mit dem Schwanz, dass der Fahrersitz wackelt. Er fährt weiter – mit offenem Fenster und Zunge im Wind.`,
    go: d => `${d.name} trottet traurig davon. Er hat aber vorher noch alle Reifen auf dem Hof markiert.` },
  katze: { names: ['Mieze Schnurrbusch', 'Felix Kratzmann', 'Minka von Samtpfote'], ihn: 'sie', anim: 'katze',
    hobby: '16 Stunden am Tag schlafen', food: 'Thunfisch aus der Dose', music: 'Schnurren in Dauerschleife', saying: '„Ich komme, wann ICH will.“',
    reveal: d => `${d.name} hat sich im Büro auf die warme Tastatur gelegt und laut geschnurrt. Unter dem Hut: spitze Ohren! ${d.name} ist eine KATZE! 🐱`,
    stay: d => `${d.name} bleibt. Sie fährt pünktlich – aber nur, wenn ihr danach ist. Im Fahrerhaus liegt jetzt ein Kissen.`,
    go: d => `${d.name} geht – schaut Sie dabei aber nicht einmal an. Typisch Katze.` },
  waschbaer: { names: ['Rocky Mülltonner', 'Waldemar Wühler', 'Bruno Kleptowski'], ihn: 'ihn', anim: 'waschbaer',
    hobby: 'Nachts Mülltonnen durchsuchen', food: 'Was in der Tonne so liegt', music: 'Nachtschicht-Radio', saying: '„Ich hab nichts geklaut. Diesmal.“',
    reveal: d => `Auf dem Hof fehlten jeden Morgen die Butterbrote. Die Kamera zeigt: ${d.name} – ohne Mantel – ist ein WASCHBÄR! 🦝`,
    stay: d => `${d.name} bleibt! Als Dank hat er die ganze Werkstatt aufgeräumt (und drei Schraubenschlüssel „ausgeliehen“).`,
    go: d => `${d.name} verschwindet über den Zaun. Mit ihm: zwei Thermoskannen und ein Wischmopp.` },
  alien: { names: ['Zorg Erdling', 'Xyrr Müller', 'Klaus vom Mars', 'Bleep Schmidt'], ihn: 'ihn', anim: 'alien',
    hobby: 'Sterne gucken (Heimweh)', food: 'Currywurst – „gibt es bei uns nicht“', music: 'Piepsen auf UKW', saying: '„Ich komme in Frieden – und pünktlich.“',
    reveal: d => `${d.name} hat an der Raststätte den Hut abgenommen. Zwei Antennen, grüne Haut, große schwarze Augen: ${d.name} ist ein AUSSERIRDISCHER! 👽 Er sagt, er wollte nur einmal die Autobahn A7 erleben.`,
    stay: d => `${d.name} bleibt! Er findet Deutschland „sehr ordentlich“ und hat aus Dankbarkeit das Navi repariert. Es spricht jetzt drei neue Sprachen.`,
    go: d => `${d.name} wird mit einem Lichtstrahl abgeholt. Die Nachbarn haben Fotos gemacht. Keiner glaubt ihnen.` },
};
function makeDisguised() {
  const d = makeDriver(), k = pick(Object.keys(DISGUISES));
  d.disguise = k; d.name = pick(DISGUISES[k].names); d.g = k === 'katze' ? 'w' : 'm';
  d.skill = Math.max(d.skill, 3); d.wage = round10(marketWage(d.skill) * 0.85);   // günstig und gut – verdächtig!
  return d;
}
function disguiseDay(p) {
  for (const d of p.drivers) {
    if (!d.disguise || d.revealed) continue;
    if (d.revealAt === undefined) d.revealAt = G.day + rint(3, 10);
    if (G.day < d.revealAt) continue;
    d.revealed = true;
    const K = DISGUISES[d.disguise];
    p.pending.push({ ev: 'verkleidung', ctx: { id: d.id, k: d.disguise }, anim: { k: 'verkleidung', d: { ...d } }, title: '😱 Das gibt es doch nicht!',
      text: K.reveal(d), options: ['Egal – fährt ja gut! Darf bleiben', `Das geht zu weit – Tschüss, ${d.name}`] });
    const wer = { katze: 'eine Katze', alien: 'ein Außerirdischer', hund: 'ein Hund', waschbaer: 'ein Waschbär' }[d.disguise];
    for (const q of activePlayers()) if (q !== p) msg(q, `📰 Unglaublich: Bei ${p.company || p.name} fährt ${wer} LKW!`, 'info');
  }
}

// =====================================================================
//  Wetter & Verkehr: Vorhersage für heute und morgen (steht in der Zeitung
//  und auf der Karte). Wer seine LKWs trotzdem durch ein Unwetter schickt,
//  muss mit Folgen rechnen. Abhilfe: einen Tag Pause machen oder andere Aufträge.
// =====================================================================
const WX = {
  regen:     { icon: '🌧️', name: 'Starkregen', kurz: 'den Starkregen',               m: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], w: 3 },
  gewitter:  { icon: '⛈️', name: 'Unwetter mit Hagel', kurz: 'das Unwetter',       m: [4, 5, 6, 7, 8], w: 2 },
  baustelle: { icon: '🚧', name: 'Vollsperrung & Baustelle', kurz: 'die Vollsperrung', m: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], w: 2 },
  ferien:    { icon: '🚗', name: 'Ferien-Stau', kurz: 'den Ferien-Stau',              m: [6, 7, 11], w: 3 },
  nebel:     { icon: '🌫️', name: 'Dichter Nebel', kurz: 'den Nebel',            m: [9, 10, 11, 0, 1], w: 2 },
  glaette:   { icon: '🧊', name: 'Frost und Glatteis', kurz: 'das Glatteis',       m: [10, 11, 0, 1, 2], w: 3 },
  schnee:    { icon: '❄️', name: 'Starker Schneefall', kurz: 'den Schneefall',       m: [11, 0, 1], w: 2 },
  sturm:     { icon: '💨', name: 'Sturmböen', kurz: 'den Sturm',                m: [9, 10, 11, 0, 1, 2], w: 1.5 },
};
const WX_HIT = 0.85;     // so wahrscheinlich passiert etwas, wenn ein LKW durch das Gebiet fährt
const wxXY = id => [CITY[id].lon * 71.4, CITY[id].lat * 111.2];
const wxDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function makeWx(day) {
  const mon = dateOf(day).getMonth(), kinds = Object.keys(WX).filter(k => WX[k].m.includes(mon));
  const n = pickWeighted([0, 1, 2, 3], x => [15, 35, 35, 15][x]), zones = [];
  for (let i = 0; i < n; i++) {
    const k = pickWeighted(kinds, x => WX[x].w);
    const free = CITIES.filter(c => !zones.some(z => wxDist(wxXY(z.city), wxXY(c.id)) < 220));
    if (!free.length) break;
    zones.push({ k, city: pick(free).id, r: rint(6, 10) * 10 });
  }
  return zones;
}
function wxEnsure() {
  G.wx = G.wx || {};
  for (const d of [G.day, G.day + 1]) if (!G.wx[d]) G.wx[d] = makeWx(d);
  for (const k of Object.keys(G.wx)) if (Number(k) < G.day - 1) delete G.wx[k];
}
const wxZones = day => (G.wx && G.wx[day]) || [];
// Strecke, die ein LKW heute fährt, als Punkte (km-Koordinaten)
function wxRoute(leg) {
  const ids = typeof abRoute === 'function' ? abRoute(leg.from, leg.to) : [leg.from, leg.to];
  return ids.map(wxXY);
}
function wxAt(poly, f) {
  const seg = []; let tot = 0;
  for (let i = 1; i < poly.length; i++) { const l = wxDist(poly[i - 1], poly[i]); seg.push(l); tot += l; }
  let want = clamp(f, 0, 1) * tot;
  for (let i = 0; i < seg.length; i++) {
    if (want <= seg[i] || i === seg.length - 1) { const g = seg[i] ? clamp(want / seg[i], 0, 1) : 0; return [poly[i][0] + (poly[i + 1][0] - poly[i][0]) * g, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * g]; }
    want -= seg[i];
  }
  return poly[0];
}
function wxTodayPath(p, t) {
  const T = TTYPE[t.type], pts = [];
  let left = truckSpeed(p, t), li = t.job.leg, done = t.job.legs[li].done;
  while (left > 0 && li < t.job.legs.length) {
    const leg = t.job.legs[li], poly = wxRoute(leg), step = Math.min(left, leg.km - done);
    const f0 = done / leg.km, f1 = (done + step) / leg.km;
    for (let k = 0; k <= 10; k++) pts.push(wxAt(poly, f0 + (f1 - f0) * k / 10));
    left -= step; li++; done = 0;
  }
  return pts;
}
function wxZoneOnPath(p, t, day) {
  if (!t.job) return null;
  const pts = wxTodayPath(p, t);
  return wxZones(day).find(z => { const c = wxXY(z.city); return pts.some(q => wxDist(q, c) <= z.r); }) || null;
}
// Folgen für einen LKW, der durch das Gebiet fährt
function wxHit(p, t, z) {
  const W = WX[z.k], where = CITY[z.city].name, an = k => ({ k, t: t.type, ...(typeof tAnim === 'function' ? tAnim(p, t) : {}) });
  const cost = (a, b) => { const c = round10(rnd(a, b)); pay(p, 'repairs', c); return c; };
  const tip = ' (Stand im Wetterbericht der Zeitung.)';
  let text, type = 'warn', anim = null;
  switch (z.k) {
    case 'regen':
      t.slow = Math.max(t.slow || 0, 0.4);
      if (chance(0.25)) { const c = cost(300, 800); t.cond = Math.max(0, t.cond - 6); text = `🌧️ Aquaplaning bei ${where}! ${t.name} ist bei Starkregen ins Rutschen gekommen und hat die Leitplanke gestreift. Reparatur: ${eur(c)}.`; type = 'bad'; anim = an('unfall'); }
      else { text = `🌧️ Starkregen bei ${where}: ${t.name} musste ganz langsam fahren und hat viel Zeit verloren.`; anim = an('regen'); }
      break;
    case 'gewitter': {
      t.slow = Math.max(t.slow || 0, 0.3); const c = cost(400, 1200); t.cond = Math.max(0, t.cond - 5);
      text = `⛈️ Hagelsturm bei ${where}! ${t.name} hat Dellen im Dach und eine kaputte Scheibe. Reparatur: ${eur(c)}.`; type = 'bad'; anim = an('gewitter'); break; }
    case 'baustelle':
      t.slow = Math.max(t.slow || 0, 0.6); text = `🚧 Vollsperrung bei ${where}: ${t.name} stand stundenlang im Stau.`; anim = an('stau'); break;
    case 'ferien':
      t.slow = Math.max(t.slow || 0, 0.6); text = `🚗 Ferien-Stau rund um ${where}: ${t.name} kam nur im Schritttempo voran.`; anim = an('stau'); break;
    case 'nebel':
      t.slow = Math.max(t.slow || 0, 0.45);
      if (chance(0.15)) { const c = cost(500, 1500); text = `🌫️ Im dichten Nebel bei ${where} gab es einen Auffahrunfall. ${t.name} ist beschädigt: ${eur(c)}.`; type = 'bad'; anim = an('unfall'); }
      else { text = `🌫️ Dichter Nebel bei ${where}: ${t.name} musste kriechen und hat viel Zeit verloren.`; anim = an('nebel'); }
      break;
    case 'glaette':
      if (chance(0.45)) { const c = cost(600, 1500); t.cond = Math.max(0, t.cond - 10); t.waitDays = Math.max(t.waitDays || 0, 1);
        text = `🧊 Glatteis bei ${where}! ${t.name} ist in den Graben gerutscht und musste abgeschleppt werden: ${eur(c)}. Der LKW steht einen Tag.`; type = 'bad'; }
      else { t.slow = Math.max(t.slow || 0, 0.5); text = `🧊 Spiegelglatte Straßen bei ${where}: ${t.name} kam nur langsam voran.`; }
      anim = an(type === 'bad' ? 'winter' : 'glaette'); break;
    case 'schnee':
      if (chance(0.35)) { t.waitDays = Math.max(t.waitDays || 0, 1); text = `❄️ Schneechaos bei ${where}! ${t.name} steckt fest und kommt erst morgen weiter.`; type = 'bad'; }
      else { t.slow = Math.max(t.slow || 0, 0.6); text = `❄️ Starker Schneefall bei ${where}: ${t.name} kam kaum voran.`; }
      anim = an('winter'); break;
    case 'sturm':
      t.slow = Math.max(t.slow || 0, 0.4);
      if (['sz', 'tr', 'p75'].includes(t.type) && chance(0.35)) { const c = cost(300, 700); text = `🌬️ Sturmböen bei ${where} haben die Plane von ${t.name} zerrissen. Neue Plane: ${eur(c)}.`; type = 'bad'; anim = an('sturm'); }
      else if (t.job) { const extra = rint(4, 9) * 10; t.job.legs[t.job.leg].km += extra; text = `🌬️ Sturm bei ${where}: Eine Brücke war für LKWs gesperrt, ${t.name} musste einen Umweg fahren (+${extra} km).`; anim = an('umleitung'); }
      break;
  }
  if (text) msg(p, text + tip, type, anim);
}
// Vor der Fahrt: welche LKWs fahren heute durch ein Gebiet?
function weatherHits(p, day) {
  for (const t of p.trucks) {
    if (t.status !== 'unterwegs' || !t.job) continue;
    const held = t.hold === day;
    if (truckSpec(t).heavy && isSunday(day)) continue;
    const z = wxZoneOnPath(p, t, day);
    if (held) { t.hold = null; if (z) msg(p, `👍 Gut aufgepasst! ${t.name} hat ${WX[z.k].kurz} bei ${CITY[z.city].name} abgewartet und fährt jetzt weiter.`, 'good'); continue; }
    if (t.waitDays > 0) continue;
    if (z && chance(WX_HIT)) wxHit(p, t, z);
  }
}
