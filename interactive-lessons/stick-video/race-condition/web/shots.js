// ---------- shot list: two warehouse staff, one stock board, a lost update and the lock that fixes it ----------
// Times are voiceover seconds; A(sentence, word) is the start of that word (see words.js, measured by Whisper).
const SHOTS = [];
const FLOOR = 935, BX = 960, BY = 380;
const slip = (ctx, k, hand) => { if (k !== 'R') return; ctx.save(); ctx.translate(hand[0], hand[1] - .05); ctx.rotate(.15); rrect(ctx, -.045, -.06, .09, .11, .008); fillStroke(ctx, '#fff', .01); for (let i = 0; i < 3; i++) line(ctx, -.028, -.03 + i * .028, .028, -.03 + i * .028, .007, '#9aa3b2'); ctx.restore(); };
const bang = (ctx, x, y, k) => { if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); burst(ctx, 0, 0, 46, 9, '#ffd23a', 3); ttext(ctx, '!', 0, 4, 52, INK); ctx.restore(); };
const crates = ctx => { drawCrate(ctx, 1660, 790, 210, 150); drawCrate(ctx, 1800, 790, 150, 110); drawCrate(ctx, 1700, 640, 170, 120); };
// board number with a crossed-out rewrite at time tw (old -> new)
function boardWrite(t, tw, from, to) {
  if (t < tw - .3) return { num: from, scribble: 0, numScale: 1 };
  if (t < tw) return { num: from, scribble: (t - (tw - .3)) / .3, numScale: 1 };
  return { num: to, scribble: 0, numScale: pop(t, tw, .3) };
}

// 1. the warehouse, five cartons, two staff with one order each
SHOTS.push({ start: 0, end: 4.15, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const cam = { x: 960 + hh[0], y: 540 + hh[1], z: 1 + lt * .02 };
  warehouseBG(ctx, cam, t); drawShelf(ctx, 300, 790, [1, 1, 1, 1, 1]); crates(ctx);
  drawBoard(ctx, BX, BY, 5, { numScale: t < A(0, 3) ? 0 : pop(t, A(0, 3)) });
  const ta = A(0, 6), tb = A(0, 8), up = A(0, 13);
  const ax = kf(t, [[.4, -160], [ta + .1, 620]]), bx = kf(t, [[.7, 2080], [tb + .1, 1300]]);
  const wa = t > .4 && t < ta + .1, wb = t > .7 && t < tb + .1, raised = t > up;
  drawStick(ctx, C(AN, { x: ax, y: FLOOR, s: 430, legs: wa ? walkLegs(t) : undefined, arms: wa ? walkArms(t) : raised ? { L: [.3, -.1], R: [2.6, .25] } : { L: [.3, -.1], R: [.9, -1.2] }, prop: slip, face: { look: [.6, 0], mouth: raised ? 'grin' : 'smile' } }));
  drawStick(ctx, C(BINH, { x: bx, y: FLOOR, s: 430, flip: -1, brim: 1, legs: wb ? walkLegs(t + .3) : undefined, arms: wb ? walkArms(t + .3) : raised ? { L: [.3, -.1], R: [2.6, .25] } : { L: [.3, -.1], R: [.9, -1.2] }, prop: slip, face: { look: [.6, 0], mouth: raised ? 'grin' : 'smile' } }));
  nameTag(ctx, ax, 455, 'An', '#2f63c9', t > ta ? pop(t, ta) : 0);
  nameTag(ctx, bx, 455, 'Bình', '#e0782a', t > tb ? pop(t, tb) : 0);
  bang(ctx, ax - 150, 430, t > up ? pop(t, up) * (1 - fade(t, up + .7)) : 0);
  bang(ctx, bx + 150, 430, t > up + .08 ? pop(t, up + .08) * (1 - fade(t, up + .78)) : 0);
} });

