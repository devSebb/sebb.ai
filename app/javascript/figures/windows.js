// The windows onto the systems sort themselves under a pointer. A phone has none, so there
// it is the window crossing the middle of the screen that does it.
export function draw(list) {
  if (window.matchMedia("(hover: hover)").matches) return () => {};
  const sight = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle("is-near", entry.isIntersecting));
  }, { rootMargin: "-38% 0px -38% 0px" });
  list.querySelectorAll("li").forEach((item) => sight.observe(item));
  return () => sight.disconnect();
}
