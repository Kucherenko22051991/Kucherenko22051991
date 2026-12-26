// Parallel renderer. The film is cut into short pieces at shot borders; every finished piece is cached under a hash of the
// engine and of its scene, so after an edit only the changed scenes are drawn again.
import { Worker } from 'node:worker_threads';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, engineHash, createHash } from '../film/load.mjs';

export function pieces(film, fps, a = 0, b = Math.round(film.dur * fps)) {
  const cuts = new Set([a, b]); for (const s of film.scenes) { const add = (t) => { const f = Math.ceil(t * fps - 1e-6); if (f > a && f < b) cuts.add(f); }; add(s.start); if (s.transition.dur) add(s.start + s.transition.dur); for (const q of s.shots || []) add(s.start + q.t); }
  const c = [...cuts].sort((x, y) => x - y), o = [], max = fps * 2; for (let i = 0; i + 1 < c.length; i++) { const n = Math.ceil((c[i + 1] - c[i]) / max); for (let j = 0; j < n; j++) o.push([c[i] + Math.round(((c[i + 1] - c[i]) * j) / n), c[i] + Math.round(((c[i + 1] - c[i]) * (j + 1)) / n)]); } return o;
}
const strip = (s, film) => { const { index, start, ...r } = s; return JSON.stringify([r, film.lines.filter((l) => l.scene === index).map((l) => [l.t, l.dur, l.text, l.voice, l.clip ? l.clip.phonemes : 0])]); };
export function keyOf(film, [a, b], { W, H, fps, crf, x264 }) { const h = createHash('sha1').update(engineHash()).update(JSON.stringify([W, H, fps, crf, x264, b - a, film.cast || 0, film.subtitles || 0])); film.scenes.forEach((s, i) => { const end = s.start + s.dur; if (s.start * fps < b && end * fps > a) h.update(strip(s, film)).update(String(Math.round(a - s.start * fps))).update(JSON.stringify(film.scenes[i + 1]?.transition || [film.fadeOut ?? 0, 'last'])); }); return h.digest('hex').slice(0, 20); }
export async function renderVideo(film, o) {
  const { W, H, fps, out, from, to, voice = true, crf = 17, x264 = 'medium', onProgress = () => {} } = o, dir = path.join(ROOT, '.cache/video'); fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(path.dirname(out), { recursive: true });
  const A = Math.round((from ?? 0) * fps), B = Math.min(Math.round((to ?? film.dur) * fps), Math.round(film.dur * fps)), P = pieces(film, fps, A, B).map((p, id) => ({ id, a: p[0], b: p[1], out: path.join(dir, keyOf(film, p, { W, H, fps, crf, x264 }) + '.mp4') })), todo = P.filter((p) => !fs.existsSync(p.out)), total = todo.reduce((s, p) => s + p.b - p.a, 0); let done = 0; const t0 = Date.now();
  if (todo.length) {
    const px = W * H, gb = os.totalmem() / 1e9, need = 0.5 + px / 2.2e6, n = Math.max(1, Math.min(o.workers || os.availableParallelism(), todo.length, Math.floor((gb * 0.7) / need))), memory = Math.max(250e6, Math.min(1400e6, ((gb * 0.55) / n) * 1e9)), queue = todo.slice();
    await Promise.all(Array.from({ length: n }, () => new Promise((res, rej) => { const w = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { file: film.file, W, H, fps, memory, voice, crf, x264 } }), next = () => { const j = queue.shift(); if (j) w.postMessage(j); else w.terminate().then(res); }; w.on('message', (m) => { if (m.frame !== undefined) { done++; onProgress(done, total, (Date.now() - t0) / 1000); } else if (m.error) { queue.length = 0; w.terminate(); rej(new Error(m.error)); } else next(); }); w.on('error', (e) => { queue.length = 0; rej(e); }); })));
  }
  const list = path.join(dir, `list-${process.pid}.txt`), vid = out.replace(/\.mp4$/, '') + '.video.mp4'; fs.writeFileSync(list, P.map((p) => `file '${p.out.replace(/'/g, "'\\''")}'`).join('\n')); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', vid]); fs.rmSync(list);
  return { video: vid, frames: B - A, drawn: total, cached: B - A - total, seconds: (Date.now() - t0) / 1000 };
}
export function mux(video, wav, out, { from = 0, dur } = {}) { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, ...(from ? ['-ss', String(from)] : []), '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', ...(dur ? ['-t', String(dur)] : []), '-movflags', '+faststart', out]); fs.rmSync(video); }
