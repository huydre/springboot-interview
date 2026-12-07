// ---------- shot list: the "Tài khoản của tôi" page, fetched in sequence, in parallel, and with a timeout fallback ----------
// Times are narration seconds; A(line, word) is that spoken word's start (words.js, measured by Whisper).
// Every number on screen is measured on JDK 21: sequential 822 ms, parallel 503 ms, order-service hung -> page after 1012 ms.
const SHOTS = [];
const FLOOR = 935;
const both = (...fs) => (...a) => fs.forEach(f => f && f(...a));
const card = (flip = 1, side = 'L') => inHand(c => drawProfileCard(c, 0, -10, .8), flip, 430, side);
const box = (flip = 1, side = 'R') => inHand(c => drawOrderBox(c, 0, -20, .8), flip, 430, side);
const carry = { L: [.5, -1.2], R: [.5, -1.2] }, rest = { L: [.3, -.1], R: [.3, -.1] };
const hallCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const screen = ctx => ctx.setTransform(1, 0, 0, 1, 0, 0);
function walker(ctx, who, t, keys, o = {}) {
  const r = route(t, keys); const flip = r.moving ? r.dir : (o.face || 1);
  drawStick(ctx, C(who, { x: r.x, y: FLOOR, s: 430, flip, legs: r.moving ? walkLegs(t + (o.ph || 0)) : undefined, arms: r.moving && !o.carry ? walkArms(t + (o.ph || 0)) : o.arms || (o.carry ? carry : rest), prop: o.prop, face: o.face_ || { look: [.6, 0], mouth: 'smile' } }));
  return r;
}
function customer(ctx, t, mood) {
  const f = mood === 'sad' ? { eyes: 'half', mouth: 'frown', look: [.7, -.2] } : mood === 'happy' ? { eyes: 'happy', mouth: 'grin', look: [.7, 0] } : { look: [.7, -.2], mouth: 'flat' };
  const tap = mood === 'sad' ? Math.max(0, Math.sin(t * 14)) * .5 : 0;
  drawStick(ctx, C(KHACH, { x: 120, y: FLOOR, s: 400, legs: { L: [.12, -.05], R: [.12 + tap * .4, -.05 - tap] }, arms: { L: [.3, -.1], R: [1.5, .4] }, face: f }));
  if (mood === 'sad') sweat(ctx, 175, 560, 1, 1);
}
function flyTo(ctx, t, t0, from, to, drawFn) { // item arcs from a hand into the phone
  if (t < t0 || t > t0 + .45) return; const p = ease((t - t0) / .45);
  drawFn(ctx, lerp(from[0], to[0], p), lerp(from[1], to[1], p) - Math.sin(p * Math.PI) * 160, 1 - p * .3);
}
const SLOT1 = [PHONE.x, PHONE.y - 95], SLOT2 = [PHONE.x, PHONE.y + 120];
function hall(ctx, t, o = {}) {
  hallBG(ctx, o.cam || hallCam(t), t);
  drawBooth(ctx, BOOTH1, 'profile-service', o.ms1 === false ? null : '~300 ms', t, { col: '#2f63c9', closed: o.closed1 });
  drawBooth(ctx, BOOTH2, 'order-service', o.ms2 === false ? null : '~500 ms', t, { col: '#e0782a', hang: o.hang2 });
}

// 1. the page and the two things it needs
SHOTS.push({ start: 0, end: 5.75, tr: 'cut', draw(ctx, lt, t) {
  hall(ctx, t);
  drawPhone(ctx, PHONE.x, PHONE.y, { k: pop(t, A(0, 1), .35), hl1: t > A(0, 11) ? fade(t, A(0, 11)) * (1 - fade(t, A(0, 15))) : 0, hl2: fade(t, A(0, 15)) });
  customer(ctx, t, 'wait');
  walker(ctx, AN, t, [[0, HOME_A]], { face_: { look: [-.6, 0], mouth: 'smile' } });
} });

// 2. one person, one trip after the other: 300 + 500 ms
SHOTS.push({ start: 5.75, end: 14.65, tr: 'whip', draw(ctx, lt, t) {
  hall(ctx, t);
  const got1 = 8.3, got2 = 10.75, home = 11.9;
  drawPhone(ctx, PHONE.x, PHONE.y, { prof: fade(t, home + .3), ord: fade(t, home + .4) });
  customer(ctx, t, t > A(2, 0) ? 'sad' : 'wait');
  const holdCard = t > got1 && t < home, holdBox = t > got2 && t < home + .1;
  const r = walker(ctx, AN, t, [[A(1, 0), HOME_A], [7.25, BOOTH1], [A(1, 12), BOOTH1], [9.65, BOOTH2], [got2 + .05, BOOTH2], [home, HOME_A]],
    { carry: holdCard || holdBox, prop: both(holdCard && card(1), holdBox && box(1)) });
  if (t > got1 - .25 && t < got1) drawProfileCard(ctx, BOOTH1, 590, pop(t, got1 - .25));
  if (t > got2 - .25 && t < got2) drawOrderBox(ctx, BOOTH2, 590, pop(t, got2 - .25));
  flyTo(ctx, t, home, [HOME_A - 60, 560], SLOT1, (c, x, y, s) => drawProfileCard(c, x, y, s));
  flyTo(ctx, t, home + .1, [HOME_A + 60, 560], SLOT2, (c, x, y, s) => drawOrderBox(c, x, y, s));
  screen(ctx);
  const now = kf(t, [[6.1, 0], [got1, 300], [got2, 800], [home + .2, 822]], k => k);
  drawTimeBar(ctx, [[0, 300, '#2f63c9', 'profile'], [300, 800, '#e0782a', 'order']], now, t > A(1, 0) ? { at: now, col: t > A(2, 4) ? '#c62f28' : '#5b6472', str: t > A(2, 4) ? '822 ms' : Math.round(now) + ' ms', k: t > A(2, 4) ? pop(t, A(2, 4)) : 1 } : null);
} });

// 3. two people, one trip each, at the same time: the slower one decides, 503 ms
SHOTS.push({ start: 14.65, end: 23.3, tr: 'whip', draw(ctx, lt, t) {
  hall(ctx, t);
  const go = A(3, 10), gotA = 18.6, gotB = 19.5, homeA = 19.75, homeB = 20.6;
  drawPhone(ctx, PHONE.x, PHONE.y, { prof: fade(t, homeA + .3), ord: fade(t, homeB + .3), hl1: t > A(3, 3) && t < go ? .6 : 0, hl2: t > A(3, 3) && t < go ? .6 : 0, ok: t > A(4, 7) + .3 ? pop(t, A(4, 7) + .3) : 0 });
  customer(ctx, t, t > A(4, 7) ? 'happy' : 'wait');
  const hA = t > gotA && t < homeA, hB = t > gotB && t < homeB + .05;
  const calling = t > A(3, 8) && t < go;
  walker(ctx, AN, t, [[go, HOME_A], [go + .95, BOOTH1], [gotA + .05, BOOTH1], [homeA, HOME_A]],
    { carry: hA, prop: hA && card(1, 'L'), arms: calling ? { L: [.3, -.1], R: [2.7, .5 + Math.sin(t * 16) * .3] } : undefined, face_: calling ? { look: [-.6, 0], mouth: 'o' } : undefined, face: t > homeA ? -1 : 1 });
  walker(ctx, BINH, t, [[A(3, 7), -200], [A(3, 9) + .1, 880], [go + .1, 880], [go + 1.2, BOOTH2], [gotB + .05, BOOTH2], [homeB, 950]],
    { carry: hB, prop: hB && box(1), ph: .3, face: t > homeB ? -1 : 1 });
  if (t > gotA - .25 && t < gotA) drawProfileCard(ctx, BOOTH1, 590, pop(t, gotA - .25));
  if (t > gotB - .25 && t < gotB) drawOrderBox(ctx, BOOTH2, 590, pop(t, gotB - .25));
  flyTo(ctx, t, homeA, [HOME_A - 60, 560], SLOT1, (c, x, y, s) => drawProfileCard(c, x, y, s));
  flyTo(ctx, t, homeB, [950, 560], SLOT2, (c, x, y, s) => drawOrderBox(c, x, y, s));
  if (t > A(3, 3) && t < go) { const k = pop(t, A(3, 3)); codeChip(ctx, PHONE.x, 150, 'không cần nhau', k, 34, '#5b6472', '#fff'); }
  screen(ctx);
  const now = kf(t, [[go + .3, 0], [gotA, 300], [gotB, 500], [homeB, 503]], k => k);
  const slow = t > A(4, 5) ? .5 + .5 * Math.sin(t * 10) : 0;
  if (t > go) drawTimeBar(ctx, [[0, 300, '#2f63c9', 'profile'], [0, 500, slow > .7 ? '#f5a35c' : '#e0782a', 'order']], now, { at: now, col: t > A(4, 7) ? '#2e8a4a' : '#5b6472', str: t > A(4, 7) ? '503 ms' : Math.round(now) + ' ms', k: t > A(4, 7) ? pop(t, A(4, 7)) : 1 });
} });

// 4. in Java each trip is a CompletableFuture made by supplyAsync
SHOTS.push({ start: 23.3, end: 28.85, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1);
  const k1 = t > A(5, 7) ? pop(t, A(5, 7)) : 0, k2 = t > A(5, 15) ? pop(t, A(5, 15)) : 0;
  drawCard(ctx, 520, 200, 700, 110, '#2f63c9', 'CompletableFuture<Profile>', k1, 1, 38);
  drawCard(ctx, 1400, 200, 700, 110, '#e0782a', 'CompletableFuture<Orders>', k1, 1, 38);
  codeChip(ctx, 520, 350, 'supplyAsync(() -> getProfile(id))', k2, 34);
  codeChip(ctx, 1400, 350, 'supplyAsync(() -> getOrders(id))', k2, 34);
  drawStick(ctx, C(AN, { x: 520, y: 980, s: 380, arms: carry, prop: card(1, 'L'), face: { look: [.5, -.6], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1400, y: 980, s: 380, flip: -1, arms: carry, prop: box(-1), face: { look: [.5, -.6], mouth: 'smile' } }));
  if (t > A(5, 15)) { const k = fade(t, A(5, 15), .4); ctx.globalAlpha = k; ttext(ctx, 'chạy trên thread khác, trả về CF ngay, không chờ', 960, 480, 38, '#5b6472', null, 0); ctx.globalAlpha = 1; }
} });

// 5. both come back, thenCombine puts the two halves on one page
SHOTS.push({ start: 28.85, end: 32.45, tr: 'whip', draw(ctx, lt, t) {
  hall(ctx, t);
  const g = A(6, 6) + .05;
  drawPhone(ctx, PHONE.x, PHONE.y, { prof: fade(t, g + .45), ord: fade(t, g + .55), ok: t > A(6, 11) ? pop(t, A(6, 11)) : 0 });
  customer(ctx, t, t > g + .5 ? 'happy' : 'wait');
  const holding = t < g;
  drawStick(ctx, C(AN, { x: 760, y: FLOOR, s: 430, flip: -1, arms: holding ? carry : { L: [2.4, .3], R: [2.4, .3] }, prop: holding && card(-1, 'L'), face: { look: [.6, 0], mouth: holding ? 'smile' : 'grin' } }));
  drawStick(ctx, C(BINH, { x: 960, y: FLOOR, s: 430, flip: -1, arms: holding ? carry : { L: [2.4, .3], R: [2.4, .3] }, prop: holding && box(-1), face: { look: [.6, 0], mouth: holding ? 'smile' : 'grin' } }));
  codeChip(ctx, 780, 250, 'thenCombine', t > A(6, 3) ? pop(t, A(6, 3)) : 0, 46);
  flyTo(ctx, t, g, [700, 560], SLOT1, (c, x, y, s) => drawProfileCard(c, x, y, s));
  flyTo(ctx, t, g + .1, [900, 560], SLOT2, (c, x, y, s) => drawOrderBox(c, x, y, s));
  if (t > A(6, 11)) sparkle(ctx, PHONE.x + 120, PHONE.y - 240, 46 * Math.abs(Math.sin(t * 5)), 1);
} });

// 6. order-service hangs; Binh waits, then gives up when his 1-second alarm rings
SHOTS.push({ start: 32.45, end: 40.0, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2.5); const push = ease(fade(t, 32.6, 1.2));
  const cam = { x: lerp(960, 1380, push) + hh[0], y: lerp(540, 560, push) + hh[1], z: lerp(1, 1.3, push) };
  hall(ctx, t, { cam, hang2: t > A(7, 6) });
  const ring = A(8, 6) + .1, leave = A(8, 10);
  const clockUp = t > A(8, 4);
  walker(ctx, BINH, t, [[leave, 1440], [leave + 1.2, 900]], {
    face: 1, ph: .2,
    arms: clockUp && t < leave ? { L: [.3, -.1], R: [2.2, .3] } : t > leave ? { L: [1.2, -.4], R: [1.2, -.4] } : rest,
    prop: clockUp && t < leave + .1 && inHand(c => { const sh = t > ring && t < ring + .6 ? shake(t, 8, 4) : [0, 0]; c.translate(sh[0], sh[1]); drawClock(c, 0, -40, 38, t); }, 1),
    face_: t > leave ? { eyes: 'half', mouth: 'flat', look: [-.6, 0] } : t > A(7, 9) ? { eyes: 'half', mouth: 'frown', look: [.6, -.4] } : { look: [.6, -.4], mouth: 'flat' } });
  if (t > A(7, 9) && t < leave) sweat(ctx, 1500, 560, 1.2, 1);
  if (t > ring && t < ring + .5) burst(ctx, 1590, 470, 70 * (1 - fade(t, ring, .5)), 10, '#ffd23a', 4);
  screen(ctx);
  const now = kf(t, [[32.6, 0], [A(8, 0), 700], [ring, 1000]], k => k);
  drawTimeBar(ctx, [[0, 1100, '#e0782a', 'order (treo)']], Math.min(now, 1000), { at: Math.min(now, 1000), col: t > ring ? '#c62f28' : '#5b6472', str: t > ring ? 'hết 1 giây' : Math.round(now) + ' ms', k: t > ring ? pop(t, ring) : 1 });
} });

