// ---------- shot list: one seat, two buyers; check-then-act, then a ledger with hold codes (compute) ----------
// Results from lesson lld-2 (JDK 21 run): 16 buyers -> 1 winner; A holds H1, it expires, B holds H2, A confirms H1 -> REJECTED.
const SHOTS = [];
const cinemaCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const paperCam = (ctx, t, col) => { paperBG(ctx, col); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1); };
const k_ = (t, t0) => t > t0 ? pop(t, t0) : 0;
const pal = { an: { x: 380 }, binh: { x: 1540 } };
function buyers(ctx, o = {}) {
  drawStick(ctx, C(AN, { x: pal.an.x, y: 960, s: 380, arms: o.anArms || { L: [.3, -.1], R: [.3, -.1] }, face: o.anFace || { look: [.6, -.3], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: pal.binh.x, y: 960, s: 380, flip: -1, arms: o.bArms || { L: [.3, -.1], R: [.3, -.1] }, face: o.bFace || { look: [.6, -.3], mouth: 'smile' } }));
}
const reach = { L: [.3, -.1], R: [2.0, .3] };
function cinema(ctx, t) { officeBG(ctx, cinemaCam(t), t); }
function stamp(ctx, t, t0, str, col, y = 200, size = 80) {
  const k = k_(t, t0); if (k <= 0) return; ctx.save(); ctx.translate(960, y); ctx.rotate(-.04); ctx.scale(k, k); ctx.font = `800 ${size}px ${FONT}`;
  const w = ctx.measureText(str).width + 100; rrect(ctx, -w / 2, -size * .85, w, size * 1.7, 24); fillStroke(ctx, col, 10); ttext(ctx, str, 0, 4, size, '#fff'); ctx.restore();
}

// 1-3. one seat, both look: free; both write their name, the second overwrites the first
SHOTS.push({ start: 0, end: 12.55, tr: 'cut', draw(ctx, lt, t) {
  cinema(ctx, t);
  const names = t > A(2, 6) ? ['An', 'Bình'] : t > A(2, 1) ? ['An'] : [];
  seatBoard(ctx, 960, 420, names, t > A(2, 9) ? [0] : []);
  chair(ctx, 960, 880, .8);
  const look1 = t > A(1, 0) && t < A(2, 0), look2 = t > A(1, 6) && t < A(2, 0);
  buyers(ctx, { anArms: t > A(0, 17) && t < A(1, 0) || t > A(2, 1) && t < A(2, 4) ? reach : undefined, bArms: t > A(0, 17) && t < A(1, 0) || t > A(2, 6) && t < A(2, 10) ? reach : undefined,
    bFace: t > A(2, 9) ? { look: [.6, -.3], mouth: 'grin' } : undefined, anFace: t > A(2, 9) ? { eyes: 'wide', mouth: 'o', look: [.6, -.3] } : undefined });
  drawBubble(ctx, pal.an.x + 40, 300, 220, 110, 'trống', look1 ? k_(t, A(1, 3)) : 0, [pal.an.x, 460], '#2e8a4a', 40);
  drawBubble(ctx, pal.binh.x - 40, 300, 220, 110, 'trống', look2 ? k_(t, A(1, 10)) : 0, [pal.binh.x, 460], '#2e8a4a', 40);
  codeChip(ctx, 960, 140, 'ghế A1: chỉ có một', k_(t, A(0, 8)), 34, '#221c22', '#fff');
} });

// 4. two tickets, one seat
SHOTS.push({ start: 12.55, end: 15.6, tr: 'whip', draw(ctx, lt, t) {
  cinema(ctx, t); chair(ctx, 960, 880, .9);
  buyers(ctx, { anArms: { L: [.3, -.1], R: [2.4, .3] }, bArms: { L: [.3, -.1], R: [2.4, .3] }, anFace: { look: [.6, -.3], mouth: 'grin' }, bFace: { look: [.6, -.3], mouth: 'grin' } });
  stub(ctx, pal.an.x + 130, 380, 'A1', '#ffd23a', k_(t, A(3, 3)), -.1); stub(ctx, pal.binh.x - 130, 380, 'A1', '#ffd23a', k_(t, A(3, 3) + .15), .1);
  codeChip(ctx, 960, 470, '2 vé, 1 ghế', k_(t, A(3, 8)), 44, '#c62f28', '#fff');
} });

// 5. the name: check, then act, with a gap between
SHOTS.push({ start: 15.6, end: 20.5, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#fbe3dc');
  stamp(ctx, t, A(4, 4), 'check-then-act', '#e0392f', 200, 76);
  drawCard(ctx, 560, 520, 320, 120, '#2f63c9', 'kiểm tra', k_(t, A(4, 7)), 1, 42);
  drawCard(ctx, 1360, 520, 320, 120, '#e0782a', 'làm', k_(t, A(4, 10)), 1, 42);
  if (t > A(4, 12)) { ctx.globalAlpha = fade(t, A(4, 12), .3); ctx.setLineDash([20, 14]); line(ctx, 740, 520, 1180, 520, 8, '#e0392f'); ctx.setLineDash([]); ctx.globalAlpha = 1; codeChip(ctx, 960, 430, 'khe hở', 1, 34, '#c62f28', '#fff'); }
  if (t > A(4, 13)) drawStick(ctx, C(BINH, { x: 960, y: 900, s: 300, arms: reach, face: { look: [0, -.5], mouth: 'grin' } }));
} });

