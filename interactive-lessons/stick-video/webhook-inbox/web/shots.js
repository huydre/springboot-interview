// ---------- shot list: a webhook is retried, arrives twice, and is acknowledged only after it is stored ----------
// Measured in lesson api-reliability (JDK 21): backoff waits 863, 1683, 2617, 5108, 13324, 30453 ms (base 1 s, cap 60 s);
// evt_1 received 3 times and evt_2 once -> 2 applied. The inbox table and worker are described, not run, in the lesson.
const SHOTS = [];
const officeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const paperCam = (ctx, t, col) => { paperBG(ctx, col); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1); };
const k_ = (t, t0) => t > t0 ? pop(t, t0) : 0;
const GX = 300, DX = 1250;
const courier = (ctx, o = {}) => drawStick(ctx, C(GW, { x: GX, y: 935, s: 400, arms: o.arms || { L: [.3, -.1], R: [.3, -.1] }, face: o.face || { look: [.6, 0], mouth: 'smile' } }));
const receiver = (ctx, o = {}) => drawStick(ctx, C(BINH, { x: DX, y: 900, s: 400, flip: -1, arms: o.arms || { L: [.3, -.1], R: [.3, -.1] }, face: o.face || { look: [-.6, 0], mouth: 'smile' } }));
function fly(ctx, t, t0, label, from, to, d = .6) { if (t < t0) return false; const p = clamp((t - t0) / d); if (p >= 1) return true; evtEnv(ctx, lerp(from[0], to[0], p), lerp(from[1], to[1], p) - Math.sin(p * Math.PI) * 140, label, .8); return false; }
function office(ctx, t, deskSign = 'Bình: shop nhận') { officeBG(ctx, officeCam(t), t); codeChip(ctx, GX, 290, 'cổng thanh toán', 1, 30, '#3fa35b', '#fff'); }

// 1-2. the gateway reports a payment; Binh takes too long, the gateway times out and sends again
SHOTS.push({ start: 0, end: 9.4, tr: 'cut', draw(ctx, lt, t) {
  office(ctx, t);
  const busy = t > A(1, 0);
  receiver(ctx, { arms: busy ? { L: [1.3 + Math.sin(t * 14) * .3, -.4], R: [1.3 + Math.cos(t * 14) * .3, -.4] } : undefined, face: busy ? { look: [0, .5], mouth: 'flat' } : undefined });
  drawDesk(ctx, DX, 'Bình: shop nhận', '#e0782a');
  courier(ctx, { arms: t > A(0, 2) && t < A(0, 5) || t > A(1, 12) && t < A(1, 14) ? { L: [.3, -.1], R: [1.6, .2] } : undefined, face: t > A(1, 10) ? { look: [.6, 0], mouth: 'flat' } : undefined });
  if (fly(ctx, t, A(0, 3), 'đã trả', [GX + 110, 620], [DX - 40, 740]) && !busy) evtEnv(ctx, DX - 40, 740, 'đã trả', .8);
  if (busy) { evtEnv(ctx, DX - 40, 740, 'đã trả', .8); for (let i = 0; i < 3; i++) { const p = (t * 1.5 + i / 3) % 1; ctx.globalAlpha = 1 - p; ttext(ctx, '…', DX + 60, 430 - p * 60, 60, INK); ctx.globalAlpha = 1; } }
  codeChip(ctx, 760, 360, 'webhook', k_(t, A(0, 17)), 40, '#221c22', '#fff');
  if (t > A(1, 5)) { drawClock(ctx, GX, 200, 50, t * 3); }
  codeChip(ctx, GX + 220, 200, 'timeout', k_(t, A(1, 10)), 32, '#c62f28', '#fff');
  fly(ctx, t, A(1, 13), 'gửi lại', [GX + 110, 620], [DX - 140, 740]);
  if (t > A(1, 13) + .6) evtEnv(ctx, DX - 140, 740, 'gửi lại', .8);
} });

