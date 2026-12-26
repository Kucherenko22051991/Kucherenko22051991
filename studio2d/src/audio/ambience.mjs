// Background sound of a place. Built from layers, chosen by environment, time of day, wind and weather; loops never repeat
// because every bird, car or creak is placed by a seeded random stream over the whole scene.
import { rng, TAU, clamp, fbm } from '../core/math.mjs';
import { buf, noiseBuf, osc, env, ad, bell, gain, add, lp, hp, bp, slow } from './dsp.mjs';
import { SFX } from './sfx.mjs';

const scatter = (dur, r, every, f) => { const o = buf(dur); for (let t = r.range(0, every); t < dur; t += r.range(every * 0.45, every * 1.6)) add(o, f(r), t, r.range(0.45, 1)); return o; };
const L = {
  wind: (d, s, k = 1) => { const n = lp(noiseBuf(d, 'w' + s), (t) => 260 + 260 * (1 + fbm(t * 0.4, s)), 0.8); return gain(env(n, slow(d, (t) => 0.35 + 0.65 * clamp(0.5 + fbm(t * 0.3, s + 'g')))), 0.42 * k); },
  leaves: (d, s, k = 1) => gain(env(bp(noiseBuf(d, 'l' + s), 4200, 0.6), slow(d, (t) => clamp(0.35 + 0.8 * fbm(t * 0.5, s)))), 0.1 * k),
  birds: (d, s) => scatter(d, rng('birds', s), 1.5, (r) => { const o = buf(0.9), n = 2 + Math.floor(r() * 5), f = r.range(2500, 4700), tr = r() < 0.4; for (let i = 0; i < n; i++) { const e = r.range(0.04, 0.1), g = r.range(-0.3, 0.35); add(o, osc(e, (t) => f * (1 + g * (t / e)) * (tr ? 1 + 0.05 * Math.sin(TAU * 38 * t) : 1), bell(e, 1.1), [1, 0.08]), i * r.range(0.09, 0.14), 1); } return gain(o, r.range(0.05, 0.13)); }),
  rooster: (d, s) => { const o = buf(d), r = rng('roo', s); if (d > 6) add(o, lp(osc(1.35, (t) => (t < 0.18 ? 520 : t < 0.36 ? 640 : t < 0.9 ? 840 : 840 - 460 * (t - 0.9)) + 12 * Math.sin(t * 60), (t) => (Math.abs(t - 0.18) < 0.02 || Math.abs(t - 0.36) < 0.02 ? 0.1 : 1) * Math.min(1, t / 0.03) * clamp((1.35 - t) / 0.3), [1, 0.7, 0.5, 0.3, 0.15]), 2200), r.range(0.4, 0.55) * d - 1.6, 0.035); return o; },
  crickets: (d, s) => { const o = buf(d); for (let i = 0; i < 3; i++) { const f = 4300 + i * 370, p = 0.62 + i * 0.13; add(o, osc(d, f, (t) => { const u = (t + i * 0.21) % p; return u < 0.24 ? 0.5 + 0.5 * Math.sin(TAU * 31 * u) : 0; }), 0, 0.022); } return o; },
  insects: (d, s) => gain(env(bp(noiseBuf(d, 'i' + s), 6100, 9), slow(d, (t) => 0.5 + 0.5 * Math.sin(TAU * 13 * t) * clamp(0.6 + fbm(t * 0.4, s)))), 0.05),
  owl: (d, s) => scatter(d, rng('owl', s), 7, () => { const o = buf(1.4); for (const [a, e] of [[0, 0.22], [0.42, 0.7]]) add(o, osc(e, (t) => 390 - 22 * (t / e), bell(e, 0.7)), a, 0.09); return o; }),
  traffic: (d, s) => { const o = gain(lp(noiseBuf(d, 't' + s), 210, 0.6), 0.6); add(o, scatter(d, rng('car', s), 4.2, (r) => { const e = r.range(2, 3.4); return gain(env(bp(noiseBuf(e, r() * 1e6), (t) => 520 - 190 * (t / e), 0.8), bell(e, 2.2)), 0.35); })); add(o, scatter(d, rng('horn', s), 11, (r) => gain(lp(osc(0.35, 392, bell(0.35, 0.3), [1, 0.8, 0.6, 0.3]), 1100), 0.03))); return o; },
  crowd: (d, s, k = 1) => { const o = buf(d); for (let i = 0; i < 7; i++) { const r = rng('cr', s, i), f = r.range(105, 235), v = osc(d, slow(d, (t) => f * (1 + 0.13 * fbm(t * 3, i + s))), slow(d, (t) => clamp(0.15 + fbm(t * 3.7, i * 9 + s)) * clamp(0.5 + fbm(t * 0.7, i + 's'))), [1, 0.8, 0.6, 0.45, 0.3, 0.2]); add(o, bp(v, r.range(480, 950), 1.4), 0, 0.075 * k); } return lp(o, 1700); },
  children: (d, s) => scatter(d, rng('ch', s), 2.6, (r) => { const f = r.range(520, 760), e = r.range(0.25, 0.6); return gain(bp(osc(e, (t) => f * (1 + 0.25 * Math.sin((Math.PI * t) / e)), bell(e, 0.8), [1, 0.7, 0.5, 0.3]), 1300, 1), 0.05); }),
  clock: (d) => { const o = buf(d); for (let i = 0; i < d; i++) add(o, gain(osc(0.03, i % 2 ? 1750 : 2150, ad(0.0005, 0.005), [1, 0.5]), 0.09), i); return o; },
  room: (d, s) => gain(lp(noiseBuf(d, 'r' + s), 170), 0.3), fridge: (d) => osc(d, 100, (t) => 0.012 + 0.002 * Math.sin(t), [1, 0.5, 0.25]),
  stream: (d, s) => { const o = gain(bp(noiseBuf(d, 'st' + s), 900, 0.5), 0.13); add(o, scatter(d, rng('bub', s), 0.11, (r) => osc(0.08, (t) => r.range(380, 1200) * (1 + 6 * t), ad(0.001, 0.014))), 0, 0.06); return o; },
  fire: (d, s) => { const o = gain(lp(noiseBuf(d, 'f' + s), 420), 0.3); add(o, scatter(d, rng('crk', s), 0.13, (r) => env(bp(noiseBuf(0.03, r() * 1e6), r.range(900, 3800), 1.5), ad(0.0004, 0.004))), 0, 0.5); return o; },
  rain: (d, s, k = 1) => { const o = gain(hp(lp(noiseBuf(d, 'ra' + s), 7800), 900), 0.17 * k); add(o, scatter(d, rng('dr', s), 0.05 / k, (r) => { const f = r.range(900, 2600); return osc(0.04, (t) => f * (1 + 9 * t), ad(0.0008, 0.007)); }), 0, 0.09); return o; },
  bells: (d, s) => scatter(d, rng('be', s), 9, (r) => gain(lp(SFX.bell(r), 1500), 0.22)), hammer: (d, s) => scatter(d, rng('ham', s), 1.3, (r) => gain(osc(0.4, r.range(1150, 1250), ad(0.0006, 0.07), [1, 0.6, 0.35]), 0.025)),
};
const PLACE = {
  village: [['wind', 0.7], ['leaves', 1], ['birds', 1, 'day'], ['insects', 1, 'day'], ['rooster', 1, 'day'], ['crickets', 1, 'night']], city: [['traffic', 1], ['crowd', 0.5]], house: [['room', 1], ['clock', 1], ['wind', 0.25]], apartment: [['room', 1], ['fridge', 1], ['traffic', 0.16]],
  school: [['room', 1], ['children', 1, 'day'], ['clock', 0.5]], forest: [['leaves', 1.6], ['wind', 0.6], ['birds', 1.2, 'day'], ['crickets', 0.8, 'night'], ['owl', 1, 'night']], mountains: [['wind', 1.5], ['birds', 0.3, 'day']], road: [['wind', 0.9], ['traffic', 0.45], ['insects', 0.6, 'day'], ['crickets', 1, 'night']],
  shop: [['room', 1], ['crowd', 0.6], ['fridge', 1]], castle: [['wind', 0.8], ['bells', 1], ['hammer', 1, 'day'], ['crowd', 0.35, 'day'], ['crickets', 0.7, 'night']], meadow: [['wind', 0.6], ['insects', 1.2, 'day'], ['birds', 1, 'day'], ['stream', 1], ['crickets', 1.2, 'night']], interior: [['room', 1], ['clock', 0.7]],
};
export function ambience(name, dur, { time = 'day', wind = 1, seed = 1, fx = [] } = {}) {
  const night = ['night', 'dusk', 'lamp'].includes(time), wet = fx.some((f) => f.type === 'rain'), o = buf(dur);
  for (const [k, g, when] of PLACE[name] || PLACE.village) { if (when === 'night' ? !night : when === 'day' && (night || wet)) continue; add(o, L[k](dur, `${seed}${k}`, 1), 0, g * (k === 'wind' || k === 'leaves' ? 0.5 + 0.5 * wind : 1)); }
  for (const f of fx) { const t = f.t ?? 0, d = Math.min(f.dur ?? 1e9, dur - t); if (d <= 0) continue; const e = (b) => env(b, (q) => clamp(q / 0.5) * clamp((d - q) / 0.5)); if (f.type === 'rain') add(o, e(L.rain(d, seed, f.amount ?? 1)), t, 1); else if (f.type === 'fire' || f.type === 'embers') add(o, e(L.fire(d, seed)), t, 0.8); else if (f.type === 'snow') add(o, e(L.wind(d, seed + 's', 0.6)), t, 0.6); }
  return o;
}
export const PLACES = Object.keys(PLACE);