// 6. the fix: one clerk holds the ledger; first come is written, the next waits
SHOTS.push({ start: 20.5, end: 25.1, tr: 'whip', draw(ctx, lt, t) {
  cinema(ctx, t);
  drawStick(ctx, C(CHI, { x: 960, y: 900, s: 400, arms: { L: [.3, -.1], R: [1.5, -.3] }, face: { look: [-.6, 0], mouth: 'smile' } }));
  drawDesk(ctx, 960, 'một người giữ sổ', '#7a4bc4');
  seatBoard(ctx, 1480, 330, t > A(5, 11) ? ['An'] : [], [], .75 * k_(t, A(5, 5)));
  const ax = kf(t, [[20.5, 200], [A(5, 7), 200], [A(5, 10), 680]]), bx = kf(t, [[20.5, 160], [A(5, 7), 160], [A(5, 13), 420]]);
  drawStick(ctx, C(AN, { x: ax, y: 935, s: 380, legs: t > A(5, 7) && t < A(5, 10) ? walkLegs(t) : undefined, face: { look: [.6, 0], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: bx, y: 935, s: 380, legs: t > A(5, 7) && t < A(5, 13) ? walkLegs(t + .3) : undefined, face: { look: [.6, 0], mouth: 'flat' } }));
  drawCheck(ctx, 1700, 200, 40, k_(t, A(5, 11)));
  codeChip(ctx, 420, 360, 'xếp hàng', k_(t, A(5, 14)), 32, '#5b6472', '#fff');
} });

// 7. a hold lasts 5 minutes; after that someone else may hold the seat
SHOTS.push({ start: 25.1, end: 29.45, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  const exp = A(6, 9), frac = t < A(6, 4) ? 0 : clamp((t - A(6, 4)) / (exp - A(6, 4)));
  timer(ctx, 960, 400, frac, t > exp ? 'hết hạn' : 'giữ 5 phút', t > exp ? 1 : 0);
  stub(ctx, 560, 400, 'An giữ', '#ffd23a', k_(t, A(6, 2)));
  if (t > exp) drawCross(ctx, 560, 400, 40, pop(t, exp));
  stub(ctx, 1360, 400, 'người khác giữ', '#8fd19e', k_(t, A(6, 15)));
  drawStick(ctx, C(AN, { x: 560, y: 1010, s: 330, face: t > exp ? { eyes: 'wide', mouth: 'o' } : { look: [0, -.5], mouth: 'smile' } }));
} });

