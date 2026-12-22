// Automatic quality control. checkFilm() looks at the animation data before rendering, checkVideo() at the finished file.
// Every finding: { level: 'error' | 'warn', t, what }. Errors must be fixed before the final render.
import { spawnSync } from 'node:child_process';
import { v3 } from '../core/math.mjs';
import { proj } from '../character/rig.mjs';

import { SR } from '../audio/dsp.mjs';

const dist = (a, b) => v3.len(v3.sub(a, b));
export function checkFilm(film, player) {
  const out = [], n = { actors: 0, poses: 0, lines: 0, shots: 0 }, bad = (level, t, what) => { if (out.filter((o) => o.what.slice(0, 26) === what.slice(0, 26)).length < 4) out.push({ level, t: Math.round(t * 100) / 100, what }); };
  film.scenes.forEach((s, i) => {
    const S = player.stage(i), T = s.start;
    for (const id in S.actors) {
      const A = S.actors[id], B = A.B; n.actors++; let prev = null, pp = null; const from = A.spec.from ?? 0, to = Math.min(A.spec.until ?? s.dur, s.dur), st = 1 / 60;
      for (let t = from; t < to; t += st) {
        n.poses++; const { p } = A.at(t), J = A.joints(t); for (const k in p) if (!Number.isFinite(p[k])) { bad('error', T + t, `${id}: зламане значення "${k}"`); break; }
        for (const k of ['l', 'r']) { // bones keep their length, joints bend the right way
          const L = [[J[k + 'hip'], J[k + 'knee'], B.thigh, 'стегно'], [J[k + 'knee'], J[k + 'ank'], B.shin, 'гомілка'], [J[k + 'sh'], J[k + 'elb'], B.upper, 'плече'], [J[k + 'elb'], J[k + 'hand'], B.fore, 'передпліччя']]; for (const [a, b, len, nm] of L) if (Math.abs(dist(a, b) - len) > len * 0.03) bad('error', T + t, `${id}: ${nm} розтягнуте (${dist(a, b).toFixed(0)} замість ${len})`);
          const hip = J[k + 'hip'], kn = J[k + 'knee'], an = J[k + 'ank'], mid = v3.mul(v3.add(hip, an), 0.5), f = v3.sub(kn, mid), F = J.pel.F; if (v3.len(f) > 12 && f[0] * F[0] + f[1] * F[1] + f[2] * F[2] < -9) bad('warn', T + t, `${id}: коліно згинається назад`); if (an[2] < B.ankle - 14) bad('warn', T + t, `${id}: стопа під землею`);
          if (prev && p.lift < 1) { const h0 = prev[k + 'ank'], still = Math.abs(p[k + 'fh']) < 0.4 && Math.abs(pp[k + 'fh']) < 0.4 && Math.abs(an[2] - h0[2]) < 0.3, nm = nameAt(A, t); if (still && ['walk', 'run'].includes(nm) && Math.abs(an[0] - h0[0]) > 2.2) bad('warn', T + t, `${id}: стопа ковзає під час ходи`); }
        }
        if (prev) for (const [k, lim, nm] of [['head', 42, 'голова'], ['root', 42, 'тіло'], ['lhand', 105, 'рука'], ['rhand', 105, 'рука'], ['lank', 95, 'нога'], ['rank', 95, 'нога']]) if (dist(J[k], prev[k]) > lim) bad('error', T + t, `${id}: ${nm} стрибає за один кадр (${dist(J[k], prev[k]).toFixed(0)})`);
        prev = J; pp = p;
      }
    }
    // shots: subject inside the frame, sensible length
    S.camera.shots.forEach((q, j) => { n.shots++; const d = q.end - q.t; if (d < 0.5) bad('warn', T + q.t, `план ${j + 1} триває лише ${d.toFixed(2)} с`); if (d > 14) bad('warn', T + q.t, `план ${j + 1} триває ${d.toFixed(0)} с без зміни, глядач може занудьгувати`); if (typeof q.on !== 'string') return; const A = S.actors[q.on]; for (let t = q.t + 0.15; t < q.end - 0.05; t += 0.25) { const a = A.at(t), J = A.joints(t), h = proj(J.head), [x, y] = S.toScreen(t, h[0], h[1]), z = S.view(t).S(1) * A.B.headR, W = S.W, H = S.H; if (x < z * 0.5 || x > W - z * 0.5 || y < z * 0.35 || y > H * 0.9) bad('warn', T + t, `${q.on}: голова виходить за край кадру (план ${j + 1})`); } });
    // two people must not merge into one silhouette while standing
    const ids = Object.keys(S.actors); for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { let c = 0; for (let t = 0; t < s.dur; t += 0.25) { const A = S.actors[ids[a]], C = S.actors[ids[b]]; if ((A.spec.from ?? 0) > t || (C.spec.from ?? 0) > t || (A.spec.until ?? 1e9) < t || (C.spec.until ?? 1e9) < t) continue; const p = A.at(t).p, q = C.at(t).p; if (Math.abs(p.x - q.x) < 45 && Math.abs(p.lane - q.lane) < 60) c++; } if (c > 6) bad('warn', T, `${ids[a]} і ${ids[b]} стоять в одній точці`); }
    // speech
    const L = film.lines.filter((l) => l.scene === i).sort((x, y) => x.t - y.t); L.forEach((l, j) => { n.lines++; const nx = L[j + 1]; if (nx && nx.t < l.t + l.dur - 0.05) bad('warn', T + nx.t, `репліки накладаються: «${l.text.slice(0, 24)}…» і «${nx.text.slice(0, 24)}…»`); if (l.kind === 'says' && l.clip) { const r = lipSync(S.actors[l.actor], l); if (r.corr < 0.35) bad('error', T + l.t, `${l.actor}: губи не збігаються з голосом (збіг ${r.corr.toFixed(2)})`); else if (Math.abs(r.lag) > 0.085) bad('error', T + l.t, `${l.actor}: губи зсунуті на ${Math.round(r.lag * 1000)} мс`); l.sync = r; } });
  });
  return { findings: out, stats: n };
}
const nameAt = (A, t) => { let n = 'stand'; for (const b of A.sched.base) if (b.t <= t) n = b.name; return n; };
// Correlates how far the mouth is open on the drawing with the loudness of the voice, for shifts up to 0.2 s
export function lipSync(actor, l) {
  const h = 0.01, N = Math.floor(l.dur / h), m = [], v = []; for (let i = 0; i < N; i++) { m.push(actor.at(l.t + i * h).p.vOpen); let s = 0; const a = Math.floor(i * h * SR); for (let j = a; j < a + 960; j++) s += (l.clip.data[j] || 0) ** 2; v.push(Math.sqrt(s / 960)); }
  const sm = (x) => x.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 4); j <= Math.min(N - 1, i + 4); j++) { s += x[j]; c++; } return s / c; }), a = sm(m), b = sm(v); let best = { corr: -1, lag: 0 }; for (let k = -20; k <= 20; k++) { let sa = 0, sb = 0, c = 0; for (let i = 0; i < N; i++) if (a[i + k] !== undefined) { sa += a[i + k]; sb += b[i]; c++; } sa /= c; sb /= c; let x = 0, y = 0, z = 0; for (let i = 0; i < N; i++) if (a[i + k] !== undefined) { const p = a[i + k] - sa, q = b[i] - sb; x += p * q; y += p * p; z += q * q; } const r = x / Math.sqrt(y * z || 1e-9); if (r > best.corr) best = { corr: r, lag: k * h }; } return best;
}
export function checkVideo(film, file, fps, { from = 0 } = {}) {
  const out = [], bad = (level, t, what) => out.push({ level, t: Math.round(t * 100) / 100, what }), W = 192, H = 108, r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 4e9 }); if (r.status) throw new Error('ffmpeg: ' + r.stderr);
  const n = Math.floor(r.stdout.length / (W * H)), F = (i) => r.stdout.subarray(i * W * H, (i + 1) * W * H), diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
  const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,duration,width,height,nb_frames', '-of', 'json', file]).stdout), st = probe.streams, vd = st.find((q) => q.codec_type === 'video'), au = st.find((q) => q.codec_type === 'audio'); const want = Math.round((film.dur - from) * fps); if (!au) bad('error', 0, 'немає звуку'); else if (Math.abs(au.duration - vd.duration) > 0.12) bad('error', 0, `звук і відео різної довжини: ${au.duration} і ${vd.duration} с`);
  const cuts = []; for (const s of film.scenes) { cuts.push([s.start - 0.05, s.start + (s.transition.dur || 0) + 0.05]); for (const q of s.shots || []) cuts.push([s.start + q.t - 0.05, s.start + q.t + 0.05]); for (const f of s.fx || []) if (['lightning', 'explosion', 'speedlines'].includes(f.type)) cuts.push([s.start + (f.t ?? 0) - 0.05, s.start + (f.t ?? 0) + 0.8]); } const near = (t) => cuts.some(([a, b]) => t >= a && t <= b);
  const d = [0]; for (let i = 1; i < n; i++) d.push(diff(F(i), F(i - 1))); let still = 0, empty = 0, flick = 0, jump = 0; const med = [...d].sort((a, b) => a - b)[Math.floor(n / 2)];
  for (let i = 0; i < n; i++) { const t = from + i / fps, f = F(i); let m = 0, q = 0; for (const v of f) { m += v; q += v * v; } m /= f.length; const sd = Math.sqrt(Math.max(0, q / f.length - m * m)), fade = (t < 1 && film.scenes[0].transition.type === 'fade') || t > film.dur - 0.5 || near(t); if (sd < 6 && !fade && empty++ < 3) bad('error', t, 'порожній кадр'); still = d[i] < 0.012 && i ? still + 1 : 0; if (still === Math.round(fps * 0.7)) bad('warn', t, 'картинка завмерла'); if (near(t)) continue; if (i && i + 1 < n && d[i] > 5 && d[i + 1] > 5 && diff(F(i - 1), F(i + 1)) < Math.min(d[i], d[i + 1]) * 0.35 && flick++ < 3) bad('error', t, 'мерехтіння кадру'); if (d[i] > 22 && d[i] > med * 8 && jump++ < 3) bad('warn', t, `різкий стрибок зображення без монтажу (${d[i].toFixed(0)})`); }
  const vol = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 }).stderr, I = +(/I:\s+(-?[\d.]+) LUFS\s+Threshold/.exec(vol.slice(vol.lastIndexOf('Summary')))?.[1] ?? NaN), P = +(/Peak:\s+(-?[\d.]+) dBFS/.exec(vol.slice(vol.lastIndexOf('Summary')))?.[1] ?? NaN); if (!(I > -17 && I < -12)) bad('warn', 0, `гучність ${I} LUFS, бажано близько −14`); if (P > -0.5) bad('warn', 0, `пікова гучність ${P} дБ, можливий хрип`);
  return { findings: out, stats: { frames: n, want, width: vd.width, height: vd.height, motion: med, lufs: I, peak: P } };
}
export const report = (r) => r.findings.length ? r.findings.map((f) => `  ${f.level === 'error' ? '✗' : '!'} ${f.t.toFixed(2)} с: ${f.what}`).join('\n') : '  ✓ зауважень немає';
