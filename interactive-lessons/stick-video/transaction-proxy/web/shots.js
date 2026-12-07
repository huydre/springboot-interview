// ---------- shot list: the proxy at the front desk opens and closes the transaction; calling yourself skips it ----------
// Times are narration seconds; A(line, word) is that spoken word's start (words.js, measured by Whisper).
// Measured (lesson tx-pitfalls): TransactionSynchronizationManager.isActualTransactionActive() is false when importOne
// is called through `this`, true when called through another bean.
const SHOTS = [];
const officeCam = t => { const hh = handheld(t, 2.5); return { x: 960 + hh[0], y: 540 + hh[1], z: 1 }; };
const JAR1 = 1520, JAR2 = 1770, DB = 1650;
const behindDesk = (ctx, who, x, o = {}) => drawStick(ctx, C(who, { x, y: 900, s: 400, flip: o.flip || 1, arms: o.arms || { L: [.3, -.1], R: [.3, -.1] }, prop: o.prop, face: o.face || { look: [.6, 0], mouth: 'smile' } }));
function flyEnv(ctx, t, t0, from, to, d = .5) { if (t < t0 || t > t0 + d) return; const p = ease((t - t0) / d); envelope(ctx, lerp(from[0], to[0], p), lerp(from[1], to[1], p) - Math.sin(p * Math.PI) * 120, .8); }
function coinsFly(ctx, t, t0, from, to, n = 2, arc = 160) {
  for (let i = 0; i < n; i++) { const p = clamp((t - t0 - i * .1) / .5); if (p <= 0 || p >= 1) continue; const e = ease(p); coin(ctx, lerp(from[0], to[0], e), lerp(from[1], to[1], e) - Math.sin(e * Math.PI) * arc); }
}
function stampBig(ctx, t, t0, str, col, y = 250) {
  if (t < t0) return; const k = clamp((t - t0) / .22); const sc = lerp(2.4, 1, easeIn(k)); const sh = t < t0 + .45 && k >= 1 ? shake(t, 10, 3) : [0, 0];
  ctx.save(); ctx.translate(960 + sh[0], y + sh[1]); ctx.rotate(-.05); ctx.scale(sc, sc); ctx.globalAlpha = clamp(k * 1.5);
  ctx.font = `800 80px ${FONT}`; const w = ctx.measureText(str).width + 100;
  rrect(ctx, -w / 2, -76, w, 152, 22); fillStroke(ctx, col, 10); ttext(ctx, str, 0, 4, 80, '#fff'); ctx.restore();
}

// 1. the order goes through the front desk; Binh opens the book first
SHOTS.push({ start: 0, end: 8.15, tr: 'cut', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  drawJar(ctx, JAR1, 'TK 1', 6); drawJar(ctx, JAR2, 'TK 2', 3);
  behindDesk(ctx, BINH, DESK_B, { flip: -1 }); drawDesk(ctx, DESK_B, 'Bình: lễ tân', '#e0782a');
  behindDesk(ctx, AN, DESK_A, { flip: -1 }); drawDesk(ctx, DESK_A, 'An: làm việc thật', '#2f63c9');
  drawBook(ctx, DESK_B, 745, fade(t, A(1, 1), .2), t > A(1, 1) ? 'BEGIN' : null, t > A(1, 1) ? pop(t, A(1, 1)) : 0);
  drawStick(ctx, C(KHACH, { x: 150, y: 935, s: 400, arms: t > A(0, 1) && t < A(0, 13) ? { L: [.3, -.1], R: [1.6, .2] } : { L: [.3, -.1], R: [.3, -.1] }, face: { look: [.6, 0], mouth: 'smile' } }));
  if (t > A(0, 1) && t < A(0, 13)) envelope(ctx, 260, 560, pop(t, A(0, 1)) * .8);
  const direct = fade(t, A(0, 6), .5);
  if (t < A(1, 0)) { ctx.save(); ctx.globalAlpha = 1 - fade(t, A(0, 11), .3); routeLine(ctx, [[280, 500], [DESK_A - 40, 420]], direct, '#e0392f'); ctx.restore(); drawCross(ctx, 700, 455, 40, t > A(0, 8) ? pop(t, A(0, 8)) * (1 - fade(t, A(0, 11), .3)) : 0); }
  routeLine(ctx, [[280, 560], [DESK_B - 60, 560]], fade(t, A(0, 11), .4), '#2f63c9');
  flyEnv(ctx, t, A(0, 13), [260, 560], [DESK_B + 100, 745]);
  if (t > A(0, 13) + .5 && t < A(1, 8)) envelope(ctx, DESK_B + 100, 745, .8);
  routeLine(ctx, [[DESK_B + 120, 560], [DESK_A - 120, 560]], fade(t, A(1, 6), .5), '#2f63c9');
  flyEnv(ctx, t, A(1, 8), [DESK_B + 100, 745], [DESK_A - 60, 745]);
  if (t > A(1, 8) + .5) envelope(ctx, DESK_A - 60, 745, .8);
} });

// 2. debit, then the credit fails; Binh sees the error and rolls back
SHOTS.push({ start: 8.15, end: 17.25, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const debit = A(2, 1), credit = A(2, 7), fail = A(2, 15) - .05, back = A(3, 9);
  const n1 = t < debit + .3 ? 6 : t < back + .5 ? 4 : 6;
  drawJar(ctx, JAR1, 'TK 1', n1, t > A(3, 4) && t < back + .6 ? .5 + .5 * Math.sin(t * 10) : 0); drawJar(ctx, JAR2, 'TK 2', 3);
  const seen = t > A(3, 1);
  behindDesk(ctx, BINH, DESK_B, { flip: 1, face: seen ? { look: [.6, -.1], mouth: 'o' } : { look: [.6, 0], mouth: 'smile' }, arms: t > A(3, 4) ? { L: [.3, -.1], R: [2.5, .3] } : undefined });
  drawDesk(ctx, DESK_B, 'Bình: lễ tân', '#e0782a');
  const failed = t > fail;
  behindDesk(ctx, AN, DESK_A, { flip: 1, face: failed ? { eyes: 'wide', mouth: 'o', look: [.6, 0] } : { look: [.6, 0], mouth: 'smile' }, arms: t > debit && t < fail + .4 ? { L: [.3, -.1], R: [1.7, .1] } : undefined });
  drawDesk(ctx, DESK_A, 'An: làm việc thật', '#2f63c9');
  drawBook(ctx, DESK_B, 745, 1, t > A(3, 4) ? 'ROLLBACK' : 'BEGIN', t > A(3, 4) ? pop(t, A(3, 4)) : 1);
  coinsFly(ctx, t, debit, [JAR1, 620], [DESK_A + 60, 740]);
  if (t > debit + .6 && t < credit) { coin(ctx, DESK_A + 40, 745); coin(ctx, DESK_A + 80, 745); }
  if (t > credit && t < fail) { const p = ease(clamp((t - credit) / (fail - credit))); coin(ctx, lerp(DESK_A + 60, JAR2, p * .55), 730 - Math.sin(p * Math.PI * .55) * 200); }
  if (failed && t < back) { coin(ctx, DESK_A + 40, 745); coin(ctx, DESK_A + 80, 745); }
  if (failed && t < fail + .5) burst(ctx, (DESK_A + 60 + JAR2) / 2 - 80, 470, 80 * (1 - fade(t, fail, .5)), 10, '#e0392f', 6);
  drawCross(ctx, 1420, 470, 48, failed && t < A(3, 4) ? pop(t, fail) : 0);
  if (seen && t < A(3, 4) + .5) { ctx.save(); ctx.translate(DESK_B + 130, 470); ctx.scale(pop(t, A(3, 1)), pop(t, A(3, 1))); burst(ctx, 0, 0, 44, 9, '#ffd23a', 3); ttext(ctx, '!', 0, 4, 48, INK); ctx.restore(); }
  coinsFly(ctx, t, back, [DESK_A + 60, 740], [JAR1, 620], 2, 200);
} });

// 3. Binh is the proxy Spring puts in front of a @Transactional bean
SHOTS.push({ start: 17.25, end: 21.75, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx, '#e6f0fb'); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1);
  const k = t > A(4, 3) ? pop(t, A(4, 3)) : 0;
  drawCard(ctx, 300, 300, 300, 120, '#3fa35b', 'Khách gọi', k, 1, 40);
  drawCard(ctx, 960, 300, 420, 120, '#e0782a', 'Proxy (Bình)', k, 1, 44);
  drawCard(ctx, 1620, 300, 380, 120, '#2f63c9', 'Bean thật (An)', k, 1, 40);
  if (k > 0) { for (const [a, b] of [[460, 740], [1180, 1420]]) { line(ctx, a, 300, b, 300, 10); path(ctx, [[b + 16, 300], [b - 10, 282], [b - 10, 318]]); fillStroke(ctx, INK, 4); } }
  if (t > A(4, 5)) { ctx.globalAlpha = fade(t, A(4, 5), .4); ttext(ctx, 'mở giao dịch → gọi An → commit hoặc rollback', 960, 440, 34, '#5b6472', null, 0); ctx.globalAlpha = 1; }
  codeChip(ctx, 1620, 470, '@Transactional', t > A(4, 11) ? pop(t, A(4, 11)) : 0, 40);
  drawStick(ctx, C(BINH, { x: 960, y: 990, s: 360, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.5, -.5], mouth: 'grin' } }));
} });