// 2. both read the board at the same time: both see 5
const closeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 520 + hh[1], z: 1.16 }; };
SHOTS.push({ start: 4.15, end: 7.55, tr: 'cut', draw(ctx, lt, t) {
  const cam = closeCam(t); warehouseBG(ctx, cam, t); drawShelf(ctx, 300, 790, [1, 1, 1, 1, 1]); crates(ctx);
  drawBoard(ctx, BX, BY, 5, {});
  const la = t > A(1, 1) ? [.5, -.8] : [.6, 0], lb = t > A(1, 7) ? [.5, -.8] : [.6, 0];
  drawStick(ctx, C(AN, { x: 620, y: FLOOR, s: 430, headTilt: t > A(1, 1) ? -.12 : 0, prop: slip, arms: { L: [.3, -.1], R: [.9, -1.2] }, face: { look: la, mouth: 'flat' } }));
  drawStick(ctx, C(BINH, { x: 1300, y: FLOOR, s: 430, flip: -1, headTilt: t > A(1, 7) ? -.12 : 0, prop: slip, arms: { L: [.3, -.1], R: [.9, -1.2] }, face: { look: lb, mouth: 'flat' } }));
  drawBubble(ctx, 360, 300, 170, 130, '5', t > A(1, 3) ? pop(t, A(1, 3)) : 0, [560, 470]);
  drawBubble(ctx, 1560, 300, 170, 130, '5', t > A(1, 9) ? pop(t, A(1, 9)) : 0, [1360, 470]);
} });

// 3. both subtract one and write: the second write lands on top of the first
SHOTS.push({ start: 7.55, end: 11.55, tr: 'whip', draw(ctx, lt, t) {
  const cam = closeCam(t); warehouseBG(ctx, cam, t); drawShelf(ctx, 300, 790, [1, 1, 1, 1, 1]); crates(ctx);
  const w1 = A(2, 4), w2 = A(2, 11);
  let b = boardWrite(t, w1, 5, 4); if (t > w2 - .3) b = boardWrite(t, w2, 4, 4);
  const hit = t > w2 ? 1 - fade(t, w2 + .2, .6) : 0;
  drawBoard(ctx, BX, BY, b.num, { scribble: b.scribble, numScale: b.numScale, flash: hit, shake: hit * 8, t, numCol: t > w2 ? '#c62f28' : INK });
  const ax = kf(t, [[A(2, 0), 620], [A(2, 0) + .5, 760], [A(2, 5), 760], [A(2, 5) + .4, 620]]);
  const bx = kf(t, [[A(2, 5), 1300], [A(2, 5) + .5, 1160]]);
  const aw = t > A(2, 2) && t < A(2, 5), bw = t > A(2, 8);
  drawStick(ctx, C(AN, { x: ax, y: FLOOR, s: 430, prop: marker('#e0392f'), arms: aw ? { L: [.3, -.1], R: [2.45, .35] } : { L: [.3, -.1], R: [.35, -.15] }, face: { look: [.5, -.6], mouth: aw ? 'smile' : 'flat' } }));
  drawStick(ctx, C(BINH, { x: bx, y: FLOOR, s: 430, flip: -1, prop: marker('#e0392f'), arms: bw ? { L: [.3, -.1], R: [2.45, .35] } : { L: [.3, -.1], R: [.35, -.15] }, face: { look: [.5, -.6], mouth: bw ? 'smile' : 'flat' } }));
  drawBubble(ctx, 380, 290, 300, 130, '5 − 1 = 4', t > A(2, 1) ? pop(t, A(2, 1)) * (1 - fade(t, A(2, 5))) : 0, [600, 470], INK, 52);
  drawBubble(ctx, 1540, 290, 300, 130, '5 − 1 = 4', t > A(2, 7) ? pop(t, A(2, 7)) : 0, [1320, 470], INK, 52);
} });

// 4. two cartons left, the board went down by one
SHOTS.push({ start: 11.55, end: 14.75, tr: 'whip', draw(ctx, lt, t) {
  const hh = handheld(t, 3); const push = fade(t, A(3, 5), .8);
  const cam = { x: lerp(960, 700, ease(push)) + hh[0], y: lerp(540, 470, ease(push)) + hh[1], z: lerp(1, 1.22, ease(push)) };
  warehouseBG(ctx, cam, t);
  const g1 = fade(t, A(3, 0), .3), g2 = fade(t, A(3, 1), .3);
  drawShelf(ctx, 300, 790, [1, 1, 1, 1 - g2, 1 - g1]); crates(ctx);
  const bad = t > A(3, 9) ? 1 - fade(t, A(3, 9) + .3, .8) : 0;
  drawBoard(ctx, BX, BY, 4, { flash: bad, shake: bad * 10, t, numCol: '#c62f28' });
  const go = A(3, 1);
  const ax = kf(t, [[go, 620], [go + 1.4, -250]]), bx = kf(t, [[go, 1300], [go + 1.4, 2200]]);
  drawStick(ctx, C(AN, { x: ax, y: FLOOR, s: 430, flip: -1, legs: t > go ? walkLegs(t) : undefined, arms: { L: [.5, -1.3], R: [1.3, -1.6] }, prop: boxInHands(-1), face: { look: [.4, 0], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: bx, y: FLOOR, s: 430, flip: 1, legs: t > go ? walkLegs(t + .4) : undefined, arms: { L: [.5, -1.3], R: [1.3, -1.6] }, prop: boxInHands(1), face: { look: [.4, 0], mouth: 'smile' } }));
  const lab = t > A(3, 7) ? pop(t, A(3, 7)) : 0;
  nameTag(ctx, 300, 410, 'Thực tế: 3', '#3fa35b', lab);
  nameTag(ctx, BX, 555, 'Bảng: 4', '#c62f28', lab);
  drawCross(ctx, 640, 470, 46, t > A(3, 9) ? pop(t, A(3, 9)) : 0);
} });

// 5. the name of the bug
SHOTS.push({ start: 14.75, end: 17.05, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx, '#fbe3dc'); const hh = handheld(t, 3); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 + lt * .03 }, 1);
  const hitT = 15.15; const meet = clamp((t - 14.75) / (hitT - 14.75));
  const ax = lerp(380, 820, easeIn(meet)) - (t > hitT ? kf(t, [[hitT, 0], [hitT + .3, 90, easeOut]]) : 0);
  const bx = lerp(1540, 1100, easeIn(meet)) + (t > hitT ? kf(t, [[hitT, 0], [hitT + .3, 90, easeOut]]) : 0);
  const dizzy = t > hitT;
  drawStick(ctx, C(AN, { x: ax, y: 980, s: 420, legs: !dizzy ? walkLegs(t, 14) : undefined, arms: !dizzy ? walkArms(t, 14) : { L: [1.2, -.4], R: [1.4, -.3] }, lean: dizzy ? -.12 : .08, face: dizzy ? { eyes: 'spiral', mouth: 'o' } : { look: [.6, 0], mouth: 'flat' }, t }));
  drawStick(ctx, C(BINH, { x: bx, y: 980, s: 420, flip: -1, legs: !dizzy ? walkLegs(t + .2, 14) : undefined, arms: !dizzy ? walkArms(t + .2, 14) : { L: [1.2, -.4], R: [1.4, -.3] }, lean: dizzy ? -.12 : .08, face: dizzy ? { eyes: 'spiral', mouth: 'o' } : { look: [.6, 0], mouth: 'flat' }, t }));
  if (dizzy) { const k = pop(t, hitT, .2) * (1 - fade(t, hitT + .5)); burst(ctx, 960, 640, 120 * k, 11, '#ffd23a', 7); for (let i = 0; i < 3; i++) star5(ctx, 960 + Math.cos(t * 4 + i * 2.1) * 170, 470 + Math.sin(t * 4 + i * 2.1) * 30, 22, t * 3, '#ffe14d'); }
  const st = A(4, 4); if (t > st) {
    const k = clamp((t - st) / .22); const sc = lerp(2.4, 1, easeIn(k)); const sh = t < st + .45 && k >= 1 ? shake(t, 10, 3) : [0, 0];
    ctx.save(); ctx.translate(960 + sh[0], 250 + sh[1]); ctx.rotate(-.05); ctx.scale(sc, sc); ctx.globalAlpha = clamp(k * 1.5);
    rrect(ctx, -400, -78, 800, 156, 22); fillStroke(ctx, '#e0392f', 10); ttext(ctx, 'RACE CONDITION', 0, 4, 86, '#fff'); ctx.restore();
  }
} });

