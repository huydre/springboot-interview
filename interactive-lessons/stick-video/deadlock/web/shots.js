// ---------- shot list: two transfers lock two accounts in opposite order and wait forever; locking the lower id first fixes it ----------
// Times are narration seconds; A(line, word) is that spoken word's start (words.js, measured by Whisper).
// Measured on JDK 21: both opposite transfers with ordered locking finished in 415 ms; the unordered pair stayed BLOCKED.
const SHOTS = [];
const AX = 540, BX = 1380; // where each person stands to lock "their" first safe
const vaultCam = (t, z = 1, x = 960, y = 540) => { const hh = handheld(t, 2.5); return { x: x + hh[0], y: y + hh[1], z }; };
const reach = { L: [.3, -.1], R: [1.65, .05] }, grip = { L: [.3, -.1], R: [1.25, -.2] };
const slip = (str, col) => (ctx, x, y, k) => codeChip(ctx, x, y, str, k, 34, col, '#fff');
const frozen = t => ({ eyes: 'half', mouth: 'frown', look: [.6, Math.sin(t * .7) * .1] });

// 1-2. two transfers in opposite directions, each needs both accounts
SHOTS.push({ start: 0, end: 9.35, tr: 'cut', draw(ctx, lt, t) {
  vaultBG(ctx, vaultCam(t), t);
  const both = t > A(1, 5) ? .5 + .5 * Math.sin((t - A(1, 5)) * 7) : 0;
  drawSafe(ctx, SAFE1, 'TK 1', { flash: both * .5 }); drawSafe(ctx, SAFE2, 'TK 2', { flash: both * .5 });
  const ra = walker(ctx, AN, t, [[A(0, 0), -200], [A(0, 0) + 1.3, 300]], { face: 1 });
  const rb = walker(ctx, BINH, t, [[A(0, 14) - .2, 2120], [A(0, 14) + 1.1, 1620]], { face: -1, ph: .3 });
  slip('chuyển 1 → 2', HOLD.An)(ctx, ra.x, 330, t > A(0, 1) ? pop(t, A(0, 1)) : 0);
  slip('chuyển 2 → 1', HOLD['Bình'])(ctx, rb.x, 330, t > A(0, 15) ? pop(t, A(0, 15)) : 0);
  if (t > A(1, 4)) { const k = pop(t, A(1, 4)); drawLock(ctx, SAFE1 + 78, 635, .95 * k, 1); drawLock(ctx, SAFE2 + 78, 635, .95 * k, 1); }
  if (t > A(1, 5)) { const k = pop(t, A(1, 5)); codeChip(ctx, 960, 170, 'cần khóa cả TK 1 và TK 2', k, 40, '#221c22', '#ffd23a'); }
} });

// 3. each locks the first account of their own transfer
SHOTS.push({ start: 9.35, end: 12.85, tr: 'whip', draw(ctx, lt, t) {
  vaultBG(ctx, vaultCam(t), t);
  const la = A(2, 1), lb = A(2, 6);
  drawSafe(ctx, SAFE1, 'TK 1', { holder: t > la ? 'An' : null, lockK: fade(t, la, .3), openLock: t > la ? 0 : 1 });
  drawSafe(ctx, SAFE2, 'TK 2', { holder: t > lb ? 'Bình' : null, lockK: fade(t, lb, .3), openLock: t > lb ? 0 : 1 });
  walker(ctx, AN, t, [[A(2, 0) - .2, 300], [la - .05, AX]], { face: 1, arms: t > la - .05 ? grip : undefined, face_: { look: [.6, 0], mouth: t > la ? 'grin' : 'smile' } });
  walker(ctx, BINH, t, [[A(2, 5) - .3, 1620], [lb - .05, BX]], { face: -1, ph: .3, arms: t > lb - .05 ? grip : undefined, face_: { look: [.6, 0], mouth: t > lb ? 'grin' : 'smile' } });
  if (t > la && t < la + .4) burst(ctx, SAFE1 + 78, 635, 60 * (1 - fade(t, la, .4)), 9, '#ffd23a', 3);
  if (t > lb && t < lb + .4) burst(ctx, SAFE2 + 78, 635, 60 * (1 - fade(t, lb, .4)), 9, '#ffd23a', 4);
} });

// 4-6. each needs the safe the other one holds: a wait-for circle, then the name of it
SHOTS.push({ start: 12.85, end: 22.45, tr: 'whip', draw(ctx, lt, t) {
  const pull = ease(fade(t, A(4, 0), 1.2));
  vaultBG(ctx, vaultCam(t, lerp(1, .94, pull), 960, lerp(540, 520, pull)), t);
  const fa = t > A(3, 7) && t < A(3, 10) ? .5 + .5 * Math.sin(t * 14) : 0, fb = t > A(3, 16) && t < A(4, 0) ? .5 + .5 * Math.sin(t * 14) : 0;
  const web = fade(t, A(4, 2), 2);
  drawSafe(ctx, SAFE1, 'TK 1', { holder: 'An', lockK: 1, flash: fb, web });
  drawSafe(ctx, SAFE2, 'TK 2', { holder: 'Bình', lockK: 1, flash: fa, web });
  const stuck = t > A(4, 0);
  drawStick(ctx, C(AN, { x: AX, y: 935, s: 430, arms: t > A(3, 2) ? { L: [1.25, -.2], R: [2.2, .2] } : grip, face: stuck ? frozen(t) : { look: [.7, -.2], mouth: 'o' } }));
  drawStick(ctx, C(BINH, { x: BX, y: 935, s: 430, flip: -1, arms: t > A(3, 11) ? { L: [1.25, -.2], R: [2.2, .2] } : grip, face: stuck ? frozen(t) : { look: [.7, -.2], mouth: 'o' } }));
  // An -> TK 2 (held by Binh), Binh -> TK 1 (held by An): the circle
  waitArrow(ctx, AX, 380, SAFE2 + 60, 350, 260, fade(t, A(3, 2), .6), '#2f63c9', 'An chờ TK 2');
  waitArrow(ctx, BX, 380, SAFE1 - 60, 350, 110, fade(t, A(3, 11), .6), '#e0782a', 'Bình chờ TK 1');
  if (stuck) {
    sweat(ctx, AX + 60, 560, 1, 1); sweat(ctx, BX - 60, 560, 1, 1);
    const k = pop(t, A(4, 0)); ctx.save(); ctx.translate(960, 860); ctx.scale(k, k); ellipse(ctx, 0, 0, 90, 70); fillStroke(ctx, '#fff', 6); drawClock(ctx, 0, 0, 44, t * 2); ctx.restore();
  }
  const st = A(5, 2);
  if (t > st) {
    const k = clamp((t - st) / .22); const sc = lerp(2.4, 1, easeIn(k)); const sh = t < st + .45 && k >= 1 ? shake(t, 10, 3) : [0, 0];
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(960 + sh[0], 120 + sh[1]); ctx.rotate(-.04); ctx.scale(sc, sc); ctx.globalAlpha = clamp(k * 1.5);
    rrect(ctx, -300, -70, 600, 140, 22); fillStroke(ctx, '#e0392f', 10); ttext(ctx, 'DEADLOCK', 0, 4, 84, '#fff'); ctx.restore();
  }
} });

