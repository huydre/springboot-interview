// ---------- shot list: a gate with a bucket of 5 tickets, refilled 1 per second (token bucket) ----------
// Numbers from lesson lld-1 (JDK 21 run, fake clock): 6 requests at 0 s -> 5 allowed; 3 requests at 2 s -> 2 allowed.
const SHOTS = [];
const officeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const paperCam = (ctx, t, col) => { paperBG(ctx, col); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1); };
const k_ = (t, t0) => t > t0 ? pop(t, t0) : 0;
const AX = 250, BK = 900, SV = 1560;
const presser = (ctx, t, pressing) => drawStick(ctx, C(AN, { x: AX, y: 935, s: 400, arms: pressing ? { L: [.3, -.1], R: [1.6 + Math.sin(t * 30) * .25, .1] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, 0], mouth: pressing ? 'grin' : 'smile' } }));
// requests sent at times ts: allowed ones fly into the server, blocked ones bounce at the bucket with an X
function requests(ctx, t, ts, allowed) {
  ts.forEach((t0, i) => {
    const ok = i < allowed, p = clamp((t - t0) / (ok ? .9 : .5)); if (t < t0) return;
    if (ok && p < 1) envelope(ctx, lerp(AX + 120, SV - 80, p), 600 - Math.sin(p * Math.PI) * 140, .7);
    if (!ok) { if (p < 1) envelope(ctx, lerp(AX + 120, BK - 140, p), 600, .7); else if (t < t0 + 1.4) { envelope(ctx, BK - 140, 600, .7); drawCross(ctx, BK - 140, 600, 40, pop(t, t0 + .5)); } }
  });
}
const left = (t, ts, start, allowed) => start - ts.filter((t0, i) => i < allowed && t > t0 + .3).length;

// 1. An keeps retrying; the server chokes
SHOTS.push({ start: 0, end: 4.0, tr: 'cut', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  presser(ctx, t, t > A(0, 1));
  for (let i = 0; i < 12; i++) { const t0 = A(0, 1) + i * .22, p = clamp((t - t0) / .7); if (t > t0 && p < 1) envelope(ctx, lerp(AX + 120, SV - 80, p), 600 - Math.sin(p * Math.PI) * (80 + i % 3 * 40), .6); }
  server(ctx, SV, 620, t > A(0, 10) ? lt * .7 : 0);
  codeChip(ctx, SV, 170, 'quá nhiều yêu cầu', k_(t, A(0, 10)), 32, '#c62f28', '#fff');
} });

// 2. Binh puts a gate in front: a bucket of 5 tickets, refilled 1 per second
SHOTS.push({ start: 4.0, end: 8.85, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  presser(ctx, t, false); server(ctx, SV, 620, 0);
  const kb = k_(t, A(1, 2)), n = t < A(1, 8) ? 0 : Math.min(5, 1 + Math.floor((t - A(1, 8)) / .12));
  if (kb > 0) { ctx.save(); ctx.translate(BK, 520); ctx.scale(kb, kb); ctx.translate(-BK, -520); bucket(ctx, BK, 520, n, 5, 'cổng'); ctx.restore(); }
  codeChip(ctx, BK, 330, 'dồn tối đa 5', k_(t, A(1, 8)), 32, '#2f63c9', '#fff');
  codeChip(ctx, BK, 230, '+1 vé mỗi giây', k_(t, A(1, 11)), 32, '#2e8a4a', '#fff');
  drawStick(ctx, C(BINH, { x: 1240, y: 935, s: 380, flip: -1, arms: { L: [1.6, .2], R: [.3, -.1] }, face: { look: [-.6, 0], mouth: 'smile' } }));
} });

// 3. six presses: five take a ticket and pass, the sixth finds the bucket empty
SHOTS.push({ start: 8.85, end: 13.3, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const ts = [0, 1, 2, 3, 4, 5].map(i => A(2, 1) + i * .3); ts[5] = Math.max(ts[5], A(2, 10) - .5);
  presser(ctx, t, t > ts[0] && t < ts[5] + .3);
  bucket(ctx, BK, 520, left(t, ts, 5, 5), 5); server(ctx, SV, 620, 0);
  requests(ctx, t, ts, 5);
  const sent = ts.filter(t0 => t > t0).length;
  if (sent) codeChip(ctx, AX, 330, `bấm ${sent}`, 1, 34, '#221c22', '#fff');
  codeChip(ctx, SV, 170, '5 qua', k_(t, A(2, 7)), 32, '#2e8a4a', '#fff');
  codeChip(ctx, BK, 230, 'lần 6: hết vé → 429', k_(t, A(2, 10)), 32, '#c62f28', '#fff');
} });

// 4. two seconds later: two tickets are back; three presses, two pass
SHOTS.push({ start: 13.3, end: 17.35, tr: 'cut', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const refill = t < A(3, 0) ? 0 : t < A(3, 0) + .5 ? 1 : 2;
  const ts = [0, 1, 2].map(i => A(3, 5) + i * .3);
  presser(ctx, t, t > ts[0] && t < ts[2] + .3);
  bucket(ctx, BK, 520, left(t, ts, refill, 2), 5); server(ctx, SV, 620, 0);
  requests(ctx, t, ts, 2);
  codeChip(ctx, BK, 330, '2 giây sau: +2 vé', k_(t, A(3, 0)), 32, '#2e8a4a', '#fff');
  codeChip(ctx, BK, 230, '2 qua, 1 bị chặn', k_(t, A(3, 10)), 32, '#221c22', '#fff');
} });

// 5. the name: a token bucket holds at most 5, refills 1 per second
SHOTS.push({ start: 17.35, end: 22.0, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#e6f0fb');
  const n = t < A(4, 10) ? 3 : 5;
  bucket(ctx, 960, 420, n, 5, '', 1.3);
  const k = k_(t, A(4, 4));
  if (k > 0) { ctx.save(); ctx.translate(960, 180); ctx.rotate(-.04); ctx.scale(k, k); ctx.font = `800 84px ${FONT}`; const w = ctx.measureText('Token bucket').width + 100; rrect(ctx, -w / 2, -70, w, 140, 24); fillStroke(ctx, '#2f63c9', 10); ttext(ctx, 'Token bucket', 0, 4, 84, '#fff'); ctx.restore(); }
  codeChip(ctx, 1420, 520, 'tối đa 5 vé', k_(t, A(4, 10)), 38, '#221c22', '#fff');
  if (t > A(4, 15)) { const p = ((t - A(4, 15)) % 1); ticket(ctx, 960, 280 + p * 160, 1.2); }
  codeChip(ctx, 500, 520, '+1 vé / giây', k_(t, A(4, 15)), 38, '#2e8a4a', '#fff');
} });

// 6. one request, one ticket; short bursts, steady rate of 1 per second
SHOTS.push({ start: 22.0, end: 27.3, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 260, '1 yêu cầu = 1 vé', k_(t, A(5, 0)), 46, '#221c22', '#fff');
  codeChip(ctx, 600, 450, 'dồn ngắn: tối đa 5', k_(t, A(5, 6)), 40, '#2f63c9', '#fff');
  codeChip(ctx, 1320, 450, 'duy trì: 1 lần / giây', k_(t, A(5, 10)), 40, '#2e8a4a', '#fff');
  drawStick(ctx, C(AN, { x: 960, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [0, -.5], mouth: 'smile' } }));
} });

// 7. in Java: one bucket per customer, remembering tokens and the last refill
SHOTS.push({ start: 27.3, end: 31.3, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  ['An', 'Bình', 'Chi'].forEach((u, i) => { const k = k_(t, A(6, 4) + i * .2); if (k > 0) { ctx.save(); ctx.translate(500 + i * 460, 380); ctx.scale(k, k); bucket(ctx, 0, 0, [3, 5, 1][i], 5, u, 1.15); ctx.restore(); } });
  codeChip(ctx, 960, 820, 'TokenBucket { tokens, last }', k_(t, A(6, 8)), 42);
} });

// 8. several servers must share one bucket per customer
SHOTS.push({ start: 31.3, end: 35.95, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#eef3ea');
  const kc = k_(t, A(7, 4));
  [380, 960, 1540].forEach((x, i) => { ctx.save(); ctx.translate(x, 330); ctx.scale(.8, .8); server(ctx, 0, 0, 0, `server ${i + 1}`); ctx.restore(); if (kc > 0) { ctx.globalAlpha = kc; line(ctx, x, 480, 960, 620, 8, '#5b6472'); ctx.globalAlpha = 1; } });
  if (kc > 0) bucket(ctx, 960, 640, 3, 5, 'xô của An', 1.0 * kc);
  codeChip(ctx, 1450, 760, 'ví dụ: Redis', k_(t, A(7, 14)), 38, '#c62f28', '#fff');
} });

// 9. refill, check and take must happen under one lock
SHOTS.push({ start: 35.95, end: 40.3, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  const kl = k_(t, A(8, 6));
  if (kl > 0) { ctx.save(); ctx.globalAlpha = kl; rrect(ctx, 330, 230, 1260, 260, 30); ctx.setLineDash([24, 16]); ctx.lineWidth = 8; ctx.strokeStyle = '#7a4bc4'; ctx.stroke(); ctx.setLineDash([]); ctx.restore(); drawLock(ctx, 330, 230, 1.1 * kl, 0); }
  ['nạp', 'kiểm tra', 'trừ'].forEach((s, i) => drawCard(ctx, 560 + i * 400, 360, 300, 110, ['#2e8a4a', '#2f63c9', '#e0782a'][i], s, k_(t, A(8, [0, 1, 3][i])), 1, 40));
  const kx = k_(t, A(8, 10));
  if (kx > 0) { drawStick(ctx, C(KHACH2, { x: 760, y: 1000, s: 300, arms: { L: [.3, -.1], R: [2.2, .3] }, face: { eyes: 'wide', mouth: 'o' } })); drawCross(ctx, 760, 560, 44, kx); }
  codeChip(ctx, 1260, 680, 'không ai chen giữa', k_(t, A(8, 10)), 36, '#c62f28', '#fff');
} });

// 10. the code
SHOTS.push({ start: 40.3, end: 45.9, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 320, 'TokenBucket.allow()', k_(t, A(9, 5)), 54);
  codeChip(ctx, 960, 480, 'if (tokens >= 1) { tokens -= 1; return true; }', k_(t, A(9, 13)), 40, '#221c22', '#fff');
  drawStick(ctx, C(AN, { x: 600, y: 1010, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1320, y: 1010, s: 330, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });
