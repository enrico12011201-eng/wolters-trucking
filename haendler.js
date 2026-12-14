'use strict';
// =====================================================================
//  Wolters Trucking – LKW-Händler „Ronny Rabatt“ (frei erfunden):
//  Tagespreise, Sofortkauf, Verhandeln und Ronnys Sympathie (Ruf).
// =====================================================================

// ---------- Aussehen: mood = 'happy' | 'neutral' | 'angry' ----------
function dealerSvg(size = 200, cls = '', mood = 'neutral') {
  const skin = '#dba27c', dark = '#16110e', line = '#8a5232';
  const happy = mood === 'happy', angry = mood === 'angry';
  const brows = angry ? `<path d="M84 90 L109 98 M156 90 L131 98" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>`
    : happy ? `<path d="M84 90 Q96 80 108 88 M132 88 Q144 80 156 90" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/>`
    : `<path d="M84 92 Q96 80 108 89 M132 93 Q144 89 156 93" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const lid = (x) => happy ? `<path d="M${x - 11} 106 Q${x} 96 ${x + 11} 106 Q${x} 101 ${x - 11} 106Z" fill="${dark}"/>`
    : `<ellipse cx="${x}" cy="105" rx="10.5" ry="7.5" fill="#fff" stroke="#3a2a20" stroke-width="1.5"/><circle class="pup" cx="${x + 3}" cy="106" r="4.2" fill="#2a1a10"/><circle cx="${x + 4.5}" cy="104.5" r="1.3" fill="#fff"/>
       <path d="M${x - 11.5} 105 Q${x} ${angry ? 95 : 92} ${x + 11.5} 105 L${x + 11.5} ${angry ? 101 : 102} Q${x} ${angry ? 99 : 98} ${x - 11.5} ${angry ? 101 : 102}Z" fill="${skin}"/>
       <path d="M${x - 11} ${angry ? 101 : 102} Q${x} ${angry ? 99 : 98} ${x + 11} ${angry ? 101 : 102}" stroke="${line}" stroke-width="2" fill="none"/>`;
  const closedMouth = angry
    ? `<path d="M100 161 Q122 149 146 161" stroke="#5a2a20" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : `<path d="M98 150 Q122 176 150 148 Q124 157 98 150Z" fill="#5a1f1f"/><path d="M101 151 Q124 157 147 149 L145 155 Q124 162 103 156Z" fill="#fff"/><rect x="126" y="152" width="6" height="6" rx="1" fill="#f2c200" stroke="#b08a00" stroke-width=".8"/>`;
  return `<svg class="figure dealer ${cls}" viewBox="0 12 240 250" width="${size}" height="${Math.round(size * 250 / 240)}" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="karo2" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#c98a2c"/>
      <rect y="11" width="30" height="8" fill="#7a4612" opacity=".55"/><rect x="11" width="8" height="30" fill="#7a4612" opacity=".55"/>
      <path d="M0 3 H30 M3 0 V30" stroke="#b3261e" stroke-width="1.4" opacity=".7"/></pattern></defs>
    <!-- Körper -->
    <path d="M14 262 Q20 204 78 190 L162 190 Q220 204 226 262Z" fill="url(#karo2)"/>
    <path d="M96 190 L120 244 L144 190Z" fill="#f29fc0"/>
    <path d="M96 190 L108 210 L119 194Z M144 190 L132 210 L121 194Z" fill="#fbc9db" stroke="#d47aa0" stroke-width="1.5"/>
    <path d="M112 214 q3 -4 6 0 q3 -4 6 0 M110 222 q3 -4 6 0 q3 -4 6 0 q3 -4 6 0" stroke="#3a2a20" stroke-width="1.6" fill="none"/>
    <path d="M92 190 L118 252 L84 262 L66 204Z M148 190 L122 252 L156 262 L174 204Z" fill="#6b3d10"/>
    <path d="M100 194 Q120 240 140 194" stroke="#f2c200" stroke-width="5.5" fill="none" stroke-dasharray="6 2.5"/>
    <circle cx="120" cy="233" r="10" fill="#f2c200" stroke="#b08a00" stroke-width="2"/><text x="120" y="238" text-anchor="middle" font-size="13" font-weight="900" fill="#7a5f00" font-family="Arial">€</text>
    <!-- Daumen hoch -->
    <path d="M176 262 L182 236 L216 236 L220 262Z" fill="url(#karo2)"/><path d="M182 236 L216 236 L215 242 L183 242Z" fill="#f29fc0"/>
    <rect x="180" y="206" width="36" height="32" rx="11" fill="${skin}" stroke="${line}" stroke-width="2"/>
    <path d="M186 208 Q182 184 194 180 Q204 180 202 196 L202 208Z" fill="${skin}" stroke="${line}" stroke-width="2"/>
    <path d="M190 216 H214 M190 224 H214" stroke="${line}" stroke-width="1.6"/><rect x="200" y="226" width="10" height="5" rx="2" fill="#f2c200" stroke="#b08a00"/>
    <!-- Hals, Ohren, Kopf -->
    <rect x="104" y="156" width="32" height="40" rx="12" fill="${skin}"/>
    <circle cx="71" cy="116" r="11" fill="${skin}"/><circle cx="169" cy="116" r="11" fill="${skin}"/><circle cx="172" cy="128" r="3.2" fill="#f2c200"/>
    <ellipse cx="120" cy="112" rx="50" ry="57" fill="${skin}"/>
    <ellipse cx="120" cy="150" rx="38" ry="19" fill="#3a2a20" opacity=".13"/>
    ${angry ? '<ellipse cx="90" cy="130" rx="10" ry="6" fill="#e0533a" opacity=".45"/><ellipse cx="152" cy="130" rx="10" ry="6" fill="#e0533a" opacity=".45"/>' : ''}
    <!-- Haare: Schmalztolle mit Koteletten -->
    <path d="M68 110 Q60 52 98 40 Q130 24 162 40 Q182 58 172 110 Q168 82 158 72 Q140 62 120 64 Q96 62 82 72 Q72 84 68 110Z" fill="${dark}"/>
    <path d="M86 48 Q104 14 156 24 Q140 28 134 40 Q114 34 86 48Z" fill="${dark}"/>
    <path d="M96 46 Q122 30 152 34" stroke="#fff" stroke-width="3" opacity=".4" fill="none"/><path d="M90 58 Q104 50 118 50" stroke="#fff" stroke-width="2" opacity=".3" fill="none"/>
    <path d="M68 98 L79 98 L79 130 L71 126Z M172 98 L161 98 L161 130 L169 126Z" fill="${dark}"/>
    <!-- Sonnenbrille oben auf dem Kopf -->
    <g><path d="M86 40 L114 38 Q115 56 101 57 Q87 56 86 40Z M126 38 L154 40 Q153 56 139 57 Q125 56 126 38Z" fill="#1e1e1e" stroke="#d4af37" stroke-width="2.2"/>
      <path d="M114 41 Q120 36 126 41" stroke="#d4af37" stroke-width="2.5" fill="none"/><path d="M92 43 L100 43 M132 43 L140 43" stroke="#fff" stroke-width="2" opacity=".55"/></g>
    ${brows}
    <g class="eyes shifty">${lid(97)}${lid(143)}</g>
    <!-- Nase, Schnurrbart, Mund, Zahnstocher -->
    <path d="M118 104 Q108 130 114 137 Q122 143 131 136 Q133 129 126 126" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round"/>
    <path d="M99 146 Q110 139 120 143 Q130 139 141 146 Q130 143 120 146 Q110 143 99 146Z" fill="${dark}"/>
    <g class="mouth"><g class="m-closed">${closedMouth}</g>
      <g class="m-open"><ellipse cx="123" cy="158" rx="15" ry="11" fill="#5a1f1f"/><rect x="110" y="147" width="27" height="5" fill="#fff"/><rect x="125" y="147" width="6" height="6" fill="#f2c200"/><ellipse cx="123" cy="164" rx="8" ry="4" fill="#e66"/></g></g>
    ${angry ? '' : '<path d="M146 153 L180 139" stroke="#e8cf98" stroke-width="3.2" stroke-linecap="round"/>'}
    ${angry ? '<path d="M178 70 q6 -8 0 -16 q-6 -8 0 -16" stroke="#9aa5ae" stroke-width="3" fill="none" opacity=".8"/><path d="M60 70 q-6 -8 0 -16 q6 -8 0 -16" stroke="#9aa5ae" stroke-width="3" fill="none" opacity=".8"/>' : ''}
  </svg>`;
}

