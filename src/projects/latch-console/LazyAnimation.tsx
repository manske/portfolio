"use client";

// The console animations for the case study page: each is client-only (timers, igv, canvases) and
// sizeable, so each is its own chunk, mounted when the reader scrolls near it, inside a
// ScaledFrame (the 1280×800 console shown at the column's width, in the mockup style).

import dynamic from "next/dynamic";
import * as React from "react";

import { ScaledFrame } from "./ScaledFrame";

const ANIMATIONS = {
  data: dynamic(() => import("./animations/DataAnimation").then((m) => m.DataAnimation), { ssr: false }),
  registry: dynamic(() => import("./animations/RegistryAnimation").then((m) => m.RegistryAnimation), { ssr: false }),
  workflows: dynamic(() => import("./animations/WorkflowsAnimation").then((m) => m.WorkflowsAnimation), {
    ssr: false,
  }),
  pods: dynamic(() => import("./animations/PodsAnimation").then((m) => m.PodsAnimation), { ssr: false }),
  plots: dynamic(() => import("./animations/PlotsAnimation").then((m) => m.PlotsAnimation), { ssr: false }),
  "registry-data": dynamic(
    () => import("./animations/connections/RegistryDataAnimation").then((m) => m.RegistryDataAnimation),
    { ssr: false },
  ),
  "registry-workflows": dynamic(
    () => import("./animations/connections/RegistryWorkflowsAnimation").then((m) => m.RegistryWorkflowsAnimation),
    { ssr: false },
  ),
  "data-pods": dynamic(() => import("./animations/connections/DataPodsAnimation").then((m) => m.DataPodsAnimation), {
    ssr: false,
  }),
  "data-plots": dynamic(
    () => import("./animations/connections/DataPlotsAnimation").then((m) => m.DataPlotsAnimation),
    { ssr: false },
  ),
} as const;

export type ConsoleAnimationName = keyof typeof ANIMATIONS;

/**
 * True while the element is within `margin` of the viewport, false again once it scrolls away.
 * It must turn false: each animation is a live 1280×800 console (thousands of DOM nodes, timers),
 * and nine of them mounted at once ran phones out of memory and crashed the browser. Only the few
 * near the viewport stay mounted; the ScaledFrame keeps its size, so the page does not shift.
 */
function useNearViewport(ref: React.RefObject<HTMLElement>, margin = "300px") {
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (el == null) return;
    if (typeof IntersectionObserver === "undefined") return setNear(true);
    const io = new IntersectionObserver((entries) => setNear(entries[entries.length - 1].isIntersecting), {
      rootMargin: margin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}

export function LazyConsoleAnimation({ name, label }: { name: ConsoleAnimationName; label: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const near = useNearViewport(ref);
  const Animation = ANIMATIONS[name];
  return (
    // No pointer input: the page scrolls past the frames, and the animations drive themselves
    // (including any scrolling inside the console).
    <div ref={ref} role="img" aria-label={label} style={{ pointerEvents: "none" }}>
      <ScaledFrame maxWidth={1280}>{near ? <Animation /> : null}</ScaledFrame>
    </div>
  );
}
