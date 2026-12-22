// The factory model: plan.js decides, this file draws. Stop a machine and every block travels to its new place.
import { plan, MACHINES, ORDERS } from "figures/plan";
import { make, still, listeners, whileSeen } from "figures/kit";

const SPAN = 76, NOW = 12, REST = 24; // hours on the board, the moment a machine is stopped, and for how long
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday"];
const when = (hour) => { const h = hour + 6; return `${DAYS[Math.floor(h / 24)] || "Friday"} ${String(Math.floor(h % 24)).padStart(2, "0")}:00`; };
const lateBy = (hours) => (hours < 1 ? "less than an hour" : `${Math.round(hours)} ${Math.round(hours) === 1 ? "hour" : "hours"}`);

export function draw(figure) {
  const [on, off] = listeners(), find = (name) => figure.querySelector(`[data-${name}]`);
  const board = find("board"), read = find("read"), note = find("note"), chips = find("orders");
  const planned = plan(), blocks = new Map();
  let sequence = "due", stopped = null, now = planned, chosen = null, shown = false;

  const rows = MACHINES.map((machine, index) => {
    const row = make("div", "sched-row"), name = make("button", "sched-name", machine.name), track = make("div", "sched-track");
    name.type = "button";
    name.setAttribute("aria-pressed", "false");
    on(name, "click", () => { stopped = stopped === index ? null : index; if (sequence !== "due") sequence = "due"; update(); });
    row.append(name, track);
    board.append(row);
    return { row, name, track };
  });
  // Midnights, and the moment the machine stops
  for (let day = 0; day < 4; day += 1) {
    const mark = make("i", "sched-day", DAYS[day].slice(0, 3));
    mark.style.left = `${Math.max(0, day * 24 - 6) / SPAN * 100}%`;
    rows[0].track.append(mark);
  }
  const rest = make("span", "sched-stop", "Stopped");

  planned.steps.forEach((step) => {
    const block = make("span", "sched-step");
    block.append(make("b", "", String(step.order)));
    block.dataset.order = step.order;
    blocks.set(`${step.order}.${step.stage}`, block);
  });
  const buttons = ORDERS.map((order) => {
    const chip = make("button", "sched-chip", String(order.id));
    chip.type = "button";
    chip.setAttribute("aria-pressed", "false");
    on(chip, "click", () => choose(chosen === order.id ? null : order.id));
    chips.append(chip);
    return chip;
  });

  function place(step, moving) {
    const block = blocks.get(`${step.order}.${step.stage}`), track = rows[step.machine].track;
    const before = block.isConnected ? block.getBoundingClientRect() : null;
    track.append(block);
    block.style.left = `${step.start / SPAN * 100}%`;
    block.style.width = `${(step.end - step.start) / SPAN * 100}%`;
    block.classList.toggle("is-late", now.late.some((order) => order.id === step.order));
    if (!moving) return;
    const after = block.getBoundingClientRect(), delay = step.start * 7;
    if (!before) {
      block.animate([{ opacity: 0, transform: "translateY(-26px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
      return;
    }
    const x = before.left - after.left, y = before.top - after.top, grow = before.width / after.width;
    if (Math.abs(x) + Math.abs(y) < 1 && Math.abs(grow - 1) < 0.01) return;
    block.animate([{ transform: `translate(${x}px, ${y}px) scaleX(${grow})` }, { transform: "none" }], { duration: 820, delay, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
  }

  function choose(id) {
    chosen = id;
    board.classList.toggle("has-choice", id !== null);
    blocks.forEach((block) => block.classList.toggle("is-chosen", Number(block.dataset.order) === id));
    buttons.forEach((chip, index) => chip.setAttribute("aria-pressed", String(ORDERS[index].id === id)));
    if (id === null) { note.textContent = "Press an order to follow it across the floor."; return; }
    const { due } = ORDERS.find((order) => order.id === id), end = now.finish[id];
    note.textContent = `Order ${id}: due ${when(due)}, finished ${when(end)}, ${end > due ? `${lateBy(end - due)} late` : `${lateBy(due - end)} early`}.`;
  }

  function update() {
    const stop = stopped === null ? null : { machine: stopped, from: NOW, to: NOW + REST };
    now = plan({ sequence, stop, keep: stop ? planned : null });
    const seats = new Map(planned.steps.map((step) => [`${step.order}.${step.stage}`, `${step.machine}@${step.start}`]));
    const moving = shown && !still(), moved = now.steps.filter((step) => seats.get(`${step.order}.${step.stage}`) !== `${step.machine}@${step.start}`).length;
    now.steps.forEach((step) => place(step, moving));
    rows.forEach(({ row, name }, index) => { row.classList.toggle("is-stopped", index === stopped); name.setAttribute("aria-pressed", String(index === stopped)); });
    if (stop) {
      rows[stopped].track.append(rest);
      // Work already running is finished first
      const from = Math.max(NOW, ...now.steps.filter((step) => step.machine === stopped && step.start < NOW).map((step) => step.end));
      rest.style.left = `${from / SPAN * 100}%`;
      rest.style.width = `${(NOW + REST - from) / SPAN * 100}%`;
    } else rest.remove();
    figure.querySelectorAll("[data-sequence]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.sequence === sequence)));
    buttons.forEach((chip, index) => {
      const late = now.late.find((order) => order.id === ORDERS[index].id);
      chip.classList.toggle("is-late", Boolean(late));
      chip.setAttribute("aria-label", `Order ${ORDERS[index].id}, ${late ? `${lateBy(late.by)} late` : "on time"}`);
    });
    const good = `${ORDERS.length - now.late.length} of ${ORDERS.length} on time.`;
    if (stop) read.textContent = `${MACHINES[stopped].name} stops for a day. ${moved ? `${moved} steps moved. ` : ""}${now.late.length ? good : "Still 12 of 12 on time: its twin takes the work."}`;
    else read.textContent = sequence === "due" ? `${good} The soonest deadline goes first.` : `${good} Taken as they came in, the urgent ones wait in line.`;
    choose(chosen);
  }

  figure.querySelectorAll("[data-sequence]").forEach((button) => on(button, "click", () => { sequence = button.dataset.sequence; stopped = null; update(); }));
  on(board, "pointerover", (event) => { if (event.pointerType !== "mouse") return; const block = event.target.closest(".sched-step"); if (block) choose(Number(block.dataset.order)); });
  on(board, "pointerleave", (event) => { if (event.pointerType === "mouse") choose(null); });
  on(board, "click", (event) => { const block = event.target.closest(".sched-step"); if (block) choose(Number(block.dataset.order)); });

  figure.classList.add("is-drawn");
  const rested = whileSeen(board, { enter: () => { shown = true; update(); } });
  if (still()) { shown = true; update(); }
  return () => { off(); rested(); board.replaceChildren(); chips.replaceChildren(); figure.classList.remove("is-drawn"); };
}