// 4. importing a file: An calls himself, nobody opens the book
SHOTS.push({ start: 21.75, end: 30.75, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  drawDB(ctx, DB, 560, []);
  const q = t > A(6, 8);
  behindDesk(ctx, BINH, DESK_B, { flip: 1, face: q ? { look: [.6, -.1], mouth: 'flat' } : { look: [.6, 0], mouth: 'smile' } });
  drawDesk(ctx, DESK_B, 'Bình: lễ tân', '#e0782a'); drawBook(ctx, DESK_B, 745, 0, null);
  behindDesk(ctx, AN, DESK_A, { flip: 1, arms: t > A(5, 11) ? { L: [.3, -.1], R: [2.7, .2] } : undefined, face: { look: [.3, -.6], mouth: 'smile' } });
  drawDesk(ctx, DESK_A, 'An: làm việc thật', '#2f63c9');
  const kf_ = t > A(5, 4) ? pop(t, A(5, 4)) : 0;
  ['dòng 1', 'dòng 2', 'dòng 3'].forEach((s, i) => rowCard(ctx, DESK_A + (i - 1) * 100, 745 - i * 14, s, '#fff', kf_ * .7));
  loopArrow(ctx, DESK_A, 410, fade(t, A(5, 11), .6));
  codeChip(ctx, DESK_A, 190, 'this.importOne(row)', t > A(5, 14) ? pop(t, A(5, 14)) : 0, 36, '#e0392f', '#fff');
  if (t > A(6, 3)) { ctx.save(); ctx.globalAlpha = .5; routeLine(ctx, [[DESK_A - 120, 560], [DESK_B + 120, 560]], 1, '#9aa3b2'); ctx.restore(); drawCross(ctx, (DESK_A + DESK_B) / 2, 560, 40, pop(t, A(6, 3))); }
  if (q) { const k = pop(t, A(6, 8)); ctx.save(); ctx.translate(DESK_B - 140, 450); ctx.scale(k, k); ellipse(ctx, 0, 0, 60, 54); fillStroke(ctx, '#fff', 6); ttext(ctx, '?', 0, 4, 60, INK); ctx.restore(); }
  codeChip(ctx, DESK_B, 860, 'sổ không mở', t > A(6, 11) ? pop(t, A(6, 11)) : 0, 30, '#5b6472', '#fff');
} });

// 5. row 3 fails; rows 1 and 2 are already in the database and nobody rolls back
SHOTS.push({ start: 30.75, end: 36.05, tr: 'cut', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const r1 = 30.8, r2 = 31.15, r3 = A(7, 0) + .35, boom = A(7, 4);
  const warn = t > A(7, 9) ? .5 + .5 * Math.sin(t * 9) : 0;
  const rowCol = warn > .5 ? '#ffd9a8' : '#fff';
  drawDB(ctx, DB, 560, [t > r1 + .45 && { label: 'dòng 1', col: rowCol }, t > r2 + .45 && { label: 'dòng 2', col: rowCol }]);
  behindDesk(ctx, BINH, DESK_B, { flip: 1, face: { look: [.6, -.1], mouth: 'flat' } });
  drawDesk(ctx, DESK_B, 'Bình: lễ tân', '#e0782a'); drawBook(ctx, DESK_B, 745, 0, null);
  behindDesk(ctx, AN, DESK_A, { flip: 1, face: t > boom ? { eyes: 'wide', mouth: 'o', look: [.6, 0] } : { look: [.6, 0], mouth: 'smile' } });
  drawDesk(ctx, DESK_A, 'An: làm việc thật', '#2f63c9');
  const fly = (t0, label, to) => { if (t < t0) { rowCard(ctx, DESK_A, 745, label, '#fff', .7); return; } const p = ease(clamp((t - t0) / .45)); if (p < 1) rowCard(ctx, lerp(DESK_A, to[0], p), lerp(745, to[1], p) - Math.sin(p * Math.PI) * 160, label, '#fff', .7); };
  if (t < r3 + .1) fly(r3, 'dòng 3', [DB - 220, 520]);
  if (t < r2) fly(r2, 'dòng 2', [DB, 507]); else if (t < r2 + .45) fly(r2, 'dòng 2', [DB, 507]);
  if (t < r1 + .45) fly(r1, 'dòng 1', [DB, 437]);
  if (t > boom - .3 && t < boom + .5) { rowCard(ctx, DB - 220, 520, 'dòng 3', '#ffb3ad', .7); burst(ctx, DB - 220, 520, 80 * (1 - fade(t, boom, .5)), 10, '#e0392f', 6); }
  drawCross(ctx, DB - 220, 520, 44, t > boom ? pop(t, boom) : 0);
  codeChip(ctx, DB, 250, 'đã ghi thật', t > A(7, 9) ? pop(t, A(7, 9)) : 0, 32, '#c4803a', '#fff');
  codeChip(ctx, DESK_B, 860, 'không ai rollback', t > A(7, 13) ? pop(t, A(7, 13)) : 0, 32, '#c62f28', '#fff');
} });

