// ---------- warehouse props: wall and floor, milk cartons, shelf, stock board ----------
function warehouseBG(ctx, cam, t) {
  applyCam(ctx, cam, .7);
  ctx.fillStyle = '#f4e6c8'; ctx.fillRect(-900, -600, 3800, 2100);
  for (let y = -280; y < 780; y += 95) line(ctx, -700, y, 2700, y, 3, 'rgba(150,110,60,.16)');
  for (const wx of [330, 1590]) {
    rrect(ctx, wx - 120, 60, 240, 150, 12); fillStroke(ctx, '#bfe6f8', 6);
    ctx.save(); rrect(ctx, wx - 120, 60, 240, 150, 12); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(wx - 60 + t * 4 % 40, 60); ctx.lineTo(wx + 10 + t * 4 % 40, 60); ctx.lineTo(wx - 50 + t * 4 % 40, 210); ctx.lineTo(wx - 120 + t * 4 % 40, 210); ctx.fill(); ctx.restore();
    line(ctx, wx, 60, wx, 210, 5); line(ctx, wx - 120, 135, wx + 120, 135, 5);
  }
  applyCam(ctx, cam, 1);
  ctx.fillStyle = '#d6aa7c'; ctx.fillRect(-900, 785, 3700, 900);
  for (let x = -900; x < 2900; x += 170) line(ctx, x, 785, x + (x - 960) * .6, 1500, 3, 'rgba(110,70,30,.16)');
  line(ctx, -900, 785, 2900, 785, 6);
}

function drawMilk(ctx, x, y, s = 1, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  const w = 62 * s, h = 96 * s;
  const body = () => path(ctx, [[x - w / 2, y], [x - w / 2, y - h * .74], [x - w * .3, y - h], [x + w * .3, y - h], [x + w / 2, y - h * .74], [x + w / 2, y]]);
  body(); fillStroke(ctx, '#ffffff', 5 * s);
  ctx.save(); body(); ctx.clip(); ctx.fillStyle = '#3d86e0'; ctx.fillRect(x - w, y - h * .5, w * 2, h * .28); ctx.fillStyle = 'rgba(30,10,40,.12)'; ctx.fillRect(x + w * .15, y - h, w, h); ctx.restore();
  body(); fillStroke(ctx, null, 5 * s);
  ttext(ctx, 'SỮA', x, y - h * .36, 17 * s, '#fff');
  ctx.restore();
}
// shelf with up to 5 cartons; alphas[i] fades individual cartons
function drawShelf(ctx, x, y, alphas) {
  const w = 470;
  line(ctx, x - w / 2, y, x - w / 2, y - 300, 14, '#8a5a2c'); line(ctx, x + w / 2, y, x + w / 2, y - 300, 14, '#8a5a2c');
  for (const py of [y - 150, y - 300]) { rrect(ctx, x - w / 2 - 14, py - 8, w + 28, 22, 5); fillStroke(ctx, '#b07a44', 5); }
  for (let i = 0; i < 5; i++) drawMilk(ctx, x - 176 + i * 88, y - 158, 1, alphas[i]);
  for (let i = 0; i < 4; i++) { rrect(ctx, x - 190 + i * 100, y - 50, 80, 42, 6); fillStroke(ctx, '#c9935a', 4); }
}
// whiteboard showing the stock count
function drawBoard(ctx, x, y, num, o = {}) {
  const w = 380, h = 250;
  ctx.save(); ctx.translate(x, y); if (o.shake) ctx.translate(...shake(o.t || 0, o.shake, 3));
  rrect(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 18); fillStroke(ctx, '#5b6472', 6);
  rrect(ctx, -w / 2, -h / 2, w, h, 10); fillStroke(ctx, '#ffffff', 4);
  ttext(ctx, 'CÒN', 0, -h / 2 + 36, 34, '#7a8190');
  const sc = o.numScale == null ? 1 : o.numScale;
  ctx.save(); ctx.translate(0, 22); ctx.scale(sc, sc); ttext(ctx, String(num), 0, 0, 150, o.numCol || INK); ctx.restore();
  if (o.scribble > 0) { // marker strokes crossing out the old number
    ctx.save(); ctx.beginPath(); const n = Math.floor(o.scribble * 7);
    for (let i = 0; i <= n; i++) { const yy = -30 + i * 14; i ? ctx.lineTo(i % 2 ? 70 : -70, yy) : ctx.moveTo(-70, yy); }
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(214,60,60,.85)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  }
  if (o.flash > 0) { rrect(ctx, -w / 2, -h / 2, w, h, 10); ctx.fillStyle = `rgba(${o.flashCol || '235,70,60'},${.35 * o.flash})`; ctx.fill(); }
  if (o.lock > 0) drawLock(ctx, w / 2 - 6, -h / 2 + 10, 1.15 * backOut(o.lock), o.open || 0);
  ctx.restore();
}
const boxInHands = flip => (ctx, k, hand) => { if (k !== 'R') return; ctx.save(); ctx.translate(hand[0] - .1, hand[1] + .02); ctx.scale(.0026 * flip, .0026); drawMilk(ctx, 0, 0, 1); ctx.restore(); };
