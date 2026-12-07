// ---------- shot list: order checks as three gates in a fixed order (Chain of Responsibility) ----------
// Results from lesson patterns-behavioral-2 (JDK 21 run): no customer -> 401, 500 calls -> 429, valid -> 200 accepted.
const SHOTS = [];
const officeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const paperCam = (ctx, t, col) => { paperBG(ctx, col); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1); };
const k_ = (t, t0) => t > t0 ? pop(t, t0) : 0;
// an order slip sliding gate to gate: stops = [[time, x], ...]
const slide = (t, stops) => kf(t, stops);
function gatesScene(ctx, t, states, extra) { officeBG(ctx, officeCam(t), t); GATES.forEach((g, i) => gate(ctx, g, states[i])); if (extra) extra(); }

// 1. before: Binh inspects the whole basket, then notices the order has no customer
SHOTS.push({ start: 0, end: 8.0, tr: 'cut', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const DX = 1150, back = A(1, 11);
  const ax = kf(t, [[0, 260], [A(0, 4), 640], [back, 640], [back + .8, 420]]);
  const walking = t < A(0, 4) || t > back && t < back + .8;
  drawStick(ctx, C(AN, { x: ax, y: 935, s: 400, flip: t > back ? -1 : 1, legs: walking ? walkLegs(t) : undefined, arms: { L: [1.5, .1], R: [1.5, .1] }, face: { look: [.6, 0], mouth: 'smile' } }));
  slip(ctx, ax + 110, 640, '', 1, t > A(1, 0) ? .5 + .5 * Math.sin(t * 9) : 0);
  const insp = t > A(0, 8) && t < A(1, 0);
  drawStick(ctx, C(BINH, { x: DX, y: 900, s: 400, flip: -1, arms: insp ? { L: [.3, -.1], R: [1.4, -.4] } : { L: [.3, -.1], R: [.3, -.1] }, face: t > A(1, 0) ? { eyes: 'wide', mouth: 'o', look: [-.6, 0] } : { look: [-.6, .4], mouth: 'smile' } }));
  drawDesk(ctx, DX, 'Bình: kiểm đơn', '#e0782a');
  basket(ctx, DX - 40, 720, 1);
  if (insp) magnifier(ctx, DX - 60 + Math.sin(t * 5) * 40, 650, 1, .3);
  codeChip(ctx, DX, 160, 'soi giỏ trước, thiếu khách mới biết', k_(t, A(1, 6)), 32, '#c62f28', '#fff');
} });

// 2. three gates in a fixed order
SHOTS.push({ start: 8.0, end: 11.5, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  [A(2, 4), A(2, 7), A(2, 10)].forEach((t0, i) => gate(ctx, GATES[i], 0, k_(t, t0)));
  drawStick(ctx, C(AN, { x: 270, y: 935, s: 400, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.2], mouth: 'smile' } }));
} });

// 3. like ticket gates: the first lets you through, then the next
SHOTS.push({ start: 11.5, end: 15.8, tr: 'whip', draw(ctx, lt, t) {
  const p1 = A(3, 7), p2 = A(3, 12);
  gatesScene(ctx, t, [t > p1 ? 1 : 0, t > p2 ? 1 : 0, 0]);
  const keys = [[11.5, 300], [p1 - .3, 560], [p1 + .6, 900], [p2 - .2, 980], [p2 + .6, 1300]];
  walker(ctx, KHACH, t, keys, { s: 360, face: 1 });
} });

// 4. no customer: gate 1 answers 401, gates 2 and 3 never open
SHOTS.push({ start: 15.8, end: 19.9, tr: 'whip', draw(ctx, lt, t) {
  const stop = A(4, 4);
  gatesScene(ctx, t, [t > stop ? -1 : 0, t > A(4, 9) ? 'off' : 0, t > A(4, 9) ? 'off' : 0]);
  slip(ctx, slide(t, [[15.8, 250], [stop, 560]]), 640, '', 1, t > A(4, 0) ? .8 : 0);
  drawCross(ctx, 720, 640, 46, k_(t, stop));
  codeChip(ctx, 720, 330, '401 no customer', k_(t, A(4, 5)), 36, '#c62f28', '#fff');
  codeChip(ctx, 1335, 330, 'không mở', k_(t, A(4, 9)), 32, '#5b6472', '#fff');
} });

// 5. a customer who already called 500 times: gate 1 passes, gate 2 answers 429
SHOTS.push({ start: 19.9, end: 25.0, tr: 'whip', draw(ctx, lt, t) {
  const p1 = A(5, 3), stop = A(5, 11);
  gatesScene(ctx, t, [t > p1 ? 1 : 0, t > stop ? -1 : 0, t > stop + .3 ? 'off' : 0]);
  slip(ctx, slide(t, [[19.9, 250], [p1 - .2, 560], [p1 + .7, 970]]), 640, 'An', 1);
  codeChip(ctx, 1130, 180, '500 lượt / phút', k_(t, A(5, 7)), 34, '#221c22', '#fff');
  drawCheck(ctx, 720, 560, 34, k_(t, p1 + .2));
  drawCross(ctx, 1130, 640, 46, k_(t, stop));
  codeChip(ctx, 1130, 330, '429 too many requests', k_(t, stop + .1), 34, '#c62f28', '#fff');
} });

