// Motion library. Every motion is a pure function of (tau, dur, args, ctx) returning pose parameters.
// Locomotion plans real footfalls first and hangs the body on them, so planted feet never slide.
import { clamp, lerp, smooth, ease, inv, curve, track, TAU, h01 } from '../core/math.mjs';

const PI = Math.PI;
const bump = (k) => Math.sin(clamp(k) * PI);
const env = (t, d, a = 0.22, b = 0.26) => smooth(t / a) * smooth((d - t) / b);
// {param: [[t, value], ...]} evaluated with smooth arcs; times are fractions of `dur` when frac = true
const keys = (tbl, t) => { const o = {}; for (const k in tbl) o[k] = curve(tbl[k], t); return o; };

export const GAITS = {
  walk: { step: 84, rate: 1.95, lift: 17, bob: 5, sway: 0.05, arms: 0.62, elbow: 0.42, lean: 0.05, twist: 0.16, swing: 0.84 },
  confident: { step: 94, rate: 1.9, lift: 24, bob: 8, sway: 0.085, arms: 0.9, elbow: 0.6, lean: -0.02, twist: 0.26, swing: 0.84, chest: -0.12 },
  sad: { step: 58, rate: 1.35, lift: 8, bob: 3, sway: 0.05, arms: 0.2, elbow: 0.12, lean: 0.12, twist: 0.06, swing: 0.8, chest: 0.16 },
  sneak: { step: 66, rate: 1.25, lift: 44, bob: 7, sway: 0.04, arms: 0.1, elbow: 1.7, lean: 0.24, twist: 0.05, swing: 0.8, crouch: 20 },
  march: { step: 80, rate: 2.1, lift: 40, bob: 5, sway: 0.02, arms: 1.05, elbow: 0.3, lean: -0.04, twist: 0.12, swing: 0.8, chest: -0.1 },
  run: { step: 142, rate: 3.1, lift: 40, bob: 15, sway: 0.03, arms: 0.95, elbow: 1.65, lean: 0.27, twist: 0.3, swing: 1.3, flight: 1 },
};
export function planSteps(x0, x1, dur, g, K = 1) {
  const dist = x1 - x0, dir = Math.sign(dist) || 1, N = Math.max(1, Math.round(Math.abs(dist) / (g.step * K))), L = Math.abs(dist) / N, P = dur / (N + 0.6);
  const lands = []; // {foot, t, x}
  for (let k = 1; k <= N; k++) lands.push({ foot: k % 2 ? 'l' : 'r', t: P * k, x: x0 + dir * L * k });
  lands.push({ foot: (N + 1) % 2 ? 'l' : 'r', t: Math.min(dur, P * (N + 0.6)), x: x1 });
  return { x0, x1, dir, N, L, P, dur, lands };
}
export const gaitDuration = (dist, gait = 'walk', K = 1) => { const g = GAITS[gait] || GAITS.walk; return (Math.max(1, Math.round(Math.abs(dist) / (g.step * K))) + 0.6) / g.rate; };

