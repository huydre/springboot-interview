// ---------- shot list: shipping fee as one long if/else, then one card per way of pricing (Strategy) ----------
// Numbers from lesson patterns-behavioral-1 (JDK 21 run): EXPRESS 2000 g = 50000, SAME_DAY 2000 g = 90000.
const SHOTS = [];
const officeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const paperCam = (ctx, t, col) => { paperBG(ctx, col); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1); };
const DESK = 560, BX = 1020;
const clerk = (ctx, o = {}) => drawStick(ctx, C(AN, { x: DESK, y: 900, s: 400, arms: o.arms || { L: [.3, -.1], R: [.3, -.1] }, face: o.face || { look: [.6, 0], mouth: 'smile' } }));
const boss = (ctx, o = {}) => drawStick(ctx, C(BINH, { x: o.x || BX, y: 935, s: 400, flip: -1, arms: o.arms || { L: [.3, -.1], R: [.3, -.1] }, face: o.face || { look: [.6, 0], mouth: 'smile' } }));
const k_ = (t, t0) => t > t0 ? pop(t, t0) : 0;

// 1. one parcel, one long fee(): every new type means editing the function that already works
SHOTS.push({ start: 0, end: 11.7, tr: 'cut', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const pointing = t > A(1, 5) && t < A(2, 0);
  clerk(ctx, { arms: pointing || t > A(2, 7) ? { L: [.3, -.1], R: [1.7, -.2] } : undefined, face: t > A(2, 10) ? { eyes: 'wide', mouth: 'o', look: [.6, -.3] } : { look: [.6, -.3], mouth: 'smile' } });
  drawDesk(ctx, DESK, 'An: tính phí', '#2f63c9');
  parcel(ctx, DESK + 230, 720, '2 kg', .75 * k_(t, A(0, 3)));
  boss(ctx, { arms: t > A(2, 1) && t < A(2, 7) ? { L: [.3, -.1], R: [1.8, .2] } : undefined });
  drawBubble(ctx, BX + 40, 330, 280, 120, 'EXPRESS?', t < A(1, 0) ? k_(t, A(0, 9)) : 0, [BX, 470], INK, 40);
  const n = t > A(2, 1) ? 4 : 3;
  const hi = pointing ? (t < A(1, 7) + .25 ? 0 : 1) : -1;
  const warn = t > A(2, 12) && Math.sin(t * 9) > 0 ? 0 : -1;
  feeScroll(ctx, 1470, 470, n, hi, warn, k_(t, A(1, 1)));
  if (t > A(2, 1) && t < A(2, 1) + .4) burst(ctx, 1480, 470 + 2.5 * 52, 60 * (1 - fade(t, A(2, 1), .4)), 9, '#7a4bc4', 5);
  codeChip(ctx, 1480, 150, 'thêm loại = sửa fee()', k_(t, A(2, 8)), 32, '#c62f28', '#fff');
} });

// 2. a coffee counter: pick a drink, the barista takes that drink's recipe
SHOTS.push({ start: 11.7, end: 15.3, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#f6ead8');
  const picked = t > A(3, 5);
  cup(ctx, 780, 520, '#6b4a33', 'Đen', 1); cup(ctx, 960, 520, '#c79b6d', 'Sữa', 1); cup(ctx, 1140, 520, '#e9d3a8', 'Bạc xỉu', 1);
  if (picked) { ctx.save(); ctx.globalAlpha = .9; rrect(ctx, 1060, 390, 160, 300, 20); ctx.lineWidth = 8; ctx.strokeStyle = '#ffd23a'; ctx.stroke(); ctx.restore(); }
  drawStick(ctx, C(BINH, { x: 430, y: 1000, s: 380, arms: picked ? { L: [.3, -.1], R: [1.5, .1] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, 0], mouth: 'smile' } }));
  drawStick(ctx, C(AN, { x: 1530, y: 1000, s: 380, flip: -1, arms: t > A(3, 10) ? { L: [2.4, .3], R: [.3, -.1] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, 0], mouth: 'smile' } }));
  const k = k_(t, A(3, 10));
  if (k > 0) { ctx.save(); ctx.translate(1530, 300); ctx.scale(k, k); rrect(ctx, -130, -80, 260, 160, 14); fillStroke(ctx, '#fff', 6); ttext(ctx, 'Công thức', 0, -42, 28, '#7b4b2a'); ttext(ctx, 'Bạc xỉu', 0, 10, 40, INK); ctx.restore(); }
} });

