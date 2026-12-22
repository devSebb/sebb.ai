// Every day since the first one spent learning to code, as daylight: one column a day, from sunrise to sunset in Austin.
// Point at a day and it reads out. The drawing is one day wider each time someone comes back.
import "light/sun";
import { registerInteraction } from "utils/lifecycle";

const DAY = 864e5, TOP = 270, BOTTOM = 1290; // 04:30 to 21:30, in minutes

registerInteraction(() => {
  const chart = document.querySelector("[data-years]");
  if (!chart) return undefined;
  const { Sun } = window, start = Date.parse(`${chart.dataset.from}T18:00:00Z`), end = Date.now(), total = Math.max(1, Math.round((end - start) / DAY));
  const at = (day) => { const t = Sun.sunTimes(new Date(start + day * DAY)); return [Sun.clock(t.rise).minute, Sun.clock(t.set).minute]; };
  const y = (minute) => ((minute - TOP) / (BOTTOM - TOP) * 1000).toFixed(1);

  const rises = [], sets = [];
  let before = at(0);
  for (let day = 0; day <= total; day += 3) {
    const now = at(day);
    // Clocks change overnight: a step, not a slope
    if (Math.abs(now[0] - before[0]) > 30) { rises.push(`${day - 1} ${y(before[0])}`); sets.push(`${day - 1} ${y(before[1])}`); }
    rises.push(`${day} ${y(now[0])}`);
    sets.push(`${day} ${y(now[1])}`);
    before = now;
  }
  const svg = chart.querySelector("svg");
  svg.setAttribute("viewBox", `0 0 ${total} 1000`);
  svg.querySelector("[data-band]").setAttribute("d", `M${rises.join("L")}L${sets.reverse().join("L")}Z`);
  chart.querySelectorAll("[data-span]").forEach((bar) => {
    const a = (Date.parse(`${bar.dataset.a}T18:00:00Z`) - start) / DAY / total, b = bar.dataset.b ? (Date.parse(`${bar.dataset.b}T18:00:00Z`) - start) / DAY / total : 1;
    bar.style.left = `${Math.max(0, a) * 100}%`;
    bar.style.width = `${(Math.min(1, b) - Math.max(0, a)) * 100}%`;
  });
  // A label too long for its bar stands beside it instead
  const field = chart.querySelector("[data-field]");
  chart.classList.add("is-drawn");
  const settle = () => {
    chart.querySelectorAll("[data-span]").forEach((bar) => {
      const tight = bar.firstElementChild.offsetWidth > bar.offsetWidth - 5;
      bar.classList.toggle("is-tight", tight);
      bar.classList.toggle("is-late", tight && bar.offsetLeft > field.offsetWidth / 2);
    });
  };
  settle();
  const resize = new ResizeObserver(settle);
  resize.observe(field);
  chart.querySelector("[data-days]").textContent = total.toLocaleString("en-US");

  const line = chart.querySelector("[data-line]"), read = chart.querySelector("[data-read]");
  const date = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Chicago" });
  const show = (event) => {
    const b = field.getBoundingClientRect(), share = Math.min(1, Math.max(0, (event.clientX - b.left) / b.width)), day = Math.round(share * total), [rise, set] = at(day), light = set - rise;
    line.style.left = `${share * 100}%`;
    read.textContent = `${date.format(new Date(start + day * DAY))}. Up ${Sun.label(rise)}, down ${Sun.label(set)}: ${Math.floor(light / 60)} h ${Math.round(light % 60)} min of light. Day ${(day + 1).toLocaleString("en-US")}.`;
    chart.classList.add("is-read");
  };
  const hide = () => { chart.classList.remove("is-read"); };
  field.addEventListener("pointermove", show, { passive: true });
  field.addEventListener("pointerdown", show, { passive: true });
  field.addEventListener("pointerleave", hide);
  return () => { resize.disconnect(); field.removeEventListener("pointermove", show); field.removeEventListener("pointerdown", show); field.removeEventListener("pointerleave", hide); };
});
