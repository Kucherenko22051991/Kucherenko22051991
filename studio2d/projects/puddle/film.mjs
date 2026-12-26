// Демо: чоловічок, калюжа і сарказм. 20 секунд, одна безперервна сцена, вісім планів.
export default {
  title: 'Калюжа', seed: 7, format: { w: 1920, h: 1080, fps: 30 },
  scenes: [{
    id: 'kaliuzha', dur: 20, seed: 7, env: { type: 'village', time: 'day', wind: 1 },
    actors: [{
      id: 'petro', x: -560, voice: 'mykyta', wetFrom: 10.6, wiped: 15.1, mud: 0.7, hat: { off: 9.4, on: 12.05, apex: 560, spin: 1 },
      actions: [
        { t: 0, do: 'walk', to: 90, gait: 'confident', dur: 4.1 }, { t: 4.35, do: 'startle' },
        { t: 6.65, do: 'akimbo', dur: 1.3 }, { t: 7.95, do: 'walk', to: 262, gait: 'confident', dur: 1.05 },
        { t: 9.0, do: 'slip', dist: 200, dur: 2.4 }, { t: 12.75, do: 'getup', dur: 1.5 }, { t: 14.2, do: 'turn', to: 'front', dur: 0.4 }, { t: 14.6, do: 'wipe', dur: 1.3 }, { t: 17.55, do: 'shrug', dur: 1.7 },
      ],
      looks: [{ t: 0, at: [600, -260] }, { t: 4.15, at: [465, 20] }, { t: 6.55, at: 'camera' }, { t: 7.3, at: [465, 20] }, { t: 7.9, at: [900, -300] }, { t: 10.5, at: [900, -200] }, { t: 11.2, at: 'camera' }, { t: 12.25, at: [800, -60] }, { t: 12.75, at: 'down' }, { t: 13.95, at: 'camera' }],
      emotions: [{ t: 0, e: 'joy', k: 1 }, { t: 4.25, e: 'surprise', w: 0.12 }, { t: 6.5, e: 'confidence', w: 0.3 }, { t: 9.05, e: 'panic', w: 0.1 }, { t: 10.6, e: 'surprise', k: 0.6, w: 0.15 }, { t: 11.1, e: 'disappointment', w: 0.4 }, { t: 14.2, e: 'irony', k: 0.5 }, { t: 15.8, e: 'sarcasm', w: 0.35 }],
      says: [{ t: 16.05, text: 'Чудово. Саме тут я й планував поплавати.' }],
    }],
    props: [{ type: 'puddle', x: 455, rx: 205, ry: 62, y: 26, seed: 1, drips: [[11.3, 20, 0.3], [11.75, 30, 0.3], [12.5, 14, 0.3]] }, { type: 'goose', x: 800, lane: -40, flip: true, look: 10.4, honk: [6.05, 12.4], flap: [10.45] }],
    fx: [{ type: 'mark', on: 'petro', t: 4.37, dur: 0.85 }],
    shakes: [{ t: 10.58, amp: 20, dur: 0.6 }],
    shots: [
      { t: 0, size: 'wide', on: 'petro', off: [190, 0], move: 'dollyIn', amount: 0.9 },
      { t: 4.12, size: 'medium', on: 'petro', off: [40, 0], move: 'drift' },
      { t: 5.3, size: 'full', on: [420, -150], move: 'dollyIn', amount: 0.9 },
      { t: 6.5, size: 'medium', on: 'petro', off: [30, 0], move: 'dollyIn', amount: 0.5 },
      { t: 7.9, size: 'full', on: [330, -205], move: 'panRight', amount: 0.7 },
      { t: 10.95, size: 'full', on: [470, -165], zoom: 1.12, move: 'dollyIn', amount: 0.6 },
      { t: 12.75, size: 'full', on: 'petro', off: [0, 0], move: 'dynamic', lag: 0.6 },
      { t: 14.25, size: 'mediumClose', on: 'petro', move: 'dollyIn', amount: 0.6 },
    ],
    music: [{ t: 0, until: 9.3, mood: 'playful', cut: true }], accents: [{ t: 4.3, type: 'surprise' }, { t: 11.45, type: 'womp', gain: 0.65 }, { t: 19.15, type: 'button' }],
  }],
};
