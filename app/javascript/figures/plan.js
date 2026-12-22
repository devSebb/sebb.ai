// The planner behind the factory model. No DOM: it takes orders and gives back who runs what, where and when.
// Hours count from Monday 06:00. A step is [stage, hours].
export const STAGES = ["Extrude", "Print", "Laminate", "Cut"];
export const MACHINES = [
  { name: "Extruder 1", stage: 0, speed: 1 }, { name: "Extruder 2", stage: 0, speed: 0.8 },
  { name: "Press", stage: 1, speed: 1 }, { name: "Laminator", stage: 2, speed: 1 },
  { name: "Cutter 1", stage: 3, speed: 1 }, { name: "Cutter 2", stage: 3, speed: 0.75 }
];
// In the order they came in: hours of work at each stage, and the hour each one is due
export const ORDERS = [
  { id: 1, work: [7, 5, 0, 4], due: 74 }, { id: 2, work: [5, 0, 0, 3], due: 66 }, { id: 3, work: [6, 6, 4, 3], due: 70 },
  { id: 4, work: [4, 4, 0, 2], due: 22 }, { id: 5, work: [8, 0, 5, 4], due: 62 }, { id: 6, work: [3, 5, 3, 2], due: 30 },
  { id: 7, work: [6, 4, 0, 4], due: 46 }, { id: 8, work: [4, 6, 4, 3], due: 48 }, { id: 9, work: [5, 0, 4, 3], due: 38 },
  { id: 10, work: [3, 3, 0, 2], due: 18 }, { id: 11, work: [7, 5, 4, 3], due: 60 }, { id: 12, work: [4, 4, 3, 2], due: 40 }
];

// The first gap on a machine that a step of this length fits into, from `ready` on
function gap(busy, ready, length) {
  let start = ready;
  for (const [from, to] of busy) {
    if (start + length <= from) break;
    start = Math.max(start, to);
  }
  return start;
}

// sequence: "due" puts the soonest deadline first, "arrival" takes orders as they came in.
// stop: { machine, from, to }. keep: an earlier plan whose started steps stay where they are.
export function plan({ sequence = "due", stop = null, keep = null } = {}) {
  const busy = MACHINES.map((_, index) => (stop && stop.machine === index ? [[stop.from, stop.to]] : []));
  const book = (step) => { busy[step.machine].push([step.start, step.end]); busy[step.machine].sort((a, b) => a[0] - b[0]); };
  const steps = [], started = keep && stop ? keep.steps.filter((step) => step.start < stop.from) : [];
  started.forEach((step) => { steps.push({ ...step }); book(step); });

  const orders = [...ORDERS];
  if (sequence === "due") orders.sort((a, b) => a.due - b.due);
  for (const order of orders) {
    let ready = 0;
    order.work.forEach((hours, stage) => {
      if (!hours) return;
      const done = started.find((step) => step.order === order.id && step.stage === stage);
      if (done) { ready = done.end; return; }
      if (stop) ready = Math.max(ready, stop.from);
      const best = MACHINES.flatMap((machine, index) => {
        if (machine.stage !== stage) return [];
        const length = hours / machine.speed, start = gap(busy[index], ready, length);
        return [{ order: order.id, stage, machine: index, start, end: start + length }];
      }).reduce((a, b) => (b.end < a.end ? b : a));
      steps.push(best);
      book(best);
      ready = best.end;
    });
  }
  const finish = Object.fromEntries(ORDERS.map((order) => [order.id, Math.max(...steps.filter((step) => step.order === order.id).map((step) => step.end))]));
  const late = ORDERS.filter((order) => finish[order.id] > order.due).map((order) => ({ id: order.id, by: finish[order.id] - order.due }));
  return { steps, finish, late, end: Math.max(...Object.values(finish)) };
}
