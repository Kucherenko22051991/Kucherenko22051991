// The hand-drawn look: soft brown contours of varying width, organic shapes, painted shading.
import { TAU, clamp, noise, h01, rng, lerp } from '../core/math.mjs';
import { css, darker, lighter, mix } from './color.mjs';

export const INK = '#43291c';

// Catmull-Rom through points, as bezier segments on the current path.
export function trace(ctx, pts, closed = false, tension = 1) {
  const n = pts.length;
  if (n < 2) return;
  const P = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), k = tension / 6;
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]);
  }
  if (closed) ctx.closePath();
}
// Resample a Catmull-Rom curve into short segments.
export function sample(pts, closed = false, step = 5, tension = 1) {
  const n = pts.length, out = [];
  if (n < 2) return pts.slice();
  const P = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    const p = [0, 1].map((q) => ((c[q] - a[q]) * tension) / 2), r = [0, 1].map((q) => ((d[q] - b[q]) * tension) / 2); // tangents, same curve as trace()
    const m = Math.max(2, Math.min(40, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)));
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * p[q] + (3 * t2 - 2 * t3) * c[q] + (t3 - t2) * r[q]));
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
// Variable-width ink contour. Width noise is anchored to arc length, so the line does not flicker between frames.
export function ink(ctx, pts, { w = 4, color = INK, closed = false, taper = closed ? 0 : 0.18, seed = 1, vary = 0.28, step = 6, raw = false, tension = 1 } = {}) {
  const s = raw ? pts : sample(pts, closed, step, tension), n = s.length;
  if (n < 2) return;
  let len = 0; const L = [0];
  for (let i = 1; i < n; i++) { len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); L.push(len); }
  if (len < 0.01) return;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const a = s[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = s[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1;
    const u = L[i] / len;
    let k = 1 + vary * noise(u * 5.3 + seed * 3.7, 11);
    if (closed) k = 1 + vary * Math.sin(u * TAU * 2 + seed); // periodic, no seam
    if (taper) k *= Math.min(1, 0.22 + Math.min(u, 1 - u) / taper);
    const h = (w * k) / 2;
    left.push([s[i][0] - (dy / q) * h, s[i][1] + (dx / q) * h]);
    right.push([s[i][0] + (dy / q) * h, s[i][1] - (dx / q) * h]);
  }
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(...left[0]); for (const p of left) ctx.lineTo(p[0], p[1]);
  if (closed) { ctx.closePath(); ctx.moveTo(...right[0]); for (const p of right) ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fill('evenodd'); return; }
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath(); ctx.fill();
}
// Filled organic shape with optional painted shade (clipped) and contour.
export function shape(ctx, pts, { fill, line = 4, color = INK, shade = 0, light = 0, dir = [0.5, 0.8], seed = 1, inner, tension = 1, amount = 0.2 } = {}) {
  ctx.beginPath(); trace(ctx, pts, true, tension); ctx.fillStyle = fill; ctx.fill();
  if (shade || light || inner) {
    ctx.save(); ctx.beginPath(); trace(ctx, pts, true, tension); ctx.clip();
    if (inner) inner(ctx);
    if (shade) offsetFill(ctx, pts, [-dir[0] * shade, -dir[1] * shade], css(darker(typeof fill === 'string' ? fill : '#888888', 0.75), amount), tension);
    if (light) offsetFill(ctx, pts, [dir[0] * light, dir[1] * light], css('#fff4d0', 0.22), tension);
    ctx.restore();
  }
  if (line) ink(ctx, pts, { w: line, color, closed: true, seed, tension });
}
// Fills everything inside the clip EXCEPT the shape moved by `off` — a crescent of shadow or light.
function offsetFill(ctx, pts, off, style, tension) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const m = Math.abs(off[0]) + Math.abs(off[1]) + 40;
  ctx.beginPath(); ctx.rect(x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m);
  trace(ctx, pts.map((p) => [p[0] + off[0], p[1] + off[1]]), true, tension);
  ctx.fillStyle = style; ctx.fill('evenodd');
}
export const oval = (x, y, rx, ry, rot = 0, n = 10) => {
  const c = Math.cos(rot), s = Math.sin(rot), o = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const X = Math.cos(a) * rx, Y = Math.sin(a) * ry; o.push([x + X * c - Y * s, y + X * s + Y * c]); }
  return o;
};
// Irregular organic outline around an ellipse
export function wobble(x, y, rx, ry, { n = 14, amp = 0.12, seed = 1 } = {}) {
  const o = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 + amp * (h01(seed, i) * 2 - 1); o.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  return o;
}
// Straight-edged shape drawn by hand: corners stay, edges bow a little.
export function poly(ctx, pts, { fill, line = 4, color = INK, seed = 1, bow = 1.6, inner, w } = {}) {
  const e = [];
  const n = pts.length;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const k = bow * (h01(seed, i, 3) * 2 - 1) * Math.min(3, L / 90);
    const m = [(a[0] + b[0]) / 2 - (dy / L) * k, (a[1] + b[1]) / 2 + (dx / L) * k];
    ctx.quadraticCurveTo(m[0] * 2 - (a[0] + b[0]) / 2, m[1] * 2 - (a[1] + b[1]) / 2, b[0], b[1]);
    e.push([a, m, b]);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (inner) { ctx.save(); ctx.clip(); inner(ctx); ctx.restore(); }
  if (line) e.forEach((s, i) => ink(ctx, s, { w: line, color, taper: 0.06, seed: seed + i, vary: 0.2 }));
}
export function line(ctx, a, b, o = {}) { ink(ctx, [a, [(a[0] + b[0]) / 2 + (o.bow || 0), (a[1] + b[1]) / 2 + (o.sag || 0)], b], o); }

