// Skeleton. World axes: X = screen right, D = toward the viewer, H = up. The body is solved in 3-D and
// projected with a slight downward camera tilt, so turns, foreshortening and overlap are real, not mirrored art.
import { v3, ik, lerp, clamp } from '../core/math.mjs';

export const TILT = 0.2;
const CP = Math.cos(TILT), SP = Math.sin(TILT);
export const proj = (p) => [p[0], -p[2] * CP + p[1] * SP];
export const depth = (p) => p[1] * CP + p[2] * SP;

export const frameYaw = (y) => ({ F: [Math.sin(y), Math.cos(y), 0], S: [Math.cos(y), -Math.sin(y), 0], U: [0, 0, 1] });
// lean > 0 tips the up axis toward F; roll > 0 tips it toward S (character's left)
export function tip({ F, S, U }, lean, roll = 0) {
  const c = Math.cos(lean), s = Math.sin(lean);
  const F1 = v3.sub(v3.mul(F, c), v3.mul(U, s)), U1 = v3.add(v3.mul(U, c), v3.mul(F, s));
  const cr = Math.cos(roll), sr = Math.sin(roll);
  return { F: F1, S: v3.sub(v3.mul(S, cr), v3.mul(U1, sr)), U: v3.add(v3.mul(U1, cr), v3.mul(S, sr)) };
}
export function twist({ F, S, U }, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return { F: v3.add(v3.mul(F, c), v3.mul(S, s)), S: v3.sub(v3.mul(S, c), v3.mul(F, s)), U };
}
export const at = (o, fr, f, s, u) => [0, 1, 2].map((i) => o[i] + fr.F[i] * f + fr.S[i] * s + fr.U[i] * u);

// Every animatable parameter of a body, with its rest value. Poses are flat objects of numbers, so any two can blend.
export const REST = {
  x: 0, lane: 0, lift: 0, hip: 0, // hip: offset of pelvis height from standing height; lift: whole body off the floor
  yaw: 0, lean: 0, roll: 0, bend: 0, side: 0, twist: 0, squash: 0,
  hYaw: 0, hPitch: 0, hTilt: 0, neck: 0, shrug: 0,
  // feet: offsets from the root in world axes; fp = toe-up pitch, fy = toe direction relative to body yaw
  lfx: 0, lfd: 0, lfh: 0, lfp: 0, lfy: 0, rfx: 0, rfd: 0, rfh: 0, rfp: 0, rfy: 0,
  stance: 1, // 1 = add the neutral hip-width stance to the offsets above
  // arms (forward kinematics): swing, abduct, elbow, inward twist; then optional IK goals
  lsw: 0.08, lab: 0.16, lel: 0.3, ltw: 0.3, rsw: 0.08, rab: 0.16, rel: 0.3, rtw: 0.3,
  lhw: 0, lhf: 0, lhs: 0, lhh: 0, rhw: 0, rhf: 0, rhs: 0, rhh: 0, // head-space hand goal and weight
  lgw: 0, lgx: 0, lgd: 0, lgh: 0, rgw: 0, rgx: 0, rgd: 0, rgh: 0, // world-offset hand goal and weight
  lgrip: 0.35, rgrip: 0.35, lpoint: 0, rpoint: 0, // 0 = open hand, 1 = fist
  // face
  browL: 0, browR: 0, browTilt: 0, lidT: 0.17, lidB: 0, lidTilt: 0, pupil: 1, gx: 0, gy: 0, blink: 0,
  smile: 0.12, smirk: 0, open: 0, wide: 0, teeth: 0, tongue: 0, cheek: 0, sweat: 0, tears: 0, flush: 0, puff: 0,
  // speech layer (visemes), kept separate from the emotion
  vOpen: 0, vWide: 0, vTeeth: 0, talk: 0,
};
export const KEYS = Object.keys(REST);
export const blend = (a, b, k) => { const o = {}; for (const q of KEYS) o[q] = lerp(a[q] ?? REST[q], b[q] ?? REST[q], k); return o; };
export const pose = (o) => ({ ...REST, ...o });
export const addPose = (a, d, k = 1) => { const o = { ...a }; for (const q in d) if (q in o) o[q] += d[q] * k; return o; };

export const BODY = { thigh: 66, shin: 62, ankle: 15, torso: 108, neck: 10, upper: 56, fore: 50, hipW: 21, shoulderW: 40, foot: 34, headR: 60 };

export function solve(p, B = BODY) {
  const J = {};
  const legLen = B.thigh + B.shin, standH = legLen * 0.985 + B.ankle;
  const base = frameYaw(p.yaw);
  const pel = tip(base, p.lean, p.roll);
  const root = [p.x, p.lane, standH + p.hip + p.lift];
  J.root = root; J.pel = pel;
  const mid = twist(tip(pel, p.bend * 0.45, p.side * 0.45), p.twist * 0.5);
  const chest = twist(tip(pel, p.bend, p.side), p.twist);
  const T = B.torso * (1 - p.squash * 0.22);
  J.belly = at(root, mid, 0, 0, T * 0.42);
  J.chest = at(J.belly, chest, 0, 0, T * 0.4);
  J.neck = at(J.chest, chest, 0, 0, T * 0.18);
  J.cf = chest; J.mid = mid;
  // Head: yaw is relative to the body, pitch and tilt are half inherited from the chest
  const yawAxis = tip(frameYaw(p.yaw + p.hYaw), (p.lean + p.bend) * 0.45 + p.hPitch, (p.roll + p.side) * 0.5 + p.hTilt);
  J.hf = yawAxis;
  const R = B.headR;
  const nk = tip(frameYaw(p.yaw), (p.lean + p.bend) * 0.75 + p.neck, (p.roll + p.side) * 0.7);
  J.head = at(at(J.neck, nk, 0, 0, B.neck), yawAxis, R * 0.1, 0, R * 0.84);
  for (const [k, sg] of [['l', 1], ['r', -1]]) {
    // legs
    const hip = at(root, pel, 0, sg * B.hipW, -4);
    const st = p.stance * (B.hipW * 0.92) * sg;
    const foot = [p.x + p[k + 'fx'] + base.S[0] * st, p.lane + p[k + 'fd'] + base.S[1] * st, B.ankle + p[k + 'fh'] + p.lift];
    const ff = tip(frameYaw(p.yaw + sg * 0.16 + p[k + 'fy'] * sg), -p[k + 'fp']);
    const pole = v3.add(ff.F, v3.add(v3.mul(pel.S, sg * 0.16), v3.mul(pel.F, 0.6)));
    const [knee, ank] = ik(hip, foot, B.thigh, B.shin, pole);
    J[k + 'hip'] = hip; J[k + 'knee'] = knee; J[k + 'ank'] = ank; J[k + 'ff'] = ff; J[k + 'reach'] = v3.len(v3.sub(ank, foot));
    // arms
    const sh = at(J.chest, chest, 0, sg * B.shoulderW, T * 0.08 + p.shrug * 14);
    const sw = p[k + 'sw'], ab = p[k + 'ab'], el = p[k + 'el'], tw = p[k + 'tw'];
    const v = (f, s, u) => at([0, 0, 0], chest, f, s, u);
    const d0 = v(Math.sin(sw) * Math.cos(ab), sg * Math.sin(ab), -Math.cos(sw) * Math.cos(ab));
    const b0 = v(Math.cos(sw), 0, Math.sin(sw));
    const inw = v(Math.sin(ab) * Math.sin(sw), -sg * Math.cos(ab), -Math.sin(ab) * Math.cos(sw));
    const bd = v3.add(v3.mul(b0, Math.cos(tw)), v3.mul(inw, Math.sin(tw)));
    let elbow = v3.add(sh, v3.mul(d0, B.upper));
    let hand = v3.add(elbow, v3.mul(v3.add(v3.mul(d0, Math.cos(el)), v3.mul(bd, Math.sin(el))), B.fore));
    const hw = p[k + 'hw'], gw = p[k + 'gw'];
    if (hw > 0.001 || gw > 0.001) {
      let goal = hand;
      if (hw > 0.001) goal = v3.lerp(goal, at(J.head, yawAxis, p[k + 'hf'] * R, p[k + 'hs'] * R, p[k + 'hh'] * R), clamp(hw));
      if (gw > 0.001) goal = v3.lerp(goal, [p.x + p[k + 'gx'], p.lane + p[k + 'gd'], p[k + 'gh'] + p.lift], clamp(gw));
      const pl = v3.add(v3.sub(elbow, v3.mul(v3.add(sh, hand), 0.5)), v3.add(v3.mul(chest.S, sg * 14), v3.mul(chest.U, -16)));
      [elbow, hand] = ik(sh, goal, B.upper, B.fore, pl);
    }
    J[k + 'sh'] = sh; J[k + 'elb'] = elbow; J[k + 'hand'] = hand;
  }
  return J;
}
