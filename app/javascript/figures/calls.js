// The voice model: one hour of phone lines. Every call is a burst on its strip, and a real conversation is a
// voice, drawn as a sum of sines inside an envelope. A lit dot at its end is a person taking over.
import { clamp, dice, listeners, still, whileSeen } from "figures/kit";

const HOUR = 3600, MOST = 24, SWEEP = 15000, REST = 3500; // seconds, lines, ms for the hour to pass, ms before it starts again
// What happens when the phone is answered, or isn't: share of calls, shortest and longest in seconds
const ENDS = [["none", 0.46, 0, 0], ["machine", 0.27, 14, 32], ["hangup", 0.16, 5, 16], ["talk", 0.11, 110, 280]];

function hour(line) {
  const roll = dice(4100 + line * 7), calls = [];
  let at = roll() * 20;
  while (at < HOUR) {
    const ring = 14 + roll() * 20;
    let pick = roll(), end = ENDS[0];
    for (const option of ENDS) { end = option; if ((pick -= option[1]) < 0) break; }
    const length = end[2] + roll() * (end[3] - end[2]);
    calls.push({ at, ring, kind: end[0], from: at + ring, to: at + ring + length, seed: roll() * 100 });
    at += ring + length + 6 + roll() * 14;
  }
  return calls.filter((call) => call.to < HOUR);
}

// How loud the voice is at one moment of a call, 0 to 1
function voice(call, second) {
  const share = (second - call.from) / (call.to - call.from), s = second * 0.9 + call.seed;
  const words = Math.abs(Math.sin(s * 0.61) + 0.6 * Math.sin(s * 1.37 + 1.1) + 0.35 * Math.sin(s * 2.9)) / 1.95;
  const turns = 0.45 + 0.55 * Math.abs(Math.sin(s * 0.093)); // two people taking turns
  return (0.16 + 0.84 * words) * turns * Math.min(1, share * 9, (1 - share) * 7);
}