// 3. retries spread out, with a little randomness (measured)
SHOTS.push({ start: 9.4, end: 16.3, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t, '#e6f0fb');
  const ms = [863, 1683, 2617, 5108, 13324, 30453], ts = [A(2, 12), A(2, 15), A(2, 18) - .35, A(2, 18), A(2, 20), A(2, 22)];
  line(ctx, 200, 560, 1760, 560, 8, '#5b6472');
  ms.forEach((m, i) => { const x = 200 + Math.log10(m / 500) * 1560 / Math.log10(30453 / 500) * .97, k = k_(t, ts[i]); if (k <= 0) return;
    circle(ctx, x, 560, 22 * k); fillStroke(ctx, '#e0782a', 5); codeChip(ctx, x, i % 2 ? 680 : 440, `${m} ms`, k, 30, '#221c22', '#fff'); });
  codeChip(ctx, 960, 220, 'thử lại thưa dần + ngẫu nhiên (jitter)', k_(t, A(2, 4)), 42);
  ttext(ctx, 'đã chạy: gốc 1 s, trần 60 s', 960, 860, 32, '#5b6472');
} });

// 4-5. the same event arrives several times; Binh applies each event id once
SHOTS.push({ start: 16.3, end: 30.2, tr: 'whip', draw(ctx, lt, t) {
  office(ctx, t);
  receiver(ctx, { arms: { L: [.3, -.1], R: [1.4, -.3] }, face: { look: [-.6, .3], mouth: 'smile' } });
  drawDesk(ctx, DX, 'Bình: shop nhận', '#e0782a');
  courier(ctx, { arms: { L: [.3, -.1], R: [1.6, .2] } });
  const arr = [['evt_1', A(3, 9)], ['evt_1', A(3, 10)], ['evt_2', A(4, 9)], ['evt_1', A(4, 6)]].sort((a, b) => a[1] - b[1]);
  let seen = new Set(), applied = 0, dup = 0;
  arr.forEach(([id, t0], i) => {
    const landed = fly(ctx, t, t0, id, [GX + 110, 620], [760, 700]);
    if (!landed) return;
    const isDup = seen.has(id); seen.add(id); if (isDup) dup++; else applied++;
    if (t < t0 + 1.0) { evtEnv(ctx, 760, 700, id, .8); if (isDup) drawCross(ctx, 760, 620, 34, pop(t, t0 + .6)); else drawCheck(ctx, 760, 620, 34, pop(t, t0 + .6)); }
  });
  book(ctx, 1640, 420, [...seen].map(id => `${id} ✓`), 1, 'đã áp dụng');
  codeChip(ctx, 760, 200, `áp dụng ${applied} · bỏ trùng ${dup}`, applied ? 1 : 0, 34, '#221c22', '#fff');
  codeChip(ctx, 760, 300, 'đã chạy: chỉ áp dụng 2', k_(t, A(4, 20)), 32, '#2e8a4a', '#fff');
  codeChip(ctx, 1640, 220, 'chống trùng theo event id', k_(t, A(5, 6)), 32, '#2f63c9', '#fff');
} });

// 6. what a 2xx means
SHOTS.push({ start: 30.2, end: 34.9, tr: 'whip', draw(ctx, lt, t) {
  paperCam(ctx, t);
  codeChip(ctx, 960, 300, 'khi nào trả 2xx?', k_(t, A(6, 1)), 48, '#221c22', '#fff');
  codeChip(ctx, 960, 470, '2xx = "tôi đã nhận, đừng gửi lại"', k_(t, A(6, 10)), 46);
  drawStick(ctx, C(GW, { x: 420, y: 1010, s: 330, face: { look: [.6, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1500, y: 1010, s: 330, flip: -1, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [-.6, -.4], mouth: 'smile' } }));
} });

// 7. the receptionist writes the parcel into the handover book before signing
SHOTS.push({ start: 34.9, end: 39.0, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  drawStick(ctx, C(CHI, { x: 960, y: 900, s: 400, arms: t > A(7, 3) && t < A(7, 11) ? { L: [.3, -.1], R: [1.3 + Math.sin(t * 16) * .15, -.5] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [0, .5], mouth: 'smile' } }));
  drawDesk(ctx, 960, 'lễ tân', '#7a4bc4');
  book(ctx, 1500, 420, t > A(7, 4) ? ['kiện #12: đã nhận'] : [], k_(t, A(7, 3)));
  drawStick(ctx, C(GW, { x: 380, y: 935, s: 400, arms: { L: [1.5, .1], R: [1.5, .1] }, face: { look: [.6, 0], mouth: 'smile' } }));
  parcelBox(ctx, 520, 640);
  codeChip(ctx, 960, 200, 'ghi sổ trước, ký nhận sau', k_(t, A(7, 10)), 36, '#221c22', '#fff');
  drawCheck(ctx, 1500, 600, 38, k_(t, A(7, 12)));
} });
function parcelBox(ctx, x, y) { rrect(ctx, x - 70, y - 55, 140, 110, 8); fillStroke(ctx, '#d9a86a', 5); line(ctx, x, y - 55, x, y + 55, 5, '#a8743a'); }

