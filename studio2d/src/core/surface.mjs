// Works in Node (Skia via @napi-rs/canvas) and in the browser with the same drawing code.
let impl = null;
export function setCanvasFactory(f) { impl = f; }
export function makeCanvas(w, h) {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  if (impl) return impl(w, h);
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('No canvas factory: call setCanvasFactory() first');
}
