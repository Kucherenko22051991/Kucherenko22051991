#!/usr/bin/env node
// Studio command line. `node cli.mjs help` lists the commands.
import fs from 'node:fs';
import path from 'node:path';
import { loadFilm, sizeOf, Player, canvas, ROOT } from './src/film/load.mjs';
import { mixFilm, srt } from './src/audio/mix.mjs';
import { wavBytes } from './src/audio/dsp.mjs';
import { checkFilm, checkVideo, report } from './src/qa/qa.mjs';
import { renderVideo, mux } from './src/render/render.mjs';

const [cmd = 'help', ...rest] = process.argv.slice(2), opt = {}, args = [];
for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (a.startsWith('--no-')) opt[a.slice(5)] = false; else if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); opt[k] = v ?? (rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true); } else args.push(a); }
const voice = opt.voice !== false, outDir = path.resolve(opt.out && !/\.\w+$/.test(opt.out) ? opt.out : path.join(ROOT, 'out')); const outFile = (n) => { const f = opt.out && /\.\w+$/.test(opt.out) ? path.resolve(opt.out) : path.join(outDir, n); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
const say = (...a) => console.log(...a), rel = (f) => path.relative(process.cwd(), f) || f;
const need = () => { if (!args[0]) throw new Error('Вкажіть проєкт, наприклад: node cli.mjs ' + cmd + ' puddle'); return args[0]; };
const open = async () => { const film = await loadFilm(need(), { voice }); return [film, sizeOf(film, opt)]; };
const audio = (film) => { const p = new Player(film, { W: 640, H: 360, fps: 30 }); return mixFilm(film, p); };
const saveAudio = (film, wav) => { const m = audio(film); fs.writeFileSync(wav, wavBytes([m.L, m.R])); if (film.lines.length) fs.writeFileSync(wav.replace(/\.wav$/, '.srt'), srt(film)); return m; };
let last = 0; const progress = (d, n, s) => { const now = Date.now(); if (now - last < 1500 && d < n) return; last = now; const left = (s / d) * (n - d); process.stdout.write(`${process.stdout.isTTY ? '\r' : ''}  кадр ${d}/${n}, ${(d / s).toFixed(1)} к/с, лишилось ${left < 90 ? Math.round(left) + ' с' : Math.round(left / 60) + ' хв'}   ${process.stdout.isTTY && d < n ? '' : '\n'}`); };
const qa = (film) => { const r = checkFilm(film, new Player(film, { W: 1920, H: 1080, fps: 30 })); say(`Перевірка анімації: ${r.stats.poses} поз, ${r.stats.shots} планів, ${r.stats.lines} реплік`); say(report(r)); for (const l of film.lines) if (l.sync) say(`  губи «${l.text.slice(0, 30)}»: збіг ${l.sync.corr.toFixed(2)}, зсув ${Math.round(l.sync.lag * 1000)} мс`); return r.findings.filter((f) => f.level === 'error').length; };
const qaVideo = (film, f, fps, from) => { const r = checkVideo(film, f, fps, { from }); say(`Перевірка файлу: ${r.stats.width}×${r.stats.height}, ${r.stats.frames} кадрів, ${r.stats.lufs} LUFS, пік ${r.stats.peak} дБ`); say(report(r)); return r.findings.filter((q) => q.level === 'error').length; };
async function video(film, z, { from, to, name }) {
  const out = outFile(name), wav = out.replace(/\.mp4$/, '.wav'), draft = !!opt.draft; say(`Звук…`); const m = saveAudio(film, wav); say(`  ${m.report.events.length} шумів, музика: ${m.report.cues.map((c) => c.mood).join(', ') || 'немає'}, гучність ${m.report.lufs.toFixed(1)} LUFS`);
  say(`Відео ${z.W}×${z.H}, ${z.fps} к/с…`); const r = await renderVideo(film, { ...z, out, from, to, voice, workers: +opt.workers || 0, crf: +opt.crf || (draft ? 23 : 17), x264: draft ? 'veryfast' : 'medium', onProgress: progress }); mux(r.video, wav, out, { from: from || 0, dur: to !== undefined ? to - (from || 0) : undefined });
  say(`Готово: ${rel(out)} (${(fs.statSync(out).size / 1e6).toFixed(1)} МБ). Намальовано ${r.drawn} кадрів за ${r.seconds.toFixed(0)} с, з кешу ${r.cached}.`); return out;
}
const COMMANDS = {
  async frame() { const [film, z] = await open(), t = +(args[1] ?? 0), p = new Player(film, z), c = canvas(z.W, z.H); p.draw(c.getContext('2d'), t); const f = outFile(`${film.name}-${t}s.png`); fs.writeFileSync(f, c.toBuffer('image/png')); say(rel(f)); },
  async sheet() { const [film] = await open(), z = sizeOf(film, { ...opt, size: opt.size, preset: opt.preset }), a = +(args[1] ?? 0), b = +(args[2] ?? film.dur), n = +(args[3] ?? 24), cols = +(opt.cols || (z.W > z.H ? 4 : 6)), w = Math.round((+opt.width || (z.W > z.H ? 480 : 300)) / 2) * 2, h = Math.round((w * z.H) / z.W / 2) * 2, p = new Player(film, { W: w, H: h, fps: z.fps }), o = canvas(cols * w, Math.ceil(n / cols) * h), x = o.getContext('2d'), c = canvas(w, h), q = c.getContext('2d'); for (let i = 0; i < n; i++) { const t = a + ((b - a) * (i + (args[2] ? 0 : 0.5))) / n; q.clearRect(0, 0, w, h); p.draw(q, Math.min(t, film.dur - 0.01)); x.drawImage(c, (i % cols) * w, Math.floor(i / cols) * h); x.font = '600 18px Rubik'; x.strokeStyle = '#000'; x.lineWidth = 4; x.strokeText(t.toFixed(2), (i % cols) * w + 8, Math.floor(i / cols) * h + 22); x.fillStyle = '#fff'; x.fillText(t.toFixed(2), (i % cols) * w + 8, Math.floor(i / cols) * h + 22); } const f = outFile(`${film.name}-sheet.png`); fs.writeFileSync(f, o.toBuffer('image/png')); say(rel(f)); },
  async clip() { const [film, z] = await open(), a = +(args[1] ?? 0), b = Math.min(+(args[2] ?? a + 3), film.dur); if (!opt.preset && !opt.size) { const k = 720 / Math.min(z.W, z.H); z.W = Math.round((z.W * k) / 2) * 2; z.H = Math.round((z.H * k) / 2) * 2; } await video(film, z, { from: a, to: b, name: `${film.name}-${a}-${b}.mp4` }); },
  async audio() { const [film] = await open(), f = outFile(film.name + '.wav'), m = saveAudio(film, f); say(`${rel(f)}: ${m.report.lufs.toFixed(1)} LUFS, пік ${(20 * Math.log10(m.report.peak)).toFixed(1)} дБ`); for (const e of [...m.report.events, ...m.report.cues.map((c) => ({ t: c.t, sfx: '♪ ' + c.mood }))].sort((a, b) => a.t - b.t)) say(`  ${e.t.toFixed(2).padStart(7)}  ${e.sfx}`); },
  async render() { const [film, z] = await open(); if (qa(film) && !opt.force) throw new Error('Є помилки анімації. Виправте їх або додайте --force'); const f = await video(film, z, { name: `${film.name}${opt.preset ? '-' + opt.preset : ''}.mp4` }); if (qaVideo(film, f, z.fps)) process.exitCode = 2; },
  async qa() { const [film, z] = await open(); let e = qa(film); if (args[1]) e += qaVideo(film, path.resolve(args[1]), z.fps); if (e) process.exitCode = 2; },
  async say() { const { speak } = await import('./src/audio/speech.mjs'); const [c] = speak([{ text: need(), voice: opt.voice === true || !opt.voice ? 'mykyta' : opt.voice, rate: +opt.rate || 1 }]), f = outFile('voice.wav'); fs.writeFileSync(f, wavBytes([c.data])); say(`${rel(f)} (${c.dur.toFixed(1)} с)`); },
  help() { say('Команди: frame, sheet, clip, audio, render, say'); },
};
try { if (!COMMANDS[cmd]) throw new Error(`Невідома команда "${cmd}". Є: ${Object.keys(COMMANDS).join(', ')}`); await COMMANDS[cmd](); } catch (e) { console.error('✗ ' + (process.env.DEBUG ? e.stack : e.message)); process.exitCode = 1; }
