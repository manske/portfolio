// Scrolling a console pane on the viewer's behalf. The frames don't take pointer input (see
// LazyAnimation), so when a beat needs more of a page than fits, the animation scrolls it, the way
// a user would: one smooth glide with the ease-in-out curve the cursor uses.

/** cubic-bezier(0.77, 0, 0.175, 1) is close to easeInOutQuart. */
const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** Glides `el.scrollTop` to `to` over `ms`. Returns a cancel function. */
export function glideScroll(el: HTMLElement, to: number, ms = 600): () => void {
  const from = el.scrollTop;
  const start = performance.now();
  let raf = 0;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    el.scrollTop = from + (to - from) * easeInOut(t);
    if (t < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/**
 * The scrollTop at which `target`'s bottom edge sits `margin` px above `scroller`'s visible
 * bottom (or the current scrollTop if it already does). Works at any frame scale: rects are
 * divided back into layout px by the scroller's own scale.
 */
export function scrollTopToReveal(scroller: HTMLElement, target: HTMLElement, margin = 24): number {
  const s = scroller.getBoundingClientRect();
  const k = scroller.offsetHeight > 0 ? s.height / scroller.offsetHeight : 1;
  const overflow = (target.getBoundingClientRect().bottom - s.bottom) / k + margin;
  const max = scroller.scrollHeight - scroller.clientHeight;
  return Math.max(0, Math.min(max, scroller.scrollTop + Math.max(0, overflow)));
}

/**
 * The scrollTop at which `target`'s top edge sits `margin` px below `scroller`'s visible top
 * (for something taller than the pane: bring its start into view). Clamped to the scroll range.
 */
export function scrollTopToTop(scroller: HTMLElement, target: HTMLElement, margin = 24): number {
  const s = scroller.getBoundingClientRect();
  const k = scroller.offsetHeight > 0 ? s.height / scroller.offsetHeight : 1;
  const delta = (target.getBoundingClientRect().top - s.top) / k - margin;
  const max = scroller.scrollHeight - scroller.clientHeight;
  return Math.max(0, Math.min(max, scroller.scrollTop + delta));
}
