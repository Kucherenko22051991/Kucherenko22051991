// Speech: Piper voice -> audio + exact time of every sound -> mouth shapes, beats for gestures, words for subtitles.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clamp, lerp, smooth } from '../core/math.mjs';
import { readWav, resample, SR, peak, gain, hp, slow } from './dsp.mjs';
import { speakable } from './text.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), PY = process.env.STUDIO2D_PYTHON || path.join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'), MODEL = process.env.STUDIO2D_VOICE || path.join(ROOT, 'voices/uk_UA-ukrainian_tts-medium.onnx');
export const SPEAKERS = { lada: 0, mykyta: 1, tetiana: 2 };
export const voiceReady = () => fs.existsSync(PY) && fs.existsSync(MODEL);

// Synthesise many lines in one go; results are cached by text, voice and speed.
export function speak(lines, dir = path.join(ROOT, '.cache/voice')) {
  fs.mkdirSync(dir, { recursive: true }); const jobs = [], out = lines.map((l) => { const sp = SPEAKERS[l.voice || 'mykyta']; if (sp === undefined) throw new Error(`Unknown voice "${l.voice}". Known: ${Object.keys(SPEAKERS).join(', ')}`); const text = speakable(l.text), rate = l.rate ?? 1, key = createHash('sha1').update(JSON.stringify([2, text, sp, rate])).digest('hex').slice(0, 16), wav = path.join(dir, key + '.wav'), json = path.join(dir, key + '.json'); if (!fs.existsSync(json) && !jobs.some((j) => j.wav === wav)) jobs.push({ text, speaker: sp, rate, wav, json }); return { wav, json }; });
  if (jobs.length) { if (!voiceReady()) throw new Error('Голос не встановлено. Запустіть: node tools/setup.mjs'); execFileSync(PY, [path.join(ROOT, 'tools/speak.py')], { input: JSON.stringify({ model: MODEL, items: jobs }), stdio: ['pipe', 'inherit', 'pipe'], maxBuffer: 1e8 }); }
  return out.map((o, i) => clip(lines[i], o));
}
function clip(line, { wav, json }) {
  const w = readWav(fs.readFileSync(wav)), { phonemes } = JSON.parse(fs.readFileSync(json, 'utf8')), all = phonemes.map(([p, t, d]) => ({ p, t, d }));
  const real = all.filter((q) => !'^$_ .,!?-:;—'.includes(q.p)); if (!real.length) throw new Error(`Nothing to say in "${line.text}"`);
  // cut silence outside the words, measured on the sound itself
  const thr = peak(w.data) * 0.025, W = Math.round(w.rate * 0.01); let a = 0, b = w.data.length; const loud = (i) => { let m = 0; for (let j = i; j < Math.min(i + W, w.data.length); j++) m = Math.max(m, Math.abs(w.data[j])); return m > thr; }; while (a < b - W && !loud(a)) a += W; while (b > a + W && !loud(b - W)) b -= W; a = Math.max(0, a - 2 * W); b = Math.min(w.data.length, b + 6 * W);
  const off = a / w.rate; let data = hp(resample(w.data.subarray(a, b), w.rate), 75); data = gain(data, (0.7 / (peak(data) || 1)) * (line.gain ?? 1)); const n = data.length, f = 480; for (let i = 0; i < f; i++) { data[i] *= i / f; data[n - 1 - i] *= i / f; }
  const ph = all.map((q) => ({ ...q, t: q.t - off })).filter((q) => q.t + q.d > 0);
  return { ...line, data, dur: n / SR, phonemes: ph, words: wordTimes(line.text, ph, n / SR), at: mouth(ph, data) };
}
// Subtitle words: the original spelling, spread over the spoken words in proportion
function wordTimes(text, ph, dur) { const sp = []; let c = null; for (const q of ph) { if (' .,!?-:;—^$'.includes(q.p)) { c = null; continue; } if (!c) sp.push((c = { a: q.t, b: 0 })); c.b = q.t + q.d; } const o = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)), n = sp.length; if (o.length === n) return o.map((w, i) => ({ w, a: sp[i].a, b: sp[i].b })); const L = o.map((w) => speakable(w).split(' ').length), T = L.reduce((x, y) => x + y, 0); let k = 0; return o.map((w, i) => { const a = Math.min(n - 1, Math.floor((k / T) * n)); k += L[i]; const b = Math.max(a, Math.min(n - 1, Math.ceil((k / T) * n) - 1)); return { w, a: sp[a].a, b: Math.min(dur, sp[b].b) }; }); }

// open 0..1, wide -1 (rounded) .. 1 (spread), teeth 0..1
const V = { а: [0.95, 0.15, 0.1], о: [0.6, -0.75, 0], у: [0.26, -1, 0], е: [0.6, 0.5, 0.2], и: [0.36, 0.6, 0.35], і: [0.28, 0.9, 0.4], я: [0.85, 0.3, 0.1], ю: [0.3, -0.9, 0], є: [0.55, 0.6, 0.2], ї: [0.28, 0.9, 0.4] };
const C = { м: [0, 0, 0], б: [0, 0, 0], п: [0, 0, 0], в: [0.1, -0.2, 0.7], ф: [0.08, 0.1, 1], с: [0.12, 0.5, 1], з: [0.12, 0.5, 1], ц: [0.12, 0.4, 1], ш: [0.2, -0.6, 0.9], ж: [0.2, -0.6, 0.9], ч: [0.2, -0.5, 0.9], щ: [0.2, -0.5, 0.9], т: [0.18, 0.2, 0.6], д: [0.2, 0.2, 0.5], н: [0.2, 0.2, 0.35], л: [0.3, 0.2, 0.3], р: [0.26, 0.1, 0.45], к: [0.3, 0.1, 0.2], г: [0.34, 0.1, 0.1], ґ: [0.3, 0.1, 0.2], х: [0.32, 0.1, 0.2], й: [0.24, 0.6, 0.4] };
const REST = [0, 0, 0];
export function mouth(ph, data) {
  const env = []; for (let i = 0; i < data.length; i += 480) { let s = 0; for (let j = i; j < Math.min(i + 960, data.length); j++) s += data[j] ** 2; env.push(Math.sqrt(s / 960)); } const mx = Math.max(...env, 1e-6), loud = (t) => clamp((env[Math.floor(t * 100)] ?? 0) / mx * 1.5);
  const keys = ph.filter((q) => q.p !== '́' && q.p !== '̆' && q.p !== '̈' && q.p !== 'ь' && q.p !== "'").map((q) => ({ m: V[q.p] || C[q.p] || REST, a: q.t, b: q.t + q.d, v: !!V[q.p], lip: 'мбп'.includes(q.p), s: !V[q.p] && !C[q.p] }));
  const beats = []; { let last = -1; keys.forEach((k) => { if (!k.v) return; const l = loud((k.a + k.b) / 2); if (l > 0.62 && k.a - last > 0.34) { beats.push([k.a, l]); last = k.a; } }); }
  const raw = (t) => { let o = REST, sil = true; for (let i = 0; i < keys.length; i++) { const k = keys[i]; if (t < k.a - 0.035 || t >= k.b + 0.2) continue; if (t < k.b) { const nx = keys[i + 1], w = 0.05, u = nx ? smooth((t - (k.b - w)) / w) : 0; o = nx ? k.m.map((v, j) => lerp(v, nx.m[j], u)) : k.m; if (!k.s) o = [o[0] * (k.lip ? 1 : 0.45 + 0.65 * loud(t)), o[1], o[2]]; sil = k.s; return [o, sil]; } } return [o, sil]; };
  return (t) => { const [m, sil] = raw(t + 0.02), end = keys[keys.length - 1].b, talk = t < -0.08 || t > end + 0.1 ? 0 : smooth((t + 0.08) / 0.08) * (1 - smooth((t - end) / 0.1)); let beat = 0; for (const [a, l] of beats) { const d = t - a; if (d > -0.09 && d < 0.3) beat = Math.max(beat, l * (d < 0 ? smooth((d + 0.09) / 0.09) : 1 - smooth(d / 0.3))); } return { open: m[0] * talk, wide: m[1] * talk, teeth: m[2] * talk, talk: sil ? talk * 0.7 : talk, beat: beat * talk }; };
}