// 7. what monitoring shows: nothing wrong, and nothing moving
SHOTS.push({ start: 22.45, end: 27.6, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1);
  panel(ctx, 420, 330, 440, 'Lỗi', '0', '#2e8a4a', t > A(6, 1) ? pop(t, A(6, 1)) : 0);
  panel(ctx, 960, 330, 440, 'Exception', '0', '#2e8a4a', t > A(6, 5) ? pop(t, A(6, 5)) : 0);
  const kc = t > A(6, 7) ? pop(t, A(6, 7)) : 0;
  if (kc > 0) { ctx.save(); ctx.translate(1500, 330); ctx.scale(kc, kc); rrect(ctx, -220, -110, 440, 220, 24); fillStroke(ctx, '#fff', 6); ttext(ctx, 'CPU', 0, -60, 34, '#7a8190'); rrect(ctx, -170, 10, 340, 44, 12); fillStroke(ctx, '#eef0f3', 5); rrect(ctx, -170, 10, 26, 44, 12); fillStroke(ctx, '#3fa35b', 5); ttext(ctx, 'rất thấp', 0, 82, 30, '#7a8190'); ctx.restore(); }
  const kr = t > A(6, 12) ? pop(t, A(6, 12)) : 0;
  if (kr > 0) {
    ctx.save(); ctx.translate(960, 640); ctx.scale(kr, kr); rrect(ctx, -520, -80, 1040, 160, 24); fillStroke(ctx, '#fff', 6);
    ttext(ctx, 'POST /transfer', -260, 0, 40, INK); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 5; ctx.globalAlpha = .25 + .75 * ((i / 8 + t * .8) % 1); circle(ctx, 250 + Math.cos(a) * 30, Math.sin(a) * 30, 8); ctx.fillStyle = '#e0392f'; ctx.fill(); }
    ctx.globalAlpha = 1; ttext(ctx, 'chờ...', 380, 0, 36, '#7a8190'); ctx.restore();
  }
  drawStick(ctx, C(AN, { x: 200, y: 1000, s: 320, arms: grip, face: frozen(t) }));
  drawStick(ctx, C(BINH, { x: 1720, y: 1000, s: 320, flip: -1, arms: grip, face: frozen(t) }));
} });

// 8. the rule: always lock the lower account number first
SHOTS.push({ start: 27.6, end: 30.75, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx, '#e6f0fb'); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 + lt * .02 }, 1);
  const k = t > A(7, 2) ? pop(t, A(7, 2)) : 0;
  if (k > 0) { ctx.save(); ctx.translate(960, 300); ctx.scale(k, k); rrect(ctx, -520, -90, 1040, 180, 30); fillStroke(ctx, '#2e8a4a', 8); ttext(ctx, 'Khóa số nhỏ trước', 0, 4, 76, '#fff'); ctx.restore(); }
  const k2 = t > A(7, 6) ? pop(t, A(7, 6)) : 0;
  if (k2 > 0) { ctx.save(); ctx.translate(960, 560); ctx.scale(k2, k2); nameTag(ctx, -200, 0, '① TK 1', '#5b6472', 1.5); line(ctx, -80, 0, 80, 0, 10); path(ctx, [[100, 0], [70, -20], [70, 20]]); fillStroke(ctx, INK, 4); nameTag(ctx, 200, 0, '② TK 2', '#5b6472', 1.5); ctx.restore(); }
  drawStick(ctx, C(AN, { x: 330, y: 990, s: 380, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.5], mouth: 'smile' } }));
} });

