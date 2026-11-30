"use client";

// The whole Overall page in one browser window, scrolling itself: hold at the top, glide down
// to the footer, hold, glide back up, repeat. Pauses while hovered or off screen. With reduced
// motion it doesn't move, and the visitor can scroll the window themselves.

import * as React from "react";
import { useInView, useReducedMotion } from "framer-motion";

import { BrowserFrame } from "./BrowserFrame";
import cls from "./showcase.module.css";

import Full from "@/images/benchmarks-bio/site-full.webp";

/** Page viewport the capture was taken at (1280 × 800 CSS px). */
const VIEW_ASPECT = 800 / 1280;
const HOLD_TOP = 1600;
const HOLD_BOTTOM = 1400;
/** Scroll speed down, as a fraction of the window's width per second (scales with size). */
const DOWN_SPEED = 0.24;
const UP_MS = 2600;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function SiteScroll({ className }: { className?: string }) {
  const viewRef = React.useRef<HTMLDivElement>(null);
  const imgRef = React.useRef<HTMLImageElement>(null);
  const inView = useInView(viewRef, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [hovered, setHovered] = React.useState(false);
  const running = inView && !hovered && !reduce;

  // Elapsed time in the loop survives pauses, so hovering freezes the page in place.
  const elapsed = React.useRef(0);

  React.useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - last;
      last = now;
      const view = viewRef.current, img = imgRef.current;
      if (view && img) {
        const dist = Math.max(0, img.offsetHeight - view.offsetHeight);
        const downMs = (dist / (view.offsetWidth * DOWN_SPEED)) * 1000;
        const total = HOLD_TOP + downMs + HOLD_BOTTOM + UP_MS;
        const t = elapsed.current % total;
        let p: number;
        if (t < HOLD_TOP) p = 0;
        else if (t < HOLD_TOP + downMs) p = easeInOut((t - HOLD_TOP) / downMs);
        else if (t < HOLD_TOP + downMs + HOLD_BOTTOM) p = 1;
        else p = 1 - easeInOut((t - HOLD_TOP - downMs - HOLD_BOTTOM) / UP_MS);
        img.style.transform = `translate3d(0, ${-p * dist}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return (
    <div className={className} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <BrowserFrame
        url="benchmarks.bio"
        viewportClassName={reduce ? cls.scrollViewportManual : undefined}
        viewportStyle={{ aspectRatio: `${1 / VIEW_ASPECT}` }}
      >
        <div ref={viewRef} className={cls.scrollFill}>
          <img
            ref={imgRef}
            className={cls.scrollImg}
            src={Full.src}
            width={Full.width}
            height={Full.height}
            alt="The full benchmarks.bio Overall page: leaderboard, Pareto frontier, example evaluations and the benchmark index."
          />
        </div>
      </BrowserFrame>
    </div>
  );
}
