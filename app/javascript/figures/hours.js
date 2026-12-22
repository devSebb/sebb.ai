// Two skies, one over Austin and one over the reader, on one clock. Each is drawn from the sun's real height there today.
// The band where they overlap is when both are at their desks.
import "light/sun";
import { listeners, make } from "figures/kit";

const PLACES = [
  ["Austin", "America/Chicago", 30.27, -97.74], ["San Francisco", "America/Los_Angeles", 37.77, -122.42], ["New York", "America/New_York", 40.71, -74.01],
  ["Mexico City", "America/Mexico_City", 19.43, -99.13], ["Bogotá", "America/Bogota", 4.71, -74.07], ["Quito", "America/Guayaquil", -0.18, -78.47], ["São Paulo", "America/Sao_Paulo", -23.55, -46.63],
  ["London", "Europe/London", 51.51, -0.13], ["Madrid", "Europe/Madrid", 40.42, -3.7], ["Berlin", "Europe/Berlin", 52.52, 13.4], ["Dubai", "Asia/Dubai", 25.2, 55.27],
  ["Bengaluru", "Asia/Kolkata", 12.97, 77.59], ["Singapore", "Asia/Singapore", 1.35, 103.82], ["Tokyo", "Asia/Tokyo", 35.68, 139.69], ["Sydney", "Australia/Sydney", -33.87, 151.21]
];
const OPEN = 9, CLOSE = 18, HOUR = 36e5, RAD = Math.PI / 180;
const pad = (hour) => `${String(Math.floor(((hour % 24) + 24) % 24)).padStart(2, "0")}:${String(Math.round((((hour % 1) + 1) % 1) * 60)).padStart(2, "0")}`;

// How many hours a place is ahead of Greenwich at one moment
function ahead(zone, date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(date).map((part) => [part.type, Number(part.value)]));
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - Math.floor(date.getTime() / 6e4) * 6e4) / 9e5) / 4;
}
// The sine of the sun's height, from latitude, the day of the year and the local solar hour
function sine(place, ms) {
  const day = (ms - Date.UTC(new Date(ms).getUTCFullYear(), 0, 0)) / 864e5, tilt = -23.44 * RAD * Math.cos(2 * Math.PI * (day + 10) / 365.25);
  const angle = ((ms / HOUR) % 24 - 12 + place[3] / 15) * 15 * RAD;
  return Math.sin(place[2] * RAD) * Math.sin(tilt) + Math.cos(place[2] * RAD) * Math.cos(tilt) * Math.cos(angle);
}

export function draw(figure) {
  const [on, off] = listeners(), find = (name) => figure.querySelector(`[data-${name}]`);
  const skies = find("skies"), choice = find("place"), read = find("read"), now = new Date();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  PLACES.forEach(([name], index) => { const option = make("option", "", name); option.value = index; choice.append(option); });
  // Start with the reader's own clock: the same zone, or else the nearest place that keeps the same time
  const mine = ahead("America/Chicago", now), theirs = ahead(zone, now);
  let guess = PLACES.findIndex((place) => place[1] === zone);
  if (guess < 0) guess = PLACES.reduce((best, place, index) => (Math.abs(ahead(place[1], now) - theirs) < Math.abs(ahead(PLACES[best][1], now) - theirs) ? index : best), 0);
  choice.value = guess;

  const rows = [make("div", "sky"), make("div", "sky")].map((row) => {
    const canvas = make("canvas"), label = make("span", "sky-name"), desk = make("i", "sky-desk"), line = make("i", "sky-now");
    row.append(canvas, desk, line, label);
    skies.append(row);
    return { row, canvas, label, desk, line };
  });
  const both = make("i", "sky-both");
  skies.append(both);
  figure.classList.add("is-drawn");

  // Midnight to midnight in Austin, on both rows
  const start = Math.floor((now.getTime() + mine * HOUR) / 864e5) * 864e5 - mine * HOUR;
  function paint(row, place) {
    const width = 288, ctx = row.canvas.getContext("2d");
    row.canvas.width = width; row.canvas.height = 1;
    for (let x = 0; x < width; x += 1) {
      const s = sine(place, start + (x + 0.5) / width * 24 * HOUR), day = Math.min(1, Math.max(0, (s + 0.12) / 0.3)), high = Math.min(1, Math.max(0, s / 0.8));
      const night = [16, 18, 26], low = [232, 98, 44], noon = [255, 236, 205];
      const glow = low.map((v, i) => v + (noon[i] - v) * Math.min(1, high * 2.6 + Math.max(0, day - 0.72) * 1.4));
      ctx.fillStyle = `rgb(${night.map((v, i) => Math.round(v + (glow[i] - v) * day)).join(",")})`;
      ctx.fillRect(x, 0, 1, 1);
    }
  }
  function show() {
    const place = PLACES[choice.value], gapHours = ahead(place[1], now) - mine, at = (hour) => `${hour / 24 * 100}%`;
    paint(rows[0], PLACES[0]); paint(rows[1], place);
    rows[1].row.hidden = Number(choice.value) === 0;
    const local = (index, moment) => pad(((moment.getTime() - start) / HOUR) + (index ? gapHours : 0));
    rows.forEach((row, index) => {
      const shift = index ? -gapHours : 0;
      row.label.textContent = `${index ? place[0] : "Austin"}, ${local(index, now)}`;
      // The desk hours can wrap past midnight in Austin, so the nearest day is shown
      const open = ((OPEN + shift) % 24 + 24) % 24;
      row.desk.style.left = at(open); row.desk.style.width = at(Math.min(CLOSE - OPEN, 24 - open));
      row.line.style.left = at((now.getTime() - start) / HOUR);
    });
    // The overlap, looking at the reader's day before, the same day and the day after
    let from = 0, to = 0;
    for (const day of [-24, 0, 24]) {
      const a = Math.max(OPEN, OPEN - gapHours + day), b = Math.min(CLOSE, CLOSE - gapHours + day);
      if (b - a > to - from) { from = a; to = b; }
    }
    const shared = to - from;
    both.style.left = at(from); both.style.width = at(shared); both.hidden = shared <= 0;
    if (Number(choice.value) === 0) read.textContent = "Same city, same sun. Let's meet.";
    else if (gapHours === 0) read.textContent = `${place[0]} keeps Austin's hours. We share the whole day.`;
    else if (shared > 0) read.textContent = `We share ${shared % 1 ? shared.toFixed(1) : shared} working ${shared === 1 ? "hour" : "hours"}: ${pad(from + gapHours)} to ${pad(to + gapHours)} for you.`;
    else read.textContent = `Our working days don't touch. Your ${pad(OPEN)} is my ${pad(OPEN - gapHours)}, so we'd agree on an hour.`;
  }
  on(choice, "change", show);
  show();
  return () => { off(); skies.replaceChildren(); choice.replaceChildren(); figure.classList.remove("is-drawn"); };
}
