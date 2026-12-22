// One evening of commits. The posts are plain HTML; this makes them rise in the order they were made and reads out the nearest one.
import { listeners, still, whileSeen } from "figures/kit";

export function draw(figure) {
  const [on, off] = listeners(), field = figure.querySelector("[data-posts]"), read = figure.querySelector("[data-read]");
  const posts = Array.from(field.querySelectorAll("[data-post]")), quiet = read.textContent;
  let current = null;

  function show(post) {
    if (post === current) return;
    if (current) current.parentElement.classList.remove("is-read");
    current = post;
    if (post) post.parentElement.classList.add("is-read");
    read.textContent = post ? post.getAttribute("aria-label") : quiet;
  }
  const nearest = (event) => {
    const centre = (post) => { const box = post.getBoundingClientRect(); return box.left + box.width / 2; };
    show(posts.reduce((best, post) => (Math.abs(centre(post) - event.clientX) < Math.abs(centre(best) - event.clientX) ? post : best)));
  };
  on(field, "pointermove", nearest, { passive: true });
  on(field, "pointerdown", nearest, { passive: true });
  on(field, "pointerleave", (event) => { if (event.pointerType === "mouse") show(null); });
  on(field, "focusin", (event) => { if (event.target.matches("[data-post]")) show(event.target); });
  on(field, "focusout", () => show(null));

  if (field.contains(document.activeElement)) show(document.activeElement);
  if (still()) return off;
  figure.classList.add("is-waiting");
  const rested = whileSeen(field, { enter: () => { figure.classList.add("is-rising"); figure.classList.remove("is-waiting"); window.setTimeout(() => figure.classList.remove("is-rising"), 3600); } });
  return () => { off(); rested(); figure.classList.remove("is-waiting", "is-rising"); };
}
