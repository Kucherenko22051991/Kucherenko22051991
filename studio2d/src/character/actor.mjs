// Turns an actor's timeline (actions, emotions, looks, speech) into baked, sampled poses with secondary motion.
// Baking is deterministic and takes milliseconds, so each render worker does it locally.
import { clamp, lerp, smooth, noise, rng, TAU, v3, h01 } from '../core/math.mjs';
import { REST, KEYS, pose, solve, proj, at } from './rig.mjs';
import { MOTIONS, GAITS, gaitDuration, planSteps } from './motions.mjs';
import { EMOTIONS } from './emotions.mjs';
import { bodyOf } from './draw.mjs';

export const STEP = 1 / 120;
export const YAW = { r: 1.02, l: -1.02, front: 0.12, back: 2.6, qr: 0.55, ql: -0.55 };
const FACE = new Set(['browL', 'browR', 'browTilt', 'lidT', 'lidB', 'lidTilt', 'pupil', 'smile', 'smirk', 'open', 'wide', 'teeth', 'tongue', 'cheek', 'sweat', 'tears', 'flush', 'puff']);

export function schedule(spec, char, dur) {
  const B = bodyOf(char), K = (B.thigh + B.shin) / 128;
  const acts = (spec.actions || []).slice().sort((a, b) => a.t - b.t), base = [], upper = [], events = [], yaw = [[0, YAW[spec.facing || 'r'] ?? spec.facing]];
  let x = spec.x || 0;
  const turnTo = (t, y, d = 0.32) => { const last = yaw[yaw.length - 1][1]; if (Math.abs(last - y) < 1e-3) return; yaw.push([Math.max(yaw[yaw.length - 1][0], t), last], [t + d, y]); };
  base.push({ m: MOTIONS.stand, name: 'stand', t: 0, a: {}, c: { x0: x, dur: 1, B, K, dir: 1 } });
  for (const a of acts) {
    if (a.do === 'turn') { turnTo(a.t, YAW[a.to] ?? a.to, a.dur || 0.35); continue; }
    const m = MOTIONS[a.do]; if (!m) throw new Error(`Unknown action "${a.do}" for actor "${spec.id}". Known: turn, ${Object.keys(MOTIONS).join(', ')}`);
    const to = a.to ?? x, d = a.dur ?? (m.move ? gaitDuration(to - x, a.do === 'run' ? 'run' : a.gait, K) : m.dur);
    if (m.base) {
      if (m.move && to !== x) turnTo(Math.max(0, a.t - 0.1), to > x ? YAW.r : YAW.l);
      if (a.yaw !== undefined) turnTo(a.t, YAW[a.yaw] ?? a.yaw);
      const cy = yaw[yaw.length - 1][1], c = { x0: x, dur: d, B, K, dir: cy >= 0 ? 1 : -1 };
      base.push({ m, name: a.do, t: a.t, a, c });
      const end = m.f(d, a, c); if (m.move) { const g = GAITS[a.do === 'run' ? 'run' : a.gait] || GAITS.walk; c.plan = planSteps(x, to, d, g, K); c.plan.lands.forEach((s) => events.push({ t: a.t + s.t, type: 'step', x: s.x, gait: a.do === 'run' ? 'run' : a.gait || 'walk' })); }
      x = end.x ?? x;
      if (!m.hold) base.push({ m: MOTIONS.stand, name: 'stand', t: a.t + d, a: {}, c: { x0: x, dur: 1, B, K, dir: c.dir } });
    } else upper.push({ m, name: a.do, t: a.t, a, c: { x0: x, dur: d, B, K, dir: 1 } });
    for (const [t, type] of m.ev ? m.ev(d, a) : []) events.push({ t: a.t + t, type, x });
  }
  // drop implicit stands that are overtaken by an explicit action at (almost) the same time
  const b2 = base.filter((q, i) => !(q.name === 'stand' && base[i + 1] && base[i + 1].t - q.t < 0.05));
  return { B, K, base: b2, upper, yaw, events: events.filter((e) => e.t <= dur).sort((a, b) => a.t - b.t), endX: x };
}

