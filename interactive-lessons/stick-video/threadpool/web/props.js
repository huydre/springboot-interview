// ---------- bank props: four counters (2 core, 2 spare), a 10-seat bench (the queue), the door, numbered customers ----------
const COUNTERS = [1200, 1370, 1540, 1710], SEATS = Array.from({ length: 10 }, (_, i) => 470 + i * 68), DOOR = 380;
const SPARE = { cols: PAL.purple, hat: 'cap', hatCol: '#5b3a8a', belt: false };

function bankBG(ctx, cam, t) {
  applyCam(ctx, cam, .7);
  ctx.fillStyle = '#f1ead8'; ctx.fillRect(-900, -600, 3800, 2100);
  for (let x = -700; x < 2800; x += 200) { ctx.fillStyle = 'rgba(140,110,60,.06)'; ctx.fillRect(x, -600, 16, 1385); }
  applyCam(ctx, cam, 1);
  ctx.fillStyle = '#c9b48f'; ctx.fillRect(-900, 785, 3700, 900);
  for (let x = -900; x < 2900; x += 170) line(ctx, x, 785, x + (x - 960) * .6, 1500, 3, 'rgba(100,70,30,.13)');
  line(ctx, -900, 785, 2900, 785, 6);
  // door
  rrect(ctx, DOOR - 70, 470, 140, 315, 10); fillStroke(ctx, '#9a6a3c', 6); rrect(ctx, DOOR - 52, 490, 104, 290, 6); fillStroke(ctx, '#bfe0f2', 4);
  circle(ctx, DOOR + 36, 640, 7); fillStroke(ctx, '#f2b52a', 3);
}

// one counter; staff drawn inside the window; o.open 0..1 lifts the shutter, o.label under the desk
function drawCounter(ctx, x, staff, t, o = {}) {
  const top = 400, w = 170;
  rrect(ctx, x - w / 2, top, w, 400, 14); fillStroke(ctx, '#f8f3e8', 6);
  ctx.save(); rrect(ctx, x - 66, top + 40, 132, 150, 10); fillStroke(ctx, '#cfe8f5', 5); ctx.clip();
  if (staff && (o.open == null || o.open > .2)) drawStick(ctx, C(staff, { x, y: top + 330, s: 230, face: o.face || { look: [0, .2], mouth: 'smile' } }));
  const closed = o.open == null ? 0 : 1 - clamp(o.open);
  if (closed > 0) { const h = 150 * closed; ctx.fillStyle = '#9aa3b2'; ctx.fillRect(x - 66, top + 40, 132, h); for (let y = top + 40 + 20; y < top + 40 + h; y += 22) line(ctx, x - 66, y, x + 66, y, 4, 'rgba(34,28,34,.35)'); }
  ctx.restore(); rrect(ctx, x - 66, top + 40, 132, 150, 10); fillStroke(ctx, null, 5);
  if (o.web > 0) { ctx.save(); ctx.globalAlpha = o.web; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 3; const cx = x + 66, cy = top + 40;
    for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 + i / 4 * Math.PI / 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80); ctx.stroke(); }
    for (let r = 24; r <= 80; r += 20) { ctx.beginPath(); for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 + i / 4 * Math.PI / 2; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); } ctx.restore(); }
  rrect(ctx, x - w / 2 - 10, top + 190, w + 20, 24, 6); fillStroke(ctx, '#b88a5a', 5);
  if (o.label) codeChip(ctx, x, top - 34, o.label, o.labelK == null ? 1 : o.labelK, 24, o.labelCol || '#5b6472', '#fff');
}
function drawBench(ctx, k = 1, flash = 0, n = 10) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k);
  rrect(ctx, SEATS[0] - 40, 760, (n - 1) * 68 + 80, 26, 8); fillStroke(ctx, flash > 0 ? `rgb(${lerp(176, 235, flash)},${lerp(122, 80, flash)},${lerp(68, 60, flash)})` : '#b07a44', 5);
  for (const x of [SEATS[0] - 25, SEATS[0] + (n - 1) * 68 + 25]) line(ctx, x, 786, x, 840, 10, '#8a5a2c');
  for (let i = 0; i < n; i++) { ttext(ctx, String(i + 1), SEATS[0] + i * 68, 812, 20, 'rgba(34,28,34,.45)'); }
  ctx.restore();
}
// a customer: a small round head with a number badge; o.x/o.y head centre, o.mood, o.alpha, o.glow
function drawCustomer(ctx, x, y, num, o = {}) {
  const a = o.alpha == null ? 1 : o.alpha; if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); const s = o.s || 1; ctx.scale(s, s);
  if (o.glow > 0) { circle(ctx, 0, 0, 46); ctx.fillStyle = `rgba(255,210,58,${.6 * o.glow})`; ctx.fill(); }
  line(ctx, 0, 26, 0, 58, 8); circle(ctx, 0, 0, 27); fillStroke(ctx, '#fff', 5);
  const sad = o.mood === 'sad';
  circle(ctx, -9, -4, 4); circle(ctx, 9, -4, 4); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); if (sad) ctx.arc(0, 15, 8, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(0, 6, 8, Math.PI * .15, Math.PI * .85); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, -22, 38, 44, 32, 9); fillStroke(ctx, o.col || '#5b6472', 3); ttext(ctx, String(num), 0, 55, 24, '#fff');
  ctx.restore();
}
