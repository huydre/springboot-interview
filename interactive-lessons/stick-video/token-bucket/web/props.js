// ---------- token bucket props: a bucket of tickets, a server box, request envelopes ----------
const KHACH2 = { cols: PAL.green, belt: false, hat: 'none' };
function ticket(ctx, x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rrect(ctx, -34, -20, 68, 40, 6); fillStroke(ctx, '#ffd23a', 4); line(ctx, -14, -20, -14, 20, 3, '#b8901a'); ttext(ctx, 'vé', 10, 1, 20, INK); ctx.restore();
}
// bucket at (x, y = rim centre); n tickets inside out of cap
function bucket(ctx, x, y, n, cap = 5, label = '', s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  path(ctx, [[-120, 0], [120, 0], [95, 230], [-95, 230]]); fillStroke(ctx, '#8fb3d9', 7);
  for (let i = 0; i < n; i++) ticket(ctx, -60 + (i % 3) * 60, 200 - Math.floor(i / 3) * 46, 1, (i % 2 ? .08 : -.08));
  ellipse(ctx, 0, 0, 120, 22); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
  ttext(ctx, `${n}/${cap}`, 0, 290, 34, INK);
  if (label) codeChip(ctx, 0, -70, label, 1, 28, '#5b6472', '#fff');
  ctx.restore();
}
function server(ctx, x, y, hot = 0, label = 'máy chủ') {
  ctx.save(); ctx.translate(x, y);
  rrect(ctx, -110, -170, 220, 340, 16); fillStroke(ctx, hot > .5 ? '#f2a39d' : '#cfd6e2', 7);
  for (let i = 0; i < 4; i++) { rrect(ctx, -80, -140 + i * 76, 160, 50, 8); fillStroke(ctx, '#fff', 5); circle(ctx, 50, -115 + i * 76, 9); fillStroke(ctx, hot > .5 ? '#e0392f' : '#3fa35b', 3); }
  ctx.restore(); codeChip(ctx, x, y - 220, label, 1, 28, '#5b6472', '#fff');
  if (hot > 0) for (let i = 0; i < 3; i++) { const p = (hot * 3 + i / 3) % 1; ctx.globalAlpha = 1 - p; circle(ctx, x + 150 + i * 30, y - 120 - p * 120, 24 + p * 20); fillStroke(ctx, '#9aa3b2', 4); ctx.globalAlpha = 1; }
}