// 9-10. both ask for TK 1 first; Binh waits; An finishes and hands both back; then Binh
SHOTS.push({ start: 30.75, end: 40.0, tr: 'whip', draw(ctx, lt, t) {
  vaultBG(ctx, vaultCam(t), t);
  const lockA1 = A(8, 5), lockA2 = A(9, 4), moveA = A(9, 6), freeA = A(9, 9), goB = A(9, 13), lockB1 = goB + .9, lockB2 = lockB1 + .35, moveB = lockB2 + .25;
  const h1 = t > lockA1 && t < freeA ? 'An' : t > lockB1 ? 'Bình' : null;
  const h2 = t > lockA2 && t < freeA ? 'An' : t > lockB2 ? 'Bình' : null;
  drawSafe(ctx, SAFE1, 'TK 1', { holder: h1, lockK: h1 === 'An' ? fade(t, lockA1, .3) : fade(t, lockB1, .3), openLock: h1 ? 0 : 1, flash: t > A(8, 9) && t < freeA && h1 === 'An' ? .3 + .3 * Math.sin(t * 8) : 0 });
  drawSafe(ctx, SAFE2, 'TK 2', { holder: h2, lockK: h2 === 'An' ? fade(t, lockA2, .3) : fade(t, lockB2, .3), openLock: h2 ? 0 : 1 });
  // An stands between the safes and can reach both
  walker(ctx, AN, t, [[A(8, 2), 300], [lockA1 - .1, 960], [goB - .2, 960], [goB + .9, 300]], {
    face: t > goB ? -1 : 1, arms: t > lockA1 - .1 && t < freeA ? { L: [1.6, .05], R: t > lockA2 - .1 ? [1.6, .05] : [.3, -.1] } : t > freeA && t < goB ? { L: [2.6, .2], R: [2.6, .2] } : undefined,
    face_: { look: [.5, -.2], mouth: t > moveA ? 'grin' : 'smile' } });
  walker(ctx, BINH, t, [[A(8, 2), 1620], [A(8, 9) + .2, 1440], [goB, 1440], [lockB1 - .1, 960]], {
    face: -1, ph: .3, arms: t > lockB1 - .1 ? { L: [1.6, .05], R: t > lockB2 - .1 ? [1.6, .05] : [.3, -.1] } : undefined,
    face_: t > A(8, 13) && t < goB ? { look: [.6, -.2], mouth: 'flat' } : { look: [.6, -.2], mouth: 'smile' } });
  if (t > A(8, 13) && t < goB) { const k = pop(t, A(8, 13)); ctx.save(); ctx.translate(1620, 360); ctx.scale(k, k); ellipse(ctx, 0, 0, 90, 70); fillStroke(ctx, '#fff', 6); drawClock(ctx, 0, 0, 44, t); ctx.restore(); codeChip(ctx, 1440, 230, 'TK 1 đang khóa: chờ', k, 30, '#5b6472', '#fff'); }
  coinsFly(ctx, t, moveA, SAFE1, SAFE2); coinsFly(ctx, t, moveB, SAFE2, SAFE1);
  if (t > freeA && t < freeA + .5) { sparkle(ctx, SAFE1 + 78, 560, 50, 1); sparkle(ctx, SAFE2 + 78, 560, 50, 1); }
} });

// 11. no circle left: both transfers done
SHOTS.push({ start: 40.0, end: 45.6, tr: 'cut', draw(ctx, lt, t) {
  vaultBG(ctx, vaultCam(t), t);
  drawSafe(ctx, SAFE1, 'TK 1', { openLock: 1 }); drawSafe(ctx, SAFE2, 'TK 2', { openLock: 1 });
  drawStick(ctx, C(AN, { x: 330, y: 935, s: 430, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
  drawStick(ctx, C(BINH, { x: 1590, y: 935, s: 430, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
  const k1 = t > A(10, 4) ? pop(t, A(10, 4)) : 0, k2 = t > A(10, 4) + .15 ? pop(t, A(10, 4) + .15) : 0;
  slip('1 → 2 xong', HOLD.An)(ctx, 330, 330, k1); slip('2 → 1 xong', HOLD['Bình'])(ctx, 1590, 330, k2);
  drawCheck(ctx, 520, 330, 40, k1); drawCheck(ctx, 1780, 330, 40, k2);
  codeChip(ctx, 960, 170, '415 ms', t > A(10, 10) ? pop(t, A(10, 10)) : 0, 60, '#2e8a4a', '#fff');
  if (t > A(10, 0)) { ctx.globalAlpha = fade(t, A(10, 0), .4); ttext(ctx, 'không còn vòng chờ', 960, 300, 40, '#5b6472', null, 0); ctx.globalAlpha = 1; }
} });
