// ---------- shared stage for stick-figure lesson videos: 16:9 camera, the two staff, timing helpers, common props ----------
const FONT = 'BVP';
function applyCam(ctx, cam, depth = 1) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const z = 1 + (cam.z - 1) * depth;
  ctx.translate(W / 2, H / 2); ctx.rotate((cam.r || 0) * depth); ctx.scale(z, z);
  ctx.translate(-(960 + (cam.x - 960) * depth), -(540 + (cam.y - 540) * depth));
}
const C = (b, e) => Object.assign({}, b, e);
const AN = { cols: PAL.blue, hat: 'cap', hatCol: '#1f3f8a', belt: false };
const BINH = { cols: ['#f08a24', '#f08a24'], hat: 'cap', hatCol: '#b8501a', belt: false };
const walkLegs = (t, sp = 9, amp = .55) => ({ L: [Math.sin(t * sp) * amp + .05, -Math.max(0, Math.sin(t * sp + 1)) * .7], R: [-Math.sin(t * sp) * amp + .05, -Math.max(0, -Math.sin(t * sp + 1)) * .7] });
const walkArms = (t, sp = 9, amp = .6) => ({ L: [.3 - Math.sin(t * sp) * amp, -.3], R: [.3 + Math.sin(t * sp) * amp, -.3] });
const handheld = (t, a = 3) => shake(t * .35, a, 1, 2);
// word cue (needs words.js): start of word k of sentence si, a few frames early so the motion lands on the word
const A = (si, k) => SENT[si][k] - .1;
const pop = (t, t0, d = .28) => backOut(clamp((t - t0) / d));
const fade = (t, t0, d = .25) => clamp((t - t0) / d);

function ttext(ctx, s, x, y, size, fill = '#fff', stroke = INK, sw = 0, align = 'center') { text(ctx, s, x, y, size, fill, stroke, sw, FONT, 800, align); }

