// Drawing helpers: flexible tubes, blobs, and one shared way to give a flat shape volume.
import { Path2D } from '@napi-rs/canvas';
import { TAU, clamp, lerp } from './core/math.mjs';

export const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
// pts: [[x, y, r], ...] -> dense centre line with radii
export function spline(pts, n = 10) {
  const o = [], L = pts.length;
  for (let i = 0; i < L - 1; i++) { const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(L - 1, i + 2)]]; for (let k = 0; k < n; k++) o.push([0, 1, 2].map((j) => cr(p[0][j], p[1][j], p[2][j], p[3][j], k / n))); }
  o.push(pts[L - 1].slice(0, 3)); return o;
}
const normals = (c) => c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
// Outline of a tube with round ends, as a smooth closed path
export function tube(pts, n = 10) {
  const c = spline(pts, n), N = normals(c), P = new Path2D(), L = c.length, side = (s) => c.map((p, i) => [p[0] + N[i][0] * p[2] * s, p[1] + N[i][1] * p[2] * s]);
  const a = side(1), b = side(-1), e = c[L - 1], s = c[0], an = Math.atan2(N[L - 1][1], N[L - 1][0]), sn = Math.atan2(N[0][1], N[0][0]);
  P.moveTo(...a[0]); for (let i = 1; i < L; i++) P.lineTo(...a[i]); P.arc(e[0], e[1], Math.max(0.1, e[2]), an, an + Math.PI);
  for (let i = L - 1; i >= 0; i--) P.lineTo(...b[i]); P.arc(s[0], s[1], Math.max(0.1, s[2]), sn + Math.PI, sn + TAU); P.closePath(); return P;
}
// Point and normal on a tube at u in 0..1
export function onTube(pts, u, n = 10) { const c = spline(pts, n), N = normals(c), f = clamp(u) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f)), k = f - i; return { x: lerp(c[i][0], c[i + 1][0], k), y: lerp(c[i][1], c[i + 1][1], k), r: lerp(c[i][2], c[i + 1][2], k), nx: N[i][0], ny: N[i][1] }; }
// Smooth closed curve through points
export function blob(pts) { const P = new Path2D(), n = pts.length; P.moveTo(...pts[0]); for (let i = 0; i < n; i++) { const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n], k = 1 / 6; P.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]); } P.closePath(); return P; }
export const ell = (x, y, rx, ry = rx, a = 0) => { const P = new Path2D(); P.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU); return P; };
export const inverse = (path, dx, dy) => { const o = new Path2D(); o.rect(-6000, -6000, 12000, 12000); o.addPath(path, { a: 1, b: 0, c: 0, d: 1, e: dx, f: dy }); return o; };
export const lg = (c, x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (st.length - 1), s)); return g; };
export const rg = (c, x, y, r, ...st) => { const g = c.createRadialGradient(x, y, 0, x, y, r); st.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (st.length - 1), s)); return g; };
export function outline(c, path, col, w) { c.strokeStyle = col; c.lineWidth = w * 2; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(path); }
// Fill with volume: base, soft shadow crescent from below, light crescent from above. `inside` draws markings under the shading.
export function vol(c, path, fill, { sh = 'rgba(90,0,60,.26)', li = 'rgba(255,240,190,.34)', s = 20, l = 9, dir = 1, inside } = {}) {
  c.fillStyle = fill; c.fill(path); c.save(); c.clip(path); inside?.();
  c.fillStyle = sh; c.fill(inverse(path, -s * 0.55 * dir, -s), 'evenodd'); c.fillStyle = sh; c.fill(inverse(path, -s * 0.25 * dir, -s * 0.45), 'evenodd');
  c.fillStyle = li; c.fill(inverse(path, l * 0.6 * dir, l), 'evenodd'); c.restore();
}
export const line = (c, pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const s = pts.length > 2 ? spline(pts.map((p) => [p[0], p[1], 0]), 8) : pts; s.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
// Two-bone joint position (bend = +1 / -1)
export function knee(ax, ay, bx, by, l1, l2, bend) { const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, l1 + l2 - 0.5), a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); return [ax + Math.cos(a + k * bend) * l1, ay + Math.sin(a + k * bend) * l1]; }
