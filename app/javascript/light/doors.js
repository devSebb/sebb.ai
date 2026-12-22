// The seven doors, and how they move. One set of doors does three jobs:
//   opening  they fill the screen, light one by one and spell the name, then drop to the floor
//   at rest  their tops stand on the floor line; the one in use stands a little taller
//   rising   scrolling lifts them until they fill the screen, then on and off the top, uncovering the collection
import { registerInteraction } from "utils/lifecycle";

const STRIKE = 120, POUR = 420, DROP = 950, STAGGER = 60;
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const inOut = (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
const outSoft = (x) => 1 - (1 - x) ** 3;
const inSoft = (x) => x ** 2.2;
const wait = (ms) => new Promise((resolve) => { window.setTimeout(resolve, ms); });

let release;
// The wall waits for this before its light starts to move
export let dropped = Promise.resolve();
const page = document.documentElement;
if (page.classList.contains("is-opening")) dropped = new Promise((resolve) => { release = resolve; });

function init() {
  const entrance = document.querySelector("[data-entrance]");
  if (!entrance) return undefined;
  const wall = entrance.querySelector("[data-wall]"), row = entrance.querySelector("[data-wall-doors]");
  const doors = Array.from(entrance.querySelectorAll("[data-wall-door]"));
  const name = entrance.querySelector("[data-wall-letters]"), letters = Array.from(entrance.querySelectorAll("[data-letter]"));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flat = window.matchMedia("(orientation: landscape) and (max-height: 480px)");
  const state = doors.map(() => ({ rest: 0, open: 0 }));
  const parts = doors.map((door) => ({ art: door.querySelector(".door-art"), words: door.querySelectorAll(".door-label, .door-name") }));
  let seat = [], shares = null, raf = 0, last = 0, awake = 0, full = 0, base = 0, dropAt = 0, opening = page.classList.contains("is-opening"), dead = false;

  function measure() {
    full = wall.clientHeight;
    base = entrance.querySelector("[data-floor]").clientHeight;
  }

  function frame(t) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(48, t - last) / 1000;
    last = t;
    if (flat.matches) {
      doors.forEach((door, i) => {
        door.style.transform = "";
        const { art, words } = parts[i];
        ["--k", "--art-y", "--art-h"].forEach((name) => [door, art, ...words].forEach((element) => element.style.removeProperty(name)));
      });
      row.style.setProperty("--cover", 0);
      return;
    }
    const travel = entrance.offsetHeight - full, p = travel > 1 ? clamp(-entrance.getBoundingClientRect().top / travel) : 0;
    let moving = t < awake, cover = 0;
    doors.forEach((door, i) => {
      const s = state[i], wanted = base * (door.matches(":hover, :focus-visible, .is-lead") ? 1 : 0.86);
      s.rest += (wanted - s.rest) * (s.rest && !still ? 1 - Math.exp(-dt * 9) : 1);
      if (Math.abs(wanted - s.rest) > 0.3) moving = true; else s.rest = wanted;
      if (opening) s.open = 1;
      else if (dropAt) {
        s.open = 1 - inOut(clamp((t - dropAt - i * STAGGER) / DROP));
        if (s.open > 0) moving = true;
      } else s.open = 0;
      const up = outSoft(clamp(p / 0.46 * 1.4 - i * 0.4 / 6)), away = inSoft(clamp((p - 0.6) / 0.4 * 1.4 - i * 0.4 / 6));
      const k = Math.max(up, s.open);
      cover += k / doors.length;
      const y = (full - s.rest) * (1 - k) - full * 1.01 * away;
      door.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      if (shares) door.style.flexGrow = 1 + (shares[i] - 1) * s.open;
      if (dropAt && seat[i] && y > seat[i].y + seat[i].height * 0.8) letters[i].classList.add("is-gone");
      // These three are registered as not inherited, so the hundreds of shapes inside a drawing are left alone
      const { art, words } = parts[i];
      [door, art, ...words].forEach((element) => element.style.setProperty("--k", k.toFixed(3)));
      art.style.setProperty("--art-y", `${(26 * (1 - k) + k * (full * 0.42 - (s.rest - 26) / 2)).toFixed(1)}px`);
      art.style.setProperty("--art-h", `${(s.rest - 26).toFixed(1)}px`);
    });
    row.style.setProperty("--cover", cover.toFixed(3));
    wall.dataset.cover = cover.toFixed(3);
    wall.classList.toggle("is-gone", p > 0.55);
    window.dispatchEvent(new Event("sebb:doors"));
    if (moving) raf = requestAnimationFrame(frame);
  }
  function wake(ms = 0) {
    awake = Math.max(awake, performance.now() + ms);
    if (raf || dead) return;
    last = performance.now() - 16;
    raf = requestAnimationFrame(frame);
  }

  // Where each letter of the name stands on the wall
  function seats() {
    const walker = document.createTreeWalker(name, NodeFilter.SHOW_TEXT), range = document.createRange(), found = [], origin = wall.getBoundingClientRect();
    while (walker.nextNode()) {
      Array.from(walker.currentNode.textContent).forEach((character, index) => {
        if (!character.trim()) return;
        range.setStart(walker.currentNode, index);
        range.setEnd(walker.currentNode, index + 1);
        const b = range.getBoundingClientRect();
        found.push({ x: b.left - origin.left, y: b.top - origin.top, width: b.width, height: b.height });
      });
    }
    return found;
  }

  async function open() {
    let hurry;
    const hurried = new Promise((resolve) => {
      // Any touch or key skips the rest. A key that would also scroll the page only skips
      hurry = (event) => {
        if (event.type === "keydown" && [" ", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(event.key)) event.preventDefault();
        resolve();
      };
    });
    const inputs = ["pointerdown", "keydown", "wheel", "touchstart"];
    inputs.forEach((type) => window.addEventListener(type, hurry, { passive: type !== "keydown" }));
    const pause = (ms) => Promise.race([wait(ms), hurried]);

    await Promise.race([document.fonts.load("800 200px Syne", "devSebb").catch(() => {}), wait(1500)]);
    measure();
    frame(performance.now());
    const size = getComputedStyle(name).fontSize, places = seats(), whole = wall.clientWidth, width = whole / doors.length;
    // On one line, each door is exactly as wide as its letter. Stacked on a phone, the letters fly to their places instead
    const single = places[6].y - places[0].y < places[0].height / 2;
    seat = places;
    if (single) {
      const edges = places.slice(1).map((next, i) => (places[i].x + places[i].width + next.x) / 2);
      shares = [...edges, whole].map((edge, i) => (edge - (i ? edges[i - 1] : 0)) / width);
      doors.forEach((door, i) => { door.style.flexGrow = shares[i]; });
    }
    letters.forEach((letter, i) => {
      const s = places[i];
      Object.assign(letter.style, { fontSize: size, left: `${s.x}px`, top: `${s.y}px`, width: `${s.width}px`, height: `${s.height}px`, lineHeight: `${s.height}px` });
      if (!single) letter.style.transform = `translate(${(i + 0.5) * width - s.x - s.width / 2}px,${full * 0.5 - s.y - s.height / 2}px) scale(${Math.min(1.5, (width * 0.86) / s.width)})`;
    });
    // Each door lights in turn. The last ones wait until the wall behind them is ready to be seen
    for (let i = 0; i < doors.length; i++) {
      if (i === 4) await Promise.race([new Promise((resolve) => { const look = () => (wall.classList.contains("is-lit") ? resolve() : window.setTimeout(look, 60)); look(); }), wait(1600), hurried]);
      doors[i].classList.add("is-on");
      letters[i].classList.add("is-on");
      await pause(STRIKE);
    }
    await pause(POUR + 260);
    if (!single) letters.forEach((letter) => { letter.classList.add("is-seated"); letter.style.transform = "none"; });
    inputs.forEach((type) => window.removeEventListener(type, hurry));
    if (dead) return;
    opening = false;
    dropAt = performance.now();
    page.classList.add("is-dropping");
    page.classList.remove("is-opening");
    release();
    try { window.sessionStorage.setItem("sebb:opened", "1"); } catch { /* it simply opens again */ }
    wake(DROP + STAGGER * 7 + 200);
    await wait(DROP + STAGGER * 7);
    page.classList.remove("is-dropping");
    dropAt = 0;
    shares = null;
    doors.forEach((door) => { door.style.flexGrow = ""; });
  }

  const cleanups = [];
  const on = (target, type, handler) => {
    target.addEventListener(type, handler, { passive: true });
    cleanups.push(() => target.removeEventListener(type, handler));
  };
  on(window, "scroll", () => wake());
  on(window, "sebb:lead", () => wake());
  doors.forEach((door) => { for (const type of ["pointerenter", "pointerleave", "focus", "blur"]) on(door, type, () => wake(500)); });
  // A door is taller than what shows of it, so a browser scrolls to show all of it when Tab reaches it. Stay put instead
  let before = 0;
  on(document, "keydown", (event) => { if (event.key === "Tab") before = window.scrollY; });
  on(entrance, "focusin", (event) => {
    if (flat.matches || !event.target.matches(":focus-visible")) return;
    const y = event.target.closest("[data-wall-door]") ? before : 0;
    if (y > full * 0.4) return;
    requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" }));
  });
  const resize = new ResizeObserver(() => { measure(); wake(); });
  resize.observe(wall);
  measure();
  wake();
  if (opening) open();

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    resize.disconnect();
    cleanups.forEach((clean) => clean());
    page.classList.remove("is-opening", "is-dropping");
    if (release) release();
  };
}

registerInteraction(init);
