// A wall: lettering that stands a few centimetres off it, seven doors along its floor,
// the sun by day, one room by night, and the small lamp the visitor carries.
// It draws only while something is changing.
import { getRenderer } from "light/renderer";
import { buildField } from "light/sdf";
import { dropped } from "light/doors";

const LEVELS = [1, 0.75, 0.5]; // shares of full resolution to fall back to on a slower machine
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const clamp = (v) => Math.min(1, Math.max(0, v));
const follow = (dt, k, instant) => (instant ? 1 : 1 - Math.exp(-dt * k));

export function createWall(section, light, { reduced, tools }) {
  const canvas = section.querySelector("[data-wall-canvas]");
  const letters = section.querySelector("[data-wall-letters]");
  const doors = Array.from(section.querySelectorAll("[data-wall-door]"));
  const words = Array.from(section.querySelectorAll("[data-wall-text]"));
  const renderer = canvas && letters ? getRenderer() : null;
  if (!renderer) return null;

  const coarse = window.matchMedia("(pointer: coarse)");
  let instant = reduced || renderer.software;
  let field = null, texture = null, width = 0, height = 0, scale = 1, level = 0;
  let raf = 0, last = 0, born = 0, calm = 0, visible = true, destroyed = false, signature = null;
  let gaps = [], normal = 16.7, learned = false;
  const state = { hover: -1, night: 0, on: doors.map(() => 0), lamp: 0, held: false, x: 0, y: 0, tx: 0, ty: 0 };
  const lamps = new Float32Array(32), colours = new Float32Array(24);

  // Rooms are balanced by brightness, or yellow blinds and violet vanishes.
  doors.forEach((door, i) => {
    const c = linear(door.dataset.light), y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const gain = Math.min(1.9, (0.2 / y) ** 0.72);
    colours.set(c.map((v) => v * gain + 0.012), i * 3);
  });
  colours.set(linear("#0ED762").map((v, i) => v * 0.72 + [0.32, 0.32, 0.3][i]), 21); // the visitor's green, warmed to white

  function layout() {
    const frame = section.getBoundingClientRect();
    if (!frame.width || !frame.height) return;
    width = frame.width;
    height = frame.height;
    scale = Math.min(window.devicePixelRatio || 1, coarse.matches ? 1.25 : 1.5) * LEVELS[level];
    field = buildField(letters, frame);
    if (field) texture = renderer.texture(field, texture);
  }

  function frame(t) {
    raf = 0;
    if (destroyed || !field || renderer.lost) return;
    if (!born) { born = t; last = t; }
    const gap = t - last, dt = Math.min(50, gap) / 1000;
    last = t;
    const moving = light.step(t), look = light.look, box = section.getBoundingClientRect();

    // The sun slides the lettering's shadow along the wall
    const depth = Math.min(height, width * 1.5) * 0.105 * scale;
    let lx = 0, ly = 0;
    if (look.direct > 0) {
      lx = look.E / look.S * depth;
      ly = -look.U / look.S * depth;
      const length = Math.hypot(lx, ly), cap = height * 0.42 * scale;
      if (length > cap) { lx *= cap / length; ly *= cap / length; }
    }
    const d = look.direct, warm = look.warm;
    state.night += ((1 - look.day) - state.night) * follow(dt, 5, instant);

    // The doors
    const lead = state.hover >= 0 ? state.hover : light.tonight;
    const beside = getComputedStyle(doors[0].parentElement).flexDirection === "column";
    const reach = Math.min(height, width * 1.15);
    // Their light fades before a rising door reaches the lettering
    const cover = Number(section.dataset.cover || 0), risen = 1 - clamp((cover - 0.12) / 0.4);
    if (section.classList.contains("is-gone")) { light.stop(); return; }
    let turned = false;
    doors.forEach((door, i) => {
      const b = door.getBoundingClientRect(), isLead = lead === i, wasLead = door.classList.contains("is-lead");
      if (door.classList.toggle("is-lead", isLead && state.night > 0.5) !== wasLead) turned = true;
      const strike = instant || !(light.sweeping || light.sweptAt) ? 1 : light.sweeping ? 0 : clamp((t - light.sweptAt - i * 110) / 260);
      const goal = (light.all ? 0.42 : isLead ? 1 : 0) * (0.04 + 0.96 * state.night) * strike;
      const ember = (light.visited.has(door.dataset.slug) ? 0.34 : 0.12) * (0.25 + 0.75 * state.night) * strike;
      state.on[i] += (goal - state.on[i]) * follow(dt, 5, instant);
      lamps.set([
        (beside ? b.left - box.left - 4 : b.left + b.width / 2 - box.left) * scale,
        (beside ? b.top + b.height / 2 - box.top : b.top - box.top + 4) * scale,
        (ember + state.on[i] * 1.75) * risen,
        reach * (0.13 + 0.86 * state.on[i]) * scale
      ], i * 4);
    });

    if (turned) window.dispatchEvent(new Event("sebb:lead"));

    // The visitor's lamp. It lifts off the wall near words: at most 5% of its light may land on them
    const chase = follow(dt, 9, instant);
    state.x += (state.tx - state.x) * chase;
    state.y += (state.ty - state.y) * chase;
    state.lamp += ((state.held ? 1 : 0) - state.lamp) * follow(dt, 4, instant);
    const near = Math.min(1e6, ...words.map((element) => {
      const b = element.getBoundingClientRect();
      if (!b.width) return 1e6;
      return Math.hypot(
        Math.max(b.left - box.left - state.x, 0, state.x - b.right + box.left),
        Math.max(b.top - box.top - state.y, 0, state.y - b.bottom + box.top)
      );
    }));
    const fall = (1 + (near / (height * 0.34)) ** 2) ** -2, lift = Math.min(1, 0.05 / fall);
    lamps.set([state.x * scale, state.y * scale, state.lamp * 0.8 * lift * (0.12 + 0.88 * state.night), height * 0.34 * scale], 28);

    renderer.draw(canvas, Math.round(width * scale), Math.round(height * scale), texture, {
      box: field.box.map((v) => v * scale), scale, cone: beside ? 0 : 1,
      sun: [lx, ly], sunColour: [d * 2, d * (1.82 - 0.8 * warm), d * (1.56 - 1.3 * warm)],
      shade: [look.shade, depth * 1.5], lamps, colours
    });
    section.classList.add("is-lit");

    // Stop when nothing has moved for a few frames
    const now = [lx, ly, state.night, look.shade * 10, state.lamp, state.lamp > 0.004 ? state.x + state.y : 0, ...state.on, cover, ...doors.map((door) => door.offsetWidth)];
    // After the sweep the rooms strike one after another: wait for the last one
    const striking = light.sweptAt > 1 && t - light.sweptAt < doors.length * 110 + 400;
    const changed = moving || striking || !signature || now.some((v, i) => Math.abs(v - signature[i]) > (i < 2 || i === 5 ? 0.05 : 0.0008));
    signature = now;
    calm = changed ? 0 : calm + 1;
    if (!instant) pace(gap);
    if (visible && !instant && calm < 8) raf = requestAnimationFrame(frame);
    else if (moving) raf = requestAnimationFrame(frame);
    else if (!instant) learn();
  }

  // Too slow for this machine? Draw fewer pixels, then fewer still, then only single frames.
  function pace(gap) {
    if (calm > 0 || gap <= 0) { gaps = []; return; }
    gaps.push(gap);
    if (gaps.length < 20) return;
    const median = gaps.sort((a, b) => a - b)[10];
    gaps = [];
    if (median <= normal * 1.5) return;
    level += 1;
    if (level >= LEVELS.length) { level = LEVELS.length - 1; instant = true; }
    scale = Math.min(window.devicePixelRatio || 1, coarse.matches ? 1.25 : 1.5) * LEVELS[level];
  }

  // How often this screen refreshes, measured once while the wall is still
  function learn() {
    if (learned) return;
    learned = true;
    let previous = 0;
    const seen = [];
    const tick = (t) => {
      if (previous) seen.push(t - previous);
      previous = t;
      if (seen.length < 12) requestAnimationFrame(tick);
      else normal = Math.max(6, Math.min(17, seen.sort((a, b) => a - b)[6]));
    };
    requestAnimationFrame(tick);
  }

  function kick() {
    calm = 0;
    if (raf || destroyed || !visible) return;
    last = performance.now();
    gaps = [];
    raf = requestAnimationFrame(frame);
  }

  function hover(index) {
    state.hover = index;
    light.lead = index;
    light.show(light.minute);
    kick();
  }

  const cleanups = [];
  const on = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  const resize = new ResizeObserver(() => { layout(); kick(); });
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) kick();
    else light.stop(); // only the wall moves the light on, so away from it the page goes straight to the real time
  });
  cleanups.push(() => resize.disconnect(), () => sight.disconnect());

  if (!reduced) {
    on(section, "pointermove", (event) => {
      const b = section.getBoundingClientRect();
      state.tx = event.clientX - b.left;
      state.ty = event.clientY - b.top;
      if (!state.held) { state.x = state.tx; state.y = state.ty; }
      state.held = true;
      // A finger sliding along the doors lights them in turn
      if (event.pointerType !== "mouse") {
        const under = document.elementFromPoint(event.clientX, event.clientY);
        const index = doors.indexOf(under && under.closest("[data-wall-door]"));
        if (index !== state.hover) hover(index);
      }
      kick();
    }, { passive: true });
    for (const type of ["pointerleave", "pointercancel", "pointerup"]) {
      on(section, type, (event) => {
        if (type === "pointerup" && event.pointerType === "mouse") return;
        state.held = false;
        kick();
      });
    }
  }
  doors.forEach((door, i) => {
    on(door, "pointerenter", (event) => event.pointerType === "mouse" && hover(i));
    on(door, "pointerleave", (event) => event.pointerType === "mouse" && hover(-1));
    on(door, "focus", () => hover(i));
    on(door, "blur", () => hover(-1));
    // The door is still growing when the last frame is due
    on(door, "transitionend", kick);
  });
  on(window, "sebb:doors", kick, { passive: true });
  cleanups.push(renderer.subscribe((what) => {
    if (what === "lost") {
      section.classList.remove("is-lit");
      texture = null;
    } else {
      layout();
      kick();
    }
  }));

  const style = getComputedStyle(letters);
  Promise.all([document.fonts.load(`${style.fontWeight} 200px ${style.fontFamily}`, letters.textContent), document.fonts.ready])
    .catch(() => {})
    .then(() => {
      if (destroyed) return;
      layout();
      resize.observe(section);
      sight.observe(section);
      kick();
      dropped.then(() => {
        if (destroyed) return;
        if (!renderer.software) light.begin(performance.now());
        kick();
      });
    });

  if (tools) window.__wall = { state, light, get level() { return level; }, get size() { return [Math.round(width * scale), Math.round(height * scale)]; } };

  return {
    kick,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      cleanups.forEach((clean) => clean());
      renderer.release(texture);
      section.classList.remove("is-lit");
    }
  };
}
