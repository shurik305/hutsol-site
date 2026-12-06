(() => {
  const drawings = [...document.querySelectorAll('.f-drawing')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!drawings.length || !('IntersectionObserver' in window) ||
      navigator.connection?.saveData || navigator.deviceMemory < 2 || motion.matches) return;

  const engine = new URL('blueprint3d.js?v=f2b0476491', document.currentScript.src);
  const nearby = new Set();
  let painted = false;
  let scheduled = false;
  const observe = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) nearby.add(entry.target);
      else nearby.delete(entry.target);
    }
    schedule();
  }, { rootMargin: '200px' });

  function schedule() {
    if (!painted || scheduled || !nearby.size) return;
    scheduled = true;
    if ('requestIdleCallback' in window) requestIdleCallback(start);
    else setTimeout(start, 0);
  }

  function start() {
    scheduled = false;
    if (!nearby.size) return;
    observe.disconnect();
    if (motion.matches || navigator.connection?.saveData) return;
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return;
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    const script = document.createElement('script');
    script.src = engine;
    script.addEventListener('load', () => {
      const visible = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('f-drawing-live');
          visible.unobserve(entry.target);
        }
      });
      drawings.forEach(drawing => visible.observe(drawing));
    });
    document.body.append(script);
  }

  drawings.forEach(drawing => observe.observe(drawing));
  function afterPaint() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      painted = true;
      schedule();
    }));
  }
  if (document.readyState === 'complete') afterPaint();
  else window.addEventListener('load', afterPaint, { once: true });
})();