const DEALER_NAME = 'Ronny Rabatt';
// ---------- Ronnys Sympathie (0 … 100, Start 50) ----------
function ronnySym(p) {
  if (typeof p.ronny !== 'number') { p.ronny = 50; p.ronnyDay = G.day; }
  const days = G.day - (p.ronnyDay ?? G.day);
  if (days > 0 && p.ronny < 50) p.ronny = Math.min(50, p.ronny + days * 0.5);   // vergisst langsam
  p.ronnyDay = G.day;
  return p.ronny;
}
function ronnyAdd(p, d) { ronnySym(p); p.ronny = clamp(p.ronny + d, 0, 100); }
const RONNY_LEVELS = [
  [80, '⭐ Stammkunde', 'Er mag Sie sehr und gibt Rabatt.'],
  [60, '😊 Guter Kunde', 'Er freut sich, Sie zu sehen.'],
  [40, '😐 Normaler Kunde', 'Ganz normale Preise.'],
  [20, '🤨 Misstrauisch', 'Er schlägt etwas auf die Preise drauf.'],
  [0, '😡 Hat Sie auf dem Kieker', 'Wucherpreise! Zahlen Sie öfter direkt, dann beruhigt er sich.'],
];
const ronnyLevel = s => RONNY_LEVELS.find(l => s >= l[0]);
const ronnyMood = (p, st) => (st && st.anger >= maxAnger(p)) || ronnySym(p) < 25 ? 'angry' : ronnySym(p) >= 60 ? 'happy' : 'neutral';
const maxAnger = p => ronnySym(p) < 25 ? 2 : 3;
// Preisfaktor: Stammkunde bis −8 %, Feind bis +20 %
function ronnyFactor(p) { const s = ronnySym(p); return s >= 50 ? 1 - (s - 50) / 50 * 0.08 : 1 + (50 - s) / 50 * 0.20; }
const r100 = v => Math.round(v / 100) * 100;
// Wut-Aufschlag auf einen LKW für den Rest des Tages (wenn Ronny beim Feilschen geplatzt ist)
function ronnyMarkup(p, tid) { const st = G.dealer && G.dealer[p.id]; return st && st.day === G.day && st.markup && st.markup[tid] || 0; }
const personalPrice = (p, tid) => r100(dealerPrice(tid) * (ronnyFactor(p) + ronnyMarkup(p, tid)));