// 6. "minus one" is really three steps
SHOTS.push({ start: 17.05, end: 21.55, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1);
  const split = A(5, 10), gone = fade(t, A(5, 12) - .25, .3);
  drawCard(ctx, 960, 480 - gone * 120, 360, 150, '#5b6472', 'trừ 1', t > A(5, 0) ? pop(t, A(5, 0)) : 0, 1 - gone, 80);
  const cards = [[560, '#2f63c9', 'ĐỌC', 'xem bảng: 5', A(5, 12)], [960, '#7a4bc4', 'TÍNH', '5 − 1 = 4', A(5, 13)], [1360, '#e0782a', 'GHI', 'viết 4 lên bảng', A(5, 15)]];
  cards.forEach(([x, col, s, sub, t0], i) => {
    const k = t > t0 ? pop(t, t0) : 0; drawCard(ctx, x, 500, 300, 150, col, s, k, 1, 64);
    if (k > 0) ttext(ctx, sub, x, 630, 38, INK, null, 0);
    if (i > 0 && k > 0) { const a = clamp(k); ctx.globalAlpha = a; line(ctx, x - 250, 500, x - 170, 500, 9); path(ctx, [[x - 160, 500], [x - 182, 485], [x - 182, 515]]); fillStroke(ctx, INK, 4); ctx.globalAlpha = 1; }
  });
  drawStick(ctx, C(AN, { x: 230, y: 960, s: 330, arms: { L: [.3, -.1], R: t > split ? [2.0, .2] : [.35, -.15] }, face: { look: [.7, -.3], mouth: 'smile' } }));
} });

// 7. the two staff interleave inside those three steps: one write is lost
SHOTS.push({ start: 21.55, end: 25.3, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1);
  for (const [y, who, col] of [[330, 'An', '#2f63c9'], [620, 'Bình', '#e0782a']]) {
    ctx.setLineDash([18, 16]); line(ctx, 320, y, 1800, y, 5, 'rgba(34,28,34,.25)'); ctx.setLineDash([]);
    nameTag(ctx, 200, y, who, col, 1);
  }
  ctx.setLineDash([]); line(ctx, 330, 830, 1760, 830, 6); path(ctx, [[1790, 830], [1760, 812], [1760, 848]]); fillStroke(ctx, INK, 4); ttext(ctx, 'thời gian', 1660, 880, 34, INK);
  const seq = [['ĐỌC 5', 0], ['ĐỌC 5', 1], ['TÍNH 4', 0], ['TÍNH 4', 1], ['GHI 4', 0], ['GHI 4', 1]];
  const lost = A(6, 11);
  seq.forEach(([s, lane], k) => {
    const t0 = A(6, 0) + k * .27, x = 440 + k * 240, y = lane ? 620 : 330;
    const dim = k === 4 ? fade(t, A(6, 13), .4) : 0;
    drawCard(ctx, x, y, 210, 92, lane ? '#e0782a' : '#2f63c9', s, t > t0 ? pop(t, t0) : 0, 1 - dim * .6, 38);
    if (k === 4) { drawCross(ctx, x, y, 40, t > lost ? pop(t, lost) : 0); if (t > A(6, 13)) ttext(ctx, 'bị ghi đè', x, y + 90, 34, '#c62f28', null, 0); }
  });
} });

