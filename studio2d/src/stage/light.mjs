// Light presets: sky, sun, haze by distance, grade, and shadow direction. One preset recolours a whole set.
import { TAU, clamp, lerp, h01 } from '../core/math.mjs';
import { css, mix, lighter } from '../draw/color.mjs';
import { glow, vgrad } from '../draw/brush.mjs';

export const LIGHTS = {
  day: { sky: ['#58aee0', '#93d0ec', '#cdeaf0', '#fbf2d2'], sun: { x: 0.8, y: 0.13, r: 46, c: '#fff6cf', glow: 460 }, haze: ['#cfe6e6', 0.46], mul: ['#fffaf0', 1], soft: ['#ffd98f', 0.16], shadow: { dx: -0.5, a: 0.34 }, cloud: ['#fffdf6', '#c4dbea'], vig: 0.2, rays: 0.1 },
  golden: { sky: ['#6e9fc4', '#b8cdc4', '#f6d79a', '#fbc27a'], sun: { x: 0.76, y: 0.24, r: 58, c: '#fff0b8', glow: 760 }, haze: ['#f3d6a2', 0.56], mul: ['#ffeccb', 1], soft: ['#ffb45e', 0.24], shadow: { dx: -1.05, a: 0.36 }, cloud: ['#fff1d6', '#e3b69a'], vig: 0.32, rays: 0.2 },
  dawn: { sky: ['#8fa9cf', '#d3c0d0', '#f7cfb4', '#fbe0ae'], sun: { x: 0.22, y: 0.36, r: 52, c: '#fff3cf', glow: 640 }, haze: ['#ecd2cc', 0.66], mul: ['#fbe6e2', 1], soft: ['#ffc09a', 0.2], shadow: { dx: 1.1, a: 0.28 }, cloud: ['#fff0e6', '#d7b2be'], vig: 0.28, rays: 0.16 },
  dusk: { sky: ['#4b4f86', '#9a6a94', '#e58c78', '#f7be7a'], sun: { x: 0.26, y: 0.42, r: 60, c: '#ffe2a0', glow: 720 }, haze: ['#c98f94', 0.6], mul: ['#eebfb4', 1], soft: ['#ff9a6a', 0.22], shadow: { dx: 1.3, a: 0.34 }, cloud: ['#f6b9a0', '#8a6a92'], vig: 0.42, rays: 0.12, lit: true },
  night: { sky: ['#121b3c', '#1f2e5c', '#34497a', '#55698f'], sun: { x: 0.74, y: 0.18, r: 44, c: '#f4f1da', glow: 420, moon: true }, haze: ['#3b4e7c', 0.62], mul: ['#6f86c0', 1], soft: ['#3f5fae', 0.2], shadow: { dx: 0.6, a: 0.4 }, cloud: ['#5a6c98', '#34446e'], vig: 0.55, rays: 0, lit: true, stars: true },
  overcast: { sky: ['#8d9da8', '#aab6bb', '#c6cbc8', '#d9d8cd'], sun: null, haze: ['#bcc5c4', 0.62], mul: ['#dfe4e4', 1], soft: ['#9fb0b8', 0.16], shadow: { dx: 0, a: 0.22 }, cloud: ['#dfe2df', '#a3adb2'], vig: 0.34, rays: 0 },
  storm: { sky: ['#4c5766', '#67727d', '#868f93', '#a3a69f'], sun: null, haze: ['#7f8a90', 0.66], mul: ['#aeb9c4', 1], soft: ['#6f8496', 0.2], shadow: { dx: 0, a: 0.2 }, cloud: ['#8d979d', '#5a6570'], vig: 0.5, rays: 0, lit: true },
  room: { sky: ['#bcd6df', '#dbe8e2', '#eee9d4', '#f4e6c8'], sun: null, haze: ['#f0dcc0', 0.1], mul: ['#fff0dc', 1], soft: ['#ffcf90', 0.18], shadow: { dx: 0.5, a: 0.3 }, cloud: ['#ffffff', '#d5dde2'], vig: 0.34, rays: 0.12 },
  lamp: { sky: ['#1c2748', '#2c3a62', '#46557e', '#6a7394'], sun: null, haze: ['#6a4a48', 0.12], mul: ['#e9b98c', 1], soft: ['#ff9c4e', 0.22], shadow: { dx: 0.3, a: 0.42 }, cloud: ['#5a6c98', '#34446e'], vig: 0.6, rays: 0, lit: true },
};

export function drawSky(ctx, W, H, L, hy, t, base, cx) {
  ctx.fillStyle = vgrad(ctx, Math.min(-10, hy - 860 * base), Math.max(10, hy), L.sky); ctx.fillRect(0, 0, W, H);
  if (L.stars) for (let i = 0; i < 170; i++) { const x = h01(i, 1) * W, y = h01(i, 2) * hy * 0.95, a = 0.4 + 0.5 * h01(i, 3) + 0.2 * Math.sin(t * 2 + i); ctx.fillStyle = css('#fff8e0', clamp(a)); ctx.beginPath(); ctx.arc(x, y, (0.7 + 1.5 * h01(i, 4) ** 3) * base, 0, TAU); ctx.fill(); }
  if (L.sun) { const s = L.sun, x = s.x * W - cx * base * 0.012, y = lerp(hy - 860 * base, hy, s.y + 0.08); ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, x, y, s.glow * base, s.c, s.moon ? 0.3 : 0.75); ctx.restore(); ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(x, y, s.r * base, 0, TAU); ctx.fill(); if (s.moon) { ctx.fillStyle = css('#c9cbc0', 0.5); for (const [a, b, r] of [[-12, -8, 9], [13, 9, 12], [-3, 18, 6], [16, -14, 5]]) { ctx.beginPath(); ctx.arc(x + a * base, y + b * base, r * base, 0, TAU); ctx.fill(); } } }
}
// Final colour: multiply tint, warm soft light, sun beams, vignette and a still paper grain
let grainTile = null;
export function grade(ctx, W, H, L, t, { makeCanvas, hy, vig = 1 }) {
  ctx.save();
  if (L.mul[0] !== '#ffffff') { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = css(L.mul[0], L.mul[1]); ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = vgrad(ctx, 0, H, [[0, L.sky[0], L.soft[1]], [0.6, L.soft[0], L.soft[1]], [1, '#5a3a4a', L.soft[1] * 1.2]]); ctx.fillRect(0, 0, W, H);
  if (L.rays && L.sun) { const x = L.sun.x * W, y = -0.1 * H; ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { const a = Math.PI * (0.5 + (0.5 - L.sun.x) * 0.9) + (i - 2.5) * 0.17 + 0.02 * Math.sin(t * 0.25 + i), w = 0.025 + 0.022 * h01(i), k = L.rays * (0.45 + 0.3 * Math.sin(t * 0.35 + i * 2)), R = Math.hypot(W, H) * 1.1, g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, css(L.sun.c, k)); g.addColorStop(1, css(L.sun.c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - w) * R, y + Math.sin(a - w) * R); ctx.lineTo(x + Math.cos(a + w) * R, y + Math.sin(a + w) * R); ctx.fill(); } }
  ctx.globalCompositeOperation = 'multiply'; const g = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.42, W / 2, H * 0.5, Math.hypot(W, H) * 0.6); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, css(mix('#ffffff', '#3b2440', L.vig * vig))); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!grainTile) { grainTile = makeCanvas(256, 256); const c = grainTile.getContext('2d'), im = c.createImageData(256, 256); for (let i = 0; i < 65536; i++) { let a = Math.imul(i ^ 0x5bd1, 0x9e3779b1); a ^= a >>> 15; a = Math.imul(a, 0x85ebca6b); a ^= a >>> 13; const v = 236 + ((a >>> 0) % 20); im.data.set([v, v, v, 255], i * 4); } c.putImageData(im, 0, 0); }
  ctx.globalAlpha = 0.55; ctx.fillStyle = ctx.createPattern(grainTile, 'repeat'); ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
