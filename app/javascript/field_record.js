// Field record: the copy control, the Release button and the phone action bar, then the
// entry motion once GSAP and ScrollTrigger arrive from the CDN. The HTML is already the
// finished page at rest; nothing here is needed to read it.
//
// Tokens move with the Web Animations API, so Release works with the CDN blocked. A token
// always lives in the tray where it rests: while it travels it is pinned to its grid cell,
// so no other token reflows, and it changes tray only when it lands.

(() => {
  const EMAIL = "contact@sebb.ai";
  const GSAP_CDN = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/";
  const POWER2_IN_OUT = "cubic-bezier(.45,0,.55,1)";
  const POWER3_OUT = "cubic-bezier(.33,1,.68,1)";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const settlers = [];

  // ---------- copy the address ----------
  function initCopy(button) {
    const note = button.closest("[data-act]").querySelector("[data-copy-note]");
    let timer = 0;

    button.addEventListener("click", async () => {
      const address = document.createElement("span");
      address.textContent = EMAIL;
      try {
        await navigator.clipboard.writeText(EMAIL);
      } catch {
        // Refused or unavailable: show the address, selected, in the line kept for it.
        note.replaceChildren("Select and copy: ", address);
        window.getSelection().selectAllChildren(address);
        return;
      }
      address.className = "sr";
      address.textContent = `${EMAIL} copied`;
      note.replaceChildren(address);
      button.classList.add("is-done");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => button.classList.remove("is-done"), 2000);
    });
  }

  // ---------- the order board ----------
  function initBoard(board) {
    const trays = {};
    board.querySelectorAll("[data-tray]").forEach((tray) => { trays[tray.dataset.tray] = tray; });
    const tokens = Array.from(board.querySelectorAll(".tok")).sort((a, b) => a.dataset.order - b.dataset.order);
    const held = new Set(tokens.filter((token) => token.classList.contains("held")));
    const ready = tokens.filter((token) => !held.has(token));
    const button = board.querySelector("[data-release]");
    const line = board.querySelector("[data-release-line]");
    const note = board.querySelector("[data-held-note]");
    const tally = {};
    board.querySelectorAll("[data-tally]").forEach((el) => { tally[el.dataset.tally] = el; });
    const restLine = line.textContent;
    const moving = new Set();
    const starting = new Set();
    // rest: 21 wait in Prepare. staged: all 29 in Read, waiting for the board to scroll in.
    // day: the day is replaying. released: the 21 are in (or on their way to) Release.
    let phase = "rest";
    let width = window.innerWidth;

    function setTallies(reviewed, readyCount, heldCount) {
      tally.reviewed.textContent = reviewed;
      tally.ready.textContent = readyCount;
      tally.held.textContent = heldCount;
    }

    function setButton(state) {
      button.textContent = state === "released" ? "Run the day again" : "Release 21 orders";
      button.classList.toggle("is-outline", state !== "ready");
    }

    function stopMoving() {
      starting.forEach((timer) => window.clearTimeout(timer));
      starting.clear();
      moving.forEach((animation) => {
        animation.onfinish = null;
        animation.cancel();
      });
      moving.clear();
      line.getAnimations().forEach((animation) => animation.cancel());
      tokens.forEach((token) => {
        token.style.gridArea = "";
        token.style.willChange = "";
      });
      board.querySelectorAll(".is-source").forEach((stage) => stage.classList.remove("is-source"));
    }

    // The finished arrangement of the current phase, at once.
    function rest() {
      stopMoving();
      if (phase !== "released") phase = "rest";
      trays.read.replaceChildren();
      trays.verify.replaceChildren(...held);
      trays.prepare.replaceChildren(...(phase === "released" ? [] : ready));
      trays.release.replaceChildren(...(phase === "released" ? ready : []));
      held.forEach((token) => token.classList.add("held"));
      setTallies(29, 21, 8);
      note.classList.remove("is-off");
      setButton(phase === "released" ? "released" : "ready");
    }

    // A tray's cells, measured once: `at(index)` is where cell `index` sits on screen,
    // filling left to right, top to bottom.
    function cells(tray) {
      const style = getComputedStyle(tray);
      const tracks = style.gridTemplateColumns.split(" ");
      const step = parseFloat(tracks[0]) + parseFloat(style.columnGap);
      const box = tray.getBoundingClientRect();
      return {
        cols: tracks.length,
        at: (index) => ({
          x: box.left + (index % tracks.length) * step,
          y: box.top + Math.floor(index / tracks.length) * step
        })
      };
    }

    // Fix each token to the cell it occupies, so tokens leaving never reflow the rest.
    // Reads come before writes, so nothing forces a layout between them.
    function pin(tray) {
      const grid = cells(tray);
      const pinned = Array.from(tray.children).map((token, index) => ({ token, from: grid.at(index) }));
      pinned.forEach(({ token }, index) => {
        token.style.gridArea = `${Math.floor(index / grid.cols) + 1} / ${(index % grid.cols) + 1}`;
      });
      tray.closest(".stage").classList.add("is-source");
      return pinned;
    }

    // After `delay`, move a token from `from` through `stops`, one leg each, then land it in
    // `tray`. Each token starts in its own small task, so a run never blocks the page at once.
    function travel({ token, from }, stops, tray, { leg, easing, delay, onLand }) {
      const frames = [{ transform: "none", easing }].concat(stops.map(({ x, y }) => (
        { transform: `translate(${x - from.x}px, ${y - from.y}px)`, easing }
      )));
      const timer = window.setTimeout(() => {
        starting.delete(timer);
        token.style.willChange = "transform";
        const animation = token.animate(frames, { duration: leg * stops.length, fill: "forwards" });
        moving.add(animation);
        animation.onfinish = () => {
          moving.delete(animation);
          token.style.gridArea = "";
          token.style.willChange = "";
          tray.append(token);
          animation.cancel();
          onLand();
        };
      }, delay);
      starting.add(timer);
    }

    // All 29 back in Read, in order, before the day replays.
    function stage() {
      stopMoving();
      phase = "staged";
      trays.read.replaceChildren(...tokens);
      trays.verify.replaceChildren();
      trays.prepare.replaceChildren();
      trays.release.replaceChildren();
      tokens.forEach((token) => token.classList.remove("held"));
      setTallies(0, 0, 0);
      note.classList.add("is-off");
      setButton("waiting");
    }

    function play() {
      if (phase !== "staged") return;
      phase = "day";
      const match = cells(trays.match);
      const verify = cells(trays.verify);
      const prepare = cells(trays.prepare);
      const starts = pin(trays.read);
      const count = { held: 0, ready: 0 };
      let landed = 0;

      starts.forEach((start, order) => {
        const { token } = start;
        const isHeld = held.has(token);
        const index = isHeld ? count.held++ : count.ready++;
        // Through Match and Verify on their first row, then to the next free cell where it rests.
        const stops = [match.at(index % match.cols), verify.at(isHeld ? index : index % verify.cols)];
        if (!isHeld) stops.push(prepare.at(index));

        travel(start, stops, isHeld ? trays.verify : trays.prepare, {
          leg: 360,
          easing: POWER2_IN_OUT,
          delay: order * 90,
          onLand() {
            landed += 1;
            if (isHeld) {
              token.classList.add("held");
              note.classList.remove("is-off");
            }
            const heldNow = trays.verify.children.length;
            setTallies(landed, landed - heldNow, heldNow);
            if (landed === tokens.length) {
              trays.read.closest(".stage").classList.remove("is-source");
              phase = "rest";
              setButton("ready");
            }
          }
        });
      });
    }

    function release() {
      if (phase !== "rest") rest();
      phase = "released";
      setButton("released");
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      line.textContent = `Released by you at ${time}. 8 custom orders are still held.`;

      if (reduced.matches) {
        rest();
        return;
      }
      line.animate([{ opacity: 0 }, { opacity: 1 }], 200);
      const target = cells(trays.release);
      const starts = pin(trays.prepare);
      starts.forEach((start, index) => {
        travel(start, [target.at(index)], trays.release, {
          leg: 420,
          easing: POWER3_OUT,
          delay: index * 35,
          onLand() {
            if (!trays.prepare.children.length) trays.prepare.closest(".stage").classList.remove("is-source");
          }
        });
      });
    }

    function runAgain() {
      line.textContent = restLine;
      phase = "rest";
      if (reduced.matches) {
        rest();
        return;
      }
      stage();
      play();
    }

    button.addEventListener("click", () => (phase === "released" ? runAgain() : release()));

    window.addEventListener("resize", () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      if (phase === "staged") stage();
      else rest();
    });

    settlers.push(rest);

    return { stage, play };
  }

  // ---------- phone action bar ----------
  function initDock(dock) {
    const heroActions = document.querySelector(".hero [data-act]");
    const close = document.querySelector("[data-close]");
    let pastHero = false;
    let atClose = false;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === close) atClose = entry.isIntersecting;
        else pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      });
      const show = pastHero && !atClose;
      dock.classList.toggle("is-on", show);
      dock.inert = !show;
    });
    observer.observe(heroActions);
    observer.observe(close);
  }

  // ---------- entry motion (GSAP + ScrollTrigger) ----------
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  // Set a piece up only while its section is still below the screen; otherwise it stays at rest.
  function unseen(el) {
    return el && el.closest("section").getBoundingClientRect().top > window.innerHeight;
  }

  function moneyText(value) {
    return value < 0 ? `−$${Math.abs(value).toLocaleString("en-US")}` : `$${value}`;
  }

  function setupEntries(boardControls) {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    if (reduced.matches) return;

    function onEntry(trigger, start, play) {
      const entry = ScrollTrigger.create({
        trigger, start, once: true,
        onEnter: () => { if (!reduced.matches) play(); }
      });
      settlers.push(() => entry.kill());
    }

    const board = document.querySelector("[data-board]");
    if (boardControls && unseen(board)) {
      boardControls.stage();
      onEntry(board, "top 70%", boardControls.play);
    }

    const levers = document.querySelector("[data-levers]");
    if (unseen(levers)) {
      const cells = levers.querySelectorAll(".cells .on");
      const [credits, company] = levers.querySelectorAll("[data-count]");
      const total = { credits: Number(credits.dataset.count), company: Number(company.dataset.count) };
      const progress = { value: 0 };
      const show = () => {
        credits.textContent = Math.round(total.credits * progress.value).toLocaleString("en-US");
        company.textContent = moneyText(Math.round(total.company * progress.value));
      };
      gsap.set(cells, { scale: 0 });
      show();
      const timeline = gsap.timeline({ paused: true })
        .to(cells, { scale: 1, duration: 0.3, stagger: 0.06, ease: "power2.out" })
        .to(progress, { value: 1, duration: 0.9, ease: "power2.out", onUpdate: show });
      onEntry(levers, "top 75%", () => timeline.play());
      settlers.push(() => timeline.pause().progress(1));
    }

    const schedule = document.querySelector("[data-schedule]");
    if (unseen(schedule)) {
      const flag = schedule.querySelector(".flag");
      const timeline = gsap.timeline({ paused: true })
        .fromTo(flag, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "power2.out" }, 0);
      // 60 ms a week, linear, so the bars draw at one speed and their lengths compare.
      let at = 0;
      schedule.querySelectorAll(".seg").forEach((seg) => {
        const duration = Number(seg.style.getPropertyValue("--len")) * 0.06;
        timeline.fromTo(seg.querySelector("i"), { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration, ease: "none" }, at);
        const text = seg.querySelector("b");
        if (text) timeline.fromTo(text, { opacity: 0 }, { opacity: 1, duration: 0.15 }, at + duration - 0.05);
        at += duration;
      });
      timeline.progress(0);
      onEntry(schedule, "top 80%", () => timeline.play());
      settlers.push(() => timeline.pause().progress(1));
    }
  }

  function loadMotion(boardControls) {
    const late = new Promise((resolve, reject) => { window.setTimeout(reject, 4000); });
    const scripts = loadScript(`${GSAP_CDN}gsap.min.js`).then(() => loadScript(`${GSAP_CDN}ScrollTrigger.min.js`));
    Promise.race([scripts, late]).then(() => {
      if (window.gsap && window.ScrollTrigger) setupEntries(boardControls);
    }, () => {
      // Blocked, failed or slower than 4 s: the page stays exactly as the HTML wrote it.
    });
  }

  document.querySelectorAll("[data-copy]").forEach(initCopy);
  const board = document.querySelector("[data-board]");
  const boardControls = board && initBoard(board);
  document.documentElement.classList.add("js");
  const dock = document.querySelector("[data-dock]");
  if (dock) initDock(dock);
  const settleMotion = () => settlers.forEach((settle) => settle());
  window.addEventListener("beforeprint", settleMotion);
  reduced.addEventListener("change", () => { if (reduced.matches) settleMotion(); });
  loadMotion(boardControls);
})();
