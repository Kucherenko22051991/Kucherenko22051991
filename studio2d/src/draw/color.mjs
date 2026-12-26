import { clamp, lerp } from '../core/math.mjs';
const memo = new Map();
export function rgb(c) {
  if (Array.isArray(c)) return c;
  let r = memo.get(c); if (r) return r;
  if (c[0] === '#') {
    const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join('') : c.slice(1);
    r = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    if (h.length === 8) r.push(parseInt(h.slice(6), 16) / 255);
  } else r = c.match(/[\d.]+/g).map(Number);
  memo.set(c, r); return r;
}
export const css = (c, a = 1) => { const [r, g, b, q = 1] = rgb(c); return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${+(a * q).toFixed(3)})`; };
export const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return css([0, 1, 2].map((i) => lerp(A[i], B[i], clamp(k)))); };
// Painterly shade: shadows drift to warm violet, lights to warm cream; never to plain grey.
export const darker = (c, k = 0.25) => mix(c, '#3a1f3d', k);
export const lighter = (c, k = 0.25) => mix(c, '#fff3d2', k);