// Broken dry-brush texture inside the current clip
export function drybrush(ctx, x0, y0, x1, y1, { n = 60, color = '#000', a = 0.06, seed = 1, len = 60, w = 3, angle = 0 } = {}) {
  const r = rng('dry', seed);
  ctx.save(); ctx.strokeStyle = css(color, a); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r.range(x0, x1), y = r.range(y0, y1), l = r.range(0.3, 1) * len, q = angle + (r() - 0.5) * 0.25;
    ctx.lineWidth = r.range(0.4, 1) * w; ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(q) * l * 0.5, y + Math.sin(q) * l * 0.5 + r.range(-3, 3), x + Math.cos(q) * l, y + Math.sin(q) * l); ctx.stroke();
  }
  ctx.restore();
}
// Leafy mass built from three tones of overlapping clumps
export function foliage(ctx, x, y, rx, ry, { color = '#6d9a45', seed = 1, n = 26, line = 3, size = 0.34, light = [-0.5, -0.8] } = {}) {
  const r = rng('fol', seed), dark = darker(color, 0.32), lit = lighter(color, 0.3), P = [];
  const rim = wobble(x, y, rx, ry, { n: 13, amp: 0.13, seed });
  // leafy edge: round scallops between points of a smooth rim
  const bumps = (pts, k) => { const q = sample(pts, true, Math.max(7, rx * 0.07)), o = [], g = 3 + (seed % 2 | 0), m = Math.max(7, Math.round(q.length / g)); for (let i = 0; i < m; i++) { const a = q[Math.floor((i / m) * q.length)], b = q[Math.floor(((i + 1) / m) * q.length) % q.length], n = v([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], x, y), h = k * (0.8 + 0.7 * h01(seed, i)); for (let j = 0; j < 6; j++) { const u = j / 6, z = Math.sin(u * Math.PI) ** 0.7 * h; o.push([lerp(a[0], b[0], u) + n[0] * z, lerp(a[1], b[1], u) + n[1] * z]); } } return o; };
  const v = (p, cx, cy) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const outline = bumps(rim, Math.min(rx, ry) * 0.11);
  ctx.beginPath(); trace(ctx, outline, true, 0.6); ctx.fillStyle = dark; ctx.fill();
  ctx.save(); ctx.beginPath(); trace(ctx, outline, true, 0.6); ctx.clip();
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); P.push([x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, (0.6 + r() * 0.7) * size * Math.min(rx, ry)]); }
  P.sort((a, b) => b[1] - a[1]);
  for (const [px, py, s] of P) { ctx.fillStyle = css(color, 0.85); ctx.beginPath(); trace(ctx, wobble(px + light[0] * s * 0.5, py + light[1] * s * 0.5, s, s * 0.86, { n: 9, amp: 0.16, seed: px }), true); ctx.fill(); }
  for (const [px, py, s] of P) {
    const up = ((px - x) / rx) * light[0] + ((py - y) / ry) * light[1];
    if (up < -0.1) continue;
    ctx.fillStyle = css(lit, 0.3 + 0.35 * up); ctx.beginPath(); trace(ctx, wobble(px + light[0] * s * 0.8, py + light[1] * s * 0.8, s * 0.6, s * 0.46, { n: 8, amp: 0.2, seed: py }), true); ctx.fill();
  }
  ctx.restore();
  if (line) ink(ctx, outline, { w: line, closed: true, seed, raw: true, color: mix(dark, INK, 0.62) });
  if (line) for (let i = 0; i < 5; i++) { const [px, py, s] = P[(i * 5 + 2) % P.length]; if (((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 > 0.5) continue; ink(ctx, [[px - s * 0.55, py], [px - s * 0.28, py + s * 0.2], [px, py + s * 0.02], [px + s * 0.3, py + s * 0.19], [px + s * 0.55, py - s * 0.04]], { w: line * 0.75, color: css(mix(dark, INK, 0.45), 0.55), taper: 0.3 }); }
}
export function glow(ctx, x, y, r, color, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, css(color, a)); g.addColorStop(0.45, css(color, a * 0.38)); g.addColorStop(1, css(color, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
export function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], css(s[1], s[2] ?? 1)) : g.addColorStop(i / (stops.length - 1), css(s))));
  return g;
}