export function draw(figure) {
  const [on, off] = listeners(), find = (name) => figure.querySelector(`[data-${name}]`);
  const canvas = find("field"), slider = find("lines"), read = find("read"), count = find("count"), ctx = canvas.getContext("2d");
  const all = Array.from({ length: MOST }, (_, line) => hour(line));
  const lamp = getComputedStyle(figure).getPropertyValue("--lamp").trim() || "#FF7A66";
  let lines = 1, spread = 1, width = 0, height = 0, scale = 1, passed = still() ? HOUR : 0, wait = 0, said = "";
  figure.classList.add("is-drawn");

  function size() {
    const box = canvas.getBoundingClientRect();
    scale = Math.min(2, window.devicePixelRatio || 1);
    width = box.width; height = box.height;
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
  }

  function paint(t = 0) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const style = getComputedStyle(document.documentElement), light = (name) => parseFloat(style.getPropertyValue(name)) || 0;
    const row = height / Math.max(spread, 2.2), top = (height - row * spread) / 2, x = (second) => second / HOUR * (width - 16);
    const bar = width < 600 ? 2 : 3, reach = clamp(row * 0.09, 1, 7), drop = [light("--sx") * light("--len") * reach, light("--sy") * light("--len") * reach];
    const shown = Math.ceil(spread), bars = [], ticks = [], marks = [], dots = [];

    for (let line = 0; line < shown; line += 1) {
      const y = top + row * (line + 0.5), half = row * 0.4;
      if (y > height + row) break;
      ctx.fillStyle = "rgba(0,0,0,.24)";
      ctx.fillRect(0, y - row * 0.44, width, row * 0.88);
      for (const call of all[line]) {
        if (call.at > passed) break;
        for (let r = 0; r < 3; r += 1) { const at = call.at + call.ring * (r + 0.4) / 3; if (at < passed) ticks.push([x(at), y, half * 0.22]); }
        const until = Math.min(call.to, passed);
        if (call.kind === "none" || until <= call.from) continue;
        if (call.kind !== "talk") { marks.push([x(call.from), y, Math.max(2, x(until) - x(call.from)), half * (call.kind === "machine" ? 0.3 : 0.16)]); continue; }
        const live = call.to > passed;
        for (let px = Math.ceil(x(call.from) / bar) * bar; px < x(until); px += bar) {
          const second = px / (width - 16) * HOUR, near = live ? clamp(1 - (passed - second) / 90) : 0;
          bars.push([px, y, Math.max(1.2, half * voice(call, second) * (1 + near * 0.35 * Math.sin(t / 55 + px)))]);
        }
        if (!live) dots.push([x(call.to) + 5, y, clamp(row * 0.13, 2.4, width < 600 ? 3 : 9)]);
      }
    }
    ctx.fillStyle = "rgba(232,232,232,.5)";
    ticks.forEach(([px, y, h]) => ctx.fillRect(px, y - h, 1, h * 2));
    ctx.fillStyle = "rgba(232,232,232,.72)";
    marks.forEach(([px, y, w, h]) => ctx.fillRect(px, y - h, w, h * 2));
    ctx.fillStyle = "rgba(0,0,0,.55)";
    bars.forEach(([px, y, h]) => ctx.fillRect(px + drop[0], y - h + drop[1], bar - 1, h * 2));
    ctx.fillStyle = lamp;
    bars.forEach(([px, y, h]) => ctx.fillRect(px, y - h, bar - 1, h * 2));
    dots.forEach(([px, y, r]) => {
      const glow = ctx.createRadialGradient(px, y, 0, px, y, r * 3.4);
      glow.addColorStop(0, "rgba(14,215,98,.55)"); glow.addColorStop(1, "rgba(14,215,98,0)");
      ctx.fillStyle = glow; ctx.fillRect(px - r * 4, y - r * 4, r * 8, r * 8);
      ctx.fillStyle = "#0ED762"; ctx.beginPath(); ctx.arc(px, y, r, 0, Math.PI * 2); ctx.fill();
    });
    if (passed < HOUR) { ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillRect(x(passed), top, 1.5, row * spread); }
  }

  function total(until) {
    const done = all.slice(0, lines).flat().filter((call) => call.at < until);
    return [done.length, done.filter((call) => call.kind === "talk" && call.to < until).length];
  }
  function say() {
    const [calls, talks] = total(passed), text = `${calls} ${calls === 1 ? "call" : "calls"}, ${talks} ${talks === 1 ? "conversation" : "conversations"} for a person.`;
    if (text !== said) { said = text; read.textContent = text; }
  }
  function change() {
    lines = Number(slider.value);
    count.textContent = lines;
    const [calls, talks] = total(HOUR);
    slider.setAttribute("aria-valuetext", `${lines} ${lines === 1 ? "line" : "lines"}: ${calls} calls in the hour, ${talks} conversations`);
    if (still()) { spread = lines; passed = HOUR; paint(); }
    say();
  }

  on(slider, "input", change);
  const resize = new ResizeObserver(() => { size(); paint(); });
  resize.observe(canvas);
  size(); change();
  const rested = whileSeen(canvas, {
    // The first time it is seen, it opens the lines by itself
    enter: () => { if (Number(slider.value) === 1 && !still()) window.setTimeout(() => { if (Number(slider.value) === 1) { slider.value = 8; change(); } }, 2600); },
    frame: still() ? null : (t, dt) => {
      spread += (lines - spread) * (1 - Math.exp(-dt / 160));
      if (Math.abs(lines - spread) < 0.004) spread = lines;
      if (passed < HOUR) passed = Math.min(HOUR, passed + dt / SWEEP * HOUR);
      else if ((wait += dt) > REST) { wait = 0; passed = 0; }
      paint(t); say();
    }
  });
  return () => { off(); resize.disconnect(); rested(); figure.classList.remove("is-drawn"); };
}
