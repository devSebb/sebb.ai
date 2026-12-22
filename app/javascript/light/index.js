// The light over the whole page. It knows what time it is in Austin, tells the wall and the
// stylesheet where the sun stands, and writes the few lines of text that depend on it.
import "light/sun";
import { createWall } from "light/wall";
import { registerInteraction } from "utils/lifecycle";

const SWEEP = 2600, GLIDE = 700, FIRST_LIGHT = 430; // ms, ms, 07:10
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const ease = (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const write = (element, text) => { if (element && element.textContent !== text) element.textContent = text; };

// ?t=15:30 pins the time, ?d=2026-06-21 the date, ?room=papayal the room that lights the wall,
// ?visited=noria,alias marks rooms as seen, ?all lights all seven. Development and test only.
function readTools(section) {
  if (!section || !section.hasAttribute("data-tools")) return {};
  const query = new URLSearchParams(window.location.search), time = query.get("t");
  return {
    enabled: true, date: query.get("d"), room: query.get("room"), all: query.has("all"), visited: query.get("visited"),
    minute: time ? time.split(":").reduce((sum, part) => sum * 60 + Number(part), 0) : null
  };
}

// What the sky does at one moment: direct sun, open shade, or night, and everything between.
function lookAt(date) {
  const s = window.Sun.sunAt(date);
  const direct = s.U > 0 && s.S > 0.02 ? Math.min(1, s.U * 5) * Math.min(1, s.S * 4) : 0;
  const day = clamp((s.U + 0.07) / 0.17);
  return { ...s, direct, day, shade: day * (1 - direct), warm: Math.max(0, 1 - s.U * 1.7) };
}

function firstVisitToday(date) {
  const c = window.Sun.clock(date), today = `${c.year}-${c.month}-${c.day}`;
  try {
    if (window.localStorage.getItem("sebb:swept") === today) return false;
    window.localStorage.setItem("sebb:swept", today);
  } catch { /* storage is blocked: the light simply sweeps every time */ }
  return true;
}

function createLight({ rooms, tools, sweep, onChange }) {
  const { Sun } = window;
  const fixed = tools.date ? new Date(`${tools.date}T18:00:00Z`) : null;
  let now = fixed || new Date(), minute, manual = null, move = null, forced = tools.room ? rooms.findIndex((room) => room.slug === tools.room) : -1;
  const real = () => (tools.minute ?? Sun.clock(now).minute);

  const light = {
    all: Boolean(tools.all), visited: new Set((tools.visited || "").split(",").filter(Boolean)),
    look: null, tonight: 0, lead: -1, sweeping: false, sweptAt: 0,
    get minute() { return ((minute % 1440) + 1440) % 1440; },
    get manual() { return manual !== null; },
    get now() { return now; },

    show(value) {
      minute = value;
      const date = manual === null && !move && tools.minute == null ? now : Sun.at(light.minute, now);
      light.look = lookAt(date);
      light.tonight = forced >= 0 ? forced : Sun.roomFor(date);
      onChange(light);
    },
    // Called once by the wall, when its lettering is ready
    begin(t) {
      if (!sweep || manual !== null) return;
      light.sweeping = true;
      move = { from: FIRST_LIGHT, by: ((real() - FIRST_LIGHT) % 1440 + 1440) % 1440, start: t, length: SWEEP };
    },
    // Advances a sweep or a glide. True while the light is still moving
    step(t) {
      if (!move) return false;
      const k = clamp((t - move.start) / move.length);
      if (k < 1) {
        light.show(move.from + move.by * ease(k));
        return true;
      }
      move = null;
      if (light.sweeping) { light.sweeping = false; light.sweptAt = t; }
      light.show(real());
      return false;
    },
    stop() {
      if (!move) return;
      move = null;
      if (light.sweeping) { light.sweeping = false; light.sweptAt = performance.now(); }
      light.show(real());
    },
    drag(value) {
      if (light.sweeping) { light.sweeping = false; light.sweptAt = 1; }
      move = null;
      manual = value;
      light.show(value);
    },
    release(glide) {
      const from = light.minute;
      manual = null;
      if (glide) move = { from, by: real() - from, start: performance.now(), length: GLIDE };
      else light.show(real());
    },
    tick() {
      now = fixed || new Date();
      if (manual === null && !move) light.show(real());
    }
  };
  return light;
}

// Setting these restyles the whole page, so while the light moves it happens five times a second. The wall itself draws every frame
let latest = null, shared = 0, due = 0;
function share(look, room) {
  latest = [look, room];
  if (due) return;
  due = window.setTimeout(() => { due = 0; shared = performance.now(); publish(...latest); }, Math.max(0, 200 - (performance.now() - shared)));
}

// Every shadow on the page falls the way it falls in Austin right now. See the notes in the stylesheet.
function publish(look, room) {
  const night = 1 - look.day, root = document.documentElement.style;
  let x = 0, y = look.shade - night, reach = 1;
  if (look.direct > 0) {
    const sx = -look.E / look.S, sy = look.U / look.S, length = Math.hypot(sx, sy);
    x += look.direct * sx / length;
    y += look.direct * sy / length;
    reach = look.direct * Math.min(1.6, length) + (1 - look.direct);
  }
  const size = Math.hypot(x, y) || 1;
  const sun = mix([255, 240, 218], [255, 178, 110], look.warm);
  const colour = mix(mix(sun, [205, 222, 245], look.shade / Math.max(0.001, look.day)), rgb(room), night);
  root.setProperty("--sx", (x / size).toFixed(3));
  root.setProperty("--sy", (y / size).toFixed(3));
  root.setProperty("--len", reach.toFixed(3));
  root.setProperty("--direct", look.direct.toFixed(3));
  root.setProperty("--sk", (look.direct + 0.5 * look.shade + 0.3 * night).toFixed(3));
  root.setProperty("--night", night.toFixed(3));
  root.setProperty("--sun", colour.map(Math.round).join(" "));
  root.setProperty("--mark-light", mix([255, 176, 82], rgb(room), night).map(Math.round).join(" ")); // the lit half of the mark
}

function init() {
  const { Sun } = window;
  const section = document.querySelector("[data-wall]");
  const tools = readTools(section);
  const doors = section ? Array.from(section.querySelectorAll("[data-wall-door]")) : [];
  const rooms = doors.length ? doors.map((door) => ({ slug: door.dataset.slug, name: door.dataset.name, light: door.dataset.light }))
    : (document.body.dataset.rooms || "").split(",").filter(Boolean).map((light) => ({ light }));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const find = (name) => (section ? section.querySelector(`[data-wall-${name}]`) : null);
  const status = find("status"), track = find("day"), back = find("now"), caption = find("room");
  const next = document.querySelector("[data-light-next]");
  const quiet = caption ? caption.textContent.trim() : "";
  let times = null, timesFor = "";

  function describe(light) {
    const { look, minute } = light, time = Sun.label(minute);
    const lit = rooms[light.lead >= 0 ? light.lead : light.tonight];
    share(look, lit ? lit.light : "#A3A3A0");
    window.__light = { look, tonight: lit ? lit.light : "#A3A3A0" };
    window.dispatchEvent(new Event("sebb:light"));
    if (!section) return;

    const day = Sun.clock(light.now), key = `${day.year}-${day.month}-${day.day}`;
    if (key !== timesFor) {
      timesFor = key;
      const t = Sun.sunTimes(light.now);
      times = { rise: Sun.clock(t.rise).minute, set: Sun.clock(t.set).minute };
      section.style.setProperty("--rise", `${times.rise / 14.4}%`);
      section.style.setProperty("--set", `${times.set / 14.4}%`);
    }

    const up = look.elevation > 0, degrees = Math.round(look.elevation);
    write(status, `Austin ${time}. ${!up ? `The sun is down. ${lit.name} is lighting the wall.` : look.S <= 0.02 ? "The sun is behind the wall." : `The sun is ${degrees}° up.`}`);
    if (track) {
      if (document.activeElement !== track || !light.manual) track.value = Math.round(minute);
      track.setAttribute("aria-valuetext", up ? `${time}, sun ${degrees} ${degrees === 1 ? "degree" : "degrees"} up` : `${time}, sun down, ${lit.name} lights the wall`);
      track.classList.toggle("is-night", !up);
    }
    if (back) back.hidden = !light.manual;
    const named = !up || light.lead >= 0;
    write(caption, named ? lit.name : quiet);
    if (caption) caption.classList.toggle("is-name", named);

    // The footer names what comes next, for the real day and never for a dragged one
    const real = Sun.clock(light.now).minute;
    if (real < times.rise || real >= times.set) {
      const ahead = real < times.rise ? light.now : new Date(light.now.getTime() + 864e5);
      write(next, `The sun takes over again at ${Sun.label(Sun.clock(Sun.sunTimes(ahead).rise).minute)}.`);
    } else {
      write(next, `Tonight ${rooms[Sun.roomFor(Sun.at(1200, light.now))].name} lights the wall, from ${Sun.label(times.set)}.`);
    }
  }

  const sweep = Boolean(section) && !reduced && tools.minute == null && (firstVisitToday(new Date()) || document.documentElement.classList.contains("is-opening"));
  const light = createLight({ rooms, tools, sweep, onChange: describe });
  light.tick();
  if (section) section.classList.add("is-live");

  const wall = section ? createWall(section, light, { reduced, tools: tools.enabled }) : null;
  const redraw = () => { if (wall) wall.kick(); else light.stop(); };
  const cleanups = [];
  const on = (target, type, handler, options) => {
    if (!target) return;
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  on(track, "input", () => { light.drag(Number(track.value)); redraw(); });
  on(track, "keydown", (event) => {
    const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[event.key];
    if (!by) return;
    event.preventDefault();
    track.value = clamp(Math.round(light.minute) + by, 0, 1439);
    light.drag(Number(track.value));
    redraw();
  });
  on(back, "click", () => {
    light.release(Boolean(wall) && !reduced);
    if (track) track.focus({ preventScroll: true });
    redraw();
  });
  // Any input ends the opening sweep at once
  for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) {
    on(window, type, () => { if (light.sweeping) { light.stop(); redraw(); } }, { passive: true });
  }
  const timer = window.setInterval(() => { light.tick(); redraw(); }, 60_000);
  on(document, "visibilitychange", () => { if (!document.hidden) { light.tick(); redraw(); } });

  return () => {
    window.clearInterval(timer);
    cleanups.forEach((clean) => clean());
    if (wall) wall.destroy();
    if (section) section.classList.remove("is-live");
  };
}

registerInteraction(init);

export { init };
