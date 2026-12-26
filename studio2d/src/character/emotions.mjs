// Twelve emotions. Each one is a face, a posture, a breathing/idle rhythm and a way of holding the arms.
// `body` values are ADDED to the current action, so a frightened walk is still a walk.
export const EMOTIONS = {
  neutral: { face: {}, body: {}, idle: { rate: 0.28, amp: 1 } },
  joy: {
    face: { browL: 0.45, browR: 0.45, smile: 0.95, open: 0.42, wide: 0.5, teeth: 0.8, lidB: 0.42, cheek: 0.8, lidT: 0.05 },
    body: { bend: -0.1, hPitch: -0.1, shrug: 0.15, lab: 0.18, rab: 0.18, lel: 0.35, rel: 0.35, lgrip: -0.2, rgrip: -0.2 },
    idle: { rate: 0.55, amp: 1.6, bounce: 5 }, music: 'bright' },
  laugh: {
    face: { browL: 0.6, browR: 0.6, smile: 1, open: 0.95, wide: 0.6, teeth: 1, tongue: 0.7, lidT: 0.92, lidB: 0.6, cheek: 1, flush: 0.35 },
    body: { bend: -0.14, hPitch: -0.24, shrug: 0.35, lab: 0.2, lsw: 0.35, lel: 1.5, ltw: 1.0, rsw: 0.35, rel: 1.5, rtw: 1.0 },
    idle: { rate: 0.4, amp: 1, shake: 5.2, shakeAmp: 1 }, music: 'bright' },
  fear: {
    face: { browL: 0.75, browR: 0.75, browTilt: 0.7, smile: -0.55, open: 0.28, wide: 0.55, teeth: 0.9, lidT: -0.25, pupil: 0.55, sweat: 0.7 },
    body: { bend: 0.12, lean: -0.1, hip: -9, shrug: 0.85, hPitch: 0.05, lsw: 0.75, rsw: 0.75, lel: 1.55, rel: 1.55, ltw: 0.6, rtw: 0.6, lab: -0.06, rab: -0.06, lgrip: 0.5, rgrip: 0.5 },
    idle: { rate: 0.9, amp: 1.1, tremble: 1 }, music: 'tense' },
  panic: {
    face: { browL: 1, browR: 1, browTilt: 0.85, smile: -0.35, open: 1, wide: 0.1, teeth: 0.5, tongue: 0.5, lidT: -0.35, pupil: 0.42, sweat: 1 },
    body: { bend: -0.08, shrug: 0.7, lsw: 1.9, rsw: 1.9, lab: 0.75, rab: 0.75, lel: 1.35, rel: 1.35, ltw: 0.1, rtw: 0.1, lgrip: -0.35, rgrip: -0.35 },
    idle: { rate: 1.3, amp: 1.6, tremble: 1.3, headShake: 0.22 }, music: 'tense' },
  surprise: {
    face: { browL: 1, browR: 1, smile: -0.05, open: 0.62, wide: -0.55, lidT: -0.35, pupil: 0.62 },
    body: { bend: -0.16, lean: -0.05, hPitch: -0.12, shrug: 0.5, lab: 0.3, rab: 0.3, lel: 0.75, rel: 0.75, lgrip: -0.35, rgrip: -0.35 },
    idle: { rate: 0.25, amp: 0.7 }, music: 'accent' },
  anger: {
    face: { browL: -0.55, browR: -0.55, browTilt: -1, smile: -0.75, open: 0.14, wide: 0.25, teeth: 1, lidT: 0.3, lidB: 0.25, lidTilt: -0.5, pupil: 0.8, flush: 0.8, puff: 0.3 },
    body: { bend: 0.16, hPitch: 0.1, shrug: 0.4, lab: 0.36, rab: 0.36, lel: 0.7, rel: 0.7, ltw: 0.7, rtw: 0.7, lgrip: 0.65, rgrip: 0.65 },
    idle: { rate: 0.75, amp: 1.7, tremble: 0.35 }, music: 'tense' },
  disappointment: {
    face: { browL: 0.05, browR: 0.05, browTilt: 0.45, smile: -0.5, lidT: 0.42, lidTilt: 0.3, gy: 0.35 },
    body: { bend: 0.2, hPitch: 0.2, hTilt: 0.07, shrug: -0.35, lel: -0.12, rel: -0.12, lab: -0.06, rab: -0.06 },
    idle: { rate: 0.2, amp: 1.7, sigh: 1 }, music: 'sad' },
  sadness: {
    face: { browL: 0.35, browR: 0.35, browTilt: 1, smile: -0.8, lidT: 0.35, lidTilt: 0.7, gy: 0.45, pupil: 1.12, tears: 0.8 },
    body: { bend: 0.3, hPitch: 0.28, hip: -5, shrug: -0.25, lab: -0.1, rab: -0.1, lel: 0.05, rel: 0.05 },
    idle: { rate: 0.18, amp: 1.4, sob: 0.5 }, music: 'sad' },
  irony: {
    face: { browL: 0.75, browR: -0.15, browTilt: -0.1, smile: 0.35, smirk: 0.75, lidT: 0.36, lidB: 0.12 },
    body: { hTilt: 0.13, hPitch: -0.05, side: -0.06, roll: 0.03, lab: 0.05 },
    idle: { rate: 0.24, amp: 0.9 }, music: 'sly' },
  sarcasm: {
    face: { browL: 0.95, browR: -0.35, browTilt: -0.15, smile: 0.12, smirk: 1, lidT: 0.5, lidB: 0.15, teeth: 0.2 },
    body: { hTilt: -0.15, hPitch: -0.08, bend: -0.06, side: 0.07, shrug: 0.08 },
    idle: { rate: 0.22, amp: 0.8, nod: 0.05 }, music: 'sly' },
  embarrassment: {
    face: { browL: 0.4, browR: 0.4, browTilt: 0.6, smile: 0.28, wide: 0.5, open: 0.1, teeth: 0.95, lidT: 0.2, lidB: 0.2, gx: -0.7, gy: 0.3, flush: 1, sweat: 0.4 },
    body: { bend: 0.1, hPitch: 0.12, hTilt: 0.14, shrug: 0.6, rhw: 0.9, rhf: -0.45, rhs: -1.0, rhh: -0.35, lel: 0.15, twist: 0.1 },
    idle: { rate: 0.4, amp: 0.9 }, music: 'sly' },
  confidence: {
    face: { browL: 0.12, browR: 0.12, browTilt: -0.45, smile: 0.5, smirk: 0.35, lidT: 0.25, cheek: 0.2 },
    body: { bend: -0.17, hPitch: -0.12, shrug: -0.15, lab: 0.2, rab: 0.2, lel: 0.15, rel: 0.15, lgrip: 0.35, rgrip: 0.35 },
    idle: { rate: 0.26, amp: 1.3 }, music: 'march' },
};
export const EMOTION_UK = { joy: 'радість', laugh: 'сміх', fear: 'страх', panic: 'паніка', surprise: 'здивування', anger: 'злість', disappointment: 'розчарування', sadness: 'сум', irony: 'іронія', sarcasm: 'сарказм', embarrassment: 'збентеження', confidence: 'впевненість', neutral: 'спокій' };