// 7. the page still opens after about a second, the orders box says it could not load
SHOTS.push({ start: 40.0, end: 44.05, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 2); hall(ctx, t, { cam: { x: 600 + hh[0], y: 480 + hh[1], z: 1.18 } });
  drawPhone(ctx, PHONE.x, PHONE.y, { k: t > A(9, 2) ? 1 + .06 * Math.sin(clamp((t - A(9, 2)) / .3) * Math.PI) : 1, prof: 1, hl2: t > A(9, 7) ? fade(t, A(9, 7)) * (1 - fade(t, A(9, 11) + .4)) : 0, fail: fade(t, A(9, 11), .35) });
  customer(ctx, t, 'wait');
  walker(ctx, AN, t, [[0, HOME_A]], { face: -1, face_: { look: [.6, 0], mouth: 'smile' } });
  walker(ctx, BINH, t, [[0, 920]], { face: -1, arms: { L: [1.2, -.4], R: [1.2, -.4] }, face_: { look: [.6, 0], mouth: 'flat' } });
  screen(ctx);
  drawTimeBar(ctx, [[0, 300, '#2f63c9', 'profile'], [0, 1000, '#e0782a', 'order: hết giờ']], 1012, { at: 1012, col: '#2f63c9', str: '1012 ms', k: t > A(9, 4) ? pop(t, A(9, 4)) : 0 });
} });

// 8. that alarm in code
SHOTS.push({ start: 44.05, end: 47.85, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx, '#e6f0fb'); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 + lt * .02 }, 1);
  const kc = t > A(10, 2) ? pop(t, A(10, 2)) : 0, kk = t > A(10, 6) ? pop(t, A(10, 6)) : 0;
  if (kc > 0) { ctx.save(); ctx.translate(250, 330); ctx.scale(kc, kc); drawClock(ctx, 0, 0, 80, t); ctx.restore(); }
  if (kk > 0) {
    ctx.save(); ctx.translate(1010, 330); ctx.scale(kk, kk);
    rrect(ctx, -560, -120, 1120, 240, 30); fillStroke(ctx, '#221c22', 0);
    ttext(ctx, 'ordersCf.completeOnTimeout(', -510, -38, 48, '#ffd23a', INK, 0, 'left');
    ttext(ctx, '    Orders.empty(), 1, SECONDS)', -510, 42, 48, '#ffffff', INK, 0, 'left');
    ctx.restore();
  }
  if (t > A(10, 6) + .4) { ctx.globalAlpha = fade(t, A(10, 6) + .4, .4); ttext(ctx, 'quá 1 giây: dùng danh sách rỗng', 1010, 520, 36, '#5b6472', null, 0); ctx.globalAlpha = 1; }
  drawStick(ctx, C(BINH, { x: 1640, y: 980, s: 360, flip: -1, arms: { L: [.3, -.1], R: [2.3, .3] }, prop: inHand(c => drawClock(c, 0, -40, 38, t), -1), face: { look: [.6, -.3], mouth: 'smile' } }));
} });

// 9. the profile is required: without it there is no page
SHOTS.push({ start: 47.85, end: 53.4, tr: 'cut', draw(ctx, lt, t) {
  hall(ctx, t, { closed1: fade(t, A(11, 1), .5) });
  const req = t > A(11, 6) ? pop(t, A(11, 6)) : 0;
  drawPhone(ctx, PHONE.x, PHONE.y, { hl1: req ? .7 * (1 - fade(t, A(11, 11))) : 0, err: fade(t, A(11, 11), .35) });
  customer(ctx, t, t > A(11, 11) ? 'sad' : 'wait');
  walker(ctx, AN, t, [[A(11, 0), BOOTH1 - 40], [A(11, 8), BOOTH1 - 40], [A(11, 8) + 1.1, HOME_A]], { face: -1,
    arms: t > A(11, 8) + 1.1 ? { L: [1.25, -.5], R: [1.25, -.5] } : rest, face_: t > A(11, 1) + .4 ? { eyes: 'half', mouth: 'frown', look: [-.6, 0] } : { look: [.6, -.3], mouth: 'flat' } });
  drawCross(ctx, BOOTH1, 440, 70, t > A(11, 6) ? pop(t, A(11, 6)) : 0);
  codeChip(ctx, PHONE.x + 290, PHONE.y - 180, 'bắt buộc', req, 32, '#c62f28', '#fff');
  codeChip(ctx, 1380, 150, 'không fallback: báo lỗi', t > A(11, 13) ? pop(t, A(11, 13)) : 0, 40, '#221c22', '#fff');
} });
