// What is seen through the windows of a room: a light version of the outdoor sets on far planes.
import { h01 } from '../core/math.mjs';
import * as K from './kit.mjs';
import * as B from './build.mjs';
const { still, sway, groundAt, local, ground, ridge } = K;
const rows = (x0, x1, d, step, f) => { const o = []; for (let i = Math.floor((x0 / d - 900) / step); i * step < x1 / d + 900; i++) o.push(f(i * step, i)); return o.flat(); };
export function village(x0, x1, { lit, season } = {}) {
  const S = B.season(season), a = x0 / 8 - 1500, b = x1 / 8 + 1500, y8 = groundAt(8), y3 = groundAt(3.2);
  return [{ d: 8, name: 'fields', items: [ridge(a, b, y8 + 4, 70, S.ground('#9db3a0'), { seed: 3, bumpy: 14, line: 1 }), ground(a, b, y8 + 12, 200, [S.ground('#d9bd5a'), S.ground('#a9b45c')], { seed: 4 })] },
    { d: 3.2, name: 'garden', items: [ground(x0 / 3.2 - 1500, x1 / 3.2 + 1500, y3, 400, [S.ground('#96ad58'), S.ground('#87a24e')], { seed: 6 }), ...rows(x0, x1, 3.2, 260, (x, i) => { const h = 250 + 90 * h01(i); return i % 4 === 1 ? still([x - 170, y3 - 240, x + 170, y3 + 30], (c) => local(c, x, y3 + 26, 0.36, (z) => K.khata(z, { seed: i, lit }))) : sway(x, y3 + 20, [-h * 0.6, -h * 1.06, h * 0.6, 8], (c) => K.tree(c, { h, seed: i, color: S.leaf('#7f9f4e', i), fruit: i % 3 || S.snow ? undefined : '#c8402f' }), { amp: 0.014 }); })] }];
}
export function city(x0, x1, { lit, season } = {}) {
  const S = B.season(season), y9 = groundAt(9), y4 = groundAt(4), cols = ['#e6b877', '#d98f78', '#9db98f', '#e9d3a2', '#8fb0bd'];
  return [{ d: 9, name: 'skyline', items: rows(x0, x1, 9, 84, (x, i) => { const h = 130 + 260 * h01(i); return still([x - 60, y9 - h - 60, x + 60, y9 + 40], (c) => local(c, x, y9 + 24, 1, (q) => B.tower(q, { w: 58 + 30 * h01(i, 2), h, seed: i, lit, color: i % 2 ? '#a9bcc8' : '#b9b3c0' }))); }) },
    { d: 4, name: 'houses', items: [ground(x0 / 4 - 1500, x1 / 4 + 1500, y4, 500, [S.ground('#a9b87a'), S.ground('#97a86a')], { seed: 4 }), ...rows(x0, x1, 4, 230, (x, i) => (i % 3 === 0 ? sway(x, y4 + 24, [-150, -290, 150, 8], (c) => K.tree(c, { h: 270, seed: i + 50, color: S.leaf('#7fa04e', i) }), { amp: 0.013 }) : still([x - 140, y4 - 420, x + 140, y4 + 30], (c) => local(c, x, y4 + 22, 0.42, (q) => B.townhouse(q, { w: 500, floors: 3 + (i & 1), seed: i + 60, color: cols[((i % 5) + 5) % 5], lit, snow: S.snow })))))] }];
}