const D_HELLO = {
  top: ['Ah, mein Lieblingskunde! Für Sie hab ich die Schmuckstücke extra poliert!', 'Da ist ja mein bester Kunde! Kaffee? Geht aufs Haus!', 'Für Stammkunden wie Sie gibt’s heute Sonderpreise – ganz ehrlich!'],
  good: ['Schön, Sie zu sehen! Was darf’s heute sein?', 'Na, Chef? Für Sie hab ich was ganz Feines!', 'Sie schon wieder – ich freu mich! Wirklich!'],
  mid: ['Na, Chef? Heute alles im Angebot – fast geschenkt!', 'Willkommen im Lastwagen-Paradies! Garantiert fast ehrlich!', 'Kommen Sie näher, die Laster beißen nicht. Ich manchmal schon.', 'Heute ganz frisch reingekommen. Also … frisch geputzt.'],
  low: ['Ach, Sie schon wieder … Ich halt mal meine Brieftasche fest.', 'Na? Wieder zum Feilschen hier? Die Preise sind heute leider etwas … gestiegen.', 'Bei Ihnen zähl ich nachher die Radkappen nach.'],
  bad: ['Sie?! Der Pfennigfuchser! Für Sie gibt’s heute nur Wucherpreise!', 'Schon wieder diese Feilsch-Maschine. Meine Preise heute: genauso frech wie Sie.', 'Wenn Sie nicht gleich zahlen, hol ich meinen Schäferhund. Der heißt Rabatt und beißt.'],
};
const helloKey = s => s >= 80 ? 'top' : s >= 60 ? 'good' : s >= 40 ? 'mid' : s >= 20 ? 'low' : 'bad';
const D_COUNTER = ['Was? {o}? Da muss ich ja Geld mitbringen! Sagen wir {a}.', 'Sie wollen mich ruinieren! Mein letztes Wort: {a}. Na ja, fast letztes.',
  'Meine Kinder müssen auch essen! {a} – und ich leg einen Duftbaum dazu.', 'Hmm … für Sie, weil Sie so nett gucken: {a}.', 'Das tut mir in der Seele weh … {a}. Weniger geht nicht!',
  'Sie sind ein harter Brocken! {a}, aber nur heute.'];
