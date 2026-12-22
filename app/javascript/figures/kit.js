// Shared by the working models.
export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));

// Small elements without a template: make("p", "note", "Words")
export function make(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== "") element.textContent = text;
  return element;
}

// The same numbers every time, so that a model never contradicts its own caption
export function dice(seed) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Listeners that all come off together
export function listeners() {
  const off = [];
  const on = (target, type, handler, options) => { target.addEventListener(type, handler, options); off.push(() => target.removeEventListener(type, handler, options)); };
  return [on, () => off.forEach((remove) => remove())];
}

// Calls enter() the first time the element is well on screen, and frame(t, dt) while it is on screen
export function whileSeen(element, { enter = () => {}, frame = null } = {}) {
  let raf = 0, last = 0, seen = false, entered = false;
  const tick = (t) => { raf = seen ? requestAnimationFrame(tick) : 0; frame(t, Math.min(50, t - last)); last = t; };
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen && !entered && entry.intersectionRatio > 0.25) { entered = true; enter(); }
    if (seen && frame && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }, { threshold: [0, 0.3] });
  sight.observe(element);
  return () => { seen = false; cancelAnimationFrame(raf); sight.disconnect(); };
}
