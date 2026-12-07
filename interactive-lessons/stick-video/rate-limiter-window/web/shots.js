// ---------- shot list: fixed window lets 10 through around a window edge; sliding log does not; count++ needs one lock ----------
// Measured in lesson lld-1 (JDK 21, fake clock): limit 5 per 60 s, 5 requests at 59 s then 5 at 60 s:
// fixed window accepts all 10; sliding log accepts 5 then 0. The two-thread race is the lesson's described interleaving, not a run.
const SHOTS = [];
const officeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const paperCam = (ctx, t, col) => { paperBG(ctx, col); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1); };
const k_ = (t, t0) => t > t0 ? pop(t, t0) : 0;
const AX = 260, DX = 1020;
const sent = (t, t0, n, gap = .22) => Array.from({ length: n }, (_, i) => t0 + i * gap).filter(x => t > x + .45).length;
function volley(ctx, t, t0, n, blocked, gap = .22) {
  for (let i = 0; i < n; i++) { const s = t0 + i * gap, p = clamp((t - s) / .45); if (t < s || p >= 1 && blocked) continue;
    if (p < 1) reqEnv(ctx, lerp(AX + 110, DX - 120, p), 620 - Math.sin(p * Math.PI) * 120); else if (!blocked && t < s + 1.2) { const q = clamp((t - s - .45) / .6); reqEnv(ctx, lerp(DX + 80, 1700, q), 600, 1 - q * .3); } }
}
function gateScene(ctx, t, o) {
  officeBG(ctx, officeCam(t), t);
  drawStick(ctx, C(AN, { x: AX, y: 935, s: 400, arms: o.pressing ? { L: [.3, -.1], R: [1.6 + Math.sin(t * 30) * .2, .1] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, 0], mouth: o.pressing ? 'grin' : 'smile' } }));
  drawStick(ctx, C(BINH, { x: DX, y: 900, s: 400, flip: -1, face: o.bFace || { look: [-.6, 0], mouth: 'smile' } }));
  drawDesk(ctx, DX, 'Bình: gateway', '#e0782a');
  rrect(ctx, 1640, 470, 220, 300, 16); fillStroke(ctx, '#cfd6e2', 7); ttext(ctx, 'service', 1750, 430, 28, '#5b6472');
}

// 1-2. fixed window: 5 at second 59 fill the minute; at second 60 the board resets to zero
SHOTS.push({ start: 0, end: 14.15, tr: 'cut', draw(ctx, lt, t) {
  const v1 = A(1, 1), reset = A(2, 7);
  gateScene(ctx, t, { pressing: t > v1 && t < v1 + 1.2 });
  volley(ctx, t, v1, 5, false);
  const n = t < reset ? sent(t, v1, 5) : 0;
  tally(ctx, 1400, 230, t < A(2, 4) ? 'phút 0 đến 60' : 'phút 60 đến 120', n, 5, t > reset && t < reset + .5 ? 1 : 0);
  codeChip(ctx, 600, 200, '5 yêu cầu / 60 giây', k_(t, A(0, 6)), 38, '#221c22', '#fff');
  codeChip(ctx, AX, 330, t < A(2, 1) ? 'giây 59' : 'giây 60', k_(t, A(1, 6)), 36, '#2f63c9', '#fff');
} });

// 3. five more at second 60: all accepted (measured: 10 in one second)
SHOTS.push({ start: 14.15, end: 18.3, tr: 'cut', draw(ctx, lt, t) {
  const v2 = A(3, 1);
  gateScene(ctx, t, { pressing: t > v2 && t < v2 + 1.2, bFace: t > A(3, 6) ? { eyes: 'wide', mouth: 'o', look: [-.6, 0] } : undefined });
  volley(ctx, t, v2, 5, false);
  tally(ctx, 1400, 230, 'phút 60 đến 120', sent(t, v2, 5), 5);
  codeChip(ctx, AX, 330, 'giây 60', 1, 36, '#2f63c9', '#fff');
  codeChip(ctx, 700, 200, 'đã chạy: 10 yêu cầu trong 1 giây', k_(t, A(3, 4)), 38, '#c62f28', '#fff');
} });

