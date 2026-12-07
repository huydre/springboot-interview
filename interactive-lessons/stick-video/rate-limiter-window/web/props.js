// ---------- rate limiter props: a tally board, a seconds clock chip, a time axis with request marks ----------
const CHI = { cols: PAL.purple, hat: 'cap', hatCol: '#5b3a8a', belt: false };
function tally(ctx, x, y, title, n, cap = 5, flash = 0, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -190, -120, 380, 240, 16); fillStroke(ctx, flash > 0 ? `rgba(242,163,157,${.5 + .5 * flash})` : '#fffaf0', 7);
  ttext(ctx, title, 0, -80, 28, '#5b6472');
  ttext(ctx, `count = ${n}`, 0, -20, 48, INK);
  for (let i = 0; i < cap; i++) { rrect(ctx, -150 + i * 62, 40, 50, 50, 8); fillStroke(ctx, i < n ? '#3fa35b' : '#fff', 5); }
  ctx.restore();
}
function reqEnv(ctx, x, y, k = 1) { envelope(ctx, x, y, .55 * k); }
