// ---------- service hall props: the customer's phone page, two service booths, carried items, the time bar ----------
const PHONE = { x: 420, y: 500 }, BOOTH1 = 1150, BOOTH2 = 1610, HOME_A = 720;
const KHACH = { cols: PAL.green, belt: false, hat: 'none' };

function hallBG(ctx, cam, t) {
  applyCam(ctx, cam, .7);
  ctx.fillStyle = '#e3eef0'; ctx.fillRect(-900, -600, 3800, 2100);
  for (let x = -600; x < 2800; x += 240) { ctx.fillStyle = 'rgba(70,110,120,.06)'; ctx.fillRect(x, -600, 120, 1385); }
  applyCam(ctx, cam, 1);
  ctx.fillStyle = '#c7b49a'; ctx.fillRect(-900, 785, 3700, 900);
  for (let x = -900; x < 2900; x += 170) line(ctx, x, 785, x + (x - 960) * .6, 1500, 3, 'rgba(90,70,40,.14)');
  line(ctx, -900, 785, 2900, 785, 6);
}

// ID card standing for the customer profile
function drawProfileCard(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -58, -40, 116, 80, 10); fillStroke(ctx, '#ffffff', 5);
  circle(ctx, -28, -6, 17); fillStroke(ctx, '#6fa8f5', 4);
  line(ctx, 0, -14, 40, -14, 7, '#9aa3b2'); line(ctx, 0, 4, 32, 4, 7, '#c9ced8'); line(ctx, -40, 24, 40, 24, 7, '#c9ced8');
  ctx.restore();
}
// parcel standing for the recent orders
function drawOrderBox(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -55, -45, 110, 90, 8); fillStroke(ctx, '#e0a35e', 5);
  line(ctx, 0, -45, 0, 45, 10, '#c4803a'); rrect(ctx, -55, -45, 110, 90, 8); fillStroke(ctx, null, 5);
  ttext(ctx, 'ĐƠN', 0, 20, 24, '#fff'); ctx.restore();
}

// booth with a sign, a window and a clerk; o.hang shows a stuck spinner, o.closed pulls the shutter down
function drawBooth(ctx, x, name, ms, t, o = {}) {
  const top = 330, w = 330;
  rrect(ctx, x - w / 2, top, w, 470, 16); fillStroke(ctx, '#f7f1e6', 6);
  rrect(ctx, x - w / 2 + 6, top - 76, w - 12, 68, 14); fillStroke(ctx, o.col || '#2f63c9', 6);
  ttext(ctx, name, x, top - 42, 32, '#fff');
  // window with the clerk
  ctx.save(); rrect(ctx, x - 120, top + 50, 240, 200, 12); fillStroke(ctx, '#bfe0f2', 5); ctx.clip();
  drawStick(ctx, { x, y: top + 410, s: 300, cols: ['#8a94a6', '#8a94a6'], belt: false, hat: 'none', face: { eyes: o.hang ? 'half' : 'normal', mouth: o.hang ? 'flat' : 'smile', look: [-.3, .1] } });
  if (o.closed > 0) { const h = 200 * clamp(o.closed); ctx.fillStyle = '#9aa3b2'; ctx.fillRect(x - 120, top + 50, 240, h); for (let y = top + 50 + 22; y < top + 50 + h; y += 26) line(ctx, x - 120, y, x + 120, y, 4, 'rgba(34,28,34,.35)'); }
  ctx.restore(); rrect(ctx, x - 120, top + 50, 240, 200, 12); fillStroke(ctx, null, 5);
  // counter
  rrect(ctx, x - w / 2 - 14, top + 250, w + 28, 30, 8); fillStroke(ctx, '#b88a5a', 5);
  if (ms) nameTag(ctx, x, top + 340, ms, '#5b6472', 1);
  if (o.hang) { // spinner that never finishes
    ctx.save(); ctx.translate(x + 82, top + 92); circle(ctx, 0, 0, 44); fillStroke(ctx, '#fff', 4);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 5; ctx.globalAlpha = .25 + .75 * ((i / 8 + t * .8) % 1); circle(ctx, Math.cos(a) * 26, Math.sin(a) * 26, 7); ctx.fillStyle = '#e0392f'; ctx.fill(); }
    ctx.restore();
  }
}

