'use strict';
// =====================================================================
//  Wolters Trucking – Geld von Mitspielern leihen (Oberfläche)
//  Die Regeln stehen in logic.js (p2pAsk, p2pOffer, p2pAccept, p2pRepay …)
// =====================================================================

const p2pOn = () => G && activePlayers().length > 1;
const weeksTxt = w => w === 1 ? '1 Woche' : `${w} Wochen`;
const rateOpts = sel => P2P_RATES.map(r => `<option value="${r}" ${r === sel ? 'selected' : ''}>${r === 0 ? '0 % – ohne Zinsen' : `${r} %`}</option>`).join('');
const weekOpts = sel => P2P_WEEKS.map(w => `<option value="${w}" ${w === sel ? 'selected' : ''}>${weeksTxt(w)}</option>`).join('');
const p2pFig = (q, size = 110) => `<div class="figwrap p2pfig">${playerSvg(lookOf(q), size, 'blink')}<b>${esc(q.name)}</b><small>${esc(companyOf(q))}</small></div>`;

// Was wartet auf eine Antwort von p?
function p2pTodo(p) {
  if (!G.p2p) return [];
  return G.p2p.filter(l => (l.state === 'ask' && l.lender === p.id) || (l.state === 'offer' && l.borrower === p.id)
    || (l.state === 'active' && l.lender === p.id && l.ext && l.ext.state === 'ask'));
}
function p2pOpen(l, after) {
  if (l.state === 'ask') return p2pAskModal(l, after);
  if (l.state === 'offer') return p2pOfferModal(l, after);
  if (l.state === 'active' && l.ext) return p2pExtModal(l, after);
  after && after();
}
// beim Zugbeginn nacheinander alles zeigen, was eine Antwort braucht
function p2pTurnFlow(p) {
  const list = p2pTodo(p);
  const next = i => { if (i < list.length) p2pOpen(list[i], () => next(i + 1)); };
  next(0);
}

// 1) Mitspieler (Geldgeber) bekommt eine Anfrage
function p2pAskModal(l, after) {
  const b = pById(l.borrower), me = pById(l.lender);
  const m = showModal({ title: `💌 ${esc(b.name)} fragt Sie nach Geld`, wide: true,
    body: `<div class="p2pbox">${p2pFig(b)}<div class="p2pright">
      <div class="dbubble">„Kannst du mir <b>${eur(l.amount)}</b> leihen? Ich brauche es für ${weeksTxt(l.weeks)}.“${l.note ? `<br><i>${esc(l.note)}</i>` : ''}</div>
      <div class="p2pform">
        <label>Ihre Zinsen<select id="pRate">${rateOpts(5)}</select></label>
        <label>Zurückzahlen in<select id="pWeeks">${weekOpts(l.weeks)}</select></label>
      </div>
      <div class="p2psum" id="pSum"></div>
      <p class="small muted">Ihr Kontostand: <b>${eur(me.cash)}</b>. Das Geld wird erst überwiesen, wenn ${esc(b.name)} Ihr Angebot annimmt.
        Zahlt ${esc(b.name)} nicht pünktlich, kommen jede Woche ${Math.round(P2P_LATE_FEE * 100)} % Mahngebühr dazu.</p></div></div>`,
    buttons: [{ label: '📨 Angebot schicken', cls: 'primary', act: bx => {
        const rate = Number(bx.querySelector('#pRate').value), weeks = Number(bx.querySelector('#pWeeks').value);
        p2pOffer(l, rate, weeks); logNow(me, `Angebot an ${b.name}: ${eur(l.amount)} zu ${rate} % Zinsen, ${weeksTxt(weeks)}.`); save(); render(); say('Ich mach dir ein Angebot!'); after && after(); } },
      { label: 'Ablehnen', act: () => { p2pDecline(l, true); logNow(me, `Geldanfrage von ${b.name} (${eur(l.amount)}) abgelehnt.`); save(); render(); after && after(); } },
      { label: 'Später', act: () => after && after() }] });
  const upd = () => {
    const rate = Number(m.querySelector('#pRate').value), weeks = Number(m.querySelector('#pWeeks').value), owed = round10(l.amount * (1 + rate / 100));
    m.querySelector('#pSum').innerHTML = `${esc(b.name)} zahlt Ihnen <b>${eur(owed)}</b> zurück${rate ? ` (davon ${eur(owed - l.amount)} Zinsen)` : ''},<br>spätestens am <b>${fmtDate(G.day + weeks * 7)}</b> (wenn heute angenommen).`
      + (me.cash < l.amount ? `<br><span class="bad-t">⚠ Ihnen fehlen im Moment ${eur(l.amount - me.cash)}.</span>` : '');
  };
  m.querySelectorAll('select').forEach(s => s.addEventListener('change', upd)); upd();
  talkIn(m.querySelector('.p2pfig'), 'x'.repeat(40));
}

