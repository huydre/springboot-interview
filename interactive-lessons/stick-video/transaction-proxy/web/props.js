// ---------- transaction props: the transaction book and account jars (office set in engine/office.js) ----------
const DESK_B = 560, DESK_A = 1130, KHACH = { cols: PAL.green, belt: false, hat: 'none' };
const BEAN2 = { cols: PAL.purple, hat: 'cap', hatCol: '#5b3a8a', belt: false };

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
