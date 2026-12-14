'use strict';
// =====================================================================
//  Wolters Trucking – Filmchen für alle Ereignisse
//  (Wetter, Kunden, Familie, Defekte am LKW, Alarmanlage …). Baut auf dem
//  Szenen-System aus visuals.js auf: Straßen-Szenen mit LKW und Szenen mit
//  einer Person (Fahrer, Ehepartner oder die eigene Spielfigur).
//  Mit „?filme“ in der Adresse laufen alle Filme nacheinander (Testlauf).
// =====================================================================

const fx = (S, x, draw, back = false, extra = {}) => addProp(S, 'fx', x, { draw, back, ...extra });
function ftext(c, s, x, y, size, color = '#111', align = 'center', weight = 'bold') {
  c.font = `${weight} ${size}px "Segoe UI", sans-serif`; c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y);
}
// einfache Figur am Straßenrand (Kunde, Prüfer, Streikende …)
function person(c, x, S, o = {}) {
  const y = GROUND - (o.lift || 0), col = o.color || '#2f7fd1', bob = Math.sin(S.t * (o.fast ? 9 : 3) + (o.ph || 0)) * (o.bob ?? 2);
  c.save(); c.lineCap = 'round';
  c.strokeStyle = '#333'; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 6, y - 40); c.lineTo(x - 8, y - 2); c.moveTo(x + 6, y - 40); c.lineTo(x + 8, y - 2); c.stroke();
  c.fillStyle = col; roundRect(c, x - 16, y - 84 + bob, 32, 48, 10); c.fill();
  c.fillStyle = o.skin || '#e8b98f'; c.beginPath(); c.arc(x, y - 96 + bob, 14, 0, 7); c.fill();
  if (o.cap) { c.fillStyle = o.cap; c.beginPath(); c.arc(x, y - 100 + bob, 14, Math.PI, 0); c.fill(); c.fillRect(x - 2, y - 102 + bob, 20, 5); }
  c.fillStyle = '#222'; c.fillRect(x - 6, y - 99 + bob, 3, 3); c.fillRect(x + 3, y - 99 + bob, 3, 3);
  c.strokeStyle = col; c.lineWidth = 7;
  const wave = o.wave ? Math.sin(S.t * 8 + (o.ph || 0)) * 14 : 0;
  c.beginPath(); c.moveTo(x + 12, y - 74 + bob); c.lineTo(x + 26, y - (o.wave || o.sign ? 104 : 52) + bob + wave); c.stroke();
  if (o.sign) { c.fillStyle = '#7a5a3a'; c.fillRect(x + 24, y - 150 + bob, 4, 50); c.fillStyle = '#fff'; c.fillRect(x - 6, y - 176 + bob, 70, 36); c.strokeStyle = '#c0392b'; c.lineWidth = 3; c.strokeRect(x - 6, y - 176 + bob, 70, 36); ftext(c, o.sign, x + 29, y - 152 + bob, 15, '#c0392b'); }
  if (o.clip) { c.fillStyle = '#8a6a48'; c.fillRect(x + 18, y - 76 + bob, 22, 28); c.fillStyle = '#fff'; c.fillRect(x + 21, y - 72 + bob, 16, 20); }
  if (o.wrench) { c.save(); c.translate(x + 28, y - 56 + bob); c.rotate(Math.sin(S.t * 10) * 0.5); c.fillStyle = '#9aa3ad'; c.fillRect(-3, -26, 6, 26); c.beginPath(); c.arc(0, -28, 8, 0, 7); c.fill(); c.restore(); }
  c.restore();
}
function hall(c, x, label, col = '#c9d1da', gateOpen = 1) {
  c.fillStyle = col; c.fillRect(x, 110, 460, 188); c.fillStyle = '#8a96a3'; c.beginPath(); c.moveTo(x - 14, 112); c.lineTo(x + 230, 70); c.lineTo(x + 474, 112); c.closePath(); c.fill();
  c.fillStyle = '#3a4450'; c.fillRect(x + 90, 160, 280, 138);
  c.fillStyle = '#aab4bf'; for (let i = 0; i < 8; i++) c.fillRect(x + 90, 160 + i * 17 * (1 - gateOpen) , 280, 3);
  c.fillStyle = '#1f3a5a'; c.fillRect(x + 110, 120, 240, 32); ftext(c, label, x + 230, 144, 20, '#ffd43b');
}
const rainOver = (heavy = 1) => (c, S) => {
  c.fillStyle = `rgba(40,55,80,${0.22 * heavy})`; c.fillRect(0, 0, SW, SH);
  c.strokeStyle = 'rgba(200,215,235,.65)'; c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < 140 * heavy; i++) { const x = (i * 97.3 + S.t * 260) % (SW + 80) - 40, y = (i * 53.7 + S.t * 900) % (SH + 40) - 20; c.moveTo(x, y); c.lineTo(x - 7, y + 20); }
  c.stroke();
};
const fogOver = (c, S) => {
  const g = c.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, 'rgba(225,230,236,.92)'); g.addColorStop(1, 'rgba(225,230,236,.55)');
  c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  c.fillStyle = 'rgba(245,247,250,.45)'; for (let i = 0; i < 6; i++) { const x = ((i * 260 - S.t * 40) % (SW + 300) + SW + 300) % (SW + 300) - 150; c.beginPath(); c.ellipse(x, 240 + (i % 3) * 40, 200, 40, 0, 0, 7); c.fill(); }
  if (S.truck) glow(c, tFront(S) + 10, GROUND - 50, 70, 'rgba(255,245,200,.7)');
};
const heatOver = (c, S) => {
  c.fillStyle = 'rgba(255,150,40,.16)'; c.fillRect(0, 0, SW, SH);
  glow(c, 150, 70, 150, 'rgba(255,230,120,.9)'); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(150, 70, 46, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
  for (let j = 0; j < 4; j++) { c.beginPath(); for (let x = 0; x <= SW; x += 20) c.lineTo(x, 300 + j * 18 + Math.sin(x / 40 + S.t * 6 + j) * 4); c.stroke(); }
};
const windOver = (c, S) => {
  c.fillStyle = 'rgba(60,70,90,.18)'; c.fillRect(0, 0, SW, SH);
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const x = SW - ((i * 173 + S.t * 900) % (SW + 300)), y = 40 + (i * 61) % 260; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 60, y - 12, x + 140, y); c.stroke(); }
};
const iceOver = (c, S) => { c.fillStyle = 'rgba(160,210,240,.22)'; c.fillRect(0, 0, SW, SH); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 9; i++) c.fillRect(((i * 150 - S.worldX) % SW + SW) % SW, 340 + (i % 3) * 14, 90, 4); };
Object.assign(PART_DRAW, {
  leaf: (c, p, k) => { c.fillStyle = p.color; c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, 7); c.fill(); },
  hail: (c, p) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill(); },
  heart: (c, p, k) => { c.globalAlpha = 1 - k; c.fillStyle = p.color || '#e84a6f'; c.translate(p.x, p.y); c.scale(p.size / 10, p.size / 10); c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-10, -4, -6, -12, 0, -6); c.bezierCurveTo(6, -12, 10, -4, 0, 4); c.fill(); },
  zzz: (c, p, k) => { c.globalAlpha = 1 - k; ftext(c, 'Z', p.x, p.y, p.size, '#cfe0ff'); },
  sweat: (c, p) => { c.fillStyle = '#7cc4f2'; c.beginPath(); c.moveTo(p.x, p.y - 8); c.quadraticCurveTo(p.x + 6, p.y, p.x, p.y + 4); c.quadraticCurveTo(p.x - 6, p.y, p.x, p.y - 8); c.fill(); },
  breath: (c, p, k) => { c.globalAlpha = 0.6 * (1 - k); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + k), 0, 7); c.fill(); },
  spark: (c, p, k) => { c.globalAlpha = 1 - k; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * (1 - k * 0.6), 0, 7); c.fill(); },
  egg: (c, p) => { c.fillStyle = p.color; c.beginPath(); c.ellipse(p.x, p.y, p.size * 0.75, p.size, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(p.x - p.size * 0.6, p.y - 2, p.size * 1.2, 4); },
  qmark: (c, p, k) => { c.globalAlpha = 1 - k; ftext(c, '?', p.x, p.y, p.size, '#fff'); },
  blackpuff: (c, p, k) => { c.globalAlpha = 0.75 * (1 - k); c.fillStyle = '#222'; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + k * 2), 0, 7); c.fill(); },
});
const rise = (S, kind, x, y, o = {}) => S.parts.push({ kind, x, y, vx: o.vx ?? rnd(-20, 20), vy: o.vy ?? rnd(-70, -40), life: 0, max: o.max ?? 2, size: o.size ?? rnd(10, 18), color: o.color, rot: rnd(0, 6), vr: o.vr ?? 0, g: o.g || 0 });
const ring = () => { SFX.tone(1200, 0.12, 'square', 0.04); setTimeout(() => SFX.tone(1000, 0.12, 'square', 0.04), 130); };

// ---------- Hintergründe für Personen-Szenen ----------
function bgCab(mode) {
  return (c, S) => {
    const g = c.createLinearGradient(0, 0, 0, SH);
    if (mode === 'snow') { g.addColorStop(0, '#9fb3c6'); g.addColorStop(1, '#e8eef3'); }
    else if (mode === 'night') { g.addColorStop(0, '#0d1633'); g.addColorStop(1, '#27375e'); }
    else { g.addColorStop(0, '#ffb347'); g.addColorStop(1, '#ffe29a'); }
    c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    if (mode === 'sun') { glow(c, 820, 80, 140, 'rgba(255,240,150,1)'); c.fillStyle = '#fff6c2'; c.beginPath(); c.arc(820, 80, 50, 0, 7); c.fill(); }
    if (mode === 'night') { c.fillStyle = '#f5f0d0'; c.beginPath(); c.arc(800, 70, 30, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 30; i++) c.fillRect((i * 151) % SW, (i * 47) % 200, 2, 2); }
    if (mode === 'snow') { c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const x = (i * 83 + S.t * 30) % SW, y = (i * 41 + S.t * 60) % 300; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill(); } }
    // Rahmen des Führerhauses, Armaturenbrett, Lenkrad
    c.fillStyle = '#2b2f36'; c.fillRect(0, 0, SW, 18); c.fillRect(0, 0, 60, SH); c.fillRect(SW - 40, 0, 40, SH);
    c.fillStyle = '#353a42'; c.beginPath(); c.moveTo(0, 300); c.quadraticCurveTo(480, 270, SW, 300); c.lineTo(SW, SH); c.lineTo(0, SH); c.fill();
    c.strokeStyle = '#1b1e23'; c.lineWidth = 16; c.beginPath(); c.arc(720, 360, 80, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    if (mode === 'snow') { c.fillStyle = 'rgba(220,240,255,.85)'; for (let i = 0; i < 16; i++) { const x = 70 + i * 55; c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 10, 18); c.lineTo(x + 5, 40 + (i % 3) * 14); c.fill(); } }
  };
}
function bgHome(c, S) {
  c.fillStyle = '#f3e4cf'; c.fillRect(0, 0, SW, SH);
  c.fillStyle = 'rgba(214,170,120,.25)'; for (let x = 0; x < SW; x += 40) c.fillRect(x, 0, 18, 300);
  c.fillStyle = '#8a6a48'; c.fillRect(0, 300, SW, 100);
  c.fillStyle = '#b5523b'; roundRect(c, 600, 230, 320, 90, 26); c.fill(); c.fillStyle = '#c8664d'; roundRect(c, 615, 200, 290, 50, 20); c.fill();
  c.fillStyle = '#fff'; c.fillRect(680, 60, 130, 100); c.strokeStyle = '#7a5a3a'; c.lineWidth = 8; c.strokeRect(680, 60, 130, 100);
  c.fillStyle = '#e84a6f'; c.save(); c.translate(745, 112); c.scale(3, 3); c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-10, -4, -6, -12, 0, -6); c.bezierCurveTo(6, -12, 10, -4, 0, 4); c.fill(); c.restore();
}
function bgStage(c, S) {
  const g = c.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#5a1020'); g.addColorStop(1, '#2a0810'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  c.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < SW; x += 48) c.fillRect(x, 0, 18, SH);
  c.fillStyle = 'rgba(255,240,190,.13)'; c.beginPath(); c.moveTo(300, 0); c.lineTo(420, 0); c.lineTo(560, SH); c.lineTo(120, SH); c.fill();
  c.fillStyle = '#6b3d1f'; c.fillRect(0, 340, SW, 60);
}
function bgWorkshop(c, S) {
  c.fillStyle = '#c8ccd1'; c.fillRect(0, 0, SW, SH); c.fillStyle = '#9aa1a9'; c.fillRect(0, 300, SW, 100);
  c.fillStyle = '#7a8088'; c.fillRect(620, 60, 280, 170); c.strokeStyle = '#dfe3e8'; c.lineWidth = 6;
  for (let i = 0; i < 5; i++) { const x = 650 + i * 52; c.beginPath(); c.moveTo(x, 80); c.lineTo(x, 160); c.stroke(); c.beginPath(); c.arc(x, 76, 10, 0, 7); c.stroke(); }
  c.fillStyle = '#e8772e'; c.fillRect(630, 250, 260, 14);
}
function bgNight(c, S) {
  const g = c.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#060b22'); g.addColorStop(1, '#1e2c55'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  c.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { c.globalAlpha = 0.5 + 0.5 * Math.sin(i + S.t * 3); c.fillRect((i * 137) % SW, (i * 59) % 250, 2, 2); }
  c.globalAlpha = 1; c.fillStyle = '#10172e'; for (let i = 0; i < 12; i++) { const h = 60 + (i * 37) % 90; c.fillRect(i * 82, 330 - h, 70, h + 70); }
}
function bgGarden(c, S) {
  const g = c.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#8fd0ff'); g.addColorStop(1, '#dff3ff'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  c.fillStyle = '#6fbf5a'; c.fillRect(0, 290, SW, 110);
  for (let i = 0; i < 14; i++) { const x = 40 + i * 68; c.fillStyle = '#3f8a46'; c.fillRect(x, 300, 3, 22); c.fillStyle = ['#f2b705', '#e84a6f', '#fff', '#9b4dca'][i % 4]; c.beginPath(); c.arc(x + 1, 298, 7, 0, 7); c.fill(); }
}
function bgPaper(c, S) {
  c.fillStyle = '#f4efe2'; c.fillRect(0, 0, SW, SH);
  ftext(c, 'Der Brummi-Bote', 720, 60, 40, '#222', 'center', '900');
  c.fillStyle = '#222'; c.fillRect(520, 72, 400, 3);
  c.fillStyle = '#c9c2b0'; for (let i = 0; i < 5; i++) c.fillRect(520, 320 + i * 14, i % 3 === 2 ? 200 : 400, 6);
}
function bgParty(c) {
  const g = c.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#4b2a6b'); g.addColorStop(1, '#8a4fb0'); c.fillStyle = g; c.fillRect(0, 0, SW, SH);
  for (let i = 0; i < 12; i++) { c.fillStyle = ['#f2b705', '#e8772e', '#2f7fd1', '#2f8a4a', '#c0392b'][i % 5]; c.beginPath(); c.moveTo(i * 80, 10); c.lineTo(i * 80 + 40, 10); c.lineTo(i * 80 + 20, 50); c.fill(); }
  c.fillStyle = '#6b3d1f'; c.fillRect(0, 320, SW, 80);
}
// Dinge im Vordergrund
function phone(c, bob) { c.fillStyle = '#222'; c.save(); c.translate(440, 220 + bob); c.rotate(-0.5); roundRect(c, -12, -46, 24, 92, 10); c.fill(); c.restore(); }
function trophy(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); glow(c, 0, -40, 90, 'rgba(255,215,80,.55)');
  c.fillStyle = '#f2c200'; c.beginPath(); c.moveTo(-40, -90); c.lineTo(40, -90); c.quadraticCurveTo(38, -20, 0, -14); c.quadraticCurveTo(-38, -20, -40, -90); c.fill();
  c.strokeStyle = '#f2c200'; c.lineWidth = 8; c.beginPath(); c.arc(-44, -66, 16, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(44, -66, 16, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
  c.fillStyle = '#d9a900'; c.fillRect(-8, -16, 16, 26); c.fillStyle = '#6b3d1f'; c.fillRect(-34, 10, 68, 18); c.restore();
}
function paperStack(c, x, y, n) { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fff' : '#f1f1f1'; c.fillRect(x + (i % 3) * 2, y - i * 7, 150, 7); c.strokeStyle = '#ccc'; c.strokeRect(x + (i % 3) * 2, y - i * 7, 150, 7); } }
function xmasTree(c, x, y, t) {
  c.fillStyle = '#6b4a2b'; c.fillRect(x - 10, y - 30, 20, 30);
  c.fillStyle = '#2f7a3a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 90 + i * 22, y - 30 - i * 60); c.lineTo(x + 90 - i * 22, y - 30 - i * 60); c.lineTo(x, y - 120 - i * 60); c.fill(); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 20 + (i * 13) % 60; glow(c, x + Math.cos(a) * r * 0.9, y - 70 - (i * 17) % 140, 12, Math.floor(t * 3 + i) % 2 ? 'rgba(255,220,80,1)' : 'rgba(255,80,80,1)'); }
  c.fillStyle = '#f2c200'; c.save(); c.translate(x, y - 222); star(c, 18); c.restore();
}
function cake(c, x, y, t) {
  c.fillStyle = '#f7d7e0'; c.fillRect(x, y, 180, 70); c.fillStyle = '#e88aa8'; c.fillRect(x, y, 180, 16);
  for (let i = 0; i < 5; i++) { const cx = x + 20 + i * 35; c.fillStyle = '#fff'; c.fillRect(cx, y - 28, 7, 28); glow(c, cx + 3, y - 34 + Math.sin(t * 12 + i) * 2, 14, 'rgba(255,200,80,1)'); }
}
function wallet(c, x, y) { c.fillStyle = '#6d4a26'; roundRect(c, x, y, 90, 60, 10); c.fill(); c.fillStyle = '#7fc97f'; c.fillRect(x + 10, y - 14, 60, 22); c.fillStyle = '#5a3a1c'; c.fillRect(x + 60, y + 20, 30, 18); }
function medal(c, x, y) { c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(x - 14, y - 50); c.lineTo(x + 14, y - 50); c.lineTo(x + 8, y - 12); c.lineTo(x - 8, y - 12); c.fill(); c.fillStyle = '#f2c200'; c.beginPath(); c.arc(x, y, 18, 0, 7); c.fill(); c.fillStyle = '#d9a900'; c.save(); c.translate(x, y); star(c, 10); c.restore(); }
function bill(c, x, y, amount, red) {
  c.fillStyle = '#fff'; c.save(); c.translate(x, y); c.rotate(-0.06); c.fillRect(0, 0, 200, 250); c.strokeStyle = '#bbb'; c.strokeRect(0, 0, 200, 250);
  ftext(c, 'RECHNUNG', 100, 34, 22, '#333'); c.fillStyle = '#ddd'; for (let i = 0; i < 7; i++) c.fillRect(20, 54 + i * 18, 160, 5);
  ftext(c, amount, 100, 220, 34, red ? '#d92b2b' : '#2f8a4a', 'center', '900'); c.restore();
}

// ---------- Die neuen Szenen ----------
Object.assign(SCENES, {
  // --- Wetter
  regen: { title: 'Starkregen!', speed: 200, dur: 5.5, over: rainOver(1.2),
    tick: S => { if (S.truck && Math.random() < 0.5) S.parts.push({ kind: 'snow', x: tRear(S) + rnd(0, tFront(S) - tRear(S)), y: GROUND - 4, vx: rnd(-90, -30), vy: rnd(-80, -30), life: 0, max: 0.5, size: 2.5 }); },
    at: [[1.4, S => comic(S, 'PLATSCH!', tFront(S) - 160, tTop(S) - 20, '#9fd3ff')]] },
  gewitter: { title: 'Hagel und Gewitter!', speed: 180, dur: 5.8, over: (c, S) => { rainOver(1.3)(c, S); if (S.data.bolt > 0) { c.strokeStyle = '#fff8c0'; c.lineWidth = 5; c.beginPath(); let x = S.data.bx, y = 0; c.moveTo(x, y); while (y < 260) { x += rnd(-30, 30); y += 40; c.lineTo(x, y); } c.stroke(); } },
    tick: (S, dt) => { S.data.bolt = (S.data.bolt || 0) - dt; if (S.t > 1 && S.t < 2.2 || S.t > 3.2 && S.t < 3.4) for (let i = 0; i < 5; i++) S.parts.push({ kind: 'hail', x: rnd(0, SW), y: -10, vx: -60, vy: rnd(300, 460), life: 0, max: 1.4, size: rnd(3, 6) }); },
    at: [[0.8, S => { S.flash = 0.8; S.data.bolt = 0.25; S.data.bx = 300; SFX.noise(1.2, 0.8, 120, 0.4); }], [1.8, S => { comic(S, 'KLONG! KLONG!', tFront(S) - 240, tTop(S) - 30, '#fff'); SFX.click(); }],
         [3.2, S => { S.flash = 0.9; S.data.bolt = 0.25; S.data.bx = 700; SFX.noise(1.4, 0.9, 100, 0.4); }]] },
  nebel: { title: 'Dichter Nebel!', speed: 140, dur: 5.5, over: fogOver,
    at: [[1.5, S => comic(S, 'Nichts zu sehen!', 250, 150, '#ffffff', 50)]] },
  glaette: { title: 'Glatteis!', speed: 220, dur: 5.6, snow: true, over: iceOver,
    tick: S => { if (S.t > 1.4 && S.t < 3.6 && S.truck) { S.truck.tilt = Math.sin(S.t * 7) * 0.025; S.target = 60; S.hazard = true; } else if (S.truck) S.truck.tilt *= 0.9; },
    at: [[1.4, S => { comic(S, 'RUTSCH!', tFront(S) - 140, tTop(S) - 20, '#bfe8ff'); SFX.hiss(); }]] },
  sturm: { title: 'Sturm!', speed: 200, dur: 5.6, over: windOver,
    tick: S => { if (Math.random() < 0.4) S.parts.push({ kind: 'leaf', x: SW + 10, y: rnd(20, 330), vx: rnd(-700, -450), vy: rnd(-40, 60), life: 0, max: 2.5, size: 6, rot: 0, vr: rnd(-8, 8), color: pick(['#c8771e', '#8a6a1e', '#6a9a3a']) });
      if (S.truck) S.truck.tilt = Math.sin(S.t * 3) * 0.012; },
    at: [[1.2, S => { comic(S, 'WUUUSCH!', 300, 140, '#ffffff'); SFX.noise(2, 0.4, 400, 0.3); }]] },
  hitze: { title: 'Hitzewelle!', speed: 240, dur: 5.5, over: heatOver,
    setup: S => fx(S, 900, (c, x) => { c.fillStyle = '#eee'; roundRect(c, x, 120, 34, 150, 16); c.fill(); c.fillStyle = '#d92b2b'; c.fillRect(x + 11, 130 + Math.max(0, 100 - S.t * 30), 12, 130 - Math.max(0, 100 - S.t * 30)); c.beginPath(); c.arc(x + 17, 262, 18, 0, 7); c.fill(); }, true),
    at: [[1.6, S => comic(S, '38 Grad!', tFront(S) - 160, tTop(S) - 20, '#ffd43b')]] },
  flut: { title: 'Hochwasser!', speed: 240, dur: 6, over: (c, S) => { c.fillStyle = 'rgba(60,80,100,.15)'; c.fillRect(0, 0, SW, SH); },
    setup: S => { const at = tFront(S) + 240 * 1.6 + 120;
      fx(S, at, (c, x) => { c.fillStyle = 'rgba(70,130,190,.85)'; c.fillRect(x, 300, 900, 100); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; for (let j = 0; j < 3; j++) { c.beginPath(); for (let k = 0; k <= 900; k += 30) c.lineTo(x + k, 312 + j * 28 + Math.sin(k / 30 + S.t * 4 + j) * 4); c.stroke(); } }, true);
      addProp(S, 'sign', at - 160, { text: 'Gesperrt ⛔' }); S.data.at = at; },
    tick: S => { const gap = S.data.at - S.worldX - tFront(S); if (gap < 60) { S.target = 0; S.braking = true; } },
    at: [[3.4, S => comic(S, 'Land unter!', 280, 150, '#9fd3ff')]] },
  streik: { title: 'Streik!', speed: 240, dur: 6,
    setup: S => { const at = tFront(S) + 240 * 1.6 + 120; S.data.at = at;
      for (let i = 0; i < 4; i++) fx(S, at + i * 70, (c, x) => person(c, x, S, { color: ['#c0392b', '#2f7fd1', '#2f8a4a', '#e8772e'][i], sign: i % 2 ? 'STREIK' : 'Mehr Lohn!', ph: i, cap: i === 2 ? '#222' : null }), false); },
    tick: S => { const gap = S.data.at - S.worldX - tFront(S); if (gap < 50) { S.target = 0; S.braking = true; } },
    at: [[3.2, S => { comic(S, 'Hier geht nix!', 260, 150, '#ffd43b'); SFX.horn(); }]] },
  // --- Wirtschaft
  oelpreis: { title: 'Dieselpreis', speed: 240, dur: 5.8,
    setup: S => { const at = tFront(S) + 240 * 1.6 + 40; S.data.at = at;
      fx(S, at, (c, x) => {
        const a = S.anim, p0 = a.from || 1.65, p1 = a.to || (a.up ? 1.9 : 1.45), f = clamp((S.t - 2.6) / 1.2, 0, 1), pr = p0 + (p1 - p0) * f;
        c.fillStyle = '#333'; c.fillRect(x + 60, 120, 10, 178); c.fillStyle = '#1f3a5a'; c.fillRect(x, 40, 130, 90);
        ftext(c, 'DIESEL', x + 65, 66, 18, '#ffd43b'); ftext(c, pr.toFixed(2).replace('.', ','), x + 65, 112, 36, f > 0 && f < 1 ? '#fff' : (p1 > p0 ? '#ff6b6b' : '#5fd068'));
        c.fillStyle = '#e9edf1'; c.fillRect(x - 280, 150, 260, 20); c.fillStyle = '#9aa3ad'; c.fillRect(x - 260, 170, 10, 128); c.fillRect(x - 60, 170, 10, 128);
        c.fillStyle = '#2f8a4a'; c.fillRect(x - 180, 232, 40, 64);
      }, true); },
    tick: S => { const gap = S.data.at - 200 - S.worldX - tFront(S); if (gap < 0) { S.target = 0; S.braking = true; } },
    at: [[4.0, S => { const up = S.anim.up; comic(S, up ? 'TEURER!' : 'BILLIGER!', 240, 150, up ? '#ff6b6b' : '#5fd068'); up ? SFX.noise(0.4, 0.4, 300) : SFX.coin(); }]], demo: { up: true } },
  maut: { title: 'Maut wird teurer', speed: 260, dur: 5.2,
    setup: S => fx(S, tFront(S) + 260 * 1.5, (c, x) => { c.fillStyle = '#7d858e'; c.fillRect(x, 60, 12, 240); c.fillRect(x + 420, 60, 12, 240); c.fillStyle = '#5a6470'; c.fillRect(x, 60, 432, 26); c.fillStyle = '#1f4fb4'; c.fillRect(x + 150, 90, 130, 40); ftext(c, 'MAUT', x + 215, 118, 24, '#fff'); }, true),
    at: [[2.0, S => { comic(S, 'MAUT +10 %', 260, 160, '#ffd43b'); for (let i = 0; i < 10; i++) S.parts.push({ kind: 'coin', x: tFront(S) - 60, y: tTop(S), vx: rnd(-120, 40), vy: rnd(-200, -80), life: 0, max: 1.5, size: 10, g: 400 }); SFX.coin(); }]] },
  messe: { title: 'Große Messe!', speed: 220, dur: 5.6,
    setup: S => { const at = tFront(S) + 220 * 1.6;
      fx(S, at, (c, x) => { for (let i = 0; i < 6; i++) { const fx0 = x + i * 110; c.fillStyle = '#888'; c.fillRect(fx0, 90, 5, 208); c.fillStyle = ['#c0392b', '#2f7fd1', '#f2b705', '#2f8a4a', '#9b4dca', '#e8772e'][i];
        c.beginPath(); c.moveTo(fx0 + 5, 92); for (let k = 0; k <= 60; k += 10) c.lineTo(fx0 + 5 + k, 92 + Math.sin(k / 12 + S.t * 6 + i) * 5); c.lineTo(fx0 + 65, 130); for (let k = 60; k >= 0; k -= 10) c.lineTo(fx0 + 5 + k, 130 + Math.sin(k / 12 + S.t * 6 + i) * 5); c.fill(); }
        c.fillStyle = '#1f3a5a'; c.fillRect(x + 120, 160, 360, 50); ftext(c, 'MESSE – herzlich willkommen!', x + 300, 194, 22, '#fff'); }, true); },
    at: [[1.8, S => { comic(S, 'Mehr Aufträge!', 250, 140, '#5fd068'); burst(S, 480, 40, 60, 'confetti', { a0: 0.2, a1: Math.PI - 0.2, v0: 60, v1: 240, l0: 2.5, l1: 3.5 }); SFX.fanfare(); }]] },
  // --- Unterwegs
  kuehlung: { title: 'Kühlung ausgefallen!', speed: 230, dur: 5.6, demo: { t: 'kuesz' },
    setup: S => fx(S, 0, (c) => { if (!S.truck || S.t < 1.2) return; const x = tFront(S) - 120, y = tTop(S) - 40, f = clamp((S.t - 1.2) / 2.5, 0, 1);
      c.fillStyle = '#eee'; roundRect(c, x, y - 120, 30, 110, 14); c.fill(); c.fillStyle = f > 0.6 ? '#d92b2b' : '#2f7fd1'; c.fillRect(x + 10, y - 20 - 80 * f, 10, 80 * f + 10); c.beginPath(); c.arc(x + 15, y - 12, 14, 0, 7); c.fill(); }, false),
    at: [[1.2, S => { S.data.smoke = true; comic(S, 'Kühlung kaputt!', 230, 120, '#9fd3ff', 48); SFX.noise(0.6, 0.4, 300); }]],
    tick: S => { if (S.data.smoke && S.truck && Math.random() < 0.4) smoke(S, tFront(S) - (S.truck.a.side.x1 - S.truck.a.side.x0) * S.truck.k * 0.42, tTop(S) + 10); } },
  lager: { title: 'Lager voll!', speed: 220, dur: 5.8,
    setup: S => { const at = tFront(S) + 220 * 1.6 + 40; S.data.at = at; fx(S, at - 60, (c, x) => { hall(c, x, 'Zentrallager', '#d9cdb8', 0); c.fillStyle = '#d92b2b'; c.fillRect(x + 160, 200, 140, 50); ftext(c, 'VOLL!', x + 230, 236, 30, '#fff'); }, true); },
    tick: S => { const gap = S.data.at - S.worldX - tFront(S); if (gap < 40) { S.target = 0; S.braking = true; } },
    at: [[3.6, S => comic(S, 'Morgen wieder!', 250, 150, '#ffd43b')]] },
  verfahren: { title: 'Verfahren!', speed: 230, dur: 5.6,
    setup: S => { addProp(S, 'sign', 900, { text: 'Ausfahrt ➜' }); addProp(S, 'sign', 1500, { text: 'Feldweg 🐄' }); },
    tick: S => { if (S.t > 2.4 && S.truck && Math.random() < 0.12) rise(S, 'qmark', tFront(S) - rnd(40, 140), tTop(S) - 10, { size: rnd(36, 50), vy: -60 }); if (S.t > 2.4) S.target = 120; },
    at: [[2.4, S => comic(S, 'Falsch abgebogen!', 220, 140, '#ffd43b', 54)], [3.6, S => SFX.horn()]] },
  zuladung: { title: 'Noch eine Kiste!', speed: 220, dur: 5.6,
    setup: S => { const at = tFront(S) + 220 * 1.5 + 40; S.data.at = at; fx(S, at + 30, (c, x) => { person(c, x, S, { color: '#2f8a4a', wave: !S.data.loaded, cap: '#c0392b' }); if (!S.data.loaded) { c.fillStyle = '#a8743f'; c.fillRect(x + 30, GROUND - 40, 44, 40); c.strokeStyle = '#6d4a26'; c.lineWidth = 3; c.strokeRect(x + 30, GROUND - 40, 44, 40); } }, false); },
    tick: S => { const gap = S.data.at - S.worldX - tFront(S); if (gap < 0 && !S.data.stop) { S.data.stop = true; S.target = 0; S.braking = true; } if (S.data.stop && S.speed < 5 && !S.data.loaded && S.t > 2.4) { S.data.loaded = true; burst(S, S.data.at - S.worldX + 80, GROUND - 40, 1, 'box', { color: '#a8743f', a0: -Math.PI * 0.85, a1: -Math.PI * 0.8, v0: 360, v1: 380, s0: 34, s1: 34, l0: 1, l1: 1 }); comic(S, '+ Kiste = + Geld!', 230, 150, '#5fd068', 50); SFX.coin(); } } },
  // --- Prüfungen und Werkstatt
  tuev: { title: 'TÜV-Prüfung', speed: 220, dur: 6,
    setup: S => { const at = tFront(S) + 220 * 1.6; S.data.at = at; fx(S, at - 120, (c, x) => hall(c, x, 'TÜV-Prüfstelle', '#d4dde6', 1), true); fx(S, at + 40, (c, x) => person(c, x, S, { color: '#e9edf1', clip: true, cap: '#1f4fb4' }), false); },
    tick: S => { const gap = S.data.at - S.worldX - tFront(S); if (gap < 0) { S.target = 0; S.braking = true; } },
    at: [[4.0, S => { const ok = S.anim.ok !== false; comic(S, ok ? 'TÜV bestanden ✔' : 'Mängel!', 220, 150, ok ? '#5fd068' : '#ff6b6b', 56); ok ? SFX.fanfare() : SFX.bang(); }]] },
  werkstatt: { title: 'Ab in die Werkstatt', speed: 220, dur: 6,
    setup: S => { const at = tFront(S) + 220 * 1.6; S.data.at = at; fx(S, at - 120, (c, x) => hall(c, x, 'Werkstatt', '#cfd5dc', 1), true); fx(S, at + 40, (c, x) => person(c, x, S, { color: '#1f4fb4', wrench: S.speed < 5 }), false); },
    tick: S => { const gap = S.data.at - S.worldX - tFront(S); if (gap < 0) { S.target = 0; S.braking = true; } if (S.speed < 5 && S.t > 2.5 && S.t < 4.2 && Math.random() < 0.3) S.parts.push({ kind: 'spark', x: tFront(S) - 30, y: GROUND - 60, vx: rnd(-80, 80), vy: rnd(-120, -40), life: 0, max: 0.5, size: 4, color: '#ffd43b' }); },
    at: [[2.6, S => { comic(S, 'Klopf, klopf …', 240, 150, '#ffd43b', 46); SFX.click(); }], [4.4, S => { comic(S, 'Wie neu!', 280, 150, '#5fd068'); burst(S, tFront(S) - 100, tTop(S), 16, 'star', { color: '#ffd43b' }); SFX.coin(); }]] },
  // --- Defekte am LKW
  qualm: { title: 'Der Motor qualmt!', speed: 220, dur: 5.6,
    tick: S => { if (S.t > 1 && S.truck && Math.random() < 0.6) S.parts.push({ kind: 'blackpuff', x: tRear(S) + 10, y: GROUND - 40, vx: rnd(-90, -50) - S.speed * 0.4, vy: rnd(-30, -10), life: 0, max: 1.6, size: rnd(8, 14) }); if (S.t > 1) S.target = 150 + Math.sin(S.t * 9) * 60; },
    at: [[1, S => { comic(S, 'TUCK-TUCK …', tFront(S) - 220, tTop(S) - 20, '#ffd43b', 50); SFX.noise(0.5, 0.4, 150, 0.6); }], [3.2, S => comic(S, '⛽ +25 % Diesel', 250, 140, '#ff8a3b', 46)]] },
  defekt: { title: 'Etwas ist kaputt!', speed: 230, dur: 5.4,
    tick: S => { const part = S.anim.part; if (part === 'licht') S.data.lightOff = S.t > 1.3 && (S.t < 1.6 || S.t > 1.9); if (part === 'klima' && S.t > 1.3 && S.truck && Math.random() < 0.3) smoke(S, tFront(S) - 90, tTop(S) + 40); },
    setup: S => { fx(S, 0, (c) => { if (!S.truck || S.t < 1.3) return; const x = tFront(S) - 40, y = tTop(S) - 70, sc = Math.min(1, (S.t - 1.3) * 4);
        c.translate(x, y); c.scale(sc, sc); c.fillStyle = '#fff'; c.strokeStyle = '#d92b2b'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.fill(); c.stroke();
        c.font = '46px "Segoe UI Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText({ motor: '🔧', fenster: '🪟', klima: '🌡️', licht: '💡' }[S.anim.part] || '⚠️', 0, 3);
        c.strokeStyle = '#d92b2b'; c.beginPath(); c.moveTo(-30, -30); c.lineTo(30, 30); c.stroke(); }, false);
      fx(S, 0, (c) => { if (!S.truck || S.anim.part !== 'licht') return; if (!S.data.lightOff) glow(c, tFront(S) - 2, GROUND - 52, 40, 'rgba(255,250,200,.95)'); else { c.fillStyle = '#333'; c.beginPath(); c.arc(tFront(S) - 4, GROUND - 52, 7, 0, 7); c.fill(); } }, false); },
    at: [[1.3, S => { const t = { motor: 'Motor kaputt!', fenster: 'Fenster klemmt!', klima: 'Klima kaputt!', licht: 'Licht kaputt!' }[S.anim.part] || 'KLACK!'; comic(S, 'KLACK!', tFront(S) - 200, tTop(S) - 10, '#fff', 48); S.data.msg = t; SFX.click(); }],
         [2.3, S => comic(S, S.data.msg, 220, 150, '#ff8a3b', 54)]], demo: { part: 'fenster' } },
  schwitzen: { kind: 'portrait', title: 'Hitze im Führerhaus', bg: bgCab('sun'), bubble: 'Puh! Das Fenster klemmt!', mood: 'sick', dur: 5,
    tick: S => { if (Math.random() < 0.12) S.parts.push({ kind: 'sweat', x: rnd(260, 410), y: rnd(150, 200), vx: 0, vy: 80, life: 0, max: 1.2, size: 6 }); },
    fg: (c, S) => { ftext(c, '40°', 880, 260, 40, '#d92b2b', 'center', '900'); } },
  frieren: { kind: 'portrait', title: 'Kalt im Führerhaus', bg: bgCab('snow'), bubble: 'Brrr! Die Heizung ist kaputt!', mood: 'sad', dur: 5,
    tick: S => { if (Math.random() < 0.08) rise(S, 'breath', 400, 260, { vx: 60, vy: -20, size: 14, max: 1.4 }); },
    fg: (c, S) => { c.fillStyle = 'rgba(160,200,240,.18)'; c.fillRect(0, 0, SW, SH); ftext(c, '−8°', 880, 260, 40, '#2f7fd1', 'center', '900'); } },
  licht: { title: 'Scheinwerfer kaputt!', speed: 280, dur: 6, night: true,
    setup: S => { S.data.lightOff = true; addProp(S, 'police', 60, { v: 560 }); fx(S, 0, (c) => { if (!S.truck) return; const f = 0.25 + 0.25 * Math.abs(Math.sin(S.t * 13)); glow(c, tFront(S) + 30, GROUND - 48, 60, `rgba(255,240,180,${f})`); }, false); },
    tick: S => { const p = S.props.find(x => x.type === 'police'); if (p && !S.data.over && p.wx - S.worldX > tFront(S) + 40) { S.data.over = true; p.v = 0; S.target = 0; S.braking = true; S.hazard = true; comic(S, 'Licht kaputt? Bußgeld!', 180, 140, '#9fd3ff', 48); } },
    at: [[0.3, () => SFX.siren(4)]] },
  totalschaden: { title: 'Totalschaden!', speed: 300, dur: 6.2, night: true,
    setup: S => { S.data.lightOff = true; const at = tFront(S) + 300 * 1.5; S.data.at = at;
      fx(S, at, (c, x) => { c.fillStyle = '#5a3a1c'; c.save(); c.translate(x, GROUND - 26); c.rotate(-0.08); roundRect(c, -10, -22, 260, 44, 20); c.fill(); c.fillStyle = '#7a5a3a'; c.beginPath(); c.ellipse(250, 0, 14, 22, 0, 0, 7); c.fill(); c.restore(); }, false); },
    tick: S => { if (!S.truck) return; const gap = S.data.at - S.worldX - tFront(S);
      if (gap < 0 && !S.data.hit) { S.data.hit = true; S.speed = 0; S.target = 0; S.shake = 1; S.flash = 0.6; S.truck.tilt = 0; S.hazard = true; comic(S, 'KRACH!', tFront(S) - 80, tTop(S) - 10, '#ff8a3b', 72); SFX.crash(); setTimeout(() => SFX.crash(), 250); burst(S, tFront(S), GROUND - 60, 30, 'bit', { color: '#555', s0: 4, s1: 10 }); }
      if (S.data.hit) { S.truck.tilt = Math.min(0.06, S.truck.tilt + 0.004); if (Math.random() < 0.5) smoke(S, tFront(S) - 40, tTop(S) + 40, true); } },
    at: [[3.6, S => comic(S, 'Totalschaden', 260, 150, '#ff6b6b', 60)]] },
  alarm: { title: 'Alarmanlage!', speed: 0, dur: 6.5, night: true,
    setup: S => { S.data.thief = { x: SW - 40, state: 'walk', can: S.anim.diesel ? true : undefined }; addProp(S, 'lamp', 120); },
    tick: (S, dt) => {
      const th = S.data.thief, target = S.anim.diesel ? tFront(S) - (S.truck.a.side.x1 - S.truck.a.side.x0) * S.truck.k * 0.2 - 60 : (tRear(S) + tFront(S)) / 2 - 60;
      if (th.state === 'walk') { th.x -= 190 * dt; if (th.x <= target) { th.state = 'cut'; th.t0 = S.t; } }
      else if (th.state === 'cut' && S.t - th.t0 > 0.6) { th.state = 'run'; S.data.alarm = S.t; S.hazard = true; comic(S, 'TATÜÜÜ! ALARM!', tFront(S) - 380, tTop(S) - 30, '#ff6b6b', 56); SFX.siren(4); comic(S, '!', th.x - 10, GROUND - 130, '#ffd43b', 70); }
      else if (th.state === 'run') th.x += 520 * dt;
      th.walk = (th.walk || 0) + dt * (th.state === 'run' ? 18 : 8) * (th.state === 'cut' ? 0 : 1);
      if (S.data.alarm && Math.floor(S.t * 6) % 2) S.flash = 0.12;
    } },
  // --- Personen-Szenen (eigene Figur, Fahrer, Ehepartner)
  anruf: { kind: 'portrait', title: 'Ein Kunde ruft an', bubble: 'Ein Sonderauftrag? Gerne!', mood: 'happy', dur: 4.8, bubbleAt: 0.9,
    fg: (c, S, bob) => { if (S.t > 0.6) phone(c, bob); else { c.save(); c.translate(560 + Math.sin(S.t * 60) * 4, 285); c.fillStyle = '#c0392b'; roundRect(c, -40, -26, 80, 40, 10); c.fill(); c.restore(); } },
    at: [[0.05, S => { comic(S, 'RING RING!', 560, 240, '#ffd43b', 40); ring(); }], [0.4, ring]] },
  steuer: { kind: 'portrait', title: 'Das Finanzamt', bubble: 'Alles in Ordnung!', mood: 'neutral', dur: 4.8,
    fg: (c, S) => { paperStack(c, 650, 300, 14); c.fillStyle = '#c0392b'; c.save(); c.translate(760, 140 + Math.max(0, 1 - Math.abs(S.t - 2) * 3) * 40); c.fillRect(-20, -40, 40, 40); c.fillRect(-30, 0, 60, 12); c.restore(); },
    at: [[2, S => { comic(S, 'STEMPEL!', 700, 230, '#ff6b6b', 40); SFX.click(); }]] },
  presse: { kind: 'portrait', title: 'In der Zeitung', bg: bgStage, bubble: 'Wir sind in der Zeitung!', mood: 'happy', dur: 4.8,
    tick: S => { if (Math.random() < 0.05) S.flash = 0.35; },
    at: [[0.3, () => SFX.click()], [1.1, () => SFX.click()], [2.4, () => SFX.click()]],
    fg: (c) => { c.fillStyle = '#222'; c.fillRect(700, 250, 120, 80); c.fillStyle = '#555'; c.beginPath(); c.arc(760, 290, 28, 0, 7); c.fill(); c.fillStyle = '#9cc8ec'; c.beginPath(); c.arc(760, 290, 16, 0, 7); c.fill(); } },
  pokal: { kind: 'portrait', title: 'Auszeichnung!', bg: bgStage, bubble: 'Spedition des Monats!', mood: 'party', dur: 5,
    fg: (c, S) => trophy(c, 760, 330, 1.2 + Math.sin(S.t * 3) * 0.03),
    at: [[0.3, S => { SFX.fanfare(); burst(S, 480, 40, 80, 'confetti', { a0: 0.2, a1: Math.PI - 0.2, v0: 60, v1: 280, l0: 3, l1: 4.5 }); }]] },
  vertrag: { kind: 'portrait', title: 'Ein Vertrag', bubble: 'Abgemacht – Hand drauf!', mood: 'happy', dur: 4.8,
    fg: (c, S) => { c.fillStyle = '#fff'; c.fillRect(640, 170, 200, 130); c.fillStyle = '#ddd'; for (let i = 0; i < 5; i++) c.fillRect(660, 190 + i * 16, 160, 5);
      const f = clamp((S.t - 1.2) / 1.2, 0, 1); c.strokeStyle = '#1f4fb4'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= f * 120; k += 4) c.lineTo(670 + k, 280 + Math.sin(k / 6) * 8); c.stroke(); },
    at: [[2.6, S => { comic(S, 'Unterschrieben!', 740, 345, '#5fd068', 40); SFX.coin(); }]] },
  lob: { kind: 'portrait', title: 'Treuebonus', bubble: 'Danke für den Bonus!', mood: 'happy', dur: 4.8,
    tick: S => { if (Math.random() < 0.2) S.parts.push({ kind: 'coin', x: rnd(560, 920), y: -10, vx: 0, vy: rnd(120, 200), life: 0, max: 3, size: 12 }); },
    at: [[0.3, () => SFX.coin()], [1.0, () => SFX.coin()]] },
  kundeweg: { kind: 'portrait', title: 'Zu langsam!', bubble: 'Mist – Auftrag weg!', mood: 'sad', dur: 4.6,
    fg: (c, S) => { ftext(c, '!', 860, 290 + Math.sin(S.t * 8) * 6, 90, '#d92b2b', 'center', '900'); } },
  held: { kind: 'portrait', title: 'Ein echter Held!', bg: bgStage, bubble: 'Das war doch selbstverständlich!', mood: 'happy', dur: 5,
    fg: (c, S, bob) => { medal(c, 335, 378 + bob); if (Math.floor(S.t * 4) % 2) glow(c, 860, 60, 90, 'rgba(60,120,255,.9)'); },
    at: [[0.3, () => SFX.fanfare()]] },
  fund: { kind: 'portrait', title: 'Geldbörse gefunden', bubble: 'Was liegt denn da?', mood: 'happy', dur: 4.6,
    fg: (c, S) => { wallet(c, 680, 230 + Math.sin(S.t * 3) * 6); glow(c, 725, 255, 80, 'rgba(255,240,150,.4)'); } },
  schlaf: { kind: 'portrait', title: 'Verschlafen!', bg: bgCab('night'), bubble: 'Oh nein, schon so spät!', mood: 'sad', dur: 5, bubbleAt: 2.4,
    tick: S => { if (S.t < 2.2 && Math.random() < 0.05) rise(S, 'zzz', 430, 150, { vx: 30, vy: -40, size: rnd(26, 40) }); },
    fg: (c, S) => { const x = 820, y = 250, sh = S.t > 2 && S.t < 3.4 ? Math.sin(S.t * 60) * 5 : 0; c.fillStyle = '#d92b2b'; c.beginPath(); c.arc(x + sh, y, 36, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + sh, y, 28, 0, 7); c.fill();
      c.strokeStyle = '#222'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + sh, y); c.lineTo(x + sh, y - 18); c.moveTo(x + sh, y); c.lineTo(x + sh + 14, y + 6); c.stroke(); },
    at: [[2, S => { comic(S, 'RRRRING!', 700, 200, '#ffd43b', 44); for (let i = 0; i < 4; i++) setTimeout(ring, i * 200); }]] },
  ehe: { kind: 'portrait', title: 'Zuhause', bg: bgHome, bubble: 'Schatz?', mood: 'happy', dur: 4.6,
    tick: S => { if (Math.random() < 0.06) rise(S, 'heart', rnd(250, 430), 140, { size: rnd(14, 24) }); } },
  enkel: { kind: 'portrait', title: 'Die Enkel sind da!', bg: bgGarden, bubble: 'Dürfen wir mal hupen?', mood: 'happy', dur: 5,
    fg: (c, S) => { for (let i = 0; i < 2; i++) { const x = 640 + i * 120, j = Math.abs(Math.sin(S.t * 5 + i)) * 20; person(c, x, S, { color: i ? '#e84a6f' : '#2f7fd1', lift: j, wave: true, ph: i }); } },
    at: [[2.4, S => { comic(S, 'TUUUT!', 700, 220, '#fff'); SFX.horn(); }], [3.2, () => SFX.horn()]] },
  weihnacht: { kind: 'portrait', title: 'Weihnachtsfeier', bg: bgParty, bubble: 'Frohe Weihnachten!', mood: 'party', dur: 5,
    fg: (c, S) => xmasTree(c, 780, 340, S.t), at: [[0.2, () => SFX.fanfare()]],
    tick: S => { if (Math.random() < 0.3) S.parts.push({ kind: 'snow', x: rnd(0, SW), y: -5, vx: 0, vy: rnd(30, 60), life: 0, max: 6, size: rnd(1.5, 3) }); } },
  neujahr: { kind: 'portrait', title: 'Frohes neues Jahr!', bg: bgNight, bubble: 'Prost Neujahr!', mood: 'party', dur: 5,
    tick: S => { if (Math.random() < 0.06) { const x = rnd(560, 920), y = rnd(60, 200), col = pick(['#ffd43b', '#ff6b6b', '#5fd068', '#9fd3ff', '#e84a6f']); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; S.parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 0, max: 1.2, size: 3.5, color: col, g: 60 }); } SFX.noise(0.3, 0.3, 200); } } },
  ostern: { kind: 'portrait', title: 'Frohe Ostern!', bg: bgGarden, bubble: 'Ein Osterauftrag!', mood: 'happy', dur: 4.8,
    setup: S => { for (let i = 0; i < 7; i++) S.parts.push({ kind: 'egg', x: 600 + i * 48, y: 318 - (i % 2) * 6, vx: 0, vy: 0, life: 0, max: 99, size: 14, color: ['#e84a6f', '#f2b705', '#2f7fd1', '#5fd068', '#9b4dca'][i % 5] }); } },
  jubilaeum: { kind: 'portrait', title: 'Firmenjubiläum!', bg: bgParty, bubble: 'Alles Gute, Firma!', mood: 'party', dur: 5,
    fg: (c, S) => cake(c, 660, 250, S.t), at: [[0.2, S => { SFX.fanfare(); burst(S, 480, 60, 60, 'confetti', { a0: 0.2, a1: Math.PI - 0.2, v0: 60, v1: 260, l0: 3, l1: 4.5 }); }]] },
  verkleidung: { kind: 'portrait', title: 'Das gibt es doch nicht!', bubble: 'Äh … Moin, Chef!', mood: 'happy', dur: 4.8,
    at: [[0.5, S => comic(S, '?!', 700, 260, '#ffd43b', 90)]] },
  abzocke: { kind: 'portrait', title: 'Komische Rechnung', bg: bgWorkshop, bubble: 'Sooo teuer?!', mood: 'sad', dur: 4.8,
    fg: (c, S) => bill(c, 690, 135 + Math.max(0, 1 - S.t) * 300, S.anim.amount || '1.850 €', true) },
  freitag: { kind: 'portrait', title: 'Ein Tag frei?', bg: bgHome, bubble: 'Kann ich heute frei haben?', mood: 'happy', dur: 4.6 },
  werbung: { kind: 'portrait', title: 'Anzeige in der Zeitung', bg: bgPaper, bubble: 'Das ist meine Firma!', mood: 'happy', dur: 4.8,
    fg: (c, S) => { const s = clamp(S.t / 0.8, 0, 1); c.save(); c.translate(740, 240); c.scale(s, s); c.fillStyle = '#ffd43b'; c.fillRect(-180, -60, 360, 110); c.strokeStyle = '#222'; c.lineWidth = 4; c.strokeRect(-180, -60, 360, 110);
      ftext(c, S.anim.firma || 'Wolters Transporte', 0, -8, 28, '#222', 'center', '900'); ftext(c, 'Ihre Spedition – pünktlich & zuverlässig', 0, 28, 16, '#222'); c.restore(); } },
  // --- Werbung auf dem LKW: Partnerfirma klebt ihr Plakat auf
  sponsor: { title: 'Werbung auf dem LKW!', speed: 220, dur: 6.2,
    setup: S => { const at = tFront(S) + 220 * 1.5; S.data.at = at;
      fx(S, at - 420, (c, x) => { c.fillStyle = '#7d858e'; c.fillRect(x + 40, 120, 10, 180); c.fillRect(x + 250, 120, 10, 180); c.fillStyle = '#fff'; c.fillRect(x, 60, 300, 90); c.strokeStyle = '#1f3a5a'; c.lineWidth = 6; c.strokeRect(x, 60, 300, 90);
        ftext(c, S.anim.firm || 'Morgengold', x + 150, 108, 30, '#1f3a5a', 'center', '900'); ftext(c, 'Werbepartner gesucht!', x + 150, 136, 16, '#c0392b'); }, true);
      fx(S, at + 60, (c, x) => person(c, x, S, { color: '#9b4dca', clip: true, wave: S.speed < 5 && S.t < 3 }), false);
      fx(S, 0, (c) => { if (!S.truck || S.t < 3.1) return; const L = (S.truck.a.side.x1 - S.truck.a.side.x0) * S.truck.k, k = clamp((S.t - 3.1) / 0.35, 0, 1);
        const w = Math.min(L * 0.5, 320), h = Math.min(56, L * 0.16), cx = tFront(S) - L * 0.58, cy = tTop(S) + (GROUND - tTop(S)) * 0.36;
        c.save(); c.translate(cx, cy); c.rotate((1 - k) * -0.5); c.scale(k, k); c.fillStyle = '#fffbe6'; roundRect(c, -w / 2, -h / 2, w, h, 8); c.fill(); c.strokeStyle = '#e8772e'; c.lineWidth = 4; roundRect(c, -w / 2, -h / 2, w, h, 8); c.stroke();
        ftext(c, S.anim.firm || 'Morgengold', 0, h * 0.18, Math.min(30, h * 0.5), '#1f3a5a', 'center', '900'); c.restore(); }, false); },
    tick: S => { const gap = S.data.at - S.worldX - tFront(S); if (gap < 0 && !S.data.go) { S.target = 0; S.braking = true; } if (S.t > 4.4 && !S.data.go) { S.data.go = true; S.target = 220; S.braking = false; } },
    at: [[3.1, S => { SFX.click(); comic(S, 'Werbung drauf!', 260, 120, '#ffd43b', 50); }], [3.6, S => { SFX.coin(); for (let i = 0; i < 12; i++) S.parts.push({ kind: 'coin', x: tFront(S) - 80, y: tTop(S), vx: rnd(-140, 60), vy: rnd(-260, -100), life: 0, max: 1.6, size: 11, g: 420 }); }]] },
  // --- Umzug: Kartons, neues Ortsschild
  umzug: { kind: 'portrait', title: 'Umzug!', bg: bgGarden, bubble: 'Auf in die neue Stadt!', mood: 'happy', dur: 5.4, bubbleAt: 2.4,
    fg: (c, S) => {
      [[560, 340], [650, 340], [830, 340], [905, 340], [605, 292], [868, 292]].forEach(([x, y], i) => {
        const k = clamp((S.t - 0.2 - i * 0.22) / 0.35, 0, 1), yy = y - (1 - k) * 260;
        c.fillStyle = '#b9824a'; c.fillRect(x - 40, yy - 46, 80, 48); c.strokeStyle = '#7a5228'; c.lineWidth = 3; c.strokeRect(x - 40, yy - 46, 80, 48);
        c.fillStyle = '#e9d3a8'; c.fillRect(x - 40, yy - 30, 80, 9); ftext(c, ['Akten', 'Büro', 'Kaffee', 'Pokale', 'Ordner', 'Chef'][i], x, yy - 4, 13, '#5a3a18'); });
      const s = clamp((S.t - 1.9) / 0.45, 0, 1);
      if (s > 0) { c.save(); c.translate(745, 205); c.scale(s, s); c.fillStyle = '#7d858e'; c.fillRect(-6, 30, 12, 140); c.fillStyle = '#f2c200'; roundRect(c, -160, -44, 320, 88, 10); c.fill();
        c.strokeStyle = '#222'; c.lineWidth = 4; roundRect(c, -152, -36, 304, 72, 8); c.stroke(); ftext(c, S.anim.city || 'Neustadt', 0, 14, String(S.anim.city || '').length > 11 ? 26 : 36, '#111', 'center', '900'); c.restore(); } },
    at: [[1.9, S => { SFX.fanfare(); burst(S, 745, 160, 50, 'confetti', { a0: 0.2, a1: Math.PI - 0.2, v0: 60, v1: 240, l0: 2.5, l1: 3.5 }); }]] },
});