const MIX = { slip: 0.12, startle: 0.08, trip: 0.1, jump: 0.12, stand: 0.25, getup: 0.12 };
function basePose(S, t) {
  let i = 0; while (i + 1 < S.base.length && S.base[i + 1].t <= t) i++;
  const ev = (q, tt) => { const p = { ...REST, x: q.c.x0, ...q.m.f(clamp(tt - q.t, 0, q.m.hold && q.name === 'stand' ? 1e9 : q.c.dur), q.a, q.c) }; return p; };
  let p = ev(S.base[i], t);
  const mx = S.base[i].a.mix ?? MIX[S.base[i].name] ?? 0.18, k = i > 0 ? (t - S.base[i].t) / mx : 1;
  if (k < 1) { const o = ev(S.base[i - 1], t), w = smooth(k); const q = {}; for (const key of KEYS) q[key] = lerp(o[key], p[key], w); p = q; }
  p._name = S.base[i].name; return p;
}
const trk = (keys, t, w) => { // piecewise targets with an eased transition of length w after each key
  let v = keys[0].v; for (const k of keys) { if (t < k.t) break; const u = clamp((t - k.t) / (k.w ?? w)); v = Array.isArray(k.v) ? k.v.map((q, i) => lerp(v[i], q, smooth(u))) : lerp(v, k.v, smooth(u)); } return v;
};

export function bakeActor(spec, char, dur, { visemes = null, others = {} } = {}) {
  const S = schedule(spec, char, dur), B = S.B, n = Math.ceil(dur / STEP) + 2, frames = new Array(n), seed = spec.id || 'a';
  const em = (spec.emotions || []).slice().sort((a, b) => a.t - b.t); if (!em.length || em[0].t > 0) em.unshift({ t: 0, e: 'neutral', k: 1 });
  // looks -> absolute gaze yaw/pitch
  const looks = [{ t: -1, v: null }, ...(spec.looks || [])].sort((a, b) => a.t - b.t);
  const yawAt = (t) => { let i = 1; const Y = S.yaw; if (t <= Y[0][0]) return Y[0][1]; while (i < Y.length && Y[i][0] < t) i++; if (i >= Y.length) return Y[Y.length - 1][1]; return lerp(Y[i - 1][1], Y[i][1], smooth((t - Y[i - 1][0]) / (Y[i][0] - Y[i - 1][0] || 1e-6))); };
  const r = rng('blink', seed), blinks = []; for (let t = r.range(0.8, 2.4); t < dur; t += r.range(1.6, 4.6)) { blinks.push(t); if (r() < 0.18) blinks.push(t + 0.22); }
  const spr = {}; const spring = (k, target, stiff, damp) => { const s = spr[k] || (spr[k] = { o: [0, 0], v: [0, 0], p: target.slice(), pv: [0, 0] }); const v = [(target[0] - s.p[0]) / STEP, (target[1] - s.p[1]) / STEP], ac = [(v[0] - s.pv[0]) / STEP, (v[1] - s.pv[1]) / STEP]; s.p = target.slice(); s.pv = v; for (const i of [0, 1]) { const A = clamp(ac[i], -9000, 9000); s.v[i] += (-stiff * s.o[i] - damp * s.v[i] - A * 0.55) * STEP; s.o[i] = clamp(s.o[i] + s.v[i] * STEP, -34, 34); } return s.o.slice(); };
  let hy = null, ey = 0, ep = 0, hp = 0;
  const legMax = (B.thigh + B.shin) * 0.985;
  for (let f = 0; f < n; f++) {
    const t = f * STEP, p = basePose(S, t); const nm = p._name; delete p._name;
    p.yaw = yawAt(t) + p.yaw; const grounded = !['slip', 'getup', 'trip', 'sit', 'jump', 'dance', 'run'].includes(nm);
    // emotion layer
    let i = 0; while (i + 1 < em.length && em[i + 1].t <= t) i++;
    const w = i ? smooth((t - em[i].t) / (em[i].w ?? 0.22)) : 1, ids = i ? [[em[i - 1], 1 - w], [em[i], w]] : [[em[0], 1]];
    const face = {}; for (const k of FACE) face[k] = 0; let idle = { rate: 0, amp: 0 }, tremble = 0, shake = 0, bounce = 0, hshake = 0, sob = 0;
    const act = grounded ? 1 : 0.25;
    for (const [q, ww] of ids) { if (ww <= 0) continue; const E = EMOTIONS[q.e]; if (!E) throw new Error(`Unknown emotion "${q.e}"`); const k = q.k ?? 1; for (const key of FACE) face[key] += ww * lerp(REST[key], E.face[key] ?? REST[key], k); for (const key in E.body) p[key] += E.body[key] * k * ww * (q.body ?? act) * (/^[lr](sw|ab|el|tw|grip)$/.test(key) && ['walk', 'run'].includes(nm) ? 0.3 : 1); idle.rate += E.idle.rate * ww; idle.amp += E.idle.amp * ww; tremble += (E.idle.tremble || 0) * ww * k; shake += (E.idle.shake ? 1 : 0) * ww * k; bounce += (E.idle.bounce || 0) * ww * k; hshake += (E.idle.headShake || 0) * ww * k; sob += (E.idle.sob || 0) * ww * k; if (E.face.gx) p.gx += E.face.gx * ww * k; if (E.face.gy) p.gy += E.face.gy * ww * k; }
    for (const k of FACE) p[k] = face[k] + (k === 'puff' ? p.puff : 0);
    // breathing and life: nothing on screen is ever frozen
    const br = Math.sin(t * TAU * idle.rate + h01(seed) * 6), amp = idle.amp * act;
    p.shrug += br * 0.05 * amp; p.bend -= br * 0.013 * amp; p.squash -= br * 0.05 * amp * 0.5; p.hip += -0.8 * amp + br * 0.7 * amp;
    p.lab += br * 0.02 * amp; p.rab += br * 0.02 * amp; p.hTilt += 0.022 * noise(t * 0.5, 'h' + seed) * act; p.hYaw += 0.03 * noise(t * 0.4, 'y' + seed) * act; p.side += 0.014 * noise(t * 0.33, 's' + seed) * act;
    if (tremble) { p.hYaw += Math.sin(t * 61) * 0.012 * tremble; p.shrug += Math.sin(t * 73) * 0.05 * tremble; p.hip += Math.sin(t * 67) * 0.7 * tremble; }
    if (shake) { const q = Math.abs(Math.sin(t * 16)); p.shrug += q * 0.45 * shake; p.bend += q * 0.07 * shake; p.hPitch += q * 0.06 * shake; p.hip -= q * 3 * shake; }
    if (sob) p.shrug += Math.max(0, Math.sin(t * 9)) * 0.25 * sob * Math.max(0, Math.sin(t * 1.7));
    if (bounce && grounded) p.hip -= Math.abs(Math.sin(t * TAU * 1.1)) * bounce * 0.7;
    if (hshake) p.hYaw += Math.sin(t * 15) * hshake;
    // gestures
    for (const u of S.upper) { const tau = t - u.t; if (tau < 0 || tau > u.c.dur) continue; const g = u.m.f(tau, u.a, u.c), gw = clamp(g.w ?? 1); const L = u.a.hand === 'l'; for (let k in g) { if (k === 'w') continue; let key = k; if (L && /^r[a-z]/.test(k) && !/^roll/.test(k)) key = 'l' + k.slice(1); if (!(key in p)) continue; const val = L && /hs$/.test(k) ? -g[k] : g[k]; if (['hPitch', 'hTilt', 'hYaw', 'bend', 'lean', 'side', 'gx', 'gy', 'puff'].includes(key)) p[key] += val * gw; else if (key === 'blink') p.blink = Math.max(p.blink, val * gw); else p[key] = lerp(p[key], val, gw); } }
    // speech: mouth shapes plus beat gestures on stressed syllables
    if (visemes) { const v = visemes(t); p.vOpen = v.open; p.vWide = v.wide; p.vTeeth = v.teeth; p.talk = v.talk; p.hPitch += -0.035 * v.beat; p.hTilt += 0.03 * v.beat * Math.sin(t * 2.1); p.browL += 0.12 * v.beat; p.browR += 0.12 * v.beat; }
    // gaze: eyes lead, head follows, body stays
    let L = looks[0]; for (const q of looks) if (q.t <= t) L = q;
    let ty = null, tp = 0; const tgt = L.at ?? null;
    if (tgt === 'camera') { ty = 0; tp = 0; } else if (tgt === 'down') { ty = p.yaw; tp = 0.75; } else if (tgt === 'up') { ty = p.yaw; tp = -0.75; } else if (tgt === 'back') ty = -p.yaw; else if (Array.isArray(tgt)) { const dx = tgt[0] - p.x, dy = -tgt[1] - 300; ty = Math.sign(dx) * Math.min(1.35, 0.45 + Math.abs(dx) / 220); tp = clamp(-dy / Math.max(170, Math.abs(dx)), -0.8, 0.9); } else if (tgt && others[tgt]) { const dx = others[tgt](t) - p.x; ty = Math.sign(dx) * 1.15; }
    if (ty === null) ty = p.yaw * 0.9;
    const goal = clamp(ty - p.yaw, -1.15, 1.15);
    if (hy === null) { hy = goal * 0.82; ey = goal; ep = hp = tp; }
    hy += (goal * 0.82 - hy) * (1 - Math.exp(-STEP * 9)); hp += (tp * 0.38 - hp) * (1 - Math.exp(-STEP * 8)); ey += (goal - ey) * (1 - Math.exp(-STEP * 30)); ep += (tp - ep) * (1 - Math.exp(-STEP * 30));
    p.hYaw += hy; p.hPitch += hp;
    const abs = p.yaw + p.hYaw; if (Math.abs(abs) > 1.12 && Math.abs(p.yaw) < 1.5) p.hYaw -= (Math.abs(abs) - 1.12) * Math.sign(abs) * 0.8; // keep both eyes readable
    const sac = Math.floor(t * 1.1 + h01(seed, 2) * 5); p.gx += clamp((ey - hy) * 1.7, -1, 1) + (h01(sac, seed) - 0.5) * 0.12; p.gy += clamp((ep - hp * 0.7) * 1.0, -1, 1) + (h01(sac, seed, 3) - 0.5) * 0.08;
    let b = 0; for (const q of blinks) { const d = t - q; if (d >= 0 && d < 0.17) b = Math.max(b, d < 0.06 ? d / 0.06 : 1 - (d - 0.06) / 0.11); } p.blink = clamp(Math.max(p.blink, b)); p.lidT += Math.max(0, p.gy) * 0.16;
    if (char.stoop) { p.bend += char.stoop; p.hPitch -= char.stoop * 0.6; }
    // legs must reach: sink the pelvis instead of stretching bones
    const base = [Math.sin(p.yaw), Math.cos(p.yaw)], hw = B.hipW; let drop = 0;
    if (nm !== 'slip' && nm !== 'trip' && p.lift < 4) for (const [k, sg] of [['l', 1], ['r', -1]]) { const st = p.stance * hw * 0.92 * sg, dx = p[k + 'fx'] + base[1] * st - base[1] * sg * hw, dd = p[k + 'fd'] - base[0] * st + base[0] * sg * hw, h2 = legMax * legMax - dx * dx - dd * dd, maxH = Math.sqrt(Math.max(100, h2)) + p[k + 'fh'], cur = legMax + p.hip - 4; drop = Math.max(drop, cur - maxH + 0.5); }
    p.hip -= drop;
    const J = solve(p, B), hd = proj(J.head), pl = proj(J.root), sec = {};
    sec.stache = spring('st', [hd[0], hd[1]], 620, 17).map((v) => clamp(v * 0.9, -13, 13)); sec.beard = spring('be', hd, 300, 12); sec.hair = spring('ha', hd, 260, 10); sec.sash = spring('sa', pl, 190, 8); sec.hem = spring('he', pl, 240, 11); const ht = spring('hat', hd, 900, 22); sec.hat = [clamp(ht[0], -14, 14), clamp(-ht[1] * 0.5, 0, 12)];
    frames[f] = { p, sec };
  }
  const L = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  return {
    id: spec.id, char, B, sched: S, dur, frames,
    at(t) { const q = clamp(t / STEP, 0, n - 1.001), i = Math.floor(q), k = q - i, a = frames[i], b = frames[i + 1]; if (k < 1e-6) return a; const p = {}; for (const key of KEYS) p[key] = lerp(a.p[key], b.p[key], k); const sec = {}; for (const key in a.sec) sec[key] = L(a.sec[key], b.sec[key], k); return { p, sec }; },
    joints(t) { return solve(this.at(t).p, B); },
  };
}