// 6. a stopped order never reaches the basket check
SHOTS.push({ start: 25.0, end: 28.8, tr: 'whip', draw(ctx, lt, t) {
  gatesScene(ctx, t, [1, -1, 'off']);
  slip(ctx, 970, 640, 'An', 1);
  const g3 = GATES[2].x, away = t > A(6, 1);
  drawStick(ctx, C(BINH, { x: g3 + 190, y: 935, s: 360, flip: -1, arms: away ? { L: [.5, -1.2], R: [.3, -.1] } : { L: [.3, -.1], R: [1.4, -.3] }, face: { eyes: away ? 'happy' : undefined, mouth: 'smile', look: [-.5, 0] } }));
  if (!away) magnifier(ctx, g3 + 70, 600, 1, .3); else magnifier(ctx, g3 + 150, 760, .6, 1.2);
  codeChip(ctx, g3, 330, 'không cần soi giỏ', k_(t, A(6, 9)), 32, '#2e8a4a', '#fff');
} });

// 7. a valid order passes all three: 200; the order of the gates is part of the design
SHOTS.push({ start: 28.8, end: 33.7, tr: 'whip', draw(ctx, lt, t) {
  const ps = [A(7, 3), A(7, 4), A(7, 5) + .2];
  gatesScene(ctx, t, ps.map(p => t > p ? 1 : 0));
  slip(ctx, slide(t, [[28.8, 250], [ps[0], 600], [ps[1], 1000], [ps[2], 1420], [ps[2] + .5, 1760]]), 640, 'An', 1);
  ps.forEach((p, i) => drawCheck(ctx, GATES[i].x, 560, 34, k_(t, p + .15)));
  codeChip(ctx, 1760, 400, '200 accepted', k_(t, A(7, 7)), 34, '#2e8a4a', '#fff');
  codeChip(ctx, 1130, 200, 'thứ tự cố định: khách → hạn mức → món', k_(t, A(7, 10)), 34);
} });

// 8. the name
SHOTS.push({ start: 33.7, end: 38.7, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#fdf1d6');
  const names = ['kiểm khách', 'hạn mức', 'kiểm món'];
  names.forEach((n, i) => { const x = 560 + i * 400; drawCard(ctx, x, 560, 300, 110, GATES[i].col, n, 1, 1, 36); if (i < 2) { line(ctx, x + 160, 560, x + 230, 560, 9); path(ctx, [[x + 245, 560], [x + 222, 543], [x + 222, 577]]); fillStroke(ctx, INK, 4); } });
  const k = k_(t, A(8, 5));
  if (k > 0) { ctx.save(); ctx.translate(960, 230); ctx.rotate(-.04); ctx.scale(k, k); ctx.font = `800 76px ${FONT}`; const w = ctx.measureText('Chain of Responsibility').width + 100; rrect(ctx, -w / 2, -70, w, 140, 24); fillStroke(ctx, '#2f63c9', 10); ttext(ctx, 'Chain of Responsibility', 0, 4, 76, '#fff'); ctx.restore(); }
  codeChip(ctx, 960, 760, 'mỗi cửa: dừng hoặc cho qua', k_(t, A(8, 14)), 40);
} });

// 9. limits: a few fixed checks fit in one short function
SHOTS.push({ start: 38.7, end: 44.0, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 620, 300, 'vài kiểm tra cố định', k_(t, A(9, 1)), 38, '#5b6472', '#fff');
  codeChip(ctx, 620, 400, '→ một hàm if ngắn là đủ', k_(t, A(9, 7)), 38, '#2e8a4a', '#fff');
  codeChip(ctx, 1320, 300, 'tách quá nhiều cửa', k_(t, A(9, 13)), 38, '#5b6472', '#fff');
  codeChip(ctx, 1320, 400, '→ khó lần lỗi', k_(t, A(9, 16)), 38, '#c62f28', '#fff');
  drawStick(ctx, C(AN, { x: 620, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.4, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1320, y: 1010, s: 330, flip: -1, arms: { L: [.3, -.1], R: [.3, -.1] }, face: { look: [-.4, -.4], mouth: 'flat' } }));
} });

// 10. the code
SHOTS.push({ start: 44.0, end: 49.0, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 320, 'interface Handler { Optional<String> handle(Order o); }', k_(t, A(10, 6)), 38, '#221c22', '#fff');
  codeChip(ctx, 960, 470, 'runChain(List<Handler> chain, Order order)', k_(t, A(10, 10)), 42);
  drawStick(ctx, C(AN, { x: 600, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1320, y: 1010, s: 330, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });
