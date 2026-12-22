// The soundtrack. Sounds are not placed by hand: they follow from what happens on stage (steps, falls, splashes, weather,
// graphics), are panned to where it is seen, and make room for speech.
import { rng, clamp, h01 } from '../core/math.mjs';
import { SR, buf, add, gain, env, reverb, lufs, limit, lp, peak } from './dsp.mjs';
import { SFX } from './sfx.mjs';
import { ambience } from './ambience.mjs';
import { compose, ACCENTS } from './music.mjs';
import { infoEvents } from '../info/index.mjs';

const LEVEL = { step: 0.75, whoosh: 0.5, cloth: 0.6, squelch: 0.9, splash: 1, slip: 0.9, scramble: 0.75, boing: 0.8, pop: 0.7, honk: 0.75, flap: 0.6, drip: 0.6, wipe: 0.75, flick: 0.6, gasp: 0.6 };
const ROOM = { house: 0.16, apartment: 0.14, school: 0.3, shop: 0.22, interior: 0.18, castle: 0.12, mountains: 0.2, forest: 0.08, city: 0.1 };
// All sound events of one scene: [{t, sfx, pan, gain, opts}]
export function soundsOf(S, scene) {
  const o = [], W = S.W, pan = (t, x) => clamp((S.toScreen(clamp(t, 0, S.dur), x ?? 0, 0)[0] / W) * 2 - 1, -1.2, 1.2) * 0.62, puddle = (x) => S.puddles.some((p) => x !== undefined && Math.abs(x - p.x) < p.rx * 0.9);
  for (const e of S.events) { let k = e.type; if (!SFX[k]) continue; const wet = puddle(e.x); if (wet && (k === 'thud' || k === 'land')) k = 'splash'; o.push({ t: e.t, sfx: k, pan: pan(e.t, e.x), opts: { ...e, surface: S.env.surface, wet, size: k === 'splash' && e.type !== 'splash' ? 0.6 : 1 }, gain: e.gain ?? 1 }); }
  for (const id in S.actors) { const A = S.actors[id], h = A.spec.hat; if (h) { o.push({ t: h.off, sfx: 'whoosh', pan: 0, opts: { long: 0.7 }, gain: 0.7 }); if (h.on !== undefined) o.push({ t: h.on, sfx: 'pop', pan: pan(h.on, A.at(h.on).p.x), opts: {}, gain: 1.1 }); } let last = null; for (const e of A.spec.emotions || []) { if (e.t > 0 && ['surprise', 'panic', 'fear'].includes(e.e) && last !== e.e) o.push({ t: e.t, sfx: 'gasp', pan: pan(e.t, A.at(e.t).p.x), opts: {}, gain: 1 }); last = e.e; } }
  for (const p of S.props) { const x = p.path ? undefined : p.x; for (const t of p.honk || []) o.push({ t, sfx: p.type === 'hen' ? 'cluck' : 'honk', pan: pan(t, x), opts: {}, gain: 1 }); for (const t of p.flap || []) o.push({ t, sfx: 'flap', pan: pan(t, x), opts: {}, gain: 1 }); for (const [t, dx] of p.drips || []) o.push({ t, sfx: 'drip', pan: pan(t, p.x + (dx || 0)), opts: {}, gain: 1 }); }
  for (const f of scene.fx || []) { const k = { explosion: 'explosion', lightning: 'thunder', sparks: 'spark', splash: 'splash', dust: null, speedlines: 'whoosh', mark: 'pop' }[f.type]; if (k) o.push({ t: (f.t ?? 0) + (k === 'thunder' ? 0.35 : 0), sfx: k, pan: f.x !== undefined ? pan(f.t ?? 0, f.x) : 0, opts: { size: f.size }, gain: f.gain ?? 1 }); }
  for (const q of scene.info || []) for (const e of infoEvents(q)) o.push({ pan: 0, opts: {}, gain: 0.8, ...e });
  for (const q of scene.sounds || []) { if (!SFX[q.sfx]) throw new Error(`Невідомий звук "${q.sfx}". Є: ${Object.keys(SFX).join(', ')}`); o.push({ pan: q.x !== undefined ? pan(q.t, q.x) : 0, opts: q, gain: 1, ...q }); }
  return o.filter((e) => e.t >= 0 && e.t < S.dur).sort((a, b) => a.t - b.t);
}
export function mixFilm(film, player, { target = -14, log = () => {} } = {}) {
  const D = film.dur, bus = () => [buf(D), buf(D)], sfx = bus(), amb = bus(), mus = bus(), voi = bus(), room = buf(D), report = { events: [], cues: [] };
  const put = (b, x, at, g, pan = 0) => { const a = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4; add(b[0], x, at, g * Math.cos(a) * 1.414); add(b[1], x, at, g * Math.sin(a) * 1.414); };
  film.scenes.forEach((s, i) => {
    const S = player.stage(i), place = s.env?.type || 'village', tr = s.transition, nx = film.scenes[i + 1]?.transition, over = nx && nx.type !== 'fade' ? nx.dur : 0, wet = ROOM[place] ?? 0.05;
    const A = ambience(S.env.ambient || place, s.dur, { time: s.env?.time || 'day', wind: s.env?.wind ?? 1, seed: s.seed, fx: s.fx || [] }), fi = Math.max(0.12, tr.dur), fo = Math.max(0.12, over); env(A, (t) => clamp(t / fi) * clamp((s.dur - t) / fo)); const w = Math.round(0.011 * SR); put(amb, A, s.start, 0.6, -0.35); put(amb, A.subarray(w), s.start, 0.5, 0.5);
    soundsOf(S, s).forEach((e, j) => { const b = SFX[e.sfx](rng(e.sfx, s.seed, j, Math.round(e.t * 100)), e.opts || {}), g = (LEVEL[e.sfx] ?? 0.7) * (e.gain ?? 1) * clamp(0.75 + 0.14 * S.view(e.t).zoom, 0.6, 1.25); put(sfx, b, s.start + e.t, g, e.pan); if (wet) add(room, b, s.start + e.t, g * wet); report.events.push({ t: s.start + e.t, sfx: e.sfx }); });
    if (tr.type !== 'cut' && tr.type !== 'fade' && tr.type !== 'dissolve') put(sfx, SFX.whoosh(rng('tr', i), { long: 1.4 }), s.start, 0.6, 0);
    if (film.music !== 'off') { const cues = typeof s.music === 'string' ? [{ mood: s.music }] : s.music || []; cues.forEach((c, j) => { const t = c.t ?? 0, end = Math.min(c.until ?? s.dur, s.dur); if (end - t < 0.4) return; const b = compose({ mood: c.mood, dur: end - t, seed: c.seed ?? `${film.seed ?? film.title}:${i}:${j}`, cut: !!c.cut, bpm: c.bpm }); const g = 0.42 * (c.gain ?? 1); put(mus, b, s.start + t, g, -0.12); put(mus, b.subarray(620), s.start + t, g * 0.5, 0.75); report.cues.push({ t: s.start + t, mood: c.mood }); }); (s.accents || []).forEach((a, j) => { if (!ACCENTS[a.type]) throw new Error(`Невідомий акцент "${a.type}". Є: ${Object.keys(ACCENTS).join(', ')}`); put(mus, ACCENTS[a.type](rng('acc', i, j)), s.start + a.t, 0.42 * (a.gain ?? 1), 0.05); report.cues.push({ t: s.start + a.t, mood: a.type }); }); }
  });
  for (const l of film.lines) if (l.clip) { const S = player.stage(l.scene), p = l.kind === 'says' ? (S.toScreen(l.t, S.actors[l.actor].at(l.t).p.x, 0)[0] / S.W) * 2 - 1 : 0; put(voi, l.clip.data, l.start, 0.95 * (l.gain ?? 1), clamp(p, -1, 1) * 0.25); add(room, l.clip.data, l.start, (ROOM[film.scenes[l.scene].env?.type] ?? 0.03) * (l.kind === 'says' ? 0.8 : 0.15)); }
  // make room for speech: music and ambience step back while someone talks
  const duck = new Float32Array(voi[0].length); { let e = 0; const up = 1 - Math.exp(-1 / (0.05 * SR)), dn = 1 - Math.exp(-1 / (0.35 * SR)); for (let i = 0; i < duck.length; i++) { const v = Math.min(1, (Math.abs(voi[0][i]) + Math.abs(voi[1][i])) * 5); e += (v - e) * (v > e ? up : dn); duck[i] = e; } }
  const [rl, rr] = reverb(room, { size: 1.1, decay: 0.7 }), L = buf(D), R = buf(D); for (let i = 0; i < L.length; i++) { const k = Math.min(1, duck[i] * 1.3), m = 1 - 0.62 * k, a = 1 - 0.45 * k; L[i] = voi[0][i] + sfx[0][i] + mus[0][i] * m + amb[0][i] * a + rl[i]; R[i] = voi[1][i] + sfx[1][i] + mus[1][i] * m + amb[1][i] * a + rr[i]; }
  const fo = film.fadeOut ?? 0.35; if (fo) for (const c of [L, R]) env(c, (t) => clamp((D - t) / (fo + 0.15)));
  for (let k = 0; k < 3; k++) { const now = lufs(L, R); if (!Number.isFinite(now)) break; const g = 10 ** (clamp(target - now, -20, 24) / 20); gain(L, g); gain(R, g); limit(L, R); if (Math.abs(lufs(L, R) - target) < 0.4) break; }
  report.lufs = lufs(L, R); report.peak = Math.max(peak(L), peak(R)); return { L, R, report, voice: voi };
}
export function srt(film, max = 42) { const f = (t) => { const ms = Math.max(0, Math.round(t * 1000)), p = (n, w = 2) => String(n).padStart(w, '0'); return `${p(Math.floor(ms / 3.6e6))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; }; const o = []; for (const l of film.lines) { const w = l.clip?.words; if (!w) { o.push([l.start, l.start + l.dur, l.text]); continue; } let row = []; const flush = () => { if (row.length) o.push([l.start + row[0].a, l.start + row[row.length - 1].b + 0.15, row.map((q) => q.w).join(' ')]); row = []; }; for (const q of w) { row.push(q); const n = row.reduce((a, z) => a + z.w.length + 1, 0); if (n > max || (/[.!?…]$/.test(q.w) && n > 12)) flush(); } flush(); } o.sort((a, b) => a[0] - b[0]); return o.map(([a, b, s], i) => `${i + 1}\n${f(a)} --> ${f(Math.min(b, o[i + 1]?.[0] ?? b))}\n${s}\n`).join('\n'); }
