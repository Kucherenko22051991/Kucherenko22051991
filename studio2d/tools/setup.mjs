// One-time setup of the free offline Ukrainian voice (Piper). Everything stays inside this folder:
//   .venv/    Python environment with piper-tts      voices/   the voice model, patched to report phoneme timings
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), win = process.platform === 'win32';
const VENV = path.join(ROOT, '.venv'), PY = path.join(VENV, win ? 'Scripts/python.exe' : 'bin/python'), VOICES = path.join(ROOT, 'voices');
const NAME = 'uk_UA-ukrainian_tts-medium', BASE = `https://huggingface.co/rhasspy/piper-voices/resolve/main/uk/uk_UA/ukrainian_tts/medium/${NAME}`;
const SHA = '7920419ac5f6fd8b6450520f24b52ed5a319cb53dd018fbcd71c9e079cbac84f';
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit', cwd: ROOT });
const say = (s) => console.log('• ' + s);

try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); say('FFmpeg знайдено'); } catch { console.error('✗ Немає FFmpeg. Встановіть: https://ffmpeg.org/download.html (Windows: winget install ffmpeg)'); process.exitCode = 1; }
if (!fs.existsSync(PY)) { say('Створюю середовище Python (.venv)'); let ok = false; for (const p of win ? ['py', 'python'] : ['python3', 'python']) { try { run(p, ['-m', 'venv', VENV]); ok = true; break; } catch { /* next name */ } } if (!ok) { console.error('✗ Потрібен Python 3.10+: https://www.python.org/downloads/'); process.exit(1); } }
try { execFileSync(PY, ['-c', 'import piper_tts, onnx'], { stdio: 'ignore' }); } catch { say('Встановлюю piper-tts'); run(PY, ['-m', 'pip', 'install', '-q', 'piper-tts==1.9.2', 'onnx']); }
fs.mkdirSync(VOICES, { recursive: true });
const get = (url, to) => { if (fs.existsSync(to)) return; say('Завантажую ' + path.basename(to)); run('curl', ['-fL', '--retry', '3', '-o', to + '.part', url]); fs.renameSync(to + '.part', to); };
const raw = path.join(VOICES, NAME + '.raw.onnx'), out = path.join(VOICES, NAME + '.onnx');
if (!fs.existsSync(out)) {
  get(BASE + '.onnx', raw);
  if (createHash('sha256').update(fs.readFileSync(raw)).digest('hex') !== SHA) { fs.rmSync(raw); console.error('✗ Файл голосу пошкоджений або змінений, спробуйте ще раз'); process.exit(1); }
  say('Готую модель до синхронізації губ'); run(PY, ['-m', 'piper_tts.patch_voice_with_alignment', raw, '--output', out]); fs.rmSync(raw);
}
get(BASE + '.onnx.json', out + '.json');
say('Голос готовий. Перевірка: node cli.mjs say "Привіт! Це студія."');
