// ---------- office props: reception desk (the proxy), the transaction book, account jars, a database, order rows ----------
const DESK_B = 560, DESK_A = 1130, KHACH = { cols: PAL.green, belt: false, hat: 'none' };
const BEAN2 = { cols: PAL.purple, hat: 'cap', hatCol: '#5b3a8a', belt: false };

function officeBG(ctx, cam, t) {
  applyCam(ctx, cam, .7);
  ctx.fillStyle = '#e7efe6'; ctx.fillRect(-900, -600, 3800, 2100);
  for (let x = -700; x < 2800; x += 260) { rrect(ctx, x, 60, 150, 110, 10); ctx.fillStyle = 'rgba(70,110,80,.07)'; ctx.fill(); }
  applyCam(ctx, cam, 1);
  ctx.fillStyle = '#c3b59c'; ctx.fillRect(-900, 785, 3700, 900);
  for (let x = -900; x < 2900; x += 170) line(ctx, x, 785, x + (x - 960) * .6, 1500, 3, 'rgba(90,70,40,.13)');
  line(ctx, -900, 785, 2900, 785, 6);
}
// a desk in front of a standing character; sign above
function drawDesk(ctx, x, sign, col) {
  rrect(ctx, x - 170, 770, 340, 34, 10); fillStroke(ctx, '#b88a5a', 6);
  rrect(ctx, x - 150, 804, 300, 110, 10); fillStroke(ctx, '#d4a874', 6);
  if (sign) codeChip(ctx, x, 290, sign, 1, 32, col || '#5b6472', '#fff');
}
// the transaction book on the reception desk; open 0..1, stamp: 'BEGIN' | 'COMMIT' | 'ROLLBACK' | null
function drawBook(ctx, x, y, open, stamp, sk = 1) {
  ctx.save(); ctx.translate(x, y);
  const o = clamp(open);
  if (o < .5) { rrect(ctx, -60, -40, 120, 80, 8); fillStroke(ctx, '#7a4bc4', 5); ttext(ctx, 'SỔ GD', 0, 2, 26, '#fff'); }
  else { rrect(ctx, -120, -45, 120, 90, 8); fillStroke(ctx, '#fff', 5); rrect(ctx, 0, -45, 120, 90, 8); fillStroke(ctx, '#fff', 5);
    for (let i = 0; i < 3; i++) { line(ctx, -100, -20 + i * 22, -20, -20 + i * 22, 5, '#c9ced8'); line(ctx, 20, -20 + i * 22, 100, -20 + i * 22, 5, '#c9ced8'); } }
  if (stamp && sk > 0) {
    const col = stamp === 'ROLLBACK' ? '#e0392f' : stamp === 'COMMIT' ? '#3fa35b' : '#2f63c9';
    ctx.save(); ctx.translate(0, -300); ctx.rotate(-.06); ctx.scale(sk, sk); rrect(ctx, -130, -36, 260, 72, 14); fillStroke(ctx, col, 7); ttext(ctx, stamp, 0, 2, 40, '#fff'); ctx.restore();
  }
  ctx.restore();
}
function drawJar(ctx, x, label, n, flash = 0) {
  rrect(ctx, x - 80, 520, 160, 260, 26); fillStroke(ctx, 'rgba(220,240,250,.85)', 6);
  if (flash > 0) { rrect(ctx, x - 80, 520, 160, 260, 26); ctx.fillStyle = `rgba(235,70,60,${.35 * flash})`; ctx.fill(); }
  for (let i = 0; i < n; i++) coin(ctx, x - 30 + (i % 3) * 30, 750 - Math.floor(i / 3) * 34, 1);
  codeChip(ctx, x, 480, label, 1, 30, '#5b6472', '#fff');
}
function coin(ctx, x, y, s = 1) { circle(ctx, x, y, 22 * s); fillStroke(ctx, '#f2b52a', 5); ttext(ctx, '$', x, y + 1, 26 * s, '#a86b00'); }
function envelope(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); rrect(ctx, -50, -34, 100, 68, 8); fillStroke(ctx, '#fff', 5);
  ctx.beginPath(); ctx.moveTo(-50, -34); ctx.lineTo(0, 6); ctx.lineTo(50, -34); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
}
function drawDB(ctx, x, y, rows) {
  const w = 220, h = 300;
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-w / 2, h / 2); ctx.ellipse(0, h / 2, w / 2, 34, 0, Math.PI, 0, true); ctx.lineTo(w / 2, -h / 2); fillStroke(ctx, '#9fb3d1', 6);
  ellipse(ctx, 0, -h / 2, w / 2, 34); fillStroke(ctx, '#c7d6ec', 6);
  rows.forEach((r, i) => { if (r) { rrect(ctx, -80, -80 + i * 70, 160, 54, 10); fillStroke(ctx, r.col || '#fff', 4); ttext(ctx, r.label, 0, -53 + i * 70, 26, INK); } });
  ttext(ctx, 'database', 0, -h / 2 - 70, 30, '#5b6472'); ctx.restore();
}
function rowCard(ctx, x, y, label, col = '#fff', k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); rrect(ctx, -80, -27, 160, 54, 10); fillStroke(ctx, col, 4); ttext(ctx, label, 0, 0, 26, INK); ctx.restore();
}
// dashed travelling path through points, drawn up to fraction k
function routeLine(ctx, pts, k, col = '#2f63c9', dash = true) {
  if (k <= 0) return; const segs = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
  let left = total * clamp(k); ctx.save(); ctx.beginPath(); ctx.moveTo(...pts[0]); let end = pts[0], ang = 0;
  for (let i = 1; i < pts.length && left > 0; i++) { const f = Math.min(1, left / segs[i - 1]); end = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); ctx.lineTo(...end); left -= segs[i - 1]; }
  if (dash) ctx.setLineDash([22, 16]); ctx.lineWidth = 9; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
  if (k >= 1) { ctx.translate(...end); ctx.rotate(ang); path(ctx, [[10, 0], [-22, -18], [-22, 18]]); fillStroke(ctx, col, 4); }
  ctx.restore();
}
// circular arrow above someone's head: calling themselves
function loopArrow(ctx, x, y, k, col = '#e0392f') {
  if (k <= 0) return; ctx.save(); ctx.beginPath(); const a0 = Math.PI * .8, a1 = a0 + Math.PI * 1.55 * clamp(k);
  ctx.arc(x, y, 70, a0, a1); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = col; ctx.stroke();
  if (k >= 1) { ctx.translate(x + Math.cos(a1) * 70, y + Math.sin(a1) * 70); ctx.rotate(a1 + Math.PI / 2); path(ctx, [[12, 0], [-18, -18], [-18, 18]]); fillStroke(ctx, col, 4); }
  ctx.restore();
}
