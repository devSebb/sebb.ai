// The send button acknowledges the message while it is on its way.
function init(section) {
  const form = section.querySelector("[data-contact-form]");
  const button = section.querySelector("[data-contact-submit]");
  if (!form || !button) return { destroy() {} };

  const label = button.value;
  const onSubmit = () => {
    button.value = "Sending…";
    button.disabled = true;
  };
  // The Back button can restore this page exactly as it was left
  const onShow = () => {
    button.value = label;
    button.disabled = false;
  };
  form.addEventListener("submit", onSubmit);
  window.addEventListener("pageshow", onShow);

  return {
    destroy() {
      form.removeEventListener("submit", onSubmit);
      window.removeEventListener("pageshow", onShow);
    }
  };
}

export { init };
