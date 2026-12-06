(() => {
  const section = document.querySelector("[data-byg-focus]");
  if (!section) return;

  const canvas = section.querySelector("canvas");
  const poster = section.querySelector("[data-focus-poster]");
  const caption = section.querySelector("[data-focus-caption]");
  const options = section.querySelectorAll("[data-focus-step]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const assetBase = new URL(".", poster.src);
  let active;
  let engine;

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  function enableCamera() {
    if (engine || motion.matches || navigator.connection?.saveData ||
        navigator.deviceMemory < 2 || !window.WebGLRenderingContext) return;
    engine = loadScript(new URL("house-model.js?v=focus1", assetBase))
      .then(() => loadScript(new URL("../blueprint3d.js?v=coastal-focus1", assetBase)))
      .catch(() => canvas.removeAttribute("data-bp-ready"));
  }

  function preview(option) {
    if (active === option) return;
    if (active) active.removeAttribute("data-focus-active");
    active = option;
    option.setAttribute("data-focus-active", "");
    const step = option.dataset.focusStep;
    const title = option.querySelector("h3").textContent;
    poster.src = new URL(step + ".webp", assetBase);
    poster.alt = "Principillustration: " + title;
    caption.textContent = title + " · ";
    canvas.setAttribute("data-bp-step", step);
  }

  for (const option of options) {
    option.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      preview(option);
      enableCamera();
    });
    option.addEventListener("focus", () => {
      preview(option);
      if (finePointer.matches || option.matches(":focus-visible")) enableCamera();
    });
  }
})();