const D_COUNTER_RUDE = ['Pfff. {o}. Sie sind mir einer. {a}, und hören Sie auf zu feilschen!', 'Immer dieses Gefeilsche mit Ihnen … {a}. Und jetzt Ruhe!', 'Für Sie, Sie alter Geizkragen: {a}. Keinen Cent weniger!'];
const D_DEAL = ['Deal! Sie sind ein harter Hund!', 'Abgemacht! Aber erzählen Sie das keinem.', 'Schlag ein! Der Laster gehört Ihnen.', 'Na gut, Sie haben gewonnen. Diesmal.'];
const D_INSULT = ['WAS?! {o}? Sie Holzkopf!', 'Wollen Sie mich veräppeln, Sie Pfeifenkopp?', 'Für {o} kriegen Sie höchstens die Fußmatten, Sie Knalltüte!',
  'Haben Sie zu lange am Diesel geschnüffelt, Sie Dösbaddel?', 'Hömma, Sie Flachzange – das ist ein LKW, kein Bobbycar!', 'Sie Hirni, für {o} gibt’s nicht mal die Hupe!',
  'Sie Spaßbremse mit Ohren! {o} – ich lach mich tot.'];
const D_INSULT_HARD = ['{o}?! Sie Erbsenzähler! Sie Geizkragen! Sie … Sparbrötchen!', 'Noch so ein Angebot und ich ruf meine Mutter, Sie Rübennase!',
  'Sie verhandeln wie ein Toastbrot, Sie Tranfunzel!', '{o}? Sie Halsabschneider in Hausschuhen!', 'Sie Pfennigfuchser mit Lenkradschloss im Kopf!'];
const D_ANGRY = 'So, jetzt reicht’s, Sie Holzkopf! Heute verhandle ich nicht mehr mit Ihnen. Kaufen können Sie trotzdem – zum vollen Preis.';
// Ronny platzt der Kragen (Zufall beim Feilschen)
const D_BLOWUP = ['JETZT REICHT’S! {o}?! Sie Halsabschneider! Raus aus meinem Büro! Und der Laster kostet jetzt {a}!',
  'Wissen Sie was, Sie Knauserkönig? Ich hab keine Lust mehr! Für Sie kostet der jetzt {a}. Tschüss!',
  'NEIN! NEIN! NEIN! Ich lass mich doch nicht ausnehmen wie eine Weihnachtsgans! Ab jetzt: {a}. Ende der Vorstellung!',
  'Sie Feilsch-Vampir! Sie saugen mir das Blut aus! Verhandlung beendet – Preis jetzt {a}!',
  'Hömma, Sie Geizhals mit Lenkrad! Mir platzt gleich die Hutschnur! {a} – und kein Wort mehr!'];
const D_NERVOUS = ['(Ronny läuft rot an …)', '(Ronny trommelt mit den Fingern auf den Tisch …)', '(Ronnys Auge zuckt …)', '(Ronny atmet sehr tief durch …)'];
// Wie gefährlich ist dieses Angebot? 0 … 0,85
function blowRisk(p, n, o, list) {
  const s = ronnySym(p), gap = Math.max(0, (list - o) / list);
  let risk = 0.04 + gap * 1.3 + (n.rounds - 1) * 0.06 + n.blows * 0.04;
  if (s < 50) risk += (50 - s) / 50 * 0.15; else risk -= (s - 50) / 50 * 0.06;
  return clamp(risk, 0.03, 0.85);
}
const riskText = r => r < 0.15 ? ['😎', 'Ronny ist ganz entspannt.'] : r < 0.3 ? ['😐', 'Ronny wird langsam ungeduldig.'] : r < 0.5 ? ['😤', 'Vorsicht – Ronny läuft rot an!'] : ['🤬', 'Gleich platzt ihm der Kragen!'];
const fillTxt = (t, o, a) => t.replace('{o}', eur(o)).replace('{a}', eur(a));