function locomote(t, a, c) {
  const g = GAITS[a.gait] || GAITS.walk, pl = c.plan || (c.plan = planSteps(c.x0, a.to, c.dur, g, c.K)), { P, dir, L } = pl, o = {};
  t = clamp(t, 0, c.dur);
  const r = P * 1.0, V = 1 / (c.dur - r), u = t < r ? (V * t * t) / (2 * r) : t > c.dur - r ? 1 - (V * (c.dur - t) ** 2) / (2 * r) : V * (t - r / 2);
  const x = lerp(pl.x0, pl.x1, u), on = smooth(t / (P * 0.7)) * smooth((c.dur - t) / (P * 0.6));
  o.x = x;
  const reach = {};
  for (const f of ['l', 'r']) {
    let from = pl.x0, tl = -9, sw = null, landed = -9;
    for (const s of pl.lands) { if (s.foot !== f) continue; const t0 = Math.max(landed + 0.02, s.t - P * g.swing); if (t < t0) { tl = landed; sw = { pre: t0 }; break; } if (t < s.t) { sw = { t0, t1: s.t, from, to: s.x }; tl = landed; break; } from = s.x; landed = s.t; tl = s.t; sw = null; }
    let fx = from, fh = 0, fp = 0;
    if (sw && sw.t1) {
      const k = (t - sw.t0) / (sw.t1 - sw.t0); fx = lerp(sw.from, sw.to, ease.inOut(k) * 0.55 + k * 0.45);
      fh = Math.pow(bump(k), 0.85) * g.lift * (g.flight ? lerp(1.25, 0.75, k) : 1); fp = curve([[0, -0.75], [0.3, -0.5], [0.72, 0.28], [1, 0.34]], k) * on; fh += Math.max(0, -Math.sin(fp)) * 20;
    } else {
      const since = t - tl; if (since < P * 0.16) fp = 0.34 * (1 - since / (P * 0.16)) * on;
      if (sw && sw.pre) { const k = inv(sw.pre - P * 0.3, sw.pre, t); fp = -0.75 * k * k * on; fh = Math.max(0, -Math.sin(fp)) * 20; }
    }
    o[f + 'fx'] = fx - x; o[f + 'fh'] = fh; o[f + 'fp'] = fp; reach[f] = fx - x;
  }
  const d = ((reach.l - reach.r) * dir) / (L * 1.0), swing = clamp(d, -1.2, 1.2) * on; // +1: left foot leads
  const ph = t / P; // body rises over the planted leg, sinks at contact
  const up = g.flight ? Math.abs(Math.sin((ph + 0.18) * PI)) : 0.5 - 0.5 * Math.cos((ph - 0.12) * TAU);
  o.hip = -(g.crouch || 0) * on + (g.flight ? 0 : (up - 1) * g.bob * on);
  o.lift = g.flight ? up * g.bob * on : 0;
  if (g.flight) o.hip -= (1 - up) * 9 * on;
  o.lean = (g.lean + (g.flight ? 0.03 : 0.022) * Math.cos(ph * TAU)) * on; o.bend = (g.chest || 0) * on + 0.02 * Math.sin(ph * TAU) * on;
  o.roll = -g.sway * Math.sin(ph * PI) * on * 0.8; o.side = g.sway * Math.sin(ph * PI) * on;
  o.twist = -swing * g.twist * dir * (dir > 0 ? 1 : -1); o.hTilt = g.sway * 0.5 * Math.sin(ph * PI - 0.5) * on; o.hPitch = -g.lean * 0.6 * on + 0.03 * Math.sin(ph * TAU + 0.8) * on;
  const lag = 0.12; // hands trail the shoulders
  const s2 = clamp(swing - lag * Math.cos(ph * PI) * on, -1.2, 1.2);
  o.lsw = 0.08 - s2 * g.arms * 0.8; o.rsw = 0.08 + s2 * g.arms * 0.8;
  o.lel = lerp(0.3, g.elbow + Math.max(0, -s2) * (g.flight ? 0.25 : 0.5), on); o.rel = lerp(0.3, g.elbow + Math.max(0, s2) * (g.flight ? 0.25 : 0.5), on);
  o.lab = 0.16; o.rab = 0.16; o.lgrip = o.rgrip = g.flight ? 0.85 : 0.4;
  return o;
}

const seat = (B) => -((B.thigh + B.shin) * 0.985 + B.ankle - 30); // pelvis offset when sitting on the floor
const sitPose = (B, h = 0) => ({ hip: seat(B) + h, lfx: 0, rfx: 0 });

export const MOTIONS = {
  stand: { base: true, hold: true, dur: 1, f: () => ({}) },
  walk: { base: true, move: true, f: locomote, steps: true },
  run: { base: true, move: true, f: (t, a, c) => locomote(t, { ...a, gait: 'run' }, c), steps: true },
  jump: { base: true, dur: 1.15, f(t, a, c) {
    const d = c.dur, k = t / d, to = a.to ?? c.x0, h = a.h ?? 95, air = inv(0.34, 0.74, k), y = 4 * air * (1 - air) * h, tuck = bump(air);
    return { x: lerp(c.x0, to, air), lift: y, ...keys({ hip: [[0, 0], [0.24, -46], [0.36, 3], [0.7, 0], [0.8, -40], [1, 0]], lean: [[0, 0], [0.24, 0.32], [0.36, -0.05], [0.7, 0.05], [0.8, 0.28], [1, 0]], bend: [[0, 0], [0.24, 0.2], [0.4, -0.15], [0.8, 0.15], [1, 0]],
      lsw: [[0, 0.08], [0.24, -0.9], [0.42, 2.5], [0.7, 1.4], [0.82, -0.2], [1, 0.08]], rsw: [[0, 0.08], [0.24, -0.9], [0.42, 2.5], [0.7, 1.4], [0.82, -0.2], [1, 0.08]], lel: [[0, 0.3], [0.24, 0.5], [0.42, 0.25], [1, 0.3]], rel: [[0, 0.3], [0.24, 0.5], [0.42, 0.25], [1, 0.3]] }, k),
      lab: 0.16 + 0.3 * tuck, rab: 0.16 + 0.3 * tuck, lfh: tuck * 26, rfh: tuck * 34, lfp: -0.6 * tuck, rfp: -0.7 * tuck, squash: 0.35 * bump(inv(0.74, 0.92, k)) - 0.15 * tuck };
  }, ev: (d) => [[0.34 * d, 'whoosh'], [0.74 * d, 'land']] },
  startle: { base: true, dur: 0.7, f(t, a, c) { const k = t / c.dur; return { lift: 22 * bump(inv(0.12, 0.5, k)), ...keys({ hip: [[0, 0], [0.1, -14], [0.3, 2], [0.55, -16], [1, 0]], lean: [[0, 0], [0.1, 0.1], [0.35, -0.24], [1, -0.05]], bend: [[0, 0], [0.3, -0.2], [1, 0]], lsw: [[0, 0.1], [0.3, 1.1], [1, 0.4]], rsw: [[0, 0.1], [0.3, 1.0], [1, 0.4]], lab: [[0, 0.16], [0.3, 0.9], [1, 0.3]], rab: [[0, 0.16], [0.3, 0.9], [1, 0.3]], lel: [[0, 0.3], [0.3, 0.9], [1, 0.6]], rel: [[0, 0.3], [0.3, 0.9], [1, 0.6]], lgrip: [[0, 0.3], [0.3, -0.3], [1, 0.2]], rgrip: [[0, 0.3], [0.3, -0.3], [1, 0.2]] }, k) }; }, ev: () => [[0.05, 'boing']] },
  // The pratfall: proud high step over the hazard, heel skids, legs scramble, hang, drop, sit. Times are absolute seconds at dur = 3.
  slip: { base: true, hold: true, dur: 3, f(t, a, c) {
    const q = (t * 3) / c.dur, dir = c.dir, D = a.dist ?? 150, s = seat(c.B), land = 1.98, X = D * 0.98;
    const scr = smooth((q - 1.12) / 0.08) * smooth((1.62 - q) / 0.1), pedal = Math.sin(q * 34) * scr, pedal2 = Math.sin(q * 34 + PI) * scr;
    const wm = smooth((q - 0.98) / 0.12) * smooth((1.75 - q) / 0.2), wa = (q - 0.98) * 15; // windmilling arms
    const o = keys({
      dx: [[0, 0], [0.34, -7], [0.8, D * 0.52], [1.08, D * 0.66], [1.6, D * 0.74], [land, X], [3, X]],
      hip: [[0, 0], [0.34, -6], [0.62, 2], [0.86, -15], [1.1, -13], [1.6, -8], [1.75, -6], [land, s], [2.1, s - 5], [2.3, s + 1], [3, s]],
      lift: [[0, 0], [1.6, 0], [1.68, 14], [1.78, 34], [1.86, 26], [land, 0], [3, 0]],
      lean: [[0, 0], [0.34, -0.12], [0.8, 0.02], [1.02, -0.18], [1.3, -0.38], [1.6, -0.5], [1.8, -0.95], [land, -0.5], [2.14, -0.02], [2.4, -0.13], [3, -0.12]],
      bend: [[0, -0.12], [0.34, -0.2], [0.8, -0.1], [1.2, 0.18], [1.6, 0.3], [1.8, 0.45], [land, 0.3], [2.14, 0.34], [2.5, 0.16], [3, 0.18]],
      squash: [[0, 0], [1.75, -0.35], [land, 0.1], [2.06, 0.95], [2.24, -0.2], [2.4, 0.08], [3, 0]],
      // front (left) foot strides over, skids; rear foot follows
      Lx: [[0, 0], [0.18, 6], [0.5, D * 0.62], [0.82, D * 1.1], [0.95, D * 1.16], [1.2, D * 1.42], [1.6, D * 1.4], [1.8, D * 1.62], [land, D * 1.62], [3, D * 1.6]],
      Lh: [[0, 0], [0.18, 40], [0.45, 62], [0.66, 40], [0.82, 0], [1.1, 0], [1.6, 8], [1.8, 112], [1.9, 104], [2.08, 10], [2.16, 16], [2.3, 0], [3, 0]],
      Lp: [[0, 0], [0.2, -0.3], [0.6, 0.5], [0.82, 0.3], [1.1, 0.35], [1.6, 0.3], [1.8, 1.1], [2.08, 0.9], [3, 0.85]],
      Rx: [[0, 0], [0.72, 0], [1.1, D * 0.34], [1.6, D * 0.5], [1.8, D * 1.35], [land, D * 1.52], [3, D * 1.52]],
      Rh: [[0, 0], [0.72, 6], [0.95, 14], [1.1, 4], [1.6, 4], [1.8, 82], [1.9, 88], [2.1, 14], [2.2, 20], [2.34, 0], [3, 0]],
      Rp: [[0, 0], [0.5, -0.1], [0.8, -0.7], [1.1, -0.2], [1.6, 0.2], [1.8, 1.0], [2.1, 0.8], [3, 0.9]],
      lsw: [[0, 0.1], [0.34, -0.7], [0.8, -0.5], [1.0, 0.8], [1.6, 1.6], [1.8, 2.3], [land, 1.6], [2.12, 0.1], [2.4, -0.25], [3, -0.25]], rsw: [[0, 0.1], [0.34, 0.9], [0.8, 0.9], [1.0, 0.6], [1.6, 1.4], [1.8, 2.1], [land, 1.7], [2.12, 0.0], [2.4, -0.35], [3, -0.35]],
      lab: [[0, 0.2], [0.8, 0.35], [1.05, 1.0], [1.8, 0.8], [2.12, 0.5], [3, 0.42]], rab: [[0, 0.2], [0.8, 0.3], [1.05, 1.0], [1.8, 0.8], [2.12, 0.5], [3, 0.42]],
      lel: [[0, 0.4], [0.5, 0.7], [1.0, 0.3], [1.8, 0.35], [2.12, 0.1], [3, 0.12]], rel: [[0, 0.4], [0.5, 0.8], [1.0, 0.3], [1.8, 0.35], [2.12, 0.1], [3, 0.12]],
      hPitch: [[0, -0.1], [0.34, -0.2], [0.8, -0.08], [1.05, 0.2], [1.6, 0.25], [1.8, 0.3], [land, 0.1], [2.1, 0.34], [2.4, 0.06], [3, 0.05]],
      gw: [[0, 0], [1.9, 0], [2.1, 1], [3, 1]], g: [[0, 0.4], [0.95, 0.4], [1.05, -0.3], [3, -0.2]],
    }, q);
    const r = { x: c.x0 + dir * o.dx, hip: o.hip, lift: o.lift, lean: o.lean, bend: o.bend, squash: o.squash, hPitch: o.hPitch, lel: o.lel, rel: o.rel, lgrip: o.g, rgrip: o.g };
    r.lfx = dir * (o.Lx - o.dx + pedal * 26); r.lfh = o.Lh + Math.max(0, pedal) * 14; r.lfp = o.Lp; r.rfx = dir * (o.Rx - o.dx + pedal2 * 30); r.rfh = o.Rh + Math.max(0, pedal2) * 16; r.rfp = o.Rp;
    r.lsw = lerp(o.lsw, 1.5 + Math.sin(wa) * 1.5, wm); r.lab = lerp(o.lab, 0.75 + Math.cos(wa) * 0.45, wm); r.rsw = lerp(o.rsw, 1.5 + Math.sin(wa + 2.4) * 1.5, wm); r.rab = lerp(o.rab, 0.75 + Math.cos(wa + 2.4) * 0.45, wm);
    r.lgw = r.rgw = o.gw; r.lgx = dir * -46; r.rgx = dir * -34; r.lgd = -46; r.rgd = 44; r.lgh = r.rgh = 12;
    r.hTilt = 0.12 * Math.sin(q * 20) * wm; r.gait = 0; r.feetDown = q > 1.6 && q < 2.3 ? 0 : 1;
    return r;
  }, ev: (d) => { const k = d / 3; return [[0.2 * k, 'whoosh'], [0.82 * k, 'squelch'], [0.98 * k, 'slip'], [1.14 * k, 'scramble'], [1.62 * k, 'whoosh'], [1.98 * k, 'splash']]; } },
  trip: { base: true, hold: true, dur: 1.5, f(t, a, c) { // falls forward onto the hands
    const k = t / c.dur, d = c.dir, s = seat(c.B); const o = keys({ x: [[0, 0], [0.3, 40], [0.6, 110], [1, 116]], hip: [[0, 0], [0.2, -10], [0.6, s + 8], [0.7, s - 2], [1, s]], lean: [[0, 0], [0.25, 0.35], [0.6, 1.42], [0.72, 1.32], [1, 1.36]], sw: [[0, 0.1], [0.3, 1.9], [0.6, 2.2], [1, 1.9]], fx: [[0, 0], [0.6, -150], [1, -158]], fh: [[0, 0], [0.4, 30], [0.62, 46], [0.8, 6], [1, 4]], hp: [[0, 0], [0.3, -0.4], [0.6, -0.8], [1, -0.55]] }, k);
    return { x: c.x0 + d * o.x, hip: o.hip, lean: o.lean, lsw: o.sw, rsw: o.sw * 0.95, lab: 0.35, rab: 0.35, lel: 0.3, rel: 0.4, lfx: d * o.fx * 0.75, rfx: d * o.fx * 0.7, lfh: o.fh, rfh: o.fh * 0.8, lfp: -1.2 * smooth(k * 2), rfp: -1.2 * smooth(k * 2), hPitch: o.hp, lgrip: -0.2, rgrip: -0.2 };
  }, ev: (d) => [[0.05, 'slip'], [0.62 * d, 'thud']] },
  // From a floor sit to standing: lean in, hands push, knees gather, uncurl.
  getup: { base: true, dur: 1.7, f(t, a, c) {
    const k = t / c.dur, d = c.dir, s = seat(c.B), o = keys({ x: [[0, 0], [0.35, 8], [0.7, 62], [1, 70]], hip: [[0, s], [0.18, s - 3], [0.42, s + 26], [0.7, -44], [0.86, -4], [1, 0]], lean: [[0, -0.12], [0.2, 0.32], [0.45, 0.95], [0.68, 0.72], [0.88, 0.06], [1, 0]], bend: [[0, 0.18], [0.3, 0.35], [0.65, 0.4], [0.9, -0.05], [1, 0]],
      Lx: [[0, 95], [0.32, 62], [1, 70]], Rx: [[0, 84], [0.18, 82], [0.44, 40], [1, 70]], Lh: [[0, 0], [0.16, 16], [0.32, 0], [1, 0]], Rh: [[0, 0], [0.18, 0], [0.32, 20], [0.44, 0], [1, 0]], P: [[0, 0.86], [0.3, 0.1], [1, 0]], gw: [[0, 1], [0.35, 1], [0.6, 0], [1, 0]], gx: [[0, -42], [0.35, 6], [1, 20]], sw: [[0, -0.2], [0.5, 0.5], [0.75, 0.3], [1, 0.08]], hp: [[0, 0.05], [0.4, -0.35], [0.75, -0.1], [1, 0]] }, k);
    const x = c.x0 + d * o.x; const feet = (v) => d * (v - o.x);
    return { x, hip: o.hip, lean: o.lean, bend: o.bend, lfx: feet(o.Lx), rfx: feet(o.Rx), lfh: o.Lh, rfh: o.Rh, lfp: o.P, rfp: o.P, lgw: o.gw, rgw: o.gw, lgx: d * o.gx, rgx: d * (o.gx + 10), lgd: -44, rgd: 42, lgh: 12, rgh: 12, lsw: o.sw, rsw: o.sw, lab: 0.35, rab: 0.35, lel: 0.3, rel: 0.3, hPitch: o.hp, lgrip: -0.1, rgrip: -0.1 };
  }, ev: (d) => [[0.32 * d, 'step'], [0.44 * d, 'step']] },
  sit: { base: true, hold: true, dur: 1, f(t, a, c) { const k = smooth(t / c.dur), H = a.h ?? 78, st = (c.B.thigh + c.B.shin) * 0.985 + c.B.ankle; return { hip: lerp(0, H - st + 14, k), x: c.x0 - c.dir * 34 * k, lfx: c.dir * 56 * k, rfx: c.dir * 50 * k, lean: 0.5 * bump(k) * 0.9 - 0.04 * k, bend: 0.06 * k, lsw: lerp(0.08, 0.62, k), rsw: lerp(0.08, 0.62, k), lel: lerp(0.3, 0.75, k), rel: lerp(0.3, 0.75, k), ltw: 0.5, rtw: 0.5, lab: 0.1, rab: 0.1 }; }, ev: (d) => [[d * 0.85, 'cloth']] },
  standup: { base: true, dur: 0.9, f(t, a, c) { const k = 1 - smooth(t / c.dur), H = a.h ?? 78, st = (c.B.thigh + c.B.shin) * 0.985 + c.B.ankle; return { hip: lerp(0, H - st + 14, k), x: c.x0 + c.dir * 34 * (1 - k), lfx: c.dir * 56 * k, rfx: c.dir * 50 * k, lean: 0.6 * bump(k), lsw: lerp(0.08, 0.62, k), rsw: lerp(0.08, 0.62, k), lel: lerp(0.3, 0.75, k), rel: lerp(0.3, 0.75, k) }; } },
  pickup: { base: true, dur: 1.6, f(t, a, c) { const k = t / c.dur, o = keys({ hip: [[0, 0], [0.4, -62], [0.52, -60], [0.8, -6], [1, 0]], lean: [[0, 0], [0.4, 0.62], [0.52, 0.62], [0.82, 0], [1, 0]], bend: [[0, 0], [0.4, 0.4], [0.8, -0.05], [1, 0]], gw: [[0, 0], [0.3, 0.8], [0.42, 1], [0.54, 1], [0.75, 0], [1, 0]], sw: [[0, 0.08], [0.6, 0.6], [0.85, 0.75], [1, 0.7]], el: [[0, 0.3], [0.7, 0.7], [1, 1.25]] }, k); return { hip: o.hip, lean: o.lean, bend: o.bend, lgw: o.gw, rgw: o.gw, lgx: c.dir * 58, rgx: c.dir * 54, lgd: -14, rgd: 20, lgh: 16, rgh: 16, lsw: o.sw, rsw: o.sw, lel: o.el, rel: o.el, ltw: 0.4, rtw: 0.4, hPitch: 0.2 * bump(k), lgrip: lerp(-0.2, 0.6, inv(0.42, 0.5, k)), rgrip: lerp(-0.2, 0.6, inv(0.42, 0.5, k)) }; }, ev: (d) => [[0.45 * d, 'cloth'], [0.5 * d, 'pop']] },
  dance: { base: true, dur: 4, f(t, a, c) { // hopak-flavoured: squat kicks with folded arms and hand-on-hip hops
    const bpm = a.bpm ?? 124, b = (t * bpm) / 60, on = env(t, c.dur, 0.3, 0.3), bar = Math.floor(b / 8) % 2, h = Math.abs(Math.sin(b * PI)), side = Math.sin(b * PI * 0.5), al = Math.floor(b) % 2 ? 1 : -1, kick = Math.pow(bump(b % 1), 0.8);
    if (bar === 1) return { hip: (-52 + h * 16) * on, lift: h * 8 * on, lean: -0.05, lfx: (al > 0 ? 62 * kick : 0) * on, rfx: (al < 0 ? -62 * kick : 0) * on, lfd: al > 0 ? 30 * kick * on : 0, rfd: al < 0 ? 30 * kick * on : 0, lfh: al > 0 ? 34 * kick * on : 0, rfh: al < 0 ? 34 * kick * on : 0, lfp: al > 0 ? 0.6 * kick : 0, rfp: al < 0 ? 0.6 * kick : 0, lsw: lerp(0.08, 0.95, on), rsw: lerp(0.08, 0.95, on), lel: 1.55, rel: 1.55, ltw: 1.35, rtw: 1.35, lab: 0.05, rab: 0.05, hTilt: side * 0.12 };
    return { hip: -h * 12 * on, lift: h * 16 * on, roll: side * 0.08 * on, side: -side * 0.18 * on, twist: side * 0.3 * on, lfh: al > 0 ? 30 * kick * on : 0, rfh: al < 0 ? 30 * kick * on : 0, lfp: -0.4 * (al > 0 ? kick : 0), rfp: -0.4 * (al < 0 ? kick : 0), lsw: lerp(0.08, 2.7 + side * 0.25, on), lab: lerp(0.16, 0.5, on), lel: lerp(0.3, 0.5 + h * 0.3, on), rsw: lerp(0.08, -0.35, on), rab: lerp(0.16, 0.75, on), rel: lerp(0.3, 1.75, on), rtw: 1.0, hTilt: -side * 0.14 * on, lgrip: 0, rgrip: 0.7 };
  }, ev: (d, a) => { const s = 60 / (a.bpm ?? 124), o = []; for (let x = s; x < d; x += s) o.push([x, 'step']); return o; } },
  push: { base: true, dur: 2, f(t, a, c) { const on = env(t, c.dur, 0.35, 0.3), w = Math.sin(t * 5) * 0.05; return { x: c.x0 + c.dir * (a.move || 0) * smooth(t / c.dur), hip: -22 * on, lean: (0.42 + w) * on, lfx: -c.dir * 58 * on, rfx: c.dir * 26 * on, lsw: lerp(0.08, 1.45, on), rsw: lerp(0.08, 1.45, on), lel: lerp(0.3, 0.35 + w * 4, on), rel: lerp(0.3, 0.35 - w * 4, on), lgrip: -0.3, rgrip: -0.3, hPitch: 0.1 * on }; } },
  bow: { base: true, dur: 1.5, f(t, a, c) { const k = Math.pow(bump(t / c.dur), 0.7); return { lean: 0.65 * k, bend: 0.35 * k, hPitch: 0.15 * k, rsw: 0.08 + 0.7 * k, rel: 0.3 + 1.5 * k, rtw: 0.3 + 0.9 * k, lab: 0.16 + 0.3 * k, hip: -6 * k }; } },
  dodge: { base: true, dur: 0.9, f(t, a, c) { const k = bump(t / c.dur); return { lean: -0.45 * k, hip: -26 * k, bend: -0.1 * k, lfx: c.dir * 30 * k, lab: 0.16 + 0.8 * k, rab: 0.16 + 0.8 * k }; }, ev: () => [[0.1, 'whoosh']] },
  hug: { base: true, dur: 2.2, f(t, a, c) { const on = env(t, c.dur, 0.5, 0.4); return { lean: 0.12 * on, lsw: lerp(0.08, 1.35, on), rsw: lerp(0.08, 1.2, on), lel: lerp(0.3, 0.9, on), rel: lerp(0.3, 0.9, on), ltw: lerp(0.3, 1.4, on), rtw: lerp(0.3, 1.4, on), lab: lerp(0.16, 0.45, on), rab: lerp(0.16, 0.45, on), hTilt: 0.15 * on }; }, ev: () => [[0.4, 'cloth']] },
  // ---- upper-body gestures: play on top of whatever the legs are doing
  wave: { dur: 1.6, f(t, a, c) { const on = env(t, c.dur), s = Math.sin(t * 13); return { w: on, rsw: 2.35, rab: 0.55, rel: 0.75 + 0.42 * s, rtw: -1.2, rgrip: -0.3, hTilt: 0.08, side: -0.04 }; } },
  flail: { dur: 1.6, f(t, a, c) { const on = env(t, c.dur, 0.12, 0.2), q = t * 17; return { w: on, lsw: 1.7 + Math.sin(q) * 1.2, rsw: 1.7 + Math.sin(q + 2.2) * 1.2, lab: 0.8 + 0.4 * Math.cos(q), rab: 0.8 + 0.4 * Math.cos(q + 2.2), lel: 0.4, rel: 0.4, lgrip: -0.3, rgrip: -0.3 }; }, ev: () => [[0.1, 'whoosh'], [0.6, 'whoosh']] },
  point: { dur: 1.3, f(t, a, c) { const on = env(t, c.dur, 0.18), o = ease.outBack(clamp(t / 0.3)); return { w: on, rsw: 0.5 + 1.0 * o, rab: 0.15, rel: 0.2 + 1.2 * (1 - clamp(o)), rtw: 0.2, rgrip: 0.9, rpoint: 1, lean: 0.05 }; }, ev: () => [[0.05, 'whoosh']] },
  shrug: { dur: 1.2, f(t, a, c) { const on = env(t, c.dur, 0.2, 0.3); return { w: on, shrug: 0.95, lsw: 0.6, rsw: 0.6, lab: 0.42, rab: 0.42, lel: 1.35, rel: 1.35, ltw: -0.95, rtw: -0.95, lgrip: -0.35, rgrip: -0.35, hTilt: 0.16 }; }, ev: () => [[0.05, 'cloth']] },
  facepalm: { dur: 1.6, f(t, a, c) { const on = env(t, c.dur, 0.24, 0.35); return { w: on, rhw: 1, rhf: 1.02, rhs: -0.1, rhh: 0.15, rgrip: -0.1, hPitch: 0.24, bend: 0.14, blink: 1 }; }, ev: () => [[0.22, 'slap']] },
  wipe: { dur: 1.7, f(t, a, c) { // hand drags across the face top to bottom, then flicks the water off
    const k = t / c.dur, on = smooth(t / 0.22) * smooth((c.dur - t) / 0.28), h = keys({ s: [[0, -0.9], [0.14, -0.55], [0.4, 0.42], [0.52, 0.5], [1, 0.5]], h: [[0, -0.4], [0.14, 0.42], [0.34, 0.1], [0.52, -0.62], [1, -0.7]], f: [[0, 0.8], [0.14, 1.02], [0.36, 1.2], [0.52, 1.06], [1, 1]], hw: [[0, 1], [0.54, 1], [0.66, 0], [1, 0]], sw: [[0, 0.6], [0.6, 1.1], [0.72, 0.15], [0.8, 0.35], [1, 0.1]], el: [[0, 1.4], [0.6, 1.8], [0.72, 0.15], [0.8, 0.5], [1, 0.3]] }, k);
    return { w: on, rhw: h.hw, rhf: h.f, rhs: h.s, rhh: h.h, rsw: h.sw, rel: h.el, rab: 0.4, rtw: 0.2, rgrip: k < 0.56 ? 0.05 : -0.3, blink: smooth(inv(0.05, 0.14, k)) * smooth(inv(0.62, 0.52, k)), hPitch: 0.1 * bump(k * 1.6), hTilt: -0.1 * bump(k * 1.7), puff: 0.8 * bump(inv(0.3, 0.7, k)) };
  }, ev: (d) => [[0.12 * d, 'wipe'], [0.7 * d, 'flick']] },
  think: { dur: 2, f(t, a, c) { const on = env(t, c.dur, 0.3, 0.3); return { w: on, rhw: 1, rhf: 0.85, rhs: -0.12, rhh: -1.0, rgrip: 0.6, lsw: 0.75, lel: 1.4, ltw: 1.3, hTilt: 0.12, gy: -0.5, gx: 0.4 }; } },
  clap: { dur: 1.6, f(t, a, c) { const on = env(t, c.dur), k = Math.abs(Math.sin(t * 11)); return { w: on, lsw: 1.05, rsw: 1.05, lel: 1.1, rel: 1.1, ltw: 1.05 - 0.55 * k, rtw: 1.05 - 0.55 * k, lab: 0.12 + 0.25 * k, rab: 0.12 + 0.25 * k, lgrip: -0.2, rgrip: -0.2 }; }, ev: (d) => { const o = []; for (let i = 1; (i * PI) / 11 < d - 0.2; i++) o.push([(i * PI) / 11, 'clap']); return o; } },
  highfive: { dur: 1, f(t, a, c) { const k = keys({ sw: [[0, 0.1], [0.35, 2.8], [0.5, 1.95], [0.7, 2.1], [1, 0.1]] }, t / c.dur); return { w: env(t, c.dur, 0.15, 0.2), rsw: k.sw, rab: 0.1, rel: 0.3, rgrip: -0.3, lean: 0.08 }; }, ev: (d) => [[0.5 * d, 'clap']] },
  shake: { dur: 1.5, f(t, a, c) { const on = env(t, c.dur, 0.3, 0.3); return { w: on, rsw: 1.0 + 0.14 * Math.sin(t * 14), rel: 0.55, rab: 0.0, rtw: 0.4, rgrip: 0.3, lean: 0.07 }; }, ev: () => [[0.3, 'cloth']] },
  cheer: { dur: 1.5, f(t, a, c) { const on = env(t, c.dur), s = 0.12 * Math.sin(t * 16); return { w: on, lsw: 2.75 + s, rsw: 2.75 - s, lab: 0.35, rab: 0.35, lel: 0.35, rel: 0.35, lgrip: 0.9, rgrip: 0.9, bend: -0.12 }; } },
  akimbo: { dur: 2, f(t, a, c) { const on = env(t, c.dur, 0.25, 0.3); return { w: on, lsw: -0.32, rsw: -0.32, lab: 0.85, rab: 0.85, lel: 1.75, rel: 1.75, ltw: 1.0, rtw: 1.0, lgrip: 0.8, rgrip: 0.8 }; } },
  nod: { dur: 0.8, f(t, a, c) { return { w: env(t, c.dur, 0.1, 0.1), hPitch: 0.2 * Math.max(0, Math.sin(t * 15)) }; } },
  headshake: { dur: 1, f(t, a, c) { return { w: env(t, c.dur, 0.1, 0.15), hYaw: 0.35 * Math.sin(t * 13) }; } },
  lean: { dur: 1.4, f(t, a, c) { const on = env(t, c.dur, 0.3, 0.3); return { w: on, lean: (a.k ?? 0.3) * on, hPitch: 0.08 }; } },
};
export { seat };
