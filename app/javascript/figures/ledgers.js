// The finance model: invoices on the left, deals on the right, and a thread between the two that belong together.
// The threads hang and swing: a plucked string is one sine whose swing dies away. One has no deal, so it hangs loose.
import { listeners, make, still, whileSeen } from "figures/kit";

const RATE = { USD: 1, EUR: 1.08, GBP: 1.27 }, SIGN = { USD: "$", EUR: "€", GBP: "£" };
const BOOK = [
  { no: 1041, name: "Halden Coffee", code: "USD", amount: 12400, seat: 1 }, { no: 1042, name: "Brightwater", code: "EUR", amount: 18000, seat: 4 },
  { no: 1043, name: "Osprey Sports", code: "USD", amount: 7250, seat: 3 }, { no: 1044, name: "Linden Health", code: "GBP", amount: 9600, seat: 0 },
  { no: 1045, name: "Cobalt Studio", code: "USD", amount: 22100, seat: 2 }, { no: 1046, name: "No clear deal", code: "USD", amount: 3300, seat: null }
];
const STEPS = [1500, -900, 2200, -1300, 600];
const money = (value, code = "USD") => SIGN[code] + Math.round(value).toLocaleString("en-US");
const dollars = (row) => row.amount * RATE[row.code];

export function draw(figure) {
  const [on, off] = listeners(), find = (name) => figure.querySelector(`[data-${name}]`);
  const books = find("books"), svg = find("threads"), read = find("read"), note = find("note"), questions = find("questions");
  const rows = BOOK.map((row) => ({ ...row, edits: 0, swing: 0, struck: 0, pulse: null })), calm = still();
  let frame = null, frameBox = "";

  rows.forEach((row) => {
    row.left = make("button", "plate");
    row.left.type = "button";
    row.left.dataset.row = row.no;
    row.left.append(make("span", "", row.seat === null ? "No order number" : `Invoice ${row.no}`), make("b", "", money(row.amount, row.code)));
    find("left").append(row.left);
    on(row.left, "click", () => correct(row));
  });
  rows.filter((row) => row.seat !== null).sort((a, b) => a.seat - b.seat).forEach((row) => {
    row.right = make("div", "plate is-deal");
    row.right.append(make("span", "", row.name), make("b", "", money(dollars(row))));
    find("right").append(row.right);
  });
  const waiting = make("div", "plate is-waiting", "Waiting for a person");
  find("right").append(waiting);

  const SVG = "http://www.w3.org/2000/svg";
  rows.forEach((row) => {
    for (const kind of ["shade", "thread", "spark"]) {
      row[kind] = document.createElementNS(SVG, kind === "spark" ? "circle" : "path");
      row[kind].setAttribute("class", kind);
      if (kind === "spark") row[kind].setAttribute("r", 5);
      svg.append(row[kind]);
    }
  });

  function measure() {
    const box = books.getBoundingClientRect();
    frame = { width: box.width, height: box.height };
    frameBox = `0 0 ${box.width} ${box.height}`;
    svg.setAttribute("viewBox", frameBox);
    rows.forEach((row) => {
      const a = row.left.getBoundingClientRect(), b = row.right && row.right.getBoundingClientRect();
      row.from = [a.right - box.left, a.top + a.height / 2 - box.top];
      row.to = b ? [b.left - box.left, b.top + b.height / 2 - box.top] : null;
    });
  }

  function hang(t) {
    if (!frame) return;
    rows.forEach((row) => {
      const age = (t - row.struck) / 1000, swing = calm ? 0 : row.swing * Math.exp(-age * 2.4) * Math.cos(age * 21), breath = calm ? 0 : Math.sin(t / 1300 + row.no) * 1.6;
      const [x1, y1] = row.from;
      let path, at;
      if (row.to) {
        const [x2, y2] = row.to, span = x2 - x1, sag = 10 + span * 0.05 + breath + swing;
        const p = [[x1, y1], [x1 + span * 0.42, y1 + sag * 2], [x1 + span * 0.58, y2 + sag * 2], [x2, y2]];
        path = `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`;
        at = (k) => [0, 1].map((axis) => (1 - k) ** 3 * p[0][axis] + 3 * (1 - k) ** 2 * k * p[1][axis] + 3 * (1 - k) * k * k * p[2][axis] + k ** 3 * p[3][axis]);
      } else {
        // A loose end: it leaves the plate, then falls and sways like a pendulum
        const drop = Math.min(frame.height - y1 + 8, 44), sway = calm ? 0 : Math.sin(t / 1100) * 9 + swing;
        const reach = Math.min(46, frame.width * 0.08);
        path = `M${x1} ${y1}C${x1 + reach} ${y1} ${x1 + reach + sway * 0.4} ${y1 + drop * 0.4} ${x1 + reach + sway} ${y1 + drop}`;
      }
      row.thread.setAttribute("d", path);
      row.shade.setAttribute("d", path);
      if (row.pulse !== null) {
        const k = Math.min(1, (t - row.pulse) / 850);
        const [x, y] = at(k * k * (3 - 2 * k));
        row.spark.setAttribute("cx", x); row.spark.setAttribute("cy", y);
        row.spark.classList.add("is-on");
        if (k === 1) { row.pulse = null; row.spark.classList.remove("is-on"); arrive(row); }
      }
    });
  }

  function arrive(row) {
    row.right.lastChild.textContent = money(dollars(row));
    row.right.classList.remove("is-new"); void row.right.offsetWidth; row.right.classList.add("is-new");
    row.swing = 9; row.struck = performance.now();
  }
  function light(chosen) {
    books.classList.toggle("has-choice", Boolean(chosen));
    rows.forEach((row) => { for (const part of [row.left, row.right, row.thread]) if (part) part.classList.toggle("is-chosen", Boolean(chosen && chosen.includes(row))); });
    waiting.classList.toggle("is-chosen", Boolean(chosen && chosen.some((row) => row.seat === null)));
  }

  function correct(row) {
    light([row]);
    questions.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", "false"));
    row.struck = performance.now(); row.swing = 16;
    if (row.seat === null) {
      read.textContent = "No clear deal, so it doesn't guess.";
      note.textContent = `${money(row.amount)} stays on the list until a person says where it belongs.`;
      return;
    }
    const before = row.amount;
    row.amount += STEPS[row.edits++ % STEPS.length];
    row.left.lastChild.textContent = money(row.amount, row.code);
    read.textContent = `${row.name} now reads ${money(dollars(row))} on both sides.`;
    note.textContent = `Invoice ${row.no}: ${money(before, row.code)} became ${money(row.amount, row.code)}${row.code === "USD" ? "" : `, at the locked rate of ${RATE[row.code]}`}. Before and after are both kept.`;
    if (calm) arrive(row); else row.pulse = performance.now() + 120;
  }

  const ASK = [
    ["How much is matched?", () => { const found = rows.filter((row) => row.seat !== null); return [found, `${money(found.reduce((sum, row) => sum + dollars(row), 0))} across ${found.length} deals.`, "Would have been: SELECT, two JOINs, a SUM and a currency table."]; }],
    ["What wasn't in dollars?", () => { const found = rows.filter((row) => row.code !== "USD"); return [found, `${found.map((row) => row.name).join(" and ")}: ${money(found.reduce((sum, row) => sum + dollars(row), 0))} after conversion.`, "Would have been: a WHERE on the currency, joined to that period's rates."]; }],
    ["What needs a person?", () => { const found = rows.filter((row) => row.seat === null); return [found, `One line, ${money(found[0].amount)}. It has no order number.`, "Would have been: a LEFT JOIN, looking for the rows that found nothing."]; }]
  ];
  ASK.forEach(([question, answer]) => {
    const button = make("button", "", question);
    button.type = "button"; button.dataset.ask = ""; button.setAttribute("aria-pressed", "false");
    on(button, "click", () => {
      questions.querySelectorAll("button").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      const [found, words, sql] = answer();
      light(found); read.textContent = words; note.textContent = sql;
      found.forEach((row, index) => { row.struck = performance.now() + index * 60; row.swing = 7; });
    });
    questions.append(button);
  });

  read.textContent = "Five matched, one waiting for a person.";
  note.textContent = "Rates and names are invented.";
  figure.classList.add("is-drawn");
  const resize = new ResizeObserver(() => { measure(); hang(performance.now()); });
  resize.observe(books);
  const rested = whileSeen(books, {
    enter: () => rows.forEach((row, index) => { row.struck = performance.now() + index * 90; row.swing = 22; }),
    frame: calm ? null : (t) => hang(t)
  });
  return () => { off(); rested(); resize.disconnect(); svg.replaceChildren(); questions.replaceChildren(); figure.querySelectorAll(".plate").forEach((plate) => plate.remove()); figure.classList.remove("is-drawn"); };
}