// 2) Bittsteller bekommt das Angebot
function p2pOfferModal(l, after) {
  const b = pById(l.borrower), le = pById(l.lender), owed = round10(l.amount * (1 + l.rate / 100));
  const m = showModal({ title: `💶 Angebot von ${esc(le.name)}`, wide: true,
    body: `<div class="p2pbox">${p2pFig(le)}<div class="p2pright">
      <div class="dbubble">„Ich leihe dir <b>${eur(l.amount)}</b>${l.rate ? ` – für <b>${l.rate} %</b> Zinsen` : ' – sogar ohne Zinsen'}. Zurück bis ${fmtDate(G.day + l.weeks * 7)}“</div>
      <table class="slim p2ptab"><tr><td>Sie bekommen sofort</td><td class="r good-t"><b>${eur(l.amount)}</b></td></tr>
        <tr><td>Zinsen (${l.rate} %)</td><td class="r">${eur(owed - l.amount)}</td></tr>
        <tr><td><b>Sie zahlen zurück</b></td><td class="r"><b>${eur(owed)}</b></td></tr>
        <tr><td>Spätestens am</td><td class="r"><b>${fmtDate(G.day + l.weeks * 7, true)}</b></td></tr></table>
      <p class="small muted">Am Fälligkeitstag wird automatisch abgebucht, wenn genug Geld da ist. Sonst kommen ${Math.round(P2P_LATE_FEE * 100)} % Mahngebühr pro Woche dazu – Sie können aber um Aufschub bitten.</p></div></div>`,
    buttons: [{ label: '✔ Annehmen – Geld bekommen', cls: 'good', act: () => {
        if (p2pAccept(l)) { logNow(b, `Darlehen von ${le.name} angenommen: ${eur(l.amount)} erhalten, ${eur(l.owed)} zurück bis ${fmtDate(l.due)}.`, 'good'); say('Danke, das hilft mir sehr!'); toast(`${eur(l.amount)} erhalten!`); }
        else showModal({ title: 'Leider geplatzt', body: `<p>${esc(le.name)} hat inzwischen nicht mehr genug Geld auf dem Konto.</p>`, buttons: [{ label: 'OK', cls: 'primary' }] });
        save(); render(); after && after(); } },
      { label: 'Ablehnen', act: () => { p2pDecline(l, false); logNow(b, `Angebot von ${le.name} abgelehnt.`); save(); render(); after && after(); } },
      { label: 'Später', act: () => after && after() }] });
  talkIn(m.querySelector('.p2pfig'), 'x'.repeat(40));
}

// 3) Geldgeber entscheidet über Aufschub
function p2pExtModal(l, after) {
  const b = pById(l.borrower), me = pById(l.lender);
  const m = showModal({ title: `⏳ ${esc(b.name)} bittet um Aufschub`, wide: true,
    body: `<div class="p2pbox">${p2pFig(b)}<div class="p2pright">
      <div class="dbubble">„Ich schaffe es nicht bis zum ${fmtDate(l.due)} – kann ich ${weeksTxt(Math.round(l.ext.days / 7))} länger haben?“</div>
      <p>Noch offen: <b>${eur(p2pLeft(l))}</b>${l.overdue ? ' <span class="bad-t">(schon überfällig)</span>' : ''}</p>
      <div class="p2pform">
        <label>Aufschub<select id="eDays">${[1, 2, 3, 4].map(w => `<option value="${w * 7}" ${w * 7 === l.ext.days ? 'selected' : ''}>${weeksTxt(w)}</option>`).join('')}</select></label>
        <label>Extra-Zinsen dafür<select id="eRate">${[0, 2, 5, 10].map(r => `<option value="${r}" ${r === 2 ? 'selected' : ''}>${r} %</option>`).join('')}</select></label>
      </div><div class="p2psum" id="eSum"></div></div></div>`,
    buttons: [{ label: '✔ Aufschub gewähren', cls: 'primary', act: bx => {
        const days = Number(bx.querySelector('#eDays').value), rate = Number(bx.querySelector('#eRate').value);
        p2pAnswerExtension(l, true, days, rate); logNow(me, `${b.name} bekommt ${weeksTxt(days / 7)} Aufschub.`); save(); render(); after && after(); } },
      { label: 'Nein', act: () => { p2pAnswerExtension(l, false); logNow(me, `Aufschub für ${b.name} abgelehnt.`); save(); render(); after && after(); } },
      { label: 'Später', act: () => after && after() }] });
  const upd = () => { const d = Number(m.querySelector('#eDays').value), r = Number(m.querySelector('#eRate').value);
    m.querySelector('#eSum').innerHTML = `Neue Frist: <b>${fmtDate(Math.max(l.due, G.day) + d)}</b>${r ? ` · Extra: <b>${eur(round10(l.amount * r / 100))}</b>` : ''}`; };
  m.querySelectorAll('select').forEach(s => s.addEventListener('change', upd)); upd();
  talkIn(m.querySelector('.p2pfig'), 'x'.repeat(40));
}

