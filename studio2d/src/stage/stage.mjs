// One scene: set, cast, props, effects and light, drawn for any time t. Pure function of t.
import { clamp, lerp, smooth, TAU, fbm, noise, inv, hash } from '../core/math.mjs';
import { makeCanvas } from '../core/surface.mjs';
import { css } from '../draw/color.mjs';
import { glow } from '../draw/brush.mjs';
import { proj } from '../character/rig.mjs';
import { CHARACTERS } from '../character/library.mjs';
import { bakeActor } from '../character/actor.mjs';
import { drawCharacter, drawHat, bodyOf } from '../character/draw.mjs';
import { frameYaw, tip } from '../character/rig.mjs';
import { buildCamera } from './camera.mjs';
import { LIGHTS, drawSky, grade } from './light.mjs';
import { ENVIRONMENTS, INDOOR } from '../env/index.mjs';
import { HORIZON, clouds } from '../env/kit.mjs';
import { PROPS } from './props.mjs';
import { FX } from '../fx/effects.mjs';
import { drawInfo } from '../info/index.mjs';

export class Stage {
  constructor(scene, { W, H, fps = 30, cast = {}, visemes = {}, dur }) {
    this.scene = scene; this.W = W; this.H = H; this.fps = fps; this.dur = dur ?? scene.dur; this.base = H / 1080; this.wind = scene.env?.wind ?? 1; this.seed = scene.seed ?? 1;
    const lib = { ...CHARACTERS, ...cast }; this.actors = {}; this.errors = [];
    const xs = {}; const others = new Proxy({}, { has: (_, k) => k in xs, get: (_, k) => xs[k] });
    for (const a of scene.actors || []) xs[a.id] = (t) => (this.actors[a.id] ? this.actors[a.id].at(t).p.x : a.x || 0);
    for (const a of scene.actors || []) { const c = lib[a.char || a.id]; if (!c) throw new Error(`Unknown character "${a.char || a.id}". Known: ${Object.keys(lib).join(', ')}`); const b = bakeActor(a, c, this.dur + 0.1, { visemes: visemes[a.id], others }); b.spec = a; if (a.lane) for (const f of b.frames) f.p.lane += a.lane; if (a.scale) b.scale = a.scale; this.actors[a.id] = b; }
    this.camera = buildCamera(scene, this.actors, this.dur, W / H);
    const L = LIGHTS[scene.env?.time || 'day']; if (!L) throw new Error(`Unknown light "${scene.env?.time}". Known: ${Object.keys(LIGHTS).join(', ')}`); this.light = { ...(INDOOR.has(scene.env?.type) ? roomLight(L) : L), ...(scene.env?.light || {}) };
    const E = ENVIRONMENTS[scene.env?.type || 'village']; if (!E) throw new Error(`Unknown environment "${scene.env?.type}". Known: ${Object.keys(ENVIRONMENTS).join(', ')}`);
    let a = 1e9, b = -1e9; for (let t = 0; t <= this.dur; t += 0.25) { const v = this.camera.at(t), w = (W / this.base / v.zoom) / 2; a = Math.min(a, v.x - w); b = Math.max(b, v.x + w); }
    this.env = E({ range: [Math.floor(a / 100) * 100 - 200, Math.ceil(b / 100) * 100 + 200], lit: this.light.lit, seed: this.seed, ...scene.env });
    if (this.env.clouds) this.env.layers.unshift({ d: 60, name: 'clouds', items: clouds(-1500, 1500, { seed: this.seed, color: this.light.cloud[0], shade: this.light.cloud[1], ...this.env.clouds }), nohaze: true });
    this.cache = new Map(); this.bytes = 0;
    this.props = (scene.props || []).map((p, i) => { const P = PROPS[p.type]; if (!P) throw new Error(`Unknown prop "${p.type}". Known: ${Object.keys(PROPS).join(', ')}`); return { lane: 0, ...p, P, i }; });
    this.puddles = this.props.filter((p) => p.type === 'puddle');
    this.events = []; for (const id in this.actors) for (const e of this.actors[id].sched.events) this.events.push({ ...e, id }); this.events.push(...(scene.events || [])); this.events.sort((p, q) => p.t - q.t);
    this.fx = (scene.fx || []).map((f, i) => { if (!FX[f.type]) throw new Error(`Unknown effect "${f.type}". Known: ${Object.keys(FX).join(', ')}`); return { seed: i + 1, ...f }; }).concat(this.autoFx());
  }
  // Effects that follow from the action itself: dust under feet, splashes in water, drips afterwards
  autoFx() {
    const o = []; const wetGround = (x) => this.puddles.find((p) => Math.abs(x - p.x) < p.rx * 0.9);
    this.events.forEach((e, i) => { const w = e.x !== undefined && wetGround(e.x); if (e.type === 'step' && !this.env.indoor) { if (w) o.push({ type: 'splash', t: e.t, x: e.x, y: 0, size: 0.24, seed: i }); else if (this.env.surface === 'dirt' && e.gait !== 'sneak') o.push({ type: 'dust', t: e.t, x: e.x - 8, y: 2, size: e.gait === 'run' ? 0.8 : 0.34, seed: i }); } if (e.type === 'splash') o.push({ type: 'splash', t: e.t, x: this.actors[e.id].at(e.t + 0.02).p.x, y: 0, size: 1.5, seed: i }); if (e.type === 'thud' || e.type === 'land') o.push(w ? { type: 'splash', t: e.t, x: e.x, y: 0, size: 0.8, seed: i } : { type: 'dust', t: e.t, x: e.x, y: 2, size: 1, seed: i }); if (e.type === 'squelch') o.push({ type: 'splash', t: e.t, x: (e.x ?? 0) + 6, y: 0, size: 0.3, seed: i }); });
    return o;
  }
  view(t) { const c = this.camera.at(t), { W, H, base } = this; return { ...c, W, H, S: (d) => base * c.zoom * (d / (d - c.dolly)), }; }
  // world -> screen for a point on depth plane d (used by effects, info labels, QA)
  toScreen(t, x, y, d = 1) { const v = this.view(t), s = v.S(d), X = (x - v.x / d) * s, Y = (y - HORIZON * 0 - (HORIZON + (v.y - HORIZON) / d) + 0) * s, c = Math.cos(v.rot), n = Math.sin(v.rot); return [v.W / 2 + X * c - Y * n, v.H / 2 + X * n + Y * c]; }
  layerTransform(ctx, v, d, W = v.W, H = v.H, q = 1) { const s = v.S(d) * q; ctx.translate(W / 2, H / 2); if (v.rot) ctx.rotate(v.rot); ctx.scale(s, s); ctx.translate(-v.x / d, -(HORIZON + (v.y - HORIZON) / d)); }
  bounds(v, d) { const s = v.S(d), m = 1 + Math.abs(v.rot) * 1.6, w = (v.W / 2 / s) * m, h = (v.H / 2 / s) * m, cx = v.x / d, cy = HORIZON + (v.y - HORIZON) / d; return [cx - w, cy - h, cx + w, cy + h]; }
  // Region and scale a layer needs during one shot, so its painting is made once per shot
  shotNeeds(li, shot) {
    const key = li + ':' + shot; this._needs ||= new Map(); if (this._needs.has(key)) return this._needs.get(key);
    const s = this.camera.shots[shot], d = this.env.layers[li].d, r = [1e9, 1e9, -1e9, -1e9]; let sc = 0; for (let i = 0; i <= 24; i++) { const v = this.view(lerp(s.t, Math.min(s.end, this.dur) - 1e-4, i / 24)), b = this.bounds(v, d); r[0] = Math.min(r[0], b[0]); r[1] = Math.min(r[1], b[1]); r[2] = Math.max(r[2], b[2]); r[3] = Math.max(r[3], b[3]); sc = Math.max(sc, v.S(d)); }
    const px = 30 / sc; const o = { r: [r[0] - px, r[1] - px, r[2] + px, r[3] + px], sc }; this._needs.set(key, o); return o;
  }
  keep(key, make) { let c = this.cache.get(key); if (c) { this.cache.delete(key); this.cache.set(key, c); return c; } c = make(); c.bytes = c.cv.width * c.cv.height * 4; this.bytes += c.bytes; this.cache.set(key, c); const cap = this.memory || 700e6; for (const [k, q] of this.cache) { if (this.bytes <= cap || k === key) break; this.bytes -= q.bytes; this.cache.delete(k); } return c; }
  hazeFill(c, w, h, layer) { const L = this.light, d = layer.d; if (layer.nohaze || d <= 1) return; const a = L.haze[1] * Math.pow(1 - 1 / d, 1.35); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = css(L.haze[0], a); c.fillRect(0, 0, w, h); c.restore(); }
  staticBitmap(li, v) {
    const layer = this.env.layers[li], { r, sc } = this.shotNeeds(li, v.shot), items = layer.items.filter((q) => q.kind === 'still' && hit(q.box, r)); if (!items.length) return null;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of items) { x0 = Math.min(x0, q.box[0]); y0 = Math.min(y0, q.box[1]); x1 = Math.max(x1, q.box[2]); y1 = Math.max(y1, q.box[3]); } x0 = Math.max(x0 - 8, r[0]); y0 = Math.max(y0 - 8, r[1]); x1 = Math.min(x1 + 8, r[2]); y1 = Math.min(y1 + 8, r[3]);
    const s = Math.min(sc, 9000 / (x1 - x0)); return this.keep(`L${li}:${v.shot}`, () => { const cv = makeCanvas((x1 - x0) * s, (y1 - y0) * s), c = cv.getContext('2d'); c.scale(s, s); c.translate(-x0, -y0); for (const q of items) { c.save(); q.draw(c); c.restore(); } this.hazeFill(c, cv.width, cv.height, layer); return { cv, x0, y0, w: cv.width / s, h: cv.height / s }; });
  }
  sprite(li, i, q, v) { const sc = this.shotNeeds(li, v.shot).sc, b = q.box, s = 2 ** (Math.ceil(Math.log2(sc) * 2) / 2); return this.keep(`S${li}:${i}:${s.toFixed(3)}`, () => { const cv = makeCanvas((b[2] - b[0]) * s, (b[3] - b[1]) * s), c = cv.getContext('2d'); c.scale(s, s); c.translate(-b[0], -b[1]); c.save(); q.draw(c); c.restore(); this.hazeFill(c, cv.width, cv.height, this.env.layers[li]); return { cv, s }; }); }
  drawLayer(ctx, li, v, t) {
    const layer = this.env.layers[li], b = this.bounds(v, layer.d), st = this.staticBitmap(li, v); if (st) ctx.drawImage(st.cv, st.x0, st.y0, st.w, st.h);
    layer.items.forEach((q, i) => {
      if (q.kind === 'still') return;
      if (q.kind === 'drift') { const [a, z] = q.wrap, w = z - a + 600, x = ((((q.x + q.speed * t * (0.4 + 0.6 * this.wind) - a + 300) % w) + w) % w) + a - 300; if (!hit([x + q.box[0], q.y + q.box[1], x + q.box[2], q.y + q.box[3]], b)) return; const s = this.sprite(li, i, q, v); ctx.drawImage(s.cv, x + q.box[0], q.y + q.box[1], s.cv.width / s.s, s.cv.height / s.s); return; }
      if (q.kind === 'live') { if (!hit(q.box, b)) return; ctx.save(); q.draw(ctx, t, this); ctx.restore(); return; }
      if (!hit([q.x + q.box[0] - 30, q.y + q.box[1], q.x + q.box[2] + 30, q.y + q.box[3]], b)) return;
      const s = this.sprite(li, i, q, v), g = (0.55 * Math.sin(t * 1.25 + q.phase * 6) + 0.3 * Math.sin(t * 2.9 + q.phase * 17) + 0.9 * fbm(t * 0.35 - q.phase, 'gust')) * q.amp * this.wind;
      ctx.save(); ctx.translate(q.x, q.y); ctx.transform(1, 0, -g, 1, 0, 0); ctx.drawImage(s.cv, q.box[0], q.box[1], s.cv.width / s.s, s.cv.height / s.s); ctx.restore();
    });
  }
  hatState(A, t) { const h = A.spec.hat; if (!A.char.hat || !h) return { on: true }; if (t < h.off || (h.on !== undefined && t >= h.on)) return { on: true }; const J0 = A.joints(h.off), p0 = J0.head, end = h.on !== undefined ? A.joints(h.on).head : [h.to?.[0] ?? p0[0] + 200, h.to?.[1] ?? 0, 10], T = (h.on ?? h.off + (h.dur ?? 1.4)) - h.off, k = clamp((t - h.off) / T), ap = h.apex ?? 620; const x = lerp(p0[0], end[0], smooth(k * 1.15)), H = lerp(p0[2], end[2], k) + 4 * k * (1 - k) * ap; return { on: false, o: [x, lerp(p0[1], end[1], k), H], fr: tip(frameYaw(lerp(A.at(h.off).p.yaw, A.at(h.on ?? h.off).p.yaw, k) + k * TAU * (h.spin ?? 1)), Math.sin(k * Math.PI * 3) * 0.7 * (1 - k), Math.sin(k * 9) * 0.5 * (1 - k)) }; }
  drawActor(ctx, A, t, { reflection = false } = {}) {
    const { p, sec } = A.at(t), hs = this.hatState(A, t), wetT = A.spec.wetFrom ?? 1e9, mud = A.spec.mud ?? 0, wet = clamp((t - wetT) / 0.15), J = A.joints(t);
    let s2 = sec; const h = A.spec.hat; if (h?.on !== undefined && t >= h.on) { const d = t - h.on; s2 = { ...sec, hat: [sec.hat[0] + 9 * Math.exp(-d * 7) * Math.sin(d * 30), sec.hat[1] + 13 * Math.exp(-d * 9) * Math.abs(Math.cos(d * 22))] }; }
    ctx.save(); if (A.scale) { ctx.translate(p.x, 0); ctx.scale(A.scale, A.scale); ctx.translate(-p.x, 0); }
    drawCharacter(ctx, A.char, p, { J, sec: s2, t, hatOn: hs.on, wet, mud: mud * wet, face: 1 - clamp((t - (A.spec.wiped ?? 1e9)) / 0.3) }); if (!hs.on) drawHat(ctx, A.char.hat, hs.o, hs.fr, A.B.headR); ctx.restore();
  }
  shadow(ctx, A, t) { const { p } = A.at(t), J = A.joints(t), L = this.light.shadow, up = clamp(p.lift / 160), a = L.a * (1 - 0.6 * up), y = p.lane * 0.2 + 3; const lx = Math.min(J.lank[0], J.rank[0], J.root[0]), rx = Math.max(J.lank[0], J.rank[0], J.root[0]), w = (rx - lx) / 2 + 36; ctx.save(); ctx.fillStyle = css('#3a2140', a * 0.55); ctx.beginPath(); ctx.ellipse((lx + rx) / 2, y, w, 13, 0, 0, TAU); ctx.fill(); if (L.dx) { ctx.translate((lx + rx) / 2, y); ctx.transform(1, 0, -L.dx * 1.6, 1, 0, 0); const h = (J.head[2] + 40) * 0.2; ctx.fillStyle = css('#3a2140', a * 0.42); ctx.beginPath(); ctx.ellipse(0, -h * 0.5, w * 0.85, h * 0.62, 0, 0, TAU); ctx.fill(); } ctx.restore(); }
  drawCast(ctx, t) {
    const list = []; for (const p of this.props) list.push({ z: p.P.under ? -1e4 + p.lane : p.lane, f: () => { ctx.save(); p.P.draw(ctx, t, p, this); ctx.restore(); } });
    for (const id in this.actors) { const A = this.actors[id], from = A.spec.from ?? -1, to = A.spec.until ?? 1e9; if (t < from || t > to) continue; const ln = A.at(t).p.lane; list.push({ z: -5e3 + ln, f: () => this.shadow(ctx, A, t) }); list.push({ z: ln, f: () => this.drawActor(ctx, A, t) }); }
    list.sort((a, b) => a.z - b.z).forEach((q) => q.f()); for (const p of this.props) if (p.P.over) { ctx.save(); p.P.over(ctx, t, p, this); ctx.restore(); }
  }
  draw(ctx, t, { info = true, clean = false } = {}) {
    const { W, H, base } = this, v = this.view(t), hy = this.toScreen(t, v.x, HORIZON, 1e6)[1]; ctx.save(); drawSky(ctx, W, H, this.light, hy, t, base, v.x);
    const screen = ctx, split = this.light.lit && !clean; this.env.layers.forEach((layer, li) => {
      if (layer.wall) for (const f of this.fx) if (WEATHER.has(f.type)) { const tau = t - (f.t ?? 0); if (tau < 0 || tau > (f.dur ?? FX[f.type].dur ?? 1e9)) continue; ctx.save(); FX[f.type].draw(ctx, tau, f, this, t, v); ctx.restore(); } // weather stays outside the window
      if (split && layer.actors) { // night: colour the set first, light its windows, then lay the cast in front of the glow
        multiply(ctx, W, H, this.light.mul); this.lamps(ctx, v, t, (d) => d > 1); if (!this.front) { this.front = makeCanvas(W, H); this.tint = makeCanvas(W, H); } ctx = this.front.getContext('2d'); ctx.clearRect(0, 0, W, H);
      }
      const blur = ((layer.blur || 0) + v.aperture * Math.abs(1 / layer.d - 1 / v.focus) * 2.2) * base;
      const paint = (c, w, h, q) => { c.save(); this.layerTransform(c, v, layer.d, w, h, q); this.drawLayer(c, li, v, t); if (layer.actors) { this.drawCast(c, t); this.worldFx(c, t, v); } c.restore(); };
      if (blur > 0.7) { const q = 0.5, w = W * q, h = H * q; if (!this.tmp || this.tmp.width !== Math.ceil(w)) { this.tmp = makeCanvas(w, h); } const c = this.tmp.getContext('2d'); c.clearRect(0, 0, w, h); paint(c, w, h, q); ctx.save(); ctx.filter = `blur(${(blur).toFixed(2)}px)`; ctx.imageSmoothingEnabled = true; ctx.drawImage(this.tmp, 0, 0, W, H); ctx.restore(); }
      else paint(ctx, W, H, 1);
    });
    if (ctx !== screen) { const c = this.tint.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(this.front, 0, 0); multiply(c, W, H, this.light.mul); c.save(); c.globalCompositeOperation = 'destination-in'; c.drawImage(this.front, 0, 0); c.restore(); ctx = screen; ctx.drawImage(this.tint, 0, 0); }
    for (const f of this.fx) { const F = FX[f.type]; if (F.space !== 'screen' || (this.env.indoor && WEATHER.has(f.type))) continue; const tau = t - (f.t ?? 0); if (tau < 0 || tau > (f.dur ?? F.dur ?? 1e9)) continue; ctx.save(); F.draw(ctx, tau, f, this, t, v); ctx.restore(); }
    if (!clean) grade(ctx, W, H, split ? { ...this.light, mul: ['#ffffff', 1] } : this.light, t, { makeCanvas, hy });
    for (const f of this.fx) { const F = FX[f.type]; if (!F.glow) continue; const tau = t - (f.t ?? 0); if (tau < 0 || tau > (f.dur ?? F.dur ?? 1e9)) continue; ctx.save(); this.layerTransform(ctx, v, f.d ?? 1); F.glow(ctx, tau, f, this, t); ctx.restore(); }
    if (this.light.lit) this.lamps(ctx, v, t, (d) => d <= 1);
    if (info && this.scene.info) for (const q of this.scene.info) drawInfo(ctx, t, q, this);
    ctx.restore();
  }
  lamps(ctx, v, t, when) { for (const l of this.env.lamps || []) { if (!when(l.d)) continue; const c = l.c || '#ffc56a', a = (l.a ?? 0.7) * (0.94 + 0.06 * noise(t * 6, l.x)); ctx.save(); this.layerTransform(ctx, v, l.d); ctx.globalCompositeOperation = 'screen'; if (l.w) { ctx.fillStyle = css(c, a); ctx.fillRect(l.x - l.w / 2, l.y - l.h / 2, l.w, l.h); glow(ctx, l.x, l.y, l.w * 1.7, c, a * 0.42); } else glow(ctx, l.x, l.y, l.r, c, a); ctx.restore(); } }
  worldFx(ctx, t, v) { for (const f of this.fx) { const F = FX[f.type]; if (F.space === 'screen' || (f.d && f.d !== 1)) continue; const tau = t - (f.t ?? 0); if (tau < 0 || tau > (f.dur ?? F.dur ?? 1e9)) continue; ctx.save(); F.draw(ctx, tau, f, this, t, v); ctx.restore(); } }
}
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

const WEATHER = new Set(['rain', 'snow', 'fog', 'lightning', 'rays']);
// Inside a room the sky outside keeps the hour, while the walls take daylight or lamplight
const roomLight = (L) => ({ ...(L.lit ? LIGHTS.lamp : LIGHTS.room), sky: L.sky, cloud: L.cloud, sun: L.sun && { ...L.sun, glow: L.sun.glow * 0.5 }, stars: L.stars, rays: 0 });
function multiply(ctx, W, H, [c, a]) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = css(c, a); ctx.fillRect(0, 0, W, H); ctx.restore(); }
