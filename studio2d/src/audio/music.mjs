// A small composer. Each cue gets its own key, melody, harmony and drum pattern from its mood and seed,
// so two scenes never share a tune. Instruments: bandura-like plucked strings, sopilka flute, accordion, bass, bells, drums.
import { rng, clamp, TAU } from '../core/math.mjs';
import { SR, buf, noiseBuf, osc, env, ad, gain, add, lp, hp, bp, string } from './dsp.mjs';

const MODES = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], ukr: [0, 2, 3, 6, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11], lydian: [0, 2, 4, 6, 7, 9, 11] };
export const MOODS = {
  playful: { bpm: [116, 128], mode: ['major', 'mixo'], prog: [[0, 3, 4, 0], [0, 0, 4, 0], [0, 5, 3, 4]], lead: 'sopilka', comp: 'oompah', drums: 'light', dens: 0.72, swing: 0.12 },
  happy: { bpm: [120, 134], mode: ['major', 'lydian'], prog: [[0, 4, 5, 3], [0, 3, 0, 4]], lead: 'pluck', comp: 'strum', drums: 'full', dens: 0.75 },
  comic: { bpm: [100, 112], mode: ['dorian', 'ukr'], prog: [[0, 0, 3, 0], [0, 4, 0, 4]], lead: 'pizz', comp: 'oompah', drums: 'wood', dens: 0.6, swing: 0.16 },
  tense: { bpm: [92, 104], mode: ['harm', 'ukr'], prog: [[0, 0, 5, 4], [0, 1, 0, 4]], lead: 'none', comp: 'ostinato', drums: 'pulse', dens: 0.4 },
  chase: { bpm: [148, 162], mode: ['harm', 'dorian'], prog: [[0, 0, 3, 4], [0, 5, 3, 4]], lead: 'pluck', comp: 'oompah', drums: 'full', dens: 0.95 },
  sad: { bpm: [62, 72], mode: ['minor', 'harm'], prog: [[0, 5, 3, 4], [0, 3, 5, 4]], lead: 'sopilka', comp: 'arp', drums: 'none', dens: 0.35 },
  calm: { bpm: [74, 86], mode: ['major', 'mixo'], prog: [[0, 5, 3, 4], [0, 2, 3, 0]], lead: 'pluck', comp: 'arp', drums: 'none', dens: 0.42 },
  mysterious: { bpm: [70, 80], mode: ['ukr', 'dorian'], prog: [[0, 1, 0, 6], [0, 6, 5, 0]], lead: 'bell', comp: 'pad', drums: 'none', dens: 0.35 },
  epic: { bpm: [88, 98], mode: ['minor', 'dorian'], prog: [[0, 5, 2, 6], [0, 6, 5, 6]], lead: 'accordion', comp: 'pad', drums: 'march', dens: 0.45 },
  historic: { bpm: [84, 94], mode: ['ukr', 'dorian'], prog: [[0, 3, 0, 4], [0, 6, 3, 0]], lead: 'pluck', comp: 'arp', drums: 'march', dens: 0.55 },
  warm: { bpm: [92, 102], mode: ['major'], prog: [[0, 3, 4, 3], [0, 5, 3, 4]], lead: 'pluck', comp: 'strum', drums: 'light', dens: 0.5 },
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const cache = new Map(); const memo = (k, f) => { if (!cache.has(k)) { if (cache.size > 400) cache.clear(); cache.set(k, f()); } return cache.get(k); };
const INS = {
  pluck: (m, d, r) => memo(`p${m}`, () => gain(lp(string(hz(m), 1.7, { bright: 0.62, decay: 0.9965, seed: m, pick: 0.13 }), 5200), 0.75)),
  pizz: (m) => memo(`z${m}`, () => gain(env(lp(string(hz(m), 0.5, { bright: 0.35, decay: 0.982, seed: m, pick: 0.3 }), 2600), (t) => Math.exp(-t / 0.14)), 1.1)),
  sopilka: (m, d) => { const L = Math.max(0.12, d * 0.94), f = hz(m), o = osc(L + 0.06, (t) => f * (1 - 0.025 * Math.exp(-t / 0.02) + 0.006 * clamp((t - 0.18) * 5) * Math.sin(TAU * 5.6 * t)), (t) => clamp(t / 0.025) * clamp((L + 0.06 - t) / 0.07) * (0.86 + 0.14 * Math.sin(TAU * 5.6 * t)), [1, 0.22, 0.12, 0.03]); add(o, env(bp(noiseBuf(L, m, d), f * 2, 2), (t) => 0.32 * Math.exp(-t / 0.04) + 0.06), 0, 0.5); return gain(o, 0.3); },
  accordion: (m, d) => { const L = d + 0.08, H = [1, 0.55, 0.5, 0.3, 0.3, 0.16, 0.14, 0.08], A = (t) => clamp(t / 0.05) * clamp((L - t) / 0.08); const o = osc(L, hz(m) * 1.003, A, H); add(o, osc(L, hz(m) * 0.996, A, H)); return gain(lp(o, 2700), 0.11); },
  pad: (m, d) => { const L = d + 0.5, H = [1, 0.4, 0.25, 0.14, 0.08], A = (t) => clamp(t / 0.5) * clamp((L - t) / 0.5); const o = osc(L, hz(m) * 1.004, A, H); add(o, osc(L, hz(m) * 0.997, A, H)); return gain(lp(o, 1500), 0.09); },
  bell: (m) => memo(`b${m}`, () => { const o = buf(1.6); [[1, 1, 0.6], [2.76, 0.35, 0.2], [5.4, 0.12, 0.08]].forEach(([k, g, d]) => add(o, osc(1.6, hz(m) * k, ad(0.002, d)), 0, g)); return gain(o, 0.22); }),
  bass: (m, d) => memo(`s${m}:${d.toFixed(2)}`, () => gain(lp(osc(Math.max(0.2, d), (t) => hz(m) * (1 + 0.02 * Math.exp(-t / 0.02)), (t) => clamp(t / 0.008) * Math.exp(-t / Math.max(0.16, d * 0.55)), [1, 0.5, 0.28, 0.12]), 700), 0.42)),
  kick: () => memo('k', () => gain(osc(0.3, (t) => 48 + 90 * Math.exp(-t / 0.022), ad(0.001, 0.09)), 0.6)), brush: () => memo('br', () => gain(env(hp(noiseBuf(0.14, 'br'), 2600), ad(0.003, 0.03)), 0.22)),
  shaker: () => memo('sh', () => gain(env(hp(noiseBuf(0.07, 'sh'), 6200), ad(0.008, 0.014)), 0.16)), wood: (m) => memo('w' + m, () => gain(osc(0.09, 780 + 190 * m, ad(0.0006, 0.013), [1, 0.4]), 0.24)),
  drum: () => memo('dr', () => { const o = osc(0.7, (t) => 78 + 34 * Math.exp(-t / 0.03), ad(0.002, 0.17)); add(o, env(lp(noiseBuf(0.2, 'dr'), 900), ad(0.001, 0.03)), 0, 0.5); return gain(o, 0.62); }),
};
// One musical cue. Returns mono buffer of the given length; ends on the tonic unless `cut` is set.
export function compose({ mood = 'playful', dur, seed = 1, cut = false, bpm: fixed }) {
  const M = MOODS[mood]; if (!M) throw new Error(`Unknown music mood "${mood}". Known: ${Object.keys(MOODS).join(', ')}`);
  const r = rng('music', mood, seed), scale = MODES[r.pick(M.mode)], root = 55 + Math.floor(r() * 8), prog = r.pick(M.prog), lead0 = r() < 0.25 && M.lead !== 'none' ? r.pick(['pluck', 'sopilka', 'accordion']) : M.lead;
  let bpm = fixed || r.range(...M.bpm); if (!cut) { const bars = Math.max(1, Math.round((dur * bpm) / 240)); const fit = (bars * 240) / Math.max(1, dur - 0.9); if (fit > bpm * 0.88 && fit < bpm * 1.14) bpm = fit; }
  const q = 60 / bpm, bar = 4 * q, bars = Math.ceil(dur / bar), o = buf(dur + 0.01), deg = (d) => root + 12 * Math.floor(d / 7) + scale[((d % 7) + 7) % 7], pl = (b, t, g) => add(o, b, t + r() * 0.006, g), sw = (e) => (e % 2 ? (M.swing || 0) * q * 0.5 : 0);
  // two motifs built from chord tones on the beat and neighbours between; phrases run A A' B A
  const motif = () => { let d = r.pick([0, 2, 4]); return Array.from({ length: 16 }, (_, i) => { const strong = i % 4 === 0; if (!strong && r() > M.dens) return null; d += r.pick(strong ? [-2, 0, 2] : [-1, -1, 1, 1, 2]); d = clamp(d, -3, 9); if (strong) d = [0, 2, 4, 7].reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a)); return d; }); };
  const A = motif(), B = motif(), lastBar = Math.max(0, Math.floor((dur - 0.7) / bar) - (cut ? -99 : 0));
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar, end = !cut && b >= lastBar, ch = end ? 0 : prog[b % prog.length], ph = Math.floor(b / 2) % 4, mt = ph === 2 ? B : A, var1 = ph === 1 && b % 2 === 1;
    if (end) { for (const d of [0, 2, 4, 7]) pl(INS.pluck(deg(d)), t0 + d * 0.012, 0.55); pl(INS.bass(deg(0) - 24, q * 2), t0, 0.9); if (M.drums !== 'none') pl(INS.kick(), t0, 0.8); break; }
    // harmony
    const tri = [ch, ch + 2, ch + 4];
    if (M.comp === 'oompah') for (let i = 0; i < 4; i++) { if (i % 2 === 0) pl(INS.bass(deg(i ? ch + 4 - 7 : ch) - 12, q * 0.8), t0 + i * q, 0.85); else for (const d of tri) pl(INS.pizz(deg(d)), t0 + i * q, 0.34); }
    else if (M.comp === 'strum') { pl(INS.bass(deg(ch) - 12, q * 1.6), t0, 0.8); pl(INS.bass(deg(ch + 4) - 24, q * 1.6), t0 + 2 * q, 0.7); for (const e of [2, 3, 5, 6, 7]) tri.forEach((d, i) => pl(INS.pluck(deg(d)), t0 + (e * q) / 2 + sw(e) + i * 0.011, 0.17 + 0.08 * r())); }
    else if (M.comp === 'arp') { pl(INS.bass(deg(ch) - 12, bar * 0.8), t0, 0.7); [0, 2, 4, 7, 4, 2, 4, 2].forEach((d, i) => pl(INS.pluck(deg(ch + d)), t0 + (i * q) / 2, 0.24 + 0.08 * r())); }
    else if (M.comp === 'ostinato') { for (let i = 0; i < 8; i++) pl(INS.pizz(deg(i % 4 === 3 ? ch + 1 : ch) - 12), t0 + (i * q) / 2, i % 2 ? 0.4 : 0.7); for (const d of tri) pl(INS.pad(deg(d) - 12, bar), t0, 0.5); }
    else { for (const d of tri) pl(INS.pad(deg(d), bar), t0, 0.75); pl(INS.bass(deg(ch) - 24, bar), t0, 0.7); }
    // melody
    if (lead0 !== 'none' && (b > 0 || M.dens > 0.5)) for (let i = 0; i < 8; i++) { const j = (b % 2) * 8 + i, v = mt[j]; if (v === null || v === undefined) continue; let n = 1; while (i + n < 8 && mt[j + n] === null) n++; const d = v + ch + (var1 && i > 3 ? 1 : 0), m = deg(d > 11 ? d - 7 : d) + 12; pl(INS[lead0](m, (n * q) / 2), t0 + (i * q) / 2 + sw(i), (i % 4 ? 0.62 : 0.8) * (lead0 === 'pluck' ? 0.7 : 1)); }
    // drums
    const D = M.drums; for (let i = 0; i < 8; i++) { const t = t0 + (i * q) / 2 + sw(i); if ((D === 'light' || D === 'full') && i % 2) pl(INS.shaker(), t, 0.7); if (D === 'full' && i % 4 === 0) pl(INS.kick(), t, 0.7); if (D === 'full' && i % 4 === 2) pl(INS.brush(), t, 0.9); if (D === 'light' && i % 4 === 2) pl(INS.brush(), t, 0.5); if (D === 'wood' && [0, 3, 6].includes(i)) pl(INS.wood(i % 2), t, 0.6); if (D === 'pulse' && (i === 0 || i === 1)) pl(INS.kick(), t, i ? 0.4 : 0.75); if (D === 'march' && [0, 3, 4].includes(i)) pl(INS.drum(), t, i === 3 ? 0.35 : 0.7); }
  }
  return env(o, (t) => clamp((dur - t) / (cut ? 0.015 : 0.35)));
}
// Short musical accents placed on story beats
export const ACCENTS = {
  sting: (r) => { const o = buf(1.4); for (const m of [40, 46, 52, 58]) add(o, INS.accordion(m + 7, 0.42), 0, 0.85); add(o, INS.drum(), 0, 0.9); return o; },
  surprise: (r) => { const o = buf(1); [60, 63, 66, 69, 72].forEach((m, i) => add(o, INS.pizz(m), i * 0.035, 0.75)); add(o, INS.accordion(72, 0.28), 0.17, 0.8); return o; },
  tada: (r) => { const o = buf(1.8); for (const m of [60, 64, 67]) add(o, INS.accordion(m, 0.12), 0, 0.8); for (const m of [60, 64, 67, 72]) { add(o, INS.accordion(m, 0.7), 0.2, 0.9); add(o, INS.pluck(m), 0.2, 0.4); } add(o, INS.kick(), 0.2, 0.9); return o; },
  womp: (r) => { const o = buf(2.6); [58, 57, 56, 55].forEach((m, i) => { const L = i === 3 ? 1.1 : 0.32, f = hz(m - 5); add(o, bp(osc(L, (t) => f * (1 + (i === 3 ? 0.028 * Math.sin(TAU * 5.4 * t) - 0.05 * (t / L) : 0)), (t) => clamp(t / 0.03) * clamp((L - t) / 0.08), Array.from({ length: 12 }, (_, k) => 1 / (k + 1) ** 0.7)), 760, 0.9), i * 0.37, 0.5); }); return o; },
  button: (r) => { const o = buf(1.6); [[67, 0], [66, 0.11], [67, 0.22], [72, 0.5]].forEach(([m, t]) => add(o, INS.pizz(m), t, 0.9)); for (const m of [48, 60, 64, 67]) add(o, INS.pluck(m), 0.5, 0.45); add(o, INS.kick(), 0.5, 0.8); return o; },
  drone: (r) => { const o = buf(3); for (const m of [36, 43, 49]) add(o, INS.pad(m, 2), 0, 1.1); return o; },
  twinkle: (r) => { const o = buf(2); [84, 88, 91, 96, 100].forEach((m, i) => add(o, INS.bell(m), i * 0.075, 0.6)); return o; },
};