// 8. each hold gets a code; confirming needs that code and an unexpired hold
SHOTS.push({ start: 29.45, end: 33.85, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  stub(ctx, 560, 420, 'mã giữ', '#ffd23a', k_(t, A(7, 4)) * 1.3);
  codeChip(ctx, 1300, 340, 'đúng mã', k_(t, A(7, 11)), 44, '#2e8a4a', '#fff'); drawCheck(ctx, 1500, 340, 34, k_(t, A(7, 12)));
  codeChip(ctx, 1300, 480, 'còn hạn', k_(t, A(7, 15)), 44, '#2e8a4a', '#fff'); drawCheck(ctx, 1500, 480, 34, k_(t, A(7, 16)));
  codeChip(ctx, 1300, 200, 'xác nhận cần:', k_(t, A(7, 7)), 36, '#221c22', '#fff');
} });

// 9. measured: H1 expires, Binh holds H2, An confirms H1 -> REJECTED
SHOTS.push({ start: 33.85, end: 40.3, tr: 'whip', draw(ctx, lt, t) {
  cinema(ctx, t);
  stub(ctx, pal.an.x + 140, 380, 'H1', t > A(8, 5) ? '#c9ced8' : '#ffd23a', k_(t, A(8, 3)), -.08);
  codeChip(ctx, pal.an.x + 140, 260, 'hết hạn', k_(t, A(8, 5)), 30, '#5b6472', '#fff');
  stub(ctx, pal.binh.x - 140, 380, 'H2', '#ffd23a', k_(t, A(8, 10)), .08);
  chair(ctx, 960, 880, .8);
  codeChip(ctx, 960, 200, 'confirm(H1)', k_(t, A(8, 16)), 40, '#221c22', '#fff');
  codeChip(ctx, 960, 320, 'REJECTED', k_(t, A(8, 20)), 48, '#c62f28', '#fff');
  buyers(ctx, { anArms: t > A(8, 15) ? reach : undefined, anFace: t > A(8, 20) ? { eyes: 'wide', mouth: 'o', look: [.6, -.3] } : undefined, bFace: { look: [-.6, -.2], mouth: 'smile' } });
} });

// 10. in Java: the ledger is a ConcurrentHashMap, each state change is one compute
SHOTS.push({ start: 40.3, end: 45.9, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 330, 'ConcurrentHashMap<String, State> seats', k_(t, A(9, 9)), 46, '#221c22', '#fff');
  codeChip(ctx, 960, 490, 'seats.compute(seat, (k, cur) -> ...)', k_(t, A(9, 21)), 46);
  drawStick(ctx, C(CHI, { x: 960, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [0, -.5], mouth: 'smile' } }));
} });

// 11. compute reads, computes and writes as one step
SHOTS.push({ start: 45.9, end: 49.8, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  const kl = k_(t, A(10, 6));
  if (kl > 0) { ctx.save(); ctx.globalAlpha = kl; rrect(ctx, 330, 300, 1260, 260, 30); ctx.setLineDash([24, 16]); ctx.lineWidth = 8; ctx.strokeStyle = '#7a4bc4'; ctx.stroke(); ctx.setLineDash([]); ctx.restore(); drawLock(ctx, 330, 300, 1.1 * kl, 0); }
  ['đọc', 'tính', 'ghi'].forEach((s, i) => drawCard(ctx, 560 + i * 400, 430, 300, 110, ['#2e8a4a', '#2f63c9', '#e0782a'][i], s, k_(t, A(10, 2 + i)), 1, 42));
  codeChip(ctx, 960, 700, 'không ai chen vào giữa', k_(t, A(10, 8)), 40, '#c62f28', '#fff');
} });

// 12. what compute gives us
SHOTS.push({ start: 49.8, end: 55.5, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#e6f0fb');
  stamp(ctx, t, A(11, 2), 'compute', '#2f63c9', 170, 76);
  [['1 ghế, 1 người', A(11, 4)], ['giữ chỗ có hạn', A(11, 11)], ['xác nhận đúng mã', A(11, 15)]].forEach(([s, t0], i) => { codeChip(ctx, 960, 360 + i * 120, s, k_(t, t0), 44, '#221c22', '#fff'); drawCheck(ctx, 1330, 360 + i * 120, 32, k_(t, t0 + .2)); });
  drawStick(ctx, C(AN, { x: 380, y: 1010, s: 330, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
  drawStick(ctx, C(BINH, { x: 1540, y: 1010, s: 330, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });
