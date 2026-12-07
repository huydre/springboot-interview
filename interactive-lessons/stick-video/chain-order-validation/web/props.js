// ---------- chain props: three check gates in a row, an order slip, a basket and a magnifier ----------
const KHACH = { cols: PAL.green, belt: false, hat: 'none' };
const GATES = [{ x: 720, name: '1. kiểm khách', col: '#2f63c9' }, { x: 1130, name: '2. hạn mức', col: '#e0782a' }, { x: 1540, name: '3. kiểm món', col: '#3fa35b' }];
// state: 0 closed, 1 open (passed), -1 stopped here, 'off' never reached (greyed)
function gate(ctx, g, state = 0, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(g.x, 785); ctx.scale(k, k);
  const off = state === 'off';
  ctx.globalAlpha = off ? .35 : 1;
  for (const s of [-1, 1]) { rrect(ctx, s * 95 - 16, -250, 32, 250, 8); fillStroke(ctx, '#8d97a8', 5); }
  const up = state === 1 ? 1 : 0, col = state === -1 ? '#e0392f' : state === 1 ? '#3fa35b' : '#ffd23a';
  ctx.save(); ctx.translate(-79, -120); ctx.rotate(-up * 1.35); rrect(ctx, 0, -12, 158, 24, 10); fillStroke(ctx, col, 5); ctx.restore();
  ctx.restore();
  codeChip(ctx, g.x, 480, g.name, k * (off ? .9 : 1), 28, off ? '#9aa3b2' : g.col, '#fff');
}
function slip(ctx, x, y, cust, k = 1, warn = 0) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -90, -62, 180, 124, 10); fillStroke(ctx, '#fff', 5);
  ttext(ctx, 'ĐƠN', 0, -34, 28, INK);
  if (warn > 0) { rrect(ctx, -78, -8, 156, 40, 8); ctx.fillStyle = `rgba(224,57,47,${.35 * warn})`; ctx.fill(); }
  ttext(ctx, 'khách: ' + (cust || '___'), 0, 12, 22, cust ? '#2e8a4a' : '#c62f28');
  line(ctx, -60, 42, 60, 42, 4, '#c9ced8'); ctx.restore();
}
function basket(ctx, x, y, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  circle(ctx, -36, -36, 22); fillStroke(ctx, '#e0392f', 4); circle(ctx, 6, -44, 20); fillStroke(ctx, '#ffd23a', 4); circle(ctx, 40, -34, 20); fillStroke(ctx, '#3fa35b', 4);
  path(ctx, [[-90, -20], [90, -20], [70, 50], [-70, 50]]); fillStroke(ctx, '#c58a4a', 6);
  for (let i = -2; i <= 2; i++) line(ctx, i * 30, -14, i * 26, 44, 4, '#8a5a2a');
  ctx.restore();
}
function magnifier(ctx, x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  line(ctx, 28, 28, 70, 70, 14); circle(ctx, 0, 0, 40); fillStroke(ctx, 'rgba(200,230,255,.7)', 8); ctx.restore();
}