// ---------- Testlauf: alle Filme nacheinander ----------
function filmShow(only) {
  const VARIANTS = { defekt: [{ part: 'fenster' }, { part: 'klima' }, { part: 'licht' }], alarm: [{ diesel: false }, { diesel: true }], oelpreis: [{ up: true }, { up: false }], tuev: [{ ok: true }, { ok: false }] };
  const keys = [];
  for (const k of only || Object.keys(SCENES)) for (const v of VARIANTS[k] || [{}]) keys.push([k, v]);
  const noGame = !G; if (noGame) G = { day: 0, winterUntil: -1, diesel: 1.65, players: [] };   // Testlauf vom Startbildschirm
  const look = typeof randomLook === 'function' ? randomLook('filmshow') : null;
  const drv = { id: 7, name: 'Heinz Schmidt', g: 'm', age: 50, mood: 70 }, sp = { id: 3, name: 'Karin', g: 'w', age: 60, mood: 70, spouse: true };
  const me = look ? { fig: true, look, name: 'Opa', id: 0 } : drv;
  const forMe = ['anruf', 'steuer', 'presse', 'pokal', 'vertrag', 'lob', 'kundeweg', 'weihnacht', 'neujahr', 'ostern', 'jubilaeum', 'werbung', 'umzug'];
  const el = document.createElement('div'); el.className = 'filmshow';
  el.innerHTML = '<div class="fs-box"><div class="fs-title"></div><div class="fs-scene"></div><div class="fs-bar"><span class="fs-count"></span><button class="fs-stop">■ Beenden</button></div></div>';
  document.body.appendChild(el);
  let i = 0, timer = null;
  const end = () => { clearTimeout(timer); el.remove(); if (noGame) G = null; };
  el.querySelector('.fs-stop').onclick = end;
  const next = () => {
    if (i >= keys.length || !el.isConnected) { end(); return; }
    const [k, v] = keys[i++], def = SCENES[k];
    const anim = { k, t: pick(['k18', 'sz', 'p75', 'tr']), pc: pick(['#2f6fb3', '#c0392b', '#2f8a4a', '#e8772e']), lg: rint(0, 7), lc: pick(['#e8772e', '#f2b705', '#2f8a4a', '#9b4dca']), ...(def.demo || {}), ...v };
    if (def.kind === 'portrait') anim.d = k === 'ehe' ? sp : forMe.includes(k) || k === 'enkel' ? me : drv;
    if (k === 'verkleidung') anim.d = { ...drv, disguise: 'hund', name: 'Bello Wauzinger' };
    el.querySelector('.fs-title').textContent = def.title;
    el.querySelector('.fs-count').textContent = `Film ${i} von ${keys.length}`;
    playScene(el.querySelector('.fs-scene'), anim);
    timer = setTimeout(next, def.dur * 1000 + 600);
  };
  next();
}
if (typeof location !== 'undefined' && /[?&]filme\b/.test(location.search)) setTimeout(() => filmShow(), 1500);
