// Sound effects, all synthesised. Every call gets its own seed, so no two footsteps or splashes are the same recording.
// Each function returns a mono buffer; `at` in META is where its hit lies, so hits land exactly on the picture.
import { rng, TAU, clamp } from '../core/math.mjs';
import { buf, noiseBuf, osc, env, ad, bell, gain, add, mixAll, norm, drive, lp, hp, bp } from './dsp.mjs';

const bubble = (f, d, up = 0.6) => osc(d * 5, (t) => f * (1 + up * (t / d)), (t) => Math.min(1, t / 0.0015) * Math.exp(-t / d));
const grains = (sec, n, r, f0, f1, d = 0.006) => { const o = buf(sec); for (let i = 0; i < n; i++) { const a = r() ** 1.4 * sec * 0.8, f = r.range(f0, f1); add(o, env(bp(noiseBuf(d * 6, r() * 1e6), f, 1.6), ad(0.0006, d)), a, r.range(0.3, 1)); } return o; };
const thump = (f, d, r) => osc(d * 5, (t) => f * (1 + 1.1 * Math.exp(-t / (d * 0.3))) * r.range(0.98, 1.02), ad(0.002, d));
const SURF = {
  dirt: { low: 74, lowG: 0.75, g: 26, f: [500, 2600], body: 620, bodyG: 0.5 }, grass: { low: 66, lowG: 0.5, g: 40, f: [1800, 6500], body: 2600, bodyG: 0.35 }, wood: { low: 128, lowG: 1, g: 4, f: [700, 2200], body: 420, bodyG: 0.8, ring: 236 },
  stone: { low: 98, lowG: 0.6, g: 10, f: [1500, 5200], body: 1500, bodyG: 0.6 }, floor: { low: 104, lowG: 0.75, g: 3, f: [900, 2500], body: 760, bodyG: 0.65 }, snow: { low: 60, lowG: 0.4, g: 62, f: [2200, 7600], body: 3200, bodyG: 0.3, long: 1.7 }, sand: { low: 58, lowG: 0.5, g: 46, f: [1400, 4300], body: 1900, bodyG: 0.4, long: 1.3 },
};
export const SFX = {
  step(r, { surface = 'dirt', gait = 'walk', wet = false }) {
    const S = SURF[surface] || SURF.dirt, k = { walk: 1, confident: 1.12, sad: 0.8, sneak: 0.4, march: 1.3, run: 1.25 }[gait] || 1, L = S.long || 1, o = buf(0.42 * L), hit = (t, g) => { add(o, thump(S.low * r.range(0.9, 1.12), 0.032, r), t, S.lowG * g); add(o, env(bp(noiseBuf(0.16, r() * 1e6), S.body * r.range(0.85, 1.2), 0.9), ad(0.002, 0.026 * L)), t, S.bodyG * g * 1.6); add(o, grains(0.17 * L, Math.round(S.g * r.range(0.7, 1.2)), r, ...S.f), t, 0.55 * g); if (S.ring) add(o, osc(0.2, S.ring * r.range(0.95, 1.05), ad(0.001, 0.045), [1, 0.4, 0.2]), t, 0.35 * g); };
    hit(0, 1); hit(gait === 'run' ? 0.03 : r.range(0.06, 0.085), 0.5); if (wet) { add(o, SFX.squelch(r, {}), 0, 0.7); } return gain(o, 0.42 * k * r.range(0.85, 1.1));
  },
  squelch(r) { const o = buf(0.42), n = noiseBuf(0.3, r() * 1e6); add(o, env(bp(n, (t) => 380 + 2400 * t * (1 - t), 3), bell(0.22, 1.4)), 0, 1.5); for (let i = 0; i < 5; i++) add(o, bubble(r.range(260, 820), r.range(0.012, 0.03), 0.9), r.range(0, 0.2), r.range(0.15, 0.4)); return gain(o, 0.6); },
  splash(r, { size = 1 }) {
    const o = buf(1.9), n = noiseBuf(1.6, r() * 1e6); add(o, env(lp(hp(n, 260), (t) => 900 + 6800 * Math.exp(-t / 0.2), 0.8), (t) => Math.min(1, t / 0.008) * (0.95 * Math.exp(-t / 0.16) + 0.34 * Math.exp(-t / 0.5))), 0, 1);
    add(o, env(bp(noiseBuf(0.8, r() * 1e6), (t) => 420 - 250 * t, 0.8), ad(0.004, 0.13)), 0, 1.3); add(o, thump(58, 0.1, r), 0, 1.1 * size); // crown, body of water, impact
    for (let i = 0; i < 34; i++) add(o, bubble(r.range(420, 2300), r.range(0.006, 0.026), r.range(0.3, 1.2)), 0.07 + r() ** 1.5 * 1.25, r.range(0.05, 0.24)); // falling drops and bubbles
    return gain(drive(o, 1.2), 0.9 * clamp(0.35 + 0.65 * size));
  },
  drip(r) { const o = buf(0.3), f = r.range(780, 1650); add(o, bubble(f, 0.028, 1.3), 0.006, 0.6); add(o, bubble(f * 1.8, 0.008, 0.3), 0, 0.22); return gain(o, 0.6); },
  whoosh(r, { long = 1 }) { const d = 0.34 * long, f = r.range(520, 820); return gain(env(bp(noiseBuf(d, r() * 1e6), (t) => f * (1 + 2.4 * Math.sin((Math.PI * t) / d)), 1.5), bell(d, 1.8)), 1.1); },
  slip(r) { // squeak of a sole, then the classic slide whistle going up as the feet leave the ground
    const o = buf(0.95); add(o, env(bp(noiseBuf(0.2, r() * 1e6), (t) => 1500 + 5200 * t, 7), bell(0.18, 0.8)), 0, 1.8); add(o, osc(0.16, (t) => 1100 + 3200 * t + 90 * Math.sin(t * 310), bell(0.16, 0.7), [1, 0.4, 0.3]), 0, 0.12);
    const D = 0.72; add(o, osc(D, (t) => (430 + 1180 * (t / D) ** 0.8) * (1 + 0.012 * Math.sin(TAU * 7 * t)), (t) => Math.min(1, t / 0.03) * Math.min(1, (D - t) / 0.05), [1, 0.12, 0.05]), 0.13, 0.3); add(o, env(bp(noiseBuf(D, r() * 1e6), (t) => 430 + 1180 * (t / D) ** 0.8, 9), bell(D, 0.4)), 0.13, 0.18); return gain(o, 0.62);
  },
  fallWhistle(r, { dur = 0.7 }) { return gain(osc(dur, (t) => (1500 - 1150 * (t / dur) ** 1.25) * (1 + 0.014 * Math.sin(TAU * 8 * t)), (t) => Math.min(1, t / 0.03) * Math.min(1, (dur - t) / 0.04), [1, 0.1, 0.04]), 0.2); },
  scramble(r) { const o = buf(0.95); for (let i = 0; i < 13; i++) { const f = [196, 262][i % 2] * r.range(0.98, 1.03); add(o, osc(0.16, (t) => f * (1 + 0.35 * Math.exp(-t / 0.012)), ad(0.001, 0.036), [1, 0.35, 0.18]), i * 0.062, 0.5 + 0.03 * i); add(o, env(hp(noiseBuf(0.02, r() * 1e6), 1500), ad(0.0005, 0.004)), i * 0.062, 0.25); } return gain(o, 0.5); }, // feet running on the spot: bongos
  boing(r) { const f = r.range(150, 178); return gain(osc(0.75, (t) => f * (1 + 0.5 * Math.exp(-t / 0.05)) * (1 + 0.16 * Math.exp(-t / 0.3) * Math.sin(TAU * 13 * t)), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.2), [1, 0.6, 0.45, 0.3, 0.22, 0.14, 0.1]), 0.2); },
  thud(r, { size = 1 }) { const o = buf(0.55); add(o, thump(52, 0.09, r), 0, 1); add(o, env(lp(noiseBuf(0.3, r() * 1e6), 480), ad(0.002, 0.05)), 0, 0.9); add(o, grains(0.25, 14, r, 400, 1800), 0.01, 0.35); return gain(o, 0.85 * size); },
  land(r, o = {}) { return gain(SFX.thud(r, o), 0.7); },
  pop(r) { const f = r.range(300, 420); return gain(osc(0.1, (t) => f * (1 + 26 * t), ad(0.002, 0.018), [1, 0.2]), 0.55); },
  cloth(r) { const o = buf(0.3); for (let i = 0; i < 3; i++) add(o, env(bp(noiseBuf(0.12, r() * 1e6), r.range(1300, 3400), 0.9), bell(r.range(0.05, 0.11), 1.3)), i * r.range(0.05, 0.08), r.range(0.3, 0.6)); return gain(o, 0.4); },
  wipe(r) { const o = buf(0.62); for (const [a, up] of [[0, 1], [0.27, -1]]) { const d = 0.24, f = r.range(1300, 1700); add(o, env(bp(noiseBuf(d, r() * 1e6), (t) => f * (1 + up * 1.4 * (t / d - 0.5)), 1.6), bell(d, 1)), a, 1); add(o, osc(d, (t) => 640 * (1 + up * 0.5 * (t / d)) + 26 * Math.sin(t * 260), bell(d, 2), [1, 0.5, 0.2]), a, 0.07); } return gain(o, 0.6); },
  flick(r) { const o = buf(0.6); add(o, gain(SFX.whoosh(r, { long: 0.5 }), 0.6)); for (let i = 0; i < 6; i++) add(o, bubble(r.range(900, 2300), 0.01, 1), 0.14 + r() * 0.35, 0.16); return o; },
  slap(r) { const o = buf(0.2); add(o, env(bp(noiseBuf(0.12, r() * 1e6), 1500, 0.7), ad(0.0008, 0.016)), 0, 1.8); add(o, thump(150, 0.02, r), 0, 0.5); return gain(o, 0.6); },
  clap(r) { const o = buf(0.25); for (const t of [0, 0.009, 0.02]) add(o, env(bp(noiseBuf(0.14, r() * 1e6), r.range(1100, 1500), 1.1), ad(0.0008, 0.02)), t, 1.1); return gain(o, 0.6); },
  honk(r) { const D = 0.3, f0 = r.range(300, 340), o = buf(D + 0.1), src = osc(D, (t) => f0 * (1 + 0.45 * Math.sin((Math.PI * Math.min(t, D)) / D) ** 0.7 - 0.12 * (t / D)) + 14 * Math.sin(t * 420), (t) => Math.min(1, t / 0.014) * Math.min(1, (D - t) / 0.06), Array.from({ length: 22 }, (_, i) => 1 / (i + 1) ** 0.55)); add(src, noiseBuf(D, r() * 1e6), 0, 0.5); env(src, (t) => Math.min(1, t / 0.012) * clamp((D - t) / 0.05)); for (const [f, q, g] of [[760, 4, 1], [1450, 6, 0.9], [2650, 7, 0.4]]) add(o, bp(src, f, q), 0, g); return gain(norm(drive(o, 1.4)), 0.42); },
  cluck(r) { const o = buf(0.3); for (let i = 0, t = 0; i < 2; i++, t += 0.13) { const f = r.range(480, 620); add(o, bp(osc(0.08, (q) => f * (1 + 4 * q), bell(0.08, 0.7), Array.from({ length: 10 }, (_, j) => 1 / (j + 1))), 1300, 2), t, 1); } return gain(o, 0.4); },
  flap(r) { const o = buf(0.5); for (let i = 0; i < 4; i++) add(o, env(lp(noiseBuf(0.1, r() * 1e6), 900), bell(0.08, 1.2)), i * 0.105, 0.9); return gain(o, 0.6); },
  crash(r) { const o = buf(1.2); add(o, SFX.thud(r, {}), 0, 0.9); for (let i = 0; i < 9; i++) { const f = r.range(300, 2700); add(o, osc(0.4, f, ad(0.001, r.range(0.02, 0.09)), [1, 0.5, 0.3]), r() * 0.45, 0.2); } add(o, grains(0.8, 60, r, 800, 6000), 0, 0.5); return gain(o, 0.7); },
  explosion(r) { const o = buf(3); add(o, env(lp(noiseBuf(2.8, r() * 1e6), (t) => 120 + 5200 * Math.exp(-t / 0.18), 0.7), (t) => Math.min(1, t / 0.004) * (Math.exp(-t / 0.24) + 0.4 * Math.exp(-t / 0.8))), 0, 1.6); add(o, thump(38, 0.34, r), 0, 1.4); add(o, grains(2, 70, r, 300, 2600, 0.012), 0.12, 0.4); return norm(drive(o, 2), 0.95); },
  thunder(r) { const o = buf(4), n = noiseBuf(3.9, r() * 1e6), a = r() * 9; add(o, env(lp(n, (t) => 90 + 1500 * Math.exp(-t / 0.25), 0.7), (t) => Math.min(1, t / 0.02) * Math.exp(-t / 1.1) * (0.55 + 0.45 * Math.sin(t * 9 + a) * Math.sin(t * 5.3)))); return norm(drive(o, 1.6), 0.8); },
  spark(r) { return gain(grains(0.5, 26, r, 3000, 9000, 0.003), 0.5); },
  ding(r, { note = 0 }) { const f = 880 * 2 ** (note / 12), o = buf(1.1); [[1, 1, 0.32], [2.76, 0.4, 0.14], [5.4, 0.18, 0.06]].forEach(([k, g, d]) => add(o, osc(1.1, f * k, ad(0.001, d)), 0, g)); return gain(o, 0.28); },
  tick(r) { return gain(mixAll(0.05, [[osc(0.05, r.range(1900, 2400), ad(0.0006, 0.006), [1, 0.4])]]), 0.3); },
  draw(r, { dur = 0.6 }) { const o = env(bp(noiseBuf(dur, r() * 1e6), (t) => 3100 + 900 * Math.sin(t * 38 + 5), 1.4), (t) => bell(dur, 0.4)(t) * (0.5 + 0.5 * Math.abs(Math.sin(t * 34)))); return gain(o, 0.28); }, // pencil on paper
  rise(r, { dur = 0.8 }) { return gain(osc(dur, (t) => 260 * 2 ** ((1.6 * t) / dur), bell(dur, 0.8), [1, 0.2]), 0.16); },
  gasp(r) { const d = 0.24; return gain(env(bp(noiseBuf(d, r() * 1e6), (t) => 900 + 3900 * t, 1.7), (t) => (t / d) ** 0.7 * clamp((d - t) / 0.03)), 0.5); },
  sparkle(r) { const o = buf(1.2); for (let i = 0; i < 7; i++) add(o, SFX.ding(r, { note: 12 + [0, 4, 7, 12, 16, 19, 24][i] }), i * 0.055, 0.45); return o; },
  record(r) { const o = buf(0.5); add(o, env(bp(noiseBuf(0.42, r() * 1e6), (t) => 900 + 2600 * Math.abs(Math.sin(t * 17)), 3), bell(0.42, 0.5)), 0, 1.5); return gain(o, 0.5); },
  door(r) { const o = buf(0.9); add(o, osc(0.5, (t) => 190 + 150 * t + 30 * Math.sin(t * 46), (t) => bell(0.5, 0.8)(t) * (0.6 + 0.4 * Math.sin(t * 190)), Array.from({ length: 9 }, (_, i) => 1 / (i + 1))), 0, 0.1); add(o, SFX.thud(r, { size: 0.5 }), 0.55); return o; },
  bell(r) { const o = buf(4); [[1, 1, 1.4], [2, 0.6, 1], [2.4, 0.5, 0.8], [3, 0.3, 0.6], [4.5, 0.2, 0.3]].forEach(([k, g, d]) => add(o, osc(4, 196 * k, ad(0.003, d)), 0, g)); return gain(o, 0.2); },
};
