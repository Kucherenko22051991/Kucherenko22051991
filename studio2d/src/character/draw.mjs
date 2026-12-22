// Draws a solved skeleton as an inked, painted character. Pure function of its inputs.
import { v3, clamp, lerp, TAU, smooth, h01 } from '../core/math.mjs';
import { BODY, proj, depth, at, solve } from './rig.mjs';
import { INK, ink, shape, trace, sample, oval, glow } from '../draw/brush.mjs';
import { css, darker, lighter, mix } from '../draw/color.mjs';

const LW = 3.6;
export const bodyOf = (c) => ({ ...BODY, ...(c.body || {}) });

// Union of round capsules with one common contour (hands, boots, fingers)
function fused(ctx, caps, fill, lw = LW, color = INK) {
  const pass = (g, style) => {
    ctx.fillStyle = style;
    for (const [a, b, ra, rb] of caps) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6, nx = -dy / L, ny = dx / L, A = ra + g, B = (rb ?? ra) + g;
      ctx.beginPath(); ctx.arc(a[0], a[1], A, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(b[0], b[1], B, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(a[0] + nx * A, a[1] + ny * A); ctx.lineTo(b[0] + nx * B, b[1] + ny * B); ctx.lineTo(b[0] - nx * B, b[1] - ny * B); ctx.lineTo(a[0] - nx * A, a[1] - ny * A); ctx.closePath(); ctx.fill();
    }
  };
  if (lw) pass(lw, color);
  pass(0, fill);
}
// Soft tube along a joint chain with a width profile [[u, halfWidth], ...]
function tube(ctx, A, B, C, prof, fill, { open = 0, cap = null, shade = 5, seed = 1, u0 = 0, u1 = 1, line = LW } = {}) {
  const c = sample([A, v(A, B, 0.55), v(B, v(A, C, 0.5), 0.1), v(B, C, 0.45), C], false, 6);
  const n = c.length, i0 = Math.floor(u0 * (n - 1)), i1 = Math.ceil(u1 * (n - 1)), L = [], R = [];
  const width = (u) => { let k = 1; while (k < prof.length - 1 && prof[k][0] < u) k++; const [a, x] = prof[k - 1], [b, y] = prof[k]; return lerp(x, y, smooth((u - a) / (b - a || 1))); };
  for (let i = i0; i <= i1; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, w = width(i / (n - 1));
    L.push([c[i][0] - (dy / q) * w, c[i][1] + (dx / q) * w]); R.push([c[i][0] + (dy / q) * w, c[i][1] - (dx / q) * w]);
  }
  const clean = (O, sg) => { // drop offset points that fall inside the tube at a sharp bend, then bridge the gap
    const keep = O.map((q, i) => { const w = width((i0 + i) / (n - 1)) * 0.93; for (let j = Math.max(0, i - 14); j < Math.min(O.length, i + 15); j++) { const z = c[i0 + j]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) < Math.min(w, width((i0 + j) / (n - 1)) * 0.93)) return false; } return true; });
    keep[0] = keep[O.length - 1] = true;
    for (let i = 0; i < O.length; i++) if (!keep[i]) { let a = i - 1, b = i; while (!keep[b]) b++; for (let j = i; j < b; j++) O[j] = v(O[a], O[b], (j - a) / (b - a)); i = b; }
  };
  clean(L); clean(R);
  const m = L.length, c0 = c[i0], w0 = width(i0 / (n - 1)), capPts = [];
  if (cap) { const a0 = Math.atan2(L[0][1] - c0[1], L[0][0] - c0[0]); for (let i = 1; i < 6; i++) { const a = a0 + (i / 6) * Math.PI; capPts.push([c0[0] + Math.cos(a) * w0, c0[1] + Math.sin(a) * w0]); } }
  const Lp = thin(L, 3), pts = [...Lp.slice().reverse(), ...capPts, ...thin(R, 3)]; R.reverse();
  ctx.beginPath(); trace(ctx, pts, true); ctx.fillStyle = fill; ctx.fill();
  if (shade) {
    ctx.save(); ctx.beginPath(); trace(ctx, pts, true); ctx.clip();
    ctx.beginPath(); ctx.rect(-4000, -4000, 8000, 8000); trace(ctx, pts.map((p) => [p[0] - shade, p[1] - shade * 1.2]), true);
    ctx.fillStyle = css(darker(fill, 0.8), 0.2); ctx.fill('evenodd'); ctx.restore();
  }
  if (line) {
    const RR = R.slice().reverse();
    if (cap) { // the outer contour runs over the shoulder; the inner one starts at the armpit
      const outL = Math.hypot(L[2][0] - cap[0], L[2][1] - cap[1]) > Math.hypot(RR[2][0] - cap[0], RR[2][1] - cap[1]);
      const O = outL ? [...capPts.slice(0, 3).reverse(), ...thin(L, 3)] : [...capPts.slice(2), ...thin(RR, 3)], I = (outL ? RR : L).slice(Math.floor(m * 0.16));
      ink(ctx, O, { w: line, taper: 0.06, seed }); ink(ctx, thin(I, 3), { w: line, taper: 0.08, seed: seed + 1 });
    } else { ink(ctx, thin(L, 3), { w: line, taper: open ? 0.1 : 0.03, seed }); ink(ctx, thin(RR, 3), { w: line, taper: open ? 0.1 : 0.03, seed: seed + 1 }); }
    if (!open) ink(ctx, [RR[0], L[0]], { w: line * 0.8, taper: 0, seed });
    ink(ctx, [L[m - 1], v(v(L[m - 1], RR[m - 1], 0.5), c[i1], 1), RR[m - 1]], { w: line * 0.9, taper: 0, seed });
  }
  return { L, R, c };
}
const v = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const thin = (a, k) => a.filter((_, i) => i % k === 0 || i === a.length - 1);

function rings(c, J, B) {
  const b = c.body?.build ?? 1, g = c.body?.belly ?? 1, k = B.torso / 108, f = c.sex === 'f';
  const hem = at(J.root, J.pel, 0, 0, (c.legs.type === 'skirt' ? -4 : -24) * k);
  return [
    { o: hem, fr: J.pel, s: 35 * b * (f ? 1.05 : 1), f: 28 * b * g, off: 2 },
    { o: J.root, fr: J.pel, s: 36 * b * (f ? 1.04 : 1), f: 30 * b * g, off: 3 * g },
    { o: J.belly, fr: J.mid, s: (f ? 29 : 37.5) * b * g, f: (f ? 25 : 34) * b * g, off: f ? 0 : 7 * g },
    { o: J.chest, fr: J.cf, s: 37 * b, f: (f ? 31 : 27) * b, off: f ? 6 : 2 },
    { o: at(J.chest, J.cf, 0, 0, B.torso * 0.13), fr: J.cf, s: (f ? 31 : 36) * b, f: 20 * b, off: 0 },
    { o: at(J.neck, J.cf, 0, 0, 1), fr: J.cf, s: 14 * b, f: 13 * b, off: 0 },
  ].map((r) => ({ ...r, s: r.s * (0.9 + 0.1 * k), f: r.f * (0.9 + 0.1 * k) }));
}
const ringPt = (r, az, k = 1) => { const S = Math.sin(az) * r.s * k, F = Math.cos(az) * r.f * k + r.off; return [0, 1, 2].map((i) => r.o[i] + r.fr.S[i] * S + r.fr.F[i] * F); };
function ringAt(rs, u) { // u in 0..rs.length-1, smooth
  const i = clamp(Math.floor(u), 0, rs.length - 2), k = u - i, a = rs[i], b = rs[i + 1], q = smooth(k) * 0.4 + k * 0.6;
  return { o: v3.lerp(a.o, b.o, k), fr: { F: v3.norm(v3.lerp(a.fr.F, b.fr.F, k)), S: v3.norm(v3.lerp(a.fr.S, b.fr.S, k)), U: v3.norm(v3.lerp(a.fr.U, b.fr.U, k)) }, s: lerp(a.s, b.s, q), f: lerp(a.f, b.f, q), off: lerp(a.off, b.off, q) };
}
function outline(rs) {
  const L = [], R = [], C = rs.map((r) => proj(at(r.o, r.fr, r.off, 0, 0)));
  rs.forEach((r, i) => {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const q = Math.hypot(dx, dy) || 1; dx /= q; dy /= q;
    const n = [-dy, dx], s2 = proj(r.fr.S), f2 = proj(r.fr.F);
    const w = Math.hypot(r.s * (s2[0] * n[0] + s2[1] * n[1]), r.f * (f2[0] * n[0] + f2[1] * n[1]));
    L.push([C[i][0] + n[0] * w, C[i][1] + n[1] * w]); R.push([C[i][0] - n[0] * w, C[i][1] - n[1] * w]);
  });
  const a = C[0], b = C[1], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dn = [((a[0] - b[0]) / q) * 7, ((a[1] - b[1]) / q) * 7];
  return { L, R, C, pts: [...L, ...R.slice().reverse(), [a[0] + dn[0], a[1] + dn[1]]] };
}
function arc(r, k = 1.0, n = 9, span = 1.45) { // visible front arc of a ring
  const f = depth(r.fr.F), s = depth(r.fr.S), a0 = Math.atan2(s, f), o = [];
  for (let i = 0; i <= n; i++) o.push(proj(ringPt(r, a0 + lerp(-span, span, i / n), k)));
  return o;
}

