/** Runs fn once the browser has nothing more urgent to do. Returns a cancel function. */
export function whenIdle(fn: () => void, timeout = 1200) {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(fn, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, 200);
  return () => window.clearTimeout(id);
}

/** Resolves when the opening shot is over, or at once when it does not play. */
export function afterIntro(fn: () => void) {
  const html = document.documentElement;
  if (html.dataset.intro !== "play") return whenIdle(fn);
  let cancel = () => {};
  const seen = new MutationObserver(() => { if (html.dataset.intro !== "play") { seen.disconnect(); cancel = whenIdle(fn, 400); } });
  seen.observe(html, { attributes: true, attributeFilter: ["data-intro"] });
  return () => { seen.disconnect(); cancel(); };
}
