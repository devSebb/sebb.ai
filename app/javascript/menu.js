// The menu: a dialog that keeps the keyboard inside it while it is open.
import { registerInteraction } from "utils/lifecycle";

const FOCUSABLE = "a[href], button:not([disabled])";

function init() {
  const nav = document.querySelector("[data-nav]");
  const toggle = document.querySelector("[data-nav-toggle]");
  const overlay = document.querySelector("[data-menu-overlay]");
  const main = document.querySelector("main");
  if (!nav || !toggle || !overlay) return null;

  const links = Array.from(overlay.querySelectorAll("[data-menu-link]"));
  let isOpen = false;

  function set(open, { returnFocus = true } = {}) {
    if (open === isOpen) return;
    isOpen = open;
    overlay.classList.toggle("is-open", open);
    nav.classList.toggle("is-open", open);
    overlay.inert = !open;
    if (main) main.inert = open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Close" : "Menu";
    if (open) {
      document.addEventListener("keydown", onKeydown);
      if (links[0]) links[0].focus();
    } else {
      document.removeEventListener("keydown", onKeydown);
      if (returnFocus) toggle.focus();
    }
  }

  // The toggle closes the menu too, so it belongs to the loop
  function onKeydown(event) {
    if (event.key === "Escape") {
      set(false);
      return;
    }
    if (event.key !== "Tab") return;
    const items = [toggle, ...overlay.querySelectorAll(FOCUSABLE)];
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const onToggle = () => set(!isOpen);
  const onLink = () => set(false, { returnFocus: false });
  toggle.addEventListener("click", onToggle);
  links.forEach((link) => link.addEventListener("click", onLink));

  return () => {
    toggle.removeEventListener("click", onToggle);
    links.forEach((link) => link.removeEventListener("click", onLink));
    // A cached page must never come back with a half-open menu holding the keyboard
    set(false, { returnFocus: false });
  };
}

registerInteraction(init);

export { init };