function stitch(ctx, rs, u0, u1, azs, n, c, big = 1) { // embroidery motif on the cloth surface
  for (let i = 0; i < n; i++) {
    const r = ringAt(rs, lerp(u0, u1, (i + 0.5) / n));
    for (const az of azs) {
      const nr = depth([0, 1, 2].map((q) => r.fr.S[q] * Math.sin(az) + r.fr.F[q] * Math.cos(az)));
      if (nr < 0.12) continue;
      const p = proj(ringPt(r, az)), px = proj(ringPt(r, az + 0.1)), U = proj(r.fr.U);
      const sx = [(px[0] - p[0]) * 0.95 * big, (px[1] - p[1]) * 0.95 * big], sy = [U[0] * 3.7 * big, U[1] * 3.7 * big];
      const D = (k, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p[0] + sx[0] * k, p[1] + sx[1] * k); ctx.lineTo(p[0] + sy[0] * k, p[1] + sy[1] * k); ctx.lineTo(p[0] - sx[0] * k, p[1] - sx[1] * k); ctx.lineTo(p[0] - sy[0] * k, p[1] - sy[1] * k); ctx.fill(); };
      if (i % 2) { D(0.62, c.trim2 || c.trim); } else { D(1.35, c.trim); D(0.5, '#fbf3e2'); }
    }
  }
}

function leg(ctx, c, J, k, B, sec) {
  const h = proj(J[k + 'hip']), kn = proj(J[k + 'knee']), an = proj(J[k + 'ank']), ff = J[k + 'ff'], b = (c.body?.build ?? 1), t = c.legs.type;
  const S = c.shoes, sole = darker(S.color, 0.45), boots = S.type === 'boots', K = B.foot / 34;
  const heel = proj(at(J[k + 'ank'], ff, -7 * K, 0, -5)), toe = proj(at(J[k + 'ank'], ff, 22 * K, 0, -5.5)), mid = proj(at(J[k + 'ank'], ff, 8 * K, 0, -1));
  const bare = t !== 'trousers';
  if (bare) tube(ctx, h, kn, an, [[0, 13 * b], [0.5, 10.5 * b], [1, 8.5 * b]], c.skin, { seed: 3 });
  const foot = () => {
    fused(ctx, [[heel, mid, 11 * K, 11.5 * K], [mid, toe, 11.5 * K, 10.5 * K], ...(boots ? [[v(kn, an, 0.42), v(kn, an, 0.98), 14.5 * b, 12.5 * b]] : [[an, mid, 9.5 * K, 11 * K]])], S.color);
    const u = proj(ff.U), dn = [-u[0] * 9.6 * K, -u[1] * 9.6 * K], fl = clamp(Math.hypot(toe[0] - heel[0], toe[1] - heel[1]) / (26 * K));
    ctx.lineCap = 'round'; ctx.strokeStyle = sole; ctx.lineWidth = 4 * K * fl; ctx.beginPath(); if (fl > 0.35) ctx.moveTo(heel[0] + dn[0], heel[1] + dn[1]); ctx.lineTo(toe[0] + dn[0], toe[1] + dn[1]); ctx.stroke();
    const hl = v(mid, toe, 0.45); ctx.fillStyle = css(lighter(S.color, 0.7), 0.35); ctx.beginPath(); ctx.ellipse(hl[0] + u[0] * 4, hl[1] + u[1] * 4, 5.5 * K, 2.5 * K, Math.atan2(toe[1] - heel[1], toe[0] - heel[0]), 0, TAU); ctx.fill();
    if (boots) { const p = v(kn, an, 0.72), q = v(kn, an, 0.82); ink(ctx, [[p[0] - 8, p[1] + 1], [p[0], p[1] + 4], [p[0] + 7, p[1]]], { w: 1.8, taper: 0.4 }); ink(ctx, [[q[0] - 4, q[1] + 2], [q[0] + 3, q[1] + 4], [q[0] + 9, q[1]]], { w: 1.6, taper: 0.4 }); }
    else { const l = v(an, mid, 0.55); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2.6; for (const q of [-3, 2]) { ctx.beginPath(); ctx.moveTo(l[0] - 5, l[1] + q); ctx.lineTo(l[0] + 5, l[1] + q + 1); ctx.stroke(); } }
  };
  if (boots) { if (t === 'trousers') tube(ctx, h, kn, v(kn, an, 0.62), [[0, 13 * b], [0.22, 18.5 * b], [0.5, 19 * b], [0.85, 19.5 * b], [1, 14 * b]], c.legs.color, { seed: 5, shade: 6 }); foot(); if (c.wet) drips(ctx, an, sec); return; }
  foot();
  if (t === 'trousers') tube(ctx, h, kn, v(kn, an, 0.94), [[0, 13 * b], [0.22, 18 * b], [0.5, 15.5 * b], [1, 13.5 * b]], c.legs.color, { seed: 5, shade: 6 });
  if (t === 'shorts') tube(ctx, h, v(h, kn, 0.6), v(h, kn, 1.05), [[0, 20 * b], [1, 18 * b]], c.legs.color, { seed: 5 });
}
function drips() {}

function hand(ctx, J, k, p, c, B) {
  const e = proj(J[k + 'elb']), h = proj(J[k + 'hand']), d0 = [h[0] - e[0], h[1] - e[1]], q = Math.hypot(...d0);
  const d = q > 6 ? [d0[0] / q, d0[1] / q] : [0, 1], n = [-d[1], d[0]], K = B.fore / 50, g = clamp(p[k + 'grip'], 0, 1), pt = p[k + 'point'];
  // thumb goes toward the front of the body
  const fw = proj(J.cf.F), sd = proj(J.cf.S), inn = k === 'l' ? -1 : 1; let ts = (fw[0] + sd[0] * inn * 0.6) * n[0] + (fw[1] + sd[1] * inn * 0.6) * n[1] >= 0 ? 1 : -1;
  const P = (a, b) => [h[0] + d[0] * a * K + n[0] * b * ts * K, h[1] + d[1] * a * K + n[1] * b * ts * K];
  const caps = [[P(1, 0), P(9, 0), 8.6 * K, 9.6 * K]], len = lerp(15, 3.5, g), spread = lerp(1, 0.5, g);
  [[-7, -0.32], [-2.3, -0.1], [2.6, 0.1], [6.8, 0.3]].slice(0, 4).forEach(([b, s], i) => {
    const L = i === 3 && pt > 0.5 ? 19 : len * [0.82, 1, 1, 0.88][i];
    caps.push([P(12, b * 0.9), P(12 + L, (b + s * L) * spread), 4 * K, 3.6 * K]);
  });
  caps.push([P(5, 7), P(lerp(12, 13, g), lerp(17, 7, g)), 4.3 * K, 3.9 * K]);
  fused(ctx, caps, c.skin, LW * 0.8);
  if (g > 0.5) for (const b of [-4, 0.5, 5]) ink(ctx, [P(11, b), P(17, b)], { w: 1.6 });
}
function arm(ctx, c, J, k, p, B, sec) {
  const s = proj(J[k + 'sh']), e = proj(J[k + 'elb']), h = proj(J[k + 'hand']), b = c.body?.build ?? 1, T = c.top, cap = proj(at(J.chest, J.cf, 0, 0, 10));
  if (T.type === 'tee') {
    tube(ctx, s, e, h, [[0, 11 * b], [0.5, 9 * b], [1, 7 * b]], c.skin, { seed: 7 }); hand(ctx, J, k, p, c, B);
    tube(ctx, s, v(s, e, 0.4), v(s, e, 0.78), [[0, 15 * b], [1, 14.5 * b]], T.color, { seed: 8, open: 1, cap }); return;
  }
  hand(ctx, J, k, p, c, B);
  const full = T.type === 'vyshyvanka' ? [[0, 14 * b], [0.45, 16.5 * b], [0.8, 18 * b], [0.93, 11 * b], [1, 11.5 * b]] : [[0, 15 * b], [0.5, 13.5 * b], [1, 12.5 * b]];
  const t = tube(ctx, s, e, h, full, T.color, { seed: 9, open: 1, shade: 6, cap });
  const n = t.c.length, band = (u0, u1, col) => { // cuff embroidery follows the sleeve
    const i0 = Math.floor(u0 * (n - 1)), i1 = Math.max(i0 + 1, Math.floor(u1 * (n - 1))), RR = t.R.slice().reverse();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...v(t.L[i0], RR[i0], 0.07)); ctx.lineTo(...v(t.L[i1], RR[i1], 0.07)); ctx.lineTo(...v(t.L[i1], RR[i1], 0.93)); ctx.lineTo(...v(t.L[i0], RR[i0], 0.93)); ctx.fill();
  };
  if (T.type === 'vyshyvanka') { band(0.94, 0.985, T.trim); band(0.22, 0.25, T.trim); }
  // elbow crease when bent
  const bend = Math.abs((e[0] - s[0]) * (h[1] - e[1]) - (e[1] - s[1]) * (h[0] - e[0])) / 2800;
  if (bend > 0.4) { const m = v(v(s, h, 0.5), e, 0.55); ink(ctx, [v(m, s, 0.14), m, v(m, h, 0.14)], { w: 2 * Math.min(1, bend), taper: 0.4 }); }
}

function torso(ctx, c, J, B, sec) {
  const rs = rings(c, J, B), o = outline(rs), T = c.top;
  const face = depth(J.cf.F);
  shape(ctx, o.pts, { fill: T.color, line: LW, shade: 9, light: 0, seed: 21, amount: 0.22, inner: () => {
    if (T.type === 'jacket') {
      const a = [], b = []; for (let i = 0; i <= 8; i++) { const r = ringAt(rs, lerp(5, 1.1, i / 8)), w = lerp(0.75, 0.16, i / 8); a.push(proj(ringPt(r, -w, 1.01))); b.push(proj(ringPt(r, w, 1.01))); }
      if (face > -0.1) { ctx.beginPath(); trace(ctx, a); for (const q of b.reverse()) ctx.lineTo(...q); ctx.closePath(); ctx.fillStyle = T.under; ctx.fill(); ink(ctx, a, { w: 2.6 }); ink(ctx, b, { w: 2.6 }); const l = []; for (let i = 0; i <= 4; i++) l.push(proj(ringPt(ringAt(rs, lerp(1.1, 0, i / 4)), 0.03, 1))); ink(ctx, l, { w: 2.4 }); }
    }
    if (T.stripe) for (const u of [1.7, 2.4, 3.1]) { ctx.strokeStyle = T.stripe; ctx.lineWidth = 7; ctx.beginPath(); trace(ctx, arc(ringAt(rs, u), 1.02)); ctx.stroke(); }
    if (T.type === 'vyshyvanka') {
      stitch(ctx, rs, 1.55, 4.55, [-0.34, 0.34], 13, T, 0.95); stitch(ctx, rs, 1.55, 4.7, [-0.11, 0.11], 13, { trim: T.trim2 || T.trim, trim2: T.trim }, 0.5);
      stitch(ctx, rs, 0.12, 0.4, [-1.4, -1.1, -0.8, -0.5, -0.2, 0.1, 0.4, 0.7, 1, 1.3], 1, T, 0.8);
    }
    if (c.belt) {
      const r = ringAt(rs, 1.12), a = arc(r, 1.04, 10, 1.7), bw = T.type === 'vyshyvanka' ? 13 : 9;
      ctx.lineCap = 'butt'; ctx.strokeStyle = INK; ctx.lineWidth = bw + 5; ctx.beginPath(); trace(ctx, a); ctx.stroke(); ctx.strokeStyle = c.belt; ctx.lineWidth = bw; ctx.beginPath(); trace(ctx, a); ctx.stroke();
      ctx.strokeStyle = css(lighter(c.belt, 0.5), 0.5); ctx.lineWidth = 2; ctx.beginPath(); trace(ctx, a.map((q) => [q[0], q[1] - 2.5])); ctx.stroke();
    }
    // cloth folds
    const f1 = ringAt(rs, 1.6), f2 = ringAt(rs, 2.6);
    for (const [r, a, d] of [[f1, 0.95, 12], [f1, -0.95, -10], [f2, 1.2, 9]]) { const q = proj(ringPt(r, a, 0.95)); ink(ctx, [q, [q[0] - d, q[1] + 7], [q[0] - d * 1.7, q[1] + 8]], { w: 1.8, taper: 0.45, color: css(INK, 0.55) }); }
  } });
  if (c.belt) {
    const r = ringAt(rs, 1.12);
    if (T.type === 'vyshyvanka') { // sash ends swing behind the motion
      const az = 0.75, nr = depth([0, 1, 2].map((q) => r.fr.S[q] * Math.sin(az) + r.fr.F[q] * Math.cos(az)));
      if (nr > 0) { const q = proj(ringPt(r, az, 1.05)); for (const [dx, l] of [[-5, 40], [4, 34]]) { const e = [q[0] + dx + sec.sash[0] * 1.2, q[1] + l + sec.sash[1] * 0.5]; const m = [lerp(q[0], e[0], 0.5) - sec.sash[0] * 0.35, lerp(q[1], e[1], 0.5)]; shape(ctx, [[q[0] - 4, q[1]], [m[0] - 4.5, m[1]], [e[0] - 6, e[1]], [e[0], e[1] + 3], [e[0] + 6, e[1] - 1], [m[0] + 4.5, m[1]], [q[0] + 4, q[1]]], { fill: c.belt, line: 2.6, shade: 3 }); } }
    }
  }
  return rs;
}
function skirt(ctx, c, J, B, sec) {
  const L = (B.thigh + B.shin) * c.legs.length, b = c.body?.build ?? 1, down = v3.norm(v3.lerp(v3.mul(J.pel.U, -1), [0, 0, -1], 0.65));
  const knees = v3.mul(v3.add(v3.sub(J.lknee, J.root), v3.sub(J.rknee, J.root)), 0.35);
  const spread = Math.min(26, Math.abs(proj(J.lank)[0] - proj(J.rank)[0]) * 0.22);
  const R = [0, 0.35, 0.7, 1].map((u) => { const o = v3.add(v3.add(J.root, v3.mul(down, L * u)), v3.mul([knees[0], knees[1], 0], u * 0.7)); o[0] += sec.hem[0] * u * u; o[2] -= sec.hem[1] * 0.4 * u; return { o, fr: J.pel, s: (33 + 25 * u) * b + spread * u, f: (30 + 24 * u) * b + spread * u, off: 0 }; });
  const l = [], r = []; for (const q of R) { const s2 = proj(q.fr.S), f2 = proj(q.fr.F), w = Math.hypot(q.s * s2[0], q.f * f2[0]), C = proj(q.o); l.push([C[0] - w, C[1]]); r.push([C[0] + w, C[1]]); }
  const C = proj(R[3].o), w = r[3][0] - C[0], hem = []; for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; hem.push([C[0] - Math.cos(a) * w, C[1] + Math.sin(a) * 11 + (i % 2 ? 4 : -1)]); }
  const pts = [...l, ...hem, ...r.slice().reverse()];
  shape(ctx, pts, { fill: c.legs.color, shade: 11, seed: 31, inner: () => {
    for (const k of [0.25, 0.45, 0.68, 0.86]) ink(ctx, [v(l[0], r[0], 0.5 + (k - 0.5) * 0.7), v(l[2], r[2], k), v(l[3], r[3], k + 0.02)], { w: 2, color: css(INK, 0.5), taper: 0.4 });
    ctx.strokeStyle = '#f0c25a'; ctx.lineWidth = 4; ctx.beginPath(); trace(ctx, [l[3], ...hem, r[3]].map((q) => [q[0], q[1] - 13])); ctx.stroke();
    ctx.strokeStyle = '#fbf0dc'; ctx.lineWidth = 2.4; ctx.beginPath(); trace(ctx, [l[3], ...hem, r[3]].map((q) => [q[0], q[1] - 21])); ctx.stroke();
  } });
}

