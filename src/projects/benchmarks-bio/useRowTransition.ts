"use client";

// The site's useChartRowTransition: when the set or order of rows changes, rows that stayed slide
// from their old position (280ms, cubic-bezier(0.23, 1, 0.32, 1)) and new rows fade in (200ms).

import * as React from "react";

export function useRowTransition<T extends HTMLElement>(ids: string) {
  const root = React.useRef<T>(null);
  const previous = React.useRef(new Map<string, number>());
  React.useLayoutEffect(() => {
    const container = root.current;
    if (!container) return;
    const next = new Map<string, number>();
    const animations: Animation[] = [];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container.querySelectorAll<HTMLElement>("[data-chart-row]").forEach((row) => {
      const id = row.dataset.chartRow!;
      const top = row.offsetTop;
      next.set(id, top);
      if (previous.current.size === 0 || reduceMotion) return;
      const oldTop = previous.current.get(id);
      if (oldTop === undefined) {
        animations.push(row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }));
      } else if (oldTop !== top) {
        animations.push(
          row.animate([{ transform: `translateY(${oldTop - top}px)` }, { transform: "translateY(0)" }], {
            duration: 280,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          }),
        );
      }
    });
    previous.current = next;
    return () => animations.forEach((a) => a.cancel());
  }, [ids]);
  return root;
}
