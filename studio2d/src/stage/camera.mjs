// Camera direction. A shot says what to show (size, subject) and how the camera moves; this file turns it into numbers.
import { clamp, lerp, smooth, ease, inv, track, fbm, noise } from '../core/math.mjs';
import { proj } from '../character/rig.mjs';

// zoom and the vertical framing for each shot size; `head` = follow the subject's head height
export const SIZES = {
  extremeWide: { zoom: 0.72, y: -330 }, wide: { zoom: 1, y: -262 }, full: { zoom: 1.45, y: -205 },
  medium: { zoom: 2.05, head: 78 }, mediumClose: { zoom: 2.7, head: 42 }, close: { zoom: 3.6, head: 14 }, detail: { zoom: 2.6, y: -20 },
};
const S = ease.inOut;
// Every move maps shot progress u (0..1) and strength a to offsets. Dolly is real perspective, zoom is not.
export const MOVES = {
  hold: () => ({}),
  dollyIn: (u, a) => ({ dolly: 0.2 * a * S(u) }), dollyOut: (u, a) => ({ dolly: 0.2 * a * (1 - S(u)) }),
  panRight: (u, a) => ({ x: 260 * a * (S(u) - 0.5) }), panLeft: (u, a) => ({ x: -260 * a * (S(u) - 0.5) }),
  tiltUp: (u, a) => ({ y: 200 * a * (0.5 - S(u)) }), tiltDown: (u, a) => ({ y: 200 * a * (S(u) - 0.5) }),
  zoomIn: (u, a) => ({ zoom: 1 + 0.22 * a * S(u) }), zoomOut: (u, a) => ({ zoom: 1 + 0.22 * a * (1 - S(u)) }),
  crashZoom: (u, a, tau) => ({ zoom: 1 + 0.55 * a * ease.outBack(clamp(tau / 0.32)) }),
  vertigo: (u, a) => ({ dolly: 0.3 * a * S(u), zoom: 1 - 0.27 * a * S(u) }), // dolly in, zoom out
  dynamic: (u, a) => ({ dolly: 0.13 * a * S(u), x: 70 * a * (S(u) - 0.5), rot: 0.014 * a * Math.sin(u * 3.1), y: -26 * a * S(u) }),
  drift: (u, a) => ({ x: 46 * a * (u - 0.5), dolly: 0.035 * a * u }),
};

// Smoothed subject position so the camera glides instead of copying every step of the walk
function smoother(actor, dur, lag) {
  const st = 1 / 30, n = Math.ceil(dur / st) + 1, X = [], Y = []; for (let i = 0; i < n; i++) { const { p } = actor.at(i * st), h = proj(actor.joints(i * st).head); X.push(p.x); Y.push(h[1]); }
  const w = Math.max(1, Math.round(lag / st)), avg = (A, i) => { let s = 0, q = 0; for (let j = -w; j <= w; j++) { const k = 1 - Math.abs(j) / (w + 1), v = A[clamp(i + j, 0, n - 1)]; s += v * k; q += k; } return s / q; };
  const sx = X.map((_, i) => avg(X, i)), sy = Y.map((_, i) => avg(Y, i)); const g = (A, t) => { const q = clamp(t / st, 0, n - 1.001), i = Math.floor(q); return lerp(A[i], A[i + 1] ?? A[i], q - i); };
  return (t) => [g(sx, t), g(sy, t)];
}
export function buildCamera(scene, actors, dur, aspect) {
  const shots = (scene.shots?.length ? scene.shots : [{ t: 0, size: 'wide', move: 'drift' }]).slice().sort((a, b) => a.t - b.t).map((s, i, A) => ({ ...s, end: A[i + 1]?.t ?? dur }));
  const cache = {}, sm = (id, lag) => (cache[id + lag] ||= smoother(actors[id], dur, lag)), shakes = scene.shakes || [];
  const fmt = aspect < 0.8 ? 0.8 : aspect < 1.4 ? 0.92 : 1; // portrait frames step back a little
  const at = (t) => {
    let i = 0; while (i + 1 < shots.length && shots[i + 1].t <= t + 1e-6) i++;
    const s = shots[i], u = inv(s.t, s.end, t), tau = t - s.t, sz = SIZES[s.size || 'wide']; if (!sz) throw new Error(`Unknown shot size "${s.size}"`);
    let x = 0, y = sz.y ?? -262, hy = null; const on = s.on ?? null;
    if (Array.isArray(on)) [x, y] = on; else if (on) { if (!actors[on]) throw new Error(`Shot at ${s.t}s looks at unknown actor "${on}"`); const p = sm(on, s.lag ?? 0.4)(s.follow === false ? s.t + (s.hold ?? 0) : t); x = p[0]; if (sz.head !== undefined) y = p[1] + sz.head; hy = p[1]; }
    let zoom = (s.zoom ?? 1) * sz.zoom, dolly = 0, rot = s.rot || 0; x += s.off?.[0] || 0; y += s.off?.[1] || 0;
    for (const m of [].concat(s.move || 'drift')) { const [name, a] = Array.isArray(m) ? m : [m, s.amount ?? 1]; if (!MOVES[name]) throw new Error(`Unknown camera move "${name}". Known: ${Object.keys(MOVES).join(', ')}`); const o = MOVES[name](u, a, tau); x += (o.x || 0) / Math.sqrt(sz.zoom); y += (o.y || 0) / sz.zoom; zoom *= o.zoom || 1; dolly += o.dolly || 0; rot += o.rot || 0; }
    if (s.keys) { if (s.keys.x) x = track(s.keys.x, t); if (s.keys.y) y = track(s.keys.y, t); if (s.keys.zoom) zoom = track(s.keys.zoom, t); if (s.keys.dolly) dolly = track(s.keys.dolly, t); if (s.keys.rot) rot = track(s.keys.rot, t); }
    const hand = s.hand ?? 0.35; x += fbm(t * 0.55, 'cx') * 9 * hand / sz.zoom; y += fbm(t * 0.6, 'cy') * 7 * hand / sz.zoom; rot += fbm(t * 0.4, 'cr') * 0.004 * hand;
    for (const q of shakes) { const d = t - q.t, D = q.dur ?? 0.5; if (d >= 0 && d < D) { const k = (q.amp ?? 14) * (1 - d / D) ** 2; x += noise(t * 27, 'sx') * k / Math.sqrt(sz.zoom); y += noise(t * 31, 'sy') * k / Math.sqrt(sz.zoom); rot += noise(t * 23, 'sr') * k * 0.0007; } }
    const focus = Array.isArray(s.focus) ? track(s.focus, t) : s.focus ?? 1, aperture = s.aperture ?? clamp((zoom - 1.25) * 6.5, 0, 11);
    return { x, y, zoom: zoom * fmt, dolly, rot, focus, aperture, shot: i, tau, u };
  };
  return { shots, at };
}
