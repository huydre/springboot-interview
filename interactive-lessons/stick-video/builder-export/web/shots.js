// ---------- shot list: a POST without Content-Type is rejected; a Builder checks the slip at build() ----------
// Output from lesson patterns-creational (JDK 21 run): build() throws IllegalStateException: POST needs Content-Type;
// filled in, it prints POST https://api.x.com/exports {Content-Type=application/json} timeout=5s.
const SHOTS = [];
const officeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const paperCam = (ctx, t, col) => { paperBG(ctx, col); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1); };
const k_ = (t, t0) => t > t0 ? pop(t, t0) : 0;
const press = (t, t0) => t > t0 && t < t0 + .25 ? 1 : 0;

// 1. An wires the export button; Binh presses it; the API refuses
SHOTS.push({ start: 0, end: 6.0, tr: 'cut', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const send = A(1, 1) + .1, back = send + .7;
  drawStick(ctx, C(AN, { x: 300, y: 935, s: 400, arms: t < A(1, 0) ? { L: [.3, -.1], R: [1.6, .3] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, 0], mouth: 'smile' } }));
  exportButton(ctx, 640, 700, press(t, A(1, 1)), k_(t, A(0, 3)));
  drawStick(ctx, C(BINH, { x: 880, y: 935, s: 400, flip: -1, arms: t > A(1, 0) && t < A(1, 3) ? { L: [1.7, .3], R: [.3, -.1] } : { L: [.3, -.1], R: [.3, -.1] }, face: t > A(1, 7) ? { eyes: 'wide', mouth: 'o', look: [.6, 0] } : { look: [-.6, .3], mouth: 'smile' } }));
  apiBox(ctx, 1560, 620);
  if (t > send && t < back) { const p = (t - send) / .7; envelope(ctx, lerp(700, 1440, p), 560 - Math.sin(p * Math.PI) * 160, .8); }
  if (t > back) { envelope(ctx, 1380, 600, .8); drawCross(ctx, 1380, 600, 44, pop(t, back)); }
  codeChip(ctx, 1560, 220, 'từ chối', k_(t, A(1, 7)), 36, '#c62f28', '#fff');
} });

// 2. the URL is there; the slip says POST but the content type line is missing; that is this API's own rule
SHOTS.push({ start: 6.0, end: 16.0, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#fbe3dc');
  slip(ctx, 820, 470, 'yêu cầu gửi đi', [
    { k: 'URL', v: 'https://api.x.com/exports', state: 'ok', show: k_(t, A(2, 1)) },
    { k: 'method', v: 'POST', state: 'ok', show: k_(t, A(3, 4)) },
    { k: 'Content-Type', v: '', state: 'missing', show: k_(t, A(3, 7)) },
  ], 1, 900);
  drawCheck(ctx, 1320, 362, 32, k_(t, A(2, 2)));
  codeChip(ctx, 1560, 760, 'hợp đồng của API này', k_(t, A(4, 2)), 36, '#221c22', '#fff');
  codeChip(ctx, 1560, 850, 'không phải luật chung HTTP', k_(t, A(4, 7)), 30, '#5b6472', '#fff');
  drawStick(ctx, C(BINH, { x: 300, y: 1010, s: 330, arms: { L: [.3, -.1], R: [.3, -.1] }, face: t < A(3, 0) ? { look: [.5, -.4], mouth: 'flat' } : { look: [.6, -.4], mouth: 'o' } }));
} });

// 3. an order slip: one box per option
SHOTS.push({ start: 16.0, end: 23.0, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#f6ead8');
  slip(ctx, 960, 470, 'phiếu gọi món', [
    { k: 'method', v: t > A(6, 2) ? 'POST' : '', show: k_(t, A(5, 7)) },
    { k: 'header', v: t > A(6, 4) ? 'Content-Type' : '', show: k_(t, A(5, 7) + .15) },
    { k: 'timeout', v: t > A(6, 10) ? '5 giây' : '', show: k_(t, A(5, 7) + .3) },
  ], k_(t, A(5, 1)));
  drawStick(ctx, C(BINH, { x: 260, y: 1010, s: 330, arms: t < A(6, 0) ? { L: [.3, -.1], R: [1.6, .2] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, -.3], mouth: 'smile' } }));
  drawStick(ctx, C(AN, { x: 1660, y: 1010, s: 330, flip: -1, arms: t > A(6, 0) ? { L: [1.9, .2], R: [.3, -.1] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, -.3], mouth: 'smile' } }));
} });

// 4. build() refuses a slip missing a required line; filled in, it builds the request
SHOTS.push({ start: 23.0, end: 29.6, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  const filled = t > A(8, 0);
  slip(ctx, 700, 400, 'HttpRequest.Builder', [
    { k: 'method', v: 'POST' }, { k: 'header', v: filled ? 'Content-Type' : '', state: filled ? 'ok' : 'missing' }, { k: 'timeout', v: '5' },
  ], 1, 780);
  buildButton(ctx, 1450, 330, press(t, A(7, 1)) || press(t, A(8, 3)));
  if (!filled) { drawCross(ctx, 1450, 480, 44, k_(t, A(7, 8))); codeChip(ctx, 960, 820, 'IllegalStateException: POST needs Content-Type', k_(t, A(7, 8)), 36, '#c62f28', '#fff'); }
  else { drawCheck(ctx, 1450, 480, 40, k_(t, A(8, 7))); codeChip(ctx, 960, 820, 'POST https://api.x.com/exports {Content-Type=application/json} timeout=5s', k_(t, A(8, 7)), 30, '#2e8a4a', '#fff'); }
} });

// 5. the name
SHOTS.push({ start: 29.6, end: 33.2, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#e6f0fb');
  const k = k_(t, A(9, 2));
  if (k > 0) { ctx.save(); ctx.translate(960, 220); ctx.rotate(-.04); ctx.scale(k, k); ctx.font = `800 96px ${FONT}`; const w = ctx.measureText('Builder').width + 110; rrect(ctx, -w / 2, -80, w, 160, 24); fillStroke(ctx, '#2f63c9', 10); ttext(ctx, 'Builder', 0, 4, 96, '#fff'); ctx.restore(); }
  codeChip(ctx, 960, 460, 'gom lựa chọn từng bước', k_(t, A(9, 4)), 44, '#221c22', '#fff');
  codeChip(ctx, 960, 590, 'kiểm tra ở build()', k_(t, A(9, 8)), 44);
  drawStick(ctx, C(AN, { x: 330, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });

// 6. the code
SHOTS.push({ start: 33.2, end: 37.0, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 300, 'new HttpRequest.Builder(uri)', k_(t, A(10, 5)), 44, '#221c22', '#fff');
  codeChip(ctx, 960, 420, '.method("POST").header("Content-Type", ...)', k_(t, A(10, 7)), 38, '#221c22', '#fff');
  codeChip(ctx, 960, 540, '.timeout(5).build()', k_(t, A(10, 9)), 44);
  drawStick(ctx, C(AN, { x: 600, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1320, y: 1010, s: 330, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });
