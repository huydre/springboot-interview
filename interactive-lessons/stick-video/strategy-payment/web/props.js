// ---------- strategy props: a parcel, the long if/else fee() scroll, strategy cards, an invoice, coffee cups ----------
const FEES = [
  { name: 'STANDARD', f: '15000', col: '#3f7fd9' },
  { name: 'EXPRESS', f: '30000 + w×10', col: '#e0782a' },
  { name: 'PICKUP', f: '0', col: '#3fa35b' },
  { name: 'SAME_DAY', f: '50000 + w×20', col: '#7a4bc4' },
];
function parcel(ctx, x, y, label, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -90, -70, 180, 140, 10); fillStroke(ctx, '#d9a86a', 6);
  line(ctx, 0, -70, 0, 70, 6, '#a8743a'); rrect(ctx, -60, -26, 120, 52, 8); fillStroke(ctx, '#fff', 4);
  ttext(ctx, label, 0, 0, 30, INK); ctx.restore();
}
// the old fee(): one long chain of branches; hi = index of a highlighted branch, warn = index flashing red
function feeScroll(ctx, x, y, n, hi = -1, warn = -1, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const rows = ['long fee(type, w) {', ...FEES.slice(0, n).map((f, i) => `${i ? 'else if' : 'if'} (${f.name}) return ${f.f};`), '}'];
  const h = rows.length * 52 + 40;
  rrect(ctx, -360, -h / 2, 720, h, 16); fillStroke(ctx, '#fffaf0', 6);
  rows.forEach((r, i) => {
    const yy = -h / 2 + 46 + i * 52, j = i - 1;
    if (hi >= 0 && j === hi) { rrect(ctx, -345, yy - 22, 690, 44, 8); ctx.fillStyle = 'rgba(255,210,58,.55)'; ctx.fill(); }
    if (warn >= 0 && j === warn) { rrect(ctx, -345, yy - 22, 690, 44, 8); ctx.fillStyle = 'rgba(224,57,47,.35)'; ctx.fill(); }
    ttext(ctx, r, -330 + (i && i < rows.length - 1 ? 30 : 0), yy, 26, INK, null, 0, 'left');
  });
  ctx.restore();
}
// one strategy card: name on top, its formula below; same shape for every card
function feeCard(ctx, x, y, fee, k = 1, glow = 0) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (glow > 0) { rrect(ctx, -132, -102, 264, 204, 26); ctx.fillStyle = `rgba(255,210,58,${.8 * glow})`; ctx.fill(); }
  rrect(ctx, -115, -85, 230, 170, 18); fillStroke(ctx, '#fff', 6);
  rrect(ctx, -115, -85, 230, 56, 18); fillStroke(ctx, fee.col, 6);
  ttext(ctx, fee.name, 0, -56, 28, '#fff'); ttext(ctx, fee.f, 0, 4, 26, INK); ttext(ctx, 'fee(w)', 0, 50, 22, '#7b8494');
  ctx.restore();
}
function invoice(ctx, x, y, lines, total, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -170, -120, 340, 240, 12); fillStroke(ctx, '#fff', 6);
  lines.forEach((l, i) => ttext(ctx, l, 0, -70 + i * 44, 26, '#5b6472'));
  line(ctx, -140, 40, 140, 40, 4, '#c9ced8'); ttext(ctx, total, 0, 82, 44, '#2e8a4a'); ctx.restore();
}
function cup(ctx, x, y, col, label, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  path(ctx, [[-60, -70], [60, -70], [44, 70], [-44, 70]]); fillStroke(ctx, col, 6);
  ellipse(ctx, 0, -70, 60, 16); fillStroke(ctx, '#6b3f22', 5); ttext(ctx, label, 0, 110, 26, INK); ctx.restore();
}
