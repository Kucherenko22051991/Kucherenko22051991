// A film: scenes in order, their speech, their place on the timeline. Isomorphic: speech is passed in, not made here.
import { clamp, lerp, smooth, ease, TAU, hash, noise } from '../core/math.mjs';
import { makeCanvas } from '../core/surface.mjs';
import { checkInfo } from '../info/index.mjs';
import { Stage } from '../stage/stage.mjs';

export const FORMATS = { preview: [640, 360], hd: [1280, 720], '1080p': [1920, 1080], '4k': [3840, 2160], shorts: [1080, 1920], shorts4k: [2160, 3840], square: [1080, 1080], square4k: [2160, 2160] };
export const TRANSITIONS = ['cut', 'dissolve', 'fade', 'iris', 'wipe', 'whip', 'ink'];
const clone = (o) => JSON.parse(JSON.stringify(o));

// Every spoken line of the film, in the order the voice engine should read them
export function linesOf(film) { const o = []; film.scenes.forEach((s, i) => { (s.narration || []).forEach((l, j) => o.push({ scene: i, kind: 'narration', index: j, voice: film.narrator || 'lada', ...norm(l) })); (s.actors || []).forEach((a) => (a.says || []).forEach((l, j) => o.push({ scene: i, kind: 'says', actor: a.id, index: j, voice: a.voice || VOICES[a.char || a.id] || 'mykyta', ...norm(l) }))); }); return o; }
const norm = (l) => (typeof l === 'string' ? { text: l } : l);
const VOICES = { halyna: 'tetiana', olena: 'lada' };

// Fix all times: narration follows itself, `t: {line, word, plus}` waits for a spoken word, scenes get lengths and starts.
export function assemble(source, spoken = []) {
  const film = clone(source); if (!film.scenes?.length) throw new Error('У фільмі немає жодної сцени'); const lines = linesOf(film).map((l, i) => ({ ...l, clip: spoken[i] || null, dur: spoken[i]?.dur ?? estimate(l.text) })); let T = 0; const seed0 = film.seed ?? hash(film.title || 'film') % 1000;
  film.scenes.forEach((s, i) => {
    s.index = i; s.id ||= `s${i + 1}`; s.seed ??= (seed0 + i * 17) % 997; const own = lines.filter((l) => l.scene === i); let at = 0.45; for (const l of own.filter((q) => q.kind === 'narration')) { l.t ??= at; if (typeof l.t === 'number') at = l.t + l.dur + (l.pause ?? 0.35); }
    let k = at; for (const l of own.filter((q) => q.kind === 'says')) { l.t ??= k; if (typeof l.t === 'number') k = l.t + l.dur + 0.3; }
    const when = (q) => { if (typeof q !== 'object' || q === null) return q; const l = own.filter((z) => z.kind === (q.actor ? 'says' : 'narration') && (!q.actor || z.actor === q.actor))[q.line || 0]; if (!l) throw new Error(`Сцена ${s.id}: немає репліки №${q.line || 0}`); let base = l.t; if (q.word) { const w = (l.clip?.words || fakeWords(l)).find((z) => z.w.toLowerCase().includes(String(q.word).toLowerCase())); if (!w) throw new Error(`Сцена ${s.id}: слова "${q.word}" немає у репліці "${l.text}"`); base += w.a; } else if (q.end) base += l.dur; return base + (q.plus || 0); };
    const fix = (o) => { if (!o || typeof o !== 'object') return; for (const key in o) { if ((key === 't' || key === 'until' || key === 'from') && o[key] && typeof o[key] === 'object' && !Array.isArray(o[key])) o[key] = when(o[key]); else fix(o[key]); } }; for (const l of own) if (typeof l.t === 'object') l.t = when(l.t); fix(s);
    s.subs = !!film.subtitles; for (const q of s.info || []) { if (q.follow !== undefined) { const l = own.filter((z) => z.kind === 'narration')[q.follow]; if (!l) throw new Error(`Сцена ${s.id}: немає репліки №${q.follow}`); q.times = (l.clip?.words || fakeWords(l)).map((w) => l.t + w.a); q.text ??= l.text; q.t ??= l.t; q.until ??= l.t + l.dur + 0.4; } q.t ??= 0.3; checkInfo(q); }
    const end = own.reduce((m, l) => Math.max(m, l.t + l.dur), 0); s.dur ??= Math.max(s.minDur ?? 3, end + 0.7); if (end > s.dur + 0.02) throw new Error(`Сцена ${s.id}: репліка закінчується на ${end.toFixed(1)} с, а сцена триває ${s.dur} с`);
    const tr = (s.transition = typeof s.transition === 'string' ? { type: s.transition } : s.transition || { type: 'cut' }); if (!TRANSITIONS.includes(tr.type)) throw new Error(`Невідомий перехід "${tr.type}". Є: ${TRANSITIONS.join(', ')}`); if (i === 0 && tr.type !== 'fade') tr.type = 'cut'; tr.dur = tr.type === 'cut' ? 0 : tr.dur ?? (tr.type === 'whip' ? 0.36 : 0.7);
    s.start = i && tr.type !== 'fade' ? T - tr.dur : T; T = s.start + s.dur;
    s.lines = own.map(({ clip, ...l }) => l);
  });
  film.dur = Math.round(T * 1000) / 1000; film.lines = lines.map((l) => ({ ...l, start: film.scenes[l.scene].start + l.t })); return film;
}
const estimate = (t) => 0.35 + t.length * 0.068;
const fakeWords = (l) => { const w = l.text.split(/\s+/), n = l.text.length; let c = 0; return w.map((q) => { const a = (c / n) * l.dur; c += q.length + 1; return { w: q, a, b: (c / n) * l.dur }; }); };

export class Player {
  constructor(film, { W, H, fps = 30, memory } = {}) { Object.assign(this, { film, W, H, fps, memory }); this.stages = new Map(); }
  stage(i) {
    let S = this.stages.get(i); if (S) return S; const s = this.film.scenes[i], vis = {};
    for (const l of this.film.lines) if (l.scene === i && l.kind === 'says' && l.clip) { const prev = vis[l.actor]; const f = (t) => (t >= l.t - 0.12 && t <= l.t + l.dur + 0.15 ? l.clip.at(t - l.t) : null); vis[l.actor] = prev ? (t) => f(t) || prev(t) : (t) => f(t); }
    for (const k in vis) { const f = vis[k]; vis[k] = (t) => f(t) || { open: 0, wide: 0, teeth: 0, talk: 0, beat: 0 }; }
    S = new Stage(s, { W: this.W, H: this.H, fps: this.fps, cast: this.film.cast, visemes: vis, dur: s.dur }); if (this.memory) S.memory = this.memory; this.stages.set(i, S);
    for (const [k, q] of this.stages) if (k < i - 1) { q.cache.clear(); this.stages.delete(k); } return S;
  }
  active(t) { const s = this.film.scenes; let i = s.length - 1; while (i > 0 && t < s[i].start - 1e-6) i--; return i; }
  draw(ctx, t, opts) {
    const { W, H } = this, i = this.active(t), s = this.film.scenes[i], tr = s.transition, q = t - s.start; const one = (c, k, tt) => this.stage(k).draw(c, clamp(tt, 0, this.film.scenes[k].dur - 1e-4), opts);
    if (tr.dur && q < tr.dur && (i || tr.type === 'fade')) {
      const u = q / tr.dur, prev = this.film.scenes[i - 1]; one(ctx, i, q); if (tr.type === 'fade') { ctx.fillStyle = `rgba(24,16,22,${1 - smooth(u)})`; ctx.fillRect(0, 0, W, H); } else { this.tmp ||= makeCanvas(W, H); const c = this.tmp.getContext('2d'); c.save(); one(c, i - 1, t - prev.start); c.restore(); transition(ctx, this.tmp, tr.type, u, W, H, i, one, q); }
    } else one(ctx, i, q);
    const nx = this.film.scenes[i + 1]; let out = 0; if (nx?.transition.type === 'fade') out = clamp(1 - (s.start + s.dur - t) / (nx.transition.dur * 0.7)); else if (!nx && this.film.fadeOut !== 0) out = clamp(1 - (this.film.dur - t) / (this.film.fadeOut ?? 0.35)); if (out > 0) { ctx.fillStyle = `rgba(24,16,22,${smooth(out)})`; ctx.fillRect(0, 0, W, H); }
    if (this.film.subtitles && opts?.info !== false) this.subtitles(ctx, t);
  }
  subtitles(ctx, t) {
    const l = this.film.lines.find((q) => t >= q.start - 0.05 && t < q.start + q.dur + 0.15); if (!l) return; const { W, H } = this, u = Math.min(W, H) / 1080, words = l.clip?.words || fakeWords(l), size = 46 * u; ctx.save(); ctx.font = `600 ${size}px Rubik`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    const max = W * (W > H ? 0.7 : 0.84), rows = [[]]; let w = 0; for (const q of words) { const k = ctx.measureText(q.w + ' ').width; if (w + k > max && rows[rows.length - 1].length) { rows.push([]); w = 0; } rows[rows.length - 1].push(q); w += k; }
    let r = 0; for (let i = 0; i < rows.length; i++) if (rows[i][0].a <= t - l.start + 0.1) r = i; r -= r % 2; const y0 = H * (W > H ? 0.925 : 0.8); rows.slice(r, r + 2).forEach((row, i, a) => { const s = row.map((q) => q.w).join(' '), y = y0 - (a.length - 1 - i) * size * 1.25; ctx.strokeStyle = 'rgba(38,24,26,0.92)'; ctx.lineWidth = size * 0.24; ctx.strokeText(s, W / 2, y); ctx.fillStyle = '#fffaf0'; ctx.fillText(s, W / 2, y); }); ctx.restore();
  }
}
// The new scene is already on ctx; `old` holds the previous one.
function transition(ctx, old, type, u, W, H, seed, one, q) {
  const k = smooth(u), D = Math.hypot(W, H) / 2; ctx.save();
  if (type === 'dissolve') { ctx.globalAlpha = 1 - k; ctx.drawImage(old, 0, 0); }
  else if (type === 'wipe') { const x = lerp(-W * 0.12, W * 1.12, k); ctx.beginPath(); ctx.moveTo(W, 0); for (let i = 0; i <= 12; i++) ctx.lineTo(x + W * 0.05 * noise(i * 0.9, seed), (i / 12) * H); ctx.lineTo(W, H); ctx.closePath(); ctx.save(); ctx.clip(); ctx.drawImage(old, 0, 0); ctx.restore(); }
  else if (type === 'iris' || type === 'ink') { const R = D * 1.25 * ease.inCubic(k) + 1, n = type === 'ink' ? 40 : 60; ctx.beginPath(); ctx.rect(0, 0, W, H); for (let i = 0; i <= n; i++) { const a = -(i / n) * TAU, r = type === 'ink' ? R * (1 + 0.24 * noise((i % n) * 0.7, seed) + 0.1 * noise((i % n) * 1.9, seed + 3)) : R; ctx[i ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } ctx.closePath(); ctx.clip(); ctx.drawImage(old, 0, 0); }
  else if (type === 'whip') { const x = -W * ease.inOutCubic(u), smear = Math.sin(u * Math.PI) * W * 0.05; const cur = makeCanvas(W, H), c = cur.getContext('2d'); one(c, seed, q); ctx.clearRect(0, 0, W, H); for (let i = 0; i < 7; i++) { ctx.globalAlpha = 1 / (i + 1); const o = (i - 3) / 3 * smear; ctx.drawImage(old, x + o, 0); ctx.drawImage(cur, x + W + o, 0); } }
  ctx.restore();
}