// ---------- Bereich in der Bank ----------
function p2pSection(p) {
  if (!p2pOn()) return '';
  const others = activePlayers().filter(q => q !== p);
  const L = G.p2p || [];
  const todo = p2pTodo(p);
  const mine = L.filter(l => l.state === 'active' && l.borrower === p.id);
  const lent = L.filter(l => l.state === 'active' && l.lender === p.id);
  const waiting = L.filter(l => (l.state === 'ask' && l.borrower === p.id) || (l.state === 'offer' && l.lender === p.id));
  const who = id => esc(pById(id).name);
  const debtRow = l => { const left = p2pLeft(l), late = G.day >= l.due;
    return `<div class="p2pline ${late ? 'late' : ''}"><div class="grow"><b>bei ${who(l.lender)}</b>: noch <b>${eur(left)}</b> offen
        <br><small class="${late ? 'bad-t' : 'muted'}">${G.day === l.due ? '⏰ heute fällig!' : late ? `⚠ überfällig seit ${fmtDate(l.due)}` : `fällig am ${fmtDate(l.due, true)} (in ${l.due - G.day} Tagen)`} · geliehen ${eur(l.amount)} zu ${l.rate} %</small></div>
      <div class="p2pbtns"><button class="good small" data-act="p2pPayAll" data-arg="${l.id}" ${p.cash < left ? 'disabled' : ''}>Alles zahlen (${eur(left)})</button>
        <span class="row nowrap"><input type="number" id="pp${l.id}" step="500" min="0" placeholder="Betrag" class="p2pin"><button class="small" data-act="p2pPayPart" data-arg="${l.id}">Teil zahlen</button></span>
        ${l.ext ? '<small class="muted">⏳ Aufschub angefragt …</small>' : `<button class="small ghost" data-act="p2pExt" data-arg="${l.id}">⏳ Um Aufschub bitten</button>`}</div></div>`; };
  const lentRow = l => `<div class="p2pline ${G.day >= l.due ? 'late' : ''}"><div class="grow"><b>an ${who(l.borrower)}</b>: bekommen Sie noch <b>${eur(p2pLeft(l))}</b>
      <br><small class="muted">fällig am ${fmtDate(l.due, true)} · verliehen ${eur(l.amount)} zu ${l.rate} %${l.overdue ? ' · <span class="bad-t">überfällig</span>' : ''}</small></div></div>`;
  return `<div class="card p2p"><h2>🤝 Geld von Mitspielern</h2>
    ${todo.length ? `<div class="p2ptodo">${todo.map(l => `<div class="dtask info"><span class="tk-ic">💌</span><span class="tk-txt">${l.state === 'ask' ? `<b>${who(l.borrower)}</b> fragt Sie nach ${eur(l.amount)}.`
      : l.state === 'offer' ? `<b>${who(l.lender)}</b> bietet Ihnen ${eur(l.amount)} zu ${l.rate} % an.` : `<b>${who(l.borrower)}</b> bittet um Aufschub.`}</span>
      <button class="primary" data-act="p2pAnswer" data-arg="${l.id}">Beantworten</button></div>`).join('')}</div>` : ''}
    <div class="p2pcols">
      <div><h3>💬 Mitspieler um Geld bitten</h3>
        <div class="p2pform">
          <label>Wen fragen?<select id="p2pWho">${others.map(q => `<option value="${q.id}">${esc(q.name)} (${esc(companyOf(q))})</option>`).join('')}</select></label>
          <label>Wie lange?<select id="p2pWeeks">${weekOpts(4)}</select></label>
          <label class="full">Betrag in Euro<input type="number" id="p2pAmt" step="1000" min="1000" value="10000"></label>
          <div class="row full">${[5000, 10000, 25000, 50000].map(v => `<button class="small ghost" data-act="p2pAmt" data-arg="${v}">${eur(v)}</button>`).join('')}</div>
          <label class="full">Nachricht (freiwillig)<input id="p2pNote" maxlength="140" placeholder="z. B. Brauche einen neuen LKW!"></label>
        </div>
        <button class="primary" data-act="p2pSend">📨 Anfrage schicken</button>
        <p class="small muted">Die Anfrage sieht der Mitspieler, wenn er dran ist. Er bestimmt Zinsen und Rückzahlungsfrist – Sie entscheiden dann, ob Sie annehmen.</p>
        ${waiting.length ? `<h3>⌛ Warten auf Antwort</h3>${waiting.map(l => `<div class="p2pline"><div class="grow">${l.state === 'ask' ? `Anfrage an <b>${who(l.lender)}</b> über ${eur(l.amount)}` : `Ihr Angebot an <b>${who(l.borrower)}</b>: ${eur(l.amount)} zu ${l.rate} %`}</div>
          <button class="small ghost" data-act="p2pCancel" data-arg="${l.id}">Zurückziehen</button></div>`).join('')}` : ''}</div>
      <div><h3>📕 Meine Schulden bei Mitspielern</h3>${mine.length ? mine.map(debtRow).join('') : '<p class="muted">Keine – sehr gut!</p>'}
        <h3>📗 Ich habe verliehen</h3>${lent.length ? lent.map(lentRow).join('') : '<p class="muted">Nichts verliehen.</p>'}</div>
    </div></div>`;
}

