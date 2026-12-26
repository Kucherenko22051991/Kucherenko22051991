import { parentPort, workerData } from 'node:worker_threads';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { loadFilm, Player, canvas } from '../film/load.mjs';
const { file, W, H, fps, memory, voice, crf, x264 } = workerData;
const film = await loadFilm(file, { voice }), player = new Player(film, { W, H, fps, memory }), cv = canvas(W, H), ctx = cv.getContext('2d');
parentPort.on('message', async (job) => {
  try {
    const tmp = job.out + '.part.mp4', ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', x264, '-crf', String(crf), '-threads', '2', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-x264-params', `keyint=${fps * 2}:open-gop=0`, '-video_track_timescale', String(fps * 512), tmp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', (d) => (err += d)); ff.stdin.on('error', () => {}); const done = new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error('ffmpeg: ' + err)) : r())));
    for (let f = job.a; f < job.b; f++) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.clearRect(0, 0, W, H); player.draw(ctx, f / fps); if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise((r) => ff.stdin.once('drain', r)); parentPort.postMessage({ frame: f }); }
    ff.stdin.end(); await done; fs.renameSync(tmp, job.out); parentPort.postMessage({ done: job.id });
  } catch (e) { parentPort.postMessage({ error: e.stack || String(e), id: job.id }); }
});
parentPort.postMessage({ ready: true });