// ---------------------------------------------------------------- head
export function drawHat(ctx, hat, o, fr, R, under = null) {
  if (under) fr = worn(fr);
  // o = 3-D centre of the head (or of the hat's virtual head when it flies)
  const tiltF = tipF(fr, hat.type === 'bryl' ? -0.02 : -0.06);
  const ring = (rad, h, f = 0) => { const a = []; for (let i = 0; i < 20; i++) { const q = (i / 20) * TAU; a.push(proj(at(o, tiltF, Math.cos(q) * rad * R + f * R, Math.sin(q) * rad * R, h * R))); } return a; };
  const top = depth(tiltF.U) > -0.1;
  if (hat.type === 'bryl') {
    const H = 0.68, brim = ring(1.62, H), crown0 = ring(0.93, H + 0.02), crown1 = ring(0.8, H + 0.62, -0.03);
    const drawBrim = () => {
      shape(ctx, brim, { fill: top ? hat.color : darker(hat.color, 0.3), shade: 4, seed: 41, inner: () => {
        for (const k of [0.72, 0.84, 0.94]) { ctx.strokeStyle = css(darker(hat.color, 0.5), 0.35); ctx.lineWidth = 1.5; ctx.beginPath(); trace(ctx, ring(1.62 * k, H), true); ctx.stroke(); }
        for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU, p1 = proj(at(o, tiltF, Math.cos(a) * R * 1.0, Math.sin(a) * R * 1.0, H * R)), p2 = proj(at(o, tiltF, Math.cos(a) * R * 1.62, Math.sin(a) * R * 1.62, H * R)); ctx.strokeStyle = css(i % 2 ? '#fff0b8' : darker(hat.color, 0.4), 0.28); ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke(); }
      } });
    };
    const drawCrown = () => {
      const h = hull([...crown0, ...crown1.map((q) => q)]);
      shape(ctx, thinHull(h), { fill: hat.color, shade: 8, seed: 43, tension: 0.8, inner: () => {
        for (const u of [0.35, 0.55, 0.75]) { ctx.strokeStyle = css(darker(hat.color, 0.5), 0.3); ctx.lineWidth = 1.5; ctx.beginPath(); trace(ctx, crown0.map((q, i) => v(q, crown1[i], u)), true); ctx.stroke(); }
        const mid = crown0.map((q, i) => v(q, crown1[i], 0.14)), vis = mid.filter((q, i) => { const a = (i / 20) * TAU; return depth(v3.add(v3.mul(tiltF.F, Math.cos(a)), v3.mul(tiltF.S, Math.sin(a)))) > -0.25; });
        if (vis.length > 3) { vis.sort((a, b) => a[0] - b[0]); ctx.strokeStyle = hat.band; ctx.lineWidth = 11; ctx.beginPath(); trace(ctx, vis); ctx.stroke(); }
      } });
    };
    if (top) { under && under(); drawBrim(); drawCrown(); } else { drawCrown(); drawBrim(); under && under(); }
  } else if (hat.type === 'wreath') {
    under && under();
    const a = ring(1.02, 0.52), cols = [hat.color, '#f7d25a', '#fff7ea', '#d94f7c', '#6fa0d8'];
    a.map((q, i) => ({ q, i, z: depth(at([0, 0, 0], tiltF, Math.cos((i / 20) * TAU), Math.sin((i / 20) * TAU), 0)) })).filter((x) => x.z > -0.15).sort((m, n) => m.z - n.z).forEach(({ q, i }) => {
      ctx.fillStyle = '#5d8c43'; ctx.beginPath(); ctx.ellipse(q[0] + 5, q[1] + 6, 8, 4, 0.7, 0, TAU); ctx.fill();
      const col = cols[i % 5]; fused(ctx, [0, 1, 2, 3, 4].map((m) => { const w = (m / 5) * TAU + i; const e = [q[0] + Math.cos(w) * 5.6, q[1] + Math.sin(w) * 5.6]; return [q, e, 4.4, 4.6]; }), col, 1.8); ctx.fillStyle = i % 5 === 1 ? '#b5632a' : '#f6c945'; ctx.beginPath(); ctx.arc(q[0], q[1], 3.6, 0, TAU); ctx.fill();
    });
  } else if (hat.type === 'cap') {
    under && under(); const c0 = ring(1.05, 0.38), c1 = ring(0.7, 1.05); shape(ctx, thinHull(hull([...c0, ...c1])), { fill: hat.color, shade: 7 });
    const f = proj(at(o, tiltF, R * 1.0, 0, 0.42 * R)), p = []; for (let i = 0; i <= 8; i++) { const a = lerp(-1.1, 1.1, i / 8); p.push(proj(at(o, tiltF, Math.cos(a) * R * 1.62, Math.sin(a) * R * 1.05, 0.36 * R))); } p.push(proj(at(o, tiltF, R * 0.75, R * 0.8, 0.45 * R)), f, proj(at(o, tiltF, R * 0.75, -R * 0.8, 0.45 * R))); shape(ctx, p, { fill: hat.band || hat.color, tension: 0.7 });
  }
}
// A worn hat follows the head but resists strong pitch, so it never swallows the eyes or slides behind the skull.
function worn(fr) {
  const f = depth(fr.F), u = depth(fr.U), phi = Math.atan2(u, Math.max(0.15, Math.abs(f))), want = clamp(0.13 + (phi - 0.2) * 0.3, 0.07, 0.3);
  return tipF(fr, (want - phi) * clamp((f - 0.1) * 2.2));
}
const tipF = (fr, a) => ({ F: v3.sub(v3.mul(fr.F, Math.cos(a)), v3.mul(fr.U, Math.sin(a))), S: fr.S, U: v3.add(v3.mul(fr.U, Math.cos(a)), v3.mul(fr.F, Math.sin(a))) });
function hull(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (q) => { const h = []; for (const x of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; };
  return [...half(p), ...half(p.slice().reverse())];
}
const thinHull = (h) => h.filter((p, i) => i === 0 || Math.hypot(p[0] - h[i - 1][0], p[1] - h[i - 1][1]) > 5);

function head(ctx, c, J, p, sec, opt) {
  const B = bodyOf(c), R = B.headR, fr = J.hf, H3 = J.head, C = proj(H3), up = proj(fr.U), ang = Math.atan2(up[0], -up[1]);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const loc = (q) => { const x = q[0] - C[0], y = q[1] - C[1]; return [x * ca + y * sa, -x * sa + y * ca]; };
  const P3 = (az, el, r = 1) => at([0, 0, 0], fr, Math.cos(el) * Math.cos(az) * R * r, Math.cos(el) * Math.sin(az) * R * r, Math.sin(el) * R * r);
  const P = (az, el, r = 1) => loc(v2add(proj(P3(az, el, r)), C));
  const vis = (az, el) => depth(P3(az, el)) / R;
  const wide = (az) => { const t = loc(v2add(proj([0, 1, 2].map((i) => fr.S[i] * Math.cos(az) - fr.F[i] * Math.sin(az))), C)); return Math.abs(t[0]); };
  const fx = loc(v2add(proj(fr.F), C)), turn = fx[0], nod = fx[1]; // -1..1
  const sk = c.skin, puff = p.puff * 0.05, jaw = (p.open * 0.1 + p.vOpen * 0.06) * R;
  const old = c.wrinkles;
  const skull = [[0, -1], [0.55, -0.86], [0.92, -0.42], [0.99 + puff, 0.08], [0.93 + puff * 2, 0.42], [0.66, 0.8], [0.3, 0.98], [0, 1.02], [-0.3, 0.98], [-0.66, 0.8], [-0.93 - puff * 2, 0.42], [-0.99 - puff, 0.08], [-0.92, -0.42], [-0.55, -0.86]]
    .map(([x, y]) => { const lo = clamp(y + 0.1); const side = Math.sign(x) === Math.sign(turn) ? 1 - 0.07 * Math.abs(turn) * lo : 1 + 0.02; return [(x * side + turn * 0.13 * lo) * R, y * R + jaw * clamp(y) ** 2 + nod * 0.05 * R]; });
  ctx.save(); ctx.translate(C[0], C[1]); ctx.rotate(ang);
  const hc = c.hair, hs = c.hairStyle;
  // hair behind
  if (hs === 'bob') shape(ctx, [[0, -1.12], [0.8, -0.9], [1.12, -0.2], [1.14, 0.5], [0.95, 0.98], [0.5, 0.86], [0, 0.7], [-0.5, 0.86], [-0.95, 0.98], [-1.14, 0.5], [-1.12, -0.2], [-0.8, -0.9]].map(([x, y]) => [x * R - turn * 0.12 * R + sec.hair[0] * clamp(y) * 0.5, y * R + sec.hair[1] * clamp(y) * 0.3]), { fill: darker(hc, 0.1), seed: 51 });
  else if (hs !== 'bald') shape(ctx, skull.map(([x, y]) => [x * 1.05 - turn * 0.1 * R, Math.min(y * 1.04, R * 0.3)]), { fill: hc, seed: 51 });
  const ear = (sd) => { const az = sd * 1.62, q = P(az, -0.02, 1.02), k = lerp(0.6, 1, Math.min(1, Math.abs(vis(az, 0)) + 0.35)); shape(ctx, oval(q[0], q[1], 0.17 * R * k, 0.25 * R, 0.12 * sd), { fill: sk, line: 3.2, seed: 52 }); ink(ctx, [[q[0] - 3, q[1] - 6], [q[0] + 4, q[1]], [q[0] - 2, q[1] + 6]], { w: 2 }); };
  const ears = [1, -1].filter((s) => vis(s * 1.62, 0) > -0.5);
  if (hs !== 'bob') ears.filter((s) => vis(s * 1.62, 0) <= 0.2).forEach(ear);
  if (c.beard === 'long') beard(ctx, c, R, P, sec, jaw, turn, true);
  const skin = p.flush > 0.02 ? mix(sk, '#e2674f', p.flush * 0.28) : sk;
  shape(ctx, skull, { fill: skin, line: LW, shade: 9, light: 5, seed: 53, amount: 0.2, inner: () => {
    for (const s of [1, -1]) { const q = P(s * 0.78, -0.3), a = 0.2 + 0.45 * Math.max(p.flush, p.cheek * 0.6); if (vis(s * 0.78, -0.3) > 0) glow(ctx, q[0], q[1], R * 0.42, '#e5593f', a); }
    if (c.freckles) for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, q = P(s * (0.5 + h01(i, 1) * 0.35), -0.22 - h01(i, 2) * 0.2); ctx.fillStyle = css('#a8593a', 0.6); ctx.beginPath(); ctx.arc(q[0], q[1], 1.6, 0, TAU); ctx.fill(); }
    if (c.beard === 'short') { ctx.beginPath(); trace(ctx, [P(-1.7, 0.02), P(-1.25, -0.42), P(-0.62, -0.42), P(0, -0.36), P(0.62, -0.42), P(1.25, -0.42), P(1.7, 0.02)]); for (const q of [[1.4 * R, 1.4 * R], [-1.4 * R, 1.4 * R]]) ctx.lineTo(...q); ctx.closePath(); ctx.fillStyle = css(hc, 0.92); ctx.fill(); }
    if (c.hat) { const s = [], t0 = ang; const o0 = P(0, 0.74); ctx.fillStyle = css('#5a2a1c', 0.2); ctx.fillRect(-2 * R, -2 * R, 4 * R, 2 * R + o0[1] + R * 0.13); }
  } });
  if (hs !== 'bald') hairCap(ctx, c, R, P, vis, skull, sec, turn);
  else for (const s of [1, -1]) if (vis(s * 1.35, 0) > -0.2) { const q = P(s * 1.32, 0.12, 1.02); shape(ctx, [[-0.12, -0.32], [0.12, -0.26], [0.16, 0.05], [0.08, 0.3], [-0.12, 0.24], [-0.16, 0]].map(([x, y]) => [q[0] + x * R * 1.1, q[1] + y * R]), { fill: hc, line: 2.8, seed: 57 }); }
  if (hs !== 'bob') ears.filter((s) => vis(s * 1.62, 0) > 0.2).forEach(ear);

  // eyes
  const eyes = [1, -1].map((s) => ({ s, az: s * 0.37 })).filter((e) => vis(e.az, 0.06) > 0.08).sort((a, b) => vis(a.az, 0) - vis(b.az, 0));
  for (const { s, az } of eyes) {
    const q = P(az, 0.08), k = clamp(wide(az), 0.5, 1), big = 1 + clamp(-p.lidT) * 0.4, ew = 0.25 * R * k * (1 + clamp(-p.lidT) * 0.15), eh = 0.325 * R * big;
    const eye = oval(q[0], q[1], ew, eh, 0, 12);
    ctx.save(); ctx.beginPath(); trace(ctx, eye, true); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.clip();
    ctx.fillStyle = css('#8a6a86', 0.22); ctx.fillRect(q[0] - ew, q[1] - eh, ew * 2, eh * 0.45);
    const gx = clamp(p.gx, -1, 1), gy = clamp(p.gy, -1, 1), ix = q[0] + gx * ew * 0.5 + turn * ew * 0.12, iy = q[1] + gy * eh * 0.48, ir = 0.16 * R, pr = ir * 0.62 * p.pupil;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ix, iy, ir * (0.55 + 0.45 * k) + 1, ir + 1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = c.eyes; ctx.beginPath(); ctx.ellipse(ix, iy, ir * (0.55 + 0.45 * k) - 0.6, ir - 0.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#24120d'; ctx.beginPath(); ctx.ellipse(ix, iy, pr * (0.6 + 0.4 * k), pr, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ix - ir * 0.32, iy - ir * 0.36, ir * 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(ix + ir * 0.35, iy + ir * 0.34, ir * 0.13, 0, TAU); ctx.fill();
    // lids
    const cover = clamp(Math.max(p.lidT, p.blink), 0, 1), low = clamp(Math.max(p.lidB * (1 - p.blink), p.blink * 0.12), 0, 0.7), tl = p.lidTilt * 0.22 * eh * s * 1;
    const yt = q[1] - eh + cover * eh * 1.92, yb = q[1] + eh - low * eh * 1.1;
    const lidA = [[q[0] - ew * 1.15, yt - tl], [q[0], yt - eh * 0.12 * (1 - cover) + eh * 0.1 * cover], [q[0] + ew * 1.15, yt + tl]];
    if (cover > 0.01) { ctx.fillStyle = darker(skin, 0.1); ctx.beginPath(); trace(ctx, lidA); ctx.lineTo(q[0] + ew * 1.3, q[1] - eh * 1.4); ctx.lineTo(q[0] - ew * 1.3, q[1] - eh * 1.4); ctx.closePath(); ctx.fill(); }
    if (low > 0.01) { ctx.fillStyle = darker(skin, 0.06); ctx.beginPath(); trace(ctx, [[q[0] - ew * 1.15, yb + eh * 0.12], [q[0], yb - eh * 0.1], [q[0] + ew * 1.15, yb + eh * 0.12]]); ctx.lineTo(q[0] + ew * 1.3, q[1] + eh * 1.4); ctx.lineTo(q[0] - ew * 1.3, q[1] + eh * 1.4); ctx.closePath(); ctx.fill(); ink(ctx, [[q[0] - ew, yb + eh * 0.1], [q[0], yb - eh * 0.1], [q[0] + ew, yb + eh * 0.1]], { w: 2 }); }
    if (cover > 0.01) ink(ctx, lidA, { w: 3.6, taper: 0.1 });
    ctx.restore();
    ink(ctx, eye, { w: 2.5, closed: true, seed: 60 + s, vary: 0.35 });
    if (cover <= 0.2) ink(ctx, [[q[0] - ew, q[1] - eh * 0.35], [q[0] - ew * 0.5, q[1] - eh * 0.88], [q[0] + ew * 0.5, q[1] - eh * 0.88], [q[0] + ew, q[1] - eh * 0.35]], { w: 4, taper: 0.3 });
    if (c.lashes) for (const m of [0, 1, 2]) { const o = Math.sign(P(s * 0.6, 0)[0] - q[0]) || s, x = q[0] + o * ew * (0.55 + m * 0.2), y = Math.max(q[1] - eh * (0.85 - m * 0.22), yt - 2); ink(ctx, [[x, y], [x + o * 6, y - 5 + m * 2]], { w: 2.6, taper: 0.5 }); }
    // brow: thick tapered stroke riding over the hat shadow
    const br = s > 0 ? p.browL : p.browR, b0 = 0.44 + br * 0.13 + Math.min(0, br) * 0.06, th = 6.4 * (c.brows || 1);
    const inn = P(s * 0.16, b0 + p.browTilt * 0.13, 1.03), mid = P(s * 0.4, b0 + 0.07 + Math.max(0, br) * 0.04, 1.04), out = P(s * 0.68, b0 - 0.03 - p.browTilt * 0.1, 1.02);
    e_brows.push([inn, mid, out, th, s]);
  }
  if (c.glasses) { for (const { az } of eyes) { const q = P(az, 0.05, 1.05), k = clamp(wide(az), 0.5, 1); ctx.fillStyle = css('#dff3ff', 0.16); ctx.beginPath(); trace(ctx, oval(q[0], q[1], 0.32 * R * k, 0.35 * R), true); ctx.fill(); ink(ctx, oval(q[0], q[1], 0.32 * R * k, 0.35 * R), { closed: true, w: 4, color: c.glasses }); } ink(ctx, [P(-0.1, 0.1, 1.1), P(0, 0.13, 1.12), P(0.1, 0.1, 1.1)], { w: 4, color: c.glasses, taper: 0 }); }
  mouth(ctx, c, p, R, P, wide, jaw, nod);
  if (c.moustache) moustache(ctx, c, R, P, vis, sec, p, turn);
  // nose
  { const q = P(0, -0.2, 1.1), r = 0.185 * R * (c.nose || 1), side = turn * r * 0.5; const n = [[-1, 0.15], [-0.62, -0.55], [0, -0.95], [0.62, -0.55], [1, 0.15], [0.6, 0.72], [0, 0.86], [-0.6, 0.72]].map(([x, y]) => [q[0] + x * r * 1.12 + side, q[1] + y * r]);
    shape(ctx, n, { fill: mix(skin, '#e0704c', 0.24), line: 3.1, shade: 4, seed: 61 }); ctx.fillStyle = css('#fff', 0.55); ctx.beginPath(); ctx.ellipse(q[0] - r * 0.3 + side, q[1] - r * 0.35, r * 0.24, r * 0.16, -0.5, 0, TAU); ctx.fill(); }
  const brows = e_brows.splice(0), drawBrows = () => { ctx.save(); ctx.translate(C[0], C[1]); ctx.rotate(ang); for (const [a, m, b, th, s] of brows) ink(ctx, [a, m, b], { w: th, color: darker(hs === 'bald' ? mix(hc, '#b9b2a6', 0.5) : hc, 0.18), taper: 0.32, seed: 5 + s, vary: 0.12 }); ctx.restore(); };
  if (old) for (const s of [1, -1]) if (vis(s * 0.75, 0) > 0.2) { ink(ctx, [P(s * 0.72, -0.02), P(s * 0.85, -0.06)], { w: 1.8 }); ink(ctx, [P(s * 0.7, -0.1), P(s * 0.82, -0.17)], { w: 1.8 }); }
  // sweat and tears travel down the face with time
  const drop = (q, s, a) => { if (a <= 0) return; ctx.globalAlpha = clamp(a); shape(ctx, [[0, -1.5], [0.6, -0.3], [0.75, 0.4], [0, 1], [-0.75, 0.4], [-0.6, -0.3]].map(([x, y]) => [q[0] + x * s, q[1] + y * s]), { fill: '#a9dcf2', line: 2, seed: 3 }); ctx.globalAlpha = 1; };
  if (p.sweat > 0.05) for (const [i, s] of [[0, 1], [1, -1], [2, 1]]) { const u = (opt.t * 0.7 + i * 0.37) % 1; if (vis(s * 0.95, 0.2) > 0) { const q = P(s * (0.85 + i * 0.06), 0.42 - u * 0.75, 1.04); drop(q, 5.5, p.sweat * Math.sin(u * Math.PI) * 1.4); } }
  if (p.tears > 0.05) for (const s of [1, -1]) for (const i of [0, 1]) { const u = (opt.t * 0.6 + i * 0.5 + (s > 0 ? 0.2 : 0)) % 1; if (vis(s * 0.45, -0.2) > 0) drop(P(s * (0.42 + u * 0.12), -0.18 - u * 0.62, 1.02), 5, p.tears * Math.sin(u * Math.PI) * 1.5); }
  if (opt.wet > 0.02) for (const i of [1, 3, 4, 6]) { const u = (opt.t * (0.5 + h01(i, 5) * 0.5) + h01(i, 6)) % 1, a = (h01(i, 7) - 0.5) * 1.9; if (vis(a, 0) > 0.1) drop(P(a, 0.45 - u * (0.8 + h01(i, 8) * 0.4), 1.02), 3.2 + h01(i, 9) * 2, opt.wet * Math.sin(u * Math.PI) * 1.3); }
  if (opt.mud > 0.02) for (let i = 0; i < 9; i++) { const a = (h01(i, 15) - 0.5) * 2, e = (h01(i, 16) - 0.55) * 1.2; if (vis(a, e) > 0.2 && h01(i, 18) < opt.mud * 1.1) { const q = P(a, e, 1.01), s = 2.5 + h01(i, 17) * 5; ctx.fillStyle = css('#6b4a30', 0.85); ctx.beginPath(); trace(ctx, oval(q[0], q[1], s, s * 0.8, a, 6), true); ctx.fill(); } }
  ctx.restore();
  return drawBrows;
}
const e_brows = [];
const v2add = (a, b) => [a[0] + b[0], a[1] + b[1]];

function hairCap(ctx, c, R, P, vis, skull, sec, turn) {
  // everything on the skull outside the face oval
  const face = [], bob = c.hairStyle === 'bob' || c.hairStyle === 'braid';
  const hi = c.hat ? 0.2 : 0, ring = [[0, 0.62 + hi], [0.35, 0.6 + hi], [0.75, 0.46 + hi * 0.7], [1.0, 0.2], [1.08, -0.1], [bob ? 1.12 : 1.3, -0.16], [bob ? 1.05 : 1.75, bob ? -0.6 : -0.2], [bob ? 0.9 : 1.9, -1.05]];
  for (const [a, e] of [...ring.map(([a, e]) => [-a, e]).reverse(), ...ring.slice(1)]) { const z = vis(a, e), q = P(a, e); face.push(z < 0.12 ? [Math.sign(a || 1) * 1.7 * R, q[1]] : q); }
  face.push([1.3 * R, 1.8 * R], [-1.3 * R, 1.8 * R]);
  const cap = skull.map(([x, y]) => [x * 1.05, y * 1.05]);
  ctx.save(); ctx.beginPath(); trace(ctx, cap, true); ctx.clip();
  ctx.beginPath(); ctx.rect(-3 * R, -3 * R, 6 * R, 6 * R); ctx.moveTo(...face[0]); for (const q of face) ctx.lineTo(...q); ctx.closePath(); ctx.fillStyle = c.hair; ctx.fill('evenodd');
  ctx.save(); ctx.beginPath(); ctx.rect(-3 * R, -3 * R, 6 * R, 6 * R); ctx.moveTo(...face[0]); for (const q of face) ctx.lineTo(...q); ctx.closePath(); ctx.clip('evenodd');
  for (let i = 0; i < 9; i++) { const x = lerp(-0.8, 0.8, i / 8) * R; ink(ctx, [[x * 0.5, -1.02 * R], [x * 0.95, -0.75 * R], [x * 1.12, -0.42 * R]], { w: 2, color: css(i % 3 ? darker(c.hair, 0.5) : lighter(c.hair, 0.5), 0.5), taper: 0.4 }); }
  ctx.restore();
  const hl = face.slice(0, -2); ink(ctx, hl, { w: 3, taper: 0.05, seed: 8 });
  ctx.restore();
  if (c.hairStyle === 'messy') { const s = []; for (let i = 0; i <= 12; i++) { const a = lerp(-2.75, -0.4, i / 12), k = i % 2 ? 1.2 + 0.1 * h01(i, 4) : 1.06; s.push([Math.cos(a) * R * k + sec.hair[0] * (i % 2) * 0.4, Math.sin(a) * R * k + sec.hair[1] * (i % 2) * 0.3]); } s.push([0.7 * R, -0.5 * R], [0.2 * R + turn * 9, -0.45 * R], [-0.1 * R + turn * 9, -0.62 * R], [-0.7 * R, -0.45 * R]); shape(ctx, s, { fill: c.hair, seed: 9, tension: 1.1, shade: 5 }); }
}
function beard(ctx, c, R, P, sec, jaw, turn) {
  const s = sec.beard, q = (x, y, k) => [x * R + turn * 0.2 * R + s[0] * k, y * R + jaw + s[1] * 0.4 * k];
  shape(ctx, [q(-0.86, 0.1, 0), q(-0.92, 0.6, 0.1), q(-0.72, 1.15, 0.4), q(-0.42, 1.5, 0.7), q(-0.1, 1.86, 1), q(0.22, 1.6, 0.9), q(0.58, 1.3, 0.5), q(0.9, 0.7, 0.1), q(0.86, 0.1, 0)], { fill: c.hair, shade: 7, seed: 71, inner: () => { for (const x of [-0.45, -0.15, 0.15, 0.45]) ink(ctx, [q(x, 0.9, 0), q(x * 0.8, 1.25, 0.5), q(x * 0.5, 1.55, 0.9)], { w: 2, color: css(INK, 0.4), taper: 0.4 }); } });
}
function moustache(ctx, c, R, P, vis, sec, p, turn) {
  const lift = (p.smile * 0.05 + (p.open + p.vOpen * 0.7) * 0.03);
  for (const s of [vis(1, -0.4) < vis(-1, -0.4) ? 1 : -1, vis(1, -0.4) < vis(-1, -0.4) ? -1 : 1]) {
    const m = sec.stache, r0 = P(s * -0.05, -0.34, 1.07), r1 = P(s * 0.36, -0.34 + lift, 1.09), r2 = P(s * 0.66, -0.56 + lift * 1.6, 1.05), tip = P(s * 0.74, -0.98 + lift * 1.4, 1.0), low = P(s * 0.5, -0.62 + lift, 1.05), l0 = P(s * 0.04, -0.47, 1.08);
    tip[0] += m[0]; tip[1] += m[1]; r2[0] += m[0] * 0.4; r2[1] += m[1] * 0.4; low[0] += m[0] * 0.35; low[1] += m[1] * 0.35;
    if (c.beard === 'short') continue;
    shape(ctx, [r0, r1, r2, tip, low, l0], { fill: c.hair === '#d9d4ca' ? '#efeae0' : c.hair, line: 3, shade: 3, seed: 81 + s });
    ink(ctx, [v(r0, l0, 0.4), v(r1, low, 0.4), v(r2, tip, 0.45)], { w: 1.8, color: css(INK, 0.45), taper: 0.4 });
  }
}
function mouth(ctx, c, p, R, P, wideAt, jaw, nod) {
  const o = P(0, c.moustache ? -0.62 : -0.56, 1.0), kx = clamp(wideAt(0), 0.55, 1);
  const op = clamp(Math.max(p.open * (1 - 0.75 * p.talk), p.vOpen)), wd = lerp(p.wide, p.vWide, p.talk * 0.8), tt = Math.max(p.teeth * (1 - p.talk * 0.4), p.vTeeth);
  const w = 0.31 * R * (1 + 0.42 * wd) * kx, sm = p.smile, sk = p.smirk;
  const L = [o[0] - w, o[1] - sm * 0.16 * R - Math.max(0, -sk) * 0.16 * R], Rr = [o[0] + w * (1 + sk * 0.18), o[1] - sm * 0.16 * R - Math.max(0, sk) * 0.17 * R];
  const mid = sm * 0.09 * R;
  if (op < 0.05) {
    ink(ctx, [L, [lerp(L[0], Rr[0], 0.28), o[1] + mid], [lerp(L[0], Rr[0], 0.7), o[1] + mid * 0.8], Rr], { w: 3.8, taper: 0.2 });
    if (c.lips) ink(ctx, [[o[0] - w * 0.6, o[1] + mid + 4], [o[0], o[1] + mid + 6], [o[0] + w * 0.6, o[1] + mid + 4]], { w: 4, color: css(c.lips, 0.75), taper: 0.4 });
    if (Math.abs(sk) > 0.2) ink(ctx, [[Rr[0] + 1, Rr[1] - 7], [Rr[0] + 5, Rr[1] - 1], [Rr[0] + 2, Rr[1] + 6]], { w: 2.2, taper: 0.4 });
    return;
  }
  const uy = o[1] + mid * 0.35 - op * 0.07 * R, ly = o[1] + mid + op * 0.5 * R;
  const pts = [L, [lerp(L[0], Rr[0], 0.25), uy], [lerp(L[0], Rr[0], 0.5), uy + 1], [lerp(L[0], Rr[0], 0.75), uy], Rr, [lerp(L[0], Rr[0], 0.82), lerp(Rr[1], ly, 0.72)], [lerp(L[0], Rr[0], 0.5), ly], [lerp(L[0], Rr[0], 0.18), lerp(L[1], ly, 0.72)]];
  shape(ctx, pts, { fill: '#5b1d23', line: 0, tension: 0.9, inner: () => {
    if (tt > 0.05) { ctx.fillStyle = '#fffaf0'; ctx.beginPath(); trace(ctx, [[L[0], L[1] - 9], [o[0], uy - 12], [Rr[0], Rr[1] - 9], [Rr[0], Rr[1] + 1], [o[0], uy + Math.min(op, 0.5) * 0.36 * R * Math.max(0.5, tt)], [L[0], L[1] + 1]], true, 0.8); ctx.fill(); }
    ctx.fillStyle = '#d9625c'; ctx.beginPath(); ctx.ellipse(o[0] + 2, ly + 0.02 * R - p.tongue * op * 0.12 * R, w * 0.62, op * 0.22 * R, 0, 0, TAU); ctx.fill();
    if (p.teeth > 0.8 && p.open < 0.35) { ctx.strokeStyle = css(INK, 0.5); ctx.lineWidth = 1.5; for (const u of [0.2, 0.36, 0.52, 0.68, 0.84]) { const x = lerp(L[0], Rr[0], u); ctx.beginPath(); ctx.moveTo(x, uy - 4); ctx.lineTo(x, ly); ctx.stroke(); } }
  } });
  ink(ctx, pts, { w: 3.2, closed: true, color: c.lips ? darker(c.lips, 0.35) : INK });
}
function braid(ctx, c, J, sec, R) {
  const near = depth(J.cf.S) > 0 ? 1 : -1, a = proj(at(J.head, J.hf, -R * 0.55, near * R * 0.75, -R * 0.45)), b = proj(at(J.chest, J.cf, 26, near * 30, 22)), e0 = proj(at(J.belly, J.mid, 30, near * 24, -4)), e = [e0[0] + sec.hair[0], e0[1] + sec.hair[1] * 0.5];
  const s = sample([a, v(a, b, 0.6), b, e], false, 15);
  s.forEach((q, i) => { const n = s[Math.min(i + 1, s.length - 1)], w = lerp(11, 7, i / s.length); shape(ctx, oval(q[0] + (i % 2 ? 2 : -2), q[1], w, 9, 0.5 * (i % 2 ? 1 : -1)), { fill: c.hair, line: 2.6, seed: i }); });
  const q = s[s.length - 1]; shape(ctx, [[q[0] - 6, q[1] + 4], [q[0] + 6, q[1] + 4], [q[0] + 7, q[1] + 20], [q[0], q[1] + 26], [q[0] - 7, q[1] + 20]], { fill: c.hair, line: 2.6 }); ink(ctx, [[q[0] - 9, q[1] + 6], [q[0] + 9, q[1] + 6]], { w: 7, color: c.top.trim || '#c33', taper: 0 });
}

export const NOSEC = { hair: [0, 0], stache: [0, 0], beard: [0, 0], sash: [0, 0], hem: [0, 0], hat: [0, 0] };
// Draws at world origin (ground = y 0). Caller sets position through pose.x and the canvas transform.
export function drawCharacter(ctx, c, p, { J, sec = NOSEC, t = 0, hatOn = true, wet = 0, mud = 0, face = 1 } = {}) {
  const B = bodyOf(c); J = J || solve(p, B);
  const td = depth(J.chest), order = [];
  const sk = c.legs.type === 'skirt', legs = ['l', 'r'].sort((a, b) => depth(J[a + 'knee']) + depth(J[a + 'ank']) - depth(J[b + 'knee']) - depth(J[b + 'ank']));
  const hd = depth(J.head);
  const armZ = (k) => (J[k + 'elb'][1] * 0.45 + J[k + 'hand'][1] * 0.55) - J.chest[1] + depth(J.cf.F) * 6;
  const overHead = (k) => { const h = proj(J[k + 'hand']), q = proj(J.head); return armZ(k) > 0 && Math.hypot(h[0] - q[0], h[1] - q[1]) < B.headR * 1.5 && J[k + 'hand'][1] > J.head[1]; };
  const arms = ['l', 'r'].sort((a, b) => armZ(a) - armZ(b));
  const A = (k) => arm(ctx, c, J, k, p, B, sec);
  arms.filter((k) => armZ(k) <= 0).forEach(A);
  const legFront = legs.filter((k) => (J[k + 'knee'][1] - J.root[1]) > 34 && J[k + 'knee'][2] > J.root[2] - 30);
  legs.filter((k) => !legFront.includes(k) || sk).forEach((k) => leg(ctx, c, J, k, B, sec));
  if (sk) skirt(ctx, c, J, B, sec);
  // neck
  const n0 = proj(at(J.neck, J.cf, 0, 0, -8)), n1 = proj(at(J.head, J.hf, 0, 0, -B.headR * 0.7)); fused(ctx, [[n0, n1, 12.5 * (c.body?.build ?? 1), 12]], darker(c.skin, 0.14));
  const rs = torso(ctx, c, J, B, sec);
  if (c.top.type !== 'tee') { const r = { ...rs[5] }, a = arc(r, 1.22, 8, 1.5); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); trace(ctx, a); ctx.stroke(); ctx.strokeStyle = c.top.under || c.top.color; ctx.lineWidth = 8.5; ctx.beginPath(); trace(ctx, a); ctx.stroke(); if (c.top.type === 'vyshyvanka') { ctx.strokeStyle = c.top.trim; ctx.lineWidth = 3; ctx.setLineDash([4, 3]); ctx.beginPath(); trace(ctx, a); ctx.stroke(); ctx.setLineDash([]); } }
  if (!sk) legFront.forEach((k) => leg(ctx, c, J, k, B, sec));
  arms.filter((k) => armZ(k) > 0 && !overHead(k)).forEach(A);
  let brows = () => {};
  const H = () => { brows = head(ctx, c, J, p, sec, { t, wet: wet * face, mud: mud * face }); };
  if (c.hat && hatOn) drawHat(ctx, c.hat, at(J.head, J.hf, 0, sec.hat[0] * 0.2, sec.hat[1]), tip2(J.hf, sec.hat[0]), B.headR, H); else H();
  brows();
  if (c.hairStyle === 'braid') braid(ctx, c, J, sec, B.headR);
  arms.filter((k) => armZ(k) > 0 && overHead(k)).forEach(A);
  return J;
}
const tip2 = (fr, a) => { const c = Math.cos(a * 0.02), s = Math.sin(a * 0.02); return { F: fr.F, S: v3.sub(v3.mul(fr.S, c), v3.mul(fr.U, s)), U: v3.add(v3.mul(fr.U, c), v3.mul(fr.S, s)) }; };
