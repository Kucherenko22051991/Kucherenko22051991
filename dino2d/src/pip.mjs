// PIP: a fluffy ball on sticks who has seen it all. Origin = ground point, faces right.
import { TAU, clamp, lerp } from './core/math.mjs';
import { tube, blob, ell, lg, rg, outline, vol, line, knee } from './draw.mjs';
export const PIP0 = { x: 0, y: 0, dir: 1, rot: 0, sq: 1, s: 1, lookX: 0.4, lookY: -0.3, lid: 0.45, low: 0, beak: 0, wing: 0.2, wing2: 0.2, footA: [0, 0], footB: [0, 0], blown: 0, itch: 0, body: 0, tilt: 0, pupil: 1, cross: 0, eyeS: 1, fluff: 0 };
const C = { out: '#0f2f55', top: '#5fe3e6', mid: '#26b4d4', low: '#1786bd', belly: '#eafcf0', beak: '#ffb52b', beakD: '#ee8420', leg: '#f59a2a' };
export function pip(c, p0, t = 0) {
  const p = { ...PIP0, ...p0 }, by = -128 + p.body + Math.sin(t * 3.1) * 2, R = 88;
  c.save(); c.translate(p.x, p.y); c.scale(p.dir * p.s, p.s); c.rotate(p.rot); c.scale(1 / Math.sqrt(p.sq), p.sq);
  const leg = (f, dx) => { const h = [dx, by + 62], a = [dx + 10 + f[0], -8 + f[1]], k = knee(h[0], h[1], a[0], a[1], 34, 36, 1); line(c, [h, k, a], C.out, 21); for (const q of [-13, 16, 34]) line(c, [a, [a[0] + q, a[1] + 6]], C.out, 18); line(c, [h, k, a], C.leg, 9); for (const q of [-13, 16, 34]) line(c, [a, [a[0] + q, a[1] + 6]], C.leg, 7); };
  leg(p.footB, 26); leg(p.footA, -14);
  c.save(); c.translate(0, by); c.rotate(p.tilt);
  const bl = p.blown, wob = (k) => Math.sin(t * 5 + k) * 0.05;
  // tail and crest feathers
  const feather = (x, y, a, l, w, col) => { const T = tube([[x, y, w * 0.6], [x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.55, w], [x + Math.cos(a + 0.12) * l, y + Math.sin(a + 0.12) * l, w * 0.35]], 6); outline(c, T, C.out, 6); vol(c, T, col, { s: 6, l: 4, sh: 'rgba(0,30,110,.25)' }); };
  for (const [a, l] of [[2.75, 84], [3.1, 92], [3.45, 82]]) feather(-66, 6, lerp(a, 3.14, bl) + wob(a), l * (1 + bl * 0.35), 15, C.low);
  for (const [x, a, l] of [[-22, -2.1, 62], [4, -1.62, 76], [28, -1.15, 58]]) feather(x, -72, lerp(a, -2.9, bl) + wob(x), l * (1 + bl * 0.4), 11, a < -1.5 && a > -1.7 ? '#ffcf4a' : '#ff8c6b');
  const pts = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, f = i % 2 ? 1.045 + p.fluff * 0.28 : 0.985, push = bl * (Math.cos(a) < 0 ? 1.13 : 0.97); pts.push([Math.cos(a) * R * f * push * 1.02, Math.sin(a) * R * f * (1 - bl * 0.05)]); } const B = blob(pts);
  outline(c, B, C.out, 8); vol(c, B, lg(c, 0, -R, 0, R, C.top, C.mid, C.low), { s: 18, l: 9, sh: 'rgba(0,30,120,.24)', li: 'rgba(235,255,240,.45)', inside() { c.fillStyle = C.belly; c.fill(ell(26, 56, 62, 48)); for (const [x, y] of [[8, 40], [34, 34], [22, 58], [48, 54]]) line(c, [[x - 8, y], [x, y + 7], [x + 8, y]], 'rgba(40,150,190,.4)', 4); } });
  // eyes
  const eye = (x, y, r) => { const E = ell(x, y, r * 0.93, r * p.eyeS); outline(c, E, C.out, 7); c.fillStyle = '#fff'; c.fill(E); c.save(); c.clip(E); const pr = r * 0.46 * p.pupil, cx = x + (p.lookX + p.cross * (x < 30 ? 0.7 : -0.4)) * r * 0.45, cy = y + p.lookY * r * 0.5; c.fillStyle = '#10213f'; c.fill(ell(cx, cy, pr)); c.fillStyle = '#fff'; c.fill(ell(cx - pr * 0.3, cy - pr * 0.36, pr * 0.32));
    const yl = y - r + 2 * r * p.lid; if (p.lid > 0.01) { c.fillStyle = 'rgba(10,40,110,.18)'; c.fillRect(x - r, y - r, r * 2, 2 * r * p.lid + 9); c.fillStyle = C.mid; c.fillRect(x - r * 1.2, y - r * 2, r * 2.4, r + 2 * r * p.lid); line(c, [[x - r, yl], [x + r, yl]], C.out, 7); } if (p.low > 0.01) { const y2 = y + r - 2 * r * p.low; c.fillStyle = C.mid; c.fillRect(x - r * 1.2, y2, r * 2.4, r * 3); line(c, [[x - r, y2 + 4], [x, y2 - 4], [x + r, y2 + 4]], C.out, 7); } c.restore(); };
  eye(62, -34, 30); eye(4, -34, 36);
  // beak
  const j = p.beak * 26, lo = blob([[26, 2], [66, 4 + j * 0.6], [92, 6 + j], [64, 22 + j * 1.1], [30, 20 + j * 0.4]]); outline(c, lo, C.out, 6); c.fillStyle = C.beakD; c.fill(lo); if (p.beak > 0.05) { c.fillStyle = '#7a1033'; c.fill(blob([[30, 0], [94, 2], [84, 4 + j * 0.7], [34, 8 + j * 0.4]])); }
  const up = blob([[22, -6], [52, -20], [88, -12], [116, 8], [84, 9], [30, 8]]); outline(c, up, C.out, 6); vol(c, up, lg(c, 0, -20, 0, 10, '#ffd257', C.beak), { s: 6, l: 5 }); if (p.itch) { c.fillStyle = rg(c, 96, -4, 28, `rgba(255,20,60,${p.itch})`, 'rgba(255,20,60,0)'); c.save(); c.clip(up); c.fillRect(50, -40, 80, 60); c.restore(); } c.fillStyle = C.out; c.fill(ell(66, -7, 4, 3));
  // wing (hangs down at 0, points up at ~2.6)
  const a = Math.PI / 2 - p.wing + (bl ? 0.9 * bl : 0), W = tube([[-26, 16, 17], [-26 + Math.cos(a) * 36, 16 + Math.sin(a) * 36, 20], [-26 + Math.cos(a) * 70, 16 + Math.sin(a) * 70, 9]], 8); outline(c, W, C.out, 6); vol(c, W, lg(c, 0, 0, 0, 90, C.mid, C.low), { s: 8, l: 5, sh: 'rgba(0,30,120,.25)' });
  c.restore(); c.restore();
}
export const BEAK = [100, -126];
