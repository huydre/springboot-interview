// ---------- bank vault props: two account safes with padlocks, the wait-for arrows, coins, a status panel ----------
const SAFE1 = 760, SAFE2 = 1160;
const HOLD = { An: '#2f63c9', 'Bình': '#e0782a' };

function vaultBG(ctx, cam, t) {
  applyCam(ctx, cam, .7);
  ctx.fillStyle = '#e9e4f2'; ctx.fillRect(-900, -600, 3800, 2100);
  for (let y = -280; y < 780; y += 120) for (let x = -700 + ((y / 120) % 2) * 90; x < 2700; x += 180) { rrect(ctx, x, y, 170, 110, 8); ctx.fillStyle = 'rgba(90,70,130,.05)'; ctx.fill(); }
  applyCam(ctx, cam, 1);
  ctx.fillStyle = '#b9aec9'; ctx.fillRect(-900, 785, 3700, 900);
  for (let x = -900; x < 2900; x += 170) line(ctx, x, 785, x + (x - 960) * .6, 1500, 3, 'rgba(60,40,90,.13)');
  line(ctx, -900, 785, 2900, 785, 6);
}

// o.holder: 'An' | 'Bình' | null; o.lockK: 0..1 snap; o.flash: 0..1 red pulse; o.web: 0..1 cobweb
function drawSafe(ctx, x, label, o = {}) {
  const top = 430, bot = 800, w = 300;
  rrect(ctx, x - w / 2, top, w, bot - top, 22); fillStroke(ctx, '#8f9bb3', 7);
  rrect(ctx, x - w / 2 + 24, top + 70, w - 48, bot - top - 100, 14); fillStroke(ctx, '#a9b4c9', 5);
  circle(ctx, x - 30, top + 210, 42); fillStroke(ctx, '#d7dde8', 5);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(ctx, x - 30 + Math.cos(a) * 30, top + 210 + Math.sin(a) * 30, x - 30 + Math.cos(a) * 38, top + 210 + Math.sin(a) * 38, 4); }
  line(ctx, x - 30, top + 210, x - 30, top + 180, 6);
  rrect(ctx, x - 80, top - 62, 160, 70, 14); fillStroke(ctx, '#ffffff', 6); ttext(ctx, label, x, top - 26, 40, INK);
  if (o.flash > 0) { rrect(ctx, x - w / 2, top, w, bot - top, 22); ctx.fillStyle = `rgba(235,70,60,${.35 * o.flash})`; ctx.fill(); }
  if (o.web > 0) { // cobweb in the top corner: nobody has touched this for a while
    ctx.save(); ctx.globalAlpha = o.web; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
    const cx = x + w / 2 - 6, cy = top + 6;
    for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 + i / 4 * Math.PI / 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); ctx.stroke(); }
    for (let r = 30; r <= 110; r += 26) { ctx.beginPath(); for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 + i / 4 * Math.PI / 2; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
    ctx.restore();
  }
  if (o.holder && o.lockK > 0) {
    drawLock(ctx, x + 78, top + 205, .95 * backOut(clamp(o.lockK)), 0);
    nameTag(ctx, x + 78, top + 300, o.holder, HOLD[o.holder], backOut(clamp(o.lockK)));
  } else if (o.openLock > 0) drawLock(ctx, x + 78, top + 205, .95 * o.openLock, 1);
}
function coin(ctx, x, y, s = 1) { circle(ctx, x, y, 22 * s); fillStroke(ctx, '#f2b52a', 5); ttext(ctx, '$', x, y + 1, 26 * s, '#a86b00'); }
function coinsFly(ctx, t, t0, from, to, n = 4) {
  for (let i = 0; i < n; i++) {
    const p = clamp((t - t0 - i * .09) / .55); if (p <= 0 || p >= 1) continue;
    const e = ease(p); coin(ctx, lerp(from, to, e), 520 - Math.sin(e * Math.PI) * 220, 1);
  }
}
// curved arrow from (x0,y0) to (x1,y1) bulging upward by h, drawn up to fraction k
function waitArrow(ctx, x0, y0, x1, y1, h, k, col = '#e0392f', label) {
  if (k <= 0) return;
  const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - h, n = 30, m = Math.max(2, Math.round(n * clamp(k)));
  const pt = u => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1];
  ctx.save(); ctx.beginPath(); for (let i = 0; i <= m; i++) { const [px, py] = pt(i / n); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = col; ctx.stroke();
  if (k >= 1) { const [ax, ay] = pt(1), [bx, by] = pt(.93); const a = Math.atan2(ay - by, ax - bx); ctx.translate(ax, ay); ctx.rotate(a); path(ctx, [[8, 0], [-26, -20], [-26, 20]]); fillStroke(ctx, col, 5); }
  ctx.restore();
  if (label && k >= 1) { const [lx, ly] = pt(.5); codeChip(ctx, lx, ly - 4, label, 1, 28, col, '#fff'); }
}
function panel(ctx, x, y, w, title, value, col, k) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -w / 2, -110, w, 220, 24); fillStroke(ctx, '#ffffff', 6);
  ttext(ctx, title, 0, -60, 34, '#7a8190'); ttext(ctx, value, 0, 30, 70, col); ctx.restore();
}