// 3. one card per way of pricing; every card takes the weight and returns a fee
SHOTS.push({ start: 15.3, end: 19.5, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#e6f0fb');
  FEES.slice(0, 3).forEach((f, i) => feeCard(ctx, 520 + i * 440, 440, f, 1.4 * k_(t, A(4, 7) - .3 + i * .22), t > A(4, 10) ? .5 + .5 * Math.sin(t * 6 + i) : 0));
  codeChip(ctx, 960, 740, 'cùng một hàm: fee(weightG)', k_(t, A(4, 10)), 40);
  drawStick(ctx, C(AN, { x: 180, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.3, .3] }, face: { look: [.6, -.4], mouth: 'smile' } }));
} });

// 4. pick EXPRESS: 2 kg costs 50000; add SAME_DAY as one more card: 90000
SHOTS.push({ start: 19.5, end: 26.6, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#e6f0fb');
  const add = A(6, 5), n = t > add ? 4 : 3, gap = n === 4 ? 330 : 400, x0 = 960 - gap * (n - 1) / 2;
  FEES.slice(0, n).forEach((f, i) => {
    const sel = i === 1 && t > A(5, 2) && t < A(6, 0) || i === 3 && t > A(6, 7);
    feeCard(ctx, x0 + i * gap, 330 - (sel ? 30 : 0), f, 1.2 * (i === 3 ? k_(t, add) : 1), sel ? 1 : 0);
  });
  parcel(ctx, 470, 720, '2000 g', .8);
  if (t < A(6, 0)) invoice(ctx, 1350, 720, ['EXPRESS, 2000 g', '30000 + 2000×10'], '50000', k_(t, A(5, 7)));
  else invoice(ctx, 1350, 720, ['SAME_DAY, 2000 g', '50000 + 2000×20'], '90000', k_(t, A(6, 7)));
  codeChip(ctx, 870, 720, 'fee() không đổi', t > A(6, 3) ? k_(t, A(6, 3)) : 0, 32, '#2e8a4a', '#fff');
  drawStick(ctx, C(BINH, { x: 180, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.5], mouth: 'grin' } }));
} });

// 5. the name
SHOTS.push({ start: 26.6, end: 31.4, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#fdf1d6');
  FEES.forEach((f, i) => { ctx.save(); ctx.translate(960 + (i - 1.5) * 270, 1000); ctx.rotate((i - 1.5) * .1); feeCard(ctx, 0, -460, f, 1.05); ctx.restore(); });
  const k = k_(t, A(7, 5));
  if (k > 0) { ctx.save(); ctx.translate(960, 200); ctx.rotate(-.04); ctx.scale(k, k); ctx.font = `800 96px ${FONT}`; const w = ctx.measureText('Strategy').width + 110; rrect(ctx, -w / 2, -80, w, 160, 24); fillStroke(ctx, '#2f63c9', 10); ttext(ctx, 'Strategy', 0, 4, 96, '#fff'); ctx.restore(); }
  codeChip(ctx, 960, 820, 'mỗi cách tính độc lập, chọn lúc chạy', k_(t, A(7, 10)), 40);
  drawStick(ctx, C(AN, { x: 260, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.5, .3] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });

// 6. limits: one formula needs no pattern; an unknown type must fail loudly
SHOTS.push({ start: 31.4, end: 35.9, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 560, 300, 'chỉ 1 cách tính', k_(t, A(8, 0)), 40, '#5b6472', '#fff');
  codeChip(ctx, 560, 400, 'return 15000;', k_(t, A(8, 7)), 40);
  const kt = k_(t, A(8, 9));
  if (kt > 0) { ctx.save(); ctx.translate(1380, 330); ctx.scale(kt, kt); rrect(ctx, -150, -50, 300, 100, 14); fillStroke(ctx, '#fff', 6); ttext(ctx, 'UNKNOWN', 0, 2, 40, INK); ctx.restore(); }
  drawCross(ctx, 1560, 290, 40, k_(t, A(8, 14)));
  codeChip(ctx, 1380, 470, 'IllegalArgumentException', k_(t, A(8, 14)), 32, '#c62f28', '#fff');
  drawStick(ctx, C(BINH, { x: 1380, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: t > A(8, 14) ? { eyes: 'wide', mouth: 'o' } : { look: [0, -.5], mouth: 'smile' } }));
  drawStick(ctx, C(AN, { x: 560, y: 1010, s: 330, arms: { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, -.3], mouth: 'smile' } }));
} });

// 7. the code
SHOTS.push({ start: 35.9, end: 41.6, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 330, 'Map<String, Shipping> table', k_(t, A(9, 6)), 48, '#221c22', '#fff');
  codeChip(ctx, 960, 500, 'table.get(type).fee(weightG)', k_(t, A(9, 13)), 48);
  drawStick(ctx, C(AN, { x: 600, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1320, y: 1010, s: 330, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });
