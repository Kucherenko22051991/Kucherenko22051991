// Reusable cast. A character is data: the same file gives the same person in every scene and every video.
export const CHARACTERS = {
  petro: {
    name: 'Петро', voice: 'mykyta', sex: 'm', body: { belly: 1.12, build: 1.05 },
    skin: '#f0b78c', hair: '#5a3a26', hairStyle: 'short', moustache: 'cossack', brows: 1.25, nose: 1.15, eyes: '#5b7a4a',
    hat: { type: 'bryl', color: '#e9c66f', band: '#b5392f' },
    top: { type: 'vyshyvanka', color: '#f7efdf', trim: '#b5392f', trim2: '#3c2a2a' }, belt: '#b5392f',
    legs: { type: 'trousers', color: '#3f5f86' }, shoes: { type: 'boots', color: '#6a3f28' },
  },
  halyna: {
    name: 'Галина', voice: 'tetiana', sex: 'f', body: { belly: 0.86, build: 0.86, headR: 57 },
    skin: '#f4c39c', hair: '#6b3b1f', hairStyle: 'braid', brows: 0.8, nose: 0.72, eyes: '#3f6f8f', lashes: true, lips: '#c4524a',
    hat: { type: 'wreath', color: '#e8574a' },
    top: { type: 'vyshyvanka', color: '#fbf3e6', trim: '#c23a35', trim2: '#2f4f3f' }, belt: '#d9a032',
    legs: { type: 'skirt', color: '#8f2f3b', length: 0.82 }, shoes: { type: 'boots', color: '#8a2f2a' },
  },
  panas: {
    name: 'Дід Панас', voice: 'mykyta', sex: 'm', body: { belly: 1.0, build: 0.94, torso: 100 }, stoop: 0.14,
    skin: '#e9b08a', hair: '#d9d4ca', hairStyle: 'bald', moustache: 'cossack', beard: 'long', brows: 1.5, nose: 1.3, eyes: '#6b7f92', wrinkles: true,
    top: { type: 'jacket', color: '#7a6a4c', trim: '#584a33', under: '#efe4cf' }, belt: '#4a3a2a',
    legs: { type: 'trousers', color: '#5b5048' }, shoes: { type: 'boots', color: '#4a3527' },
  },
  marko: {
    name: 'Марко', voice: 'mykyta', sex: 'm', kid: true, body: { belly: 0.9, build: 0.78, thigh: 46, shin: 43, torso: 80, upper: 42, fore: 38, headR: 60, shoulderW: 31, hipW: 17, foot: 28 },
    skin: '#f3c09a', hair: '#c4722e', hairStyle: 'messy', brows: 0.9, nose: 0.62, eyes: '#4a7a55', freckles: true,
    top: { type: 'tee', color: '#e8a33a', trim: '#c97f1f', stripe: '#f8e2b0' }, legs: { type: 'shorts', color: '#46698f' }, shoes: { type: 'sneakers', color: '#d9503f' },
  },
  olena: {
    name: 'Олена', voice: 'lada', sex: 'f', body: { belly: 0.82, build: 0.84, headR: 57 },
    skin: '#efbb95', hair: '#2f2430', hairStyle: 'bob', brows: 0.85, nose: 0.66, eyes: '#5a4a3a', lashes: true, lips: '#b9494f', glasses: '#3b2a35',
    top: { type: 'jacket', color: '#2f7f7a', trim: '#1f5f5c', under: '#fdf2dc' }, legs: { type: 'trousers', color: '#3a3550' }, shoes: { type: 'sneakers', color: '#f1eee6' },
  },
  taras: {
    name: 'Тарас', voice: 'mykyta', sex: 'm', body: { belly: 0.95, build: 1.0 },
    skin: '#dfa77c', hair: '#33251f', hairStyle: 'short', beard: 'short', brows: 1.1, nose: 1.0, eyes: '#5a4632',
    top: { type: 'tee', color: '#5d6f94', trim: '#465677' }, belt: '#3a2a20', legs: { type: 'trousers', color: '#4a4038' }, shoes: { type: 'sneakers', color: '#e8e2d5' },
  },
};
