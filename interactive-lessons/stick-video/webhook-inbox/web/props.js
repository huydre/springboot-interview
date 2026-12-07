// ---------- webhook props: the payment gateway courier, event envelopes, a handover book ----------
const GW = { cols: PAL.green, belt: false, hat: 'none' };
const CHI = { cols: PAL.purple, hat: 'cap', hatCol: '#5b3a8a', belt: false };
function evtEnv(ctx, x, y, label, k = 1, col = '#fff') {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -70, -46, 140, 92, 8); fillStroke(ctx, col, 5);
  ctx.beginPath(); ctx.moveTo(-70, -46); ctx.lineTo(0, 0); ctx.lineTo(70, -46); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ttext(ctx, label, 0, 26, 24, INK); ctx.restore();
}
function book(ctx, x, y, lines, k = 1, title = 'sổ bàn giao') {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -200, -130, 400, 260, 14); fillStroke(ctx, '#fffaf0', 6); line(ctx, 0, -130, 0, 130, 4, '#c9ced8');
  ttext(ctx, title, -100, -96, 24, '#7b4b2a');
  lines.forEach((l, i) => ttext(ctx, l, -180, -50 + i * 44, 26, INK, null, 0, 'left'));
  ctx.restore();
}
