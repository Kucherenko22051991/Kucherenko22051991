// Deterministic maths helpers. Nothing here (or in any drawing code) may use Math.random or the clock:
// parallel render workers must produce identical frames.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const inv = (a, b, v) => clamp((v - a) / (b - a || 1e-9));
export const remap = (v, a, b, c, d) => lerp(c, d, inv(a, b, v));
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const deg = (d) => (d * Math.PI) / 180;
export const mod = (a, n) => ((a % n) + n) % n;

export const ease = {
  linear: (k) => k,
  in: (k) => k * k,
  out: (k) => 1 - (1 - k) * (1 - k),
  inOut: (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)),
  inCubic: (k) => k ** 3,
  outCubic: (k) => 1 - (1 - k) ** 3,
  inOutCubic: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - 4 * (1 - k) ** 3),
  outBack: (k) => { const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; },
  inBack: (k) => { const c = 1.70158; return (c + 1) * k ** 3 - c * k * k; },
  outElastic: (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 2 ** (-10 * k) * Math.sin(((k * 10 - 0.75) * TAU) / 3) + 1),
  outBounce: (k) => {
    const n = 7.5625, d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75;
    if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375;
    return n * (k -= 2.625 / d) * k + 0.984375;
  },
  hold: () => 0,
};
export const E = (name) => ease[name] || ease.inOut;

export function hash(...xs) {
  let h = 2166136261;
  for (const x of xs) {
    const s = typeof x === 'number' ? String(Math.round(x * 1000) / 1000) : String(x);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= 31; h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}
export const h01 = (...xs) => hash(...xs) / 4294967296;
export function rng(...seed) {
  let a = hash(...seed);
  const f = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a1, b1) => a1 + (b1 - a1) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}
// Smooth 1-D value noise in [-1, 1]
export function noise(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
  return lerp(h01(i, seed), h01(i + 1, seed), u) * 2 - 1;
}
export const fbm = (x, seed = 0) => noise(x, seed) * 0.6 + noise(x * 2.1, seed + 7) * 0.28 + noise(x * 4.3, seed + 13) * 0.12;

// Keyframed value: keys = [[t, value, easeName?], ...]; the ease belongs to the segment ENDING at that key.
export function track(keys, t) {
  if (!keys || !keys.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i];
      return lerp(v0, v1, E(e || 'inOut')(inv(t0, t1, t)));
    }
  }
  return keys[keys.length - 1][1];
}
// Smooth (Catmull-Rom style, monotone-limited) track, for arcs without a stop at every key.
export function curve(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 1; while (keys[i][0] < t) i++;
  const [t0, a] = keys[i - 1], [t1, b] = keys[i], h = t1 - t0, d = (b - a) / h;
  const tan = (j) => {
    if (j <= 0 || j >= n - 1) return 0;
    const dl = (keys[j][1] - keys[j - 1][1]) / (keys[j][0] - keys[j - 1][0]);
    const dr = (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]);
    return dl * dr <= 0 ? 0 : (2 * dl * dr) / (dl + dr);
  };
  const m0 = tan(i - 1), m1 = tan(i), k = (t - t0) / h, k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * m0 + (-2 * k3 + 3 * k2) * b + (k3 - k2) * h * m1;
}

export const v2 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, k) => [a[0] * k, a[1] * k],
  len: (a) => Math.hypot(a[0], a[1]),
  lerp: (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)],
  norm: (a) => { const l = Math.hypot(a[0], a[1]) || 1e-9; return [a[0] / l, a[1] / l]; },
};
// 3-D vectors: [forward, side(+ = character's left), up]
export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)],
};
// Two-bone IK in 3-D. Returns [joint, end]; `pole` is the direction the joint should bend toward.
export function ik(a, target, l1, l2, pole) {
  let d = v3.sub(target, a), L = v3.len(d);
  const max = (l1 + l2) * 0.9985, min = Math.abs(l1 - l2) + 0.5;
  const dir = L < 1e-6 ? [0, 0, -1] : v3.mul(d, 1 / L);
  L = clamp(L, min, max);
  const end = v3.add(a, v3.mul(dir, L));
  let p = v3.sub(pole, v3.mul(dir, v3.dot(pole, dir)));
  if (v3.len(p) < 1e-4) p = v3.cross(dir, [0, 1, 0.01]);
  p = v3.norm(p);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return [v3.add(a, v3.add(v3.mul(dir, x), v3.mul(p, y))), end];
}