function dealerState(p) {
  G.dealer = G.dealer || {};
  let s = G.dealer[p.id];
  if (!s || s.day !== G.day) s = G.dealer[p.id] = { day: G.day, anger: 0, neg: {} };
  return s;
}
function dealerMin(p, tid) {
  const r = seeded(hashStr(`min${G.day}/${p.id}/${tid}`)), s = ronnySym(p);
  return r100(personalPrice(p, tid) * (0.85 + r() * 0.07 + Math.max(0, 50 - s) / 50 * 0.07));
}
function ronnyMeter(p) {
  const s = Math.round(ronnySym(p)), L = ronnyLevel(s), f = ronnyFactor(p);
  const hearts = Math.max(0, Math.min(5, Math.round(s / 20)));
  return `<div class="rmeter"><div><b>Ronnys Meinung über Sie:</b> ${L[1]}</div>
    <div class="hearts" title="${s} von 100">${'❤️'.repeat(hearts)}${'🤍'.repeat(5 - hearts)}</div>
    <small>${L[2]} ${Math.abs(f - 1) >= 0.005 ? `(${f < 1 ? 'Rabatt' : 'Aufschlag'}: ${f < 1 ? '−' : '+'}${Math.round(Math.abs(f - 1) * 100)} %)` : ''}</small></div>`;
}

// ---------- Händler-Seite (statt „LKW kaufen“) ----------
// Kann dieser LKW-Typ einen Anhänger bekommen?
function trailerHint(T) {
  const A = trailerFor(T.id);
  if (!A) return '<div class="trhint no">🚫 Kein Anhänger möglich</div>';
  return `<div class="trhint">🚛 <b>Anhänger möglich!</b> ${A.name}: Nutzlast ${num(T.cap)} t → <b>${num(Math.round((T.cap + A.cap) * 10) / 10)} t</b>
    <br><small>mieten ${eur(A.rentDay)} am Tag oder kaufen für ${eur(A.price)} – später im Fuhrpark</small></div>`;
}
function dealerView(p) {
  const st = dealerState(p), s = ronnySym(p), f = ronnyFactor(p), mood = ronnyMood(p, st);
  const cards = TRUCK_TYPES.map(T => {
    const day = dealerPrice(T.id), price = personalPrice(p, T.id);
    const prev = Math.round(T.price * ((G.marketPrev && G.marketPrev[T.id]) || 1) / 100) * 100, d = day - prev;
    const trend = Math.abs(d) < 50 ? '<span class="tr0">● wie gestern</span>' : d > 0 ? `<span class="trup">▲ ${eur(d)} teurer</span>` : `<span class="trdown">▼ ${eur(-d)} billiger</span>`;
    const ok = p.cash >= price;
    const ruf = r100(day * ronnyFactor(p)) - day, wut = price - day - ruf;
    const extra = (ruf ? `<div class="pline ${ruf < 0 ? 'good-t' : 'bad-t'}"><span>${ruf < 0 ? '⭐ Stammkunden-Rabatt' : '😠 Aufschlag, weil Ronny Sie nicht mag'}</span><b>${ruf < 0 ? '−' : '+'} ${eur(Math.abs(ruf))}</b></div>` : '')
      + (wut ? `<div class="pline bad-t"><span>🔥 Wut-Zuschlag (nur heute)</span><b>+ ${eur(wut)}</b></div>` : '');
    return `<div class="card buy">${truckThumb(T.id, 'big', true, dealerLook(p, T.id))}
      <div><h3>${T.name}</h3><span class="muted">${T.klasse}</span></div>
      <div class="price"><div class="pline"><span>Normalpreis heute <small>${trend}</small></span><b>${eur(day)}</b></div>${extra}
        <div class="pline ptotal"><span>Ihr Preis</span><b class="bigv">${eur(price)}</b></div></div>
      <table class="slim">
        <tr><td>Nutzlast</td><td class="r">${num(T.cap)} t</td></tr>
        <tr><td>Strecke pro Tag</td><td class="r">ca. ${T.kmDay} km</td></tr>
        <tr><td>Verbrauch</td><td class="r">${T.cons} l / 100 km</td></tr>
        <tr><td>Feste Kosten im Monat</td><td class="r">${eur(T.fix + T.ins)}</td></tr>
      </table>
      ${trailerHint(T)}
      <p><small>Fährt: ${T.cargo.map(c => CARGO[c].name).join(', ')}</small>${T.heavy ? '<br><small class="muted">Sonntags Fahrverbot</small>' : ''}</p>
      <div class="row"><button class="primary" data-act="dealBuy" data-arg="${T.id}" ${ok ? '' : 'disabled'}>Sofort kaufen</button>
        <button data-act="dealNeg" data-arg="${T.id}" ${st.anger >= maxAnger(p) ? 'disabled title="Ronny ist heute beleidigt"' : ''}>🎲 Verhandeln</button></div>
      ${ok ? '' : `<small class="muted">Es fehlen ${eur(price - p.cash)} (Kredit bei der Bank?)</small>`}
    </div>`;
  }).join('');
  const hello = st.anger >= maxAnger(p) ? 'Sie schon wieder? Heute wird nicht mehr verhandelt, Sie Holzkopf!' : dayPick(D_HELLO[helloKey(s)], G.day, 'hello' + p.id);
  return `<div class="card lot">
      <div class="lotsign">RONNYS LASTWAGEN-PARADIES <small>– garantiert fast ehrlich –</small></div>
      <div class="lotrow"><div class="figwrap dealerwrap">${dealerSvg(190, 'blink', mood)}</div>
        <div class="dbubble">${esc(hello)}</div>
        <div class="lotinfo">${ronnyMeter(p)}<p>Ihr Kontostand: <b>${eur(p.cash)}</b></p><p class="small">Die Preise ändern sich jeden Tag ein bisschen. Neue LKWs stehen vollgetankt in <b>${CITY[p.hq].name}</b>.
          Wer direkt zahlt, wird Stammkunde und bekommt Rabatt. Feilschen ist ein Glücksspiel: Manchmal klappt’s – manchmal platzt Ronny der Kragen!</p></div></div></div>
    <div class="grid">${cards}</div>`;
}

