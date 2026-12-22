// REX: huge head, huge ego, tiny arms. Drawn facing right; origin = ground point between the feet, y goes up as negative.
import { TAU, clamp, lerp, noise } from './core/math.mjs';
import { tube, onTube, blob, ell, lg, rg, outline, vol, line, knee } from './draw.mjs';
export const REX0 = {
  x: 0, y: 0, dir: 1, rot: 0, sq: 1, lean: 0, hipY: 0, crouch: 0, head: 0, hx: 0, hy: 0, hs: 1, jaw: 0, smile: 0.4, lookX: 0.3, lookY: 0, lid: 0.12, low: 0, brow: 0, pupil: 1, tail: 0, tailUp: 0,
  arm: [0.5, 0.9], arm2: [0.4, 0.8], armS: 1, footA: [0, 0, 0], footB: [0, 0, 0], itch: 0, blush: 0, tongue: 0, soot: 0, puff: 0, eyeS: 1, teeth: 1, sweat: 0, cross: 0,
};
const C = { out: '#5a1230', top: '#ff7a4d', mid: '#f4513f', low: '#d8343f', far: '#b72c40', belly: '#ffdfa8', bellyD: '#f9bf83', stripe: '#c22747', mouth: '#7a1033', tongue: '#ff8a9c', claw: '#fff1d6' };
export function rex(c, p0, t = 0) {
  const p = { ...REX0, ...p0 }, W = 8, breath = Math.sin(t * 2.4) * 5;
  c.save(); c.translate(p.x, p.y); c.scale(p.dir, 1); c.rotate(p.rot); c.scale(1 / Math.sqrt(p.sq) , p.sq);
  const L = p.lean, hip = [-70 - L * 40, -318 + p.crouch * 95 + p.hipY], ch = [46 + L * 120, -470 + p.crouch * 110 + p.hipY + breath * 0.6 + Math.abs(L) * 40], nk = [92 + L * 215 + p.hx * 0.45, -590 + p.crouch * 118 + p.hipY + breath + L * 70 + p.hy * 0.5], hd = [135 + L * 270 + p.hx, -690 + p.crouch * 125 + p.hipY + breath * 1.3 + L * 120 + p.hy];
  const w = (k) => Math.sin(t * 2.1 - k * 0.9) * 14 * k * 0.6 + p.tail * 34 * k;
  const B = [[-505, hip[1] + 22 - p.tailUp * 210 + w(3), 9], [-420, hip[1] + 74 - p.tailUp * 130 + w(2.2), 32], [-300, hip[1] + 82 - p.tailUp * 60 + w(1.3), 70], [-185, hip[1] + 40 - p.tailUp * 14 + w(0.5), 118], [hip[0], hip[1], 158], [ch[0], ch[1], 142 + breath * 0.7 + p.puff * 34], [nk[0], nk[1], 104 + p.puff * 12], [hd[0] - 26, hd[1] + 6, 92]];
  const body = tube(B, 12);
  // legs
  const leg = (f, dx, far) => {
    const hx = hip[0] + dx, hy = hip[1] + 40, fx = hx + 30 + f[0], fy = -24 + f[1], an = [fx - 26, fy - 44], k = knee(hx, hy, an[0], an[1], 150, 130, -1);
    const T = tube([[hx, hy, 106], [lerp(hx, k[0], 0.62), lerp(hy, k[1], 0.62), 88], [k[0], k[1], 56], [lerp(k[0], an[0], 0.6), lerp(k[1], an[1], 0.6), 40], [an[0], an[1], 38]], 8);
    const foot = () => { c.save(); c.translate(fx, fy); c.rotate(f[2]); };
    const F = blob([[-74, -20], [-46, -52], [6, -48], [62, -26], [92, 2], [84, 22], [0, 25], [-62, 22]]);
    return { out() { outline(c, T, C.out, W); foot(); outline(c, F, C.out, W); c.restore(); }, fill() {
      const g = far ? C.far : lg(c, 0, hy - 60, 0, fy, C.mid, C.mid, C.low); vol(c, T, g, { s: 16, l: far ? 0.1 : 5, li: 'rgba(255,220,160,.2)' });
      foot(); vol(c, F, far ? C.far : lg(c, 0, -50, 0, 25, C.mid, C.low), { s: 12, l: 6, li: 'rgba(255,230,170,.3)' }); for (const q of [88, 56, 24]) { const cl = blob([[q - 16, 6], [q, -6], [q + 17, 10], [q + 12, 25], [q - 12, 26]]); outline(c, cl, C.out, 4); c.fillStyle = far ? '#e0c0a8' : C.claw; c.fill(cl); } c.restore(); } };
  };
  const A = leg(p.footA, 34, false), Bk = leg(p.footB, 122, true);
  // arms: angles from straight down, forward positive
  const arm = (an, x, y, far) => {
    const l1 = 62 * p.armS, l2 = 56 * p.armS, e = [x + Math.sin(an[0]) * l1, y + Math.cos(an[0]) * l1], a2 = an[0] + an[1], h = [e[0] + Math.sin(a2) * l2, e[1] + Math.cos(a2) * l2];
    const T = tube([[x, y, 31], [lerp(x, e[0], 0.6), lerp(y, e[1], 0.6), 25], [e[0], e[1], 21], [h[0], h[1], 19]], 8); outline(c, T, C.out, 6);
    for (const s of [-1, 1]) { const q = a2 + s * 0.42 + (an[2] || 0) * s, f = tube([[h[0] + Math.sin(a2) * 6, h[1] + Math.cos(a2) * 6, 11], [h[0] + Math.sin(q) * 30, h[1] + Math.cos(q) * 30, 9]], 4), k = tube([[h[0] + Math.sin(q) * 32, h[1] + Math.cos(q) * 32, 8], [h[0] + Math.sin(q - s * 0.15) * 50, h[1] + Math.cos(q - s * 0.15) * 50, 2]], 4); outline(c, k, C.out, 5); c.fillStyle = C.claw; c.fill(k); outline(c, f, C.out, 6); c.fillStyle = far ? C.far : C.mid; c.fill(f); }
    vol(c, T, far ? C.far : lg(c, 0, y - 30, 0, y + 90, C.top, C.mid), { s: 9, l: far ? 0.1 : 5 });
  };
  arm(p.arm2, ch[0] + 118, ch[1] + 4, true); Bk.out(); Bk.fill(); A.out(); outline(c, body, C.out, W);
  vol(c, body, lg(c, 0, hd[1] - 60, 0, hip[1] + 150, C.top, C.mid, C.mid, C.low), { s: 30, l: 10, inside() {
    // belly
    const b = B.slice(2).map((q, i) => { const n = onTube(B, (i + 2) / (B.length - 1), 12), r = q[2]; return [n.x - n.nx * r * 0.74, n.y - n.ny * r * 0.74, r * 0.55]; }); c.fillStyle = lg(c, 0, nk[1], 0, hip[1] + 150, C.belly, C.bellyD); const bt = tube(b, 10); c.fill(bt);
    c.save(); c.clip(bt); for (let u = 0.3; u < 0.96; u += 0.065) { const n = onTube(B, u, 12); line(c, [[n.x - n.nx * n.r * 0.16, n.y - n.ny * n.r * 0.16], [n.x - n.nx * n.r * 0.7 + 10, n.y - n.ny * n.r * 0.7], [n.x - n.nx * n.r * 1.1, n.y - n.ny * n.r * 1.1]], 'rgba(214,120,70,.38)', 5); } c.restore();
    for (let i = 0; i < 9; i++) { const u = 0.1 + i * 0.095, n = onTube(B, u, 12), v = onTube(B, u + 0.02, 12), ln = n.r * (i % 2 ? 0.62 : 0.86), wd = 9 + n.r * 0.13; const tx = -n.ny, ty = n.nx; c.fillStyle = C.stripe; c.globalAlpha = 0.85; c.fill(blob([[n.x + n.nx * (n.r + 12) - tx * wd, n.y + n.ny * (n.r + 12) - ty * wd], [n.x + n.nx * (n.r + 12) + tx * wd, n.y + n.ny * (n.r + 12) + ty * wd], [n.x + n.nx * (n.r - ln * 0.6) + tx * wd * 0.55, n.y + n.ny * (n.r - ln * 0.6) + ty * wd * 0.55], [n.x + n.nx * (n.r - ln), n.y + n.ny * (n.r - ln)], [n.x + n.nx * (n.r - ln * 0.6) - tx * wd * 0.6, n.y + n.ny * (n.r - ln * 0.6) - ty * wd * 0.6]])); c.globalAlpha = 1; }
  } });
  A.fill(); { const hx = hip[0] + 34, hy = hip[1] + 40; c.strokeStyle = 'rgba(110,15,50,.55)'; c.lineWidth = 6; c.beginPath(); c.arc(hx, hy, 104, -0.55, 0.85); c.stroke(); }
  head(c, p, t, hd, W);
  arm(p.arm, ch[0] + 66, ch[1] + 18, false);
  if (p.sweat) for (let i = 0; i < 3; i++) { const k = (t * 1.3 + i / 3) % 1; drop(c, hd[0] - 120 - k * 60, hd[1] - 120 - i * 26 + k * k * 90, 13 * (1 - k * 0.5), 0.6 * p.sweat); }
  c.restore();
}
const drop = (c, x, y, r, a) => { c.save(); c.globalAlpha = a; c.fillStyle = '#8fe3ff'; c.beginPath(); c.moveTo(x, y - r * 1.8); c.bezierCurveTo(x + r * 1.3, y, x + r, y + r, x, y + r); c.bezierCurveTo(x - r, y + r, x - r * 1.3, y, x, y - r * 1.8); c.fill(); c.restore(); };
export const NOSE = [262, -66]; // itchy point in head coordinates
export function headPoint(p0, t, [x, y] = NOSE) { // world position of a point on the head
  const p = { ...REX0, ...p0 }, breath = Math.sin(t * 2.4) * 5, L = p.lean; let X = 135 + L * 270 + p.hx, Y = -690 + p.crouch * 125 + p.hipY + breath * 1.3 + L * 120 + p.hy; const co = Math.cos(p.head), s = Math.sin(p.head); x *= p.hs; y *= p.hs; X += x * co - y * s; Y += x * s + y * co; X /= Math.sqrt(p.sq); Y *= p.sq; const c2 = Math.cos(p.rot), s2 = Math.sin(p.rot); return [p.x + p.dir * (X * c2 - Y * s2), p.y + X * s2 + Y * c2];
}
function head(c, p, t, hd, W) {
  c.save(); c.translate(hd[0], hd[1]); c.rotate(p.head); c.scale(p.hs, p.hs);
  const j = p.jaw * 0.62, Jp = [-62, 40], rj = (x, y) => { const X = x - Jp[0], Y = y - Jp[1], a = Math.cos(j), b = Math.sin(j); return [Jp[0] + X * a - Y * b, Jp[1] + X * b + Y * a]; }, S = p.smile;
  const jaw = blob([[-118, 6], [-30, 34], [90, 40], [205, 36], [238, 58], [214, 92], [110, 118], [-10, 122], [-92, 88]].map((q) => rj(...q)));
  const skull = blob([[-140, 30], [-152, -50], [-112, -122], [-30, -150], [62, -132], [150, -98], [232, -88], [284, -48], [288, 6], [258, 44], [180, 50 + S * 4], [80, 44 + S * 16], [-24, 40 + S * 2], [-84, 62]]);
  // far eye sits behind the skull
  eye(c, p, 128, -150, 56, true); outline(c, jaw, C.out, W); outline(c, skull, C.out, W);
  // mouth cavity
  if (p.jaw > 0.02) { const m = blob([[-60, 30], [80, 26], [262, 26], rj(226, 52), rj(120, 60), rj(-30, 62)]); outline(c, m, C.out, 5); c.fillStyle = C.mouth; c.fill(m); }
  vol(c, jaw, lg(c, 0, 30, 0, 130, C.mid, C.low), { s: 14, l: 4, li: 'rgba(255,210,150,.2)', inside() { c.fillStyle = C.belly; const q = blob([[-60, 84], [80, 86], [230, 74], [240, 140], [0, 160]].map((z) => rj(...z))); c.fill(q); } });
  if (p.jaw > 0.02) { // inside: tongue and lower teeth
    const inner = blob([[-50, 34], [90, 34], [252, 34], rj(222, 58), rj(110, 70), rj(-30, 66)]); c.save(); c.clip(inner); c.fillStyle = C.mouth; c.fill(inner); const o = p.tongue; c.fillStyle = C.tongue; c.fill(blob([rj(-20, 70), rj(30, 26 + 12 * Math.sin(t * 9) * o), rj(120, 20), rj(178, 40), rj(170, 84), rj(40, 90)])); c.fillStyle = 'rgba(160,20,70,.35)'; c.fill(blob([rj(20, 60), rj(90, 40), rj(160, 50), rj(90, 56)])); c.restore();
    if (p.teeth) for (const x of [30, 76, 122, 168, 206]) { const a = rj(x - 13, 52), b = rj(x, 22), d = rj(x + 13, 52); tooth(c, a, b, d); }
  }
  if (p.tongue > 0.05) { const k = p.tongue, T = tube([[...rj(120, 44), 26], [...rj(178, 50), 27], [...rj(214, 60), 27], [rj(214, 60)[0] + 14 + Math.sin(t * 7) * 6, rj(214, 60)[1] + 96 * k, 24]], 8); outline(c, T, C.out, 6); vol(c, T, C.tongue, { s: 9, l: 5 }); const a = rj(170, 48), b = rj(214, 60); line(c, [a, [b[0] - 2, b[1] + 6], [b[0] + 8 + Math.sin(t * 7) * 4, b[1] + 70 * k]], 'rgba(190,40,90,.55)', 6); }
  if (p.teeth) for (const x of p.jaw > 0.02 ? [10, 58, 106, 154, 202, 242] : [58, 154, 232]) tooth(c, [x - 15, 34], [x + 2, p.jaw > 0.02 ? 70 : 72], [x + 17, 34]);
  vol(c, skull, lg(c, 0, -160, 0, 60, C.top, C.mid), { s: 18, l: 11, inside() {
    c.fillStyle = 'rgba(255,190,110,.30)'; c.fill(ell(190, -10, 120, 62)); for (const [x, y, r] of [[-104, -34, 15], [-76, 4, 10], [-120, 12, 8], [-86, -78, 9]]) { c.fillStyle = 'rgba(194,39,71,.75)'; c.fill(ell(x, y, r, r * 0.8)); }
    if (p.blush) { c.fillStyle = rg(c, 60, 14, 62, `rgba(255,60,110,${0.55 * p.blush})`, 'rgba(255,60,110,0)'); c.fillRect(-20, -60, 160, 130); }
    if (p.itch) { c.fillStyle = rg(c, NOSE[0] - 6, NOSE[1] + 14, 84, [0, `rgba(255,20,70,${0.95 * p.itch})`], [0.5, `rgba(255,20,80,${0.7 * p.itch})`], [1, 'rgba(255,20,80,0)']); c.fillRect(150, -160, 170, 200); }
  } });
  // nostrils
  for (const [x, y, k] of [[238, -44, 1], [272, -42, 0.8]]) { c.fillStyle = C.out; c.fill(ell(x, y + 4, 11 * k * (1 + p.puff * 0.7), 7 * k * (1 + p.puff * 0.9), -0.5)); }
  // mouth line and cheek crease
  line(c, [[262, 42], [180, 50 + S * 4], [80, 44 + S * 16], [-24, 38 + S * 2], [-66, 26 - S * 26]], C.out, 7); line(c, [[-78, 12 - S * 26], [-70, 30 - S * 24], [-52, 38 - S * 22]], C.out, 6);
  eye(c, p, 26, -138, 70, false);
  if (p.soot) { c.save(); c.globalAlpha = p.soot; c.restore(); }
  c.restore();
}
function tooth(c, a, b, d) { const P = blob([a, [lerp(a[0], b[0], 0.7), lerp(a[1], b[1], 0.7)], b, [lerp(d[0], b[0], 0.7), lerp(d[1], b[1], 0.7)], d]); outline(c, P, C.out, 3.5); c.fillStyle = '#fffaf0'; c.fill(P); }
function eye(c, p, x, y, r, far) {
  const e = p.eyeS, rx = r * 0.94 * (0.5 + e * 0.5), ry = r * 1.1 * e, E = ell(x, y, rx, ry, 0.06), sock = ell(x, y + 7, rx + 13, ry + 12, 0.06);
  outline(c, sock, C.out, 8); vol(c, sock, far ? C.mid : lg(c, 0, y - r, 0, y + r, C.top, C.mid), { s: 10, l: 6 });
  c.fillStyle = lg(c, 0, y - ry, 0, y + ry, '#ffffff', '#ffffff', '#dfe9f5'); c.fill(E); c.save(); c.clip(E);
  const pr = r * 0.5 * p.pupil, cx = x + clamp(p.lookX + (p.cross ? (far ? -0.1 : 0.62) * p.cross : 0), -1, 1) * rx * 0.52, cy = y + p.lookY * ry * 0.5;
  c.fillStyle = '#ffb02e'; c.fill(ell(cx, cy, pr * 1.28)); c.fillStyle = '#e8781e'; c.fill(ell(cx, cy + pr * 0.18, pr * 1.12)); c.fillStyle = '#2a0a1c'; c.fill(ell(cx, cy, pr * 0.92)); c.fillStyle = '#fff'; c.fill(ell(cx - pr * 0.32, cy - pr * 0.38, pr * 0.32)); c.globalAlpha = 0.75; c.fill(ell(cx + pr * 0.36, cy + pr * 0.34, pr * 0.15)); c.globalAlpha = 1;
  c.fillStyle = 'rgba(80,20,70,.20)'; c.fillRect(x - r * 2, y - ry * 1.2, r * 4, ry * (0.32 + p.lid * 2)); // lid cast shadow
  const yl = y - ry + ry * 2 * p.lid, tilt = p.brow * r * 0.55 * (far ? -1 : 1), skin = lg(c, 0, y - ry, 0, y + ry, C.top, C.mid);
  c.fillStyle = skin; c.beginPath(); c.moveTo(x - r * 2, y - r * 3); c.lineTo(x + r * 2, y - r * 3); c.lineTo(x + rx * 1.1, yl - tilt * -1 * (far ? -1 : 1)); c.quadraticCurveTo(x, yl + ry * 0.22, x - rx * 1.1, yl + tilt * -1 * (far ? -1 : 1)); c.closePath(); if (p.lid > 0.01) { c.fill(); c.strokeStyle = C.out; c.lineWidth = 6; c.stroke(); }
  if (p.low > 0.01) { const y2 = y + ry - ry * 2 * p.low; c.beginPath(); c.moveTo(x - r * 2, y + r * 3); c.lineTo(x + r * 2, y + r * 3); c.lineTo(x + rx * 1.1, y2 + 14); c.quadraticCurveTo(x, y2 - ry * 0.3, x - rx * 1.1, y2 + 14); c.closePath(); c.fillStyle = C.mid; c.fill(); c.strokeStyle = C.out; c.lineWidth = 6; c.stroke(); }
  c.restore(); c.strokeStyle = C.out; c.lineWidth = 5; c.stroke(E);
}