// 8. store in webhook_inbox, commit, then answer 200
SHOTS.push({ start: 39.0, end: 43.05, tr: 'whip', draw(ctx, lt, t) {
  office(ctx, t);
  receiver(ctx, { face: { look: [.6, 0], mouth: 'smile' } }); drawDesk(ctx, DX, 'Bình: shop nhận', '#e0782a');
  courier(ctx);
  drawDB(ctx, 1680, 560, [t > A(8, 3) + .5 && { label: 'evt_1', col: t > A(8, 8) ? '#c9f0d3' : '#fff' }]);
  fly(ctx, t, A(8, 1), 'evt_1', [DX - 40, 700], [1680, 480], .5);
  codeChip(ctx, 1680, 250, 'webhook_inbox', k_(t, A(8, 5)), 30, '#5b6472', '#fff');
  codeChip(ctx, 1680, 820, 'COMMIT', k_(t, A(8, 8)), 34, '#2e8a4a', '#fff');
  if (fly(ctx, t, A(8, 12), '200', [DX - 40, 640], [GX + 110, 620], .6)) { evtEnv(ctx, GX + 110, 620, '200', .8, '#c9f0d3'); }
} });

// 9. a worker processes from the inbox later; a restart does not lose it
SHOTS.push({ start: 43.05, end: 48.6, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const restart = t > A(9, 10) && t < A(9, 14) + .3;
  drawDB(ctx, 960, 560, [{ label: 'evt_1', col: '#c9f0d3' }, { label: 'evt_2', col: '#c9f0d3' }]);
  codeChip(ctx, 960, 250, 'webhook_inbox', 1, 30, '#5b6472', '#fff');
  if (restart) { ctx.save(); ctx.globalAlpha = .55 + .3 * Math.sin(t * 20); ctx.fillStyle = '#1d2230'; ctx.fillRect(-200, -200, 2400, 1500); ctx.restore(); ttext(ctx, 'khởi động lại…', 960, 160, 48, '#fff'); }
  drawStick(ctx, C(AN, { x: 1450, y: 935, s: 400, flip: -1, arms: { L: [1.6, .1], R: [.3, -.1] }, face: { look: [-.6, 0], mouth: 'smile' } }));
  codeChip(ctx, 1450, 290, 'worker: xử lý sau', k_(t, A(9, 3)), 32, '#2f63c9', '#fff');
  codeChip(ctx, 960, 860, 'sổ vẫn còn', k_(t, A(9, 15)), 36, '#2e8a4a', '#fff');
} });

// 10. the wrong order: answer 200 first, crash before storing, the event is gone
SHOTS.push({ start: 48.6, end: 53.0, tr: 'whip', draw(ctx, lt, t) {
  office(ctx, t);
  const crash = A(10, 6);
  receiver(ctx, { face: t > crash ? { eyes: 'spiral', mouth: 'o' } : { look: [-.6, 0], mouth: 'smile' } }); drawDesk(ctx, DX, 'Bình: shop nhận', '#e0782a');
  courier(ctx, { face: { look: [.6, 0], mouth: 'smile' } });
  if (fly(ctx, t, A(10, 0), '200', [DX - 40, 640], [GX + 110, 620], .5)) evtEnv(ctx, GX + 110, 620, '200', .8, '#c9f0d3');
  if (t < A(10, 11)) evtEnv(ctx, DX - 40, 740, 'evt_3', .8); else { ctx.globalAlpha = clamp(1 - (t - A(10, 11)) / .6); evtEnv(ctx, DX - 40, 740 - (t - A(10, 11)) * 80, 'evt_3', .8); ctx.globalAlpha = 1; }
  if (t > crash && t < crash + .6) burst(ctx, DX, 450, 90 * (1 - fade(t, crash, .6)), 10, '#e0392f', 6);
  codeChip(ctx, DX, 200, 'chết trước khi lưu', k_(t, crash), 34, '#c62f28', '#fff');
  codeChip(ctx, 760, 360, 'mất sự kiện', k_(t, A(10, 11)), 40, '#c62f28', '#fff');
} });
