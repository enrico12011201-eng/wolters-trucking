'use strict';
// =====================================================================
//  Wolters Trucking – Bankdirektor „Friedrich von Zinsberg“ (frei erfunden)
//  Seriöser Herr mit Monokel, Schnurrbart, Nadelstreifen und Fliege.
//  mood = 'pleased' | 'neutral' | 'stern'
// =====================================================================

function bankerSvg(size = 200, cls = '', mood = 'neutral') {
  const skin = '#f0c9a8', line = '#a5704f', grey = '#b9bcc0', dgrey = '#8d9196';
  const stern = mood === 'stern', pleased = mood === 'pleased';
  const brows = stern ? `<path d="M84 88 L108 96 M156 88 L132 96" stroke="${dgrey}" stroke-width="6" stroke-linecap="round"/>`
    : `<path d="M84 90 Q96 82 108 88 M132 88 Q144 82 156 90" stroke="${dgrey}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  const closed = stern ? '<path d="M106 156 L134 156" stroke="#6b3a2a" stroke-width="3.5" stroke-linecap="round"/>'
    : pleased ? '<path d="M104 153 Q120 163 136 153" stroke="#6b3a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    : '<path d="M106 155 Q120 158 134 155" stroke="#6b3a2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  return `<svg class="figure banker ${cls}" viewBox="0 12 240 250" width="${size}" height="${Math.round(size * 250 / 240)}" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="pin" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#26303d"/><path d="M5 0 V10" stroke="#6e7a88" stroke-width="1"/></pattern></defs>
    <!-- Anzug mit Weste -->
    <path d="M14 262 Q20 204 78 190 L162 190 Q220 204 226 262Z" fill="url(#pin)"/>
    <path d="M96 190 L120 262 L144 190Z" fill="#fff"/>
    <path d="M104 206 L120 262 L136 206 L130 200 L120 220 L110 200Z" fill="#5a4a6a"/>
    <circle cx="120" cy="232" r="2.6" fill="#c9a14a"/><circle cx="120" cy="248" r="2.6" fill="#c9a14a"/>
    <path d="M92 190 L118 256 L86 262 L64 204Z M148 190 L122 256 L154 262 L176 204Z" fill="#1b232d"/>
    <path d="M100 190 L112 208 L120 196Z M140 190 L128 208 L120 196Z" fill="#fff" stroke="#ccc"/>
    <path d="M120 200 L100 190 L100 212Z M120 200 L140 190 L140 212Z" fill="#7a1f2b"/><circle cx="120" cy="200" r="5" fill="#5e1520"/>
    <path d="M154 222 L172 218 L174 228 Q164 226 156 230Z" fill="#f4f4f4"/><path d="M156 222 L160 214 L164 221 L168 213 L171 219" stroke="#c0392b" stroke-width="2" fill="none"/>
    <!-- Hals, Ohren, Kopf -->
    <rect x="104" y="156" width="32" height="40" rx="12" fill="${skin}"/>
    <circle cx="71" cy="116" r="11" fill="${skin}"/><circle cx="169" cy="116" r="11" fill="${skin}"/>
    <ellipse cx="120" cy="112" rx="49" ry="57" fill="${skin}"/>
    ${pleased ? '<ellipse cx="90" cy="132" rx="9" ry="5" fill="#f29b9b" opacity=".4"/><ellipse cx="150" cy="132" rx="9" ry="5" fill="#f29b9b" opacity=".4"/>' : ''}
    <!-- Haare: grau, Seitenscheitel, hohe Stirn -->
    <path d="M70 112 Q64 70 84 54 Q92 66 96 70 Q86 84 78 112Z M170 112 Q176 70 156 54 Q120 40 96 52 Q130 56 150 66 Q162 80 162 112Z" fill="${grey}"/>
    <path d="M96 52 Q110 44 132 48" stroke="${dgrey}" stroke-width="2" fill="none"/>
    ${brows}
    <g class="eyes"><ellipse cx="97" cy="106" rx="7" ry="6" fill="#fff" stroke="#555" stroke-width="1.3"/><circle cx="97" cy="107" r="3.4" fill="#2b2b2b"/>
      <ellipse cx="143" cy="106" rx="7" ry="6" fill="#fff" stroke="#555" stroke-width="1.3"/><circle cx="143" cy="107" r="3.4" fill="#2b2b2b"/></g>
    <!-- Monokel mit Kette -->
    <circle cx="143" cy="106" r="15" fill="#cfe8ff" fill-opacity=".25" stroke="#c9a14a" stroke-width="3.5"/>
    <path d="M150 102 L156 96" stroke="#fff" stroke-width="2" opacity=".8"/>
    <path d="M155 116 Q168 150 160 180 Q156 196 166 210" stroke="#c9a14a" stroke-width="1.8" fill="none" stroke-dasharray="3 1.5"/>
    <!-- Nase, Schnurrbart, Mund -->
    <path d="M120 104 Q113 128 118 134 Q124 138 130 133" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round"/>
    <path d="M120 142 Q104 134 88 146 Q84 152 78 148 Q86 160 104 150 Q114 146 120 148 Q126 146 136 150 Q154 160 162 148 Q156 152 152 146 Q136 134 120 142Z" fill="${dgrey}"/>
    <g class="mouth"><g class="m-closed">${closed}</g><g class="m-open"><ellipse cx="120" cy="157" rx="9" ry="6" fill="#5a1f1f"/><rect x="113" y="152" width="14" height="3" fill="#fff"/></g></g>
  </svg>`;
}

const BANKER_NAME = 'Direktor Friedrich von Zinsberg';
function bankerMood(p) {
  if (p.cash < 0 || p.loan > creditLimit(p) * 0.85) return 'stern';
  if (p.loan === 0 && p.cash > 50000) return 'pleased';
  return 'neutral';
}
function bankerText(p) {
  const r = seeded(hashStr('bank' + G.day + p.id)), pk = a => a[Math.floor(r() * a.length)];
  if (p.cash < 0) return pk(['Ihr Konto ist im Minus. Das sehe ich gar nicht gern.', 'Ich muss Sie ermahnen: Rote Zahlen gehören nicht in ein ordentliches Kontobuch.']);
  if (p.loan > creditLimit(p) * 0.85) return 'Ihr Kreditrahmen ist nahezu ausgeschöpft. Ich empfehle Zurückhaltung.';
  if (p.loan > 0) return pk(['Ihr Kredit läuft ordnungsgemäß. Pünktlich zahlen, dann bleiben wir Freunde.', 'Guten Tag. Zinsen sind wie Unkraut – sie wachsen, wenn man nicht aufpasst.']);
  if (p.cash > 50000) return pk(['Ein solides Guthaben. So lobe ich mir das.', 'Vorbildlich! Ihr Konto ist ein Genuss für jeden Bankier.']);
  return pk(['Guten Tag. Womit kann das Bankhaus Zinsberg dienen?', 'Seien Sie gegrüßt. Haben Sie an die Ordnung in Ihren Büchern gedacht?']);
}
const BANK_SAY = {
  loan: ['Sehr wohl. Der Betrag ist Ihrem Konto gutgeschrieben.', 'Genehmigt. Ich vertraue auf Ihre Zahlungsmoral.', 'Hier, bitte. Und vergessen Sie die Zinsen nicht.'],
  repay: ['Ausgezeichnet! Pünktliche Rückzahlung – das ist Stil.', 'Vorbildlich. So mag ich meine Kunden.', 'Sehr erfreulich. Ihre Bonität steigt.'],
  insOn: ['Eine weise Entscheidung. Sicherheit geht vor.'], insOff: ['Hm. Ohne Versicherung? Mutig. Sehr mutig.'],
};
function bankBox(p) {
  return `<div class="card bankhead"><div class="banksign">BANKHAUS ZINSBERG &amp; SÖHNE <small>– seit 1871 –</small></div>
    <div class="lotrow"><div class="figwrap bankwrap">${bankerSvg(180, 'blink', bankerMood(p))}</div>
      <div class="dbubble">${esc(bankerText(p))}</div>
      <div class="lotinfo"><b>${BANKER_NAME}</b><br><small class="muted">Ihr persönlicher Bankberater. Er mag Ordnung, pünktliche Zahlungen und ein Konto im Plus.</small></div></div></div>`;
}
// Der Bankier sagt etwas (nach einer Aktion auf der Bank-Seite)
function bankSay(text) {
  const w = document.querySelector('.bankwrap'), b = document.querySelector('.bankhead .dbubble');
  if (!w) return;
  if (b) b.textContent = text;
  talkIn(w, text);
}
