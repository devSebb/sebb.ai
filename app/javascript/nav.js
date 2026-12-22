// The top bar: clear over the first screen, solid once the page moves, out of the way
// while reading down and back as soon as the visitor scrolls up.
import { registerInteraction } from "utils/lifecycle";

function init() {
  const nav = document.querySelector("[data-nav]");
  if (!nav) return null;
  let last = window.scrollY;

  function update() {
    const y = Math.max(0, window.scrollY);
    nav.classList.toggle("is-bar", y > 24);
    if (y <= 24) nav.classList.remove("is-away");
    else if (Math.abs(y - last) > 6) nav.classList.toggle("is-away", y > last);
    if (Math.abs(y - last) > 6) last = y;
  }

  update();
  window.addEventListener("scroll", update, { passive: true });
  return () => {
    window.removeEventListener("scroll", update);
    nav.classList.remove("is-bar", "is-away");
  };
}

registerInteraction(init);

export { init };