// 8. the fix: lock the board, one key, the other one waits
const fixCam = t => { const hh = handheld(t, 2.5); return { x: 980 + hh[0], y: 530 + hh[1], z: 1.08 }; };
function barrier(ctx) { ctx.beginPath(); ctx.moveTo(1170, 770); ctx.quadraticCurveTo(1230, 830, 1290, 770); ctx.lineWidth = 10; ctx.strokeStyle = '#e0392f'; ctx.stroke(); for (const x of [1170, 1290]) { ellipse(ctx, x, 935, 34, 10); fillStroke(ctx, '#5b6472', 4); line(ctx, x, 935, x, 765, 12); circle(ctx, x, 760, 14); fillStroke(ctx, '#e0392f', 5); } }
SHOTS.push({ start: 25.3, end: 30.15, tr: 'cut', draw(ctx, lt, t) {
  const cam = fixCam(t); warehouseBG(ctx, cam, t); drawShelf(ctx, 300, 790, [1, 1, 1, 1, 1]); crates(ctx);
  const lk = t > A(7, 2) ? clamp((t - A(7, 2)) / .3) : 0;
  drawBoard(ctx, BX, BY, 5, { lock: lk, shake: t > A(7, 2) + .25 && t < A(7, 2) + .55 ? 6 : 0, t });
  if (t > A(7, 2) + .25 && t < A(7, 2) + .6) burst(ctx, BX + 184, BY - 115, 70 * (1 - fade(t, A(7, 2) + .25, .35)), 9, '#ffd23a', 4);
  barrier(ctx);
  const key = t > A(7, 8) ? pop(t, A(7, 8)) : 0;
  drawStick(ctx, C(AN, { x: 760, y: FLOOR, s: 430, prop: keyInHand(key), arms: key > 0 ? { L: [.3, -.1], R: [1.9, .25] } : { L: [.3, -.1], R: [.35, -.15] }, face: { look: [.5, -.3], mouth: key > 0 ? 'grin' : 'smile' } }));
  if (key > 0) sparkle(ctx, 985, 520, 40 * Math.abs(Math.sin(t * 5)), 1);
  const wait = t > A(7, 14);
  const tap = wait ? Math.max(0, Math.sin(t * 14)) * .5 : 0;
  drawStick(ctx, C(BINH, { x: 1450, y: FLOOR, s: 430, flip: -1, legs: { L: [.12, -.05], R: [.12 + tap * .4, -.05 - tap] }, arms: wait ? { L: [.6, -1.9], R: [.6, -1.9] } : { L: [.3, -.1], R: [.35, -.15] }, face: { look: [.6, -.2], mouth: wait ? 'flat' : 'smile' } }));
  if (wait) { const k = pop(t, A(7, 14)); ctx.save(); ctx.translate(1660, 330); ctx.scale(k, k); ellipse(ctx, 0, 0, 100, 80); fillStroke(ctx, '#fff', 6); drawClock(ctx, 0, 0, 48, t); ctx.restore(); }
} });