// ---------- Knöpfe ----------
Object.assign(ACTIONS, {
  p2pAmt(arg) { const i = document.getElementById('p2pAmt'); if (i) i.value = arg; },
  p2pSend() {
    const p = curP(), q = pById(Number(document.getElementById('p2pWho').value));
    const amount = round10(Number(document.getElementById('p2pAmt').value)), weeks = Number(document.getElementById('p2pWeeks').value);
    const note = document.getElementById('p2pNote').value.trim();
    if (!q || q === p) return;
    if (!amount || amount < 500) { toast('Bitte einen Betrag ab 500 € eingeben.'); return; }
    if ((G.p2p || []).some(l => l.state === 'ask' && l.borrower === p.id && l.lender === q.id)) { toast(`Sie haben ${q.name} schon gefragt – warten Sie auf die Antwort.`); return; }
    p2pAsk(p, q, amount, weeks, note);
    logNow(p, `Geldanfrage an ${q.name} geschickt: ${eur(amount)} für ${weeksTxt(weeks)}.`);
    save(); render(); say(`Ich frag mal ${q.name}!`);
    if (typeof bankSay === 'function') bankSay('Geld unter Freunden? Ich hoffe, Sie haben das schriftlich.');
    toast(`Anfrage an ${q.name} geschickt. ${q.name} antwortet, wenn er oder sie dran ist.`);
  },
  p2pAnswer(arg) { const l = (G.p2p || []).find(x => x.id === Number(arg)); if (l) p2pOpen(l); },
  p2pCancel(arg) { const l = (G.p2p || []).find(x => x.id === Number(arg)); if (l) { l.state = 'no'; save(); render(); } },
  p2pPayAll(arg) {
    const p = curP(), l = G.p2p.find(x => x.id === Number(arg)); if (!l) return;
    const left = p2pLeft(l); if (p.cash < left) { toast('Dafür reicht das Geld nicht.'); return; }
    p2pRepay(l, left); logNow(p, `Darlehen bei ${pById(l.lender).name} vollständig zurückgezahlt (${eur(left)}).`, 'good'); save(); render(); say('Schulden bezahlt – ein gutes Gefühl!');
  },
  p2pPayPart(arg) {
    const p = curP(), l = G.p2p.find(x => x.id === Number(arg)); if (!l) return;
    const v = round10(Number((document.getElementById('pp' + arg) || {}).value));
    if (!v || v <= 0) { toast('Bitte einen Betrag eingeben.'); return; }
    if (v > p.cash) { toast('So viel Geld haben Sie nicht.'); return; }
    const paid = p2pRepay(l, v); logNow(p, `${eur(paid)} an ${pById(l.lender).name} zurückgezahlt.`); save(); render();
  },
  p2pExt(arg) {
    const l = G.p2p.find(x => x.id === Number(arg)); if (!l) return;
    showModal({ title: '⏳ Um Aufschub bitten', body: `<p>Wie viel länger brauchen Sie für das Darlehen bei <b>${esc(pById(l.lender).name)}</b>?</p>
      <select id="extW">${[1, 2, 3, 4].map(w => `<option value="${w * 7}">${weeksTxt(w)}</option>`).join('')}</select>
      <p class="small muted">${esc(pById(l.lender).name)} entscheidet, wenn er oder sie dran ist – und darf dafür Extra-Zinsen verlangen.</p>`,
      buttons: [{ label: 'Bitte schicken', cls: 'primary', act: b => { p2pAskExtension(l, Number(b.querySelector('#extW').value)); logNow(curP(), `Um Aufschub bei ${pById(l.lender).name} gebeten.`); save(); render(); toast('Bitte um Aufschub geschickt.'); } }, { label: 'Abbrechen' }] });
  },
});
