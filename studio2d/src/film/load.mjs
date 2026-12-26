// Node side of a film: reads the project file, prepares fonts and canvas, makes (cached) speech.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setCanvasFactory } from '../core/surface.mjs';
import { assemble, linesOf, Player, FORMATS } from './film.mjs';
import { speak, voiceReady } from '../audio/speech.mjs';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
setCanvasFactory((w, h) => createCanvas(w, h));
for (const [f, n] of [['Pangolin-Regular.ttf', 'Pangolin'], ['Rubik.ttf', 'Rubik']]) if (!GlobalFonts.has(n)) GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts', f), n);

// A project is a folder with film.mjs or film.json, or such a file itself
export async function loadFilm(p, { voice = true } = {}) {
  let f = path.resolve(p); if (!fs.existsSync(f)) f = path.join(ROOT, 'projects', p); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = ['film.mjs', 'film.json'].map((n) => path.join(f, n)).find((q) => fs.existsSync(q)) || path.join(f, 'film.mjs');
  if (!fs.existsSync(f)) throw new Error(`Не знайдено фільм: ${p}`); const src = f.endsWith('.json') ? JSON.parse(fs.readFileSync(f, 'utf8')) : (await import(pathToFileURL(f).href + `?v=${fs.statSync(f).mtimeMs}`)).default;
  const lines = linesOf(src), use = voice && lines.length > 0; if (use && !voiceReady()) throw new Error('У фільмі є репліки, а голос не встановлено. Запустіть: node tools/setup.mjs (або додайте --no-voice)');
  const film = assemble(src, use ? speak(lines) : []); film.file = f; film.name = path.basename(f).startsWith('film.') ? path.basename(path.dirname(f)) : path.basename(f).replace(/\.\w+$/, ''); return film;
}
export function sizeOf(film, { size, preset, fps } = {}) {
  let [W, H] = FORMATS[film.format?.preset || '1080p']; if (film.format?.w) [W, H] = [film.format.w, film.format.h]; if (preset) { if (!FORMATS[preset]) throw new Error(`Невідомий формат "${preset}". Є: ${Object.keys(FORMATS).join(', ')}`); [W, H] = FORMATS[preset]; } if (size) { const m = /^(\d+)x(\d+)$/.exec(size); if (!m) throw new Error('Розмір пишіть так: 1920x1080'); [W, H] = [+m[1], +m[2]]; } if (W % 2 || H % 2) throw new Error('Ширина й висота мають бути парними');
  const F = +(fps || film.format?.fps || 30); if (![24, 25, 30, 50, 60].includes(F)) throw new Error('Частота кадрів: 24, 25, 30, 50 або 60'); return { W, H, fps: F };
}
export const canvas = (w, h) => createCanvas(w, h);
let engine; // hash of all drawing code: a change in the engine invalidates cached video, a change in one scene only that scene
export function engineHash() { if (engine) return engine; const h = createHash('sha1'), walk = (d) => { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(mjs|json)$/.test(f)) h.update(f).update(fs.readFileSync(p)); } }; for (const d of ['core', 'draw', 'character', 'env', 'stage', 'fx', 'info']) walk(path.join(ROOT, 'src', d)); h.update(fs.readFileSync(path.join(ROOT, 'src/film/film.mjs'))); return (engine = h.digest('hex')); }
export { Player, loadImage, createHash };