function buyTruckAt(p, tid, price) {
  const T = TTYPE[tid];
  if (p.cash < price) { toast('Dafür reicht das Geld nicht.'); return false; }
  pay(p, 'trucks', price);
  const t = makeTruck(p, T.id, p.hq);
  const d = p.drivers.find(x => !x.truckId && !x.leaving);
  if (d) d.truckId = t.id;
  logNow(p, `Neuer ${T.name} bei ${DEALER_NAME} gekauft: ${t.name} für ${eur(price)}.${d ? ` Fahrer: ${d.name}.` : ''}`, 'good');
  save(); render(); sayOne(SAY.buy);
  // erst Farbe aussuchen, dann ggf. Fahrer
  setTimeout(() => choosePaint(p, t, true, () => {
    if (!d) setTimeout(() => showModal({ title: 'Glückwunsch zum neuen LKW!', body: `<p>${esc(t.name)} braucht noch einen Fahrer. Möchten Sie jetzt jemanden einstellen?</p>`,
      buttons: [{ label: 'Zu den Fahrern', cls: 'primary', act: () => ACTIONS.tab('fahrer') }, { label: 'Später' }] }), 400);
  }), 700);
  return true;
}
function dealerQuickBuy(tid) {
  const p = curP(), T = TTYPE[tid], price = personalPrice(p, tid), s = ronnySym(p);
  const txt = s >= 60 ? pick(['Für meinen Lieblingskunden – mit Freude!', 'Sie zahlen ehrlich, ich verkauf ehrlich. Fast.', 'Ein Prachtstück für einen Prachtkunden!'])
    : s >= 25 ? pick(['Ausgezeichnete Wahl! Den hätte ich selbst gern gefahren.', 'Zum vollen Preis? So mag ich das!', 'Ein Prachtstück! Fast so schön wie ich.'])
    : pick(['Na also, geht doch. Zahlen ist gar nicht so schwer, oder?', 'Hmpf. Na gut. Wenigstens zahlen Sie diesmal.']);
  const m = showModal({ title: `${T.name} kaufen?`, wide: true,
    body: `<div class="negot"><div class="figwrap dealerwrap">${dealerSvg(170, 'blink', s >= 25 ? 'happy' : 'neutral')}</div><div><div class="dbubble">${esc(txt)}</div>
      <p>Ihr Preis heute: <b>${eur(price)}</b></p><p class="small muted">Wer direkt zahlt, steigt in Ronnys Gunst.</p></div></div>`,
    buttons: [{ label: 'Ja, kaufen', cls: 'primary', act: () => { if (buyTruckAt(p, tid, price)) { ronnyAdd(p, 10); save(); render(); } } }, { label: 'Abbrechen' }] });
  talkIn(m.querySelector('.dealerwrap'), txt);
}

