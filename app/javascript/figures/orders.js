// The order model: the 29 orders of one real day, rolling through five gates. The three rules are switches.
// With all of them on it ends as the real day did: 21 prepared, 8 held. Without one, it ends as it would have.
import { listeners, make, still, whileSeen } from "figures/kit";

const COUNT = 29, HELD = [4, 7, 11, 12, 17, 20, 24, 27]; // which ones asked for something the agent couldn't verify
const GATES = [0.17, 0.33, 0.49, 0.65, 0.81], TRACK = 0.24; // where the gates stand, and how high the orders roll

export function draw(figure) {
  const [on, off] = listeners(), find = (name) => figure.querySelector(`[data-${name}]`);
  const line = find("line"), read = find("read"), send = find("send"), again = find("again"), calm = still();
  const rules = { verify: true, once: true, release: true };
  let orders = [], size = 14, pile = 5, timer = 0, run = 0;
  figure.classList.add("is-drawn");

  // The seat an order ends in: `zone` starts at a share of the board, and fills in columns from the floor up
  function seat(zone, index, high) {
    const { clientWidth: w, clientHeight: h } = line, step = size * 1.32;
    return [zone * w + size * 0.7 + Math.floor(index / high) * step, h - size * 1.15 - (index % high) * step];
  }
  const roll = (order, points, times, options) => {
    const frames = points.map(([x, y], index) => ({ transform: `translate(${x}px, ${y}px)`, offset: times[index], easing: index === points.length - 2 ? "cubic-bezier(.5,0,.9,.6)" : "cubic-bezier(.4,0,.4,1)" }));
    const [x, y] = points[points.length - 1];
    order.style.transform = `translate(${x}px, ${y}px)`;
    if (!calm) order.animate(frames, { fill: "backwards", ...options });
  };

  function day() {
    window.clearTimeout(timer);
    run += 1;
    const mine = run;
    orders.forEach((order) => order.remove());
    orders = [];
    send.hidden = true;
    const w = line.clientWidth;
    pile = (w < 600 ? 6 : 5) + (rules.once ? 0 : 2);
    size = Math.max(8, w * (w < 600 ? 0.028 : 0.0225)) / (rules.once ? 1 : 1.4); // twice the orders need smaller pieces
    line.style.setProperty("--pile", `${size * 1.32 * pile + size * 0.4}px`);
    line.style.setProperty("--size", `${size}px`);
    const track = line.clientHeight * TRACK;
    const seats = { held: 0, ready: 0, sent: 0 }, passes = rules.once ? 1 : 2;
    let latest = 0;

    for (let pass = 0; pass < passes; pass += 1) {
      for (let no = 1; no <= COUNT; no += 1) {
        const doubtful = HELD.includes(no), held = doubtful && rules.verify;
        if (pass && held) continue; // a second run meets the same held orders and leaves them
        const order = make("i", "order");
        if (doubtful) order.classList.add("is-doubtful");
        if (pass) order.classList.add("is-double");
        line.append(order);
        orders.push(order);
        const start = [-size * 2, track], zone = held ? "held" : rules.release ? "ready" : "sent";
        const end = seat({ held: 0.41, ready: rules.once ? 0.625 : 0.575, sent: 0.83 }[zone], seats[zone]++, pile);
        const gate = (index) => [GATES[index] * w - size / 2, track], delay = (pass * COUNT + no) * (rules.once ? 105 : 62), length = held ? 1900 : 2600;
        latest = Math.max(latest, delay + length);
        if (held) roll(order, [start, gate(0), gate(1), gate(2), gate(2), [end[0], end[1]]], [0, 0.2, 0.42, 0.62, 0.78, 1], { duration: length, delay });
        else if (zone === "ready") roll(order, [start, gate(0), gate(1), gate(2), gate(3), end], [0, 0.17, 0.36, 0.56, 0.8, 1], { duration: length, delay });
        else roll(order, [start, gate(0), gate(1), gate(2), gate(3), gate(4), end], [0, 0.14, 0.3, 0.46, 0.64, 0.82, 1], { duration: length, delay });
        order.dataset.zone = zone;
      }
    }
    read.textContent = calm ? "" : "29 new orders.";
    timer = window.setTimeout(() => { if (mine === run) finish(); }, calm ? 0 : latest);
  }

  function finish() {
    const ready = orders.filter((order) => order.dataset.zone === "ready").length, prepared = rules.verify ? 21 : 29;
    const wrong = !rules.verify ? "8 of them hold a line nobody could verify." : "";
    if (rules.verify && rules.once && rules.release) read.textContent = "21 prepared, 8 held with a reason. Now it waits for a person.";
    else if (!rules.release) read.textContent = `${orders.filter((order) => order.dataset.zone === "sent").length} sent to print, and nobody looked. ${wrong || (rules.once ? "It worked today." : "21 of them are doubles.")}`;
    else if (!rules.once) read.textContent = `A second run prepared the same ${prepared} again. ${prepared} customers would get two. ${wrong}`;
    else read.textContent = `29 prepared, none held. ${wrong}`;
    send.hidden = !ready;
    send.textContent = `Release the ${ready} orders`;
  }

  on(send, "click", () => {
    const leaving = orders.filter((order) => order.dataset.zone === "ready");
    leaving.forEach((order, index) => {
      const now = new DOMMatrix(getComputedStyle(order).transform), end = seat(0.83, index, pile);
      order.dataset.zone = "sent";
      roll(order, [[now.e, now.f], [GATES[4] * line.clientWidth - size / 2, line.clientHeight * TRACK], end], [0, 0.5, 1], { duration: 1100, delay: index * 45 });
    });
    const clean = rules.verify && rules.once;
    read.textContent = clean ? "Released by a person. That's the only way anything ships." : "You released it. Would you have spotted what's wrong?";
    send.hidden = true;
    again.focus({ preventScroll: true });
  });
  on(again, "click", day);
  figure.querySelectorAll("[data-rule]").forEach((button) => on(button, "click", () => {
    const rule = button.dataset.rule;
    rules[rule] = !rules[rule];
    button.setAttribute("aria-checked", String(rules[rule]));
    line.classList.toggle(`no-${rule}`, !rules[rule]);
    day();
  }));

  let known = line.clientWidth;
  const resize = new ResizeObserver(() => { if (Math.abs(line.clientWidth - known) > 2 && orders.length) { known = line.clientWidth; day(); } });
  resize.observe(line);
  const rested = whileSeen(line, { enter: day });
  return () => { window.clearTimeout(timer); run += 1; off(); rested(); resize.disconnect(); orders.forEach((order) => order.remove()); figure.classList.remove("is-drawn"); };
}