// 9. An writes 4 and hands over the key; Binh reads 4 and writes 3: correct
SHOTS.push({ start: 30.15, end: 34.2, tr: 'whip', draw(ctx, lt, t) {
  const cam = fixCam(t); warehouseBG(ctx, cam, t);
  const w1 = A(8, 2), w2 = A(8, 9), ok = A(8, 10), give = A(8, 3);
  drawShelf(ctx, 300, 790, [1, 1, 1, 1 - fade(t, w2, .3), 1 - fade(t, w1, .3)]); crates(ctx);
  let b = boardWrite(t, w1, 5, 4); if (t > w2 - .3) b = boardWrite(t, w2, 4, 3);
  const open = t > give && t < A(8, 8) - .1 ? 1 : 0;
  drawBoard(ctx, BX, BY, b.num, { scribble: b.scribble, numScale: b.numScale, lock: 1, open, flash: t > ok ? 1 - fade(t, ok + .3, .8) : 0, flashCol: '63,163,91', numCol: t > ok ? '#2e8a4a' : INK });
  if (t < give + .4) { ctx.save(); ctx.globalAlpha = 1 - fade(t, give, .4); barrier(ctx); ctx.restore(); }
  const writingA = t > A(8, 1) - .1 && t < give, flying = t > give && t < give + .7;
  const ax = kf(t, [[give + .3, 760], [give + 1, 600]]);
  drawStick(ctx, C(AN, { x: ax, y: FLOOR, s: 430, prop: t < give ? (writingA ? marker('#e0392f') : keyInHand(1)) : null, arms: writingA ? { L: [.3, -.1], R: [2.45, .35] } : { L: [.3, -.1], R: [.35, -.15] }, face: { look: [.5, -.3], mouth: t > ok ? 'grin' : 'smile' } }));
  const bxp = kf(t, [[A(8, 5), 1450], [A(8, 5) + .6, 1160]]);
  const bWalk = t > A(8, 5) && t < A(8, 5) + .6, writingB = t > A(8, 8) - .1 && t < ok;
  drawStick(ctx, C(BINH, { x: bxp, y: FLOOR, s: 430, flip: -1, legs: bWalk ? walkLegs(t) : undefined, prop: writingB ? marker('#e0392f') : (t > give + .7 ? keyInHand(1) : null), arms: writingB ? { L: [.3, -.1], R: [2.45, .35] } : bWalk ? walkArms(t) : { L: [.3, -.1], R: [.35, -.15] }, face: { look: [.5, -.4], mouth: t > ok ? 'grin' : 'smile' } }));
  if (flying) { const p = ease((t - give) / .7); drawKey(ctx, lerp(870, 1380, p), lerp(560, 560, p) - Math.sin(p * Math.PI) * 220, .9, p * 6); }
  drawBubble(ctx, 1560, 290, 170, 130, '4', t > A(8, 6) ? pop(t, A(8, 6)) * (1 - fade(t, A(8, 8))) : 0, [1300, 470]);
  drawCheck(ctx, BX + 290, BY + 30, 58, t > ok ? pop(t, ok) : 0);
  nameTag(ctx, 380, 410, 'Thực tế: 3', '#3fa35b', t > ok ? pop(t, ok + .1) : 0);
} });

// 10. in Java, that lock is synchronized
SHOTS.push({ start: 34.2, end: 37.9, tr: 'cut', draw(ctx, lt, t) {
  paperBG(ctx, '#e6f0fb'); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 + lt * .025 }, 1);
  drawLock(ctx, 960, 360, 2.1 * (t > A(9, 3) ? pop(t, A(9, 3)) : 0), 0);
  const k = t > A(9, 6) ? pop(t, A(9, 6)) : 0;
  if (k > 0) { ctx.save(); ctx.translate(960, 640); ctx.scale(k, k); rrect(ctx, -330, -66, 660, 132, 66); fillStroke(ctx, '#221c22', 0); ttext(ctx, 'synchronized', 0, 4, 76, '#ffd23a'); ctx.restore(); }
  drawStick(ctx, C(AN, { x: 330, y: 960, s: 400, prop: keyInHand(1), arms: { L: [.3, -.1], R: [2.5, .3] }, face: { look: [.6, -.2], mouth: 'grin' } }));
  drawStick(ctx, C(BINH, { x: 1590, y: 960, s: 400, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, bob: Math.abs(Math.sin(t * 6)) * -.02, face: { look: [.6, -.2], mouth: 'grin' } }));
} });
