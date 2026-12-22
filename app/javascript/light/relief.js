// Large lettering further down the page, standing off its own stretch of wall in the same light as the name.
// By day the sun lights it. After dark the rooms behind the number do, from below, and they come on as it arrives.
import { getRenderer } from "light/renderer";
import { buildField } from "light/sdf";
import { registerInteraction } from "utils/lifecycle";

const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const clamp = (v) => Math.min(1, Math.max(0, v));

function lampColour(hex) {
  const c = linear(hex), y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], gain = Math.min(1.9, (0.2 / y) ** 0.72);
  return c.map((v) => v * gain + 0.012);
}

// As large as its stretch of wall allows
function fit(section, letters) {
  if (!section.hasAttribute("data-relief-fit")) return;
  letters.style.fontSize = "100px";
  const width = letters.getBoundingClientRect().width, room = letters.parentElement.clientWidth;
  letters.style.fontSize = `${Math.floor(Math.min(room / width * 98, window.innerHeight * 0.58, 760))}px`;
}

function createRelief(section, renderer, reduced) {
  const letters = section.querySelector("[data-relief-letters]"), canvas = document.createElement("canvas");
  canvas.className = "relief-canvas";
  canvas.setAttribute("aria-hidden", "true");
  section.prepend(canvas);
  const instant = reduced || renderer.software;
  const lamps = new Float32Array(32), colours = new Float32Array(24);
  let field, texture = null, frame = { width: 0, height: 0 }, scale = 1, foot = 0, head = 0, on = instant ? 1 : 0, visible = false, raf = 0, last = 0, dead = false;
  const hand = { x: 0, y: 0, tx: 0, ty: 0, level: 0, held: false };
  colours.set(linear("#0ED762").map((v, i) => v * 0.72 + [0.32, 0.32, 0.3][i]), 21);

  function layout() {
    fit(section, letters);
    frame = section.getBoundingClientRect();
    if (!frame.width || !frame.height) return;
    scale = Math.min(window.devicePixelRatio || 1, 1.25, 2400 / frame.width);
    field = buildField(letters, frame);
    if (field) texture = renderer.texture(field, texture);
    const seat = letters.getBoundingClientRect();
    foot = seat.bottom - frame.top;
    head = seat.top - frame.top;
  }

  function draw(t) {
    raf = 0;
    const look = window.__light && window.__light.look;
    if (dead || !visible || !field || !look || renderer.lost) return;
    const dt = Math.min(50, t - last) / 1000;
    last = t;
    let moving = false;
    if (on < 1) { on = Math.min(1, on + dt / 1.1); moving = on < 1; }
    const follow = instant ? 1 : 1 - Math.exp(-dt * 8), goal = hand.held ? clamp((hand.ty - head) / 60) : 0;
    hand.x += (hand.tx - hand.x) * follow; hand.y += (hand.ty - hand.y) * follow; hand.level += (goal - hand.level) * follow;
    if (Math.abs(goal - hand.level) > 0.004 || (hand.level > 0.01 && Math.abs(hand.tx - hand.x) + Math.abs(hand.ty - hand.y) > 0.3)) moving = true;

    const { width, height } = frame, night = 1 - look.day, d = look.direct, warm = look.warm;
    const depth = Math.min(height, width * 0.9) * 0.1 * scale;
    let lx = 0, ly = 0;
    if (d > 0) {
      lx = look.E / look.S * depth; ly = -look.U / look.S * depth;
      const length = Math.hypot(lx, ly), cap = height * 0.4 * scale;
      if (length > cap) { lx *= cap / length; ly *= cap / length; }
    }
    const lights = (section.dataset.lights || window.__light.tonight).split(","), one = lights.length === 1;
    lamps.fill(0);
    lights.slice(0, 7).forEach((hex, i) => {
      colours.set(lampColour(hex), i * 3);
      const strike = one ? on : clamp(on * 2.2 - i * 0.18), level = strike * (0.1 + 0.9 * night);
      lamps.set([
        (one ? width * 0.42 : width * (i + 0.5) / lights.length) * scale, (height - 2) * scale,
        (one ? 1.75 : 1.05) * level, (one ? (width > 900 ? height * 0.95 : (height - head) * 1.12) : Math.max((height - foot) * 2.2, Math.min(height, width * 1.1) * 0.56)) * scale
      ], i * 4);
    });
    // The visitor's lamp stays with the lettering, so it never washes out the words above it
    const reach = Math.min(height * 0.26, width * 0.3);
    lamps.set([hand.x * scale, Math.max(hand.y, head + reach * 0.75) * scale, hand.level * 0.42 * (0.15 + 0.85 * night), reach * scale], 28);
    renderer.draw(canvas, Math.round(width * scale), Math.round(height * scale), texture, {
      box: field.box.map((v) => v * scale), scale, cone: 1,
      sun: [lx, ly], sunColour: [d * 2, d * (1.82 - 0.8 * warm), d * (1.56 - 1.3 * warm)],
      shade: [look.shade, depth * 1.5], lamps, colours
    });
    section.classList.add("is-lit");
    if (moving && !instant) raf = requestAnimationFrame(draw);
  }
  function kick() {
    if (raf || dead || !visible) return;
    last = performance.now() - 16;
    raf = requestAnimationFrame(draw);
  }

  const cleanups = [], listen = (target, type, handler) => { target.addEventListener(type, handler, { passive: true }); cleanups.push(() => target.removeEventListener(type, handler)); };
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { if (!field) layout(); kick(); }
  }, { rootMargin: "20% 0px" });
  let known = 0;
  const resize = new ResizeObserver(() => {
    const now = section.clientWidth * 10000 + window.innerHeight;
    if (now === known) return;
    known = now;
    requestAnimationFrame(() => { if (dead) return; if (field || visible) { layout(); kick(); } else fit(section, letters); });
  });
  listen(window, "sebb:light", kick);
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    listen(section, "pointermove", (event) => {
      const b = section.getBoundingClientRect();
      hand.tx = event.clientX - b.left; hand.ty = event.clientY - b.top;
      if (!hand.held) { hand.x = hand.tx; hand.y = hand.ty; }
      hand.held = true; kick();
    });
    listen(section, "pointerleave", () => { hand.held = false; kick(); });
  }
  cleanups.push(renderer.subscribe((what) => { if (what === "lost") { section.classList.remove("is-lit"); texture = null; } else { layout(); kick(); } }));
  sight.observe(section);
  resize.observe(section);
  return () => { dead = true; cancelAnimationFrame(raf); sight.disconnect(); resize.disconnect(); cleanups.forEach((clean) => clean()); renderer.release(texture); canvas.remove(); section.classList.remove("is-lit"); };
}

registerInteraction(() => {
  const sections = Array.from(document.querySelectorAll("[data-relief]"));
  if (!sections.length) return undefined;
  const renderer = getRenderer(), reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cleanups = [], gone = false;
  document.fonts.load("800 200px Syne", "7 32K+ 8 weeks").catch(() => {}).then(() => {
    if (gone) return;
    if (renderer) cleanups = sections.map((section) => createRelief(section, renderer, reduced));
    else sections.forEach((section) => fit(section, section.querySelector("[data-relief-letters]")));
  });
  return () => { gone = true; cleanups.forEach((clean) => clean()); };
});
