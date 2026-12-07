// ---------- booking props: the seat board, a cinema chair, tickets with hold codes, a timer ----------
const CHI = { cols: PAL.green, belt: false, hat: 'none' };
// board for one showing: seat A1 slot shows names written on it; struck = names crossed out
function seatBoard(ctx, x, y, names = [], struck = [], k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -260, -170, 520, 340, 18); fillStroke(ctx, '#2b2f3a', 7);
  ttext(ctx, 'Suất tối', 0, -128, 32, '#ffd23a');
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { const sx = -200 + c * 100, sy = -60 + r * 90; rrect(ctx, sx - 38, sy - 30, 76, 60, 10); fillStroke(ctx, r === 0 && c === 0 ? '#ffd23a' : '#4a5163', 4); }
  ttext(ctx, 'A1', -200, -58, 26, INK);
  names.forEach((n, i) => { const nx = -40 + i * 130; ttext(ctx, n, nx, 110, 36, i === names.length - 1 ? '#fff' : '#c9ced8', null, 0, 'left'); if (struck.includes(i)) line(ctx, nx - 6, 110, nx + ctx.measureText(n).width + 6, 110, 6, '#e0392f'); });
  if (names.length) ttext(ctx, 'A1:', -150, 110, 36, '#ffd23a');
  ctx.restore();
}
function chair(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -90, -190, 180, 170, 30); fillStroke(ctx, '#d6453b', 7); rrect(ctx, -110, -40, 220, 70, 20); fillStroke(ctx, '#b8352d', 7);
  line(ctx, -80, 30, -80, 110, 10); line(ctx, 80, 30, 80, 110, 10); ttext(ctx, 'A1', 0, -110, 40, '#fff'); ctx.restore();
}
function stub(ctx, x, y, label, col = '#ffd23a', k = 1, rot = 0) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  ctx.font = `800 34px ${FONT}`; const w = Math.max(160, ctx.measureText(label).width + 100);
  rrect(ctx, -w / 2, -44, w, 88, 10); fillStroke(ctx, col, 5); line(ctx, -w / 2 + 40, -44, -w / 2 + 40, 44, 3, 'rgba(0,0,0,.3)');
  ttext(ctx, label, 20, 2, 34, INK); ctx.restore();
}
function timer(ctx, x, y, frac, label, red = 0) {
  ctx.save(); ctx.translate(x, y); circle(ctx, 0, 0, 90); fillStroke(ctx, red ? '#f2a39d' : '#fff', 7);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 74, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(frac)); ctx.closePath(); ctx.fillStyle = red ? '#e0392f' : '#8fb3d9'; ctx.fill();
  ctx.restore(); ttext(ctx, label, x, y + 130, 32, INK);
}