function drawBubble(ctx, x, y, w, h, str, k, tail, col = INK, size = 64) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (tail) { const [tx, ty] = [tail[0] - x, tail[1] - y]; for (const f of [.45, .7]) { circle(ctx, tx * f, ty * f, 16 * (1.2 - f)); fillStroke(ctx, '#fff', 5); } }
  ellipse(ctx, 0, 0, w / 2, h / 2); fillStroke(ctx, '#fff', 6);
  ttext(ctx, str, 0, 4, size, col); ctx.restore();
}
function drawCard(ctx, x, y, w, h, fill, str, k = 1, a = 1, size = 46) {
  if (k <= 0 || a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(k, k);
  rrect(ctx, -w / 2, -h / 2 + 8, w, h, 18); ctx.fillStyle = 'rgba(40,20,30,.18)'; ctx.fill();
  rrect(ctx, -w / 2, -h / 2, w, h, 18); fillStroke(ctx, fill, 6);
  ttext(ctx, str, 0, 2, size, '#fff', INK, 0); ctx.restore();
}
function drawLock(ctx, x, y, s, open = 0) {
  if (s <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(0, -30 - open * 26, 34, Math.PI, 0); ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = '#b9c0cc'; ctx.stroke();
  rrect(ctx, -50, -34, 100, 80, 14); fillStroke(ctx, '#f2b52a', 6);
  circle(ctx, 0, -2, 11); ctx.fillStyle = INK; ctx.fill(); ctx.fillRect(-4, 0, 8, 22); ctx.restore();
}
function drawKey(ctx, x, y, s, rot = 0) {
  if (s <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rrect(ctx, 20, -9, 110, 18, 6); fillStroke(ctx, '#f2b52a', 5);
  rrect(ctx, 92, 6, 14, 26, 3); fillStroke(ctx, '#f2b52a', 5); rrect(ctx, 114, 6, 14, 18, 3); fillStroke(ctx, '#f2b52a', 5);
  circle(ctx, 0, 0, 34); fillStroke(ctx, '#f2b52a', 6); circle(ctx, 0, 0, 13); ctx.fillStyle = '#fff3c4'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
}
function drawCheck(ctx, x, y, r, k) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  circle(ctx, 0, 0, r); fillStroke(ctx, '#3fa35b', 7);
  ctx.beginPath(); ctx.moveTo(-r * .45, 0); ctx.lineTo(-r * .1, r * .35); ctx.lineTo(r * .5, -r * .38); ctx.lineWidth = r * .2; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}
function drawCross(ctx, x, y, r, k) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  line(ctx, -r, -r, r, r, r * .32, INK); line(ctx, r, -r, -r, r, r * .32, INK);
  line(ctx, -r, -r, r, r, r * .2, '#e0392f'); line(ctx, r, -r, -r, r, r * .2, '#e0392f'); ctx.restore();
}
function drawClock(ctx, x, y, r, t) {
  circle(ctx, x, y, r); fillStroke(ctx, '#fff', 6);
  line(ctx, x, y, x, y - r * .6, 7); line(ctx, x, y, x + Math.cos(t * 3) * r * .7, y + Math.sin(t * 3) * r * .7, 5, '#e0392f');
}
function nameTag(ctx, x, y, str, col, k) {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `800 34px ${FONT}`; const w = ctx.measureText(str).width + 40;
  rrect(ctx, -w / 2, -26, w, 52, 26); fillStroke(ctx, col, 5); ttext(ctx, str, 0, 2, 34, '#fff'); ctx.restore();
}
// marker held in a hand (prop callback of drawStick, local rig units)
const marker = col => (ctx, k, hand, p3, side) => {
  if (k !== 'R') return; ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(-.6);
  rrect(ctx, -.012, -.09, .024, .09, .006); fillStroke(ctx, col, .01); ctx.restore();
};
const keyInHand = s => (ctx, k, hand) => { if (k !== 'R' || s <= 0) return; ctx.save(); ctx.translate(hand[0], hand[1]); ctx.scale(.0022, .0022); drawKey(ctx, 0, -30, s, -1.2); ctx.restore(); };
function paperBG(ctx, col = '#f5efe2') {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120,90,50,.06)'; for (let x = 60; x < W; x += 60) for (let y = 60; y < H; y += 60) { circle(ctx, x, y, 3); ctx.fill(); }
}
// position along keyframes [[t, x], ...]; moving/dir tell drawStick whether to walk and which way to face
function route(t, keys) {
  const x = kf(t, keys);
  let moving = false, dir = 0;
  for (let i = 0; i < keys.length - 1; i++) if (t > keys[i][0] && t < keys[i + 1][0] && keys[i][1] !== keys[i + 1][1]) { moving = true; dir = Math.sign(keys[i + 1][1] - keys[i][1]); }
  return { x, moving, dir };
}
// draw something in a character's right hand, in screen pixels (flip keeps text readable on a mirrored character)
const inHand = (fn, flip = 1, s = 430, side = 'R') => (ctx, k, hand) => { if (k !== side) return; ctx.save(); ctx.translate(hand[0], hand[1]); ctx.scale(flip / s, 1 / s); fn(ctx); ctx.restore(); };
function codeChip(ctx, x, y, str, k = 1, size = 40, fill = '#221c22', col = '#ffd23a') {
  if (k <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = `800 ${size}px ${FONT}`; const w = ctx.measureText(str).width + size * 1.4, h = size * 1.9;
  rrect(ctx, -w / 2, -h / 2, w, h, h / 2); fillStroke(ctx, fill, 0); ttext(ctx, str, 0, 2, size, col); ctx.restore();
}
// a staff member walking along keyframes: walks while moving, faces o.face (1 right, -1 left) when standing
function walker(ctx, who, t, keys, o = {}) {
  const r = route(t, keys); const flip = r.moving ? r.dir : (o.face || 1);
  drawStick(ctx, C(who, { x: r.x, y: o.y || 935, s: o.s || 430, flip, legs: r.moving ? walkLegs(t + (o.ph || 0)) : undefined, arms: r.moving && !o.carry ? walkArms(t + (o.ph || 0)) : o.arms || (o.carry ? { L: [.5, -1.2], R: [.5, -1.2] } : { L: [.3, -.1], R: [.3, -.1] }), prop: o.prop, face: o.face_ || { look: [.6, 0], mouth: 'smile' } }));
  return r;
}
