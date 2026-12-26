// Small audio toolkit: mono Float32Array buffers at 48 kHz, generators, filters, reverb, loudness, WAV.
import { rng, clamp, TAU } from '../core/math.mjs';
export const SR = 48000;
export const buf = (sec) => new Float32Array(Math.max(1, Math.ceil(sec * SR)));
export const make = (sec, f) => { const b = buf(sec); for (let i = 0; i < b.length; i++) b[i] = f(i / SR, i); return b; };
export const noiseBuf = (sec, ...seed) => { const r = rng('n', ...seed), b = buf(sec); for (let i = 0; i < b.length; i++) b[i] = r() * 2 - 1; return b; };
// Oscillator with a time-varying frequency; `harm` = amplitudes of harmonics 1, 2, 3...
export const osc = (sec, freq, amp = 1, harm = [1]) => { const b = buf(sec), F = typeof freq === 'function' ? freq : () => freq, A = typeof amp === 'function' ? amp : () => amp; let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, f = F(t); ph += f / SR; let v = 0; for (let h = 0; h < harm.length; h++) if (harm[h] && f * (h + 1) < SR * 0.45) v += harm[h] * Math.sin(TAU * ph * (h + 1)); b[i] = v * A(t); } return b; };
export const env = (b, f) => { for (let i = 0; i < b.length; i++) b[i] *= f(i / SR); return b; };
export const ad = (a, d) => (t) => (t < a ? t / a : Math.exp(-(t - a) / d));
export const bell = (d, p = 1) => (t) => (t <= 0 || t >= d ? 0 : Math.max(0, Math.sin((Math.PI * t) / d)) ** p);
// Slow control curve: sampled 200 times a second and interpolated, for expensive functions such as fbm
export const slow = (sec, f) => { const n = Math.ceil(sec * 200) + 2, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i / 200); return (t) => { const q = t * 200, i = Math.floor(q); return a[i] + (a[i + 1] - a[i]) * (q - i); }; };
export const gain = (b, g) => { for (let i = 0; i < b.length; i++) b[i] *= g; return b; };
export const add = (dst, src, at = 0, g = 1) => { const o = Math.round(at * SR); for (let i = Math.max(0, -o); i < src.length && i + o < dst.length; i++) dst[i + o] += src[i] * g; return dst; };
export const mixAll = (sec, parts) => { const o = buf(sec); for (const [b, at = 0, g = 1] of parts) add(o, b, at, g); return o; };
export const peak = (b) => { let m = 0; for (const v of b) { const a = Math.abs(v); if (a > m) m = a; } return m; };
export const norm = (b, p = 1) => { const m = peak(b); return m > 0 ? gain(b, p / m) : b; };
export const drive = (b, k) => { const n = Math.tanh(k); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k) / n; return b; };
// Biquad (RBJ). f may be a number or a function of time; updated every 32 samples.
export function filt(b, type, f, q = 0.707) {
  const F = typeof f === 'function' ? f : null; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0, b1, b2, a1, a2; const o = new Float32Array(b.length);
  const set = (fr) => { const w = (TAU * clamp(fr, 10, SR * 0.47)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); } else { b0 = al; b1 = 0; b2 = -al; } b0 /= a0; b1 /= a0; b2 /= a0; a1 = (-2 * c) / a0; a2 = (1 - al) / a0; };
  set(F ? F(0) : f); for (let i = 0; i < b.length; i++) { if (F && (i & 31) === 0) set(F(i / SR)); const x = b[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; } return o;
}
export const lp = (b, f, q) => filt(b, 'lp', f, q), hp = (b, f, q) => filt(b, 'hp', f, q), bp = (b, f, q) => filt(b, 'bp', f, q);
// Plucked string (Karplus-Strong) with fractional tuning
export function string(freq, sec, { bright = 0.5, decay = 0.996, seed = 1, pick = 0.18 } = {}) {
  const o = buf(sec), per = SR / freq, n = Math.floor(per - 0.5), fr = per - 0.5 - n, r = rng('ks', seed, Math.round(freq * 10)), d = new Float32Array(n + 2); let l = 0; for (let i = 0; i < n; i++) { const v = r() * 2 - 1; l += (v - l) * (0.12 + 0.88 * bright); d[i] = l; } const pk = Math.max(1, Math.floor(n * pick)), c = d.slice(); for (let i = 0; i < n; i++) d[i] = c[i] - c[(i + n - pk) % n];
  let p = 0, prev = 0; for (let i = 0; i < o.length; i++) { const a = d[p], b = d[(p + 1) % n], v = a + (b - a) * fr; o[i] = v; d[p] = (v * 0.5 + prev * 0.5) * decay; prev = v; p = (p + 1) % n; }
  const k = Math.min(o.length, 400); for (let i = 0; i < k; i++) o[o.length - 1 - i] *= i / k; return o;
}
// Stereo reverb: four combs and two allpasses per channel, slightly different left and right
export function reverb(m, { size = 1, decay = 0.72, damp = 0.35 } = {}) {
  const run = (sp) => { const o = new Float32Array(m.length); for (const T of [1557, 1617, 1491, 1422]) { const n = Math.round((T + sp) * size), d = new Float32Array(n); let p = 0, l = 0; for (let i = 0; i < m.length; i++) { const v = d[p]; l = v * (1 - damp) + l * damp; d[p] = m[i] + l * decay; o[i] += v * 0.25; if (++p >= n) p = 0; } } for (const T of [225, 556]) { const n = Math.round((T + sp) * size), d = new Float32Array(n); let p = 0; for (let i = 0; i < o.length; i++) { const v = d[p], y = v - o[i] * 0.5; d[p] = o[i] + y * 0.5; o[i] = y; if (++p >= n) p = 0; } } return o; };
  return [run(0), run(23)];
}
// Integrated loudness, ITU-R BS.1770 (K-weighting, gated). L and R at 48 kHz.
export function lufs(L, R) {
  const K = (x) => { const run = (b, [b0, b1, b2, a1, a2]) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const o = new Float32Array(b.length); for (let i = 0; i < b.length; i++) { const v = b[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; o[i] = y; } return o; }; return run(run(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]); };
  const l = K(L), r = K(R), n = Math.round(0.4 * SR), h = Math.round(0.1 * SR), z = []; for (let i = 0; i + n <= l.length; i += h) { let s = 0; for (let j = i; j < i + n; j++) s += l[j] * l[j] + r[j] * r[j]; z.push(s / n); } const db = (v) => -0.691 + 10 * Math.log10(v), g1 = z.filter((v) => v > 0 && db(v) > -70); if (!g1.length) return -Infinity; const m1 = g1.reduce((a, b) => a + b) / g1.length, g2 = g1.filter((v) => db(v) > db(m1) - 10); return db(g2.reduce((a, b) => a + b) / g2.length);
}
// Look-ahead peak limiter on a stereo pair, in place
export function limit(L, R, ceil = 0.84) {
  const la = Math.round(0.004 * SR), rel = Math.exp(-1 / (0.09 * SR)), n = L.length, need = new Float32Array(n); for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(L[i]), Math.abs(R[i])); need[i] = p > ceil ? ceil / p : 1; }
  const mn = new Float32Array(n); { const q = []; let h = 0; for (let i = n - 1; i >= 0; i--) { while (q.length > h && need[q[q.length - 1]] >= need[i]) q.pop(); q.push(i); while (q[h] > i + la) h++; mn[i] = need[q[h]]; } }
  let g = 1; const at = 1 - Math.exp(-4.5 / la); for (let i = 0; i < n; i++) { const m = mn[i]; g = m < g ? g + (m - g) * at : m + (g - m) * rel; const k = Math.min(g, need[i]); L[i] *= k; R[i] *= k; }
}
export function wavBytes(chs, rate = SR) { const c = chs.length, n = chs[0].length, b = new DataView(new ArrayBuffer(44 + n * c * 2)), w = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); }; w(0, 'RIFF'); b.setUint32(4, 36 + n * c * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, c, true); b.setUint32(24, rate, true); b.setUint32(28, rate * c * 2, true); b.setUint16(32, c * 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * c * 2, true); let o = 44; for (let i = 0; i < n; i++) for (let k = 0; k < c; k++, o += 2) b.setInt16(o, clamp(chs[k][i], -1, 1) * 32767, true); return new Uint8Array(b.buffer); }
export function readWav(bytes) { const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let o = 12, ch = 1, rate = SR; for (;;) { const id = String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3)), n = d.getUint32(o + 4, true); if (id === 'fmt ') { ch = d.getUint16(o + 10, true); rate = d.getUint32(o + 12, true); } if (id === 'data') { const N = Math.floor(Math.min(n, d.byteLength - o - 8) / 2 / ch), f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = d.getInt16(o + 8 + i * 2 * ch, true) / 32768; return { data: f, rate }; } o += 8 + n + (n & 1); if (o >= d.byteLength) throw new Error('WAV without data'); } }
// Windowed-sinc resampling to 48 kHz
export function resample(x, from) { if (from === SR) return x; const k = from / SR, n = Math.floor(x.length / k), o = new Float32Array(n), c = Math.min(1, 1 / k), W = 12; for (let i = 0; i < n; i++) { const p = i * k, i0 = Math.floor(p); let s = 0; for (let j = i0 - W + 1; j <= i0 + W; j++) { if (j < 0 || j >= x.length) continue; const u = p - j, v = u * c; s += x[j] * (Math.abs(v) < 1e-6 ? 1 : Math.sin(Math.PI * v) / (Math.PI * v)) * c * (0.5 + 0.5 * Math.cos((Math.PI * u) / W)); } o[i] = s; } return o; }