// the customer's phone: "Tài khoản của tôi" with a profile slot and an orders slot
// st: { k: pop scale, prof: 0..1 filled, ord: 0..1 filled, fail: 0..1 orders could not load, hl1/hl2: highlight, err: 0..1 error page }
function drawPhone(ctx, x, y, st) {
  const k = st.k == null ? 1 : st.k; if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -170, -290, 340, 580, 40); fillStroke(ctx, '#221c22', 6);
  rrect(ctx, -150, -260, 300, 520, 24); fillStroke(ctx, '#ffffff', 0);
  ttext(ctx, 'Tài khoản của tôi', 0, -222, 28, INK);
  const slot = (cy, h, label, fill, hl, done, drawDone, fail) => {
    if (hl > 0) { rrect(ctx, -142, cy - h / 2 - 8, 284, h + 16, 22); ctx.fillStyle = `rgba(255,210,58,${.55 * hl})`; ctx.fill(); }
    rrect(ctx, -130, cy - h / 2, 260, h, 16);
    if (done > 0) { fillStroke(ctx, fill, 4); ctx.save(); ctx.globalAlpha = done; drawDone(cy); ctx.restore(); }
    else if (fail > 0) { fillStroke(ctx, '#eef0f3', 4); ctx.save(); ctx.globalAlpha = fail; ttext(ctx, 'Chưa tải được', 0, cy - 12, 28, '#7a8190'); ttext(ctx, 'đơn hàng', 0, cy + 24, 28, '#7a8190'); ctx.restore(); }
    else { ctx.setLineDash([14, 12]); fillStroke(ctx, '#f6f7f9', 4, '#9aa3b2'); ctx.setLineDash([]); ttext(ctx, label, 0, cy, 28, '#9aa3b2'); }
  };
  slot(-95, 150, 'Thông tin khách', '#e8f1ff', st.hl1 || 0, st.prof || 0, cy => { circle(ctx, -70, cy, 34); fillStroke(ctx, '#6fa8f5', 4); ttext(ctx, 'An Nguyễn', -22, cy - 18, 30, INK, INK, 0, 'left'); ttext(ctx, 'Hạng Vàng', -22, cy + 22, 24, '#7a8190', INK, 0, 'left'); });
  slot(120, 230, 'Đơn hàng', '#fff3e3', st.hl2 || 0, st.ord || 0, cy => { for (let i = 0; i < 3; i++) { const yy = cy - 70 + i * 70; rrect(ctx, -110, yy - 24, 48, 48, 8); fillStroke(ctx, '#e0a35e', 4); line(ctx, -40, yy - 8, 90, yy - 8, 8, '#9aa3b2'); line(ctx, -40, yy + 12, 50, yy + 12, 8, '#c9ced8'); } }, st.fail || 0);
  if (st.err > 0) {
    ctx.save(); ctx.globalAlpha = clamp(st.err); rrect(ctx, -150, -260, 300, 520, 24); ctx.fillStyle = '#fff'; ctx.fill();
    drawCross(ctx, 0, -40, 60, backOut(clamp(st.err))); ttext(ctx, 'Không tải được', 0, 80, 30, '#c62f28'); ttext(ctx, 'trang', 0, 120, 30, '#c62f28'); ctx.restore();
  }
  if (st.ok > 0) drawCheck(ctx, 150, -270, 44, st.ok);
  ctx.restore();
}

// time bar on top: lanes of [from, to, colour] in ms, a growing playhead, and the total
function drawTimeBar(ctx, lanes, now, total, o = {}) {
  const x0 = 620, x1 = 1700, y = o.y || 112, px = (x1 - x0) / 1100, lh = 44;
  const h = lanes.length * (lh + 10) + 30;
  rrect(ctx, x0 - 30, y - h / 2, x1 - x0 + 60, h, 20); fillStroke(ctx, 'rgba(255,255,255,.92)', 5);
  lanes.forEach(([a, b, col, label], i) => {
    const ly = y - h / 2 + 15 + i * (lh + 10); const e = Math.max(a, Math.min(b, now));
    if (e > a) { rrect(ctx, x0 + a * px, ly, (e - a) * px, lh, 10); fillStroke(ctx, col, 4); if (e - a > 120) ttext(ctx, label, x0 + (a + (e - a) / 2) * px, ly + lh / 2 + 1, 28, '#fff'); }
  });
  if (total) {
    const tx = x0 + total.at * px; line(ctx, tx, y - h / 2 + 6, tx, y + h / 2 - 6, 5, total.col);
    codeChip(ctx, tx + 120, y, total.str, total.k, 38, total.col, '#fff');
  }
}