function dealerNegotiate(tid) {
  const p = curP(), T = TTYPE[tid], st = dealerState(p);
  if (st.anger >= maxAnger(p)) { toast('Ronny will heute nicht mehr verhandeln.'); return; }
  const list = personalPrice(p, tid), min = dealerMin(p, tid);
  const n = st.neg[tid] = st.neg[tid] || { ask: list, rounds: 0, blows: 0, log: [] };
  n.blows = n.blows || 0;
  const back = showModal({ title: `🤝 Verhandeln: ${T.name}`, wide: true, body: `<div class="negot">
      <div class="figwrap dealerwrap">${dealerSvg(190, 'blink', ronnyMood(p, st))}</div>
      <div class="negright"><div class="row">${truckThumb(tid, 'small', false, dealerLook(p, tid))}<div class="grow">${ronnyMeter(p)}</div></div>
        <div class="chat"></div>
        <div class="offer"><label>Ihr Angebot in Euro<input type="number" id="offerIn" step="500" min="0"></label>
          <div class="row quick">${[5, 10, 15, 20].map(x => `<button class="small ghost" data-q="${x}">−${x} %</button>`).join('')}</div>
          <button class="primary" id="offerBtn">🎲 Angebot machen</button>
          <p class="risk" id="riskInfo"></p></div></div></div>`,
    buttons: [{ label: 'Aufhören', act: () => render() }] });
  const chat = back.querySelector('.chat'), input = back.querySelector('#offerIn');
  const refreshFace = () => { const w = back.querySelector('.dealerwrap'); w.innerHTML = dealerSvg(190, 'blink', ronnyMood(p, st)); back.querySelector('.rmeter').outerHTML = ronnyMeter(p); };
  const line = (who, text) => { chat.insertAdjacentHTML('beforeend', `<div class="cl ${who}"><b>${who === 'ronny' ? 'Ronny' : esc(p.name)}:</b> ${esc(text)}</div>`); chat.scrollTop = chat.scrollHeight; };
  const ronny = text => { refreshFace(); line('ronny', text); n.log.push(['ronny', text]); talkIn(back.querySelector('.dealerwrap'), text); };
  const s0 = ronnySym(p);
  let done = false, busy = false;
  if (n.log.length) n.log.forEach(([w, t]) => line(w, t));
  else ronny(s0 < 25 ? `Sie wollen feilschen? Mit MIR? ${eur(n.ask)}, und gucken Sie nicht so.` : s0 >= 60 ? `Für Sie, mein Freund: ${eur(n.ask)}. Da ist schon Liebe drin!` : `Der ${T.name}? Ein Schmuckstück! Für Sie: ${eur(n.ask)}.`);
  input.value = r100(n.ask * 0.9);
  const riskInfo = back.querySelector('#riskInfo');
  const showRisk = () => { const o = r100(Number(input.value)); if (!o || o >= n.ask) { riskInfo.innerHTML = '😊 Zu diesem Preis sagt Ronny sofort ja.'; return; }
    const [e, t] = riskText(blowRisk(p, { ...n, rounds: n.rounds + 1 }, o, list)); riskInfo.innerHTML = `${e} <b>${t}</b> Je weiter Sie runtergehen und je länger Sie feilschen, desto eher wirft Ronny Sie raus und der Preis steigt!`; };
  input.addEventListener('input', showRisk);
  back.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { input.value = r100(n.ask * (1 - b.dataset.q / 100)); input.focus(); showRisk(); });
  const blowUp = o => {
    done = true; back.querySelector('#offerBtn').disabled = true; delete st.neg[tid];
    const up = 0.05 + Math.random() * 0.07;                         // +5 … 12 % nur heute
    st.markup = st.markup || {}; st.markup[tid] = Math.min(0.25, (st.markup[tid] || 0) + up);
    st.anger = maxAnger(p); ronnyAdd(p, -10);
    ronny(fillTxt(pick(D_BLOWUP), o, personalPrice(p, tid)));
    riskInfo.innerHTML = '💥 <b>Verhandlung abgebrochen!</b> Ronny ist für heute beleidigt.';
    back.querySelector('.dealerwrap').classList.add('shake');
    save(); render();
  };
  const finish = price => {
    done = true; back.querySelector('#offerBtn').disabled = true; delete st.neg[tid];
    const disc = 1 - price / list;
    ronnyAdd(p, disc < 0.03 ? 4 : disc < 0.08 ? 0 : -6);
    save(); render();
    setTimeout(() => { back.remove(); if (buyTruckAt(p, tid, price)) { p.stats.ronnyWins = (p.stats.ronnyWins || 0) + 1; say('Deal!'); } }, 1800);
  };
  back.querySelector('#offerBtn').onclick = () => {
    if (done || busy) return;
    const o = r100(Number(input.value));
    if (!o || o <= 0) { toast('Bitte einen Betrag eingeben.'); return; }
    if (o > p.cash) { toast(`So viel Geld haben Sie nicht (${eur(p.cash)}).`); return; }
    line('me', `Ich biete ${eur(o)}!`); n.log.push(['me', `Ich biete ${eur(o)}!`]); say(`Ich biete ${eur(o)}!`);
    n.rounds++; busy = true;
    setTimeout(() => {
      busy = false;
      if (o >= n.ask) { ronny(o > n.ask ? `Mehr als ich will? Ehrlich wie ich bin, nehm ich nur ${eur(n.ask)}. Deal!` : pick(D_DEAL)); finish(n.ask); return; }
      // Glücksspiel: Ronny kann jederzeit platzen
      if (Math.random() < blowRisk(p, n, o, list)) { blowUp(o); return; }
      ronnyAdd(p, -1);                                              // jedes Feilschen nervt ein bisschen
      n.blows++;
      const s = ronnySym(p), rude = s < 30;
      const insultAt = 0.72 + Math.max(0, 50 - s) / 50 * 0.12;      // je unbeliebter, desto schneller beleidigt
      if (o >= min) {
        if (n.ask - o <= list * 0.012 || n.rounds >= 6) { ronny(pick(D_DEAL)); finish(o); return; }
        n.ask = Math.max(min, r100(o + (n.ask - o) * 0.5)); ronny(fillTxt(pick(rude ? D_COUNTER_RUDE : D_COUNTER), o, n.ask) + nervous()); input.value = r100((o + n.ask) / 2); showRisk(); save(); render(); return;
      }
      if (o >= list * insultAt) { n.ask = Math.max(min, r100(n.ask - (n.ask - min) * (rude ? 0.2 : 0.35))); ronny(fillTxt(pick(rude ? D_COUNTER_RUDE : D_COUNTER), o, n.ask) + nervous()); input.value = r100((min + n.ask) / 2 + 100); showRisk(); save(); render(); return; }
      st.anger++; ronnyAdd(p, -8); n.ask = r100(n.ask * (rude ? 1.04 : 1.02));
      if (st.anger >= maxAnger(p)) { ronnyAdd(p, -5); done = true; delete st.neg[tid]; ronny(D_ANGRY); back.querySelector('#offerBtn').disabled = true; save(); render(); return; }
      ronny(fillTxt(pick(ronnySym(p) < 30 ? D_INSULT_HARD : D_INSULT), o, n.ask) + ` Holzkopf-Zuschlag! Jetzt: ${eur(n.ask)}.`);
      input.value = r100(n.ask * 0.95); showRisk();
      save(); render();
    }, 700);
  };
  const nervous = () => n.blows >= 2 && Math.random() < 0.6 ? ' ' + pick(D_NERVOUS) : '';
  showRisk();
  input.addEventListener('keydown', e => { if (e.key === 'Enter') back.querySelector('#offerBtn').click(); });
}
