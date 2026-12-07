// ---------- builder props: an export button, a server box, the request slip with boxes, a build() button ----------
function exportButton(ctx, x, y, pressed = 0, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -150, -10, 300, 60, 14); fillStroke(ctx, '#8d97a8', 6);
  rrect(ctx, -130, -60 + pressed * 24, 260, 70, 18); fillStroke(ctx, '#2f63c9', 6); ttext(ctx, 'Xuất báo cáo', 0, -24 + pressed * 24, 30, '#fff');
  ctx.restore();
}
function apiBox(ctx, x, y, label = 'API xuất báo cáo') {
  rrect(ctx, x - 120, y - 170, 240, 340, 16); fillStroke(ctx, '#cfd6e2', 7);
  for (let i = 0; i < 4; i++) { rrect(ctx, x - 90, y - 140 + i * 76, 180, 50, 8); fillStroke(ctx, '#fff', 5); }
  codeChip(ctx, x, y - 220, label, 1, 28, '#5b6472', '#fff');
}
// rows: [{ k: 'method', v: 'POST', state: 'ok' | 'missing' | 'empty' | 'plain', show: 0..1 }]
function slip(ctx, x, y, title, rows, k = 1, w = 760) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const h = 110 + rows.length * 86;
  rrect(ctx, -w / 2, -h / 2, w, h, 18); fillStroke(ctx, '#fffaf0', 7);
  ttext(ctx, title, 0, -h / 2 + 46, 34, INK);
  rows.forEach((r, i) => {
    if ((r.show ?? 1) <= 0) return; const yy = -h / 2 + 120 + i * 86;
    ctx.globalAlpha = clamp(r.show ?? 1);
    ttext(ctx, r.k, -w / 2 + 40, yy, 30, '#5b6472', null, 0, 'left');
    const bx = -w / 2 + 300, bw = w - 340;
    rrect(ctx, bx, yy - 30, bw, 60, 10); fillStroke(ctx, r.state === 'missing' ? '#ffd9d6' : '#fff', 5);
    if (r.v) ttext(ctx, r.v, bx + 20, yy, 28, INK, null, 0, 'left');
    if (r.state === 'missing') ttext(ctx, 'thiếu', bx + bw - 70, yy, 28, '#c62f28');
    ctx.globalAlpha = 1;
  });
  ctx.restore();
}
function buildButton(ctx, x, y, pressed = 0, k = 1) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -120, -50 + pressed * 14, 240, 100, 20); fillStroke(ctx, '#ffd23a', 7); ttext(ctx, 'build()', 0, pressed * 14, 40, INK); ctx.restore();
}