// 6. the name of it
SHOTS.push({ start: 36.05, end: 39.55, tr: 'whip', draw(ctx, lt, t) {
  paperBG(ctx, '#fbe3dc'); const hh = handheld(t, 3); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 + lt * .03 }, 1);
  drawStick(ctx, C(AN, { x: 960, y: 1000, s: 420, arms: { L: [.3, -.1], R: [2.7, .2] }, face: { eyes: 'spiral', mouth: 'o' } }));
  loopArrow(ctx, 960, 470, 1);
  stampBig(ctx, t, A(8, 4), 'SELF-INVOCATION', '#e0392f', 220);
} });

// 7. the fix: importOne moves to another bean, so the call goes through the proxy
SHOTS.push({ start: 39.55, end: 44.5, tr: 'whip', draw(ctx, lt, t) {
  officeBG(ctx, officeCam(t), t);
  const DESK_C = 1640, through = A(9, 11);
  behindDesk(ctx, BINH, DESK_B, { flip: 1, face: { look: [.6, 0], mouth: t > A(9, 15) ? 'grin' : 'smile' } });
  drawDesk(ctx, DESK_B, 'Bình: proxy', '#e0782a');
  drawBook(ctx, DESK_B, 745, t > A(9, 15) ? 1 : 0, t > A(9, 15) ? 'BEGIN' : null, t > A(9, 15) ? pop(t, A(9, 15)) : 0);
  behindDesk(ctx, AN, DESK_A, { flip: 1, face: { look: [.6, 0], mouth: 'smile' } }); drawDesk(ctx, DESK_A, 'An', '#2f63c9');
  const kc = t > A(9, 8) ? pop(t, A(9, 8)) : 0;
  if (kc > 0) { ctx.save(); ctx.translate(DESK_C, 900); ctx.scale(kc, kc); ctx.translate(-DESK_C, -900); behindDesk(ctx, BEAN2, DESK_C, { flip: -1 }); drawDesk(ctx, DESK_C, 'RowService', '#7a4bc4'); ctx.restore(); }
  rowCard(ctx, DESK_C, 745, 'importOne', '#fff', kc * .8);
  routeLine(ctx, [[DESK_A - 70, 470], [DESK_B + 90, 470], [DESK_B + 90, 200], [DESK_C, 200], [DESK_C, 420]], clamp((t - through) / (A(9, 16) - through)), '#3fa35b');
} });

// 8. measured: through this -> no transaction; through another bean -> transaction
SHOTS.push({ start: 44.5, end: 50.2, tr: 'cut', draw(ctx, lt, t) {
  paperBG(ctx); const hh = handheld(t, 2); applyCam(ctx, { x: 960 + hh[0], y: 540 + hh[1], z: 1 }, 1);
  const k1 = t > A(10, 3) ? pop(t, A(10, 3)) : 0, k2 = t > A(10, 11) ? pop(t, A(10, 11)) : 0;
  codeChip(ctx, 760, 320, 'this.importOne(row)', k1, 44, '#221c22', '#fff');
  codeChip(ctx, 1420, 320, 'active = false', k1, 44, '#c62f28', '#fff'); drawCross(ctx, 1680, 320, 36, k1);
  codeChip(ctx, 700, 520, 'rowService.importOne(row)', k2, 44, '#221c22', '#fff');
  codeChip(ctx, 1420, 520, 'active = true', k2, 44, '#2e8a4a', '#fff'); drawCheck(ctx, 1670, 520, 40, k2);
  if (t > A(10, 0)) { ctx.globalAlpha = fade(t, A(10, 0), .4); ttext(ctx, 'isActualTransactionActive(), đã chạy thử', 960, 180, 36, '#5b6472', null, 0); ctx.globalAlpha = 1; }
  drawStick(ctx, C(AN, { x: 330, y: 1000, s: 330, arms: { L: [.3, -.1], R: [2.4, .3] }, face: { look: [.6, -.4], mouth: 'smile' } }));
  drawStick(ctx, C(BINH, { x: 1640, y: 1000, s: 330, flip: -1, arms: { L: [2.6, .2], R: [2.6, .2] }, face: { eyes: 'happy', mouth: 'grin' } }));
} });