// 4. sliding log: remember each time, count the last 60 seconds (measured: 5 at 59 s, 0 at 60 s)
SHOTS.push({ start: 18.3, end: 28.45, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#e6f0fb');
  const x0 = 240, x1 = 1680, sx = s => x0 + (s / 120) * (x1 - x0);
  line(ctx, x0, 560, x1, 560, 8, '#5b6472');
  [0, 60, 120].forEach(s => { line(ctx, sx(s), 545, sx(s), 575, 6, '#5b6472'); ttext(ctx, `${s}s`, sx(s), 610, 28, '#5b6472'); });
  const k1 = k_(t, A(4, 3));
  for (let i = 0; i < 5; i++) if (k1 > 0) { rrect(ctx, sx(59) - 18, 500 - i * 48, 36, 40, 6); fillStroke(ctx, '#3fa35b', 4); }
  if (t > A(4, 9)) { const a = fade(t, A(4, 9), .4); ctx.globalAlpha = a; rrect(ctx, sx(0) + 4, 380, sx(60) - sx(0) - 8, 210, 16); ctx.setLineDash([18, 12]); ctx.lineWidth = 7; ctx.strokeStyle = '#2f63c9'; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; ttext(ctx, '60 giây gần nhất', (sx(0) + sx(60)) / 2, 350, 30, '#2f63c9'); }
  if (t > A(5, 8)) for (let i = 0; i < 5; i++) { rrect(ctx, sx(60) + 30 - 18, 500 - i * 48, 36, 40, 6); fillStroke(ctx, '#f2a39d', 4); }
  drawCross(ctx, sx(60) + 30, 300, 36, k_(t, A(5, 11)));
  codeChip(ctx, 960, 180, 'đã chạy: 5 lúc 59s, 0 lúc 60s', k_(t, A(5, 1)), 40, '#221c22', '#fff');
  codeChip(ctx, 960, 820, 'đổi lại: nhớ tới N mốc giờ mỗi người', k_(t, A(5, 15)), 36, '#c4803a', '#fff');
} });

// 5. two gatekeepers, one tally at 4: both read 4, both write 5, both requests pass
SHOTS.push({ start: 28.45, end: 35.95, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const read = A(7, 3), write = A(7, 6);
  const shown = t < write ? 4 : 5;
  tally(ctx, 960, 260, 'sổ dùng chung', shown, 5, t > A(7, 8) ? .5 + .5 * Math.sin(t * 9) : 0, k_(t, A(6, 7)));
  [[560, BINH, -1], [1360, CHI, 1]].forEach(([x, who, f]) => {
    drawStick(ctx, C(who, { x, y: 935, s: 380, flip: f === -1 ? 1 : -1, arms: t > write && t < write + .6 ? { L: [.3, -.1], R: [2.0, .3] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [f * -.3, -.6], mouth: 'smile' } }));
    drawBubble(ctx, x + f * -10, 470, 150, 100, t < write ? '4' : '5', t > read && t < A(7, 8) ? k_(t, t < write ? read : write) : 0, [x, 560], INK, 48);
    if (t > A(7, 9)) { reqEnv(ctx, x + f * 220, 640); drawCheck(ctx, x + f * 220, 560, 30, k_(t, A(7, 12))); }
  });
  codeChip(ctx, 960, 860, 'cả hai cùng lọt', k_(t, A(7, 12)), 38, '#c62f28', '#fff');
} });

// 6. one lock over reset, check and increment; a lone AtomicLong for count is not enough
SHOTS.push({ start: 35.95, end: 45.9, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  const kl = k_(t, A(8, 13));
  if (kl > 0) { ctx.save(); ctx.globalAlpha = kl; rrect(ctx, 330, 230, 1260, 260, 30); ctx.setLineDash([24, 16]); ctx.lineWidth = 8; ctx.strokeStyle = '#7a4bc4'; ctx.stroke(); ctx.setLineDash([]); ctx.restore(); drawLock(ctx, 330, 230, 1.1 * kl, 0); }
  ['reset cửa sổ', 'kiểm tra', 'tăng count'].forEach((s, i) => drawCard(ctx, 560 + i * 400, 360, 330, 110, ['#2e8a4a', '#2f63c9', '#e0782a'][i], s, k_(t, A(8, [7, 9, 12][i])), 1, 36));
  codeChip(ctx, 560, 680, 'chỉ khoá count++', k_(t, A(8, 0)), 34, '#5b6472', '#fff'); drawCross(ctx, 790, 680, 30, k_(t, A(8, 5)));
  codeChip(ctx, 1300, 680, 'AtomicLong riêng cho count', k_(t, A(9, 2)), 34, '#5b6472', '#fff'); drawCross(ctx, 1640, 680, 30, k_(t, A(9, 11)));
  codeChip(ctx, 1300, 790, 'start và count phải đổi cùng nhau', k_(t, A(9, 15)), 30, '#c62f28', '#fff');
} });

// 7. the code
SHOTS.push({ start: 45.9, end: 51.2, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 320, 'synchronized boolean allow()', k_(t, A(10, 8)), 52);
  codeChip(ctx, 960, 470, 'reset → kiểm tra → count++ trong một lần', k_(t, A(10, 12)), 38, '#221c22', '#fff');
  drawStick(ctx, C(AN, { x: 600, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1320, y: 1010, s: 330, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });
