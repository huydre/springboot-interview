// ---------- shot list: core 2, queue 10, max 4, twenty customers; the queue fills before extra counters open ----------
// Times are narration seconds; A(line, word) is that spoken word's start (words.js, measured by Whisper).
// Measured on JDK 21 with this config and 20 slow tasks: 1-2 run, 3-12 queue, 13-14 get new threads, 15-20 rejected,
// start order 1, 2, 13, 14, 3, 4, ... 12.
const SHOTS = [];
const bankCam = t => { const hh = handheld(t, 2.5); return { x: 950 + hh[0], y: 600 + hh[1], z: 1.12 }; };
const CROWD = Array.from({ length: 20 }, (_, i) => [118 + (i % 4) * 58, 480 + Math.floor(i / 4) * 92]);
const AT_COUNTER = i => [COUNTERS[i], 700], AT_SEAT = i => [SEATS[i], 690];
const TEMP2 = { cols: PAL.green, hat: 'cap', hatCol: '#2d7a44', belt: false };
const STAFF = [AN, BINH, SPARE, TEMP2];
function hop(t, t0, from, to, d = .55) { // arc from one spot to another
  if (t <= t0) return from; if (t >= t0 + d) return to; const p = ease((t - t0) / d);
  return [lerp(from[0], to[0], p), lerp(from[1], to[1], p) - Math.sin(p * Math.PI) * 120];
}

// 1. the bank: 2 core counters, a 10-seat bench, 2 spare counters
SHOTS.push({ start: 0, end: 11.7, tr: 'cut', draw(ctx, lt, t) {
  bankBG(ctx, bankCam(t), t);
  const kc = t > A(0, 4) - .3 ? pop(t, A(0, 4) - .3) : 0, ks = t > A(2, 1) ? pop(t, A(2, 1)) : 0;
  COUNTERS.forEach((x, i) => {
    const k = i < 2 ? kc : ks; if (k <= 0) return;
    ctx.save(); ctx.translate(x, 800); ctx.scale(k, k); ctx.translate(-x, -800);
    drawCounter(ctx, x, i < 2 ? (t > A(0, 7 + 2 * i) ? STAFF[i] : null) : null, t, { open: i < 2 ? 1 : 0 });
    ctx.restore();
  });
  drawBench(ctx, t > A(1, 0) ? pop(t, A(1, 0)) : 0);
  codeChip(ctx, 1280, 320, 'core = 2 thread', t > A(0, 12) ? pop(t, A(0, 12)) : 0, 36, '#2f63c9', '#fff');
  codeChip(ctx, 780, 680, 'queue = 10 chỗ', t > A(1, 7) ? pop(t, A(1, 7)) : 0, 36, '#2e8a4a', '#fff');
  codeChip(ctx, 1455, 230, 'max = 4 quầy', t > A(2, 12) ? pop(t, A(2, 12)) : 0, 36, '#7a4bc4', '#fff');
  if (t > A(2, 3)) { const k = pop(t, A(2, 3)); codeChip(ctx, 1640, 320, 'dự phòng', k, 28, '#5b6472', '#fff'); }
} });

// 2. twenty customers at once: counters, bench, spare counters, rejected at the door
SHOTS.push({ start: 11.7, end: 31.35, tr: 'whip', draw(ctx, lt, t) {
  bankBG(ctx, bankCam(t), t);
  const openSpare = fade(t, A(6, 6), .5);
  COUNTERS.forEach((x, i) => drawCounter(ctx, x, STAFF[i], t, { open: i < 2 ? 1 : openSpare, label: i < 2 ? 'core' : 'dự phòng', labelCol: i < 2 ? '#2f63c9' : '#7a4bc4' }));
  const full = t > A(6, 0) && t < A(6, 6) ? .5 + .5 * Math.sin((t - A(6, 0)) * 12) : 0;
  drawBench(ctx, 1, full);
  if (t > A(6, 0) && t < A(6, 6) + .6) codeChip(ctx, 780, 590, 'ghế đầy', pop(t, A(6, 0)) * (1 - fade(t, A(6, 6) + .3)), 34, '#c62f28', '#fff');
  const crowdK = t > A(3, 1) ? pop(t, A(3, 1)) : 0;
  const glow = t > A(8, 2) ? .5 + .5 * Math.sin(t * 6) : 0;
  for (let n = 1; n <= 20; n++) {
    const home = CROWD[n - 1]; let p = home, mood = 'ok', alpha = crowdK, g = 0;
    if (n <= 2) p = hop(t, A(4, 0) + (n - 1) * .15, home, AT_COUNTER(n - 1));
    else if (n <= 12) p = hop(t, A(5, 0) + (n - 3) * .13, home, AT_SEAT(n - 3));
    else if (n <= 14) p = hop(t, A(6, 12) + (n - 13) * .2, home, AT_COUNTER(n - 11));
    else { // to the door, bounced back, then gone
      const t0 = A(7, 0) + (n - 15) * .17;
      p = t < t0 + .35 ? hop(t, t0, home, [DOOR - 10, 600], .35) : hop(t, t0 + .35, [DOOR - 10, 600], [home[0], home[1] + 30], .4);
      if (t > t0 + .35) { mood = 'sad'; alpha *= 1 - fade(t, A(8, 0) - .3, .6); }
    }
    if (n === 13 || n === 3) g = glow;
    drawCustomer(ctx, p[0], p[1], n, { mood, alpha, glow: g, col: n >= 15 && t > A(7, 0) ? '#c62f28' : n >= 13 ? '#7a4bc4' : n <= 2 ? '#2f63c9' : '#2e8a4a' });
  }
  if (t > A(7, 0) && t < A(8, 0)) { for (let n = 15; n <= 20; n++) { const t0 = A(7, 0) + (n - 15) * .17 + .3; if (t > t0) drawCross(ctx, DOOR, 600, 34, pop(t, t0) * (1 - fade(t, A(8, 0) - .4, .4))); } }
  codeChip(ctx, 640, 300, 'RejectedExecutionException', t > A(7, 7) ? pop(t, A(7, 7)) * (1 - fade(t, A(8, 0), .3)) : 0, 34, '#c62f28', '#fff');
  if (t > A(8, 2)) { const k = pop(t, A(8, 2)); codeChip(ctx, 1550, 300, '13: phục vụ ngay', k, 28, '#7a4bc4', '#fff'); }
  if (t > A(8, 12)) { const k = pop(t, A(8, 12)); codeChip(ctx, SEATS[0] + 40, 600, '3: vẫn chờ', k, 28, '#2e8a4a', '#fff'); }
  if (t > A(8, 14)) codeChip(ctx, 780, 230, 'thứ tự bắt đầu: 1, 2, 13, 14, 3, 4, …', pop(t, A(8, 14)), 34, '#221c22', '#ffd23a');
} });

// 3. the rule: core, then queue, then extra threads up to max, then reject
SHOTS.push({ start: 31.35, end: 34.75, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx, '#e6f0fb'); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1);
  const steps = [['① core', '#2f63c9', A(9, 0)], ['② queue', '#2e8a4a', A(9, 1)], ['③ max', '#7a4bc4', A(9, 8)], ['④ reject', '#c62f28', A(9, 9)]];
  steps.forEach(([s, col, t0], i) => {
    const x = 330 + i * 420, k = t > t0 ? pop(t, t0) : 0;
    drawCard(ctx, x, 420, 330, 140, col, s, k, 1, 56);
    if (i > 0 && k > 0) { line(ctx, x - 250, 420, x - 185, 420, 10); path(ctx, [[x - 172, 420], [x - 196, 402], [x - 196, 438]]); fillStroke(ctx, INK, 4); }
  });
  if (t > A(9, 2)) { const k = fade(t, A(9, 2), .4); ctx.globalAlpha = k; ttext(ctx, 'queue đầy rồi mới thêm thread', 960, 600, 44, '#5b6472', null, 0); ctx.globalAlpha = 1; }
  drawStick(ctx, C(AN, { x: 200, y: 1000, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.5], mouth: 'smile' } }));
} });

// 4. an unbounded queue: the bench never fills, spare counters never open, memory runs out
SHOTS.push({ start: 34.75, end: 42.3, tr: 'whip', draw(ctx, lt, t) {
  bankBG(ctx, bankCam(t), t);
  const web = fade(t, A(10, 13), 1.2);
  COUNTERS.forEach((x, i) => drawCounter(ctx, x, STAFF[i], t, { open: i < 2 ? 1 : 0, web: i < 2 ? 0 : web, face: i < 2 ? { eyes: 'half', mouth: 'frown', look: [0, .2] } : undefined, label: i < 2 ? 'core' : 'dự phòng', labelCol: i < 2 ? '#2f63c9' : '#7a4bc4' }));
  // a bench that keeps growing to the left: the conveyor never fills
  const off = (lt * 70) % 68;
  ctx.save(); rrect(ctx, -400, 760, 1500, 26, 8); fillStroke(ctx, '#b07a44', 5); ctx.restore();
  for (let i = 0; i < 24; i++) { const x = 1082 - i * 68 + off; if (x < -60) continue; drawCustomer(ctx, x, 690, '', { col: '#2e8a4a', s: .95, mood: lt > 3 ? 'sad' : 'ok' }); }
  drawCustomer(ctx, COUNTERS[0], 700, '', { col: '#2f63c9' }); drawCustomer(ctx, COUNTERS[1], 700, '', { col: '#2f63c9' });
  codeChip(ctx, 560, 600, 'hàng chờ không giới hạn', t > A(10, 3) ? pop(t, A(10, 3)) : 0, 34, '#2e8a4a', '#fff');
  // heap bar
  const fill = clamp((t - A(10, 0)) / (A(10, 25) - A(10, 0)));
  if (t > A(10, 0)) {
    rrect(ctx, 560, 190, 800, 70, 20); fillStroke(ctx, '#fff', 6); ttext(ctx, 'Heap', 530, 225, 36, INK, INK, 0, 'right');
    rrect(ctx, 572, 202, 776 * fill, 46, 14); fillStroke(ctx, fill > .8 ? '#e0392f' : fill > .5 ? '#f2b52a' : '#3fa35b', 4);
  }
  codeChip(ctx, 760, 310, 'OutOfMemoryError', t > A(10, 25) ? pop(t, A(10, 25)) : 0, 44, '#c62f28', '#fff');
} });
